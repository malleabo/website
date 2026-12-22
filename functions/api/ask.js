/* The large model behind the demo. The tool loop runs here, so the browser can't use this as a general model API. */
import { emptyTree, propose } from '../../public/core.js';
import { catalogs, query, METRICS } from '../../public/shop.js';

const MODEL = 'claude-haiku-5-5';
/** Micro-dollars per token for MODEL, for prompts up to 100,000 tokens. MAX_BODY keeps us well under that. */
const PRICE = { input: .1, output: .5 };
const TURNS = 5, MAX_TOKENS = 2000, MAX_BODY = 16_000;
/** Held before each request and corrected after, so parallel requests can't overshoot the budget. Above the worst case for TURNS calls. */
const HOLD = 30_000;

const TOOLS = [
  { name: 'patch_ui', description: 'Change this user\'s dashboard. Ops apply in order, all or nothing.', input_schema: { type: 'object', required: ['why', 'ops'], properties: { why: { type: 'string', description: 'Short label for this change' }, ops: { type: 'array', items: { type: 'object', required: ['op'], properties: { op: { enum: ['insert', 'set', 'move', 'remove', 'density'] }, id: { type: 'string', description: 'Short kebab-case id' }, type: { type: 'string' }, props: { type: 'object' }, size: { enum: ['s', 'm', 'l'] }, after: { type: 'string', description: 'id of a widget, or "start"; omit for the end' }, prop: { type: 'string', description: 'For set: a prop name, "title" or "size"' }, value: { description: 'For set: the new value. For density: "comfortable" or "compact"' } } } } } } },
  { name: 'query_store', description: 'Read store data. "metric" needs metric and days (7, 30, 90) and also returns the previous period.', input_schema: { type: 'object', required: ['name'], properties: { name: { enum: Object.keys(query) }, metric: { enum: METRICS }, days: { enum: [7, 30, 90] } } } },
];
const RULES = `You are the assistant inside an online shop's dashboard, shaping the page for the user with patch_ui as you talk.
Use only the catalog. Add a widget when they want to see or track something; for a one-off question just answer. Use query_store for every figure you state. Change only what they ask for; prefer set over remove plus insert. Sizes on a 12 column grid: s=3, m=6, l=12. If the catalog can't do it, say so and offer the nearest thing. If a request has nothing to do with this shop, say you can only help with the dashboard. Reply in one or two short plain sentences, no markdown, without describing JSON or tools.`;

const fail = (status, error) => Response.json({ error }, { status });

/** Adds to today's counter and returns true, or returns false and leaves it alone if that would pass the limit. */
const take = async (db, day, key, amount, limit) => await db.prepare(
  'insert into usage (day, key, n) values (?1, ?2, ?3) on conflict (day, key) do update set n = n + ?3 where n + ?3 <= ?4 returning n',
).bind(day, key, amount, limit).first() !== null;

/** One IPv6 customer usually holds a whole /64, so count that as one visitor. */
function visitor(request) {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::'), parts = head.split(':');
  if (tail !== undefined) while (parts.length < 4) parts.push('0');
  return parts.slice(0, 4).join(':');
}

/** Checks the browser's input and rebuilds its screen through the catalog. Returns null if anything is off. */
function parse(text) {
  try {
    const { q, version, tree, chat } = JSON.parse(text);
    if (typeof q !== 'string' || !q.trim() || q.length > 500 || !Object.hasOwn(catalogs, version)) return null;
    const catalog = catalogs[version];
    const ops = [{ op: 'density', value: tree.density }, ...tree.nodes.map(({ id, type, size, props }) => ({ op: 'insert', id, type, size, props }))];
    return { q, catalog, tree: propose(catalog, [], ops, emptyTree()), chat: chat.slice(-8).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', text: String(m.text).slice(0, 500) })) };
  } catch {
    return null;
  }
}

export async function onRequestPost({ request, env }) {
  if (!env.ANTHROPIC_API_KEY || !env.DB) return fail(503, 'not_connected');
  // Requiring JSON makes browsers send a CORS preflight, so other sites can't call this from their pages.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return fail(415, 'bad_request');
  const text = await request.text();
  const input = text.length <= MAX_BODY ? parse(text) : null;
  if (!input) return fail(400, 'bad_request');

  const day = new Date().toISOString().slice(0, 10);
  if (!await take(env.DB, day, 'visitor:' + visitor(request), 1, env.DAILY_PER_VISITOR)) return fail(429, 'visitor_limit');
  if (!await take(env.DB, day, 'spend', HOLD, env.DAILY_USD * 1e6)) return fail(503, 'budget_spent');

  // If a call dies without telling us its usage, this throws and the hold stays: better to overcount.
  const { spent, ...out } = await converse(input, env.ANTHROPIC_API_KEY);
  await env.DB.batch([
    env.DB.prepare('update usage set n = n + ?3 where day = ?1 and key = ?2').bind(day, 'spend', Math.ceil(spent) - HOLD),
    env.DB.prepare('delete from usage where day < ?1').bind(day),
  ]);
  return out.error ? fail(502, out.error) : Response.json(out);
}

/** Runs the model until it stops calling tools. Edits are checked here and again in the browser when it saves them. */
async function converse({ q, catalog, tree, chat }, key) {
  const edits = [];
  const run = ({ name, input }) => {
    if (name === 'query_store') {
      if (!Object.hasOwn(query, input.name)) throw Error('name: ' + Object.keys(query));
      return query[input.name](input);
    }
    tree = propose(catalog, [], input.ops, tree);
    edits.push({ why: String(input.why || 'Change').slice(0, 90), ops: input.ops });
    return { widgets: tree.nodes };
  };
  const system = `${RULES}\nCATALOG: ${JSON.stringify(catalog.widgets)}`;
  const messages = [{ role: 'user', content: `CURRENT UI: ${JSON.stringify(tree)}\nCONVERSATION: ${JSON.stringify(chat)}\nUSER: ${q}` }];
  let spent = 0;
  for (let turn = 1; turn <= TURNS; turn++) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21' },
      // The last turn may not call tools, so the user always gets a closing reply.
      body: JSON.stringify({ model: MODEL, max_tokens: MAX_TOKENS, output_config: { effort: 'low' }, system, messages, tools: TOOLS, tool_choice: { type: turn < TURNS ? 'auto' : 'none' } }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!r.ok) {
      console.error('Anthropic API', r.status, await r.text());
      return { spent, error: r.status === 429 || r.status === 529 ? 'busy' : 'failed' };
    }
    const { content, stop_reason, usage } = await r.json();
    spent += usage.input_tokens * PRICE.input + usage.output_tokens * PRICE.output;
    if (stop_reason !== 'tool_use') {
      const reply = content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
      return reply || edits.length ? { spent, reply: reply || 'Done.', edits } : { spent, error: 'failed' };
    }
    messages.push({ role: 'assistant', content }, {
      role: 'user',
      content: content.filter(b => b.type === 'tool_use').map(call => {
        try {
          return { type: 'tool_result', tool_use_id: call.id, content: JSON.stringify(run(call)) };
        } catch (e) {
          return { type: 'tool_result', tool_use_id: call.id, content: e.message, is_error: true };
        }
      }),
    });
  }
  return { spent, error: 'failed' };
}
