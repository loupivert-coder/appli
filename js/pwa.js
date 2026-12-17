// Appli installable et hors ligne : service worker, installation, mises à jour,
// sons gardés hors ligne.
import { audioUrls } from './audio.js';

const $ = s => document.querySelector(s);
const AUDIO = 'lanterne-audio';
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let ready = false, installEvt = null;

/** Demande au navigateur de ne pas effacer les données (progression, sons). */
async function persist() { try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {} }

function status() {
  const el = $('#off'); if (!el) return;
  if (!('serviceWorker' in navigator)) { el.textContent = 'Ce navigateur ne permet pas d’utiliser l’appli hors ligne.'; return; }
  if (!window.isSecureContext) { el.textContent = 'Pour l’utiliser hors ligne, ouvrez l’appli depuis une adresse en https:// (ou http://localhost sur votre ordinateur).'; return; }
  el.textContent = ready
    ? 'L’appli et toutes les leçons sont gardées sur cet appareil : elles fonctionnent sans connexion.' + (standalone() ? '' : ' Vous pouvez aussi l’installer sur l’écran d’accueil.')
    : 'Préparation du mode hors ligne…';
  $('#inst').hidden = !installEvt || standalone();
  $('#inst-ios').hidden = !(ios && !standalone());
}

async function audioStatus() {
  const urls = audioUrls(), btn = $('#dlau'), st = $('#dlst');
  if (!btn) return;
  if (!urls.length || !('caches' in window)) { btn.hidden = true; st.textContent = urls.length ? '' : 'Sons : la voix du navigateur est utilisée (aucun fichier audio dans l’appli pour l’instant).'; return; }
  const c = await caches.open(AUDIO);
  const have = new Set((await c.keys()).map(r => r.url));
  const n = urls.filter(u => have.has(new URL(u, location.href).href)).length;
  btn.hidden = n === urls.length;
  st.textContent = n === urls.length ? `Sons : les ${n} fichiers sont gardés hors ligne.` : `Sons : ${n} sur ${urls.length} gardés hors ligne (les autres se téléchargent à la première écoute).`;
}

/** Télécharge tous les sons dans le cache et retire ceux qui ne servent plus. */
async function downloadAudio() {
  const btn = $('#dlau'), st = $('#dlst');
  btn.disabled = true; persist();
  const c = await caches.open(AUDIO);
  const want = audioUrls().map(u => new URL(u, location.href).href);
  const wanted = new Set(want);
  for (const r of await c.keys()) if (!wanted.has(r.url)) await c.delete(r);
  const have = new Set((await c.keys()).map(r => r.url));
  const todo = want.filter(u => !have.has(u));
  let done = 0, failed = 0;
  const worker = async () => {
    while (todo.length) {
      const u = todo.shift();
      try { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw 0; await c.put(u, r); } catch (e) { failed++; }
      done++;
      if (done % 10 === 0 || !todo.length) st.textContent = `Téléchargement des sons… ${done} / ${done + todo.length}`;
    }
  };
  await Promise.all([1, 2, 3, 4].map(worker));
  btn.disabled = false;
  await audioStatus();
  if (failed) st.textContent += ` ${failed} n’ont pas pu être téléchargés : réessayez avec une connexion.`;
}

function updateBanner(reg) {
  // hors leçon : la mise à jour s'applique toute seule ; pendant une leçon : bandeau
  const show = () => {
    if (!reg.waiting || !navigator.serviceWorker.controller) return;
    if ($('#L').hidden) reg.waiting.postMessage('skipWaiting');
    else $('#upd').hidden = false;
  };
  show();
  reg.addEventListener('updatefound', () => {
    const w = reg.installing;
    if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') show(); });
  });
  $('#upd-go').addEventListener('click', () => {
    // ne pas couper une leçon en cours
    if (!$('#L').hidden && !confirm('Mettre à jour maintenant ? La leçon en cours sera interrompue.')) return;
    $('#upd').hidden = true;
    if (reg.waiting) reg.waiting.postMessage('skipWaiting');
  });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading || !hadController) return;
    reloading = true; location.reload();
  });
}
const hadController = !!(navigator.serviceWorker && navigator.serviceWorker.controller);

export async function initPwa() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; status(); });
  addEventListener('appinstalled', () => { installEvt = null; persist(); status(); });
  $('#inst').addEventListener('click', async () => {
    if (!installEvt) return;
    persist();
    installEvt.prompt();
    try { await installEvt.userChoice; } catch (e) {}
    installEvt = null; status();
  });
  $('#dlau').addEventListener('click', downloadAudio);
  if ('serviceWorker' in navigator && window.isSecureContext) {
    try {
      const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
      updateBanner(reg);
      await navigator.serviceWorker.ready;
      ready = true;
      // vérifier les mises à jour au retour sur l'appli
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    } catch (e) { console.warn('Service worker non enregistré', e); }
  }
  status();
  audioStatus().catch(() => {});
}
export const refreshPwa = () => { status(); audioStatus().catch(() => {}); };
