// Reprend de xuehanyu-org ce qui ne dépend pas du chinois : illustrations (CC0), animations canvas, polices, icônes (MIT / OFL).
// Rejouable : `node scripts/import-xuehanyu.mjs [../xuehanyu-org]`. À relancer quand source/words.txt emploie un nouveau dessin.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadWords } from './lib.mjs';

const FROM = path.resolve(process.argv[2] || path.join(ROOT, '..', 'xuehanyu-org'));
const src = (...p) => path.join(FROM, ...p), dst = (...p) => path.join(ROOT, ...p);

const pics = new Map(), near = {};
for (const n of [1, 2]) {
  for (const w of JSON.parse(fs.readFileSync(src(`assets/img/hsk${n}/manifest.json`), 'utf8')).words) {
    if (w.image) pics.set(w.char, `assets/img/hsk${n}/${w.image}`);
  }
}
// groupes de dessins qu'on ne départage pas à l'œil (« ~ 二 两 »)
for (const l of fs.readFileSync(src('scripts/scene_words.tsv'), 'utf8').split(/\r?\n/)) {
  if (l.startsWith('~ ')) { const g = l.slice(2).trim().split(/\s+/); for (const a of g) near[a] = [...new Set([...(near[a] || []), ...g.filter(b => b !== a)])]; }
}
let scenes = fs.readFileSync(src('scenes.js'), 'utf8'), kit = fs.readFileSync(src('scenes-kit.js'), 'utf8');
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('introuvable : ' + a); return s.replaceAll(a, b); };
// la monnaie devient le ringgit, et scenes-my.js peut ajouter ses dessins
kit = swap(kit, "tx('¥', 0, 1, r * 1.25,", "tx('RM', 0, 1, r * 0.85,");
kit = swap(kit, "tx(n || '¥', 0, 1, n ? 11 : 14,", "tx(n || 'RM', 0, 1, n ? 11 : 10,");
scenes = scenes.replace(/'(\d+) ?¥'/g, "'RM $1'");
scenes = swap(scenes, "'RM 999', 0, 1, 23,", "'RM 999', 0, 1, 17,");           // « RM » prend plus de place que « ¥ »
scenes = swap(scenes, "'RM 9', 0, 0, 40,", "'RM 9', 0, 0, 27,");
scenes = swap(scenes, 'return { has, html,', 'return { extend: o => Object.assign(SC, o), has, html,');
const HEAD = '// Repris de xuehanyu.org par scripts/import-xuehanyu.mjs : ne pas modifier ici. Les clés sont les mots chinois du site d’origine.\n';
fs.writeFileSync(dst('scenes.js'), HEAD + scenes.replace(/\r/g, ''));
fs.writeFileSync(dst('scenes-kit.js'), HEAD + kit.replace(/\r/g, ''));

fs.rmSync(dst('assets/img'), { recursive: true, force: true });
fs.mkdirSync(dst('assets/img'), { recursive: true });
const map = {}, miss = [];
for (const w of loadWords()) {
  if (!w.pic || w.pic.startsWith('*')) continue;
  if (pics.has(w.pic)) { fs.copyFileSync(src(pics.get(w.pic)), dst('assets/img', w.id + '.webp')); map[w.pic] = 'img'; }
  else if (scenes.includes(`'${w.pic}':`)) map[w.pic] = 'scene';
  else miss.push(`${w.ms} (${w.pic})`);
}
if (miss.length) throw new Error('dessins introuvables : ' + miss.join(', '));
const out = {};
for (const k of Object.keys(map).sort()) out[k] = { type: map[k], near: (near[k] || []).filter(x => map[x]) };
fs.writeFileSync(dst('source/pictures.json'), JSON.stringify(out, null, 1) + '\n');

for (const f of ['fonts/Manrope-OFL-LICENSE.txt', 'fonts/manrope-latin-ext-wght-normal.woff2', 'fonts/manrope-latin-wght-normal.woff2']) fs.copyFileSync(src(f), dst(f));
fs.writeFileSync(dst('fonts/manrope.css'), fs.readFileSync(src('fonts/manrope.css'), 'utf8').split('/* Marque')[0].trimEnd() + '\n');
fs.cpSync(src('vendor/fontawesome'), dst('vendor/fontawesome'), { recursive: true });
fs.writeFileSync(dst('confetti.js'), swap(fs.readFileSync(src('confetti.js'), 'utf8'), "'#b8211f'", "'#2a3c98'"));
fs.copyFileSync(src('srs.js'), dst('srs.js'));
fs.writeFileSync(dst('progress.js'), swap(fs.readFileSync(src('progress.js'), 'utf8'), 'xuehanyu.progress.v1', 'melayu.progress.v1'));
console.log(`${Object.values(map).filter(x => x === 'img').length} illustrations, ${Object.values(map).filter(x => x === 'scene').length} animations`);
