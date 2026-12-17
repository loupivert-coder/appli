# Lanterne 燈籠

Application gratuite pour apprendre le mandarin **tel qu'on le parle à Taïwan** :
caractères traditionnels, zhuyin (ㄅㄆㄇ) affiché par défaut, pinyin en option,
explications en français. Sans compte, sans serveur : la progression reste dans le navigateur.

## Ouvrir l'appli sur son ordinateur

Les leçons sont chargées depuis des fichiers JSON : le navigateur refuse de les lire si
l'on double-clique simplement sur `index.html`. Il faut lancer un petit serveur local.

**Avec Node.js** (à installer depuis https://nodejs.org, version 18 ou plus) :

```bash
npm start
```

**Ou avec Python** (déjà présent sur macOS et la plupart des Linux) :

```bash
python3 -m http.server 8000
```

Ensuite, ouvrez **http://localhost:8000** dans votre navigateur. Pour arrêter le serveur : `Ctrl+C`.

## Ce que fait l'appli

- **Parcours en lanternes** : une unité par thème, 2 à 4 leçons chacune, une note de grammaire au début
  des unités qui introduisent une structure, un mini-dialogue à la fin.
- **Exercices** : nouveau mot, sens du mot, écoute, français → caractère, bon zhuyin, paires, phrase
  à construire, phrase à trous, zhuyin à taper sur un clavier à l'écran, tons à reconnaître à l'oreille,
  écriture du caractère dans l'ordre des traits (hanzi-writer), mini-dialogue.
- **Révision espacée** (variante de SM-2, voir `js/srs.js`) : chaque mot appris reçoit une fiche ;
  le bouton « Révision » propose chaque jour les mots dus. Un mot raté revient le lendemain, un mot
  réussi revient après 3 jours, puis 7, puis de plus en plus tard.
- **Motivation** : XP, jours de série, objectif quotidien réglable, écran de statistiques.
- **Alphabet** : tableau du zhuyin, les tons, et un entraînement aux tons.
- **Sauvegarde** : dans le navigateur, avec export et import dans un fichier (Réglages).

## Organisation

```
index.html              page de l'appli
css/app.css             styles
js/app.js               interface et leçons
js/content.js           chargement des données
js/store.js             sauvegarde de la progression (localStorage)
js/zhuyin.js            conversion zhuyin -> pinyin (appli + tests)
js/srs.js               révision espacée (SM-2 adapté)
js/keyboard.js          clavier zhuyin à l'écran
js/writer.js            exercice d'écriture (hanzi-writer)
js/stats.js             écran de statistiques
vendor/                 hanzi-writer (copié par npm run assets)
data/strokes/           ordre des traits des caractères utilisés (npm run assets)
data/index.json         ordre des unités
data/units/<id>.json    une unité par fichier
scripts/check-content.mjs   tests du contenu (npm test)
scripts/test-engine.mjs     tests du moteur : révision, sauvegarde, zhuyin (npm test)
scripts/build-assets.mjs    copie hanzi-writer et les données d'écriture (npm run assets)
scripts/format-content.mjs  remise en forme des JSON (npm run format)
scripts/serve.mjs           serveur local (npm start)
```

## Format d'une unité (`data/units/<id>.json`)

```json
{
  "id": "boire-manger",
  "title": "Boire et manger",
  "icon": "茶",
  "level": "A1",
  "grammar": [
    {"title": "很 + adjectif", "text": "Explication en français…", "examples": [["便當很好吃。", "Le bento est bon."]]}
  ],
  "lessons": [
    {"words": [
      {"id": "cha2", "hanzi": "茶", "zhuyin": "ㄔㄚˊ", "pinyin": "chá", "fr": "thé", "note": "facultatif"}
    ]}
  ],
  "sentences": [
    {"id": "s-boire-manger-1", "tokens": ["我", "要", "喝", "茶"], "fr": "Je veux boire du thé."}
  ]
}
```

- `id` d'un mot : pinyin avec numéros de ton (`ni3hao3`). Il ne doit plus changer, car il
  sert à la progression et au nom du fichier audio (`audio/<id>.mp3`).
- `zhuyin` : syllabes séparées par des espaces ; ton neutre `˙` placé avant la syllabe.
- `tokens` d'une phrase : les caractères de chaque mot (ou son `id` si deux mots s'écrivent pareil).
  Chaque mot doit avoir été introduit dans l'unité ou dans une unité précédente.
- `dialogue` : `{"context": "Au marché de nuit", "lines": [{"id": "d-…-1", "who": "A", "tokens": [...], "fr": "…"}]}`.
  `B` est le rôle de l'apprenant : pour ses répliques, il choisit la bonne réponse parmi trois.
  La ponctuation (。！？、) peut figurer dans les `tokens`.
- `incertain` (facultatif) : signale une prononciation ou un usage à vérifier. Ce champ n'apparaît
  pas dans l'appli, mais `npm test` liste toutes ces entrées.

## Contenu

36 unités thématiques (niveaux TOCFL A1 et A2), 841 mots et expressions, 144 phrases à construire,
un mini-dialogue par unité et des notes de grammaire. Le détail, la méthode de vérification et les
entrées incertaines sont dans [docs/contenu.md](docs/contenu.md).

## Tests du contenu

```bash
npm test
```

Le script vérifie que le zhuyin est valide, que le pinyin correspond syllabe par syllabe,
qu'il y a autant de syllabes que de caractères, que les identifiants sont uniques et que
tous les mots des phrases et des dialogues ont déjà été vus. Il compare aussi chaque zhuyin
au dictionnaire du ministère de l'Éducation de Taïwan (`tools/moe/`) et affiche les entrées
incertaines.

## Écriture des caractères

Les données d'ordre des traits sont copiées dans `data/strokes/`, ce qui permet à l'exercice de
fonctionner sans connexion. Après avoir ajouté des mots, relancez :

```bash
npm install
```

```bash
npm run assets
```

Pour chaque caractère, le script prend en priorité les données **animCJK « ZhHant »**, qui suivent
l'ordre des traits de la norme de Taïwan. Si le caractère n'y figure pas, il prend les données
**Make Me a Hanzi**, dont l'ordre des traits peut parfois différer de celui de Taïwan. Le script
liste les caractères concernés. Les deux jeux de données sont publiés sous licence Arphic Public
License (`data/strokes/ARPHICPL.TXT`) ; hanzi-writer est sous licence MIT.
