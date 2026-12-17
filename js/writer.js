// Exercice d'écriture avec hanzi-writer (chargé seulement quand on en a besoin).
let loading = null;
function lib() {
  if (window.HanziWriter) return Promise.resolve(window.HanziWriter);
  if (!loading) loading = new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = 'vendor/hanzi-writer.min.js';
    s.onload = () => ok(window.HanziWriter);
    s.onerror = () => { loading = null; ko(new Error('hanzi-writer introuvable')); };
    document.head.appendChild(s);
  });
  return loading;
}

const cache = {};
function loadChar(ch, done, fail) {
  if (cache[ch]) return done(cache[ch]);
  fetch(`data/strokes/${encodeURIComponent(ch)}.json`)
    .then(r => { if (!r.ok) throw new Error(ch); return r.json(); })
    .then(d => { cache[ch] = d; done(d); }, fail);
}

/** Couleur calculée d'une variable CSS (hanzi-writer n'accepte pas var(--x)). */
function cssColor(el, v) {
  const p = document.createElement('span');
  p.style.color = `var(${v})`; el.appendChild(p);
  const c = getComputedStyle(p).color; p.remove();
  return c;
}

/**
 * Lance un quiz d'écriture dans el.
 * onDone({ mistakes, strokes }) est appelé quand le caractère est terminé.
 */
export async function writeQuiz(el, ch, onDone) {
  const HW = await lib();
  const size = Math.min(280, el.clientWidth || 280);
  const w = HW.create(el, ch, {
    width: size, height: size, padding: 12,
    showCharacter: false, showOutline: true, showHintAfterMisses: 2,
    strokeColor: cssColor(el, '--ink'), outlineColor: cssColor(el, '--line'),
    drawingColor: cssColor(el, '--jade'), highlightColor: cssColor(el, '--gold'),
    radicalColor: null, drawingWidth: 18, strokeAnimationSpeed: 1.2, delayBetweenStrokes: 250,
    charDataLoader: loadChar
  });
  const quiz = () => w.quiz({ onComplete: s => onDone({ mistakes: s.totalMistakes }) });
  quiz();
  return {
    demo() { w.cancelQuiz(); w.hideCharacter(); w.animateCharacter({ onComplete: () => { w.hideCharacter(); quiz(); } }); }
  };
}
