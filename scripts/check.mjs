// Valide les sources : mots inconnus, mots hors niveau, repères de grammaire, mots sans exemple. `node scripts/check.mjs`
import { SARAWAK, loadWords, loadSarawak, loadExtra, loadLessons, loadTexts, loadExamples, segmenter } from './lib.mjs';

export function check() {
  const standard = loadWords(), sarawak = loadSarawak(standard), words = [...standard, ...sarawak], byId = new Map(words.map(w => [w.id, w]));
  const std = segmenter(standard, loadExtra()), swk = segmenter(sarawak, loadExtra('sarawak-extra.txt'), { words: standard, extra: loadExtra() });
  const errors = [], used = new Set();
  const scan = (ms, level, where, gloss) => {
    for (const s of (level === SARAWAK ? swk : std)(ms, gloss)) {
      if (typeof s === 'string') continue;
      if (s.x) errors.push(`${where} : mot inconnu « ${s.t} » — ${ms}`);
      if (s.w) { used.add(s.w); if (byId.get(s.w).level > level) errors.push(`${where} : « ${s.t} » est du niveau ${byId.get(s.w).level} — ${ms}`); }
    }
  };
  const ids = new Set();
  for (const w of words) { if (ids.has(w.id)) errors.push('doublon : ' + w.ms); ids.add(w.id); }
  for (const l of [...loadLessons(), ...loadLessons('sarawak-lessons.txt')]) {
    l.lines.forEach((e, i) => scan(e.ms, l.level, `${l.id} #${i + 1}`));
    for (const g of l.grammar) if (!l.lines[g.line]?.ms.includes(g.mark)) errors.push(`${l.id} : repère « ${g.mark} » absent de la réplique ${g.line + 1}`);
    if (!words.some(w => w.ms === l.cover)) errors.push(`${l.id} : image « ${l.cover} » inconnue`);
  }
  for (const t of loadTexts()) {
    for (const e of [...t.paragraphs.flat(), ...t.questions.flatMap(q => [q.q, q.a])]) scan(e.ms, t.level, t.id, t.gloss);
    if (!words.some(w => w.ms === t.cover)) errors.push(`${t.id} : image « ${t.cover} » inconnue`);
  }
  for (const e of loadExamples()) {
    if (!words.some(w => w.ms === e.word)) errors.push(`exemple : mot inconnu « ${e.word} »`);
    scan(e.ms, 2, 'exemple ' + e.word);
  }
  for (const e of loadExamples('sarawak-examples.txt')) {
    const w = sarawak.find(x => x.ms === e.word);
    if (!w) errors.push(`exemple : mot de Sarawak inconnu « ${e.word} »`);
    else if (!swk(e.ms).some(s => s.w === w.id)) errors.push(`exemple : « ${e.word} » absent de sa phrase — ${e.ms}`);
    scan(e.ms, SARAWAK, 'exemple ' + e.word);
  }
  return { errors, unused: words.filter(w => !used.has(w.id)).map(w => w.ms), words };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split(/[\\/]/).pop())) {
  const { errors, unused, words } = check();
  errors.forEach(e => console.error(e));
  if (unused.length) console.error('Sans exemple :', unused.join(', '));
  console.log(`${words.length} mots (${[1, 2, 3].map(n => words.filter(w => w.level === n).length).join(' + ')}), ${errors.length} erreur(s), ${unused.length} mot(s) sans exemple`);
  process.exit(errors.length || unused.length ? 1 : 0);
}
