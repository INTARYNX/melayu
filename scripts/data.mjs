// Des sources aux données du site : mots (image, prononciation, exemples), leçons, textes, liste des sons à produire.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, affix, isSarawak, loadWords, loadSarawak, loadExtra, loadLessons, loadTexts, loadExamples, segmenter } from './lib.mjs';

const EXAMPLES = 3;
const norm = s => s.toLowerCase().replace(/[^a-zé]+/g, ' ').trim();

/** Dessins de scenes-my.js trop proches pour être proposés ensemble dans une question (ceux de xuehanyu : pictures.json). */
const ALIKE = { tinggal: ['再见', 'jumpalagi'], jumpalagi: ['再见', 'tinggal'] };

export function buildData() {
  const standard = loadWords(), sarawak = loadSarawak(standard), words = [...standard, ...sarawak], pictures = JSON.parse(fs.readFileSync(path.join(ROOT, 'source/pictures.json'), 'utf8'));
  const segment = segmenter(standard, loadExtra()), segmentSwk = segmenter(sarawak, loadExtra('sarawak-extra.txt'), { words: standard, extra: loadExtra() });
  const byId = new Map(words.map(w => [w.id, w])), idOf = ms => standard.find(w => w.ms === ms).id;
  const audio = [];                                  // { file, text, voice }
  const examples = new Map(words.map(w => [w.id, []]));
  const cite = (e, a) => {
    for (const id of new Set(e.seg.filter(s => s.w).map(s => s.w))) examples.get(id).push({ ms: e.ms, fr: e.fr, en: e.en, seg: e.seg, a });
  };

  const lessons = [...loadLessons(), ...loadLessons('sarawak-lessons.txt')].map(l => ({
    ...l, cover: idOf(l.cover),
    grammar: l.grammar.map(g => ({ ...g, pattern: { fr: g.pattern, en: g.pattern.replace(/\b(verbe|adjectif|nom|mot|lieu|nombre)\b/g, m => ({ verbe: 'verb', adjectif: 'adjective', nom: 'noun', mot: 'word', lieu: 'place', nombre: 'number' })[m]).replace('sans conjugaison', 'with no conjugation') } })),
    lines: l.lines.map((e, i) => {
      const swk = isSarawak(l), a = `l/${l.id}-${i}`, out = { ...e, seg: (swk ? segmentSwk : segment)(e.ms), a };
      audio.push(swk ? { file: a, text: spoken(out.seg, byId), voice: e.who === 'A' ? 'C' : 'D' } : { file: a, text: e.ms, voice: e.who });
      cite(out, a);
      return { ...out, tokens: tokens(out.seg, byId) };
    }),
  }));
  for (const l of lessons) l.words = [...new Set(l.lines.flatMap(e => e.seg.filter(s => s.w).map(s => s.w)))];

  const texts = loadTexts().map(t => {
    let n = 0;
    const line = e => {
      const a = `t/${t.id}-${n++}`, out = { ...e, seg: segment(e.ms, t.gloss), a };
      audio.push({ file: a, text: e.ms.replace(/[«»]/g, ''), voice: 'A' });
      return out;
    };
    const paragraphs = t.paragraphs.map(p => p.map(line));
    for (const e of paragraphs.flat()) cite(e, e.a);
    return { ...t, cover: idOf(t.cover), paragraphs, questions: t.questions.map(({ q, a }) => ({ q: { ...q, seg: segment(q.ms, t.gloss) }, a: { ...a, seg: segment(a.ms, t.gloss) } })) };
  });

  for (const x of loadExamples()) {
    const id = idOf(x.word), e = { ms: x.ms, fr: x.fr, en: x.en, seg: segment(x.ms) };
    examples.get(id).unshift({ ...e, a: 'e/' + id, own: true });
    audio.push({ file: 'e/' + id, text: x.ms, voice: 'A' });
  }

  for (const x of loadExamples('sarawak-examples.txt')) {
    const id = sarawak.find(w => w.ms === x.word).id, e = { ms: x.ms, fr: x.fr, en: x.en, seg: segmentSwk(x.ms) };
    examples.get(id).unshift({ ...e, a: 'e/' + id, own: true });
    audio.push({ file: 'e/' + id, text: spoken(e.seg, byId), voice: 'C' });
  }

  words.forEach((w, i) => {
    audio.push(isSarawak(w) ? { file: 'w/' + w.id, text: spoken([{ t: w.ms, w: w.id }], byId), voice: 'C' } : { file: 'w/' + w.id, text: w.ms, voice: 'A' });
    w.n = i;
    w.forms = w.forms.map(f => ({ ms: f, ...(!isSarawak(w) && affix(w.ms, f) && { of: affix(w.ms, f) }) }));
    if (w.pic) {
      const key = w.pic.replace(/^\*/, ''), known = pictures[w.pic];
      if (!w.pic.startsWith('*') && !known) throw new Error(`dessin non importé : ${w.pic} (${w.ms}) — relancer scripts/import-xuehanyu.mjs`);
      const alike = known?.near.length ? known.near : ALIKE[key];
      w.pic = { k: key, ...(known?.type === 'img' && { img: 1 }), ...(alike && { near: alike }) };
    } else delete w.pic;
    if (w.like && byId.get(w.like).pic) w.pic = { ...byId.get(w.like).pic, f: w.like };           // f : le fichier de l'image, au nom du mot standard
    delete w.like;
    // de 3 à 9 mots de préférence : une phrase, pas un « Ada. » ; sans répéter la même
    const seen = new Set(), size = e => e.ms.split(' ').length, bad = e => (e.own ? -1 : size(e) < 3 ? 2 : size(e) > 9 ? 1 : 0);
    w.ex = examples.get(w.id).map((e, k) => [e, k]).sort((a, b) => bad(a[0]) - bad(b[0]) || a[1] - b[1]).map(x => x[0])
      .filter(e => !seen.has(norm(e.ms)) && seen.add(norm(e.ms))).slice(0, EXAMPLES).map(({ own, ...e }) => e);
  });
  return { words, lessons, texts, audio, byId };
}

/**
 * Ce qu'on donne à lire à la voix pour le malais de Sarawak. C'est une voix indonésienne (elle garde le vrai « a » final, comme à Kuching) :
 * on lui écrit « é » là où le e est ouvert, et la graphie parlée des mots dont l'orthographe trompe (sungei -> sungé).
 */
function spoken(seg, byId) {
  return seg.map(s => {
    if (typeof s === 'string') return s;
    const as = { Kuching: 'Kucing', 'Kek lapis': 'Kék lapis' }[s.t];
    if (as) return as;
    const w = s.w && byId.get(s.w);
    if (!w || s.t.toLowerCase() !== w.ms.toLowerCase()) return s.t;
    const say = w.say.replace(/·/g, '');
    if (isSarawak(w)) return say.replace(/ə/g, 'e').replace(/ʔ/g, 'k');
    return [...s.t].map((c, i) => (c === 'e' && say[i] === 'é' ? 'é' : c)).join('');
  }).join('');
}

/** Les jetons d'une réplique pour les exercices : mots sans ponctuation, sans la majuscule de début de phrase. */
function tokens(seg, byId) {
  const out = [];
  let start = true;
  for (const s of seg) {
    if (typeof s === 'string') {
      for (const n of s.match(/\d+/g) || []) out.push({ t: n });
      if (/[.!?…]/.test(s)) start = true;
      continue;
    }
    const proper = s.name || (s.w && /^[A-Z]/.test(byId.get(s.w).ms)) || (s.g && /^[A-Z]/.test(s.g.ms));
    out.push({ t: start && !proper ? s.t[0].toLowerCase() + s.t.slice(1) : s.t, ...(s.w && { w: s.w }), ...(s.name && { name: 1 }) });
    start = false;
  }
  return out;
}
