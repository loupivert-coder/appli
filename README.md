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

## Organisation

```
index.html              page de l'appli
css/app.css             styles
js/app.js               interface et leçons
js/content.js           chargement des données
js/store.js             sauvegarde de la progression (localStorage)
js/zhuyin.js            conversion zhuyin -> pinyin (appli + tests)
data/index.json         ordre des unités
data/units/<id>.json    une unité par fichier
scripts/check-content.mjs   tests du contenu (npm test)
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
- `incertain` (facultatif) : signale une prononciation ou un usage à vérifier. Ce champ n'apparaît
  pas dans l'appli, mais `npm test` liste toutes ces entrées.

## Tests du contenu

```bash
npm test
```

Le script vérifie que le zhuyin est valide, que le pinyin correspond syllabe par syllabe,
qu'il y a autant de syllabes que de caractères, que les identifiants sont uniques et que
tous les mots des phrases existent. Il affiche aussi les entrées incertaines.
