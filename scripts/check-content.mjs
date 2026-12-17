// Contrôle du contenu : node scripts/check-content.mjs  (ou npm test)
// - schéma des unités et des mots
// - zhuyin valide, et pinyin qui correspond au zhuyin syllabe par syllabe
// - autant de syllabes que de caractères chinois
// - identifiants uniques
// - chaque mot d'une phrase existe dans le vocabulaire (de l'unité ou d'une unité précédente)
// - liste des entrées marquées "incertain"
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { zhuyinToPinyin, normPinyin, hanCount } from '../js/zhuyin.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [], warnings = [], doubts = [];
const err = (where, m) => errors.push(`${where} : ${m}`);
const warn = (where, m) => warnings.push(`${where} : ${m}`);

const index = JSON.parse(fs.readFileSync(path.join(root, 'data', 'index.json'), 'utf8'));
const files = fs.readdirSync(path.join(root, 'data', 'units')).filter(f => f.endsWith('.json'));
for (const f of files) if (!index.units.includes(f.replace(/\.json$/, ''))) warn(f, "fichier absent de data/index.json (ignoré par l'appli)");

const ids = new Map();          // id -> où
const known = new Map();        // hanzi -> [mots] déjà introduits
let nWords = 0, nSent = 0;

function checkWord(w, where) {
  const at = `${where} « ${w.hanzi || '?'} »`;
  for (const k of ['id', 'hanzi', 'zhuyin', 'pinyin', 'fr']) if (typeof w[k] !== 'string' || !w[k].trim()) err(at, `champ « ${k} » manquant`);
  if (!w.id) return;
  if (!/^[a-z0-9-]+$/.test(w.id)) err(at, `identifiant « ${w.id} » : seulement a-z, 0-9 et -`);
  if (ids.has(w.id)) err(at, `identifiant « ${w.id} » déjà utilisé (${ids.get(w.id)})`);
  ids.set(w.id, at);
  if (w.zhuyin && w.pinyin) {
    try {
      const syl = zhuyinToPinyin(w.zhuyin);
      const n = hanCount(w.hanzi);
      if (n !== syl.length) err(at, `${n} caractère(s) mais ${syl.length} syllabe(s) zhuyin`);
      if (normPinyin(syl.join('')) !== normPinyin(w.pinyin)) err(at, `le pinyin « ${w.pinyin} » ne correspond pas au zhuyin (attendu : ${syl.join(' ')})`);
    } catch (e) { err(at, e.message); }
  }
  if (w.incertain) doubts.push(`${w.hanzi} ${w.zhuyin} ${w.pinyin} — ${w.incertain}`);
  if (!known.has(w.hanzi)) known.set(w.hanzi, []);
  known.get(w.hanzi).push(w);
  nWords++;
}

function resolveToken(t) {
  if (ids.has(t)) return true;                       // jeton donné par identifiant
  const c = known.get(t);
  if (!c) return 'inconnu';
  if (c.length > 1) return `ambigu (${c.map(w => w.id).join(', ')}) : utiliser l'identifiant`;
  return true;
}

for (const uid of index.units) {
  const p = path.join(root, 'data', 'units', uid + '.json');
  if (!fs.existsSync(p)) { err(uid, 'fichier introuvable'); continue; }
  let u;
  try { u = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { err(uid, 'JSON invalide : ' + e.message); continue; }
  if (u.id !== uid) err(uid, `"id" vaut « ${u.id} » au lieu de « ${uid} »`);
  for (const k of ['title', 'icon']) if (!u[k]) err(uid, `champ « ${k} » manquant`);
  if (!Array.isArray(u.lessons) || !u.lessons.length) { err(uid, 'aucune leçon'); continue; }
  if (u.lessons.length < 2 || u.lessons.length > 4) warn(uid, `${u.lessons.length} leçon(s) (objectif : 2 à 4)`);
  u.lessons.forEach((l, i) => {
    const n = (l.words || []).length;
    if (n < 4 || n > 6) warn(`${uid} leçon ${i + 1}`, `${n} mot(s) (objectif : 4 à 6)`);
    (l.words || []).forEach(w => checkWord(w, `${uid} L${i + 1}`));
  });
  (u.grammar || []).forEach((g, i) => { if (!g.title || !g.text) err(`${uid} grammaire ${i + 1}`, 'titre ou texte manquant') });
  const sents = u.sentences || [];
  if (sents.length < 2 || sents.length > 4) warn(uid, `${sents.length} phrase(s) à construire (objectif : 2 à 4)`);
  const checkTokens = (toks, at) => toks.forEach(t => { const r = resolveToken(t); if (r !== true) err(at, `mot « ${t} » ${r}`) });
  for (const s of sents) {
    const at = `${uid} phrase ${s.id || '?'}`;
    if (!s.id) err(at, 'identifiant manquant'); else if (ids.has(s.id)) err(at, 'identifiant déjà utilisé'); else ids.set(s.id, at);
    if (!Array.isArray(s.tokens) || !s.tokens.length || !s.fr) { err(at, 'tokens ou fr manquant'); continue; }
    checkTokens(s.tokens, at);
    nSent++;
  }
  for (const [k, d] of (u.dialogue || []).entries()) {
    const at = `${uid} dialogue réplique ${k + 1}`;
    if (!d.id) err(at, 'identifiant manquant'); else if (ids.has(d.id)) err(at, 'identifiant déjà utilisé'); else ids.set(d.id, at);
    if (!Array.isArray(d.tokens) || !d.fr) err(at, 'tokens ou fr manquant'); else checkTokens(d.tokens, at);
  }
}

console.log(`${index.units.length} unités, ${nWords} mots, ${nSent} phrases.`);
if (doubts.length) { console.log(`\nEntrées incertaines (${doubts.length}) :`); doubts.forEach(d => console.log('  ? ' + d)); }
if (warnings.length) { console.log(`\nAvertissements (${warnings.length}) :`); warnings.forEach(w => console.log('  ! ' + w)); }
if (errors.length) { console.log(`\nERREURS (${errors.length}) :`); errors.forEach(e => console.log('  ✗ ' + e)); process.exit(1); }
console.log('\n✓ Contenu valide.');
