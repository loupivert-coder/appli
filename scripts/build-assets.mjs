// Prépare les fichiers tiers servis par l'appli (à relancer après avoir ajouté du contenu) :
//   npm install        (une seule fois)
//   npm run assets
// - vendor/hanzi-writer.min.js : la bibliothèque d'écriture (licence MIT)
// - data/strokes/<caractère>.json : ordre des traits de chaque caractère utilisé dans les leçons.
//   Priorité aux données animCJK « ZhHant » (ordre des traits de la norme de Taïwan),
//   sinon données Make Me a Hanzi de hanzi-writer-data (ordre parfois différent de Taïwan).
// - data/strokes/index.json : liste des caractères disponibles et de leur source.
import { writeSwFiles } from './build-sw.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const nm = path.join(root, 'node_modules');
const need = p => { if (!fs.existsSync(p)) { console.error(`Introuvable : ${p}\nLancez d'abord « npm install ».`); process.exit(1); } return p; };

// 1. bibliothèque
fs.mkdirSync(path.join(root, 'vendor'), { recursive: true });
fs.copyFileSync(need(path.join(nm, 'hanzi-writer', 'dist', 'hanzi-writer.min.js')), path.join(root, 'vendor', 'hanzi-writer.min.js'));
fs.copyFileSync(path.join(nm, 'hanzi-writer', 'LICENSE'), path.join(root, 'vendor', 'hanzi-writer.LICENSE.txt'));

// 2. caractères utilisés dans le contenu
const index = JSON.parse(fs.readFileSync(path.join(root, 'data', 'index.json'), 'utf8'));
const chars = new Set();
const addText = s => { for (const c of String(s)) if (/\p{Script=Han}/u.test(c)) chars.add(c); };
for (const id of index.units) {
  const u = JSON.parse(fs.readFileSync(path.join(root, 'data', 'units', id + '.json'), 'utf8'));
  u.lessons.forEach(l => l.words.forEach(w => addText(w.hanzi)));
}

const tw = need(path.join(nm, 'hanzi-writer-data-acjk', 'animCJK', 'ZhHant'));
const mm = need(path.join(nm, 'hanzi-writer-data'));
const out = path.join(root, 'data', 'strokes');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(mm, 'ARPHICPL.TXT'), path.join(out, 'ARPHICPL.TXT'));

const list = {}, fallback = [], missing = [];
for (const c of [...chars].sort()) {
  const a = path.join(tw, c + '.json'), b = path.join(mm, c + '.json');
  let src = null;
  if (fs.existsSync(a)) { src = a; list[c] = 'tw'; }
  else if (fs.existsSync(b)) { src = b; list[c] = 'mmah'; fallback.push(c); }
  else { missing.push(c); continue; }
  const d = JSON.parse(fs.readFileSync(src, 'utf8'));
  fs.writeFileSync(path.join(out, c + '.json'), JSON.stringify({ strokes: d.strokes, medians: d.medians, ...(d.radStrokes ? { radStrokes: d.radStrokes } : {}) }));
}
fs.writeFileSync(path.join(out, 'index.json'), JSON.stringify(list) + '\n');

console.log(`${chars.size} caractères : ${chars.size - fallback.length - missing.length} avec l'ordre des traits de Taïwan (animCJK).`);
if (fallback.length) console.log(`À vérifier (données Make Me a Hanzi, ordre parfois différent à Taïwan) : ${fallback.join(' ')}`);
if (missing.length) console.log(`Sans données d'écriture : ${missing.join(' ')}`);
writeSwFiles();
