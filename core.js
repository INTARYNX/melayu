// =========================================================================
// CORE — commun à toutes les pages : langue, stockage, sons, images, sens d'un mot au toucher, fiche d'un mot.
// Aucune dépendance. <html data-root> donne le chemin vers la racine du site ("" ou "../").
// =========================================================================
const ROOT = document.documentElement.dataset.root || '';
const WORDS = document.documentElement.dataset.words ?? ROOT + 'mot/';   // les pages de mots de la même langue
const VERSION = document.documentElement.dataset.v || '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const Store = {
  get(key, fallback = null) { try { const v = JSON.parse(localStorage.getItem('melayu.' + key)); return v ?? fallback; } catch { return fallback; } },
  set(key, v) { try { localStorage.setItem('melayu.' + key, JSON.stringify(v)); } catch {} },
};

// ------------------------------------------------------------------ langue
const Lang = (() => {
  let forced = null;                                   // un lien peut imposer la langue : ?lang=en
  try { const p = new URLSearchParams(location.search).get('lang'); if (p === 'fr' || p === 'en') forced = p; } catch {}
  // Une page anglaise (en/…) n'existe qu'en anglais ; une page française renvoie vers elle qui a choisi l'anglais (script en tête de page), et se traduit sur place hors ligne.
  const english = document.documentElement.lang === 'en';
  if (english && !Store.get('lang')) Store.set('lang', 'en');
  let lang = english ? 'en' : forced || (Store.get('lang') === 'en' ? 'en' : 'fr');
  const listeners = [];
  /** Textes fixes de la page : le français est dans le HTML, l'anglais dans data-en, data-en-html ou data-en-label. */
  function fixed(root = document) {
    const all = sel => root.querySelectorAll(sel);
    all('[data-en]').forEach(e => { e.dataset.fr ??= e.textContent; e.textContent = e.dataset[lang]; });
    all('[data-en-html]').forEach(e => { e.dataset.frHtml ??= e.innerHTML; e.innerHTML = lang === 'en' ? e.dataset.enHtml : e.dataset.frHtml; });
    all('[data-en-label]').forEach(e => { e.dataset.frLabel ??= e.getAttribute('aria-label'); e.setAttribute('aria-label', lang === 'en' ? e.dataset.enLabel : e.dataset.frLabel); });
    all('[data-en-ph]').forEach(e => { e.dataset.frPh ??= e.placeholder; e.placeholder = lang === 'en' ? e.dataset.enPh : e.dataset.frPh; });
  }
  function apply() {
    document.documentElement.lang = lang;
    fixed();
    document.querySelectorAll('.lang-switch button').forEach(b => {
      b.classList.toggle('active', b.dataset.lang === lang);
      b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    });
  }
  function set(l) {
    if (forced) {                                      // le choix de l'utilisateur l'emporte sur le lien
      forced = null;
      const u = new URL(location.href);
      u.searchParams.delete('lang');
      try { history.replaceState(history.state, '', u); } catch {}
    }
    lang = l;
    Store.set('lang', l);
    apply();
    listeners.forEach(f => f(l));
  }
  /** Passe à la page sœur ; sur place si on revient au français d'une page française, ou hors ligne. */
  function choose(l) {
    const stay = english ? l === 'en' : l === 'fr' || !navigator.onLine;
    if (stay) { set(l); return; }
    Store.set('lang', l);
    const q = new URLSearchParams(location.search);
    q.delete('lang');
    location.href = document.documentElement.dataset.alt + (q.size ? '?' + q : '') + location.hash;
  }
  document.addEventListener('click', e => { const b = e.target.closest?.('.lang-switch [data-lang]'); if (b && b.dataset.lang !== lang) choose(b.dataset.lang); });
  return { get: () => lang, set, apply, fixed, onChange: f => listeners.push(f) };
})();
/** L('texte', 'text') : le texte dans la langue de l'interface. */
const L = (fr, en) => (Lang.get() === 'en' ? en : fr);

// ------------------------------------------------------------------ message bref
function toast(text) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status'); el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 5000);
}

// ------------------------------------------------------------------ sons
// Le fichier du site d'abord ; s'il manque, la voix malaise (ou indonésienne) du système.
const Speech = (() => {
  const player = typeof Audio === 'function' ? new Audio() : null;       // un seul lecteur : iOS n'autorise que celui déjà débloqué
  let end = null, turn = 0;
  function finish() { const f = end; end = null; if (f) f(); }
  function stop() {
    turn++;
    if (player) player.pause();
    try { window.speechSynthesis?.cancel(); } catch {}
    finish();
  }
  function voice() {
    const all = window.speechSynthesis?.getVoices?.() || [];
    return all.find(v => /^ms/i.test(v.lang)) || all.find(v => /^id/i.test(v.lang)) || null;
  }
  function synth(text, slow) {
    const v = voice();
    if (!window.speechSynthesis || !v) { toast(L('Son indisponible pour l’instant.', 'Sound unavailable right now.')); finish(); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = slow ? 0.6 : 0.9;
    u.onend = u.onerror = finish;
    speechSynthesis.speak(u);
  }
  /** Lit audio/<file>.mp3 ; la promesse se résout à la fin de la lecture, ou quand on l'arrête. */
  function play(file, text = '', slow = false) {
    stop();
    const mine = turn;
    return new Promise(ok => {
      end = ok;
      if (!player || !file) return synth(text, slow);
      player.onended = () => { if (mine === turn) finish(); };
      player.onerror = () => { if (mine === turn) synth(text, slow); };
      player.src = file.startsWith('blob:') ? file : `${ROOT}audio/${file}.mp3`;
      player.preservesPitch = true;
      player.playbackRate = slow ? 0.72 : 1;
      player.play().catch(e => { if (mine === turn && e.name !== 'AbortError' && !player.error) finish(); });       // lecture refusée avant tout geste : silence
    });
  }
  const preload = files => files.forEach(f => fetch(`${ROOT}audio/${f}.mp3`).catch(() => {}));
  return { play, stop, preload };
})();
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-play]');
  if (!b) return;
  document.querySelectorAll('.playing').forEach(x => x.classList.remove('playing', 'on'));
  b.classList.add('playing', 'on');
  Speech.play(b.dataset.play, b.dataset.ms, b.dataset.slow !== undefined).then(() => b.classList.remove('playing', 'on'));
});

// ------------------------------------------------------------------ données
const Data = (() => {
  const cache = {};
  const load = name => (cache[name] ??= fetch(`${ROOT}data/${name}.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch(e => { delete cache[name]; throw e; }));
  let map = null;
  /** Les mots, dans l'ordre d'apprentissage, et leur index par identifiant. */
  const words = async () => { const list = await load('words'); map ??= new Map(list.map(w => [w.id, w])); return { list, map }; };
  return { words, lessons: () => load('lessons') };
})();

const POS = { n: ['nom', 'noun'], v: ['verbe', 'verb'], adj: ['adjectif', 'adjective'], adv: ['adverbe', 'adverb'], prep: ['préposition', 'preposition'], pron: ['pronom', 'pronoun'],
  conj: ['conjonction', 'conjunction'], num: ['nombre', 'number'], q: ['mot interrogatif', 'question word'], clf: ['classificateur', 'classifier'], part: ['particule', 'particle'], expr: ['expression', 'phrase'] };
const levelName = n => (n === 3 ? 'Sarawak' : L('Niveau ', 'Level ') + n);                 // 3 : le parcours en malais de Sarawak
const posName = p => L(...(POS[p] || [p, p]));
/** Le premier sens, pour les listes et les réponses de quiz. */
const gist = w => w[Lang.get()].split(';')[0].trim();

// ------------------------------------------------------------------ images : illustration (img) ou dessin animé (canvas, scenes.js)
const Pic = {
  html(w, cls = '') {
    if (!w.pic) return '';
    return w.pic.img ? `<img class="${cls}" src="${ROOT}assets/img/${w.pic.f || w.id}.webp" width="512" height="512" alt="" loading="lazy" decoding="async">` : Scenes.html(w.pic.k, cls);
  },
  mount(root, still = false) { if (typeof Scenes !== 'undefined') Scenes.mount(root, { still }); },
};

// ------------------------------------------------------------------ phrases dont chaque mot se touche
const segHtml = (seg, mark) => seg.map(s => {
  if (typeof s === 'string') return esc(s);
  const t = mark && s.w === mark ? `<mark>${esc(s.t)}</mark>` : esc(s.t);
  return s.w ? `<span class="w" data-w="${esc(s.w)}">${t}</span>` : s.g ? `<span class="w" data-gm="${esc(s.g.ms)}" data-gfr="${esc(s.g.fr)}" data-gen="${esc(s.g.en)}">${t}</span>` : t;
}).join('');

const WordPop = (() => {
  let pop = null;
  const hide = () => { pop?.remove(); pop = null; };
  async function show(el) {
    hide();
    let html;
    if (el.dataset.w) {
      const { map } = await Data.words().catch(() => ({ map: new Map() })), w = map.get(el.dataset.w);
      if (!w) return;
      const same = w.ms.toLowerCase() === el.textContent.toLowerCase();
      const form = !same && w.forms.find(f => f.ms === el.textContent.toLowerCase());
      html = `<b lang="ms">${esc(el.textContent)}</b>${same ? '' : ` · ${form?.of ? esc(form.of) : `<span lang="ms">${esc(w.ms)}</span>`}`}<br>${esc(w[Lang.get()])}<br><a href="${WORDS}${w.id}.html" data-sheet="${w.id}">${L('Voir la fiche', 'Open the word')}</a>`;
    } else html = `<b lang="ms">${esc(el.dataset.gm)}</b><br>${esc(L(el.dataset.gfr, el.dataset.gen))}`;
    hide();
    pop = document.createElement('div');
    pop.className = 'word-pop'; pop.setAttribute('role', 'status'); pop.innerHTML = html;
    document.body.appendChild(pop);
    const r = pop.getBoundingClientRect(), a = el.getBoundingClientRect();
    pop.style.left = Math.min(Math.max(8, a.left + a.width / 2 - r.width / 2), innerWidth - r.width - 8) + 'px';
    pop.style.top = (a.top - r.height - 8 < 8 ? a.bottom + 8 : a.top - r.height - 8) + 'px';
  }
  document.addEventListener('click', e => {
    const w = e.target.closest?.('.w');
    if (w) { e.preventDefault(); e.stopPropagation(); show(w); return; }
    if (!e.target.closest?.('.word-pop')) hide();
  }, true);
  addEventListener('scroll', hide, { passive: true, capture: true });
  return { show, hide };
})();

// ------------------------------------------------------------------ s'enregistrer et se comparer (rien ne quitte l'appareil)
const Recorder = (() => {
  let rec = null, url = null, timer = 0;
  const label = (b, on) => { b.classList.toggle('rec', on); b.innerHTML = on ? `<i class="fa-solid fa-stop"></i> ${L('Arrêter', 'Stop')}` : `<i class="fa-solid fa-microphone"></i> ${L('Répéter', 'Repeat')}`; };
  async function toggle(b) {
    const note = b.parentElement.querySelector('.mic-note'), say = t => { if (note) note.textContent = t; };
    if (rec) { rec.stop(); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { say(L('Ce navigateur ne permet pas de s’enregistrer.', 'This browser cannot record.')); return; }
    let stream;
    Speech.stop();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { say(L('Micro refusé ou absent. Autorise-le dans les réglages du navigateur.', 'Microphone blocked or missing. Allow it in the browser settings.')); return; }
    if (!b.isConnected || rec) { stream.getTracks().forEach(t => t.stop()); return; }
    const chunks = [];
    const mine = rec = new MediaRecorder(stream);
    mine.ondataavailable = e => chunks.push(e.data);
    mine.onstop = async () => {
      clearTimeout(timer);
      stream.getTracks().forEach(t => t.stop());
      rec = null;
      if (!b.isConnected) return;
      label(b, false);
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(new Blob(chunks, { type: mine.mimeType }));
      say(L('Le modèle, puis toi.', 'The model, then you.'));
      const own = url;
      await Speech.play(b.dataset.rec, b.dataset.ms);
      if (b.isConnected && own === url && !rec) await Speech.play(own);
    };
    mine.start();
    label(b, true);
    say(L('Dis le mot…', 'Say the word…'));
    timer = setTimeout(() => mine.state === 'recording' && mine.stop(), 4000);
  }
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-rec]'); if (b) toggle(b); });
  return { html: (file, ms) => `<button type="button" class="btn" data-rec="${esc(file)}" data-ms="${esc(ms)}"><i class="fa-solid fa-microphone"></i> ${L('Répéter', 'Repeat')}</button>`, stop: () => rec?.stop() };
})();

// ------------------------------------------------------------------ fiche d'un mot
const exampleHtml = (e, mark) => `<div class="q-example"><button type="button" class="btn icon" data-play="${esc(e.a)}" data-ms="${esc(e.ms)}" aria-label="${L('Écouter', 'Listen')}"><i class="fa-solid fa-volume-high"></i></button>
  <span><span class="ex-hanzi" lang="ms">${segHtml(e.seg, mark)}</span><span class="ex-tr">${esc(e[Lang.get()])}</span></span></div>`;

const WordSheet = (() => {
  function html(w, heading = 'h1') {
    const lang = Lang.get(), fact = (label, value, wide) => `<div class="fact${wide ? ' wide' : ''}"><span class="fact-label">${label}</span><span class="fact-value">${value}</span></div>`;
    const family = w.forms.length ? fact(L('Formes', 'Forms'), `<ul class="family">${w.forms.map(f => `<li><b lang="ms">${esc(f.ms)}</b>${f.of ? `<small>${esc(f.of)}</small>` : ''}</li>`).join('')}</ul>`, 1) : '';
    const clf = w.clf ? fact(L('Se compte avec', 'Counted with'), `<b lang="ms">${esc(w.clf)}</b> <small lang="ms">(${esc(count(w))})</small>`) : '';
    return `<div class="word-hero">${Pic.html(w, 'word-picture')}
        <${heading} class="word-title" lang="ms">${esc(w.ms)}</${heading}>
        <div class="word-say"><span>${esc(w.say)}</span><button type="button" class="btn icon" data-play="w/${w.id}" data-ms="${esc(w.ms)}" aria-label="${L('Écouter', 'Listen')}"><i class="fa-solid fa-volume-high"></i></button></div>
        <div class="word-meaning">${esc(w[lang])}</div>
        <div class="word-badges"><span class="level-badge">${levelName(w.level)}</span><span class="pos-badge">${posName(w.pos)}</span></div>
        <div class="word-actions"><button type="button" class="btn" data-play="w/${w.id}" data-ms="${esc(w.ms)}" data-slow><i class="fa-solid fa-gauge-simple"></i> ${L('Lentement', 'Slowly')}</button>${Recorder.html('w/' + w.id, w.ms)}<p class="mic-note" role="status"></p></div>
      </div>
      ${family || clf || w.note || w.std ? `<div class="info">${w.std ? fact(L('En malais standard', 'In standard Malay'), `<b lang="ms">${esc(w.std)}</b>`) : ''}${clf}${family}${w.note ? fact(L('À savoir', 'Good to know'), esc(w.note[lang]), 1) : ''}</div>` : ''}
      <div class="word-examples"><h2 class="word-examples-title">${L('Exemples', 'Examples')}</h2>${w.ex.map(e => exampleHtml(e, w.id)).join('')}</div>`;
  }
  /** « seekor kucing », « sebuah kereta » : un seul exemplaire, avec le classificateur. */
  const count = w => `se${w.clf} ${w.ms}`;

  let box = null, back = null, current = null, pushed = false;
  function render() {
    box.querySelector('.popup-title').textContent = current.ms;
    const body = box.querySelector('.popup-body');
    body.innerHTML = html(current, 'h2');
    Pic.mount(body);
    box.querySelector('.popup').scrollTop = 0;
  }
  async function open(id) {
    const { map } = await Data.words(), w = map.get(id);
    if (!w) return;
    current = w;
    WordPop.hide();
    if (!box) {
      back = document.activeElement;
      box = document.createElement('div');
      box.className = 'popup-overlay open';
      box.innerHTML = `<div class="popup word-sheet" role="dialog" aria-modal="true" aria-label="${esc(w.ms)}"><div class="popup-header"><span class="popup-title" lang="ms"></span>
        <button type="button" class="btn icon" data-close aria-label="${L('Fermer', 'Close')}"><i class="fa-solid fa-xmark"></i></button></div><div class="popup-body"></div></div>`;
      box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) close(); });
      document.body.appendChild(box);
      document.body.style.overflow = 'hidden';
      history.pushState({ sheet: 1 }, '');               // la touche Retour du téléphone referme la fiche
      pushed = true;
    }
    box.querySelector('.popup').setAttribute('aria-label', w.ms);
    render();
    box.querySelector('[data-close]').focus({ preventScroll: true });
  }
  function shut() {
    if (!box) return;
    Speech.stop(); Recorder.stop();
    box.remove(); box = null; pushed = false;
    document.body.style.overflow = '';
    back?.focus?.({ preventScroll: true });
  }
  function close() { if (pushed) history.back(); else shut(); }
  addEventListener('popstate', shut);
  document.addEventListener('keydown', e => {
    if (!box) return;
    if (e.key === 'Escape') { e.stopPropagation(); close(); }
    else if (e.key === 'Tab') {
      const f = [...box.querySelectorAll('button, a[href]')], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  document.addEventListener('click', e => { const a = e.target.closest?.('[data-sheet]'); if (a) { e.preventDefault(); open(a.dataset.sheet); } });
  Lang.onChange(() => box && render());
  return { html, open, close, isOpen: () => !!box };
})();

Lang.apply();
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register(ROOT + 'sw.js').catch(() => {}));
