import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildData } from '../scripts/data.mjs';

const require = createRequire(import.meta.url), { words, lessons, byId } = buildData();
const Quiz = require('../quiz-core.js'), Practice = require('../practice.js'), SRS = require('../srs.js'), Dict = require('../dict-search.js'), Sounds = require('../sounds-core.js');
const rng = seed => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const DAY = 86400000;

test('quiz : quatre réponses, dont la bonne une seule fois, sans image ni sens en double', () => {
  for (const w of words) for (const pic of [false, true]) {
    if (pic && !w.pic) continue;
    const c = Quiz.choices(words, w, { pic, rnd: rng(w.n + 1) });
    assert.equal(c.length, 4, w.ms);
    assert.equal(c.filter(x => x === w).length, 1);
    if (pic) assert.ok(c.every(x => x.pic));
    assert.ok(c.every(x => (x.level === 3) === (w.level === 3)), `${w.ms} : deux variétés dans une question`);
    c.forEach((a, i) => c.slice(i + 1).forEach(b => assert.ok(!Quiz.clash(a, b), `${a.ms} / ${b.ms}`)));
  }
});
test('quiz : deux mots de même sens ou de même dessin ne s’opposent jamais', () => {
  assert.ok(Quiz.clash(byId.get('ekor'), byId.get('anjing')));
  assert.ok(!Quiz.clash(byId.get('kucing'), byId.get('buku')));
});
test('quiz : une séance présente cinq mots neufs, puis chaque mot finit noté une fois', () => {
  const pool = words.filter(w => w.level === 1), steps = Quiz.learn({ pool, cards: {}, now: 0, isDue: SRS.isDue, rnd: rng(3) });
  assert.deepEqual(steps.filter(s => s.kind === 'intro').map(s => s.id), pool.slice(0, 5).map(w => w.id));
  assert.equal(steps.filter(s => s.final).length, 5);
  for (const s of steps) if (['img2word', 'word2img', 'listen'].includes(s.kind)) assert.ok(byId.get(s.id).pic, `${s.id} sans image`);
});
test('quiz : les mots dus passent avant les nouveaux', () => {
  const now = Date.UTC(2026, 0, 10), pool = words.slice(0, 20), cards = { [pool[3].id]: SRS.grade(undefined, true, now - 5 * DAY), [pool[4].id]: SRS.grade(undefined, true, now) };
  const steps = Quiz.learn({ pool, cards, now, isDue: SRS.isDue, rnd: rng(1) });
  assert.equal(steps[0].id, pool[3].id);
  assert.ok(!steps.some(s => s.id === pool[4].id));
});
test('quiz : écriture, sans tenir compte de la casse, des accents, des espaces ni des traits d’union', () => {
  const ok = (s, id) => Quiz.accept(s, byId.get(id));
  assert.ok(ok(' Terima  Kasih ', 'terima-kasih') && ok('sama sama', 'sama-sama') && ok('lrt', 'lrt'));
  assert.ok(!ok('kucin', 'kucing') && !ok('', 'kucing'));
});
test('révision espacée : 1 jour, 3 jours, puis plus ; une erreur revient dans dix minutes', () => {
  const now = new Date(2026, 0, 5, 12).getTime(), a = SRS.grade(undefined, true, now), b = SRS.grade(a, true, a.due), c = SRS.grade(b, true, b.due);
  assert.deepEqual([a.interval, b.interval], [1, 3]);
  assert.ok(c.interval > 3);
  assert.equal(SRS.grade(c, false, now).due, now + 600000);
});
test('exercices : chaque leçon donne huit questions justes', () => {
  for (const l of lessons) for (const seed of [1, 2, 3]) {
    const qs = Practice.build(l, { words: byId, rnd: rng(seed) });
    assert.ok(qs.length >= 7, `${l.id} : ${qs.length}`);
    for (const q of qs) {
      const e = l.lines[q.line];
      if (q.type === 'order') { assert.deepEqual([...q.tiles].sort(), [...q.answer].sort()); assert.ok(Practice.sameOrder(q.answer, q.answer)); continue; }
      assert.equal(q.choices.filter(c => c.ok).length, 1);
      assert.equal(new Set(q.choices.map(c => c.text)).size, q.choices.length);
      if (q.type === 'gap') { assert.ok(q.choices.length >= 3, `${l.id} : ${q.word}`); const [a, z] = Practice.split(e, q.word); assert.equal((a + q.word + z).toLowerCase(), e.ms.toLowerCase()); assert.notEqual(z, '', `${l.id} : ${q.word}`); }
    }
  }
});
test('exercices : un mot de temps passe de la tête à la fin', () => {
  assert.ok(Practice.sameOrder(['saya', 'datang', 'esok'], ['esok', 'saya', 'datang']));
  assert.ok(Practice.sameOrder(['di mana', 'tandas'], ['tandas', 'di mana']));
  assert.ok(!Practice.sameOrder(['datang', 'saya', 'esok'], ['esok', 'saya', 'datang']));
});
test('dictionnaire : par le mot, une forme, le français sans accents ou l’anglais', () => {
  const first = q => Dict.search(words, q)[0]?.id;
  assert.equal(first('makan'), 'makan');
  assert.equal(first('membeli'), 'beli');
  assert.equal(first('ecole'), 'sekolah');
  assert.equal(first('cat'), 'kucing');
  assert.equal(first('sama sama'), 'sama-sama');
  assert.equal(first('manok'), 'sarawak-manok');
  assert.ok(Dict.search(words, 'ayam').some(w => w.id === 'sarawak-manok'), 'le mot standard mène aussi au mot de Sarawak');
  assert.deepEqual(Dict.search(words, 'zzzz'), []);
  for (const w of words) assert.ok(Dict.CATS[w.cat], w.cat);
});
test('sons : trois mots proches, différents', () => {
  for (let s = 1; s < 40; s++) { const { word, choices } = Sounds.question(words, rng(s)); assert.equal(new Set(choices).size, 3); assert.ok(choices.includes(word) && choices.every(c => c === word || Sounds.distance(c.ms, word.ms) <= 2)); }
});

test('écrire le mot : la première lettre donnée ne se retape pas, mais la retaper ne compte pas faux', () => {
  const { written, blank } = createRequire(import.meta.url)('../quiz-core.js'), w = { ms: 'nama' };
  for (const ok of ['nama', 'nnama', 'Nama ']) assert.equal(written(ok, w), true, ok);
  for (const ko of ['ama', 'nam', 'nnnama']) assert.equal(written(ko, w), false, ko);
  assert.equal(blank('n', w), true); assert.equal(blank('', w), true); assert.equal(blank('na', w), false);
});
