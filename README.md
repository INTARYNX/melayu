# bahasa melayu

*Apprendre le malais librement* : un site gratuit pour apprendre le malais de base (Malaisie), en français et en anglais. Sans publicité, sans compte, sans traçage. C'est l'équivalent de [xuehanyu.org](../xuehanyu-org), dont il reprend le design et une partie des images.

- **Dictionnaire** : 472 mots (278 de niveau 1, 194 de niveau 2), avec image, syllabes et prononciation, formes (meN-, ber-, di-…), classificateur et phrases d'exemple. Recherche en malais, français ou anglais.
- **Malais de Sarawak** : un parcours à part (niveau 3 dans le code) pour le parler de Kuching : 176 mots avec leur équivalent standard, 20 dialogues, un guide (`sarawak.html`) sur les sons, les faux amis et la grammaire. Le quiz ne mélange jamais les deux variétés.
- **Quiz d'images** : séances guidées (découvrir, reconnaître, entendre, écrire) avec révision espacée, et quatre modes libres.
- **Leçons** : 32 dialogues avec audio, traduction, grammaire et exercices. Chaque dialogue n'emploie que les mots de son niveau.
- **Lecture** : 12 textes et 6 contes malais, avec audio et questions. On touche un mot pour en voir le sens.
- **Sons** : les sons qui diffèrent du français, et un exercice d'oreille. On peut s'enregistrer pour se comparer au modèle ; rien ne quitte l'appareil.
- **Grammaire** : les points des leçons et les familles de mots.

## Lancer le site

Il faut Node 20 ou plus, sans aucune dépendance à installer.

```bash
node scripts/build.mjs     # construit data/, toutes les pages HTML et sw.js (ignorés par git)
node scripts/serve.mjs     # http://localhost:8080
node --test "tests/*.test.mjs"
```

## Modifier le contenu

Tout est dans `source/`, en texte simple ; le format est expliqué en tête de chaque fichier.

| Fichier | Contenu |
|---|---|
| `words.txt` | les mots, dans l'ordre où le quiz les présente |
| `lessons.txt` | les dialogues et leurs points de grammaire |
| `texts.txt` | les textes et les contes |
| `examples.txt` | une phrase pour les mots qu'aucun dialogue ni texte n'emploie |
| `extra.txt` | les mots de passage, compris au toucher mais absents des listes |
| `sarawak-words.txt`, `sarawak-lessons.txt`, `sarawak-examples.txt`, `sarawak-extra.txt` | la même chose pour le malais de Sarawak ; chaque mot y porte son équivalent standard, sa prononciation et ses sources |

Dans les textes de Sarawak, un mot est cherché d'abord dans la liste de Sarawak, puis en malais standard : `ya` y veut dire « cela », pas « oui ». Le contenu de Sarawak attend encore la relecture d'un locuteur.

`node scripts/check.mjs` refuse un mot inconnu, un mot au-dessus du niveau de la leçon, ou un mot sans exemple. Le build le lance d'office.

Après un changement de texte, il faut refaire les sons concernés :

```bash
node scripts/build.mjs
python scripts/build_audio.py    # demande edge-tts, soundfile et numpy ; ne refait que ce qui a changé
```

L'environnement Python de `../xuehanyu-org/.venv-tts` convient. Voir `audio/NOTICE.txt` pour l'origine et les droits des voix.

## Images

Les images viennent de xuehanyu.org, copiées par `node scripts/import-xuehanyu.mjs` (à relancer quand `words.txt` emploie une nouvelle image de ce site). Les dessins propres au malais sont dans `scenes-my.js` et s'appellent avec une étoile : `*durian`. Les icônes se refont avec `scripts/make-icons.mjs`.

## Mettre en ligne

Le site est publié sur https://melayu.intarynx.com. L'adresse est dans `site.config.json` : le build en tire les liens canoniques, l'image de partage et `sitemap.xml`.

`deploy.ps1` fait tout (Windows PowerShell, accès au serveur dans `deploy.config.ps1`, hors de git) :

| Commande | Effet |
| --- | --- |
| `.\deploy.ps1 -List` | construit, teste et liste ce qui serait publié, sans contacter le serveur |
| `.\deploy.ps1 -Install` | une seule fois, après avoir créé l'entrée DNS : certificat et configuration nginx (`deploy/`) |
| `.\deploy.ps1 -DryRun` | dit ce qui changerait en ligne |
| `.\deploy.ps1` | publie, puis vérifie le site en ligne |
| `.\deploy.ps1 -Rollback` | remet la version précédente |

Chaque page existe en français et, sous `en/`, en anglais : `scripts/english.mjs` tire la seconde de la première (les textes `data-en`) et le build échoue s'il reste un texte non traduit. Les pages anglaises ont des adresses anglaises (`en/word/`, `en/folk-tales/`… : table `NAMES` de ce script) ; en changer une demande une redirection dans `deploy/`. Les deux sont reliées par `hreflang`, et qui a choisi l'anglais est renvoyé d'une page française vers sa version anglaise. Les dates du sitemap viennent du dernier commit des sources.

Les liens sont relatifs : le site marche aussi dans un sous-dossier. Il n'y a ni statistiques de visite ni rappel quotidien, contrairement à xuehanyu.org.

## Licence

Code sous licence MIT. Illustrations de xuehanyu.org en CC0. Police Manrope (OFL). Icônes Font Awesome Free. Voix : voir `audio/NOTICE.txt`.
