#!/usr/bin/env node
// Génère les fichiers audio manquants (audio/<id>.mp3) avec Azure Speech
// et tient à jour le manifeste audio.json lu par l'appli.
//
//   npm run audio              génère ce qui manque
//   npm run audio -- --dry-run liste ce qui serait généré, sans rien appeler
//   npm run audio -- --limit=20   s'arrête après 20 fichiers (pour essayer)
//   npm run audio -- --only=ni3hao3,s-salutations-1   seulement ces identifiants
//
// La clé et la région sont lues dans les variables d'environnement
// AZURE_SPEECH_KEY et AZURE_SPEECH_REGION (ou, à défaut, dans un fichier .env
// à la racine, ignoré par git). Elles ne sont jamais écrites ailleurs.
//
// Un fichier déposé à la main (vrai enregistrement) dans audio/ avec le même nom
// n'est jamais écrasé : le script le reconnaît et le marque « enregistrement ».

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { ini, med, fin, tones, toneDrill } from '../js/alphabet.js';
import { parseSyllable, toneless } from '../js/zhuyin.js';
import { writeSwFiles } from './build-sw.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const AUDIO = path.join(root, 'audio');
const MANIFEST = path.join(root, 'audio.json');
const VOICES = { A: 'zh-TW-HsiaoChenNeural', B: 'zh-TW-YunJheNeural' };
const RATE = '-10%';                 // un peu plus lent que la normale, pour débutants
const FORMAT = 'audio-24khz-48kbitrate-mono-mp3';
const EXTS = ['.mp3', '.m4a', '.ogg', '.wav'];   // formats acceptés pour un enregistrement

/* ---------- options ---------- */
const args = process.argv.slice(2);
const opt = n => { const a = args.find(x => x === '--' + n || x.startsWith('--' + n + '=')); return a ? (a.includes('=') ? a.split('=').slice(1).join('=') : true) : null; };
const DRY = !!opt('dry-run');
const LIMIT = opt('limit') ? parseInt(opt('limit'), 10) : Infinity;
const ONLY = opt('only') ? new Set(String(opt('only')).split(',').map(s => s.trim()).filter(Boolean)) : null;
const CONC = Math.max(1, parseInt(opt('concurrency') || '3', 10));

/* ---------- liste de tout ce qui doit avoir un son ---------- */
const sha = buf => crypto.createHash('sha256').update(buf).digest('hex');
const clean = t => String(t).replace(/\s+/g, '');

function collect() {
  const index = JSON.parse(fs.readFileSync(path.join(root, 'data', 'index.json'), 'utf8'));
  const items = new Map();   // id → { id, text, speaker, kind, where }
  const texts = new Set();
  // text : ce que l'appli affiche et cherche ; say : ce que la voix lit (champ « tts » d'un mot)
  const add = (id, text, speaker, kind, where, z = '', say = '') => {
    text = clean(text); say = clean(say) || text;
    if (!text) return;
    if (items.has(id)) { if (items.get(id).text !== text) throw new Error(`Identifiant audio en double avec deux textes : ${id}`); return; }
    items.set(id, { id, text, say, speaker, kind, where, z });
    texts.add(text);
  };
  const units = index.units.map(u => JSON.parse(fs.readFileSync(path.join(root, 'data', 'units', u + '.json'), 'utf8')));
  // un jeton est un identifiant de mot, des caractères ou de la ponctuation (comme dans js/content.js)
  const wordById = new Map();
  for (const u of units) for (const l of u.lessons) for (const w of l.words) wordById.set(w.id, w);
  const tokHanzi = t => wordById.has(t) ? wordById.get(t).hanzi : t;
  for (const u of units) {
    u.lessons.forEach((l, li) => l.words.forEach(w => add(w.id, w.hanzi, 'A', 'mot', `${u.id} · leçon ${li + 1}`, w.zhuyin, w.tts)));
    (u.sentences || []).forEach(s => add(s.id, s.tokens.map(tokHanzi).join(''), 'A', 'phrase', u.id));
    if (u.dialogue) u.dialogue.lines.forEach(l => add(l.id, l.tokens.map(tokHanzi).join(''), l.who === 'B' ? 'B' : 'A', 'dialogue', u.id));
    (u.grammar || []).forEach((g, gi) => (g.examples || []).forEach(([zh], ei) => add(`g-${u.id}-${gi + 1}-${ei + 1}`, zh, 'A', 'grammaire', u.id)));
  }
  // onglet Alphabet et entraînement aux tons : caractères d'exemple pas déjà couverts
  const extra = [...ini, ...med, ...fin].map(x => [x[2], '']).concat(tones.map(x => [x[0], x[1]]), toneDrill.map(x => [x.h, x.z]));
  for (const [ch, z] of extra) if (!texts.has(clean(ch))) add('c-' + [...ch].map(c => c.codePointAt(0).toString(16)).join('-'), ch, 'A', 'alphabet', 'Alphabet', z);
  return [...items.values()];
}

/* ---------- manifeste ---------- */
function readManifest() {
  if (!fs.existsSync(MANIFEST)) return { version: 1, files: {} };
  try { const m = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); m.files = m.files || {}; return m; }
  catch (e) { throw new Error('audio.json illisible : ' + e.message); }
}
function writeManifest(m) {
  const files = {};
  for (const k of Object.keys(m.files).sort()) files[k] = m.files[k];
  const out = { version: 1, voices: VOICES, files };
  const tmp = MANIFEST + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(out, null, 1) + '\n');
  fs.renameSync(tmp, MANIFEST);
}
/** Fichier présent pour cet id : l'enregistrement (autre extension) passe avant le .mp3 généré. */
function findFile(id) {
  const found = EXTS.map(e => id + e).filter(f => fs.existsSync(path.join(AUDIO, f)));
  return found;
}

/* ---------- clé et région ---------- */
function readEnvFile() {
  const p = path.join(root, '.env');
  if (!fs.existsSync(p)) return {};
  const out = {};
  for (const line of fs.readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}
function credentials() {
  const f = readEnvFile();
  const key = process.env.AZURE_SPEECH_KEY || f.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION || f.AZURE_SPEECH_REGION;
  const endpoint = process.env.AZURE_SPEECH_ENDPOINT || f.AZURE_SPEECH_ENDPOINT;   // facultatif (tests)
  if (!key || !region) {
    console.error(`✗ Variables d'environnement manquantes : ${[!key && 'AZURE_SPEECH_KEY', !region && 'AZURE_SPEECH_REGION'].filter(Boolean).join(' et ')}.
  Voir README.md, section « Audio », pour les définir pas à pas.`);
    process.exit(2);
  }
  if (!/^[a-z0-9]+$/.test(region)) { console.error(`✗ AZURE_SPEECH_REGION doit ressembler à « eastasia » ou « westeurope » (reçu : « ${region} »).`); process.exit(2); }
  return { key, url: endpoint || `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1` };
}

/* ---------- appel Azure ---------- */
const xml = s => s.replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
const ssml = (text, voice) => `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='zh-TW'><voice name='${voice}'><prosody rate='${RATE}'>${xml(text)}</prosody></voice></speak>`;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function synth(cred, text, voice) {
  for (let attempt = 1; ; attempt++) {
    let r;
    try {
      r = await fetch(cred.url, {
        method: 'POST',
        headers: { 'Ocp-Apim-Subscription-Key': cred.key, 'Content-Type': 'application/ssml+xml', 'X-Microsoft-OutputFormat': FORMAT, 'User-Agent': 'lanterne-audio' },
        body: ssml(text, voice),
      });
    } catch (e) {
      if (attempt < 5) { await sleep(1000 * 2 ** attempt); continue; }
      throw new Error('réseau : ' + e.message);
    }
    if (r.ok) {
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 200) throw new Error('réponse audio vide');
      return buf;
    }
    if ((r.status === 429 || r.status >= 500) && attempt < 6) {
      const wait = Number(r.headers.get('retry-after')) * 1000 || 1500 * 2 ** attempt;
      await sleep(wait); continue;
    }
    if (r.status === 401) throw Object.assign(new Error('clé refusée (401) : vérifiez AZURE_SPEECH_KEY et AZURE_SPEECH_REGION'), { fatal: true });
    if (r.status === 403) throw Object.assign(new Error('accès refusé (403) : la ressource Azure est peut-être désactivée ou le quota gratuit épuisé'), { fatal: true });
    throw new Error(`erreur Azure ${r.status} ${await r.text().catch(() => '')}`.trim());
  }
}

/* ---------- lectures à vérifier à l'oreille ---------- */
// Caractères seuls : sans contexte, la voix peut choisir une autre lecture
// (plusieurs prononciations au dictionnaire) ou un ton plein au lieu du ton neutre.
function toCheck(items) {
  const p = path.join(root, 'tools', 'moe', 'bopomofo.json.gz');
  const moe = fs.existsSync(p) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString('utf8')) : {};
  const base = s => { try { return toneless(parseSyllable(s)); } catch (e) { return s; } };
  return items.filter(it => [...it.text].length === 1 && (it.z.startsWith('˙') || new Set((moe[it.text] || []).map(base)).size > 1));
}
const REPORT = path.join(AUDIO, 'A-ECOUTER.md');
function writeReport(list) {
  const rows = list.map(it => `| ${it.text} | ${it.z || '(voir l’onglet Alphabet)'} | ${it.id}.mp3 | ${it.where} |`);
  fs.writeFileSync(REPORT, `# Sons à écouter en priorité

Caractères seuls générés par la voix de synthèse : hors contexte, elle peut
choisir une autre lecture du caractère, ou un ton plein au lieu du ton neutre.
Si un son est faux, déposez un vrai enregistrement sous le même nom de fichier
dans audio/ : il remplacera le son généré et ne sera jamais écrasé.

Fichier produit par \`npm run audio\` ; il est réécrit à chaque génération.

| Caractère | Lecture attendue | Fichier | Où |
|---|---|---|---|
${rows.join('\n')}
`);
}

/* ---------- programme ---------- */
async function main() {
  const items = collect().filter(it => !ONLY || ONLY.has(it.id));
  const m = readManifest();
  if (!DRY) fs.mkdirSync(AUDIO, { recursive: true });
  const todo = [], notes = [];
  let recordings = 0, kept = 0;
  const known = new Set(items.map(i => i.id));

  for (const it of items) {
    const voice = VOICES[it.speaker];
    const prev = m.files[it.id];
    const present = fs.existsSync(AUDIO) ? findFile(it.id) : [];
    // un enregistrement dans un autre format que .mp3 a priorité
    const rec = present.find(f => !f.endsWith('.mp3'));
    const file = rec || present[0];
    if (!file) { todo.push({ it, voice, why: prev ? 'fichier supprimé' : 'nouveau' }); continue; }
    const hash = sha(fs.readFileSync(path.join(AUDIO, file)));
    const generated = prev && prev.source === 'azure' && prev.hash === hash && prev.file === file;
    if (generated) {
      if (prev.text !== it.text || (prev.tts || prev.text) !== it.say || prev.voice !== voice) { todo.push({ it, voice, why: 'texte ou voix modifié' }); continue; }
      kept++; continue;
    }
    // fichier déposé à la main (ou modifié) : on le garde tel quel
    if (!prev || prev.source !== 'enregistrement' || prev.hash !== hash) notes.push(`  + ${file} : enregistrement détecté, conservé`);
    else if (prev.text !== it.text) notes.push(`  ! ${file} : le texte a changé (« ${prev.text} » → « ${it.text} ») ; remplacez l'enregistrement si besoin`);
    m.files[it.id] = { text: it.text, speaker: it.speaker, voice: 'enregistrement', file, hash, source: 'enregistrement' };
    recordings++;
  }
  const stale = ONLY ? [] : Object.keys(m.files).filter(id => !known.has(id));
  for (const id of stale) { notes.push(`  - ${id} : n'existe plus dans le contenu, retiré du manifeste (fichier ${m.files[id].file} laissé en place)`); delete m.files[id]; }

  const chars = todo.reduce((n, t) => n + [...t.it.say].length, 0);
  console.log(`${items.length} sons attendus · ${kept} déjà générés · ${recordings} enregistrements · ${todo.length} à générer (${chars} caractères).`);
  if (notes.length) console.log(notes.join('\n'));

  if (DRY) {
    const by = {};
    for (const t of todo) by[t.it.kind] = (by[t.it.kind] || 0) + 1;
    if (todo.length) console.log('À générer : ' + Object.entries(by).map(([k, n]) => `${n} ${k}${n > 1 ? 's' : ''}`).join(', ') + '.');
    for (const t of todo.slice(0, 15)) console.log(`  ${t.it.id}.mp3  « ${t.it.say} »  (${t.voice}, ${t.why})`);
    if (todo.length > 15) console.log(`  … et ${todo.length - 15} autres.`);
    console.log('(--dry-run : rien n’a été appelé ni écrit.)');
    return;
  }
  if (!ONLY) writeManifest(m);   // enregistrements et entrées obsolètes, même sans rien à générer
  if (!todo.length) { if (ONLY) writeManifest(m); console.log('✓ Rien à générer.'); writeSwFiles(); return; }

  const cred = credentials();
  const queue = todo.slice(0, LIMIT);
  let done = 0, failed = 0, fatal = null, sinceSave = 0;
  const worker = async () => {
    while (queue.length && !fatal) {
      const t = queue.shift();
      try {
        const buf = await synth(cred, t.it.say, t.voice);
        const file = t.it.id + '.mp3';
        const dest = path.join(AUDIO, file);
        // sécurité : si un enregistrement est apparu entre-temps, ne pas l'écraser
        if (findFile(t.it.id).length && !(m.files[t.it.id] && m.files[t.it.id].source === 'azure')) { console.log(`  ⚠ ${file} apparu pendant la génération, conservé.`); continue; }
        fs.writeFileSync(dest + '.tmp', buf); fs.renameSync(dest + '.tmp', dest);
        m.files[t.it.id] = { text: t.it.text, ...(t.it.say !== t.it.text ? { tts: t.it.say } : {}), speaker: t.it.speaker, voice: t.voice, file, hash: sha(buf), source: 'azure' };
        done++;
        if (++sinceSave >= 20) { writeManifest(m); sinceSave = 0; }
        if (done % 25 === 0 || done === Math.min(todo.length, LIMIT)) console.log(`  … ${done}/${Math.min(todo.length, LIMIT)}`);
      } catch (e) {
        failed++;
        console.error(`  ✗ ${t.it.id} (« ${t.it.text} ») : ${e.message}`);
        if (e.fatal) fatal = e;
      }
    }
  };
  const stop = () => { writeManifest(m); console.log('\nInterrompu : manifeste enregistré. Relancez pour continuer.'); process.exit(130); };
  process.on('SIGINT', stop);
  await Promise.all(Array.from({ length: CONC }, worker));
  writeManifest(m);
  console.log(`${fatal ? '✗' : '✓'} ${done} fichier${done > 1 ? 's' : ''} généré${done > 1 ? 's' : ''}${failed ? `, ${failed} échec${failed > 1 ? 's' : ''}` : ''}.${todo.length > LIMIT ? ` Il en reste ${todo.length - LIMIT} (--limit).` : ''}`);

  const check = toCheck(items.filter(it => m.files[it.id] && m.files[it.id].source === 'azure'));
  if (check.length && !ONLY) {
    writeReport(check);
    console.log(`\n${check.length} caractères seuls sont à écouter en priorité : voir audio/A-ECOUTER.md`);
  }
  writeSwFiles();   // audio.json a changé : mettre à jour la liste hors ligne
  if (fatal || failed) process.exitCode = 1;
}

main().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
