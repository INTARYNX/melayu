// Lecture et validation des sources (source/*.txt). Aucune dépendance. Utilisé par build.mjs et par les tests.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, 'source', f), 'utf8').replace(/\r/g, '');
const cells = l => l.split('|').map(s => s.trim());
export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const NAMES = ['Aina', 'Daniel', 'Hana', 'Mei Ling', 'Kumar', 'Farid', 'Sofia', 'Amir', 'Ali', 'Ravi', 'Pak Man', 'Pak Pandir', 'Mak Andeh',
  'Tanggang', 'Hang Nadim', 'Dayang', 'Kuching', 'Sarawak', 'Santubong', 'Bako', 'Malaysia', 'Kuala Lumpur', 'Melaka', 'Langkawi', 'Pulau Pinang', 'Singapura'];

// ------------------------------------------------------------ prononciation
const VOWEL = /[aeiouəé]/;
/**
 * Découpe un mot en syllabes. Règles du malais : ng, ny, sy, kh sont une seule consonne ; ai, au, oi ne forment une
 * diphtongue qu'en fin de mot (pu-lau, mais la-ut) ; une consonne entre deux voyelles ouvre la syllabe suivante.
 */
export function syllables(word) {
  const u = [];
  for (let i = 0; i < word.length; i++) {
    const two = word.slice(i, i + 2);
    if (/^(ng|ny|sy|kh)$/i.test(two)) { u.push(two); i++; }
    else if (/^(ai|au|oi)$/i.test(two) && i + 2 === word.length && i > 0) { u.push(two); i++; }
    else u.push(word[i]);
  }
  const isV = x => VOWEL.test(x[0].toLowerCase());
  const out = [];
  let cur = '';
  for (let i = 0; i < u.length; i++) {
    cur += u[i];
    if (!isV(u[i])) continue;
    let n = 0;
    while (i + 1 + n < u.length && !isV(u[i + 1 + n])) n++;
    if (i + 1 + n >= u.length) { cur += u.slice(i + 1).join(''); break; }      // consonnes finales
    for (let k = 0; k < n - 1; k++) cur += u[++i];
    out.push(cur); cur = '';
  }
  if (cur) out.push(cur);
  return out;
}

/** « meja » + graphie méja -> « mé·jə » : e muet noté ə, e ouvert é, a final [ə] comme dans la péninsule. */
export function pronounce(ms, o = {}) {
  const src = (o.e || ms).split(' '), forced = o.s ? o.s.split(' ') : null;
  return src.map((w, i) => {
    if (w === w.toUpperCase() && w.length > 1) return w;
    const syl = (w.includes('-') && !forced ? w.split('-').flatMap(p => [...syllables(p), '-']).slice(0, -1) : forced ? forced[i].split('-') : syllables(w));
    const parts = syl.map(s => s.replace(/e/g, 'ə').replace(/E/g, 'Ə'));
    const last = parts.length - 1;
    const mute = s => (/[^aeiouəé]a$/i.test(s) || s === 'a' ? s.slice(0, -1) + 'ə' : s);
    for (let k = 0; k <= last; k++) if ((k === last || parts[k + 1] === '-') && o.a !== '1' && syl.length > 1) parts[k] = mute(parts[k]);
    return parts.join('·').replace(/·-·/g, '-').toLowerCase();
  }).join(' ');
}

/** D'où vient une forme : membeli = meN- + beli. null pour une simple variante (tak, nak). */
export function affix(root, form) {
  const r = root.toLowerCase(), f = form.toLowerCase();
  const tail = r.slice(1);
  if (f.length <= r.length || f.includes('-') || !(f.includes(r) || (/^[tpks]/.test(r) && f.includes(tail)))) return null;
  let pre = '', suf = '';
  const at = f.includes(r) ? f.indexOf(r) : f.indexOf(tail), len = f.includes(r) ? r.length : tail.length;
  const a = f.slice(0, at), z = f.slice(at + len);
  if (/^me/.test(a)) pre = 'meN-'; else if (/^di/.test(a)) pre = 'di-'; else if (/^be/.test(a)) pre = 'ber-'; else if (/^te/.test(a)) pre = 'ter-';
  else if (/^per/.test(a)) pre = 'per-'; else if (/^pe/.test(a)) pre = 'pe-'; else if (/^se/.test(a)) pre = 'se-'; else if (a) return null;
  if (['kan', 'an', 'i', 'nya'].includes(z)) suf = '-' + z; else if (z) return null;
  return [pre, root, suf].filter(Boolean).join(' + ');
}

// ------------------------------------------------------------ sources
export function loadWords() {
  const words = [];
  let level = 0, cat = '';
  for (const l of read('words.txt').split('\n')) {
    if (l.startsWith('## ')) { [, level, cat] = l.match(/^## (\d) (.+)$/); level = +level; continue; }
    if (!l || l.startsWith('#')) continue;
    const [ms, pos, fr, en, pic = '', opts = ''] = cells(l);
    // la remarque (n=) vient en dernier et peut contenir des « ; »
    const cut = opts.search(/(^|;)n=/), list = cut < 0 ? opts.split(';') : [...opts.slice(0, cut).split(';'), opts.slice(cut).replace(/^;/, '')];
    const o = Object.fromEntries(list.filter(Boolean).map(x => [x.slice(0, x.indexOf('=')).trim(), x.slice(x.indexOf('=') + 1).trim()]));
    const note = o.n ? o.n.split(' // ') : null;
    if (note && note.length !== 2) throw new Error('remarque sans traduction : ' + l);
    words.push({ id: slug(ms), ms, pos, fr, en, level, cat, pic, say: pronounce(ms, o),
      forms: o.f ? o.f.split(',').map(s => s.trim()) : [], ...(o.c && { clf: o.c }), ...(note && { note: { fr: note[0], en: note[1] } }) });
  }
  return words;
}

/**
 * Malais de Sarawak (niveau 3) : mot | nature | fr | en | équivalent standard | prononciation | sources | options.
 * L'identifiant porte le préfixe « sarawak- » : le même mot existe souvent en malais standard, avec un autre sens.
 */
export const SARAWAK = 3;
export const isSarawak = w => w.level === SARAWAK;
export function loadSarawak(standard) {
  const words = [], known = ms => standard.find(w => w.ms === ms || w.forms.includes(ms));
  let cat = '';
  for (const l of read('sarawak-words.txt').split('\n')) {
    if (l.startsWith('## ')) { cat = l.slice(3).trim(); continue; }
    if (!l || l.startsWith('#')) continue;
    const [ms, pos, fr, en, std, say, src, opts = ''] = cells(l);
    if (!say || !src) throw new Error('mot de Sarawak incomplet : ' + l);
    const at = opts.search(/(^|;)n=/), o = Object.fromEntries((at < 0 ? opts : opts.slice(0, at)).split(';').filter(Boolean).map(x => x.split('=').map(s => s.trim())));
    const note = at < 0 ? null : opts.slice(at).replace(/^;?n=/, '').split(' // ');
    if (note && note.length !== 2) throw new Error('remarque sans traduction : ' + l);
    const like = o.i === '-' || o.i?.startsWith('*') ? null : known(o.i || std);
    if (o.i && o.i !== '-' && !o.i.startsWith('*') && !like) throw new Error(`image inconnue : ${o.i} (${ms})`);
    words.push({ id: 'sarawak-' + slug(ms), ms, pos, fr, en, level: SARAWAK, cat, std, say, src: src.split(' '), like: like?.id, pic: o.i?.startsWith('*') ? o.i : '',
      forms: o.f ? o.f.split(',').map(s => s.trim()) : [], ...(note && { note: { fr: note[0], en: note[1] } }) });
  }
  return words;
}

export function loadExtra(file = 'extra.txt') {
  return read(file).split('\n').filter(l => l && !l.startsWith('#')).map(l => {
    const [ms, fr, en, forms = ''] = cells(l);
    return { ms, fr, en, forms: forms ? forms.split(',') : [] };
  });
}

const line3 = l => { const [ms, fr, en, more] = cells(l); if (!ms || !fr || !en || more !== undefined) throw new Error('ligne mal formée : ' + l); return { ms, fr, en }; };

export function loadLessons(file = 'lessons.txt') {
  const out = [];
  let cur;
  for (const l of read(file).split('\n')) {
    if (!l || l.startsWith('#')) continue;
    if (l.startsWith('= ')) {
      const [id, level, cover, ms, fr, en] = cells(l.slice(2));
      out.push(cur = { id, level: +level, cover, title: { ms, fr, en }, lines: [], grammar: [] });
    } else if (l.startsWith('@ ')) { const [fr, en] = cells(l.slice(2)); cur.scene = { fr, en }; }
    else if (l.startsWith('! ')) {
      const [pattern, tfr, ten, fr, en, n, mark] = cells(l.slice(2));
      cur.grammar.push({ pattern, title: { fr: tfr, en: ten }, text: { fr, en }, line: +n - 1, mark });
    } else if (/^[AB]: /.test(l)) cur.lines.push({ who: l[0], ...line3(l.slice(3)) });
    else throw new Error('ligne inconnue : ' + l);
  }
  return out;
}

export function loadTexts() {
  const out = [];
  let cur, open = false;
  for (const l of read('texts.txt').split('\n')) {
    if (!l) { open = false; continue; }
    if (l.startsWith('#')) continue;
    if (l.startsWith('= ')) {
      const [id, level, cover, ms, fr, en, kind] = cells(l.slice(2));
      out.push(cur = { id, level: +level, cover, kind, title: { ms, fr, en }, paragraphs: [], gloss: [], questions: [] });
      open = false;
    } else if (l.startsWith('@ ')) { const [fr, en] = cells(l.slice(2)); cur.summary = { fr, en }; }
    else if (l.startsWith('+ ')) cur.gloss.push(line3(l.slice(2)));
    else if (l.startsWith('? ')) { const [q, a] = l.slice(2).split('>>'); cur.questions.push({ q: line3(q), a: line3(a) }); }
    else { if (!open) { cur.paragraphs.push([]); open = true; } cur.paragraphs.at(-1).push(line3(l)); }
  }
  return out;
}

/** Phrases d'exemple écrites pour les mots qu'aucun dialogue ni texte n'emploie : mot | malais | fr | en */
export function loadExamples(file = 'examples.txt') {
  return read(file).split('\n').filter(l => l && !l.startsWith('#')).map(l => {
    const [word, ...rest] = cells(l);
    return { word, ...line3(rest.join(' | ')) };
  });
}

// ------------------------------------------------------------ segmentation
const CLITIC = /(nya|kah|lah|ku|mu)$/;
/**
 * Segmenteur : découpe une phrase en mots connus, au plus long. `segment(ms, gloss)` rend une liste de
 * chaînes (ponctuation) et de { t: texte, w: id du mot } / { t, g: glose } / { t, x: true } (inconnu).
 * `under` : { words, extra } d'une autre variété, consultés seulement pour ce que la première ne connaît pas.
 */
export function segmenter(words, extra, under) {
  const base = new Map();
  if (under) fill(under.words, under.extra);
  fill(words, extra);
  function fill(words, extra) {
    for (const e of extra) for (const k of [e.ms, ...e.forms]) base.set(k.toLowerCase(), { g: { ms: e.ms, fr: e.fr, en: e.en } });
    for (const n of NAMES) base.set(n.toLowerCase(), { name: true });
    for (const w of words) for (const k of w.forms) base.set(k.toLowerCase(), { w: w.id });
    for (const w of words) base.set(w.ms.toLowerCase(), { w: w.id });
  }
  return function segment(ms, gloss = []) {
    const own = new Map(gloss.map(g => [g.ms.toLowerCase(), { g }]));
    const find = k => own.get(k) || base.get(k);
    const look = k => {
      let r = find(k);
      if (r) return r;
      const m = k.match(/^([a-z]+)-([a-z]+)$/);
      if (m && m[1] === m[2]) return find(m[1]);                       // pluriel par redoublement
      return CLITIC.test(k) ? find(k.replace(CLITIC, '')) : undefined;
    };
    const tok = ms.match(/[A-Za-zé]+(?:-[A-Za-z]+)*|[0-9]+|[^A-Za-zé0-9]+/g) || [];
    const out = [];
    for (let i = 0; i < tok.length; i++) {
      if (!/^[A-Za-zé]/.test(tok[i])) { out.push(tok[i]); continue; }
      let hit = null, n = 1;
      for (const span of [5, 3, 1]) {                                   // 3 mots, 2 mots, 1 mot (espaces compris)
        const part = tok.slice(i, i + span);
        if (part.length < span || part.some((p, k) => k % 2 && p !== ' ')) continue;
        hit = look(part.join('').toLowerCase());
        if (hit) { n = span; break; }
      }
      out.push({ t: tok.slice(i, i + n).join(''), ...(hit || { x: true }) });
      i += n - 1;
    }
    return out;
  };
}
