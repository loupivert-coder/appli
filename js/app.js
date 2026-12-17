// Lanterne 燈籠 — application principale.
import { loadContent } from './content.js';
import { load, save, defaults } from './store.js';

const $ = s => document.querySelector(s);
const sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const day = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let C, U, WL, S;

/* ---------- alphabet ---------- */
const ini = [['ㄅ','b','玻'],['ㄆ','p','坡'],['ㄇ','m','摸'],['ㄈ','f','佛'],['ㄉ','d','得'],['ㄊ','t','特'],['ㄋ','n','訥'],['ㄌ','l','勒'],['ㄍ','g','哥'],['ㄎ','k','科'],['ㄏ','h','喝'],['ㄐ','j','基'],['ㄑ','q','欺'],['ㄒ','x','希'],['ㄓ','zh','知'],['ㄔ','ch','吃'],['ㄕ','sh','詩'],['ㄖ','r','日'],['ㄗ','z','資'],['ㄘ','c','雌'],['ㄙ','s','思']];
const med = [['ㄧ','i / y','衣'],['ㄨ','u / w','烏'],['ㄩ','ü / yu','迂']];
const fin = [['ㄚ','a','啊'],['ㄛ','o','喔'],['ㄜ','e','鵝'],['ㄝ','ê','耶'],['ㄞ','ai','哀'],['ㄟ','ei','欸'],['ㄠ','ao','熬'],['ㄡ','ou','歐'],['ㄢ','an','安'],['ㄣ','en','恩'],['ㄤ','ang','昂'],['ㄥ','eng','鞥'],['ㄦ','er','兒']];
const tones = [['媽','ㄇㄚ','mā','1er ton, sans signe : haut et plat'],['麻','ㄇㄚˊ','má','2e ton ˊ : montant'],['馬','ㄇㄚˇ','mǎ','3e ton ˇ : bas (à Taïwan, il remonte rarement)'],['罵','ㄇㄚˋ','mà','4e ton ˋ : descendant, sec'],['嗎','˙ㄇㄚ','ma','ton neutre ˙ : léger et court']];

/* ---------- voix ---------- */
let V = null; const hasTTS = 'speechSynthesis' in window;
function pickV() { if (!hasTTS) return; const vs = speechSynthesis.getVoices(); V = vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang) && /Taiwan|Mei-Jia|HanHan|Yating|Zhiwei/i.test(v.name)) || vs.find(v => /^(zh|cmn)/i.test(v.lang)) || null; voiceInfo(); }
function voiceInfo() { const e = $('#vs'); if (!e) return; e.textContent = !hasTTS ? "Ce navigateur ne sait pas lire de texte à voix haute." : V ? 'Voix utilisée : ' + V.name + ' (' + V.lang + ').' : "Aucune voix chinoise trouvée sur cet appareil. Ajoutez la voix « Chinois (Taïwan) » dans les réglages de synthèse vocale de votre téléphone ou ordinateur pour entendre les mots."; }
if (hasTTS) { pickV(); speechSynthesis.onvoiceschanged = pickV; }
function say(t) { if (!hasTTS || !t) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; if (V) u.voice = V; u.rate = .8; speechSynthesis.speak(u); } catch (e) {} }

const spk = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function W(w, o = {}) { return `<span class="wd${o.big ? ' big' : ''}">${S.set.zy && !o.noz && w.z ? `<small class="zy">${w.z}</small>` : ''}<b lang="zh-Hant-TW">${w.h}</b>${S.set.py && !o.nop && w.p ? `<small class="py">${w.p}</small>` : ''}</span>`; }

function lan(st, ch) {
  const body = st === 'lock' ? 'var(--lock)' : 'var(--red)', tx = st === 'lock' ? 'var(--mute)' : '#fff';
  return `<svg viewBox="0 0 100 140" width="96" height="134" aria-hidden="true">${st === 'done' ? '<circle cx="50" cy="64" r="50" fill="url(#glow)"/>' : ''}<line x1="50" y1="0" x2="50" y2="14" stroke="var(--mute)" stroke-width="2"/><rect x="33" y="12" width="34" height="10" rx="3" fill="var(--gold)"/><ellipse cx="50" cy="62" rx="40" ry="41" fill="${body}"/><path d="M50 21a40 41 0 0 1 0 82a22 41 0 0 0 0-82z" fill="#000" opacity=".16"/><ellipse cx="50" cy="62" rx="22" ry="41" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="2"/><ellipse cx="33" cy="44" rx="7" ry="13" fill="#fff" opacity=".22"/><rect x="35" y="101" width="30" height="9" rx="3" fill="var(--gold)"/><rect x="47" y="110" width="6" height="7" fill="var(--gold)"/><path d="M43 117h14l-2 20h-10z" fill="${body}"/><text x="50" y="73" text-anchor="middle" font-size="32" font-weight="700" fill="${tx}" font-family="'Noto Sans TC',sans-serif">${ch}</text></svg>`;
}

/* Une leçon est terminée quand tous ses mots sont appris : ainsi l'ajout de mots
   dans une unité rouvre simplement la leçon, sans casser la progression. */
const lessonDone = l => l.every(w => S.learned[w.id]);
const nDone = u => u.lessons.filter(lessonDone).length;
const unlocked = i => i === 0 || nDone(U[i - 1]) === U[i - 1].lessons.length;
const learned = () => WL.filter(w => S.learned[w.id]);

function renderHome() {
  const t = day(Date.now()), y = day(Date.now() - 864e5);
  $('#st-s').textContent = (S.last === t || S.last === y) ? S.streak : 0;
  $('#st-x').textContent = S.xp;
  $('#st-w').textContent = learned().length;
  $('#cont').textContent = S.xp ? 'Continuer' : 'Commencer';
  $('#ph').textContent = `${U.length} unités · ${WL.length} mots et expressions`;
  $('#path').innerHTML = U.map((u, i) => {
    const n = nDone(u), L = u.lessons.length, ok = unlocked(i), st = !ok ? 'lock' : n === L ? 'done' : 'open', off = [0, 1, 0, -1][i % 4];
    return `<button class="node ${st}" data-u="${i}" style="--o:${off}">${lan(st, u.icon)}<span class="nt">${esc(u.title)}</span><span class="np">${st === 'lock' ? 'Verrouillée' : n === L ? 'Terminée · revoir' : `Leçon ${n + 1} sur ${L}`}</span></button>`;
  }).join('');
}

function renderAbc() {
  const g = a => `<div class="grid">${a.map(([s, p, c]) => `<button class="zb" data-c="${c}" aria-label="${s}, ${p}"><b>${s}</b><span>${p}</span></button>`).join('')}</div>`;
  $('#abc').innerHTML = `<h3>Initiales (consonnes)</h3>${g(ini)}<h3>Médianes</h3>${g(med)}<h3>Finales (voyelles)</h3>${g(fin)}<h3>Les tons</h3><p>En zhuyin, le signe du ton se place après la syllabe. Le premier ton n'a pas de signe ; le ton neutre se place avant.</p><div class="tones" style="margin-top:12px">${tones.map(([h, z, p, d]) => `<button class="tone" data-c="${h}">${W({ h, z, p })}<span>${d}</span></button>`).join('')}</div>`;
}

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2400); }

/* ---------- leçons ---------- */
const TYPES = ['hz2fr', 'listen', 'fr2hz', 'zy'];
function mcq(w, t, pool) {
  const key = t === 'hz2fr' ? 'f' : t === 'zy' ? 'z' : 'h'; const seen = new Set([w[key]]), o = [];
  for (const x of [...sh(pool), ...sh(WL)]) { if (!seen.has(x[key])) { seen.add(x[key]); o.push(x); } if (o.length === 3) break; }
  return { t, w, o: sh([w, ...o]) };
}
function build(words, pool, opt) {
  const q = [];
  if (opt.grammar && opt.grammar.length) q.push({ t: 'gram', g: opt.grammar });
  words.forEach((w, k) => { if (opt.intro) q.push({ t: 'intro', w }); q.push(mcq(w, opt.intro ? TYPES[k % 4] : TYPES[Math.random() * 4 | 0], pool)); });
  let pp = sh(words).slice(0, 4);
  if (pp.length < 4) pp = pp.concat(sh(pool.filter(x => !pp.includes(x))).slice(0, 4 - pp.length));
  if (pp.length >= 3) q.push({ t: 'pairs', ws: pp });
  sh(words).slice(0, 2).forEach(w => q.push(mcq(w, TYPES[1 + (Math.random() * 3 | 0)], pool)));
  (opt.sents || []).forEach(s => q.push({ t: 'sent', tok: s.tok, f: s.f }));
  return q;
}

let Q = [], qi = 0, cur = null, sel = null, checked = false, ok = 0, tot = 0, M = {}, pk = { L: null, R: null }, miss = 0;
const ex = $('#ex'), go = $('#go'), fb = $('#fb'), msg = $('#msg');

function startUnit(i) {
  const u = U[i], n = nDone(u);
  if (n < u.lessons.length) {
    const li = u.lessons.findIndex(l => !lessonDone(l)), ws = u.lessons[li], pool = u.lessons.slice(0, li + 1).flat();
    start(build(ws, pool, { intro: true, grammar: li === 0 ? u.grammar : null, sents: li === u.lessons.length - 1 ? u.sentences : [] }), { words: ws });
  } else start(build(sh(u.words).slice(0, 6), u.words, { intro: false, sents: u.sentences }), { review: 1, words: u.words });
}
function review() {
  const lw = learned(); if (lw.length < 4) { toast("Terminez d'abord une leçon pour débloquer la révision."); return; }
  const ss = sh(U.flatMap(u => u.sentences).filter(s => s.tok.every(t => S.learned[t.id]))).slice(0, 1);
  start(build(sh(lw).slice(0, 6), lw, { intro: false, sents: ss }), { review: 1, words: [] });
}
function start(q, meta) { Q = q; qi = 0; ok = 0; tot = q.filter(s => s.t !== 'intro' && s.t !== 'gram').length; M = meta; $('#L').hidden = false; document.body.style.overflow = 'hidden'; show(); }
function close() { $('#L').hidden = true; document.body.style.overflow = ''; cur = null; if (hasTTS) try { speechSynthesis.cancel(); } catch (e) {} }

function opts(lab) { return `<div class="opts">${cur.o.map((x, k) => `<button class="opt" data-k="${k}">${lab(x)}</button>`).join('')}</div>`; }
function gramHtml(g) {
  return `<p class="lab">Point de grammaire</p><div class="gram">${g.map(x => `<article><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${(x.examples || []).map(([zh, fr]) => `<div class="ex"><b lang="zh-Hant-TW">${esc(zh)}</b><button class="say round" data-say="${esc(zh)}" aria-label="Écouter">${spk}</button><span>${esc(fr)}</span></div>`).join('')}</article>`).join('')}</div>`;
}
function show() {
  cur = Q[qi]; sel = null; checked = false; fb.className = ''; msg.innerHTML = ''; go.disabled = true; go.hidden = false; go.textContent = 'Vérifier';
  $('#pb').style.width = (qi / Q.length * 100) + '%';
  const w = cur.w; let h = '';
  if (cur.t === 'gram') { h = gramHtml(cur.g); go.disabled = false; go.textContent = 'Continuer'; }
  else if (cur.t === 'intro') { h = `<p class="lab">Nouveau mot</p><div class="card">${W(w, { big: 1 })}<p class="fr">${esc(w.f)}</p>${w.n ? `<p class="note">${esc(w.n)}</p>` : ''}<button class="say" data-say="${w.h}">${spk} Écouter</button></div>`; go.disabled = false; go.textContent = 'Continuer'; }
  else if (cur.t === 'hz2fr') h = `<h2 class="pr">Que veut dire ce mot ?</h2><div class="q">${W(w, { big: 1 })}<button class="say round" data-say="${w.h}" aria-label="Écouter">${spk}</button></div>${opts(x => esc(x.f))}`;
  else if (cur.t === 'listen') h = `<h2 class="pr">Écoutez, puis choisissez le bon mot</h2><button class="say huge" data-say="${w.h}" aria-label="Réécouter">${spk}</button>${opts(x => W(x, { nop: 1 }))}`;
  else if (cur.t === 'fr2hz') h = `<h2 class="pr">Comment dit-on « ${esc(w.f)} » ?</h2>${opts(x => W(x, { nop: 1 }))}`;
  else if (cur.t === 'zy') h = `<h2 class="pr">Quel est le bon zhuyin ?</h2><div class="q">${W(w, { big: 1, noz: 1, nop: 1 })}<button class="say round" data-say="${w.h}" aria-label="Écouter">${spk}</button></div>${opts(x => `<span class="zyo">${x.z}</span>`)}`;
  else if (cur.t === 'pairs') {
    pk = { L: null, R: null }; miss = 0; go.hidden = true;
    h = `<h2 class="pr">Associez les paires</h2><div class="pg"><div class="pc">${sh(cur.ws).map(x => `<button class="opt" data-p="L" data-h="${x.id}" data-c="${x.h}">${W(x, { nop: 1 })}</button>`).join('')}</div><div class="pc">${sh(cur.ws).map(x => `<button class="opt" data-p="R" data-h="${x.id}">${esc(x.f)}</button>`).join('')}</div></div>`;
  }
  else if (cur.t === 'sent') {
    if (!cur.bank) { const ids = cur.tok.map(t => t.h); const ds = sh(WL.filter(x => !ids.includes(x.h) && x.h.length <= 3)).slice(0, 2); cur.bank = sh([...cur.tok, ...ds]); }
    cur.a = []; h = `<h2 class="pr">Traduisez : « ${esc(cur.f)} »</h2><div id="ans"></div><div id="bank"></div>`;
  }
  ex.innerHTML = h; ex.scrollTop = 0;
  if (cur.t === 'sent') rs();
  if (S.set.auto && w && (cur.t === 'intro' || cur.t === 'listen' || cur.t === 'hz2fr')) say(w.h);
}
const tw = t => W(t, { nop: 1 });
function rs() {
  $('#ans').innerHTML = cur.a.map((k, j) => `<button class="tile" data-a="${j}">${tw(cur.bank[k])}</button>`).join('');
  $('#bank').innerHTML = cur.bank.map((t, k) => `<button class="tile${cur.a.includes(k) ? ' used' : ''}" data-b="${k}">${tw(t)}</button>`).join('');
  go.disabled = !cur.a.length;
}

ex.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !cur) return;
  if (b.dataset.say) { say(b.dataset.say); return; }
  if (checked) return;
  if (b.dataset.k !== undefined) { sel = +b.dataset.k; ex.querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o === b)); go.disabled = false; if (cur.t === 'listen' || cur.t === 'fr2hz') say(cur.o[sel].h); return; }
  if (b.dataset.p) {
    const s = b.dataset.p; ex.querySelectorAll(`[data-p="${s}"]`).forEach(o => o.classList.remove('on')); b.classList.add('on'); pk[s] = b; if (s === 'L') say(b.dataset.c);
    if (pk.L && pk.R) {
      const a = pk.L, c = pk.R; a.classList.remove('on'); c.classList.remove('on');
      if (a.dataset.h === c.dataset.h) { a.classList.add('gone'); c.classList.add('gone'); }
      else { miss++; a.classList.add('no'); c.classList.add('no'); setTimeout(() => { a.classList.remove('no'); c.classList.remove('no'); }, 450); }
      pk = { L: null, R: null };
      if (ex.querySelectorAll('.opt:not(.gone)').length === 0) { checked = true; if (!miss) ok++; fb.className = 'ok'; msg.innerHTML = miss ? '<b>Toutes les paires trouvées !</b>' : '<b>Parfait, sans erreur !</b>'; go.hidden = false; go.disabled = false; go.textContent = 'Continuer'; }
    }
    return;
  }
  if (b.dataset.b !== undefined) { const k = +b.dataset.b; if (!cur.a.includes(k)) { cur.a.push(k); say(cur.bank[k].h); rs(); } return; }
  if (b.dataset.a !== undefined) { cur.a.splice(+b.dataset.a, 1); rs(); return; }
});

function check() {
  let good, ans;
  if (cur.t === 'sent') {
    const target = cur.tok.map(t => t.h).join('');
    good = cur.a.map(k => cur.bank[k].h).join('') === target;
    ans = `<span lang="zh-Hant-TW">${target}</span> <span class="note">(${cur.tok.map(t => S.set.py ? t.p : t.z).join(' ')})</span>`; say(target);
  } else {
    if (sel === null) return; good = cur.o[sel].h === cur.w.h; const w = cur.w;
    ans = `<span lang="zh-Hant-TW">${w.h}</span> · ${w.z}${S.set.py ? ' · ' + w.p : ''} — ${esc(w.f)}`;
    ex.querySelectorAll('.opt').forEach((o, k) => { if (cur.o[k].h === w.h) o.classList.add('good'); else if (k === sel) o.classList.add('bad'); }); say(w.h);
  }
  checked = true;
  if (good) { if (!cur.again) ok++; fb.className = 'ok'; msg.innerHTML = '<b>Bravo !</b> ' + ans; }
  else { fb.className = 'bad'; msg.innerHTML = '<b>Bonne réponse :</b> ' + ans; if (!cur.again) Q.push({ ...cur, again: true, o: cur.o ? sh(cur.o) : undefined }); }
  go.textContent = 'Continuer'; go.disabled = false;
}
function finish() {
  const perfect = ok >= tot, gain = (M.review ? 8 : 10) + (perfect ? 5 : 0);
  S.xp += gain; const t = day(Date.now()), y = day(Date.now() - 864e5);
  if (S.last !== t) { S.streak = S.last === y ? S.streak + 1 : 1; S.last = t; }
  (M.words || []).forEach(w => { S.learned[w.id] = 1; }); save(S);
  cur = { t: 'done' }; $('#pb').style.width = '100%'; fb.className = ''; msg.innerHTML = '';
  ex.innerHTML = `<div class="end">${lan('done', '讚')}<h2>Leçon terminée !</h2><p><span lang="zh-Hant-TW">讚</span> zàn : « génial ! », très utilisé à Taïwan.</p><div class="res"><div><b>+${gain}</b>XP</div><div><b>${tot ? Math.round(Math.min(ok, tot) / tot * 100) : 100} %</b>de réussite</div><div><b>${S.streak}</b>jour${S.streak > 1 ? 's' : ''} de série</div></div></div>`;
  go.disabled = false; go.hidden = false; go.textContent = 'Terminer'; renderHome();
}
go.addEventListener('click', () => {
  if (!cur) return;
  if (cur.t === 'done') { close(); return; }
  if (cur.t === 'intro' || cur.t === 'gram' || checked) { qi++; qi < Q.length ? show() : finish(); return; }
  check();
});
$('#x').addEventListener('click', close);
document.addEventListener('keydown', e => {
  if ($('#L').hidden) return;
  if (e.key === 'Escape') { close(); return; }
  if (e.key === 'Enter' && !go.disabled && !go.hidden) { e.preventDefault(); go.click(); return; }
  if (/^[1-4]$/.test(e.key) && cur && cur.o && !checked) { const b = ex.querySelectorAll('.opt')[+e.key - 1]; if (b) b.click(); }
});

/* ---------- accueil ---------- */
function bind() {
  $('#path').addEventListener('click', e => { const b = e.target.closest('.node'); if (!b) return; const i = +b.dataset.u; if (!unlocked(i)) { toast("Terminez l'unité précédente pour ouvrir celle-ci."); return; } startUnit(i); });
  $('#cont').addEventListener('click', () => { const i = U.findIndex((u, k) => unlocked(k) && nDone(u) < u.lessons.length); i < 0 ? review() : startUnit(i); });
  $('#rev').addEventListener('click', review);
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b)); ['path', 'abc', 'set'].forEach(v => { $('#v-' + v).hidden = v !== b.dataset.v; }); });
  $('#abc').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) say(b.dataset.c); });
  [['zy', '#s-zy'], ['py', '#s-py'], ['auto', '#s-au']].forEach(([k, id]) => { const el = $(id); el.checked = !!S.set[k]; el.addEventListener('change', () => { S.set[k] = el.checked; save(S); renderAbc(); }); });
  const rst = $('#rst');
  rst.addEventListener('click', () => {
    if (!rst.dataset.c) { rst.dataset.c = '1'; rst.textContent = 'Confirmer : tout effacer'; setTimeout(() => { delete rst.dataset.c; rst.textContent = 'Remettre ma progression à zéro'; }, 4000); return; }
    const set = S.set; S = defaults(); S.set = set; save(S); delete rst.dataset.c; rst.textContent = 'Remettre ma progression à zéro'; renderHome(); toast('Progression remise à zéro.');
  });
}

async function init() {
  try {
    C = await loadContent();
  } catch (e) {
    $('#path').innerHTML = `<p class="loading">Impossible de charger les leçons. Ouvrez l'appli via un petit serveur local (voir README), pas en double-cliquant sur le fichier.</p>`;
    console.error(e); return;
  }
  U = C.units; WL = C.words; S = load(C);
  bind(); renderHome(); renderAbc(); voiceInfo();
}
init();
