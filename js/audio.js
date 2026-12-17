// Lecture audio : fichiers audio/<id>.mp3 (voix neuronale ou enregistrement)
// décrits dans audio.json ; en secours, synthèse vocale du navigateur (zh-TW).

let byKey = new Map();   // 'A|文字' ou 'B|文字' → url
let byText = new Map();  // '文字' → url (n'importe quelle voix)
let count = 0;
let el = null;
let gen = 0;          // numéro de la lecture en cours : ignore les erreurs d'un son précédent

const strip = t => String(t || '').replace(/\s+/g, '');

/** Charge le manifeste audio.json (absent = aucun fichier, pas d'erreur). */
export async function loadAudio(base = '') {
  try {
    const r = await fetch(base + 'audio.json', { cache: 'no-cache' });
    if (!r.ok) return 0;
    const m = await r.json();
    byKey = new Map(); byText = new Map(); count = 0;
    for (const [id, e] of Object.entries(m.files || {})) {
      if (!e || !e.file || !e.text) continue;
      const url = base + 'audio/' + e.file + (e.hash ? '?v=' + e.hash.slice(0, 8) : '');
      const t = strip(e.text);
      byKey.set((e.speaker || 'A') + '|' + t, url);
      if (!byText.has(t) || (e.speaker || 'A') === 'A') byText.set(t, url);
      count++;
    }
  } catch (e) { /* hors ligne ou fichier absent : synthèse vocale */ }
  return count;
}

export const audioCount = () => count;
/** Adresses de tous les sons (pour les garder hors ligne). */
export const audioUrls = () => [...new Set([...byKey.values()])];

/** URL du fichier pour ce texte et cette voix ('A' ou 'B'), ou null. */
export function audioUrl(text, speaker = 'A') {
  const t = strip(text);
  return byKey.get(speaker + '|' + t) || byText.get(t) || null;
}

export function stopAudio() {
  gen++;
  if (el) { try { el.pause(); } catch (e) {} }
  if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch (e) {} }
}

/**
 * Joue le texte. Retourne true si un fichier a été lancé.
 * fallback(text) est appelé si aucun fichier n'existe ou si la lecture échoue.
 */
export function play(text, speaker, fallback) {
  stopAudio();
  const url = audioUrl(text, speaker);
  if (!url) { fallback(text); return false; }
  if (!el) el = new Audio();
  const me = gen;
  let fell = false;
  const fb = () => { if (!fell && me === gen) { fell = true; fallback(text); } };
  el.onerror = fb;
  el.src = url;
  const p = el.play();
  if (p && p.catch) p.catch(err => { if (err && err.name !== 'AbortError') fb(); });
  return true;
}
