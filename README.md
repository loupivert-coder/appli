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

Après une première visite, l'appli fonctionne aussi **sans connexion** et peut être installée
(voir « Installer l'appli et l'utiliser hors ligne » plus bas).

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
- **Audio** : un fichier par mot, phrase, réplique de dialogue et exemple de grammaire (voix neuronales
  de Taïwan, ou vos propres enregistrements). S'il manque un fichier, l'appli lit le texte avec la
  synthèse vocale du navigateur.
- **Sauvegarde** : dans le navigateur, avec export et import dans un fichier (Réglages).
- **Hors ligne et installable** : toutes les leçons, les polices et l'écriture des caractères
  fonctionnent sans connexion ; les sons sont gardés à la première écoute, ou tous d'un coup.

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
js/audio.js             lecture des fichiers audio, synthèse vocale en secours
js/alphabet.js          tableau du zhuyin et syllabes d'entraînement aux tons
js/pwa.js               installation, mises à jour, sons gardés hors ligne
sw.js                   service worker (mode hors ligne)
sw-files.js             liste des fichiers gardés hors ligne (npm run build)
manifest.webmanifest    nom, couleurs et icônes de l'appli installée
icons/                  icônes (icon.svg est la source des PNG)
fonts/                  polices Nunito et Noto Sans TC réduite (npm run fonts)
audio/<id>.mp3          sons (npm run audio, ou vos enregistrements)
audio.json              liste des sons, lue par l'appli (npm run audio)
vendor/                 hanzi-writer (copié par npm run assets)
data/strokes/           ordre des traits des caractères utilisés (npm run assets)
data/index.json         ordre des unités
data/units/<id>.json    une unité par fichier
scripts/check-content.mjs   tests du contenu (npm test)
scripts/test-engine.mjs     tests du moteur : révision, sauvegarde, zhuyin (npm test)
scripts/build-assets.mjs    copie hanzi-writer et les données d'écriture (npm run assets)
scripts/format-content.mjs  remise en forme des JSON (npm run format)
scripts/serve.mjs           serveur local (npm start)
scripts/generate-audio.mjs  génère les sons manquants avec Azure (npm run audio)
scripts/build-sw.mjs        met à jour la liste hors ligne (npm run build)
scripts/build-fonts.mjs     télécharge et réduit les polices (npm run fonts)
scripts/check-build.mjs     vérifie que la liste hors ligne est à jour (npm test)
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

## Installer l'appli et l'utiliser hors ligne

Lanterne est une PWA (application web installable). À la première visite, le navigateur garde
sur l'appareil l'appli, les 36 unités, les polices et les données d'écriture (environ 3 Mo).
Les sons sont gardés à la première écoute ; le bouton **Réglages → Garder tous les sons hors
ligne** les télécharge tous d'un coup.

- **Ordinateur (Chrome, Edge)** : icône d'installation dans la barre d'adresse, ou
  **Réglages → Installer l'appli**.
- **Android (Chrome)** : menu ⋮ → « Installer l'application » (ou « Ajouter à l'écran d'accueil »).
- **iPhone, iPad (Safari)** : bouton Partager → « Sur l'écran d'accueil ».

Le mode hors ligne ne fonctionne que sur une adresse **https://**, ou sur `http://localhost`.
Sur votre ordinateur, `npm start` suffit. Pour l'installer sur un téléphone, il faut publier
l'appli en https.

### Publier l'appli gratuitement (GitHub Pages)

L'appli n'a besoin d'aucun serveur : ce sont des fichiers. Sur GitHub, dans le dépôt :
**Settings → Pages → Build and deployment → Source : « Deploy from a branch »**, choisissez la
branche et le dossier `/ (root)`, puis **Save**. Après une ou deux minutes, l'appli est en ligne à
une adresse du type `https://<votre-nom>.github.io/<dépôt>/`. Ouvrez-la sur le téléphone, puis
installez-la comme ci-dessus. Attention : si le dépôt est public, tout le monde peut voir son contenu
(c'est sans risque ici : la clé Azure n'est jamais dans le dépôt).

### Après une modification

Le service worker sert les fichiers gardés sur l'appareil. Après avoir modifié l'appli ou le
contenu, mettez à jour la liste des fichiers et leur version :

```bash
npm run build
```

`npm test` échoue tant que ce n'est pas fait. (`npm run audio`, `npm run assets` et
`npm run fonts` le font d'eux-mêmes.) Au prochain passage, l'appli affiche « Une nouvelle version
de Lanterne est prête » ; le bouton **Mettre à jour** la recharge. Si vous ajoutez des mots avec
de nouveaux caractères, relancez aussi `npm run fonts` (le test vous le signale) ; en attendant,
ces caractères s'affichent avec la police du système.

Pendant le développement, pour voir tout de suite chaque modification, cochez dans les outils de
développement de Chrome **Application → Service workers → Update on reload**.

## Audio

### Comment l'appli choisit le son

Pour chaque mot, phrase, réplique de dialogue ou exemple de grammaire, l'appli cherche le fichier
correspondant dans `audio.json`, puis le lit depuis `audio/`. Le nom du fichier est l'identifiant :
`audio/ni3hao3.mp3` pour le mot 你好, `audio/s-salutations-1.mp3` pour une phrase,
`audio/d-salutations-2.mp3` pour une réplique, `audio/g-salutations-1-1.mp3` pour un exemple de
grammaire, `audio/c-73bb.mp3` pour un caractère de l'onglet Alphabet. S'il n'y a pas de fichier,
ou s'il ne se lit pas, l'appli lit le texte avec la voix chinoise (Taïwan) du navigateur.

### Générer les sons avec Azure, pas à pas

Le script `scripts/generate-audio.mjs` utilise le service Azure Speech avec deux voix de Taïwan :
**zh-TW-HsiaoChenNeural** (voix principale) et **zh-TW-YunJheNeural** (deuxième personne des
dialogues). Il ne génère que les fichiers qui manquent : on peut le relancer sans rien perdre.
Il y a environ 1 300 sons, soit à peu près 5 000 caractères, bien en dessous du quota gratuit
d'Azure (offre « Free F0 », 500 000 caractères par mois pour les voix neuronales au moment où
j'écris ces lignes : vérifiez sur la page de tarifs d'Azure).

La clé et la région sont lues **uniquement** dans deux variables d'environnement,
`AZURE_SPEECH_KEY` et `AZURE_SPEECH_REGION`. Elles ne doivent jamais être écrites dans le code ni
envoyées sur GitHub.

**1. Créer la ressource Azure (une seule fois)**

1. Connectez-vous au portail Azure (portal.azure.com) ; un compte gratuit suffit.
2. Cherchez « Speech » (ou « Services Speech ») et cliquez sur « Créer ».
3. Choisissez un groupe de ressources (ou créez-en un), une région (par exemple « East Asia » ou
   « West Europe »), un nom, et le niveau tarifaire **Free F0**. Validez.
4. Une fois la ressource créée, ouvrez la page **« Clés et point de terminaison »**
   (« Keys and Endpoint »). Notez :
   - **CLÉ 1** (KEY 1) : une longue suite de lettres et de chiffres, c'est `AZURE_SPEECH_KEY` ;
   - **Emplacement/Région** (Location/Region) : par exemple `eastasia` ou `westeurope`, c'est
     `AZURE_SPEECH_REGION` (en minuscules, sans espace).

**2. Définir les variables sur votre ordinateur**

Remplacez `VOTRE_CLE` et `VOTRE_REGION` par vos valeurs. Ne collez la clé nulle part ailleurs
(ni dans un fichier du projet, ni dans un message).

*macOS (Terminal, shell zsh par défaut)* — pour la session de Terminal en cours seulement :

```bash
export AZURE_SPEECH_KEY="VOTRE_CLE"
```

```bash
export AZURE_SPEECH_REGION="VOTRE_REGION"
```

Pour ne pas avoir à le refaire à chaque fois, ajoutez ces deux lignes à la fin du fichier `~/.zshrc`
(il est dans votre dossier personnel, pas dans le projet), puis ouvrez un nouveau Terminal :

```bash
open -e ~/.zshrc
```

*Linux* : mêmes commandes `export`, à ajouter dans `~/.bashrc` pour les garder.

*Windows (PowerShell)* — pour la fenêtre en cours seulement :

```powershell
$env:AZURE_SPEECH_KEY = "VOTRE_CLE"
```

```powershell
$env:AZURE_SPEECH_REGION = "VOTRE_REGION"
```

Pour les garder de façon permanente pour votre compte Windows (puis fermez et rouvrez PowerShell) :

```powershell
setx AZURE_SPEECH_KEY "VOTRE_CLE"
```

```powershell
setx AZURE_SPEECH_REGION "VOTRE_REGION"
```

*Autre possibilité, tous systèmes* : créez à la racine du projet un fichier nommé `.env` contenant
ces deux lignes. Ce fichier est ignoré par git (voir `.gitignore`) et n'est donc jamais envoyé sur
GitHub ; les variables d'environnement passent avant lui si les deux existent.

```
AZURE_SPEECH_KEY=VOTRE_CLE
AZURE_SPEECH_REGION=VOTRE_REGION
```

**3. Vérifier que les variables sont vues (sans afficher la clé)**

```bash
node -e "console.log('clé :', process.env.AZURE_SPEECH_KEY ? 'définie' : 'absente', '· région :', process.env.AZURE_SPEECH_REGION || 'absente')"
```

**4. Lancer la génération**

D'abord un essai à blanc, qui n'appelle pas Azure et liste ce qui serait généré :

```bash
npm run audio -- --dry-run
```

Puis un petit essai de 10 fichiers, à écouter dans l'appli :

```bash
npm run audio -- --limit=10
```

Puis tout le reste (une à deux minutes) :

```bash
npm run audio
```

On peut interrompre avec Ctrl+C et relancer : le script reprend là où il s'était arrêté. Il écrit
aussi `audio/A-ECOUTER.md`, la liste des caractères seuls à écouter en priorité : sans contexte, la
voix peut choisir une autre lecture du caractère, ou un ton plein au lieu du ton neutre.

Autres options : `--only=ni3hao3,s-salutations-1` (seulement ces identifiants),
`--concurrency=2` (moins d'appels en parallèle si Azure répond « trop de requêtes »).

### Remplacer un son par un vrai enregistrement

Déposez votre fichier dans `audio/` avec **le même nom** que le son à remplacer (par exemple
`audio/xie4xie5.mp3`). Les formats `.m4a`, `.ogg` et `.wav` sont aussi acceptés
(`audio/xie4xie5.m4a`) ; ils passent alors avant le `.mp3` généré. Relancez ensuite :

```bash
npm run audio
```

Le script reconnaît que le fichier n'est pas celui qu'il a produit, le marque « enregistrement »
dans `audio.json` et ne l'écrasera jamais, même si le texte du mot change plus tard (il vous
le signale alors). Pour revenir au son généré, supprimez votre fichier et relancez le script.

Pour qu'un mot soit prononcé autrement par la voix de synthèse sans changer son affichage, on peut
ajouter au mot un champ facultatif `"tts"` (texte à lire) dans son unité, puis relancer le script.

## Licences des ressources

- Polices **Nunito** et **Noto Sans TC** : SIL Open Font License 1.1 (`fonts/OFL-*.txt`).
- **hanzi-writer** : MIT ; données d'écriture : Arphic Public License (`data/strokes/ARPHICPL.TXT`).
- Dictionnaire du ministère de l'Éducation de Taïwan, utilisé seulement par les tests :
  CC BY-ND 3.0 TW (`tools/moe/README.md`).
- Icône, textes, exercices et contenu pédagogique : créés pour Lanterne.
