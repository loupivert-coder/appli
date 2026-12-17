#!/usr/bin/env node
// Télécharge les polices (Google Fonts, licence SIL OFL) dans fonts/ pour que
// l'appli fonctionne sans connexion. Noto Sans TC est réduite aux seuls
// caractères utilisés par l'appli : à relancer après avoir ajouté des mots.
//
//   npm run fonts

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { usedChars } from './lib/chars.mjs';
import { writeSwFiles } from './build-sw.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'fonts');
// navigateur récent : Google Fonts renvoie alors du woff2
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

async function get(url, type = 'text') {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`${r.status} pour ${url}`);
  return type === 'text' ? r.text() : Buffer.from(await r.arrayBuffer());
}

/** Lit une feuille Google Fonts : [{ weight, range, url }]. */
function faces(css, keep) {
  const res = [];
  for (const m of css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*{([^}]*)}/g)) {
    const [, subset, body] = m;
    if (!keep.includes(subset)) continue;
    res.push({ subset, weight: body.match(/font-weight:\s*(\d+)/)[1], range: (body.match(/unicode-range:\s*([^;]+);/) || [])[1], url: body.match(/url\(([^)]+)\)/)[1] });
  }
  return res;
}

async function main() {
  fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(out)) if (f.endsWith('.woff2')) fs.unlinkSync(path.join(out, f));
  const rules = [];

  // Nunito (texte latin, pinyin) : police variable, un fichier par sous-ensemble
  const nun = faces(await get('https://fonts.googleapis.com/css2?family=Nunito:wght@600..800&display=swap'), ['latin', 'latin-ext']);
  for (const f of nun) {
    const file = `nunito-${f.subset}.woff2`;
    if (!fs.existsSync(path.join(out, file))) fs.writeFileSync(path.join(out, file), await get(f.url, 'buf'));
    rules.push(`@font-face{font-family:'Nunito';font-style:normal;font-weight:600 800;font-display:swap;src:url(${file}) format('woff2');unicode-range:${f.range}}`);
  }

  // Noto Sans TC réduite aux caractères utilisés. Au-delà de quelques centaines de
  // caractères, Google renvoie la police entière découpée : on demande donc par paquets.
  const chars = usedChars(root);
  const CHUNK = 300;
  for (const w of [500, 700]) {
    for (let i = 0, k = 1; i < chars.length; i += CHUNK, k++) {
      const part = chars.slice(i, i + CHUNK);
      const css = await get(`https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@${w}&text=${encodeURIComponent(part.join(''))}`);
      const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1]);
      const range = (css.match(/unicode-range:\s*([^;]+);/) || [])[1];
      if (urls.length !== 1 || !range) throw new Error('réponse inattendue de Google Fonts pour Noto Sans TC');
      const file = `noto-sans-tc-${w}-${k}.woff2`;
      fs.writeFileSync(path.join(out, file), await get(urls[0], 'buf'));
      rules.push(`@font-face{font-family:'Noto Sans TC';font-style:normal;font-weight:${w};font-display:swap;src:url(${file}) format('woff2');unicode-range:${range.trim()}}`);
    }
  }
  fs.writeFileSync(path.join(out, 'chars.txt'), chars.join('') + '\n');
  fs.writeFileSync(path.join(out, 'fonts.css'), '/* Généré par npm run fonts : Nunito et Noto Sans TC (SIL Open Font License, voir OFL-*.txt). */\n' + rules.join('\n') + '\n');
  for (const [name, dir] of [['NotoSansTC', 'notosanstc'], ['Nunito', 'nunito']]) {
    const f = path.join(out, `OFL-${name}.txt`);
    if (!fs.existsSync(f)) fs.writeFileSync(f, await get(`https://raw.githubusercontent.com/google/fonts/main/ofl/${dir}/OFL.txt`));
  }
  const size = fs.readdirSync(out).filter(f => f.endsWith('.woff2')).reduce((n, f) => n + fs.statSync(path.join(out, f)).size, 0);
  console.log(`✓ Polices écrites dans fonts/ (${chars.length} caractères chinois et zhuyin, ${(size / 1024).toFixed(0)} Ko).`);
  writeSwFiles();
}

main().catch(e => { console.error('✗ ' + e.message); process.exit(1); });
