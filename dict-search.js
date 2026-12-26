// Recherche du dictionnaire : logique pure, testée dans tests/.
const DictSearch = (() => {
  const CATS = {
    salut: { fr: 'Saluer', en: 'Greetings' }, personne: { fr: 'Les gens', en: 'People' }, nombre: { fr: 'Nombres', en: 'Numbers' }, question: { fr: 'Questions', en: 'Questions' },
    lieu: { fr: 'Lieux et directions', en: 'Places and directions' }, verbe: { fr: 'Actions', en: 'Actions' }, nourriture: { fr: 'Manger et boire', en: 'Food and drink' }, objet: { fr: 'Objets', en: 'Things' },
    temps: { fr: 'Le temps qui passe', en: 'Time' }, description: { fr: 'Décrire', en: 'Describing' }, corps: { fr: 'Corps et santé', en: 'Body and health' }, nature: { fr: 'Nature et animaux', en: 'Nature and animals' },
    langue: { fr: 'Pays et langues', en: 'Countries and languages' }, 'petit mot': { fr: 'Petits mots', en: 'Small words' }, maison: { fr: 'La maison', en: 'Home' }, ville: { fr: 'En ville', en: 'In town' },
    loisir: { fr: 'Loisirs et fêtes', en: 'Leisure and celebrations' }, 'étude': { fr: 'Études et travail', en: 'Study and work' },
  };
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’']/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  /** 0 = le mot même ; plus le rang est petit, plus haut le résultat ; -1 = rien. */
  function rank(w, q) {
    const own = [w.ms, ...w.forms.map(f => f.ms)].map(norm), senses = [w.fr, w.en, w.std || ''].flatMap(s => s.split(/[;(),]/)).map(norm);
    if (own[0] === q) return 0;
    if (own.includes(q)) return 1;
    if (senses.includes(q)) return 2;
    if (own.some(m => m.startsWith(q))) return 3;
    if (senses.some(s => (' ' + s).includes(' ' + q))) return 4;
    if (q.length > 1 && own.some(m => m.includes(q))) return 5;
    return -1;
  }
  function search(words, query) {
    const q = norm(query);
    if (!q) return words;
    return words.map((w, i) => [rank(w, q), i, w]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  }
  return { CATS, norm, search };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DictSearch;
