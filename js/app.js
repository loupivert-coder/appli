// Lanterne 燈籠 — application principale.
import { loadContent } from './content.js';
import { load, save, defaults, exportData, importData } from './store.js';
import { dayKey, addDays, newCard, update, dueList } from './srs.js';
import { normZhuyin, tonesOf, hasThirdToneSandhi } from './zhuyin.js';
import { keyboardHtml, applyKey } from './keyboard.js';
import { writeQuiz } from './writer.js';
import { renderStats } from './stats.js';

const $ = s => document.querySelector(s);
const sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let C, U, WL, S;

/* ---------- alphabet ---------- */
const ini = [['ㄅ','b','玻'],['ㄆ','p','坡'],['ㄇ','m','摸'],['ㄈ','f','佛'],['ㄉ','d','得'],['ㄊ','t','特'],['ㄋ','n','訥'],['ㄌ','l','勒'],['ㄍ','g','哥'],['ㄎ','k','科'],['ㄏ','h','喝'],['ㄐ','j','基'],['ㄑ','q','欺'],['ㄒ','x','希'],['ㄓ','zh','知'],['ㄔ','ch','吃'],['ㄕ','sh','詩'],['ㄖ','r','日'],['ㄗ','z','資'],['ㄘ','c','雌'],['ㄙ','s','思']];
const med = [['ㄧ','i / y','衣'],['ㄨ','u / w','烏'],['ㄩ','ü / yu','迂']];
const fin = [['ㄚ','a','啊'],['ㄛ','o','喔'],['ㄜ','e','鵝'],['ㄝ','ê','耶'],['ㄞ','ai','哀'],['ㄟ','ei','欸'],['ㄠ','ao','熬'],['ㄡ','ou','歐'],['ㄢ','an','安'],['ㄣ','en','恩'],['ㄤ','ang','昂'],['ㄥ','eng','鞥'],['ㄦ','er','兒']];
const tones = [['媽','ㄇㄚ','mā','1er ton, sans signe : haut et plat'],['麻','ㄇㄚˊ','má','2e ton ˊ : montant'],['馬','ㄇㄚˇ','mǎ','3e ton ˇ : bas (à Taïwan, il remonte rarement)'],['罵','ㄇㄚˋ','mà','4e ton ˋ : descendant, sec'],['嗎','˙ㄇㄚ','ma','ton neutre ˙ : léger et court']];
// syllabes d'entraînement aux tons (un mot réel par ton)
const toneDrill = [
  ['媽','ㄇㄚ','mā','maman'],['麻','ㄇㄚˊ','má','chanvre'],['馬','ㄇㄚˇ','mǎ','cheval'],['罵','ㄇㄚˋ','mà','gronder'],
  ['湯','ㄊㄤ','tāng','soupe'],['糖','ㄊㄤˊ','táng','sucre'],['躺','ㄊㄤˇ','tǎng','s’allonger'],['燙','ㄊㄤˋ','tàng','brûlant'],
  ['衣','ㄧ','yī','vêtement'],['姨','ㄧˊ','yí','tante'],['椅','ㄧˇ','yǐ','chaise'],['意','ㄧˋ','yì','idée'],
  ['書','ㄕㄨ','shū','livre'],['熟','ㄕㄨˊ','shú','mûr, cuit'],['鼠','ㄕㄨˇ','shǔ','souris'],['樹','ㄕㄨˋ','shù','arbre']
].map(([h, z, p, f]) => ({ id: '', h, z, p, f }));

/* ---------- voix ---------- */
let V = null; const hasTTS = 'speechSynthesis' in window;
function pickV() { if (!hasTTS) return; const vs = speechSynthesis.getVoices(); V = vs.find(v => /zh[-_]TW/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang) && /Taiwan|Mei-Jia|HanHan|Yating|Zhiwei/i.test(v.name)) || vs.find(v => /^(zh|cmn)/i.test(v.lang)) || null; voiceInfo(); }
function voiceInfo() { const e = $('#vs'); if (!e) return; e.textContent = !hasTTS ? "Ce navigateur ne sait pas lire de texte à voix haute." : V ? 'Voix utilisée : ' + V.name + ' (' + V.lang + ').' : "Aucune voix chinoise trouvée sur cet appareil. Ajoutez la voix « Chinois (Taïwan) » dans les réglages de synthèse vocale de votre téléphone ou ordinateur pour entendre les mots."; }
if (hasTTS) { pickV(); speechSynthesis.onvoiceschanged = pickV; }
/** Lit un texte. voice 'B' : voix plus grave pour la 2e personne des dialogues. */
function say(t, o = {}) { if (!hasTTS || !t) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'zh-TW'; if (V) u.voice = V; u.rate = .8; if (o.voice === 'B') u.pitch = .7; speechSynthesis.speak(u); } catch (e) {} }

const spk = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

function W(w, o = {}) { return `<span class="wd${o.big ? ' big' : ''}">${S.set.zy && !o.noz && w.z ? `<small class="zy">${w.z}</small>` : ''}<b lang="zh-Hant-TW">${w.h}</b>${S.set.py && !o.nop && w.p ? `<small class="py">${w.p}</small>` : ''}</span>`; }
/** Une phrase : un bloc par mot (zhuyin au-dessus), la ponctuation telle quelle. */
const line = (toks, o = {}) => `<span class="line">${toks.map(t => t.punct ? `<span class="pu" lang="zh-Hant-TW">${t.h}</span>` : W(t, { nop: 1, ...o })).join('')}</span>`;

function lan(st, ch) {
  const body = st === 'lock' ? 'var(--lock)' : 'var(--red)', tx = st === 'lock' ? 'var(--mute)' : '#fff';
  return `<svg viewBox="0 0 100 140" width="96" height="134" aria-hidden="true">${st === 'done' ? '<circle cx="50" cy="64" r="50" fill="url(#glow)"/>' : ''}<line x1="50" y1="0" x2="50" y2="14" stroke="var(--mute)" stroke-width="2"/><rect x="33" y="12" width="34" height="10" rx="3" fill="var(--gold)"/><ellipse cx="50" cy="62" rx="40" ry="41" fill="${body}"/><path d="M50 21a40 41 0 0 1 0 82a22 41 0 0 0 0-82z" fill="#000" opacity=".16"/><ellipse cx="50" cy="62" rx="22" ry="41" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="2"/><ellipse cx="33" cy="44" rx="7" ry="13" fill="#fff" opacity=".22"/><rect x="35" y="101" width="30" height="9" rx="3" fill="var(--gold)"/><rect x="47" y="110" width="6" height="7" fill="var(--gold)"/><path d="M43 117h14l-2 20h-10z" fill="${body}"/><text x="50" y="73" text-anchor="middle" font-size="32" font-weight="700" fill="${tx}" font-family="'Noto Sans TC',sans-serif">${ch}</text></svg>`;
}

/* Une leçon est terminée quand tous ses mots ont une fiche de révision : ainsi l'ajout
   de mots dans une unité rouvre simplement la leçon, sans casser la progression. */
const lessonDone = l => l.every(w => S.cards[w.id]);
const nDone = u => u.lessons.filter(lessonDone).length;
const unlocked = i => i === 0 || nDone(U[i - 1]) === U[i - 1].lessons.length;
const learned = () => WL.filter(w => S.cards[w.id]);
const today = () => dayKey();
const todayXp = () => (S.days[today()] || {}).xp || 0;

/* ---------- accueil ---------- */
function renderHome() {
  const t = today(), y = addDays(t, -1);
  const due = dueList(S.cards, t).length;
  $('#st-s').textContent = (S.last === t || S.last === y) ? S.streak : 0;
  $('#st-x').textContent = S.xp;
  $('#st-w').textContent = learned().length;
  $('#cont').textContent = S.xp ? 'Continuer' : 'Commencer';
  $('#rev').textContent = due ? `Révision (${due})` : 'Révision';
  const g = S.set.goal, x = todayXp(), pct = Math.min(100, x / g * 100);
  $('#today').innerHTML = `<div class="goal"><div class="gl"><span>Objectif du jour</span><b>${Math.min(x, g)} / ${g} XP${x >= g ? ' ✓' : ''}</b></div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${g}" aria-valuenow="${Math.min(x, g)}" aria-label="Objectif du jour"><i style="width:${pct}%"></i></div></div>
    <button class="due${due ? '' : ' none'}" id="due">${due ? `<b>${due}</b> mot${due > 1 ? 's' : ''} à revoir aujourd'hui` : learned().length ? 'Rien à revoir aujourd’hui · s’entraîner quand même' : 'Les révisions apparaîtront ici après votre première leçon'}</button>`;
  $('#ph').textContent = `${U.length} unités · ${WL.length} mots et expressions`;
  $('#path').innerHTML = U.map((u, i) => {
    const n = nDone(u), L = u.lessons.length, ok = unlocked(i), st = !ok ? 'lock' : n === L ? 'done' : 'open', off = [0, 1, 0, -1][i % 4];
    return `<button class="node ${st}" data-u="${i}" style="--o:${off}">${lan(st, u.icon)}<span class="nt">${esc(u.title)}</span><span class="np">${st === 'lock' ? 'Verrouillée' : n === L ? 'Terminée · revoir' : `Leçon ${n + 1} sur ${L}`}</span></button>`;
  }).join('');
}

function renderAbc() {
  const g = a => `<div class="grid">${a.map(([s, p, c]) => `<button class="zb" data-c="${c}" aria-label="${s}, ${p}"><b>${s}</b><span>${p}</span></button>`).join('')}</div>`;
  $('#abc').innerHTML = `<h3>Initiales (consonnes)</h3>${g(ini)}<h3>Médianes</h3>${g(med)}<h3>Finales (voyelles)</h3>${g(fin)}<h3>Les tons</h3><p>En zhuyin, le signe du ton se place après la syllabe. Le premier ton n'a pas de signe ; le ton neutre se place avant.</p><div class="tones" style="margin-top:12px">${tones.map(([h, z, p, d]) => `<button class="tone" data-c="${h}">${W({ h, z, p })}<span>${d}</span></button>`).join('')}</div>
  <p style="margin-top:18px">Entraînez votre oreille : écoutez un mot et retrouvez ses tons.</p><button class="gold" id="tdrill" style="margin-top:12px">S’entraîner aux tons</button>`;
}
const renderStatsView = () => renderStats($('#stats'), S, C, { lessonDone });

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); }

/* ---------- construction des exercices ---------- */
const TYPES = ['hz2fr', 'listen', 'fr2hz', 'zy'];
const nSyl = w => w.z.trim().split(/\s+/).length;
const canTone = w => w.z && nSyl(w) <= 3 && !hasThirdToneSandhi(w.z);
const canType = w => w.z && nSyl(w) <= 3;
const canWrite = w => S.set.write && [...w.h].some(c => C.strokes[c]);

function mcq(w, t, pool) {
  const key = t === 'hz2fr' ? 'f' : t === 'zy' ? 'z' : 'h'; const seen = new Set([w[key]]), o = [];
  for (const x of [...sh(pool), ...sh(WL)]) { if (!seen.has(x[key])) { seen.add(x[key]); o.push(x); } if (o.length === 3) break; }
  return { t, w, o: sh([w, ...o]) };
}
function toneQ(w) {
  const right = tonesOf(w.z), n = right.length, key = a => a.join('-');
  const seen = new Set([key(right)]), o = [right];
  let guard = 0;
  while (o.length < 4 && guard++ < 200) {
    let a;
    if (n === 1) a = [[1, 2, 3, 4, 5][guard % 5]];
    else { a = right.slice(); const k = Math.random() * n | 0; a[k] = 1 + (Math.random() * 4 | 0); if (Math.random() < .4) { const j = Math.random() * n | 0; a[j] = 1 + (Math.random() * 4 | 0); } }
    if (n === 1 && a[0] === 5 && right[0] !== 5) continue;
    if (!seen.has(key(a))) { seen.add(key(a)); o.push(a); }
  }
  return { t: 'tone', w, right, o: sh(o) };
}
function clozeQ(s, pool, prefer = []) {
  const cand = s.all.map((t, k) => ({ t, k })).filter(x => !x.t.punct && x.t.id);
  if (!cand.length) return null;
  const pref = cand.filter(x => prefer.some(w => w.id === x.t.id));
  const { t, k } = pick(pref.length ? pref : cand);
  const q = mcq(t, 'fr2hz', pool);
  return { ...q, t: 'cloze', s, k };
}
function writeQ(w) {
  const chars = [...w.h].map((c, i) => ({ c, i })).filter(x => C.strokes[x.c]);
  const { c, i } = pick(chars);
  return { t: 'write', w, ch: c, ci: i };
}
function dlgQ(d) {
  // pour chaque réplique de B : la bonne + 2 répliques d'autres dialogues (de préférence connues)
  const others = sh(U.flatMap(u => u.dialogue ? u.dialogue.lines : []).filter(l => !d.lines.some(x => x.text === l.text)));
  const choices = d.lines.map(l => {
    if (l.who !== 'B') return null;
    const seen = new Set([l.text]), o = [l];
    for (const x of others) { if (!seen.has(x.text)) { seen.add(x.text); o.push(x); } if (o.length === 3) break; }
    return sh(o);
  });
  return { t: 'dlg', d, choices, step: 0, miss: 0 };
}

/** Phrases d'une unité réparties dans la première leçon où tous leurs mots sont connus. */
function sentencesFor(u, li) {
  const ui = U.indexOf(u);
  const known = w => w.unit < ui || (w.unit === ui && w.lesson <= li);
  const first = s => { let m = 0; s.tok.forEach(t => { if (t.unit === ui) m = Math.max(m, t.lesson); }); return m; };
  return u.sentences.filter(s => s.tok.every(t => t.id && known(t)) && first(s) === li);
}

function buildLesson(u, li) {
  const words = u.lessons[li], pool = U.slice(0, U.indexOf(u)).flatMap(x => x.words).concat(u.lessons.slice(0, li + 1).flat());
  const local = u.lessons.slice(0, li + 1).flat();
  const q = [];
  if (li === 0 && u.grammar.length) q.push({ t: 'gram', g: u.grammar });
  words.forEach((w, k) => { q.push({ t: 'intro', w }); q.push(mcq(w, TYPES[k % 4], local)); });
  const practice = [];
  let pp = sh(words).slice(0, 4);
  if (pp.length < 4) pp = pp.concat(sh(local.filter(x => !pp.includes(x))).slice(0, 4 - pp.length));
  if (pp.length >= 3) practice.push({ t: 'pairs', ws: pp });
  const ty = sh(words).find(canType); if (ty) practice.push({ t: 'type', w: ty });
  const to = sh(words).find(canTone); if (to) practice.push(toneQ(to));
  const wr = sh(words).sort((a, b) => a.h.length - b.h.length).find(canWrite); if (wr) practice.push(writeQ(wr));
  sh(words).slice(0, 2).forEach(w => practice.push(mcq(w, TYPES[1 + (Math.random() * 3 | 0)], local)));
  q.push(...sh(practice));
  const sents = sentencesFor(u, li);
  sents.forEach(s => q.push({ t: 'sent', s }));
  if (sents.length) { const c = clozeQ(pick(sents), pool, words); if (c) q.push(c); }
  if (li === u.lessons.length - 1 && u.dialogue) q.push(dlgQ(u.dialogue));
  return q;
}

/** Séance de révision : un exercice varié par mot, des paires, une écriture, une phrase. */
function buildReview(words, opts = {}) {
  const lw = learned(), pool = lw.length >= 8 ? lw : WL;
  const q = [];
  words.forEach(w => {
    const kinds = ['hz2fr', 'listen', 'fr2hz', 'zy'];
    if (canType(w)) kinds.push('type', 'type');
    if (canTone(w)) kinds.push('tone');
    const k = pick(kinds);
    q.push(k === 'type' ? { t: 'type', w } : k === 'tone' ? toneQ(w) : mcq(w, k, pool));
  });
  if (words.length >= 4) q.splice(Math.min(3, q.length), 0, { t: 'pairs', ws: sh(words).slice(0, 4) });
  const wr = sh(words).find(canWrite); if (wr) q.push(writeQ(wr));
  const ids = new Set(Object.keys(S.cards));
  const sents = sh(U.flatMap(u => u.sentences).filter(s => s.tok.every(t => ids.has(t.id))));
  if (sents[0]) q.push({ t: 'sent', s: sents[0] });
  if (sents[1]) { const c = clozeQ(sents[1], pool, words); if (c) q.push(c); }
  if (opts.dialogue) q.push(dlgQ(opts.dialogue));
  return q;
}

/* ---------- démarrage des séances ---------- */
function startUnit(i) {
  const u = U[i], n = nDone(u);
  if (n < u.lessons.length) {
    const li = u.lessons.findIndex(l => !lessonDone(l));
    start(buildLesson(u, li), { kind: 'lesson', words: u.lessons[li], title: u.title });
  } else start(buildReview(sh(u.words).slice(0, 6), { dialogue: u.dialogue }), { kind: 'review', title: u.title });
}
function review() {
  const lw = learned(); if (lw.length < 4) { toast("Terminez d'abord une leçon pour débloquer la révision."); return; }
  const due = dueList(S.cards, today()).map(id => C.byId[id]).filter(Boolean);
  let ws = due.slice(0, 12);
  if (ws.length < 6) {
    // pas assez de mots dus : on complète avec les plus fragiles (sans fausser leurs intervalles)
    const extra = lw.filter(w => !ws.includes(w)).sort((a, b) => S.cards[a.id].iv - S.cards[b.id].iv || S.cards[a.id].ef - S.cards[b.id].ef);
    ws = ws.concat(sh(extra.slice(0, 12)).slice(0, 6 - ws.length));
  }
  start(buildReview(sh(ws)), { kind: 'review', title: 'Révision' });
}
function toneTraining() {
  const lw = learned().filter(canTone);
  const pool = lw.length >= 6 ? sh(lw).slice(0, 6).concat(sh(toneDrill).slice(0, 4)) : sh(toneDrill).slice(0, 10);
  start(sh(pool).map(toneQ), { kind: 'tones', title: 'Tons' });
}

/* ---------- déroulement ---------- */
let Q = [], qi = 0, cur = null, sel = null, checked = false, ok = 0, tot = 0, M = {}, pk = { L: null, R: null }, miss = 0, R = {}, writer = null;
const ex = $('#ex'), go = $('#go'), fb = $('#fb'), msg = $('#msg');
const SCORED = new Set(['hz2fr', 'listen', 'fr2hz', 'zy', 'pairs', 'sent', 'type', 'tone', 'cloze', 'dlg']);

/** Résultat d'un mot dans la séance (pour la révision espacée). */
function mark(w, good) { if (!w || !w.id || !C.byId[w.id]) return; const r = R[w.id] || (R[w.id] = { ok: 0, bad: 0 }); good ? r.ok++ : r.bad++; }

function start(q, meta) {
  Q = q; qi = 0; ok = 0; R = {}; M = meta;
  tot = q.filter(s => SCORED.has(s.t)).length;
  $('#L').hidden = false; document.body.style.overflow = 'hidden'; show();
}
function close() { $('#L').hidden = true; document.body.style.overflow = ''; cur = null; writer = null; if (hasTTS) try { speechSynthesis.cancel(); } catch (e) {} }

function opts(lab, cls = '') { return `<div class="opts ${cls}">${cur.o.map((x, k) => `<button class="opt" data-k="${k}">${lab(x)}</button>`).join('')}</div>`; }
const TONE_NAME = { 1: '1er', 2: '2e', 3: '3e', 4: '4e', 5: 'neutre' };
const TONE_PATH = { 1: 'M4 6H28', 2: 'M4 22L28 5', 3: 'M4 14Q14 30 28 20', 4: 'M4 5L28 26', 5: '' };
const toneIcon = t => `<span class="ti"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">${t === 5 ? '<circle cx="16" cy="18" r="4" fill="currentColor"/>' : `<path d="${TONE_PATH[t]}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/>`}</svg><small>${TONE_NAME[t]}</small></span>`;

function gramHtml(g) {
  return `<p class="lab">Point de grammaire</p><div class="gram">${g.map(x => `<article><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p>${(x.examples || []).map(([zh, fr]) => `<div class="ex"><b lang="zh-Hant-TW">${esc(zh)}</b><button class="say round" data-say="${esc(zh)}" aria-label="Écouter">${spk}</button><span>${esc(fr)}</span></div>`).join('')}</article>`).join('')}</div>`;
}

function show() {
  cur = Q[qi]; sel = null; checked = false; writer = null; fb.className = ''; msg.innerHTML = ''; go.disabled = true; go.hidden = false; go.textContent = 'Vérifier';
  $('#pb').style.width = (qi / Q.length * 100) + '%';
  const w = cur.w; let h = '';
  switch (cur.t) {
    case 'gram': h = gramHtml(cur.g); go.disabled = false; go.textContent = 'Continuer'; break;
    case 'intro': h = `<p class="lab">Nouveau mot</p><div class="card">${W(w, { big: 1 })}<p class="fr">${esc(w.f)}</p>${w.n ? `<p class="note">${esc(w.n)}</p>` : ''}<button class="say" data-say="${w.h}">${spk} Écouter</button></div>`; go.disabled = false; go.textContent = 'Continuer'; break;
    case 'hz2fr': h = `<h2 class="pr">Que veut dire ce mot ?</h2><div class="q">${W(w, { big: 1 })}<button class="say round" data-say="${w.h}" aria-label="Écouter">${spk}</button></div>${opts(x => esc(x.f))}`; break;
    case 'listen': h = `<h2 class="pr">Écoutez, puis choisissez le bon mot</h2><button class="say huge" data-say="${w.h}" aria-label="Réécouter">${spk}</button>${opts(x => W(x, { nop: 1 }))}`; break;
    case 'fr2hz': h = `<h2 class="pr">Comment dit-on « ${esc(w.f)} » ?</h2>${opts(x => W(x, { nop: 1 }))}`; break;
    case 'zy': h = `<h2 class="pr">Quel est le bon zhuyin ?</h2><div class="q">${W(w, { big: 1, noz: 1, nop: 1 })}<button class="say round" data-say="${w.h}" aria-label="Écouter">${spk}</button></div>${opts(x => `<span class="zyo">${x.z}</span>`)}`; break;
    case 'pairs':
      pk = { L: null, R: null }; miss = 0; cur.bad = new Set(); go.hidden = true;
      h = `<h2 class="pr">Associez les paires</h2><div class="pg"><div class="pc">${sh(cur.ws).map(x => `<button class="opt" data-p="L" data-h="${x.id}" data-c="${x.h}">${W(x, { nop: 1 })}</button>`).join('')}</div><div class="pc">${sh(cur.ws).map(x => `<button class="opt" data-p="R" data-h="${x.id}">${esc(x.f)}</button>`).join('')}</div></div>`;
      break;
    case 'sent': {
      const s = cur.s;
      if (!cur.bank) { const hs = s.tok.map(t => t.h); const ds = sh(WL.filter(x => !hs.includes(x.h) && x.h.length <= 3)).slice(0, 2); cur.bank = sh([...s.tok, ...ds]); }
      cur.a = []; h = `<h2 class="pr">Traduisez : « ${esc(s.f)} »</h2><div id="ans"></div><div id="bank"></div>`;
      break;
    }
    case 'type':
      cur.in = '';
      h = `<h2 class="pr">Écrivez le zhuyin</h2><div class="q">${W(w, { big: 1, noz: 1, nop: 1 })}<button class="say round" data-say="${w.h}" aria-label="Écouter">${spk}</button></div><p class="hint">« ${esc(w.f)} » · ${nSyl(w)} syllabe${nSyl(w) > 1 ? 's' : ''}</p><div class="zin" id="zin" aria-live="polite"></div>${keyboardHtml()}`;
      break;
    case 'tone':
      h = `<h2 class="pr">Quels tons entendez-vous ?</h2><div class="q">${W(w, { big: 1, noz: 1, nop: 1 })}<button class="say round" data-say="${w.h}" aria-label="Écouter">${spk}</button></div>${opts(a => `<span class="tones-o">${a.map(toneIcon).join('')}</span>`)}`;
      break;
    case 'cloze': {
      const parts = cur.s.all.map((t, k) => k === cur.k ? `<span class="blank" aria-label="mot manquant">？</span>` : t.punct ? `<span class="pu">${t.h}</span>` : W(t, { nop: 1 }));
      h = `<h2 class="pr">Complétez la phrase</h2><div class="cz"><span class="line">${parts.join('')}</span><p class="hint">« ${esc(cur.s.f)} »</p></div>${opts(x => W(x, { nop: 1 }))}`;
      break;
    }
    case 'write': {
      const word = [...w.h].map((c, i) => i === cur.ci ? `<b class="hl">${c}</b>` : c).join('');
      h = `<h2 class="pr">Écrivez le caractère</h2><p class="hint"><span lang="zh-Hant-TW" class="wctx">${word}</span> ${w.z ? `· ${w.z.split(/\s+/)[cur.ci] || ''}` : ''} · « ${esc(w.f)} »</p><div class="hw-wrap"><div id="hw" class="hw"></div></div><div class="hw-tools"><button class="say" id="demo">Voir l’ordre des traits</button></div><p class="note">Tracez les traits dans l’ordre avec le doigt ou la souris. Un indice apparaît après deux erreurs.</p>`;
      go.disabled = false; go.textContent = 'Passer';
      break;
    }
    case 'dlg': return showDlg();
  }
  ex.innerHTML = h; ex.scrollTop = 0;
  if (cur.t === 'sent') rs();
  if (cur.t === 'type') renderZin();
  if (cur.t === 'write') startWrite();
  if (S.set.auto && w && (cur.t === 'intro' || cur.t === 'listen' || cur.t === 'hz2fr' || cur.t === 'tone')) say(w.h);
}

function startWrite() {
  const el = $('#hw'), w = cur.w, me = cur;
  writeQuiz(el, cur.ch, ({ mistakes }) => {
    if (cur !== me) return;
    checked = true; fb.className = 'ok';
    msg.innerHTML = mistakes ? `<b>Caractère terminé</b> (${mistakes} erreur${mistakes > 1 ? 's' : ''}).` : '<b>Parfait, sans erreur !</b>';
    say(cur.ch); go.disabled = false; go.textContent = 'Continuer';
    if (mistakes <= 2) mark(w, true);
  }).then(x => { writer = x; }).catch(() => { ex.querySelector('.hw-wrap').innerHTML = '<p class="note">Exercice d’écriture indisponible (fichier manquant).</p>'; });
}

/* --- mini-dialogue --- */
function bubble(l, d) { return `<div class="bub ${l.who}"><span class="who">${l.who === 'A' ? 'A' : 'Vous'}</span><div><button class="say-l" data-say="${esc(l.text)}" data-v="${l.who}" aria-label="Écouter">${line(l.all)}</button><small>${esc(l.f)}</small></div></div>`; }
function showDlg() {
  const d = cur.d, i = cur.step, l = d.lines[i];
  sel = null; checked = false; fb.className = ''; msg.innerHTML = '';
  $('#pb').style.width = ((qi + i / d.lines.length) / Q.length * 100) + '%';
  let h = `<p class="lab">Mini-dialogue · ${esc(d.context)}</p><div class="chat">${d.lines.slice(0, i).map(x => bubble(x, d)).join('')}`;
  if (l.who === 'A') {
    h += bubble(l, d) + '</div>'; checked = true; go.disabled = false; go.textContent = 'Continuer';
    ex.innerHTML = h; say(l.text);
  } else {
    cur.o = cur.choices[i];
    h += `</div><h2 class="pr small">Que répondez-vous ?</h2>${opts(x => `${line(x.all)}<small class="opt-fr">${esc(x.f)}</small>`, 'one')}`;
    go.disabled = true; go.textContent = 'Vérifier'; ex.innerHTML = h;
  }
  ex.scrollTop = ex.scrollHeight;
}
function nextDlg() {
  cur.step++;
  if (cur.step < cur.d.lines.length) return showDlg();
  if (!cur.miss) ok++;
  next();
}

/* --- phrases à construire --- */
function rs() {
  $('#ans').innerHTML = cur.a.map((k, j) => `<button class="tile" data-a="${j}">${W(cur.bank[k], { nop: 1 })}</button>`).join('');
  $('#bank').innerHTML = cur.bank.map((t, k) => `<button class="tile${cur.a.includes(k) ? ' used' : ''}" data-b="${k}">${W(t, { nop: 1 })}</button>`).join('');
  go.disabled = !cur.a.length;
}
function renderZin() {
  const z = $('#zin'); if (!z) return;
  z.innerHTML = cur.in ? `<span class="zyo">${esc(cur.in)}</span><i class="caret"></i>` : '<span class="ph-in">Touchez les symboles ci-dessous</span><i class="caret"></i>';
  go.disabled = !cur.in.trim();
}

ex.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !cur) return;
  if (b.dataset.say) { say(b.dataset.say, { voice: b.dataset.v }); return; }
  if (b.id === 'demo') { if (writer) writer.demo(); return; }
  if (checked) return;
  if (b.dataset.z !== undefined && cur.t === 'type') { cur.in = applyKey(cur.in, b.dataset.z); renderZin(); return; }
  if (b.dataset.k !== undefined) {
    sel = +b.dataset.k; ex.querySelectorAll('.opt').forEach(o => o.classList.toggle('on', o === b)); go.disabled = false;
    if (cur.t === 'listen' || cur.t === 'fr2hz' || cur.t === 'cloze') say(cur.o[sel].h);
    if (cur.t === 'dlg') say(cur.o[sel].text, { voice: 'B' });
    return;
  }
  if (b.dataset.p) {
    const s = b.dataset.p; ex.querySelectorAll(`[data-p="${s}"]`).forEach(o => o.classList.remove('on')); b.classList.add('on'); pk[s] = b; if (s === 'L') say(b.dataset.c);
    if (pk.L && pk.R) {
      const a = pk.L, c = pk.R; a.classList.remove('on'); c.classList.remove('on');
      if (a.dataset.h === c.dataset.h) { a.classList.add('gone'); c.classList.add('gone'); }
      else { miss++; cur.bad.add(a.dataset.h); a.classList.add('no'); c.classList.add('no'); setTimeout(() => { a.classList.remove('no'); c.classList.remove('no'); }, 450); }
      pk = { L: null, R: null };
      if (ex.querySelectorAll('.opt:not(.gone)').length === 0) {
        checked = true; if (!miss) ok++;
        cur.ws.forEach(w => mark(w, !cur.bad.has(w.id)));
        fb.className = 'ok'; msg.innerHTML = miss ? '<b>Toutes les paires trouvées !</b>' : '<b>Parfait, sans erreur !</b>'; go.hidden = false; go.disabled = false; go.textContent = 'Continuer';
      }
    }
    return;
  }
  if (b.dataset.b !== undefined) { const k = +b.dataset.b; if (!cur.a.includes(k)) { cur.a.push(k); say(cur.bank[k].h); rs(); } return; }
  if (b.dataset.a !== undefined) { cur.a.splice(+b.dataset.a, 1); rs(); return; }
});

const wordAns = w => `<span lang="zh-Hant-TW">${w.h}</span> · ${w.z}${S.set.py ? ' · ' + w.p : ''} — ${esc(w.f)}`;
function check() {
  let good, ans;
  const w = cur.w;
  if (cur.t === 'sent') {
    const s = cur.s;
    good = cur.a.map(k => cur.bank[k].h).join('') === s.tok.map(t => t.h).join('');
    ans = `<span lang="zh-Hant-TW">${s.text}</span> <span class="note">(${s.tok.map(t => S.set.py ? t.p : t.z).join(' ')})</span>`; say(s.text);
    if (good) s.tok.forEach(t => mark(t, true));
  } else if (cur.t === 'type') {
    const alt = w.z.trim().split(/\s+/).map(x => x.startsWith('˙') ? x.slice(1) + '˙' : x).join('');
    const v = normZhuyin(cur.in);
    good = v === normZhuyin(w.z) || v === normZhuyin(alt);
    ans = wordAns(w); say(w.h); mark(w, good);
    $('#zin').classList.add(good ? 'good' : 'bad');
  } else if (cur.t === 'dlg') {
    if (sel === null) return;
    const l = cur.d.lines[cur.step]; good = cur.o[sel] === l;
    ex.querySelectorAll('.opt').forEach((o, k) => { if (cur.o[k] === l) o.classList.add('good'); else if (k === sel) o.classList.add('bad'); });
    if (!good) cur.miss++;
    ans = `<span lang="zh-Hant-TW">${l.text}</span> — ${esc(l.f)}`; say(l.text, { voice: 'B' });
  } else {
    if (sel === null) return;
    if (cur.t === 'tone') {
      good = cur.o[sel].join() === cur.right.join();
      ex.querySelectorAll('.opt').forEach((o, k) => { if (cur.o[k].join() === cur.right.join()) o.classList.add('good'); else if (k === sel) o.classList.add('bad'); });
      ans = `${wordAns(w)} <span class="note">(${cur.right.map(t => TONE_NAME[t]).join(' + ')} ton)</span>`;
    } else {
      good = cur.o[sel].h === w.h;
      ex.querySelectorAll('.opt').forEach((o, k) => { if (cur.o[k].h === w.h) o.classList.add('good'); else if (k === sel) o.classList.add('bad'); });
      ans = cur.t === 'cloze' ? `<span lang="zh-Hant-TW">${cur.s.text}</span> — ${esc(cur.s.f)}` : wordAns(w);
    }
    say(cur.t === 'cloze' ? cur.s.text : w.h); mark(w, good);
  }
  checked = true;
  if (good) { if (!cur.again && cur.t !== 'dlg') ok++; fb.className = 'ok'; msg.innerHTML = '<b>Bravo !</b> ' + ans; }
  else {
    fb.className = 'bad'; msg.innerHTML = '<b>Bonne réponse :</b> ' + ans;
    // l'exercice raté revient en fin de séance (sauf dialogue)
    if (!cur.again && cur.t !== 'dlg') Q.push({ ...cur, again: true, bank: undefined, o: cur.o ? sh(cur.o) : undefined });
  }
  go.textContent = 'Continuer'; go.disabled = false;
}

function next() { qi++; qi < Q.length ? show() : finish(); }

function finish() {
  const t = today(), y = addDays(t, -1);
  // révision espacée : nouvelles fiches pour les mots appris, mise à jour des autres
  (M.words || []).forEach(w => { if (!S.cards[w.id]) S.cards[w.id] = newCard(t); });
  for (const [id, r] of Object.entries(R)) {
    if (!S.cards[id]) continue;
    const fresh = S.cards[id].added === t && S.cards[id].reps === 0 && S.cards[id].due > t;
    S.cards[id] = fresh ? { ...S.cards[id], ok: S.cards[id].ok + r.ok, ko: S.cards[id].ko + r.bad } : update(S.cards[id], r, t);
  }
  const perfect = ok >= tot, gain = (M.kind === 'lesson' ? 10 : M.kind === 'tones' ? 5 : 8) + (perfect ? 5 : 0);
  S.xp += gain;
  if (S.last !== t) { S.streak = S.last === y ? S.streak + 1 : 1; S.last = t; }
  S.best = Math.max(S.best || 0, S.streak);
  const d = S.days[t] || (S.days[t] = { xp: 0, lessons: 0, reviews: 0 });
  const before = d.xp;
  d.xp += gain; M.kind === 'lesson' ? d.lessons++ : d.reviews++;
  save(S);
  const g = S.set.goal, reached = before < g && d.xp >= g;
  cur = { t: 'done' }; $('#pb').style.width = '100%'; fb.className = ''; msg.innerHTML = '';
  ex.innerHTML = `<div class="end">${lan('done', '讚')}<h2>${M.kind === 'lesson' ? 'Leçon terminée !' : 'Séance terminée !'}</h2><p><span lang="zh-Hant-TW">讚</span> zàn : « génial ! », très utilisé à Taïwan.</p>${reached ? '<p class="goal-ok">🏮 Objectif du jour atteint !</p>' : ''}<div class="res"><div><b>+${gain}</b>XP</div><div><b>${tot ? Math.round(Math.min(ok, tot) / tot * 100) : 100} %</b>de réussite</div><div><b>${S.streak}</b>jour${S.streak > 1 ? 's' : ''} de série</div></div></div>`;
  go.disabled = false; go.hidden = false; go.textContent = 'Terminer'; renderHome();
}

go.addEventListener('click', () => {
  if (!cur) return;
  if (cur.t === 'done') { close(); return; }
  if (cur.t === 'dlg') { if (checked) nextDlg(); else check(); return; }
  if (cur.t === 'intro' || cur.t === 'gram' || cur.t === 'write' || checked) { next(); return; }
  check();
});
$('#x').addEventListener('click', close);
document.addEventListener('keydown', e => {
  if ($('#L').hidden) return;
  if (e.key === 'Escape') { close(); return; }
  if (e.key === 'Enter' && !go.disabled && !go.hidden) { e.preventDefault(); go.click(); return; }
  if (cur && cur.t === 'type' && !checked && e.key === 'Backspace') { e.preventDefault(); cur.in = applyKey(cur.in, '⌫'); renderZin(); return; }
  if (/^[1-4]$/.test(e.key) && cur && cur.o && !checked) { const b = ex.querySelectorAll('.opt')[+e.key - 1]; if (b) b.click(); }
});

/* ---------- réglages, export, import ---------- */
function bind() {
  $('#path').addEventListener('click', e => { const b = e.target.closest('.node'); if (!b) return; const i = +b.dataset.u; if (!unlocked(i)) { toast("Terminez l'unité précédente pour ouvrir celle-ci."); return; } startUnit(i); });
  $('#cont').addEventListener('click', () => { const i = U.findIndex((u, k) => unlocked(k) && nDone(u) < u.lessons.length); i < 0 ? review() : startUnit(i); });
  $('#rev').addEventListener('click', review);
  $('#today').addEventListener('click', e => { if (e.target.closest('#due')) review(); });
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
    ['path', 'abc', 'stats', 'set'].forEach(v => { $('#v-' + v).hidden = v !== b.dataset.v; });
    if (b.dataset.v === 'stats') renderStatsView();
  });
  $('#abc').addEventListener('click', e => { if (e.target.closest('#tdrill')) return toneTraining(); const b = e.target.closest('[data-c]'); if (b) say(b.dataset.c); });
  $('#stats').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) say(b.dataset.c); });
  [['zy', '#s-zy'], ['py', '#s-py'], ['auto', '#s-au'], ['write', '#s-wr']].forEach(([k, id]) => { const el = $(id); el.checked = !!S.set[k]; el.addEventListener('change', () => { S.set[k] = el.checked; save(S); renderAbc(); }); });
  const goal = $('#s-goal'); goal.value = String(S.set.goal);
  goal.addEventListener('change', () => { S.set.goal = +goal.value; save(S); renderHome(); });

  $('#exp').addEventListener('click', () => {
    const blob = new Blob([exportData(S)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `lanterne-progression-${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Progression exportée.');
  });
  $('#imp').addEventListener('click', () => $('#impf').click());
  $('#impf').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const N = importData(await f.text(), C);
      if (!confirm(`Remplacer votre progression actuelle (${S.xp} XP, ${Object.keys(S.cards).length} mots) par celle du fichier (${N.xp} XP, ${Object.keys(N.cards).length} mots) ?`)) return;
      S = N; save(S); syncSettings(); renderHome(); renderAbc(); toast('Progression importée.');
    } catch (err) { toast(err.message); }
  });
  const rst = $('#rst');
  rst.addEventListener('click', () => {
    if (!rst.dataset.c) { rst.dataset.c = '1'; rst.textContent = 'Confirmer : tout effacer'; setTimeout(() => { delete rst.dataset.c; rst.textContent = 'Remettre ma progression à zéro'; }, 4000); return; }
    const set = S.set; S = defaults(); S.set = set; save(S); delete rst.dataset.c; rst.textContent = 'Remettre ma progression à zéro'; renderHome(); toast('Progression remise à zéro.');
  });
}
function syncSettings() { [['zy', '#s-zy'], ['py', '#s-py'], ['auto', '#s-au'], ['write', '#s-wr']].forEach(([k, id]) => { $(id).checked = !!S.set[k]; }); $('#s-goal').value = String(S.set.goal); }

async function init() {
  try {
    C = await loadContent();
  } catch (e) {
    $('#path').innerHTML = `<p class="loading">Impossible de charger les leçons. Ouvrez l'appli via un petit serveur local (voir README), pas en double-cliquant sur le fichier.</p>`;
    console.error(e); return;
  }
  U = C.units; WL = C.words; S = load(C);
  bind(); renderHome(); renderAbc(); voiceInfo();
  // retour sur l'onglet : la date a pu changer (série, révisions du jour)
  document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#L').hidden) renderHome(); });
}
init();
