// Remet en forme data/units/*.json : un mot / une phrase par ligne, pour faciliter l'édition.
// Usage : node scripts/format-content.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'data', 'units');
const one = o => JSON.stringify(o).replace(/","/g, '", "').replace(/":"/g, '": "').replace(/":\[/g, '": [').replace(/":\{/g, '": {').replace(/,"/g, ', "');

export function formatUnit(u) {
  const L = ['{'];
  const keys = Object.keys(u);
  keys.forEach((k, i) => {
    const end = i < keys.length - 1 ? ',' : '';
    const v = u[k];
    if (k === 'lessons') {
      L.push('  "lessons": [');
      v.forEach((les, j) => {
        const extra = Object.keys(les).filter(x => x !== 'words');
        L.push('    {' + extra.map(x => `"${x}": ${JSON.stringify(les[x])}, `).join('') + '"words": [');
        les.words.forEach((w, n) => L.push('      ' + one(w) + (n < les.words.length - 1 ? ',' : '')));
        L.push('    ]}' + (j < v.length - 1 ? ',' : ''));
      });
      L.push('  ]' + end);
    } else if (k === 'dialogue' && v && Array.isArray(v.lines)) {
      L.push('  "dialogue": {' + Object.keys(v).filter(x => x !== 'lines').map(x => `"${x}": ${JSON.stringify(v[x])}, `).join('') + '"lines": [');
      v.lines.forEach((x, n) => L.push('    ' + one(x) + (n < v.lines.length - 1 ? ',' : '')));
      L.push('  ]}' + end);
    } else if (Array.isArray(v) && v.length && typeof v[0] === 'object') {
      L.push(`  "${k}": [`);
      v.forEach((x, n) => L.push('    ' + one(x) + (n < v.length - 1 ? ',' : '')));
      L.push('  ]' + end);
    } else {
      L.push(`  "${k}": ${JSON.stringify(v)}${end}`);
    }
  });
  L.push('}');
  return L.join('\n') + '\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const p = path.join(dir, f);
    const u = JSON.parse(fs.readFileSync(p, 'utf8'));
    fs.writeFileSync(p, formatUnit(u));
  }
  console.log('Fichiers remis en forme.');
}
