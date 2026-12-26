/* Turns what a demo visitor types into a change, with Cloudflare's Clef model. No key: it runs in this account. */
import { clef, createAskHandler } from '../../lib/ai.js';
import { catalogs } from '../../public/shop.js';

/** Adds one to today's counter and returns true, or returns false and leaves it alone once it has reached the limit. */
const take = async (db, day, key, limit) => await db.prepare(
  'insert into usage (day, key, n) values (?1, ?2, 1) on conflict (day, key) do update set n = n + 1 where n < ?3 returning n',
).bind(day, key, limit).first() !== null;

/** One IPv6 customer usually holds a whole /64, so count that as one visitor. */
function visitor(request) {
  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::'), parts = head.split(':');
  if (tail !== undefined) while (parts.length < 4) parts.push('0');
  return parts.slice(0, 4).join(':');
}

const SPENT = { limit: [429, 'You\'ve made a lot of requests today. The demo works again for you after midnight UTC.'], demo: [503, 'This demo has answered all the requests it can for today. It works again after midnight UTC.'] };

/** The likeliest answers to the questions that decided, for the "how it decided" panel. */
function how(questions, answers) {
  if (questions.menu) return [['menu', 'What should happen?'], ['where', 'Which page?']].map(picked(questions, answers));
  const { intent, widget, target } = answers, shows = (intent.probabilities.show ?? 0) >= .5, screen = (intent.probabilities.screen ?? 0) >= .5;
  const place = { go: 'page', pin: 'page', unpin: 'page', dock: 'side', order: 'spot', place: 'mover' }[intent.choice];
  const asked = [['intent', 'What should happen?'], ...(place ? [[place, { page: 'Which page?', side: 'Which side?', spot: 'Where in the sidebar?', mover: 'Which one moves?' }[place]]] : screen ? Object.keys(questions).filter(q => q.startsWith('setting:') && answers[q].choice !== '(unsaid)').map(q => [q, 'Which ' + q.slice(8) + '?']) : shows || !target ? [['widget', 'Which widget shows that?']] : [['target', 'Which one on the screen?']])];
  if (screen && asked.length === 1) asked.push(['screen', 'What about the screen?']);
  return asked.map(picked(questions, answers));
}
const picked = (questions, answers) => ([name, title]) => ({ title, of: Object.keys(questions[name].criteria).length, picks: Object.entries(answers[name].probabilities).sort((a, b) => b[1] - a[1]).slice(0, 3).filter(([, p]) => p >= .01).map(([option, p]) => [option, Math.round(p * 100)]) });

export async function onRequestPost({ request, env, waitUntil }) {
  const { searchParams } = new URL(request.url), app = searchParams.get('app');
  if (!Object.hasOwn(catalogs, app)) return Response.json({ error: 'No such demo.' }, { status: 404 });
  const day = new Date().toISOString().slice(0, 10), who = visitor(request), model = clef(env.AI), store = globalThis.caches?.default;
  let stopped = null, first = null, paged = null, calls = 0, turn;
  const count = async () => {
    if (!await take(env.DB, day, 'visitor:' + who, Number(env.DAILY_PER_VISITOR))) { stopped = 'limit'; throw Error('visitor limit'); }
    if (!await take(env.DB, day, 'calls', Number(env.DAILY_CALLS))) { stopped = 'demo'; throw Error('daily limit'); }
  };
  /** Asks the model, unless exactly this was asked before. */
  const decide = async (state, questions) => {
    // A short question goes along with the main ones. It counts as one with them, and waits to hear whether they may go.
    const main = !!questions.intent, mine = main ? (turn = Promise.withResolvers()) : turn;
    if (main) mine.promise.catch(() => {});
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([state, questions])));
    const key = new Request('https://answers.malleabo/' + [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join(''));
    let answers = await store?.match(key).then(r => r?.json());
    if (!answers) {
      if (main) await count().then(() => mine.resolve(true), e => { mine.reject(e); throw e; });
      else if (!await mine?.promise) await count();
      try { answers = await model(state, questions); } catch (e) { if (/daily free allocation/i.test(e.message)) stopped = 'demo'; throw e; }
      calls++;
      if (store) waitUntil(store.put(key, Response.json(answers, { headers: { 'cache-control': 'max-age=86400' } })));
    }
    else if (main) mine.resolve(false);
    if (answers.intent) first ??= how(questions, answers);
    // The question about pages is asked apart, and beats the main ones.
    if (['go', 'pin', 'unpin'].includes(answers.menu?.choice)) paged ??= how(questions, answers);
    return answers;
  };
  const response = await createAskHandler({ catalog: catalogs[app], about: 'Dashboard of an online shop', place: 'start', user: () => who, decide })(request);
  if (calls) waitUntil(env.DB.prepare('delete from usage where day < ?1').bind(day).run());
  if (stopped) return Response.json({ error: SPENT[stopped][1] }, { status: SPENT[stopped][0] });
  return response.ok ? Response.json({ ...await response.json(), how: paged ?? first, ...(!calls && { cached: true }) }) : response;
}
