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

export async function onRequestPost({ request, env, waitUntil }) {
  const app = new URL(request.url).searchParams.get('app');
  if (!Object.hasOwn(catalogs, app)) return Response.json({ error: 'No such demo.' }, { status: 404 });
  const day = new Date().toISOString().slice(0, 10), model = clef(env.AI);
  let spent = false; // Workers AI has used up its free allowance for the day
  const response = await createAskHandler({
    catalog: catalogs[app],
    about: 'Dashboard of an online shop',
    decide: (state, questions) => model(state, questions).catch(e => { spent = /daily free allocation/i.test(e.message); throw e; }),
    user: visitor,
    // Keeps the demo inside Workers AI's free daily allowance.
    allow: async who => {
      waitUntil(env.DB.prepare('delete from usage where day < ?1').bind(day).run());
      return await take(env.DB, day, 'visitor:' + who, Number(env.DAILY_PER_VISITOR)) && await take(env.DB, day, 'requests', Number(env.DAILY_REQUESTS));
    },
  })(request);
  return spent ? Response.json({ error: 'This demo has used up its free AI requests for today. It works again after midnight UTC.' }, { status: 503 }) : response;
}
