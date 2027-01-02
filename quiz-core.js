// Quiz : logique pure (choix des mots, des questions et des mauvaises réponses), testée dans tests/.
const QuizCore = (() => {
  const FRESH = 5, MAX_DUE = 10, FREE = 15;
  function shuffle(a, rnd = Math.random) {
    const r = a.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9;,]+/g, ' ').trim();
  const senses = w => [w.fr, w.en].flatMap((s, i) => s.split(/[;,]/).map(x => i + plain(x)).filter(x => x.length > 1));

  /** Deux mots qu'aucune question ne doit opposer : même dessin, dessins trop proches, sens ou forme en commun. */
  function clash(a, b) {
    if (a.id === b.id) return true;
    if (a.pic && b.pic && (a.pic.k === b.pic.k || a.pic.near?.includes(b.pic.k) || b.pic.near?.includes(a.pic.k))) return true;
    const sb = new Set(senses(b));
    if (senses(a).some(s => sb.has(s))) return true;
    const fa = new Set([a.ms, ...a.forms.map(f => f.ms)]);
    return [b.ms, ...b.forms.map(f => f.ms)].some(f => fa.has(f));
  }

  const variety = w => w.level === 3;                    // malais de Sarawak : jamais mêlé au malais standard dans une question
  /** Les réponses proposées (la bonne comprise), mélangées : d'abord la même nature de mot et le même niveau. */
  function choices(all, target, { n = 4, pic = false, rnd = Math.random } = {}) {
    const near = w => (w.pos === target.pos ? 0 : 2) + (w.level <= target.level ? 0 : 1);
    const pool = shuffle(all.filter(w => variety(w) === variety(target) && (!pic || w.pic)), rnd).sort((a, b) => near(a) - near(b));
    const out = [target];
    for (const w of pool) { if (out.length === n) break; if (!out.some(o => clash(o, w))) out.push(w); }
    return shuffle(out, rnd);
  }

  /** La question adaptée au mot : sans image, on passe par le sens. */
  const fit = (kind, w) => (w.pic ? kind : { img2word: 'mean2word', word2img: 'word2mean', listen: 'listenmean' }[kind] || kind);

  /** Une séance « Apprendre » : révisions dues, puis cinq mots neufs présentés, reconnus, entendus, écrits. */
  function learn({ pool, cards, now, isDue, fresh = FRESH, maxDue = MAX_DUE, rnd = Math.random }) {
    const due = pool.filter(w => isDue(cards[w.id], now)).sort((a, b) => cards[a.id].due - cards[b.id].due).slice(0, maxDue);
    const news = pool.filter(w => !cards[w.id]).slice(0, fresh);
    const kinds = ['listen', 'word2img', 'img2word', 'write'];
    const steps = due.map(w => ({ kind: fit(kinds[Math.min(3, (cards[w.id].reps || 0)) % 4], w), id: w.id, final: true }));
    for (const w of news) steps.push({ kind: 'intro', id: w.id }, { kind: fit('img2word', w), id: w.id });
    for (const w of shuffle(news, rnd)) steps.push({ kind: fit('listen', w), id: w.id });
    for (const w of shuffle(news, rnd)) steps.push({ kind: 'write', id: w.id, final: true });
    return steps;
  }
  function review({ pool, cards, now, isDue, max = 20 }) {
    return learn({ pool, cards, now, isDue, fresh: 0, maxDue: max });
  }
  /** Entraînement libre : un seul type de question. Les mots déjà vus d'abord, puis la suite du niveau. */
  function free({ pool, cards, kind, n = FREE, rnd = Math.random }) {
    const seen = shuffle(pool.filter(w => cards[w.id]), rnd), rest = shuffle(pool.filter(w => !cards[w.id]).slice(0, n * 2), rnd);
    return shuffle([...seen, ...rest].slice(0, n), rnd).map(w => ({ kind: fit(kind, w), id: w.id, final: true }));
  }

  const typed = s => plain(s).replace(/[;,]/g, ' ').replace(/\s+/g, '');
  /** Le mot écrit : casse, accents, espaces et traits d'union ne comptent pas. */
  const accept = (input, w) => typed(input) === typed(w.ms);
  /** La première lettre est déjà dans le champ : on accepte aussi qui la retape, ou qui l'efface et écrit tout. */
  const written = (input, w) => accept(input, w) || accept(input.trim().slice(1), w);
  /** Rien de plus que la lettre donnée. */
  const blank = (input, w) => typed(input).length === 0 || typed(input) === typed(w.ms[0]);

  return { shuffle, clash, choices, fit, learn, review, free, accept, written, blank };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = QuizCore;
