#!/usr/bin/env node
// Vérifie que l'appli hors ligne est à jour : liste des fichiers du service
// worker (sw-files.js) et caractères couverts par la police.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isUpToDate } from './build-sw.mjs';
import { usedChars } from './lib/chars.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let bad = false;
const charsFile = path.join(root, 'fonts', 'chars.txt');
const inFont = new Set(fs.existsSync(charsFile) ? [...fs.readFileSync(charsFile, 'utf8').trim()] : []);
const missing = usedChars(root).filter(c => !inFont.has(c));
if (missing.length) console.log(`⚠ ${missing.length} caractère(s) absents de la police hors ligne (${missing.slice(0, 20).join('')}) : lancez npm run fonts (affichage avec la police du système en attendant).`);
if (!isUpToDate()) { console.log('✗ sw-files.js n’est pas à jour : lancez npm run build (sinon le mode hors ligne servira une ancienne version).'); bad = true; }
else console.log('✓ Mode hors ligne à jour (sw-files.js).');
if (bad) process.exit(1);
