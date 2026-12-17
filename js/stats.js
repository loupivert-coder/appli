// Écran « Statistiques ».
import { dayKey, addDays, isMastered, dueList } from './srs.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const label = k => { const [y, m, d] = k.split('-').map(Number); const t = new Date(y, m - 1, d); return `${JOURS[t.getDay()]} ${d}/${m}`; };

export function renderStats(el, S, C, { lessonDone }) {
  const today = dayKey();
  const cards = Object.entries(S.cards);
  const learned = cards.length, mastered = cards.filter(([, c]) => isMastered(c)).length;
  const due = dueList(S.cards, today).length;
  const ok = cards.reduce((a, [, c]) => a + c.ok, 0), ko = cards.reduce((a, [, c]) => a + c.ko, 0);
  const acc = ok + ko ? Math.round(ok / (ok + ko) * 100) + ' %' : '—';
  const streakNow = (S.last === today || S.last === addDays(today, -1)) ? S.streak : 0;

  // 14 derniers jours
  const days = [...Array(14)].map((_, i) => addDays(today, i - 13)).map(k => ({ k, xp: (S.days[k] || {}).xp || 0, d: S.days[k] || {} }));
  const goal = S.set.goal || 30;
  const max = Math.max(goal, ...days.map(d => d.xp)) * 1.1;
  const H = 160;
  const bars = days.map((d, i) => {
    const h = d.xp ? Math.max(4, d.xp / max * H) : 0;
    const tip = `${label(d.k)} : ${d.xp} XP${d.d.lessons ? ` · ${d.d.lessons} leçon${d.d.lessons > 1 ? 's' : ''}` : ''}${d.d.reviews ? ` · ${d.d.reviews} révision${d.d.reviews > 1 ? 's' : ''}` : ''}`;
    return `<div class="col${d.k === today ? ' now' : ''}" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}"><i style="height:${h}px"></i><span>${i % 2 === 1 || d.k === today ? label(d.k).split(' ')[1] : ''}</span></div>`;
  }).join('');

  const units = C.units.map(u => {
    const n = u.lessons.filter(lessonDone).length, L = u.lessons.length;
    return `<li><span lang="zh-Hant-TW" class="ui">${u.icon}</span><span class="un">${esc(u.title)}</span><span class="meter" role="img" aria-label="${n} leçon(s) sur ${L}"><i style="width:${n / L * 100}%"></i></span><span class="uc">${n}/${L}</span></li>`;
  }).join('');

  const hard = cards.filter(([, c]) => c.lapses > 0 || c.ko > 0).sort(([, a], [, b]) => (b.lapses * 3 + b.ko) - (a.lapses * 3 + a.ko)).slice(0, 8)
    .map(([id]) => C.byId[id]).filter(Boolean);

  el.innerHTML = `
  <h2>Statistiques</h2>
  <div class="tiles">
    <div><b>${S.xp}</b><span>XP au total</span></div>
    <div><b>${streakNow}</b><span>jours de série</span></div>
    <div><b>${S.best || streakNow}</b><span>meilleure série</span></div>
    <div><b>${learned}</b><span>mots appris sur ${C.words.length}</span></div>
    <div><b>${mastered}</b><span>mots maîtrisés</span></div>
    <div><b>${due}</b><span>à revoir aujourd'hui</span></div>
    <div><b>${acc}</b><span>de bonnes réponses</span></div>
  </div>
  <h3>XP des 14 derniers jours</h3>
  <p class="note">Ligne pointillée : votre objectif quotidien (${goal} XP).</p>
  <div class="chart" style="--h:${H}px">
    <div class="goal-line" style="bottom:${goal / max * H + 22}px" aria-hidden="true"></div>
    ${bars}
    <div class="tip" hidden></div>
  </div>
  <details class="tbl"><summary>Voir en tableau</summary><table><thead><tr><th>Jour</th><th>XP</th><th>Leçons</th><th>Révisions</th></tr></thead><tbody>
    ${days.map(d => `<tr><td>${label(d.k)}</td><td>${d.xp}</td><td>${d.d.lessons || 0}</td><td>${d.d.reviews || 0}</td></tr>`).join('')}
  </tbody></table></details>
  <h3>Progression par unité</h3>
  <ul class="units">${units}</ul>
  <h3>Mots à travailler</h3>
  ${hard.length ? `<ul class="hard">${hard.map(w => `<li><button class="say-w" data-c="${esc(w.h)}"><b lang="zh-Hant-TW">${esc(w.h)}</b><small>${esc(w.z)}${S.set && S.set.py && w.p ? ' · ' + esc(w.p) : ''}</small></button><span>${esc(w.f)}</span></li>`).join('')}</ul>` : '<p class="note">Aucun mot difficile pour l’instant.</p>'}`;

  const chart = el.querySelector('.chart'), tip = chart.querySelector('.tip');
  const showTip = c => {
    tip.textContent = c.dataset.tip; tip.hidden = false;
    const r = c.getBoundingClientRect(), p = chart.getBoundingClientRect(), half = tip.offsetWidth / 2;
    tip.style.left = Math.min(Math.max(r.left - p.left + r.width / 2, half), p.width - half) + 'px';
  };
  chart.querySelectorAll('.col').forEach(c => {
    c.addEventListener('mouseenter', () => showTip(c)); c.addEventListener('focus', () => showTip(c));
    c.addEventListener('mouseleave', () => { tip.hidden = true; }); c.addEventListener('blur', () => { tip.hidden = true; });
  });
}
