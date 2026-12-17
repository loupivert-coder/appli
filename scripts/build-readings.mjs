#!/usr/bin/env node
// Prépare data/readings.json : la prononciation (zhuyin + pinyin) de chaque passage en
// caractères chinois qui apparaît hors des listes de mots (notes de grammaire, exemples,
// notes des mots, titres et icônes des unités).
// Découpage : mots du vocabulaire de l'appli d'abord (le plus long possible), puis entrées
// du dictionnaire du ministère de l'Éducation de Taïwan (tools/moe), puis caractère seul.
// Usage : npm run readings (lancé aussi par npm run build).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { zhuyinToPinyin } from '../js/zhuyin.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const index = read('data/index.json');
const units = index.units.map(id => read(`data/units/${id}.json`));

// vocabulaire de l'appli : caractères -> [zhuyin, pinyin] (premier mot introduit)
const vocab = new Map();
for (const u of units) for (const l of u.lessons) for (const w of l.words) if (!vocab.has(w.hanzi)) vocab.set(w.hanzi, [w.zhuyin, w.pinyin]);

let moe = new Map();
try {
  const raw = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, 'tools/moe/bopomofo.json.gz'))).toString('utf8'));
  for (const [k, v] of Object.entries(raw)) {
    const z = (v || []).map(x => String(x).replace(/[^\u3105-\u3129ˉˊˇˋ˙ ]/g, '').trim()).find(x => x && x.split(/\s+/).length === [...k].length);
    if (z) moe.set(k, z);
  }
} catch (e) { console.warn('(dictionnaire tools/moe absent : seul le vocabulaire de l’appli sera utilisé)'); }

const HAN = /\p{Script=Han}+/gu;
const fromMoe = h => { const z = moe.get(h); if (!z) return null; try { return [z, zhuyinToPinyin(z)]; } catch (e) { return [z, '']; } };

function segment(run) {
  const chars = [...run], out = [];
  let i = 0;
  while (i < chars.length) {
    let done = false;
    for (const src of [h => vocab.get(h), fromMoe]) {
      for (let n = Math.min(6, chars.length - i); n >= 1 && !done; n--) {
        const h = chars.slice(i, i + n).join(''), r = src(h);
        if (r) { out.push([h, r[0], r[1]]); i += n; done = true; }
      }
      if (done) break;
    }
    if (!done) { out.push([chars[i], '', '']); i++; }
  }
  return out;
}

const texts = new Set(['讚']);
for (const u of units) {
  [u.title, u.icon].forEach(t => t && texts.add(t));
  for (const g of u.grammar || []) { texts.add(g.title); texts.add(g.text); for (const [zh] of g.examples || []) texts.add(zh); }
  for (const l of u.lessons) for (const w of l.words) if (w.note) texts.add(w.note);
}

const readings = {}; let missing = new Set();
for (const t of texts) for (const m of String(t).matchAll(HAN)) {
  if (readings[m[0]]) continue;
  readings[m[0]] = segment(m[0]);
  readings[m[0]].forEach(s => { if (!s[1]) missing.add(s[0]); });
}
fs.writeFileSync(path.join(root, 'data/readings.json'), JSON.stringify(readings));
console.log(`✓ data/readings.json : ${Object.keys(readings).length} passages annotés.${missing.size ? ' Sans prononciation : ' + [...missing].join(' ') : ''}`);
