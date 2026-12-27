import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { ROOT, syllables, pronounce, affix } from '../scripts/lib.mjs';
import { check } from '../scripts/check.mjs';
import { buildData } from '../scripts/data.mjs';
import { enPath, frPath } from '../scripts/english.mjs';

const require = createRequire(import.meta.url), data = buildData(), at = f => path.join(ROOT, f);

test('sources : aucun mot inconnu ni hors niveau, chaque mot a son exemple', () => {
  const { errors, unused } = check();
  assert.deepEqual(errors, []);
  assert.deepEqual(unused, []);
});
test('syllabes', () => {
  for (const [w, s] of [['makan', 'ma-kan'], ['bunga', 'bu-nga'], ['tinggal', 'ting-gal'], ['pulau', 'pu-lau'], ['banyak', 'ba-nyak'], ['air', 'a-ir']]) assert.equal(syllables(w).join('-'), s);
});
test('prononciation : « e » muet, « é » ouvert, « a » final affaibli', () => {
  assert.equal(pronounce('empat', {}), 'əm·pat');
  assert.equal(pronounce('saya', {}), 'sa·yə');
  assert.equal(data.byId.get('meja').say, 'mé·jə');
});
test('Sarawak : un mot commun aux deux variétés garde le sens de la bonne', () => {
  const ids = l => data.lessons.find(x => x.id === l).lines.flatMap(e => e.seg.filter(s => s.w).map(s => s.w));
  assert.ok(ids('sarawak-makan').includes('sarawak-ya') && !ids('sarawak-makan').includes('ya'));
  assert.ok(data.lessons.filter(l => l.level < 3).every(l => l.words.every(w => !w.startsWith('sarawak-'))));
  for (const w of data.words.filter(x => x.level === 3)) { assert.ok(w.std && w.say && w.src.length, w.ms); assert.doesNotMatch(w.say, /[A-Z]|e/, `${w.ms} : e sans indication (é ou ə)`); }
  for (const a of data.audio) assert.equal('CD'.includes(a.voice), /^.\/sarawak-/.test(a.file), a.file);
});
test('affixes', () => {
  assert.equal(affix('tulis', 'menulis'), 'meN- + tulis');
  assert.equal(affix('bersih', 'membersihkan'), 'meN- + bersih + -kan');
  assert.equal(affix('cawan', 'secawan'), 'se- + cawan');
  assert.equal(affix('tidak', 'tak'), null);
});
test('chaque image existe, et chaque animation se dessine sans erreur à plusieurs instants', () => {
  const Scenes = require('../scenes.js');
  require('../scenes-my.js');
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : k === 'canvas' ? { width: 200, height: 200 } : () => ({ addColorStop() {} })), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.Path2D ??= class { constructor() { return new Proxy({}, { get: () => () => {} }); } };
  assert.deepEqual(data.words.filter(w => !w.pic).map(w => w.ms), [], 'mots sans dessin');
  for (const w of data.words) {
    if (w.pic.img) { assert.ok(fs.existsSync(at(`assets/img/${w.pic.f || w.id}.webp`)), w.ms); continue; }
    assert.ok(Scenes.has(w.pic.k), `${w.ms} : ${w.pic.k}`);
    for (const s of [0, 1.4, 3.7]) Scenes.draw(ctx, w.pic.k, s, 200);
  }
});
test('aucun caractère chinois ne reste dans un dessin employé', () => {
  const src = fs.readFileSync(at('scenes.js'), 'utf8');
  for (const w of data.words.filter(x => x.pic && !x.pic.img)) {
    const i = src.indexOf(`'${w.pic.k}': () =>`);
    if (i >= 0) assert.doesNotMatch(src.slice(i, src.indexOf('\n', i)), /glyph\(/, w.ms);
  }
});
test('sons : un fichier par mot, réplique et phrase', () => {
  const index = JSON.parse(fs.readFileSync(at('audio/index.json'), 'utf8'));
  const missing = data.audio.filter(a => !index[a.file] || !fs.existsSync(at(`audio/${a.file}.mp3`)) || fs.statSync(at(`audio/${a.file}.mp3`)).size < 1500).map(a => a.file);
  assert.deepEqual(missing, []);
  assert.equal(Object.keys(index).length, data.audio.length);
});
test('pages construites : liens et ressources locales existent, aucun identifiant en double', { skip: !fs.existsSync(at('index.html')) }, () => {
  const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).concat(['mot', 'textes', 'contes', 'dialogues', 'grammaire', 'en', 'en/word', 'en/texts', 'en/folk-tales', 'en/dialogues', 'en/grammar'].flatMap(d => fs.readdirSync(at(d)).filter(f => f.endsWith('.html')).map(f => `${d}/${f}`)));
  assert.ok(files.length > 500);
  const seen = new Map(), exists = f => seen.get(f) ?? (seen.set(f, fs.existsSync(at(f))), seen.get(f));
  for (const f of files) {
    const html = fs.readFileSync(at(f), 'utf8'), ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(new Set(ids).size, ids.length, f);
    assert.doesNotMatch(html, /undefined|\[object|NaN/, f);
    for (const [, u] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|#|mailto:)/.test(u)) continue;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(f), u.split(/[?#]/)[0]));
      assert.ok(exists(target), `${f} -> ${u}`);
    }
    for (const [, a] of html.matchAll(/data-(?:play|say)="([^"]+)"/g)) assert.ok(exists(`audio/${a}.mp3`), `${f} : son ${a}`);
  }
});
test('les scripts du site se lisent sans erreur', () => {
  for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith('.js'))) new vm.Script(fs.readFileSync(at(f), 'utf8'), { filename: f });
});
test('référencement : chaque page a sa sœur dans l’autre langue, un titre court et unique, un seul h1', { skip: !fs.existsSync(at('en/index.html')) }, () => {
  const urls = [...fs.readFileSync(at('sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/[^/]+\/([^<]*)<\/loc><lastmod>(\d{4}-\d\d-\d\d)</g)].map(m => m[1]), titles = new Set(), descs = new Set();
  assert.ok(urls.length > 1400 && urls.length % 2 === 0);
  const all = new Set(urls);
  for (const u of urls) {
    const en = u.startsWith('en/'), html = fs.readFileSync(at(u === '' || u.endsWith('/') ? u + 'index.html' : u), 'utf8'), one = rx => html.match(rx)?.[1];
    const twin = l => one(new RegExp(`hreflang="${l}" href="https://[^/]+/([^"]*)"`));
    assert.equal(twin(en ? 'en' : 'fr'), u);
    assert.ok(all.has(twin(en ? 'fr' : 'en')), u);
    assert.equal(enPath(twin('fr')), twin('en'), u); assert.equal(frPath(twin('en')), twin('fr'), u);
    if (en) assert.doesNotMatch(u, /^en\/(mot|textes|contes|grammaire|vocabulaire|sons)/);
    assert.equal(one(/<html lang="(\w+)"/), en ? 'en' : 'fr', u);
    assert.ok(one(/rel="canonical" href="https:\/\/[^/]+\/([^"]*)"/) === u, u);
    assert.equal((html.match(/hreflang="(fr|en|x-default)" href="https/g) || []).length, 3, u);
    const title = one(/<title>([^<]*)</), desc = one(/name="description" content="([^"]*)"/);
    assert.ok(title.length <= 65, `${u} : ${title}`);
    assert.ok(!titles.has(title) && !descs.has(desc), `${u} : titre ou description en double`);
    titles.add(title); descs.add(desc);
    assert.equal((html.match(/<h1/g) || []).length, 1, u);
    for (const [, j] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(j);
    if (en) assert.doesNotMatch(html, /lang="fr">(?!FR<|Français<)/, u);
  }
});
test('les écrans qui montrent plusieurs dessins les laissent fixes (animés, ils ralentissaient le téléphone)', () => {
  assert.match(fs.readFileSync(at('quiz.js'), 'utf8'), /Pic\.mount\(hub, true\)/);
  assert.match(fs.readFileSync(at('index.js'), 'utf8'), /Pic\.mount\(document, true\)/);
  assert.match(fs.readFileSync(at('read.js'), 'utf8'), /Pic\.mount\(document, document\.querySelectorAll\('canvas\[data-scene\]'\)\.length > 1\)/);
});
