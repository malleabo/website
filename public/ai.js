// ../malleabo/packages/ai/dist/beyond.js
var OPENING = "^(?:(?:hey|hi|ok|okay|so|and|but|also|please|pls|plz|just|now|then|can|could|would|will|you|we|i|need to|want to|have to|gotta|like to|i'd|id|go|quickly)\\s+)*";
var WHOM = "(?:to |the |a |an |my |our |this |that |these |those |all |every |\\d+ |#|(?:orders?|invoices?|bookings?|customers?|numbers?) #?\\d|him\\b|her\\b|them\\b|it\\b|us\\b|everyone\\b|mr|mrs|ms|dr )";
var JOB = new RegExp(`${OPENING}(?:(?:send me|e?mail|send|phone|ring|pay|refund|cancel|print(?: out| off)?|export|download|book|reserve|ship|deliver|dispatch|write|draft|reply to|publish|buy|sell|charge|invoice|remind|notify|tell|ask|hire|fire|call|text|message|assign|approve|reject|upload|sign|schedule|reschedule|renew|chase|log|pause|resume|hold) ${WHOM}|(?:re)?order (?:\\d+ (?:more|of|x|extra|boxes|bags|kilos?|kg|packs)|more|some|another|in|us|extra)\\b|(?:shut down|switch off|turn off|stop|restart|reboot|reset|unlock|lock) (?:the |all |a |my |our |[a-z]*\\d)|(?:download|export|print|save)(?: it| this| that| them)?(?: as| to| in| for|$)|translate|calculate|set up a|put (?:in|through) an? (?:order|request)|mark .+ as)`, "i");
var LOOK = "(?!see|find|view|check|look|get to|open|show|add|hide|remove|move|change)";
var REASON = new RegExp(`${OPENING}(?:why|how come|what(?:'s| is| was)? (?:caus(?:ed|ing|es)|made|behind|the reason)|explain|should (?:i|we)|shall (?:i|we)|(?:is|was) it (?:ok|okay|worth|safe|legal|a good|a bad|wise|normal|better)|what (?:should|can|could|do you think|if|would happen)|how (?:can|could|should|do|would) (?:i|we|you) ${LOOK}|how to |any (?:tips|advice|ideas|suggestions)|do you (?:think|reckon)|are we (?:going to|gonna)|will (?:i|we|it|the|our|my|this)|(?:predict|forecast|guess|recommend|suggest)\\b)|\\b(?:what do you (?:think|reckon|suggest)|should (?:i|we)|your opinion|any (?:tips|advice|ideas))\\b|^(?:what|how (?:much|many)) .*\\b(?:will|would)\\b.*\\bbe\\b`, "i");
var ASKS = /[,.;!?]\s*(?:so |and |but )?(?:who|whos|what|whats|which|where|when|how (?:much|many|is|are|have|has|did)|show|list|have we|do we|is|are)\b/i;
var beyond = (text) => REASON.test(text.trim()) ? "why" : JOB.test(text.trim()) && !ASKS.test(text) ? "job" : void 0;

// ../malleabo/packages/ai/dist/pages.js
var LIST = "side ?bar|side[- ]?(?:panel|nav|menu|list)|menu|navigation|nav|navbar|tabs?|pills?|chips?|shortcuts?|(?:list|bar|panel|column|menu) (?:on|at|to|down) the (?:left|side)|left(?:[- ]hand)?(?: side)? (?:list|bar|panel|column)";
var MENU = new RegExp(`\\b(?:${LIST})\\b`, "i");
var NAV = new RegExp(`\\b(?:${LIST}|pages?)\\b`, "i");
var ONTO = /\b(?:on|to|in|onto) (?:here|this (?:page|screen))\b|\bhere (?:too|as well|also)\b|\bright here\b/i;
var HERE = new RegExp(`${ONTO.source}|\\b(?:top|bottom|end|start|foot) of (?:the|this|my) (?:page|screen)\\b`, "gi");
var GOING = /\b(?:go(?:ing)? (?:back |over )?(?:to|there)|goto|open|opne|(?:take|get|bring|send) me|bring up|pull up|switch(?: back| over)? to|jump(?: back| over)?(?: to)?|back to|over to|head(?: back| over)? to|visit|navigate|where (?:do|can|would) i (?:go|do)|(?:need|want|like) to be (?:on|in))\b/i;
var aboutPages = (text) => {
  const said2 = text.replace(HERE, " ");
  return NAV.test(said2) || GOING.test(said2);
};
var going = (text) => GOING.test(text);
var offPage = (text) => text.replace(HERE, (some) => ONTO.test(some) ? " " : some);
var SPOT = /\b(?:top|bottom|first|last|end|start|above|below|under|before|after|up|down|higher|lower)\b/i;
var AWAY = /\b(?:hide|remove|delete|drop|rid|lose|ditch|off|out|away|gone|without|(?:don'?t|do not) (?:want|need))\b/i;
var THIS = /\bthis (?:one|page|tab|screen)\b|\bthis (?=in|on|off|out|from|to|as|at|the first|the last)\b/i;
var thisPage = (text) => THIS.test(text.replace(HERE, " ")) && NAV.test(text);
var KINDS = { go: "Go to another page of the app, or back to one", pin: "Add a page to the menu, or keep it there", unpin: "Take a page out of the menu", order: "Change the order of the pages in the menu: put one at the top, at the bottom, or by another one" };
var menuQuestions = (pages) => ({
  menu: { type: "choice", instructions: "The app has several pages, and a menu (also called sidebar, nav, tabs or list on the left) that lists them. What does the user want?", criteria: { ...KINDS, other: "None of these. They want to see or change something on the page itself, or something else" } },
  where: { type: "choice", instructions: "Which page of the app do they mean?", criteria: { ...Object.fromEntries(pages.map((p) => [p.id, p.about ? `${p.name} (${p.about})` : p.name])), "(none)": "None of these pages" } }
});
var chance = (a, option) => a?.type === "choice" ? a.probabilities[option] ?? 0 : 0;
var chosen = (probabilities) => ({ type: "choice", choice: Object.keys(probabilities).reduce((a, b) => probabilities[b] > probabilities[a] ? b : a), probabilities });
function heedMenu(text, pages, called, { menu, where, ...answers }) {
  const { intent } = answers, kinds = Object.keys(KINDS);
  if (intent?.type !== "choice")
    return answers;
  const said2 = text.replace(HERE, " "), listed = MENU.test(said2);
  if (said2 !== text && !listed) {
    const p2 = { ...intent.probabilities }, stray = kinds.reduce((sum2, k) => sum2 + (p2[k] ?? 0), 0), left = 1 - stray;
    for (const k of kinds)
      if (k in p2)
        p2[k] = 0;
    if (ONTO.test(text) || left < 0.05)
      p2.show = (p2.show ?? 0) + stray;
    else
      for (const k in p2)
        p2[k] /= left;
    return { ...answers, intent: chosen(p2) };
  }
  if (!aboutPages(text)) {
    const p2 = { ...intent.probabilities }, fits = chance(answers.widget, "missing") < 0.5, idle = kinds.filter((k) => (k !== "order" || !SPOT.test(text)) && (k !== "go" || !called.length || fits)), left = 1 - idle.reduce((sum2, k) => sum2 + (p2[k] ?? 0), 0);
    if (left < 0.4)
      return answers;
    for (const k in p2)
      p2[k] = idle.includes(k) ? 0 : p2[k] / left;
    return { ...answers, intent: chosen(p2) };
  }
  if (menu?.type !== "choice" || where?.type !== "choice")
    return answers;
  const p = Object.fromEntries(kinds.map((k) => [k, chance(menu, k)]));
  const move = (from, to) => {
    for (const k of from) {
      if (to)
        p[to] += p[k];
      p[k] = 0;
    }
  };
  if (!NAV.test(said2) && !called.length)
    move(["pin", "unpin", "order"]);
  if (listed && called.length)
    p[SPOT.test(said2) ? "order" : AWAY.test(said2) ? "unpin" : "pin"] += chance(menu, "other");
  const likely = called[0] ?? pages.reduce((a, b) => chance(where, b.id) > chance(where, a.id) ? b : a);
  if (!listed && likely.pinned && !thisPage(text))
    move(["pin"], "go");
  const other = 1 - kinds.reduce((s, k) => s + p[k], 0), rest = Object.entries(intent.probabilities).filter(([k]) => !(k in KINDS)), sum = rest.reduce((s, [, v]) => s + v, 0);
  return {
    ...answers,
    intent: chosen({ ...p, ...Object.fromEntries(rest.map(([k, v]) => [k, sum ? v / sum * other : 0])) }),
    page: where
  };
}
function slip(typed, name2) {
  if (typed[0] !== name2[0] || Math.abs(typed.length - name2.length) > 1)
    return false;
  let i = 0, j = 0;
  while (i < Math.min(typed.length, name2.length) && typed[i] === name2[i])
    i++;
  while (j < Math.min(typed.length, name2.length) - i && typed.at(-1 - j) === name2.at(-1 - j))
    j++;
  const a = typed.slice(i, typed.length - j), b = name2.slice(i, name2.length - j);
  if (a.length === 2 && b.length === 2 && a[0] === b[1] && a[1] === b[0])
    return true;
  if (name2.length >= 9 && typed.length === name2.length && a.length <= 3)
    return i >= 4;
  return name2.length >= 6 && a.length <= 1 && b.length <= 1 && j > 0;
}
function respell(text, names, known) {
  const words2 = [...text.matchAll(/[\p{L}\p{N}]+/gu)], low = words2.map((w) => w[0].toLowerCase()), edits = [];
  for (const name2 of names) {
    const parts = name2.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [], whole = parts.join("");
    for (let i = 0; i < words2.length; i++)
      for (let n = 1; n <= parts.length + 1 && i + n <= words2.length; n++) {
        const some = low.slice(i, i + n), typed = some.join("");
        if (some.join(" ") === parts.join(" ") || typed !== whole && (n > parts.length || some.every(known) || !slip(typed, whole)))
          continue;
        const last = words2[i + n - 1];
        if (typed === whole && n > parts.length && whole.length < 6)
          continue;
        edits.push([words2[i].index, last.index + last[0].length, name2]);
      }
  }
  return edits.sort((a, b) => b[0] - a[0]).filter(([, to], i, all) => !i || to <= all[i - 1][0]).reduce((t, [from, to, name2]) => t.slice(0, from) + name2 + t.slice(to), text);
}

// ../malleabo/packages/ai/dist/clauses.js
var POLITE = "(?:(?:also|then|and|so|but|oh|do(?! not)|ok|okay|hey|hi|please|pls|plz|just|now|actually|maybe|finally|can|could|would|will|you|we|i|id|i'd|i\u2019d|ill|i'll|let's|lets|like(?: you)? to|like|to|want(?: you)? to|need(?: you)? to|gotta|go ahead and)\\s+)*";
var DOES = "show(?: me)?|see|give me|add|bring back|hide|remove|delete|ditch|lose|bin|chuck|scrap|dump|kill|axe|clear|get rid of|(?:do not|don't|don\u2019t|dont|no longer) (?:need|want)|take (?:away|out|off|down)|shrink|enlarge|expand|widen|open|go to|undo|swap|replace|switch|change|set|turn|use|pin|unpin|no more";
var NEEDS = "put|move|stick|shove|push|pop|place|send|bring|pull|make|cut|get(?! rid)|take|drop|have|throw|blow";
var WANTS = "want|need|show(?: me)?|see|give me|have|add|bring back";
var TELLS = "(?!(?:(?:so|and|but|cos|because) )*(?:i|we|they|he|she) (?:just |only |always |never |still |already )*(?!want|wanna|need|gotta|would|d\\b|can|could|do\\b|dont|don't|don\u2019t|no longer|also|really|just|now|like|have to|should|might)[a-z]+)";
var starts = (verbs) => new RegExp(`^${TELLS}${POLITE}(?:${verbs})\\b`, "i");
var FRONT = starts(`${DOES}|${NEEDS}|want|need`);
var DOING = starts(DOES);
var DROPPING = starts("take|drop|throw");
var OPEN = starts(NEEDS);
var WANTING = starts(WANTS);
var LOOKING = starts("show(?: me)?|see|give me|want|need|add|open|go to|bring back");
var CHANGING = starts("swap|replace|switch|change|set|turn|use|pin|unpin|open|go to|undo");
var LEAD = new RegExp(`^${TELLS}${POLITE}(?:${DOES}|${NEEDS}|want|need)\\b`, "i");
var PLACE = "(?:right |all the way |way |down |up |back )*(?:to|at|on|near|towards?|in) (?:the )?(?:very |page |screen )*(?:top|bott?om|end|start|front|back)\\b|(?:up|on) top\\b|(?:down|up)(?: (?:there|here|the page|a bit|below))?$|(?:first|last)(?: (?:thing|please|pls|too))*$|down (?:the|at the) bott?om|(?:above|over|before|below|under|underneath|beneath|after) (?:all |every)?(?:of )?(?:the )?(?:rest|others|everything(?: else)?|thing else|all else)\\b";
var SIZE = "(?:way |much |a (?:bit|lot|little|touch) |even |too |so |really |nice and |super )*(?:big+er|larger|smaller|wider|narrower|huge|massive|tiny|enormous|full width|full size|half the size)\\b|(?:too|way|so|really|nice and) (?:big|small|large|wide|little)\\b|(?:shrink|shrunk|grow|enlarged)\\b|(?:hogging|eating|filling|swallowing)\\b|(?:takes?|taking)(?: up)? (?:too|so|half|all|loads|most)";
var GONE = "(?<!going )(?:off|away|out|gone)(?: (?:here|the (?:page|screen|dashboard|board)|of (?:here|the way)|too|please|pls|completely|altogether|entirely|for now))*$";
var HELPS = "(?:be|can|could|should|must|may|needs?|ought|has|have|goes|go|belongs?|is|are|isnt|isn't|arent|aren't|looks?|sits?|wants?|deserves?|gets?)";
var RESULT = new RegExp(`(?:^|\\s)(?:${PLACE}|${SIZE}|${GONE}|(?:can|could|should|must|may|needs? to) (?:all |both |just |probably |also |now )*(?:go|leave|be|shrink|grow|move|come|sit|get|disappear|drop|take)\\b|(?:goes|belongs?)\\b|(?:is|are) (?:not|no longer|useless|pointless)\\b)`, "i");
var ENDS = new RegExp(`\\s(?:both |all |each )?(?:${HELPS}\\s|${PLACE}|${SIZE}|${GONE})`, "i");
var MODAL = new RegExp(`\\s${HELPS}\\s(?!of\\b)`, "i");
var POINTING = /\b(?:(?:that|this|those|these) (?:list|chart|graph|table|thing|one|map|number|panel|tile|widget|box|card)s?|it|em|them|they|that one|the lot|(?:all|both) of (?:them|those|these)|all (?:two|three|four)|both(?= (?:off|away|out|of|to|at|big|small|large|go)|$)|(?:that|this|those|these)(?=$| (?:please|pls|on|off|away|out|to|at|up|down|under|underneath|below|beneath|above|over|first|last|here|a bit|big+er|larger|smaller|wider|huge)\b))\b/i;
var CHAT = /^(?:hi|hiya|hey|hello|(?:good )?(?:morning|afternoon|evening)|thanks?|thank you|thx|ta|cheers|please|pls|ok|okay|right|sorry)(?: (?:there|all|team|so much|a lot|a million|you|again|in advance|please|a few things|everyone|mate|love))*$/i;
var SELF = /^(?:so )?(?:i|im|i'm|i’m|i've|i’ve|ive|we|we're|we’re|my eyes)\b/i;
var ASKS2 = /^(?:so |also )?(?:can|could|would|should) (?!you\b|we\b|i\b|it\b|they\b|that\b)/i;
var MOANS = /\b(too|so|way too|hogging|eating|filling|swallowing|tak(?:es?|ing) up|useless|pointless|no (?:use|good|interest|need)|not (?:my|interested)|nobody|no one|never|dont care|don't care|sick of|tired of)\b/i;
var UNWANTED = starts("(?:do not|don't|don\u2019t|dont|no longer) (?:need|want)");
var remark = (piece, soft = true) => !FRONT.test(piece) && !RESULT.test(piece) && (soft && /\s(?:it|them)\b/i.test(piece) || /^(?:(?:my|our|the) \w+ (?:can|keeps?|never|always|will|wont)|it|them|they|no ?(?:one|body)|its|it's|never|just|cos|cause|because|since|as) /i.test(piece) || SELF.test(piece));
var AT_ONCE = new RegExp(`^(?:off|away|out|down) (?:it|they) goe?s?\\b|^${POLITE}(?:(?:${DOES}|${NEEDS}|want|need)\\s+)?(?:${POINTING.source})`, "i");
var NAMELESS = new RegExp(`^${POLITE}(?:${SIZE}|${PLACE}|${GONE})(?: (?:please|pls|thanks|too))*$`, "i");
var PAIRS = /\b(?:high (?:and|n|&) low|(?:best|top) (?:and|n|&) (?:worst|bottom)|in (?:and|n|&) out|ins (?:and|n|&) outs|com(?:e|ing) (?:and|n|&) go(?:ing)?|to (?:and|n|&) from|up (?:and|n|&) down|profits? (?:and|n|&) loss(?:es)?|paid (?:and|n|&) (?:unpaid|pending|owed)|sent (?:and|n|&) unsent|more (?:and|n|&) more|day (?:and|n|&) night|wins? (?:and|n|&) loss(?:es)?|before (?:and|n|&) after|pros (?:and|n|&) cons)\b/i;
var paired = (left, right, between) => PAIRS.test(`${/\S+$/.exec(left)?.[0] ?? ""}${between}${/^\S+/.exec(right)?.[0].replace(/[^\p{L}]+$/u, "") ?? ""}`);
function piecesOf(text, joined, or = false) {
  const cuts = new RegExp(`(?<hard>[.!?;\\n]+(?=\\s|$)|\\s[-\u2013\u2014]\\s)\\s*(?:(?:and|also|then|but|plus|oh)\\b\\s*)*|\\s*,\\s*(?:(?:and|also|then|but|plus|or)\\b\\s*)*|(?<!\\bi)\\s+(?:and|then|plus|also|but|n|&|\\+${or ? "|or|nor" : ""})(?=\\s)(?:\\s+(?:and|also|then)(?=\\s))*\\s*`, "gi");
  const out = [];
  let from = 0, hard = false, and = false;
  for (const m of text.matchAll(cuts)) {
    const soft = m.groups?.hard === void 0;
    const left = text.slice(from, m.index), right = text.slice(m.index + m[0].length);
    if (soft && (joined(left, right) || paired(left, right, m[0])))
      continue;
    if (/[\p{L}\p{N}]/u.test(text.slice(from, m.index)))
      out.push({ from, to: m.index, hard, and });
    else if (!out.length)
      hard = false;
    from = m.index + m[0].length;
    hard = !soft;
    and = /^\s+(?:and|n|&|or)\s+$/i.test(m[0]);
  }
  if (/[\p{L}\p{N}]/u.test(text.slice(from)))
    out.push({ from, to: text.length, hard, and });
  return out;
}
function clausesOf(text, joined = () => false) {
  const said2 = (p) => text.slice(p.from, p.to), pieces = piecesOf(text, joined).filter((p, _, all) => all.length === 1 || !CHAT.test(said2(p).trim())), groups = [];
  pieces.forEach((p, i) => {
    const group = groups.at(-1), now = said2(p), front = FRONT.test(now), result = RESULT.test(now);
    if (!group) {
      groups.push([p]);
      return;
    }
    const before2 = group.map(said2), had = { front: FRONT.test(before2[0]), result: before2.some((t) => RESULT.test(t)) }, bare = !had.front && !had.result;
    const points = AT_ONCE.test(now) && (front || result) || NAMELESS.test(now) && !front, moans = (!had.front || UNWANTED.test(before2[0])) && before2.some((t) => MOANS.test(t) || UNWANTED.test(t));
    let same;
    if (points && (bare || moans))
      same = true;
    else if (remark(now, !p.hard))
      same = true;
    else if (bare && !p.hard && SELF.test(before2[0]))
      same = false;
    else if (ASKS2.test(now))
      same = false;
    else if (p.hard)
      same = false;
    else if (front)
      same = false;
    else if (result)
      same = bare || !had.result && OPEN.test(before2[0]) && !MODAL.test(now) && (p.and || !DROPPING.test(before2[0])) || !had.result && WANTING.test(before2[0]) && !MODAL.test(now) && !new RegExp(`(?:${SIZE}|${GONE})`, "i").test(now);
    else {
      const rest = pieces.slice(i + 1), stop = rest.findIndex((q) => q.hard || FRONT.test(said2(q)) || RESULT.test(said2(q))), next = stop < 0 ? void 0 : rest[stop];
      same = !((had.result || DOING.test(before2[0]) && !p.and) && next && !next.hard && !FRONT.test(said2(next)));
    }
    if (same)
      group.push(p);
    else
      groups.push([p]);
  });
  let before = "";
  return groups.map((group) => {
    const said3 = text.slice(group[0].from, group.at(-1).to).trim(), verb = group[0].hard ? void 0 : OPEN.exec(before)?.[0];
    const shared = verb && !FRONT.test(said3) && !MODAL.test(said3) && [PLACE, SIZE].some((end) => [before, said3].every((t) => new RegExp(`\\s(?:${end})`, "i").test(t)));
    const whole = shared ? `${verb} ${said3}` : said3;
    before = whole;
    return { text: whole, units: apart(whole, joined) };
  });
}
function apart(clause, joined) {
  const parts = piecesOf(clause, joined, true).map((p) => clause.slice(p.from, p.to)).filter((t, i) => !i || !remark(t));
  if (parts.length < 2 || CHANGING.test(clause))
    return [clause];
  const points = (t) => AT_ONCE.test(t) || NAMELESS.test(t), order = parts.findIndex((t, i) => i > 0 && points(t)), last = order > 0 ? order : parts.findIndex((t, i) => (i > 0 || !FRONT.test(t)) && RESULT.test(t)), names = last < 0 ? parts : parts.slice(0, last + 1), tail = last < 0 ? "" : parts.slice(last + 1).join(", ");
  const lead = LEAD.exec(parts[0])?.[0] ?? "";
  if (names.length < 2)
    return [clause];
  const final = names.at(-1), at = last < 0 ? -1 : final.search(ENDS), pointing2 = last >= 0 && points(final);
  if (last < 0 && (!lead || LOOKING.test(clause) || !(DOING.test(clause) || DROPPING.test(clause))))
    return [clause];
  const things = pointing2 ? names.slice(0, -1) : [...names.slice(0, -1), at > 0 ? final.slice(0, at) : final];
  if (things.length < 2)
    return [clause];
  if (pointing2) {
    const bare = things.map((t) => {
      const named = t.replace(LEAD, ""), cut = named.search(ENDS);
      return (cut > 0 ? named.slice(0, cut) : named).replace(/^(?:so|and|but)\s+/i, "").trim();
    });
    return bare.map((name2) => AT_ONCE.test(final) ? final.replace(new RegExp(`${POINTING.source}(?: both\\b)?`, "i"), () => name2) : `${name2} ${final}`);
  }
  const end = (at > 0 ? final.slice(at) : "") + (tail && `, ${tail}`);
  return things.map((t, i) => `${i ? `${lead} ` : ""}${t}${end}`.replace(/\b(?:both|all three|all(?= (?:go|come|be|leave|sit|move)\b))\s+/gi, "").trim());
}
var complete = (text) => FRONT.test(text) || RESULT.test(text);
var chat = (text) => CHAT.test(text.trim());
var alone = (text) => complete(text) || /^(?:who|what|which|where|when|how|is|are|do|does|did|have|has)/i.test(text.trim()) || text.trim().split(/\s+/).length > 3;
var SAID = {
  first: new RegExp("(?:to|at|on|near) (?:the )?(?:very |page |screen )*(?:top|start|front)\\b|\\b(?:up|on) top\\b|\\bfirst(?: (?:please|pls))?$|\\b(?:above|over|before) (?:all (?:of )?)?(?:the )?(?:rest|others|everything(?: else)?|all else)\\b", "i"),
  last: new RegExp("(?:to|at|on|near|down) (?:the )?(?:very |page |screen )*(?:bott?om|end)\\b|\\blast(?: (?:please|pls))?$|\\b(?:below|under|underneath|beneath|after) (?:all (?:of )?)?(?:the )?(?:rest|others|everything(?: else)?|all else)\\b", "i"),
  bigger: /\b(?:big+er|larger|wider|enlarge|expand|widen)\b(?! than)|\b(?:make|want|need|get|have|like)\b.*\b(?:huge|massive|enormous|giant|(?<!\b(?:so|too|that|as|how|less|this|not|be) )(?:big|large)(?! (?:order|spend|number|sale|cust)))\b|\btoo (?:small|tiny|little|narrow)\b/i,
  smaller: /\b(?:smaller|narrower|shrink|shrunk|half the size|hogging)\b(?! than)|\b(?:too|way too|kinda|pretty|that) (?:big|large|wide|huge|massive)\b|(?<!\b(?:make|want|need|have|like)\b.*)\b(?:so|really) (?:big|large|wide|huge|massive)\b|\bsize down\b/i
};
var AWAY2 = new RegExp(`^${TELLS}${POLITE}(?:hide|remove|delete|ditch|lose|bin|chuck|scrap|dump|kill|axe|get rid of|drop|(?:do not|don't|don\u2019t|dont|no longer) (?:need|want)|take\\b.*\\b(?:off|away|out|down))\\b|\\b(?:can|could|should|may) (?:just |now )?(?:go|leave|disappear)(?: (?:now|too|please|pls|thanks|away|completely))*$|\\sgone$`, "i");
function said(text) {
  const plain = text.trim().replace(/[.!?]+$/, ""), all = Object.keys(SAID).filter((k) => SAID[k].test(plain));
  if (/^(?:who|what|which|where|when|why|how|is|are|did|do we|does)\b|\w(?:est|iest) (?:first|last|at|on)\b|\b(?:not|isnt|isn't|doesnt|doesn't|dont have|don't have|shouldnt|shouldn't|neednt|needn't) (?:have to |need to )?(?:be )?/i.test(plain))
    return void 0;
  return all.length > 1 ? void 0 : all[0] ?? (AWAY2.test(plain) ? "remove" : void 0);
}
var pointing = (text) => new RegExp(POINTING.source, "i").test(text);
var upward = (text) => /\b(?:top|first|start|above everything)\b/i.test(text);

// ../malleabo/packages/ai/dist/index.js
import { changesPage, listPages, propose } from "./core.js";

// ../malleabo/packages/ai/dist/words.js
var INTENTS = [
  ["place", /\b(next to|beside|above|below|under|swap)\b/],
  ["pin", /\b(add|put|pin)\b.*\b(sidebar|menu)\b/],
  ["unpin", /\b(remove|hide|take|drop|unpin)\b.+\b(from|out of|off)\b.*\b(sidebar|menu)\b/],
  ["dock", /\b(to|on|at) the (left|right|top|bottom)\b/],
  ["go", /\b(open|go to|take me|back to)\b/],
  ["screen", /\b(compact|tighter|roomier|undo|go back|clear everything|start over|dark|light)\b/],
  ["remove", /\b(remove|hide|drop|delete|lose|without|get rid)\b/],
  ["bigger", /\b(bigger|larger|enlarge)\b/],
  ["smaller", /\b(smaller|shrink)\b/],
  ["first", /\b(first|top of|to the top|at the top)\b/],
  ["last", /\b(last|bottom)\b/],
  ["show", /./]
];
var SCREENS = [["compact", /compact|tighter/], ["roomy", /roomier/], ["undo", /undo|go back/], ["clear", /clear|start over/], ["other", /./]];
var COMMON = new Set("the an and or of to in on at is are was for me my our we us it its this that show see want need how what which who with no not all one".split(" "));
var stems = (text) => new Set((text.toLowerCase().match(/[a-z]{2,}|\d+/g) ?? []).filter((w) => !COMMON.has(w)).map((w) => w.replace(/(ies|s)$/, "")));
var matchWords = async (state, questions2) => {
  if (questions2.menu)
    return {};
  const text = typeof state === "object" && state && "request" in state ? String(state.request).toLowerCase() : "", words2 = stems(text);
  let said2 = words2;
  const overlap = (about) => [...stems(about)].filter((w) => said2.has(w)).length;
  const answer = (name2, q) => {
    if (name2 === "helps")
      return { type: "noul", noul: 1 };
    if (q.type === "noul")
      return { type: "noul", noul: name2 === "several" ? /,|\band\b/.test(text) ? 0.8 : 0.1 : overlap(q.instructions.split("? ")[1] ?? "") ? 0.9 : 0.1 };
    const [, one = "", two = ""] = /^(.*?)\b(?:next to|beside|above|below|under|and|with)\b(.*)$/.exec(text) ?? [];
    if (name2 === "mover" || name2 === "near")
      said2 = stems(name2 === "mover" ? one : two);
    else
      said2 = words2;
    const options = Object.keys(q.criteria), rule = name2 === "intent" ? INTENTS : name2 === "screen" ? SCREENS : null;
    let choice = rule?.find(([option, r]) => option in q.criteria && r.test(text))?.[0];
    if (!choice) {
      const none = options.filter((o) => o === "missing" || o.startsWith("(")), scored = options.filter((o) => !none.includes(o)).map((o) => ({ o, n: 2 * overlap(o.replace(/(?<=[a-z0-9])(?=[A-Z])/g, " ")) + overlap(q.criteria[o]) })).sort((a, b) => b.n - a.n);
      choice = scored[0]?.n ? scored[0].o : /\b(it|that|this)\b/.test(text) && "(that)" in q.criteria ? "(that)" : none[0] === "(that)" ? "(absent)" : none[0] ?? options[0];
    }
    return { type: "choice", choice, probabilities: Object.fromEntries(options.map((o) => [o, o === choice ? 0.9 : 0.1 / Math.max(1, options.length - 1)])) };
  };
  return Object.fromEntries(Object.entries(questions2).map(([name2, q]) => [name2, answer(name2, q)]));
};

// ../malleabo/packages/ai/dist/ask.js
var record = (x) => typeof x === "object" && x !== null;
function httpAsk(url, send = (...args) => fetch(...args)) {
  return async (input) => {
    const r = await send(url, { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
    const out = await r.json().catch(() => null);
    if (!r.ok || !record(out))
      throw new Error(record(out) && typeof out.error === "string" ? out.error : `Request failed (${r.status})`);
    return out;
  };
}

// ../malleabo/packages/ai/dist/small.js
var Beyond = class extends Error {
};
var SCREENS2 = ["compact", "roomy", "undo", "clear"];
var SETS = /\b(days?|weeks?|weekly|months?|monthly|quarters?|years?|yearly|today|yesterday|since|theme|colou?rs?|mode|darke?r?|lighte?r?|bright(er)?)\b/;
var LISTS = /\b(and|then|plus)\b/;
var several = (text) => {
  const parts = text.split(/[,;]/).map((t) => t.trim()).filter(Boolean);
  return LISTS.test(text) || parts.length > 1 && parts.every((t) => t.split(/\s+/).length <= 4 && !/\b(it|this|that|these|those|too|please|thanks|hey|hi|ok|no|yes)\b/.test(t));
};
var VERB = /^(?:(?:please|can you|could you|just) )*((?:hide|remove|delete|drop|lose|ditch|get rid of|take off|shrink|enlarge|expand|show|add) )/;
var plainly = (text) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
var erf = (x) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
};
function softmax(z) {
  const top = Math.max(...z), e = z.map((v) => Math.exp(v - top)), sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}
function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++)
    s += a[i] * b[i];
  return s;
}
function unit(v) {
  const s = Math.sqrt(dot(v, v)) || 1;
  return v.map((x) => x / s);
}
function smallModel(buffer) {
  const size = new DataView(buffer).getUint32(0, true), at = 4 + size, H = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, size)));
  const tensors = new Map(Object.entries(H.tensors).map(([name2, [shape, offset]]) => {
    const [rows = 0, cols] = shape;
    if (cols === void 0)
      return [name2, new Float32Array(buffer, at + offset, rows)];
    const scale = new Float32Array(buffer, at + offset, rows), whole = new Int8Array(buffer, at + offset + rows * 4, rows * cols), w = new Float32Array(rows * cols);
    for (let r = 0, i = 0; r < rows; r++)
      for (let c = 0; c < cols; c++, i++)
        w[i] = whole[i] * scale[r];
    return [name2, w];
  }));
  const T = (name2) => {
    const t = tensors.get(name2);
    if (!t)
      throw new Error(`The model file has no "${name2}"`);
    return t;
  };
  const vocab = new Map(H.vocab.map((t, i) => [t, i])), D = T("bert.embeddings.LayerNorm.weight").length;
  function pieces(text) {
    const words2 = text.normalize("NFD").replace(/\p{Mn}/gu, "").toLowerCase().replace(/[\p{Cc}\p{Cf}]/gu, (c) => /\s/.test(c) ? " " : "").replace(/[\p{P}$+<=>^`|~]/gu, " $& ").split(/\s+/).filter(Boolean), out = [];
    for (const w of words2) {
      const own = [];
      for (let i = 0; i < w.length; ) {
        let j = w.length;
        while (j > i && !vocab.has((i ? "##" : "") + w.slice(i, j)))
          j--;
        if (j === i) {
          own.splice(0, Infinity, vocab.get("[UNK]"));
          break;
        }
        own.push(vocab.get((i ? "##" : "") + w.slice(i, j)));
        i = j;
      }
      out.push(...own);
    }
    return [vocab.get("[CLS]"), ...out.slice(0, H.max - 2), vocab.get("[SEP]")];
  }
  function linear(x, name2) {
    const w = T(`${name2}.weight`), b = T(`${name2}.bias`), out = b.length, n = w.length / out, rows = x.length / n, y = new Float32Array(rows * out);
    for (let r = 0; r < rows; r++)
      for (let o = 0; o < out; o++) {
        let s = b[o], i = r * n, k = o * n;
        for (const end = k + n; k < end; k += 4, i += 4)
          s += x[i] * w[k] + x[i + 1] * w[k + 1] + x[i + 2] * w[k + 2] + x[i + 3] * w[k + 3];
        y[r * out + o] = s;
      }
    return y;
  }
  function norm(x, name2) {
    const g = T(`${name2}.weight`), b = T(`${name2}.bias`);
    for (let r = 0; r < x.length; r += D) {
      let m = 0, v = 0;
      for (let i = 0; i < D; i++)
        m += x[r + i];
      m /= D;
      for (let i = 0; i < D; i++)
        v += (x[r + i] - m) ** 2;
      v = Math.sqrt(v / D + 1e-12);
      for (let i = 0; i < D; i++)
        x[r + i] = (x[r + i] - m) / v * g[i] + b[i];
    }
    return x;
  }
  const add = (x, y) => {
    for (let i = 0; i < x.length; i++)
      x[i] += y[i];
    return x;
  };
  function attend(x, name2) {
    const q = linear(x, `${name2}.self.query`), k = linear(x, `${name2}.self.key`), v = linear(x, `${name2}.self.value`), n = x.length / D, d = D / H.heads, y = new Float32Array(x.length), z = new Array(n);
    for (let h = 0; h < D; h += d)
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          let s = 0;
          for (let c = h; c < h + d; c++)
            s += q[i * D + c] * k[j * D + c];
          z[j] = s / Math.sqrt(d);
        }
        softmax(z).forEach((p, j) => {
          for (let c = h; c < h + d; c++)
            y[i * D + c] += p * v[j * D + c];
        });
      }
    return linear(y, `${name2}.output.dense`);
  }
  function encode(text) {
    const ids = pieces(text), n = ids.length, words2 = T("bert.embeddings.word_embeddings.words"), up = T("bert.embeddings.word_embeddings.up"), R = up.length / D, place = T("bert.embeddings.position_embeddings.weight");
    let x = new Float32Array(n * D);
    ids.forEach((id, t) => {
      for (let r = 0; r < R; r++) {
        const a = words2[id * R + r];
        for (let i = 0; i < D; i++)
          x[t * D + i] += a * up[r * D + i];
      }
      for (let i = 0; i < D; i++)
        x[t * D + i] += place[t * D + i];
    });
    norm(x, "bert.embeddings.LayerNorm");
    for (let l = 0; l < H.layers; l++) {
      const L = `bert.encoder.layer.${l}`;
      x = norm(add(attend(x, `${L}.attention`), x), `${L}.attention.output.LayerNorm`);
      const h = linear(x, `${L}.intermediate.dense`);
      for (let i = 0; i < h.length; i++)
        h[i] *= 0.5 * (1 + erf(h[i] / Math.SQRT2));
      x = norm(add(linear(h, `${L}.output.dense`), x), `${L}.output.LayerNorm`);
    }
    const mean = new Float32Array(D);
    for (let i = 0; i < x.length; i++)
      mean[i % D] += x[i] / n;
    return { mean, rows: x };
  }
  function apart2(rows) {
    const all = linear(rows.subarray(D, rows.length - D), "word"), d = T("word.bias").length;
    return Array.from({ length: all.length / d }, (_, i) => unit(all.subarray(i * d, (i + 1) * d)));
  }
  const known = /* @__PURE__ */ new Map();
  async function read(texts) {
    let since = Date.now();
    for (const text of texts) {
      if (known.has(text))
        continue;
      if (known.size > 2e3)
        known.clear();
      if (Date.now() - since > 12) {
        await new Promise((r) => setTimeout(r));
        since = Date.now();
      }
      const { mean, rows } = encode(text);
      known.set(text, { whole: unit(linear(mean, "option")), words: apart2(rows) });
    }
    return texts.map((t) => known.get(t) ?? { whole: unit(linear(encode(t).mean, "option")), words: apart2(encode(t).rows) });
  }
  const decide = async (state, questions2) => {
    const about = state, { intent, widget, target } = questions2;
    if (questions2.menu)
      throw new Beyond();
    if (questions2.helps)
      return {};
    if (intent?.type !== "choice" || widget?.type !== "choice" || questions2.mover)
      throw new Beyond();
    const said2 = (about["part of"] !== void 0 && !VERB.test(about.request.toLowerCase()) ? VERB.exec(about["part of"].toLowerCase())?.[1] ?? "" : "") + about.request, low = plainly(said2);
    if (questions2.page && NAV.test(low))
      throw new Beyond();
    const set = new Map(Object.entries(questions2).flatMap(([name2, q]) => {
      const value = q.type === "choice" && name2.startsWith("setting:") ? Object.keys(q.criteria).find((k) => !k.startsWith("(") && low.includes(plainly(q.criteria[k]))) : void 0;
      return value === void 0 ? [] : [[name2, value]];
    })), rest = [...set.values()].reduce((left, v) => left.replace(plainly(v), "  "), low);
    if (Object.keys(questions2).some((name2) => name2.startsWith("setting:")) && SETS.test(rest))
      throw new Beyond();
    if (beyond(said2))
      throw new Beyond();
    const { mean, rows } = encode(said2), words2 = apart2(rows), asks = { widget: unit(linear(mean, "ask_widget")), value: unit(linear(mean, "ask_value")) };
    const fit = async (texts, as) => (await read(texts)).map((o) => {
      const late = words2.length ? words2.reduce((s, w) => s + (o.words.length ? Math.max(...o.words.map((x) => dot(w, x))) : -1), 0) / words2.length : 0, i = as === "widget" ? 0 : 1;
      return (dot(asks[as], o.whole) + H.mix[i] * late) * Math.exp(H.scale[i]);
    });
    const answer = (options, chances) => ({ type: "choice", choice: options[chances.indexOf(Math.max(...chances))], probabilities: Object.fromEntries(options.map((o, i) => [o, chances[i]])) });
    const only = (option) => ({ type: "choice", choice: option, probabilities: { [option]: 1 } });
    const p = softmax([...linear(mean, "intent")]), chance3 = (name2) => p[H.intents.indexOf(name2)] ?? 0, out = {};
    const whole = SCREENS2.reduce((s, k) => s + chance3(k), 0), kinds = Object.keys(intent.criteria);
    out.intent = answer(kinds, kinds.map((k) => k === "screen" ? whole : chance3(k)));
    const listed = Object.keys(widget.criteria).filter((k) => k !== "missing");
    out.widget = answer([...listed, "missing"], softmax([...await fit(listed.map((k) => widget.criteria[k]), "widget"), H.none[0]]));
    if (target?.type === "choice") {
      const ids = Object.keys(target.criteria).filter((k) => !k.startsWith("("));
      out.target = answer([...ids, "(absent)", "(that)"], softmax([...await fit(ids.map((k) => target.criteria[k]), "widget"), H.none[1], linear(mean, "points")[0]]));
    }
    const likely = (type) => listed.reduce((s, k, i) => s + (k === type || k.startsWith(`${type}: `) ? chanceOf(out.widget, listed[i]) : 0), 0);
    for (const [name2, q] of Object.entries(questions2)) {
      if (Object.hasOwn(out, name2))
        continue;
      if (q.type === "noul") {
        out[name2] = { type: "noul", noul: name2 === "several" && several(about.request.toLowerCase()) ? 1 : 0 };
        continue;
      }
      const options = Object.keys(q.criteria);
      if (name2 === "screen") {
        out[name2] = answer(options, options.map((k) => whole && SCREENS2.includes(k) ? chance3(k) / whole : 0));
        continue;
      }
      if (name2.startsWith("setting:")) {
        out[name2] = only(set.get(name2) ?? "(unsaid)");
        continue;
      }
      const [type, prop] = name2.split("."), unsaid = options.includes("(unsaid)") ? "(unsaid)" : options.includes("(none)") ? "(none)" : options[0];
      if (prop === void 0 || likely(type) < 0.02) {
        out[name2] = only(unsaid);
        continue;
      }
      const values2 = options.filter((k) => !k.startsWith("(")), label = prop.replace(/(?<=[a-z0-9])(?=[A-Z])/g, " ").replace(/[_-]/g, " ").toLowerCase();
      const typed = values2.every((v) => low.includes(` ${v} `)), fits = typed ? [(await fit([`${label}: how many`], "value"))[0]] : await fit(values2.map((v) => `${label}: ${q.criteria[v]}`), "value");
      const all = softmax([...fits, H.none[2]]);
      out[name2] = typed ? answer([values2[0], "(unsaid)"], all) : answer([...values2, "(unsaid)"], all);
    }
    return out;
  };
  return { decide, cut: H.cut };
}
var chanceOf = (a, option) => a?.type === "choice" ? a.probabilities[option] ?? 0 : 0;
async function loadSmall(url) {
  const r = await fetch(url);
  if (!r.ok)
    throw new Error(`Couldn't load the small model (${r.status})`);
  return smallModel(await r.arrayBuffer());
}
async function trySmall(request, model) {
  const { decide, cut } = model ?? { decide: () => Promise.reject(new Beyond()), cut: 1 };
  try {
    const out = await interpret(request, decide, { act: cut, ask: cut });
    return out.kind === "do" && !out.unsure || out.kind === "same" ? out : null;
  } catch (e) {
    if (e instanceof Beyond)
      return null;
    throw e;
  }
}
var readAhead = async (here, model) => void await trySmall({ text: "anything", ...here }, model);
function smallFirst(model, then, { place } = {}) {
  let ready, reading = model;
  const settle = (turn) => turn.then(async () => {
    if (reading === turn)
      ready = await model;
  }, (e) => console.error(e));
  void settle(reading);
  return Object.assign(async (...[input, here]) => here && await trySmall({ text: input.text, last: input.last, ...here, ...place && { place } }, ready) || then(input, here), { prepare(here) {
    ready = void 0;
    void settle(reading = model.then((m) => readAhead(here, m)));
  } });
}

// ../malleabo/packages/ai/dist/index.js
var LIMITS = { act: 0.37, ask: 0.15 };
var SCREEN = {
  compact: ["Tighter: fit more on the screen, smaller gaps", "Make everything more compact"],
  roomy: ["Roomier: it all feels crowded, bigger gaps", "Give everything more room"],
  undo: ["Go back: take back the last change", "Undo the last change"],
  clear: ["Wipe it: remove every widget and start again", "Remove everything"]
};
var WIPES = /\b(?:all|every(?:thing|one)?|each|clear|clean|empty|blank|wipe|erase|reset|scratch|fresh|start (?:over|again|from)|begin again|nothing|bare|whole|entire|lot|rest)\b/i;
var MOVES = {
  remove: ["Take one thing off the screen. They say it can go, is pointless, isn't wanted or isn't needed any more", "Remove"],
  bigger: ["Make one thing larger. They say it is too small, squashed or hard to read", "Make bigger:"],
  smaller: ["Make one thing smaller. They say it is too big or takes up too much space", "Make smaller:"],
  first: ["Move one thing to the top, or above the rest", "Move to the top:"],
  last: ["Move one thing to the bottom, or below the rest", "Move to the bottom:"]
};
var titled = (type, def) => def.name ?? words(type);
var words = (name2) => name2.replace(/(?<=[a-z0-9])(?=[A-Z])/g, " ").replace(/[_-]/g, " ").toLowerCase();
var range = (spec) => "min" in spec;
var choosable = (def) => Object.entries(def.props).filter(([, spec]) => !("maxLength" in spec));
var NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, dozen: 12, fifteen: 15, twenty: 20, thirty: 30, fifty: 50, hundred: 100 };
var numbers = (text) => [...text.toLowerCase().matchAll(/\d+|[a-z]+/g)].map(([t]) => /^\d/.test(t) ? Number(t) : NUMBERS[t]).filter((n) => n !== void 0);
var meaning = (def, prop, value) => def.meanings?.[prop]?.[String(value)];
function describe(node, catalog) {
  const def = catalog.widgets[node.type], shown = choosable(def).filter(([p]) => node.props[p] !== void 0).map(([p, spec]) => `${words(p)} ${words(String(node.props[p]))}`);
  return `${node.props.title && !def.props.title ? `"${node.props.title}". ` : ""}${titled(node.type, def)}: ${def.about}${shown.length ? ` (${shown.join(", ")})` : ""}`;
}
function name(type, props, def, numbers2 = false) {
  const said2 = choosable(def).filter(([p]) => typeof props[p] === "string" && props[p] !== "all" || numbers2 && typeof props[p] === "number").map(([p]) => typeof props[p] === "number" ? `${words(p)} ${props[p]}` : words(String(props[p])));
  return [titled(type, def), ...said2].join(", ");
}
function variants(type, def) {
  const base = { key: type, text: `${titled(type, def)}: ${def.about}` };
  const first = choosable(def).find((x) => !range(x[1]) && typeof x[1][0] === "string");
  if (!first)
    return [base];
  const [prop, spec] = first;
  return [base, ...spec.map((value) => ({ key: `${type}: ${value}`, prop, value, text: `${titled(type, def)}, ${meaning(def, prop, value) ? `${words(String(value))}: ${meaning(def, prop, value)}` : `${words(prop)} ${words(String(value))}. ${def.about}`}` }))];
}
var pagesOf = ({ catalog, tree }) => {
  const pages = listPages(catalog, tree);
  return pages.length > 1 ? pages : [];
};
var opening = ({ id, pinned, movable }) => movable && !pinned ? [{ op: "pin", page: id }] : [];
var pillsOf = (pages) => {
  const pills = pages.filter((p) => p.pinned || p.movable);
  return pills.length > 1 ? pills : [];
};
var dockable = (catalog) => Object.entries(catalog.widgets).filter(([, def]) => (def.sides?.length ?? 0) > 1);
var RELATIONS = {
  // "swap the sales graph for visits" puts something else there.
  swap: [/\b(swap|switch|trade|exchange)\b(?!.*\bfor\b)/i, ""],
  above: [/\b(above|on top of|over the)\b/i, "above"],
  below: [/\b(below|under|underneath|beneath)\b/i, "below"],
  before: [/\b(left of|before|in front of)\b/i, "to the left of"],
  next: [/\b(next to|beside|besides|alongside|right of|after|behind)\b/i, "next to"]
};
var BY_ALL = /\b(above|on top of|over|below|under|underneath|beneath|before|after)\s+(\w+\s+){0,2}?(everything|anything|all|rest|others?)\b/i;
var relationIn = ({ text, ...request }) => BY_ALL.test(text) || /\b(sidebar|side bar|menu|navigation|nav|tabs?|pills?|chips?)\b/i.test(text) && calledPages({ text, ...request }).length ? void 0 : Object.keys(RELATIONS).find((k) => RELATIONS[k][0].test(text));
function questions(request) {
  const { text, catalog, tree } = request, pages = pagesOf(request), sided = dockable(catalog), sides = [...new Set(sided.flatMap(([, def]) => def.sides))];
  const side = Object.entries(catalog.widgets).filter(([, def]) => def.sides).map(([type, def]) => titled(type, def));
  const settings = Object.entries(catalog.settings ?? {});
  const widgets = Object.entries(catalog.widgets), out = {
    intent: {
      type: "choice",
      instructions: "The user typed this into their dashboard. What should happen to the dashboard?",
      criteria: {
        show: `Show something, or change what a widget shows: which items, which period, how many, what kind of chart. Any topic, question, worry or problem that a widget would inform them about counts${side.length ? `. So does bringing back the ${side.join(" or ")}` : ""}`,
        ...Object.fromEntries(Object.entries(MOVES).map(([k, [meaning2]]) => [k, meaning2])),
        ...pages.length && { go: `Open another page. They name one of the app's pages (${pages.map((p) => p.name).join(", ")}) or ask to go there` },
        ...pages.some((p) => p.movable) && { pin: "Add a page to the sidebar or menu, or show its pill, tab, button or link. They mention one of those", unpin: "Take a page out of the sidebar or menu, or hide its pill, tab, button or link" },
        ...pillsOf(pages).length && { order: "Change the order of the pages in the sidebar or menu: put one first, last, above or below another one, or swap two. They name a page, the sidebar or the menu" },
        ...sided.length && { dock: `Move the ${sided.map(([type, def]) => titled(type, def)).join(" or ")} to another side of the screen: ${sides.join(", ")}` },
        screen: `Change the screen as a whole: tighter, roomier, undo, or wipe everything${settings.map(([, s]) => `. Or its ${s.about}: ${s.values.map((v) => words(String(v))).join(", ")}`).join("")}`,
        other: "Nothing. They want advice, a reason why, a prediction, a file, small talk, or a job done in the business, such as sending, paying, booking or cancelling"
      }
    },
    several: { type: "noul", instructions: "Does the user ask for two or more separate things, or name two or more widgets?" },
    screen: { type: "choice", instructions: "If they want to change the screen as a whole, how?", criteria: { ...Object.fromEntries(Object.entries(SCREEN).map(([k, [meaning2]]) => [k, meaning2])), ...settings.length && { other: `Something else, such as its ${settings.map(([, s]) => s.about).join(" or ")}` } } },
    widget: {
      type: "choice",
      instructions: "Which of these shows what the user is talking about? Go by what they need to know, not by matching words.",
      criteria: { ...Object.fromEntries(widgets.flatMap(([type, def]) => variants(type, def).map((v) => [v.key, v.text]))), missing: "None of them: what they want to see isn't here" }
    }
  };
  if (tree.nodes.length)
    out.target = {
      type: "choice",
      instructions: "Which widget on the user's screen are they talking about?",
      criteria: {
        ...Object.fromEntries(tree.nodes.map((n) => [n.id, describe(n, catalog)])),
        "(that)": 'They point without saying which: "this", "that one", "it"',
        "(absent)": "Something that isn't on the screen"
      }
    };
  if (pages.length)
    out.page = {
      type: "choice",
      instructions: "Which page of the app do they name?",
      criteria: { ...Object.fromEntries(pages.map((p) => [p.id, p.about ? `${p.name}: ${p.about}` : p.name])), "(none)": "They don't name a page, or it isn't in this list" }
    };
  const pills = pillsOf(pages);
  if (pills.length) {
    out.moved = { type: "choice", instructions: "If they want another order of the pages in the sidebar, which page should move?", criteria: { ...Object.fromEntries(pills.map((p) => [p.id, p.name])), "(none)": "They don't say which page should move" } };
    out.spot = {
      type: "choice",
      instructions: "Where among the other pages in the sidebar should it go?",
      criteria: {
        first: "First, at the top, above all the others",
        last: "Last, at the bottom, below all the others",
        ...Object.fromEntries(pills.flatMap((p) => [[`above ${p.id}`, `Above or before ${p.name}`], [`below ${p.id}`, `Below or after ${p.name}`], [`swap ${p.id}`, `Trade places with ${p.name}`]])),
        alphabet: "Sort all of them by name, from A to Z",
        "(unsaid)": "They don't say where"
      }
    };
  }
  if (sided.length)
    out.side = { type: "choice", instructions: "Which side of the screen do they name?", criteria: { ...Object.fromEntries(sides.map((s) => [s, s])), "(unsaid)": "They don't name a side" } };
  for (const [name2, { about, values: values2 }] of settings)
    out[`setting:${name2}`] = {
      type: "choice",
      instructions: `Which ${about} do they ask for?`,
      criteria: { ...Object.fromEntries(values2.map((v) => [String(v), words(String(v))])), "(unsaid)": `They don't mention the ${about}` }
    };
  const onPage = tree.nodes.filter((n) => !n.side);
  const relation = relationIn(request);
  if (relation && onPage.length) {
    const nodes = Object.fromEntries(onPage.map((n) => [n.id, describe(n, catalog)]));
    const absent = widgets.filter(([, def]) => !def.sides).flatMap(([type, def]) => variants(type, def).filter((v) => !onPage.some((n) => n.type === type && (!v.prop || n.props[v.prop] === v.value))).map((v) => [`new ${v.key}`, `Not on the screen yet. ${v.text}`]));
    out.intent.criteria.place = "Put one widget next to, above, below, before or after another widget, or let two of them trade places";
    out.mover = {
      type: "choice",
      instructions: relation === "swap" ? "They want two widgets to trade places. Which one do they name first?" : "They want to place one widget by another one. Which widget should move, or be added there?",
      criteria: { ...nodes, ...relation !== "swap" && Object.fromEntries(absent), "(that)": 'They point without saying which: "this", "that one", "it"', "(none)": "They don't say, or it isn't here" }
    };
    out.near = { type: "choice", instructions: relation === "swap" ? "They want two widgets to trade places. Which one do they name second?" : `Which widget should it go ${RELATIONS[relation][1]}?`, criteria: { ...nodes, "(none)": "They don't say, or it isn't here" } };
  }
  const found = numbers(text);
  for (const [type, def] of widgets) {
    const listed = variants(type, def)[1]?.prop;
    for (const [prop, spec] of choosable(def)) {
      if (prop === listed)
        continue;
      const values2 = range(spec) ? [...new Set(found)].filter((n) => n >= spec.min && n <= spec.max) : spec;
      if (!values2.length)
        continue;
      out[`${type}.${prop}`] = {
        type: "choice",
        instructions: `For the ${titled(type, def)}, which ${words(prop)} do they ask for?`,
        criteria: {
          ...Object.fromEntries(values2.map((v) => [String(v), meaning(def, prop, v) ?? words(String(v))])),
          "(unsaid)": `They don't say which ${words(prop)}`,
          ...!range(spec) && typeof spec[0] === "string" && { "(other)": `They ask for a ${words(prop)} that isn't in this list` }
        }
      };
    }
  }
  return out;
}
var TIE = 0.75;
var HEED = 0.7;
var HELPS2 = { offer: 0.2, sure: 0.3, clear: 0.7 };
var ABSENT = 0.7;
var chance2 = (a, option) => a?.type === "choice" && Object.hasOwn(a.probabilities, option) ? a.probabilities[option] : 0;
function values(type, def, answers) {
  const props = {}, all = variants(type, def), sum = all.reduce((s, v) => s + chance2(answers.widget, v.key), 0);
  let p = 1;
  const top = all.reduce((a, b) => chance2(answers.widget, b.key) > chance2(answers.widget, a.key) ? b : a);
  if (top.prop && sum) {
    if (chance2(answers.widget, top.key) / sum >= 0.5)
      props[top.prop] = top.value;
    else
      p *= 0.7;
  }
  for (const [prop, spec] of choosable(def)) {
    const a = answers[`${type}.${prop}`];
    if (a?.type !== "choice")
      continue;
    const sure = chance2(a, a.choice);
    if (a.choice === "(other)" && sure >= 0.6)
      return null;
    if (a.choice === "(unsaid)" || a.choice === "(other)")
      continue;
    if (sure < 0.5) {
      p *= 0.8;
      continue;
    }
    props[prop] = range(spec) ? Number(a.choice) : spec.find((v) => String(v) === a.choice);
  }
  return { props, p };
}
function show(type, props, { text, catalog, tree, place }, target) {
  const def = catalog.widgets[type], subject = Object.keys(props).filter((p) => typeof props[p] === "string");
  const same = tree.nodes.filter((n) => n.type === type), there = same.find((n) => subject.every((p) => n.props[p] === props[p])) ?? same.find((n) => chance2(target, n.id) >= 0.6);
  if (there)
    return Object.entries(props).filter(([p, v]) => there.props[p] !== v).map(([prop, value]) => ({ op: "set", id: there.id, prop, value }));
  const stem = [type, ...subject.map((p) => String(props[p]))].map(words).join(" ").replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "").slice(0, 26) || "widget";
  let id = stem;
  for (let n = 2; id === "start" || tree.nodes.some((x) => x.id === id); n++)
    id = `${stem}-${n}`;
  const size = arriving(text, def.sizes);
  return [{ op: "insert", id, type, ...size && { size }, ...Object.keys(props).length && { props }, ...place === "start" && { after: "start" } }];
}
var LARGE = /\b(?:huge|massive|enormous|giant|(?:really|very|super|extra|nice(?: and)?|as) (?:big|large)|(?:a|the|my|make (?:it|that|them)) (?:big|large))\b(?! (?:number|figure|total|one|orders?|spend|cust|sale|deal))/i;
var TINY = /\b(?:a|make (?:it|that|them)|really|very|nice(?: and)?) (?:small|tiny)\b(?! (?:number|figure|orders?|one))/i;
var arriving = (text, sizes) => {
  const order = ["s", "m", "l"].filter((x) => sizes.includes(x));
  return LARGE.test(text) ? order.at(-1) : TINY.test(text) ? order[0] : void 0;
};
var GROW = /\b(expand|enlarge|widen|stretch|grow|bigger|larger|wider|maximi[sz]e|blow up|full[- ]?(width|size|row|screen)|(whole|entire|full) (row|width))\b/i;
var SHRINK = /\b(half (the|its) size|half as (big|large|wide)|shrink|smaller|narrower|narrow|minimi[sz]e|collapse|compress)\b/i;
function sizeNamed(text, sizes, now) {
  const size = sizeSaid(text, sizes);
  return size && DOWN.test(text) && "sml".indexOf(size) >= "sml".indexOf(now) ? void 0 : size;
}
var DOWN = /\b(down|half (the|its) size|half as (big|large|wide)|smaller|shrink|narrower|less|too (big|wide|large|much)|tak(es|e|ing) up (too|so|half|most|all))\b/i;
function sizeSaid(text, sizes) {
  if (/\b(full|whole|entire|all the way|across|maximum|max|maximi[sz]e|(big|wide|large) as|biggest|largest|widest)\b/i.test(text))
    return sizes.at(-1);
  if (/\b(small|narrow|tiny) as|\b(smallest|narrowest|minimum|minimi[sz]e|quarter)\b/i.test(text))
    return sizes[0];
  return /\bhalf\b/i.test(text) && sizes.includes("m") ? "m" : void 0;
}
function moveOps(move, node, { catalog, tree, text }) {
  if (move === "remove")
    return [{ op: "remove", id: node.id }];
  if (node.side && (move === "first" || move === "last")) {
    const side = move === "first" ? "top" : "bottom";
    return node.side !== side && catalog.widgets[node.type].sides?.includes(side) ? [{ op: "dock", id: node.id, side }] : [];
  }
  const nodes = tree.nodes.filter((n) => !n.side);
  if (move === "first")
    return nodes[0]?.id === node.id ? [] : [{ op: "move", id: node.id, after: "start" }];
  if (move === "last")
    return nodes.at(-1)?.id === node.id ? [] : [{ op: "move", id: node.id }];
  const order = ["s", "m", "l"], sizes = order.filter((s) => catalog.widgets[node.type].sizes.includes(s)), to = sizeNamed(text, sizes, node.size) ?? (move === "bigger" && LARGE.test(text) ? sizes.at(-1) : void 0) ?? sizes[sizes.indexOf(node.size) + (move === "bigger" ? 1 : -1)];
  return to && to !== node.size ? [{ op: "resize", id: node.id, size: to }] : [];
}
var POINTS = /\b(it|that|those|these|them|this(?! (week|month|year|quarter|morning)))\b/i;
var plainly2 = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function pageWords(request) {
  const names = pagesOf(request).map((p) => plainly2(p.name));
  let said2 = ` ${plainly2(request.text)} `;
  for (const [type, def] of Object.entries(request.catalog.widgets))
    if (!names.includes(plainly2(titled(type, def))))
      said2 = said2.replaceAll(` ${plainly2(titled(type, def))} `, " | ");
  return said2;
}
function calledPages(request) {
  const said2 = pageWords(request);
  return pagesOf(request).filter((p) => said2.includes(` ${plainly2(p.name)} `));
}
function spelled(request) {
  const pages = pagesOf(request);
  if (!pages.length)
    return request;
  const { widgets, settings = {} } = request.catalog, known = new Set(plainly2([...Object.entries(widgets).flatMap(([type, def]) => [titled(type, def), shows(type, def)]), ...Object.values(settings).flatMap((x) => x.values.map(String)), ...pages.flatMap((x) => [x.name, x.about ?? ""])].join(" ")).split(" "));
  return { ...request, text: respell(request.text, pages.map((x) => x.name), (word) => known.has(word)) };
}
var PILL = "(?:(?:menu|nav|navigation|sidebar|side bar) )?(?:pill|tab|button|link|chip|shortcut|icon|menu item|nav item|sidebar item|menu entry|entry)s?";
var HIDE = /\b(hide|remove|delete|drop|get rid of|take (away|out|off)|lose|ditch|kill|disable|turn off|unpin|(dont|don t|do not) (want|need)|no more|close)\b/;
var OPEN2 = /\b(open|click|press|tap|go to|hit|select|take me to)\b/;
var ADD = /\b(add|show|give me|enable|turn on|bring( back)?|create|want|need|pin|put|include|get)\b/;
var FILLER = /\b(as well|too|the|a|an|my|our|me|i|we|please|pls|plz|can|could|would|you|just|now|also|again|anymore|any more|and|for|to|from|of|in|on|out|away|off|back|sidebar|side bar|menu|navigation|all|every|both|page|pages|like|im|i m|with|it|at)\b/g;
var exact = (request) => exactScreen(request) ?? exactPage(request) ?? exactSetting(request) ?? exactWidget(request);
function exactParts(request, parts) {
  const all = parts.map((text) => exact({ ...request, text })), bare = (i) => !VERB2.test(parts[i]);
  const list = all.every((o, i) => o && !("go" in o) && (!bare(i) || !("ops" in o) || o.ops.every((op) => op.op !== "remove"))) && parts.every((text, i) => bare(i) || i === 0 && ADD.test(text));
  return all.map((o, i) => bare(i) && !list ? null : o);
}
var FIRST = /\b((to|at|on) (the )?(very )?top|first|up top)\b/;
var LAST = /\b((to|at) (the )?(very )?(bottom|end)|last)\b/;
var THING = /\b(widgets?|tiles?|cards?|panels?|box|section|block|here|some|see|make|move|let|have|bring|is|are|should|be|go|goes|there)\b/g;
var LOOKS = /\b(make|it|everything|switch|change|turn|set|use|go|mode|theme|colou?rs?|style|look|last|past|previous|show|only|on|period|for|over|screen|dashboard)\b/g;
var GONE2 = /\b(away|off|out|gone|go|goes|anymore|any more|not|no|without)\b/;
var spare = (said2, ...used) => used.reduce((left, words2) => left.replace(words2, " "), said2).replace(FILLER, " ").trim();
var barred = ({ catalog }) => catalog.page !== void 0 && catalog.pages?.[catalog.page]?.malleable === false;
function exactSetting({ text, catalog, tree }) {
  const said2 = ` ${plainly2(text)} `, named = Object.entries(catalog.settings ?? {}).flatMap(([name2, { values: values2 }]) => values2.filter((v) => said2.includes(` ${plainly2(String(v))} `)).map((value) => ({ name: name2, value }))), [one] = named;
  if (!one || named.length > 1 || spare(said2.replace(` ${plainly2(String(one.value))} `, "  "), LOOKS))
    return null;
  const label = `Set ${words(one.name)} to ${words(String(one.value))}`;
  return tree.settings?.[one.name] === one.value ? { kind: "same", label } : { kind: "do", label, ops: [{ op: "setting", ...one }], p: 1 };
}
function exactWidget(request) {
  const { text, catalog, tree, place } = request, said2 = ` ${plainly2(offPage(text))} `;
  if (barred(request) || NAV.test(said2) || calledPages(request).length)
    return null;
  const named = Object.entries(catalog.widgets).filter(([type2, def2]) => !def2.sides && said2.includes(` ${plainly2(titled(type2, def2))} `)), [one] = named;
  if (!one || named.length > 1)
    return null;
  if (Object.values(catalog.widgets).some((def2) => choosable(def2).some(([, spec]) => !range(spec) && spec.some((v) => plainly2(String(v)) === plainly2(titled(...one))))))
    return null;
  const [type, def] = one, rest = said2.replace(` ${plainly2(titled(type, def))} `, "  "), left = (...used) => spare(rest, ...used, THING), there = tree.nodes.filter((n) => n.type === type);
  const move = HIDE.test(rest) && !left(HIDE) ? "remove" : GROW.test(rest) && !left(GROW) ? "bigger" : SHRINK.test(rest) && !left(SHRINK) ? "smaller" : FIRST.test(rest) && !left(FIRST, ADD) ? "first" : LAST.test(rest) && !left(LAST, ADD) ? "last" : GONE2.test(rest) || left(ADD) ? void 0 : null;
  if (move === void 0)
    return null;
  const label = (what) => `${what} ${name(type, move ? there[0].props : {}, def)}`;
  if (move === null) {
    const ops2 = there.length ? [] : show(type, {}, { ...request, ...place && { place } }, void 0);
    return ops2.length ? { kind: "do", label: label("Show"), ops: ops2, p: 1 } : { kind: "same", label: label("Show") };
  }
  if (!there.length && move === "remove")
    return { kind: "cant", reason: "absent" };
  if (there.length !== 1)
    return null;
  const ops = moveOps(move, there[0], request);
  return ops.length ? { kind: "do", label: label(MOVES[move][1]), ops, p: 1 } : { kind: "same", label: label(MOVES[move][1]) };
}
var GO = /^(?:please |can you |could you )?(?:(?:go|goto|jump|switch|move)(?: back| over)?(?: to)?|(?:take|get|bring) me(?: back| over)? to|(?:lets |let s )?(?:go )?back to) (?:the |my |our )?(.+?)(?: page)?(?: (?:please|pls|plz))?$/;
var WAS = "(?:how|the way|like|as|what) (?:it|that|this|they|things|everything|the (?:page|screen|dashboard)) (?:was|were|used to be|looked|had been)";
var THAT = "(?:that|this|it|(?:the |my |that )?(?:last|previous) (?:one|thing|change|bit|step|request|edit)|what (?:i|you) just did)";
var UNDO = new RegExp(`^(?:${[
  `(?:how do i |i (?:want|need) to |let me )?(?:un ?do|revert|reverse|cancel|scratch|forget|roll back|take back|never ?mind)(?: ${THAT})?(?: back)?`,
  `(?:never ?mind|ctrl z|control z|cmd z|step back|(?:i )?(?:just )?changed my mind)`,
  `(?:roll|take|turn|switch) ${THAT} back`,
  `(?:go|step|take me) back(?: (?:one|a|1)(?: (?:step|change))?)?`,
  `(?:put|change|bring|set|turn|switch|have|get|restore|return|reset|go)(?: (?:it|that|this|everything|things|them|those))?(?: back)?(?: to)? ${WAS}(?: .*)?`,
  `(?:put|change|bring|set|turn|switch) (?:it|that|this|everything|things|them|those) back(?: again)?`,
  `back to ${WAS}(?: .*)?`,
  `(?:get|bring|give me|have|restore|put)(?: me)?(?: back)? what (?:i|you|we) (?:just )?(?:had|did|removed|deleted|hid|took (?:away|off|out)|changed|got rid of)(?: back)?`,
  `(?:(?:go|revert|roll|switch|take me|get) )?(?:back )?(?:to )?(?:the |my )?(?:previous|last|old|earlier) (?:version|state|layout)(?: back)?`,
  `(?:go |revert |back )+to the (?:version|one|state|layout) before(?: (?:that|this|it))?`,
  `i ?(?:didn t|didnt|did not) (?:mean|want)(?: to do)? (?:that|to|it)(?: to happen)?`,
  `i (?:liked|preferred|prefer|like) (?:it|that|this|the old one)(?: (?:more|better))? (?:before|${WAS})(?: (?:you|i) (?:did|changed) (?:that|it))?`,
  `(?:it|that|this) (?:was|looked) (?:better|nicer|fine|good|ok|okay) (?:before|${WAS})(?: (?:that|this))?`,
  `(?:that|this|it|you)(?: s| just|s)? (?:was |made |is )?(?:a mistake|wrong|worse|it worse|not what i (?:wanted|meant|asked(?: for)?))(?: at all)?`
].join("|")})$`);
var OOPS = /^(?:(?:oops|whoops|oh|no|nope|wait|sorry|ah|argh|damn|hm+|hang on|hold on|actually|ok|okay|please|pls|and|so|can you|could you|can i|could i|would you|just|nah|my bad|wrong one|not that|mistake)(?: |$))*|(?: (?:please|pls|plz|sorry|again|thanks|my bad|quick|now|would you|will you|for me))*$/g;
var EMPTY = /^(?:(?:clear|wipe|empty|reset|erase|delete|remove|hide|scrap|bin|trash|clean)(?: out| off| up)? (?:it all|(?:all of )?(?:the |this |my )?(?:whole |entire )?(?:page|screen|dashboard|board|lot|thing)|all(?: of)? (?:it|this|that|the (?:widgets|tiles|cards|boxes|panels))|everything)(?: (?:off|away|out|here|on (?:here|the page|this page|the screen)|from (?:here|the page|the screen)))*|(?:take|get|throw|clear) (?:everything|it all|all of it|all of this|the lot) (?:off|away|out|down)(?: (?:the|this) (?:page|screen))?|get rid of (?:everything|it all|all of it|all of this|the lot)|(?:start|begin) (?:over|again|from scratch|from zero|fresh)|(?:i want (?:a|an) )?(?:blank|empty|clean) (?:page|screen|slate|canvas))$/;
var BLANK = /\b(?:want|need|give me|just|back to|start (?:with|from)|nothing but) (?:\w+ ){0,3}?(?:blank|empty) (?:page|screen|slate|canvas|dashboard)\b/;
function exactScreen({ text, tree, catalog }) {
  const parts = text.split(/[.,;!?\n]+/).map((t) => plainly2(t).replace(OOPS, "").trim()).filter(Boolean), label = (k) => SCREEN[k][1];
  if (!parts.length)
    return null;
  if (parts.some((t) => UNDO.test(t)) && parts.every((t) => UNDO.test(t) || !(complete(t) || NAV.test(t))))
    return { kind: "do", label: label("undo"), ops: [], undo: true, p: 1 };
  if (!(parts.every((t) => EMPTY.test(t)) || parts.some((t) => BLANK.test(t)) && parts.every((t) => BLANK.test(t) || !complete(t))) || barred({ text, tree, catalog }))
    return null;
  const ops = tree.nodes.filter((n) => !n.side).map((n) => ({ op: "remove", id: n.id }));
  return ops.length ? { kind: "do", label: label("clear"), ops, p: 1 } : { kind: "same", label: label("clear") };
}
var SEE = /^(?:please )?(?:open|go to|take me to|show(?: me)?|see) (?:the |my |our )?(.+?)(?: page)?(?: (?:please|pls))?$/;
function shownToo({ catalog }, page) {
  const name2 = ` ${plainly2(page.name).replace(/s$/, "")}`;
  return Object.entries(catalog.widgets).some(([type, def]) => !def.sides && [titled(type, def), def.about, ...choosable(def).flatMap(([, spec]) => range(spec) ? [] : spec.map((v) => words(String(v)))), ...Object.values(def.meanings ?? {}).flatMap((m) => Object.values(m))].some((text) => ` ${plainly2(text)}`.includes(name2)));
}
function exactPage(request) {
  const pages = pagesOf(request), said2 = pageWords(request).trim(), named = calledPages(request);
  if (!pages.length)
    return null;
  const bare = said2.replace(/^(the|my) /, "").replace(/ (please|pls)$/, "").replace(/ (page|tab)$/, ""), page = pages.find((p) => plainly2(p.name) === bare);
  if (page && page.id !== request.catalog.page)
    return { kind: "do", label: `Open ${page.name}`, ops: opening(page), go: page.id, p: 1 };
  const to = GO.exec(said2)?.[1], wanted = to ?? SEE.exec(said2)?.[1], seen = pages.find((p) => plainly2(p.name) === wanted);
  if (seen && (to !== void 0 || !shownToo(request, seen)))
    return seen.id === request.catalog.page ? { kind: "same", label: `Open ${seen.name}` } : { kind: "do", label: `Open ${seen.name}`, ops: opening(seen), go: seen.id, p: 1 };
  const names = named.map((p) => plainly2(p.name)).join("|"), all = /\b(all|every)\b/.test(said2) || /\bthe (pills|tabs|chips)$/.test(said2);
  const phrase = new RegExp(names ? `\\b(?:${names})(?: (?:and|the|page|${names}))* ${PILL}\\b|\\b${PILL} (?:for|to|of|called|named|that says) (?:the |my )?(?:${names})\\b(?: (?:and|the|${names}))*` : `\\b(?:pill|tab|chip)s?\\b`);
  if (!phrase.test(said2) || !names && !all || /\b(don t|dont|do not|never) (hide|remove|delete|drop|open|add)\b/.test(said2))
    return null;
  const does = HIDE.test(said2) ? "unpin" : OPEN2.test(said2) ? "go" : ADD.test(said2) ? "pin" : null;
  if (!does || said2.replace(phrase, " ").replace(HIDE, " ").replace(OPEN2, " ").replace(ADD, " ").replace(FILLER, " ").trim())
    return null;
  const meant = named.length ? named : pages, [first] = meant;
  if (does === "go")
    return meant.length > 1 || !first ? null : first.id === request.catalog.page ? { kind: "same", label: `Open ${first.name}` } : { kind: "do", label: `Open ${first.name}`, ops: opening(first), go: first.id, p: 1 };
  const change = meant.filter((p) => p.pinned !== (does === "pin"));
  if (!change.length)
    return { kind: "same", label: pillLabel(does, meant) };
  const able = change.filter((p) => p.movable);
  return able.length ? { kind: "do", label: pillLabel(does, able), ops: able.map((p) => ({ op: does, page: p.id })), p: 1 } : { kind: "cant", reason: "locked" };
}
var pillLabel = (op, pages) => `${op === "pin" ? "Add" : "Take"} ${pages.map((p) => p.name).join(", ").replace(/, ([^,]*)$/, " and $1")} ${op === "pin" ? "to" : "out of"} the sidebar`;
var ALL_PAGES = /\b(?:all|every)(?: \w+){0,2} (?:pages?|tabs?|pills?|chips?|links?|buttons?|items?|shortcuts?|entries|menu|of (?:them|it))\b|\b(?:them|it) all\b|\beverything\b/i;
var SPAN = { s: 3, m: 6, l: 12 };
function cellsOf(nodes) {
  const rows = [];
  return nodes.map(({ size }) => {
    for (let row = 0; ; row++) {
      const taken = rows[row] ??= Array(12).fill(false);
      for (let col = 0; col + SPAN[size] <= 12; col++) {
        if (taken.slice(col, col + SPAN[size]).includes(true))
          continue;
        taken.fill(true, col, col + SPAN[size]);
        return { row, col };
      }
    }
  });
}
function placedBy(rest, node, near, relation, now) {
  const before = new Map(cellsOf(now).map((cell, i) => [now[i], cell])), others = rest.filter((n) => n !== near);
  const cost = (way) => {
    const cells = cellsOf(way), a = cells[way.indexOf(node)], b = cells[way.indexOf(near)], wide = SPAN[node.size], other = SPAN[near.size];
    const right = a.row === b.row && a.col === b.col + other, left = a.row === b.row && a.col + wide === b.col, apart2 = relation === "above" ? b.row - a.row : a.row - b.row;
    if (relation === "before" ? !left : relation === "next" ? !left && !right : apart2 < 1)
      return Infinity;
    const off = relation === "next" ? left ? 0.5 : 0 : relation === "before" ? 0 : (apart2 - 1) * 2 + (a.col < b.col + other && b.col < a.col + wide ? 0 : 1);
    return off + way.reduce((s, n, i) => {
      const was = before.get(n);
      return s + (n !== node && was && (was.row !== cells[i].row || was.col !== cells[i].col) ? 1 : 0);
    }, 0);
  };
  const best = (ways) => ways.map((way) => ({ way, cost: cost(way) })).reduce((a, b) => b.cost < a.cost ? b : a);
  const alone2 = best([...rest, null].map((_, i) => rest.toSpliced(i, 0, node)));
  if (alone2.cost < Infinity)
    return alone2.way;
  const both = best([...others, null].flatMap((_, i) => {
    const some = others.toSpliced(i, 0, near);
    return [...some, null].map((_2, k) => some.toSpliced(k, 0, node));
  }));
  if (both.cost < Infinity)
    return both.way;
  const [first, second] = relation === "above" ? [node, near] : [near, node], third = others.map((n) => [first, n, ...others.filter((x) => x !== n), second]);
  const filled = third.length ? best(third) : both;
  return filled.cost < Infinity ? filled.way : null;
}
function steps(now, order) {
  const at = [...now], out = [];
  order.forEach((id, i) => {
    if (at[i] === id)
      return;
    const was = at.indexOf(id), instead = at[i], next = order.indexOf(instead);
    if (was === i + 1 && next > i + 1 && was >= 0) {
      at.splice(i, 1);
      const before = order.slice(0, next).findLast((x) => at.includes(x));
      at.splice(at.indexOf(before) + 1, 0, instead);
      out.push({ id: instead, after: before });
      return;
    }
    if (was >= 0)
      at.splice(was, 1);
    at.splice(i, 0, id);
    out.push({ id, after: i ? order[i - 1] : "start" });
  });
  return out;
}
function placings(request, answers, relation, that, intent) {
  const { catalog, tree } = request, nodes = tree.nodes.filter((n) => !n.side), out = [], [, words2] = RELATIONS[relation];
  const titleOf = (n) => name(n.type, n.props, catalog.widgets[n.type]);
  const ids = (list) => list.map((n) => n.id), moves = (order, now) => steps(now, order).map((step) => ({ op: "move", ...step }));
  const about = (type, props) => {
    const prop = variants(type, catalog.widgets[type])[1]?.prop;
    return prop && props[prop] !== void 0 ? `${prop}=${props[prop]}` : void 0;
  };
  const added = Object.entries(catalog.widgets).flatMap(([type, def]) => variants(type, def).map((v) => ({ type, props: v.prop ? { [v.prop]: v.value } : {}, p: chance2(answers.mover, `new ${v.key}`) }))).filter((v) => v.p > 0);
  const twin = (v, n) => {
    const subject = about(v.type, v.props);
    return subject !== void 0 && subject === about(n.type, n.props);
  };
  for (const near of nodes) {
    const stays = chance2(answers.near, near.id);
    if (stays < 0.02)
      continue;
    const left = 1 - chance2(answers.mover, near.id), at = (move, other) => move / left * (stays / (1 - other)) * intent;
    for (const node of nodes) {
      if (node === near)
        continue;
      const own = chance2(answers.mover, node.id) + (that.includes(node) ? chance2(answers.mover, "(that)") : 0) + added.filter((v) => twin(v, node)).reduce((s, v) => s + v.p, 0);
      const p = own < 0.02 ? 0 : Math.min(at(own, chance2(answers.near, node.id)), intent);
      if (p < 0.02)
        continue;
      const order = relation === "swap" ? nodes.map((n) => n === node ? near : n === near ? node : n) : placedBy(nodes.filter((n) => n !== node), node, near, relation, nodes);
      out.push({ label: relation === "swap" ? `Swap ${titleOf(node)} and ${titleOf(near)}` : `Move ${titleOf(node)} ${words2} ${titleOf(near)}`, ops: order ? moves(ids(order), ids(nodes)) : [], p, type: node.type, ...!order && { full: true } });
    }
    if (relation === "swap")
      continue;
    for (const v of added) {
      const same = added.filter((x) => x === v || about(v.type, v.props) !== void 0 && about(x.type, x.props) === about(v.type, v.props));
      if (nodes.some((n) => n !== near && twin(v, n)) || same.some((x) => x.p > v.p))
        continue;
      const p = Math.min(at(same.reduce((s, x) => s + x.p, 0), 0), intent), def = catalog.widgets[v.type], [add] = p >= 0.02 ? show(v.type, v.props, { ...request, place: "end" }, void 0) : [];
      if (add?.op !== "insert")
        continue;
      const node = { id: add.id, type: v.type, size: def.sizes[0], props: v.props }, order = ids(placedBy(nodes, node, near, relation, nodes) ?? nodes.toSpliced(nodes.indexOf(near) + (relation === "above" || relation === "before" ? 0 : 1), 0, node)), i = order.indexOf(add.id), after = i ? order[i - 1] : "start";
      out.push({ label: `Show ${name(v.type, v.props, def)} ${words2} ${titleOf(near)}`, ops: [{ ...add, after }, ...moves(order, ids(nodes).toSpliced(ids(nodes).indexOf(after) + 1, 0, add.id))], p, type: v.type });
    }
  }
  if (relation !== "swap")
    return out;
  const pairs = /* @__PURE__ */ new Map();
  for (const o of out) {
    const key = JSON.stringify(o.ops), same = pairs.get(key);
    if (same)
      same.p = Math.min(same.p + o.p, intent);
    else
      pairs.set(key, o);
  }
  return [...pairs.values()];
}
function reorder(request, answers, called, sidebar) {
  const pair = called.length === 2;
  const pages = pillsOf(pagesOf(request)), now = request.tree.pills ?? [], out = [], title = (id) => pages.find((p) => p.id === id).name;
  const pins = (order2) => steps(now, order2).map(({ id, after }) => ({ op: "pin", page: id, after }));
  const add = (label, order2, p) => {
    if (p >= 0.02)
      out.push({ label, ops: pins(order2), p });
  };
  const said2 = plainly2(request.text), top = /\b(?:first|top)\b/.test(said2), bottom = /\b(?:last|bottom|end)\b/.test(said2);
  const end = called.length === 1 && top !== bottom && (BY_ALL.test(said2) || !/\b(?:above|below|under|before|after|over|swap|switch|to last|second)\b/.test(said2)) ? top ? "first" : "last" : void 0;
  const spot = (name2) => end ? name2 === end ? Math.max(0.9, chance2(answers.spot, name2)) : 0 : chance2(answers.spot, name2), order = chance2(answers.intent, "order");
  const place = pair ? ["order", "first", "last", "go"].reduce((s, m) => s + chance2(answers.intent, m), 0) : order;
  const ends = { first: called.length === 1 ? chance2(answers.intent, "first") * sidebar : 0, last: called.length === 1 ? chance2(answers.intent, "last") * sidebar : 0 };
  for (const { id } of pages) {
    const sure = called.length === 1 ? called[0] === id ? 0.95 : 0 : chance2(answers.moved, id), next = (other) => pair ? called.includes(id) && called.includes(other) ? 0.95 : 0 : chance2(answers.moved, id), rest = now.filter((p) => p !== id);
    add(`Move ${title(id)} to the top of the sidebar`, [id, ...rest], (order * spot("first") + ends.first) * sure);
    add(`Move ${title(id)} to the end of the sidebar`, [...rest, id], (order * spot("last") + ends.last) * sure);
    for (const other of rest) {
      const at = rest.indexOf(other), swapped = now.map((p) => p === id ? other : p === other ? id : p);
      add(`Move ${title(id)} above ${title(other)}`, rest.toSpliced(at, 0, id), place * spot(`above ${other}`) * next(other));
      add(`Move ${title(id)} below ${title(other)}`, rest.toSpliced(at + 1, 0, id), place * spot(`below ${other}`) * next(other));
      if (now.includes(id) && id < other)
        add(`Swap ${title(id)} and ${title(other)}`, swapped, order * (spot(`swap ${other}`) * next(other) + spot(`swap ${id}`) * (pair ? next(other) : chance2(answers.moved, other))));
    }
  }
  add("Sort the sidebar by name", [...now].sort((a, b) => title(a).localeCompare(title(b))), order * spot("alphabet"));
  return out;
}
var SPACE = /\b(?:spac|room|breath|cramp|crowd|tight|squash|squish|squeez|dens|pack|gap|spread|clutter|air|close|apart|fit|undo|back|revert|mistake|blank|empt|clear|wip|everything|start|scratch)/i;
function heeded(request, { intent, target, helps, screen }, best, topic) {
  if (intent?.type !== "choice")
    return intent;
  const { text } = request, placing = NAV.test(text) || relationIn(request) !== void 0, move = placing ? void 0 : said(text);
  let to = move && chance2(target, "(absent)") < 0.5 ? move : void 0;
  const open = !move && !placing && Object.entries(intent.probabilities).every(([k, p]) => k === "show" || k === "screen" || p < 0.5);
  if (open && chance2(intent, "screen") < 0.5 && helps?.type === "noul" && helps.noul >= HELPS2.clear && topic >= 0.5 && sizeNamed(text, ["s", "m", "l"], "m") === void 0)
    to = "show";
  else if (open && best < 0.35 && SPACE.test(text) && chance2(intent, "show") < 0.5 && Object.keys(SCREEN).some((k) => chance2(screen, k) >= 0.8))
    to = "screen";
  if (!to)
    return intent;
  const lent = HEED * (1 - chance2(intent, to) - (to === "screen" ? 0 : chance2(intent, "screen")));
  return { ...intent, probabilities: Object.fromEntries(Object.entries({ [to]: 0, ...intent.probabilities }).map(([k, p]) => [k, k === to ? p + lent : k === "screen" ? p : p * (1 - HEED)])) };
}
function together(options) {
  const out = /* @__PURE__ */ new Map();
  for (const o of options.sort((a, b) => b.p - a.p)) {
    const key = o.ops.length ? JSON.stringify([o.ops, o.go]) : o.label, same = out.get(key);
    if (same)
      same.p = Math.min(1, same.p + o.p);
    else
      out.set(key, o);
  }
  return [...out.values()].sort((a, b) => b.p - a.p);
}
var labels = (all) => [...new Set(all)].filter((l, _, rest) => !rest.some((x) => x !== l && x.startsWith(`${l}, `))).join(". ");
function readings(request, answers) {
  const { catalog, tree, last = [] } = request, options = [], { widget, target, screen } = answers;
  const asking = /^(show|see|display|give|what|how|where|who|when|which)\b/i.test(request.text.trim()), resizing = asking ? void 0 : GROW.test(request.text) ? "bigger" : SHRINK.test(request.text) ? "smaller" : void 0;
  const missing = chance2(widget, "missing"), raw = (type) => variants(type, catalog.widgets[type]).reduce((s, v) => s + chance2(widget, v.key), 0);
  const unsaid = Object.entries(catalog.widgets).filter(([type, def]) => def.sides && !NAV.test(request.text) && !` ${plainly2(request.text)} `.includes(` ${plainly2(titled(type, def))} `)).map(([type]) => type), drawn = 0.9 * unsaid.reduce((s, type) => s + raw(type), 0);
  const likely = (type) => unsaid.includes(type) ? raw(type) * 0.1 : drawn < 0.9 ? raw(type) / (1 - drawn) : raw(type), best = Math.max(0, ...Object.keys(catalog.widgets).map(likely));
  const votes = /* @__PURE__ */ new Map();
  for (const [type, def] of Object.entries(catalog.widgets))
    for (const { key, value } of variants(type, def))
      if (value !== void 0)
        votes.set(String(value), (votes.get(String(value)) ?? 0) + chance2(widget, key));
  const intent = heeded(request, answers, best, Math.max(best, ...votes.values())), shows2 = chance2(intent, "show") * (resizing ? 0.1 : 1), other = chance2(intent, "other");
  const names = calledPages(request), called = (names.length === 1 ? names[0].id : void 0) ?? (request.it !== void 0 && POINTS.test(request.text) ? request.it : !names.length && thisPage(request.text) && ["pin", "unpin", "order"].reduce((s, k) => s + chance2(intent, k), 0) >= 0.5 ? catalog.page : void 0);
  const sure = (id) => called === void 0 ? chance2(answers.page, id) : called === id ? Math.max(0.9, chance2(answers.page, id)) : 0, noPage = called === void 0 && names.length < 2 && !ALL_PAGES.test(request.text) ? chance2(answers.page, "(none)") : 0;
  const fits = Math.max(0, best - 0.5) * 2, lentOther = other < 0.7 ? other * fits : 0, lent = lentOther + (chance2(intent, "go") + chance2(intent, "pin")) * noPage * fits;
  const page = Object.entries(catalog.settings ?? {}).flatMap(([name2, { values: values2 }]) => values2.map((value) => ({ name: name2, value, v: chance2(answers[`setting:${name2}`], String(value)) }))).filter(({ v }) => v >= 0.02);
  const setting = ({ name: name2, value }) => tree.settings?.[name2] === value ? [] : [{ op: "setting", name: name2, value }];
  const clear = page.filter(({ v }) => v >= 0.6), also = clear.filter(({ v }) => v >= 0.8).flatMap(setting);
  const stray = names.length || called !== void 0 || NAV.test(request.text) ? 0 : chance2(intent, "order");
  const relation = answers.mover && relationIn(request), two = relation ? (1 - chance2(answers.near, "(none)")) * (1 - chance2(answers.mover, "(none)")) : 0;
  const one = (resizing !== void 0 || ["bigger", "smaller"].includes(said(request.text) ?? "")) && (best >= 0.35 || POINTS.test(request.text)) && !WIPES.test(request.text) && !/\b(?:page|screen|dashboard|layout|gaps?|things)\b/i.test(request.text.replace(/\b(?:hogging|filling|eating|takes? up|taking up) .*?(?:page|screen|dashboard)\b/i, ""));
  const wants = (move) => chance2(intent, move) * (move === "first" || move === "last" ? 1 - 0.9 * two : 1) + (move === resizing ? chance2(intent, "show") - shows2 : 0) + (one && move === "smaller" ? 0.8 * chance2(intent, "screen") * chance2(screen, "compact") : 0) + (move === "first" || move === "last" ? stray * chance2(answers.spot, move) : 0);
  let unlisted = 0;
  for (const [type, def] of Object.entries(catalog.widgets)) {
    let p = (shows2 + lent) * likely(type);
    if (p < 0.02)
      continue;
    const said2 = values(type, def, answers);
    if (!said2) {
      unlisted += p;
      continue;
    }
    if (tree.nodes.some((n) => n.type === type && Object.entries(said2.props).every(([k, v]) => typeof v !== "string" || n.props[k] === v)))
      p *= 1 - ABSENT * chance2(target, "(absent)");
    options.push({ label: `Show ${name(type, said2.props, def, true)}`, ops: [...show(type, said2.props, request, target), ...also], p: p * said2.p, type, props: said2.props, shows: true });
  }
  const subject = (o) => {
    const v = variants(o.type, catalog.widgets[o.type])[1];
    return v?.prop && o.props?.[v.prop] !== void 0 ? `${v.prop}=${o.props[v.prop]}` : void 0;
  };
  const shown = options.map((o) => ({ o, about: subject(o), p: o.p }));
  for (const { o, about } of shown)
    if (about)
      o.p = shown.reduce((s, x) => s + (x.about === about ? x.p : 0), 0) - shown.filter((x) => x.about === about && x.p > (shown.find((y) => y.o === o)?.p ?? 0)).length * 1e-6;
  const sets = (some, v) => {
    const more = asking && answers.helps?.type === "noul" && answers.helps.noul < HELPS2.offer && !/^(?:show|see|display|give)\b/i.test(request.text.trim());
    const p = v * (chance2(intent, "screen") + (more ? 0 : shows2 * (1 - best)));
    if (p >= 0.02)
      options.push({ label: some.map((s) => `Set ${words(s.name)} to ${words(String(s.value))}`).join(". "), ops: some.flatMap(setting), p });
  };
  if (clear.length)
    sets(clear, Math.min(...clear.map(({ v }) => v)));
  for (const s of page)
    if (!clear.includes(s))
      sets([s], s.v);
  const others = (node) => Math.max(0, ...Object.keys(catalog.widgets).filter((type) => type !== node.type).map(likely));
  const star = best >= 0.5 ? Object.keys(catalog.widgets).find((type) => likely(type) === best) : void 0, gone = star !== void 0 && !tree.nodes.some((n) => n.type === star);
  const aimed = (node) => chance2(target, node.id) * (gone && !node.side && likely(node.type) < 0.75 * best ? 0.3 : 1) * (node.side && others(node) >= 0.4 && !` ${plainly2(request.text)} `.includes(` ${plainly2(titled(node.type, catalog.widgets[node.type]))} `) ? 0.1 : 1);
  const onPage = tree.nodes.filter((n) => !n.side), away = onPage.length ? chance2(target, "(absent)") + tree.nodes.reduce((s, n) => s + chance2(target, n.id) - aimed(n), 0) : 1 - tree.nodes.reduce((s, n) => s + aimed(n), 0);
  for (const [type, def] of Object.entries(catalog.widgets))
    for (const [move, where] of [["first", "at the top"], ["last", "at the bottom"], ["bigger", "large"], ["smaller", "small"]]) {
      const p = wants(move) * away * likely(type), said2 = p >= 0.02 ? values(type, def, answers) : null, [add] = said2 ? show(type, said2.props, { ...request, place: move === "last" ? "end" : request.place }, target) : [];
      if (!said2 || add?.op !== "insert")
        continue;
      const size = move === "bigger" ? def.sizes.at(-1) : move === "smaller" ? def.sizes[0] : void 0;
      options.push({ label: `Show ${name(type, said2.props, def, true)} ${where}`, ops: [{ ...add, ...move === "first" && { after: "start" }, ...size && { size } }, ...also], p: p * said2.p, type, props: said2.props });
    }
  const pointed = tree.nodes.filter((n) => last.includes(n.id)), that = pointed.length ? pointed : onPage.length === 1 ? onPage : [];
  if (relation) {
    const both = 1 - chance2(answers.near, "(none)"), sounds = ["first", "last", "bigger", "smaller"].reduce((s, m) => s + chance2(intent, m), 0) + (NAV.test(request.text) || names.length > 1 ? 0 : chance2(intent, "order") + chance2(intent, "pin")) + (asking ? 0 : chance2(intent, "show"));
    options.push(...placings(request, answers, relation, that, chance2(intent, "place") + sounds * both * 0.9));
  }
  const beside = POINTS.test(request.text) && !NAV.test(request.text) && that.length === 1 && !that[0].side ? tree.nodes.filter((n) => n.side).reduce((s, n) => s + chance2(target, n.id), 0) : 0;
  for (const node of tree.nodes) {
    const on = (beside && node.side ? 0 : aimed(node)) + (that.includes(node) ? beside : 0) + (that.includes(node) && (best < 0.5 || POINTS.test(request.text)) ? chance2(target, "(that)") : 0), def = catalog.widgets[node.type];
    const sole = chance2(target, node.id) >= 0.5 && likely(node.type) >= 0.5 && tree.nodes.filter((n) => n.type === node.type).length === 1 ? values(node.type, def, answers)?.props : void 0;
    const filter = Object.entries(sole ?? {}).filter(([k, v]) => v !== "all" && node.props[k] !== v);
    const sized = sizeNamed(request.text, def.sizes, node.size) !== void 0;
    for (const move of Object.keys(MOVES)) {
      if (sized && move === "smaller")
        continue;
      const p = (wants(move) + (sized && move === "bigger" ? wants("smaller") : 0)) * on * (node.side && ((move === "first" || move === "last") && called !== void 0 || move === "remove" && (called !== void 0 || !(NAV.test(request.text) || that.includes(node) || ` ${plainly2(request.text)} `.includes(` ${plainly2(titled(node.type, def))} `)))) ? 0.1 : 1), sets2 = move === "remove" ? [] : filter;
      if (p < 0.02)
        continue;
      const ops = [...sets2.map(([prop, value]) => ({ op: "set", id: node.id, prop, value })), ...moveOps(move, node, request), ...move === "remove" ? [] : also];
      const resize = ops.find((op) => op.op === "resize"), done = resize ? "sml".indexOf(resize.size) > "sml".indexOf(node.size) ? "bigger" : "smaller" : move;
      options.push({ label: `${MOVES[done][1]} ${name(node.type, { ...node.props, ...Object.fromEntries(sets2) }, def)}`, ops, p, type: node.type, target: node.id });
    }
    if (that.includes(node)) {
      const p = shows2 * chance2(target, "(that)"), said2 = p >= 0.02 ? values(node.type, def, answers) : null;
      if (said2 && Object.keys(said2.props).length)
        options.push({ label: `Change ${name(node.type, { ...node.props, ...said2.props }, def, true)}`, ops: Object.entries(said2.props).filter(([k, v]) => node.props[k] !== v).map(([prop, value]) => ({ op: "set", id: node.id, prop, value })), p: p * said2.p, type: node.type, target: node.id, props: said2.props });
    }
  }
  for (const [k, [, label]] of Object.entries(SCREEN)) {
    const loose = k === "compact" ? chance2(intent, "smaller") * (away + (that.length ? 0 : chance2(target, "(that)"))) : 0;
    const p = (chance2(intent, "screen") + loose) * chance2(screen, k) * (k === "clear" && !WIPES.test(request.text) || one && (k === "compact" || k === "roomy") ? 0.2 : 1);
    if (p < 0.02)
      continue;
    const ops = k === "undo" ? [] : k === "clear" ? tree.nodes.filter((n) => !n.side).map((n) => ({ op: "remove", id: n.id })) : [{ op: "density", value: k === "compact" ? "compact" : "comfortable" }];
    options.push({ label, ops, p, ...k === "undo" && { undo: true } });
  }
  const several2 = names.length ? names : ALL_PAGES.test(request.text) ? pagesOf(request) : [];
  for (const info of pagesOf(request)) {
    const { id, name: title, pinned, movable } = info;
    const go = chance2(intent, "go") * sure(id), pin = chance2(intent, "pin") * sure(id);
    const tab = called === id ? chance2(intent, "remove") * tree.nodes.filter((n) => n.side).reduce((s, n) => s + chance2(target, n.id), 0) : 0, unpin = (chance2(intent, "unpin") + tab) * sure(id);
    if (go >= 0.02)
      options.push({ label: `Open ${title}`, ops: opening(info), p: go, ...id !== catalog.page && { go: id } });
    if (several2.length > 1)
      continue;
    if (pin >= 0.02)
      options.push({ label: `Add ${title} to the sidebar`, ops: pinned ? [] : [{ op: "pin", page: id }], p: pin, ...!pinned && !movable && { stays: true } });
    if (unpin >= 0.02)
      options.push({ label: `Take ${title} out of the sidebar`, ops: pinned ? [{ op: "unpin", page: id }] : [], p: unpin, ...pinned && !movable && { stays: true } });
  }
  for (const op of ["pin", "unpin"]) {
    const p = chance2(intent, op) * 0.95, change = several2.filter((x) => x.movable && x.pinned !== (op === "pin"));
    if (several2.length > 1 && p >= 0.02)
      options.push({ label: pillLabel(op, change.length ? change : several2), ops: change.map((x) => ({ op, page: x.id })), p });
  }
  if (!stray)
    options.push(...reorder(request, answers, called !== void 0 ? [called] : names.map((p) => p.id), tree.nodes.filter((n) => n.side).reduce((s, n) => s + chance2(target, n.id), 0)));
  const sided = dockable(catalog);
  for (const [type, def] of sided)
    for (const side of def.sides) {
      const p = chance2(intent, "dock") * chance2(answers.side, side) * (sided.length === 1 ? 1 : Math.max(likely(type), ...tree.nodes.filter((n) => n.type === type).map((n) => chance2(target, n.id))));
      if (p < 0.02)
        continue;
      const there = tree.nodes.find((n) => n.type === type), [add] = there ? [] : show(type, {}, request, target);
      options.push({ label: `Move ${titled(type, def)} to the ${side}`, ops: there ? there.side === side ? [] : [{ op: "dock", id: there.id, side }] : add?.op === "insert" ? [{ ...add, side }] : [], p, type });
    }
  const named = Math.max(0, ...page.map(({ v }) => v)), moved = ["first", "last", "bigger", "smaller"].reduce((s, m) => s + wants(m), 0);
  return {
    options: together(options),
    ...best >= 0.5 && { named: Object.keys(catalog.widgets).find((type) => likely(type) === best) },
    missing: (shows2 + lent) * missing * (1 - named) + moved * away * missing + unlisted + ["go", "pin", "unpin"].reduce((s, m) => s + chance2(intent, m), 0) * noPage * (1 - fits),
    absent: chance2(intent, "remove") * away,
    offTopic: other - lentOther
  };
}
var restyles = (text, def) => /\b(?:as|into|to|instead of|rather than|switch|change|turn|make)\b/i.test(text) && choosable(def).some(([, spec]) => !range(spec) && spec.some((v) => typeof v === "string" && !/^(?:day|week|month|quarter|season|year|today|tomorrow|tonight|yesterday)/.test(v) && new RegExp(`\\b${words(v)}s?\\b`, "i").test(text)));
function shows(type, def) {
  const values2 = variants(type, def).slice(1).map(({ prop, value }) => meaning(def, prop, value) ?? words(String(value)));
  return `${titled(type, def)} (${def.about}${values2.length ? `: ${values2.join(", ")}` : ""})`;
}
async function hear(request, decide, whole) {
  const state = describeState(request, whole), widgets = Object.entries(request.catalog.widgets);
  const pages = pagesOf(request);
  const [answers, more, menu] = await Promise.all([
    decide(state, questions(request)),
    said(request.text) || !widgets.length ? {} : decide(state, { helps: { type: "noul", instructions: `The dashboard can only show these: ${widgets.map(([type, def]) => shows(type, def)).join("; ")}. Would seeing one of them give the user what they ask for? No if they want something done, such as sending, booking or changing a record. No if they want a reason, advice or a prediction, or information that none of these has.` } }),
    pages.length && aboutPages(request.text) ? decide({ ...request.about && { app: request.about }, request: request.text }, menuQuestions(pages)) : {}
  ]);
  return { ...pages.length ? heedMenu(request.text, pages, calledPages(request), { ...answers, ...menu }) : answers, ...more };
}
var STORY = /^(?:so )?(?:i|we)(?:\s?['’]?(?:m|ve|re)| have| am| are| got| run| work| only have)\b/i;
function describeState({ text, tree, catalog, about, last = [] }, whole) {
  const touched = !POINTS.test(text) ? [] : tree.nodes.filter((n) => last.includes(n.id)).map((n) => describe(n, catalog));
  const page = catalog.page === void 0 || !POINTS.test(text) ? void 0 : pagesOf({ text, tree, catalog }).find((p) => p.id === catalog.page)?.name;
  return { ...about && { app: about }, ...page && { "this page": page }, ...touched.length && { "last changed": touched }, ...whole && { "part of": whole }, request: text };
}
var split = (text) => text.split(/\s*(?:[,;]|\band then\b|\bthen\b|\band\b|\bplus\b)\s*/i).filter((t, _, all) => /[a-z0-9]/i.test(t) && (all.length === 1 || !chat(t)));
var VERB2 = /^(also |then |please )*(show|hide|add|remove|drop|delete|put|move|make|open|go|give|get|take|bring|change|switch|set|use|turn|swap|replace|lose|ditch|shrink|enlarge|undo|clear)\b/i;
function judge(request, answers, limits) {
  const { options, missing, absent, offTopic } = readings(request, answers), [top] = options, not = Math.max(missing, absent, offTopic), { catalog, tree } = request;
  const locked = catalog.page !== void 0 && catalog.pages?.[catalog.page]?.malleable === false;
  if (!top || top.p < limits.ask || not > top.p)
    return { kind: "cant", reason: locked && not !== offTopic && !tree.nodes.some((n) => !n.side) ? "locked" : not === absent && absent > 0 ? "absent" : not === offTopic && offTopic > 0 ? "off-topic" : "missing" };
  const refused = (o) => o.stays || locked && o.ops.some((op) => changesPage(catalog, tree, op));
  if (refused(top))
    return { kind: "cant", reason: "locked" };
  if (top.full)
    return { kind: "cant", reason: "no-room" };
  const plain = ({ label, ops, undo, go, p }) => ({ label, ops, p, ...undo && { undo }, ...go !== void 0 && { go } });
  const guesses = options.filter((o) => (o.ops.length || o.undo || o.go !== void 0) && !refused(o) && o.p >= limits.ask).slice(0, 3).map(plain);
  const tie = options.some((o) => o.target && top.target && o.target !== top.target && o.p >= top.p * TIE);
  if ((top.p < limits.act || tie && guesses.length > 1) && guesses.length)
    return { kind: "ask", options: guesses };
  const helps = !top.shows || top.ops.length > 0 && top.ops.every((op) => op.op === "set") || restyles(request.text, catalog.widgets[top.type]) ? 1 : answers.helps?.type === "noul" ? answers.helps.noul : 1;
  if (helps < HELPS2.sure) {
    const offer = helps >= HELPS2.offer || beyond(request.text) === "why" ? guesses.filter((o) => o.ops.length).slice(0, 2) : [];
    return offer.length ? { kind: "ask", options: offer } : { kind: "cant", reason: missing > chance2(answers.intent, "other") ? "missing" : "off-topic" };
  }
  return top.ops.length || top.undo || top.go !== void 0 ? { kind: "do", ...plain(top) } : { kind: "same", label: top.label };
}
async function each(request, move, p, decide) {
  const { tree, catalog } = request, ids = tree.nodes.map((n) => n.id);
  const answers = await decide(describeState(request), Object.fromEntries(tree.nodes.map((n) => [n.id, { type: "noul", instructions: `Is this one of the widgets they mean? ${describe(n, catalog)}` }])));
  const meant = tree.nodes.filter((n) => {
    const a = answers[n.id];
    return a?.type === "noul" && a.noul >= 0.6;
  });
  if (!meant.length || meant.length === ids.length)
    return null;
  const ops = (move === "first" ? [...meant].reverse() : meant).flatMap((n) => moveOps(move, n, request));
  return { label: `${MOVES[move][1]} ${meant.map((n) => name(n.type, n.props, catalog.widgets[n.type])).join("; ")}`, ops, p, count: meant.length };
}
function joining({ catalog }) {
  const texts = [...Object.entries(catalog.widgets).flatMap(([type, def]) => [titled(type, def), def.about, ...Object.values(def.meanings ?? {}).flatMap((m) => Object.values(m))]), ...Object.values(catalog.pages ?? {}).flatMap((p) => [p.name ?? "", p.about ?? ""])].map((t) => ` ${plainly2(t)} `);
  return (left, right) => {
    const a = plainly2(left).split(" ").at(-1), b = plainly2(right).split(" ")[0];
    return !!a && !!b && texts.some((t) => t.includes(` ${a} and ${b} `));
  };
}
async function inTurn(request, decide, limits) {
  const whole = (text) => pagesOf(request).length > 0 && NAV.test(text.replace(/\b(?:the|my|this|a) page\b/gi, "")) || relationIn({ ...request, text }) !== void 0;
  const clauses = clausesOf(request.text, joining(request)).map((c) => whole(c.text) || pagesOf(request).length > 0 && going(c.text) && c.units.slice(1).every((u) => !VERB2.test(u)) ? { ...c, units: [c.text] } : c);
  if (clauses.flatMap((c) => c.units).length < 2)
    return null;
  if (clauses.some((c, i) => i > 0 && aboutPages(c.text) && POINTS.test(c.text) && !calledPages({ ...request, text: c.text }).length && (!complete(clauses[i - 1].text) && !said(clauses[i - 1].text) || /\bpage (?:for|about|on|with) (?:that|this|it|them)\b/i.test(c.text))))
    return null;
  if (pagesOf(request).length && clauses.slice(1).every((c, i) => /\b(?:where (?:do|can|would|should) i|page (?:where|to|for|about))\b/i.test(clauses[0].text) && !VERB2.test(c.text) && /^\s*(?:and|or|n|&)\s*$/i.test(request.text.slice(request.text.indexOf(clauses[i].text) + clauses[i].text.length, request.text.indexOf(c.text)))))
    return null;
  const listen = (text) => {
    const part = { ...request, text }, first = exact(part) ? void 0 : hear(part, decide, alone(text) ? void 0 : request.text);
    first?.catch(() => {
    });
    return first;
  };
  const heard = clauses.map((c, i) => (c.units.length > 1 && upward(c.text) ? [...c.units].reverse() : c.units).map((text) => ({ text, first: i > 0 && pointing(text) ? void 0 : listen(text) })));
  const done = [], same = [], unsure = [];
  let { tree, last } = request, go, it;
  const take = async (text, first) => {
    const one = await single({ ...request, text, tree, last, ...it !== void 0 && { it } }, decide, limits, first);
    if (heard.length > 1 && STORY.test(text) && !said(text) && one.kind === "do" && one.ops.length && one.ops.every((op) => ["resize", "move", "density"].includes(op.op)))
      return true;
    if (one.kind === "same") {
      same.push(one.label);
      return true;
    }
    if (one.kind === "do" && one.ops.length && pointing(text) && tree.nodes.length > 1 && !propose(request.catalog, [], one.ops, tree).nodes.some((n) => !n.side))
      return false;
    if (one.kind !== "do" || one.undo || go !== void 0 && one.ops.some((op) => changesPage(request.catalog, tree, op)))
      return false;
    done.push(one);
    if (one.unsure)
      unsure.push(...one.unsure);
    go = one.go ?? go;
    it = one.go ?? one.ops.flatMap((op) => op.op === "pin" ? [op.page] : [])[0] ?? it;
    if (one.ops.length)
      tree = propose(request.catalog, [], one.ops, tree);
    return true;
  };
  const touched = (from) => done.slice(from).flatMap((d) => d.ops.flatMap((op) => "id" in op && op.op !== "remove" ? [op.id] : []));
  for (const [i, units] of heard.entries()) {
    const from = done.length, missed = [];
    for (const { text, first } of units)
      if (!await take(text, first))
        missed.push(text);
    if (missed.length && !(units.length > 1 && await take(clauses[i].text)))
      unsure.push(...missed);
    const now = touched(from);
    if (now.length)
      last = now;
  }
  if (!done.length && same.length && !unsure.length)
    return { kind: "same", label: same.join(". ") };
  if (!done.length || done.length === 1 && unsure.length && !clauses.slice(1).some((c) => complete(c.text)))
    return null;
  return { kind: "do", label: labels(done.map((d) => d.label)), ops: done.flatMap((d) => d.ops), p: Math.min(...done.map((d) => d.p)), ...go !== void 0 && { go }, ...unsure.length && { unsure } };
}
async function interpret(typed, decide, limits = LIMITS) {
  const request = spelled(typed), whole = exactScreen(request);
  if (whole)
    return whole;
  return await inTurn(request, decide, limits) ?? single(request, decide, limits);
}
async function single(request, decide, limits, heard) {
  const parts = split(request.text), verbs = parts.slice(1).some((part) => VERB2.test(part));
  const plain = verbs ? null : exact(request);
  if (plain)
    return plain;
  const clear = parts.length > 1 && parts.length <= 4 ? exactParts(request, parts) : [];
  const oneByOne = (heard2) => {
    const done = [], unsure = [];
    let go, it;
    let { tree, last } = request;
    heard2.forEach((a, i) => {
      const part = { ...request, text: parts[i], tree, last, ...it !== void 0 && { it } }, one = a ? judge(part, a, limits) : exact(part) ?? clear[i];
      if (one.kind === "do" && !one.undo && !(go !== void 0 && one.ops.some((op) => changesPage(request.catalog, tree, op)))) {
        done.push(one);
        go = one.go ?? go;
        it = one.go ?? one.ops.flatMap((op) => op.op === "pin" ? [op.page] : [])[0] ?? it;
        const now = one.ops.flatMap((op) => "id" in op && op.op !== "remove" ? [op.id] : []);
        if (now.length)
          last = now;
        if (one.ops.length)
          tree = propose(request.catalog, [], one.ops, tree);
      } else if (one.kind !== "same")
        unsure.push(parts[i]);
    });
    return { done, unsure, both: () => ({ kind: "do", label: labels(done.map((d) => d.label)), ops: done.flatMap((d) => d.ops), p: Math.min(...done.map((d) => d.p)), ...go !== void 0 && { go }, ...unsure.length && { unsure } }) };
  };
  if (clear.length && clear.every((o) => o)) {
    const { done, unsure, both } = oneByOne(clear.map(() => null));
    if (done.length && !unsure.length)
      return both();
  }
  const answers = await (heard ?? hear(request, decide)), several2 = answers.several?.type === "noul" ? answers.several.noul : 0;
  const whole = judge(request, answers, limits);
  if (whole.kind === "do" && whole.ops.length > 1 && whole.ops.every((op) => op.op === "pin" || op.op === "unpin") && !verbs)
    return whole;
  if (whole.kind === "do" && whole.go !== void 0 && going(request.text) && (!verbs || /\b(?:that|the right) page\b/i.test(request.text)))
    return whole;
  const list = several2 >= 0.5 || verbs || request.catalog.settings && chance2(answers.intent, "screen") >= 0.3;
  if (list && clear.length) {
    const { done, unsure, both } = oneByOne(await Promise.all(parts.map((text, i) => clear[i] ? null : hear({ ...request, text }, decide, VERB2.test(text) || alone(text) ? void 0 : request.text))));
    if (done.length && (done.length > 1 || whole.kind !== "do" || verbs && unsure.length))
      return both();
  }
  if (whole.kind === "cant" && whole.reason === "locked")
    return whole;
  const move = Object.keys(MOVES).find((m) => chance2(answers.intent, m) >= 0.5);
  if (move && request.tree.nodes.length > 1 && (several2 >= 0.5 || whole.kind === "ask")) {
    const all = await each(request, move, chance2(answers.intent, move), decide);
    if (all?.ops.length) {
      const { count, ...change } = all;
      return count > 1 && several2 < 0.5 && whole.kind === "ask" ? { kind: "ask", options: [change, ...whole.options] } : { kind: "do", ...change };
    }
  }
  const type = POINTS.test(request.text) ? void 0 : readings(request, answers).named;
  if (move && whole.kind !== "do" && type !== void 0 && !request.tree.nodes.some((n) => n.type === type))
    return move === "remove" ? { kind: "cant", reason: "absent" } : whole;
  const recent = request.tree.nodes.filter((n) => request.last?.includes(n.id));
  if (move && move !== "remove" && recent.length && whole.kind !== "do" && Math.max(chance2(answers.target, "(absent)"), ...request.tree.nodes.map((n) => chance2(answers.target, n.id))) < 0.35) {
    const ops = recent.flatMap((n) => moveOps(move, n, request)), label = `${MOVES[move][1]} ${recent.map((n) => name(n.type, n.props, request.catalog.widgets[n.type])).join("; ")}`;
    return ops.length ? { kind: "do", label, ops, p: chance2(answers.intent, move) } : { kind: "same", label };
  }
  if (move && request.tree.nodes.length > 1 && whole.kind === "cant" && chance2(answers.target, "(absent)") < 0.5) {
    const p = chance2(answers.intent, move), options = [...request.tree.nodes].sort((a, b) => chance2(answers.target, b.id) - chance2(answers.target, a.id)).map((n) => ({ label: `${MOVES[move][1]} ${name(n.type, n.props, request.catalog.widgets[n.type])}`, ops: moveOps(move, n, request), p })).filter((o) => o.ops.length).slice(0, 4);
    if (options.length)
      return { kind: "ask", options };
  }
  return whole;
}
export {
  LIMITS,
  describeState,
  httpAsk,
  interpret,
  loadSmall,
  matchWords,
  questions,
  readAhead,
  readings,
  smallFirst,
  smallModel,
  trySmall
};
