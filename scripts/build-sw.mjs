#!/usr/bin/env node
// Écrit sw-files.js : la liste des fichiers que le service worker garde pour
// le mode hors ligne, et un numéro de version calculé sur leur contenu.
// À relancer après toute modification de l'appli ou du contenu :
//
//   npm run build
//
// (npm test vérifie que la liste est à jour.)

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'sw-files.js');

const list = (dir, test) => fs.existsSync(path.join(root, dir))
  ? fs.readdirSync(path.join(root, dir)).filter(test).sort().map(f => dir + '/' + f) : [];

/** Fichiers de l'appli à garder hors ligne (les sons sont gérés à part). */
export function appFiles() {
  return [
    'index.html', 'manifest.webmanifest', 'audio.json',
    'css/app.css',
    ...list('fonts', f => /\.(css|woff2)$/.test(f)),
    ...list('icons', f => /\.(png|svg)$/.test(f)),
    ...list('js', f => f.endsWith('.js')),
    'vendor/hanzi-writer.min.js',
    'data/index.json',
    'data/readings.json',
    ...list('data/units', f => f.endsWith('.json')),
    ...list('data/strokes', f => f.endsWith('.json')),
  ].filter(f => fs.existsSync(path.join(root, f)));
}

export function render() {
  const files = appFiles();
  const h = crypto.createHash('sha256');
  for (const f of files) { h.update(f + '\0'); h.update(fs.readFileSync(path.join(root, f))); h.update('\0'); }
  h.update(fs.readFileSync(path.join(root, 'sw.js')));
  const version = h.digest('hex').slice(0, 12);
  return `// Généré par npm run build : ne pas modifier à la main.\nself.LANTERNE = ${JSON.stringify({ version, files }, null, 1)};\n`;
}

export function isUpToDate() {
  return fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === render();
}

/** Réécrit sw-files.js et affiche un résumé. */
export function writeSwFiles() {
  const out = render();
  const changed = !fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== out;
  fs.writeFileSync(OUT, out);
  const files = appFiles();
  const size = files.reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0);
  console.log(`✓ sw-files.js ${changed ? 'mis à jour' : 'déjà à jour'} : ${files.length} fichiers (${(size / 1048576).toFixed(1)} Mo) gardés hors ligne, version ${out.match(/"version": "(\w+)"/)[1]}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) writeSwFiles();
