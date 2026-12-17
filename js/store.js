// Progression enregistrée dans le navigateur (localStorage).

const KEY = 'lanterne-v2';
const OLD_KEY = 'lanterne-v1';

export const defaults = () => ({
  version: 2,
  xp: 0, streak: 0, last: '',
  learned: {},                       // id du mot -> 1 (deviendra la fiche de révision à l'étape 2)
  set: { zy: true, py: false, auto: true }
});

/** Charge la progression ; reprend celle de la première version (clé lanterne-v1) si besoin. */
export function load(content) {
  let S = defaults();
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d) return { ...S, ...d, set: { ...S.set, ...(d.set || {}) } };
    const old = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
    if (old) {
      S.xp = old.xp || 0; S.streak = old.streak || 0; S.last = old.last || '';
      S.set = { ...S.set, ...(old.set || {}) };
      // v1 : mots appris indexés par caractères -> v2 : par identifiant
      for (const h of Object.keys(old.learned || {})) {
        const w = content.byHanzi[h];
        if (w) S.learned[w.id] = 1;
      }
      save(S);
    }
  } catch (e) { /* stockage indisponible : on repart de zéro */ }
  return S;
}

export function save(S) {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* plein ou interdit */ }
}
