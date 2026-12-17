// Caractères chinois, zhuyin et ponctuation chinoise utilisés par l'appli
// (pages, scripts, unités) : sert à réduire la police Noto Sans TC.
import fs from 'node:fs';
import path from 'node:path';

const RANGES = [[0x2B0, 0x2FF], [0x2E80, 0x2FFF], [0x3000, 0x303F], [0x3100, 0x312F], [0x31A0, 0x31BF], [0x3400, 0x9FFF], [0xF900, 0xFAFF], [0xFE30, 0xFE4F], [0xFF00, 0xFFEF]];
const wanted = c => { const n = c.codePointAt(0); return RANGES.some(([a, b]) => n >= a && n <= b); };

export function usedChars(root) {
  const files = ['index.html',
    ...fs.readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js')).map(f => path.join('js', f)),
    ...fs.readdirSync(path.join(root, 'data', 'units')).filter(f => f.endsWith('.json')).map(f => path.join('data', 'units', f))];
  const set = new Set();
  for (const f of files) for (const c of fs.readFileSync(path.join(root, f), 'utf8')) if (wanted(c)) set.add(c);
  return [...set].sort();
}
