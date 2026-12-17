// Révision espacée, variante de l'algorithme SM-2 (SuperMemo 2) adaptée aux langues :
// - chaque mot a une fiche : facilité (ef), intervalle en jours (iv), répétitions réussies (reps)
// - après une session, chaque mot reçoit une note : 5 facile, 4 bien, 1 raté
// - raté -> on le revoit le lendemain ; réussi -> l'intervalle grandit (3 j, 7 j, puis × facilité)
// - la leçon où l'on découvre le mot compte comme premier passage : 1re révision le lendemain
// Module pur (sans DOM) : utilisé par l'appli et par scripts/test-engine.mjs.

export const DAY = 864e5;

/** Date locale au format AAAA-MM-JJ. */
export function dayKey(t = Date.now()) {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
/** Ajoute n jours à une date AAAA-MM-JJ (calcul à midi pour éviter les changements d'heure). */
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n, 12).getTime());
}
export function daysBetween(a, b) {
  const t = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / DAY);
}

/** Nouvelle fiche, créée quand un mot est appris dans une leçon : à revoir le lendemain. */
export function newCard(today) {
  return { ef: 2.5, iv: 0, reps: 0, due: addDays(today, 1), lapses: 0, ok: 0, ko: 0, added: today, last: today };
}

/** Note d'un mot à partir de ses résultats dans la session. */
export function gradeFrom({ ok = 0, bad = 0 }) {
  if (bad > 0) return 1;
  return ok >= 2 ? 5 : 4;
}

/** Applique une note (1 à 5) à une fiche et renvoie une nouvelle fiche. */
export function review(card, q, today) {
  const c = { ...card, last: today };
  if (q < 3) {
    c.reps = 0; c.iv = 1; c.lapses++;
    c.ef = Math.max(1.3, c.ef - 0.2);
  } else {
    // Révision faite en retard : on tient compte du temps réellement écoulé (bonus partiel).
    const late = Math.max(0, daysBetween(c.due, today));
    c.reps++;
    if (c.reps === 1) c.iv = 3;
    else if (c.reps === 2) c.iv = 7;
    else c.iv = Math.round((c.iv + late / 2) * c.ef);
    c.iv = Math.min(c.iv, 365);
    c.ef = Math.max(1.3, c.ef + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  }
  c.due = addDays(today, c.iv);
  return c;
}

/**
 * Met à jour une fiche après une session.
 * - échec : toujours pris en compte (le mot revient le lendemain)
 * - réussite : seulement si le mot était à revoir (sinon on fausserait les intervalles)
 */
export function update(card, res, today) {
  const q = gradeFrom(res);
  const c = { ...card, ok: card.ok + (res.ok || 0), ko: card.ko + (res.bad || 0) };
  if (q < 3 || c.due <= today) return review(c, q, today);
  return c;
}

export const isDue = (card, today) => card.due <= today;
/** Mot « maîtrisé » : intervalle d'au moins 3 semaines. */
export const isMastered = card => card.iv >= 21;

/** Mots à revoir aujourd'hui, les plus en retard et les plus fragiles d'abord. */
export function dueList(cards, today) {
  return Object.entries(cards)
    .filter(([, c]) => isDue(c, today))
    .sort(([, a], [, b]) => (a.due < b.due ? -1 : a.due > b.due ? 1 : a.ef - b.ef))
    .map(([id]) => id);
}
