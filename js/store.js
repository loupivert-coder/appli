// Progression enregistrée dans le navigateur (localStorage), export et import en fichier.
import { newCard, dayKey } from './srs.js';

export const KEY = 'lanterne';
const OLD_KEYS = ['lanterne-v2', 'lanterne-v1'];
export const VERSION = 3;

export const defaults = () => ({
  version: VERSION,
  xp: 0, streak: 0, best: 0, last: '',
  cards: {},                 // id du mot -> fiche de révision (voir srs.js)
  days: {},                  // AAAA-MM-JJ -> { xp, lessons, reviews, ok, ko }
  set: { zy: false, py: true, pyOn: 2, auto: true, write: true, goal: 30 }
});

/**
 * Convertit n'importe quelle ancienne sauvegarde vers le format actuel.
 * v1 : learned { caractères: 1 } ; v2 : learned { id: 1 } ; v3 : cards { id: fiche }.
 */
export function migrate(d, content, today = dayKey()) {
  const S = defaults();
  if (!d || typeof d !== 'object') return S;
  S.xp = +d.xp || 0; S.streak = +d.streak || 0; S.best = Math.max(+d.best || 0, S.streak); S.last = d.last || '';
  S.set = { ...S.set, ...(d.set || {}) };
  // pinyin affiché par défaut (comme les applis du même genre) : activé une fois pour les anciennes sauvegardes
  // pinyin seul par défaut, comme les applis pour débutants (zhuyin à activer dans les Réglages)
  if ((S.set.pyOn || 0) < 2) { S.set.py = true; S.set.zy = false; S.set.pyOn = 2; }
  if (d.days && typeof d.days === 'object') S.days = d.days;
  if (d.cards && typeof d.cards === 'object') {
    for (const [id, c] of Object.entries(d.cards)) if (content.byId[id] && c && c.due) S.cards[id] = { ...newCard(today), ...c };
  } else if (d.learned) {
    const v1 = !d.version;
    for (const k of Object.keys(d.learned)) {
      const w = v1 ? content.byHanzi[k] : content.byId[k];
      // mots déjà appris : à revoir dès aujourd'hui pour calibrer leur fiche
      if (w) S.cards[w.id] = { ...newCard(today), due: today };
    }
  }
  return S;
}

export function load(content) {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d) return migrate(d, content);
    for (const k of OLD_KEYS) {
      const old = JSON.parse(localStorage.getItem(k) || 'null');
      if (old) { const S = migrate(old, content); save(S); return S; }
    }
  } catch (e) { /* stockage indisponible ou abîmé : on repart de zéro */ }
  return defaults();
}

export function save(S) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; }
}

/** Fichier d'export : la progression complète, avec une signature pour la reconnaître à l'import. */
export function exportData(S) {
  return JSON.stringify({ app: 'lanterne', exported: new Date().toISOString(), data: S }, null, 1);
}

/** Lit un fichier d'export. Lève une erreur lisible si le fichier n'est pas reconnu. */
export function importData(text, content) {
  let o;
  try { o = JSON.parse(text); } catch (e) { throw new Error("Ce fichier n'est pas un fichier de progression Lanterne (JSON illisible)."); }
  if (!o || o.app !== 'lanterne' || typeof o.data !== 'object') throw new Error("Ce fichier n'est pas un fichier de progression Lanterne.");
  return migrate(o.data, content);
}
