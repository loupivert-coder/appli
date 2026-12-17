// Clavier zhuyin à l'écran, rangé dans l'ordre d'apprentissage (initiales, médianes, finales, tons).
const ROWS = [
  ['Initiales', 'ㄅㄆㄇㄈㄉㄊㄋㄌㄍㄎㄏㄐㄑㄒㄓㄔㄕㄖㄗㄘㄙ'],
  ['Médianes', 'ㄧㄨㄩ'],
  ['Finales', 'ㄚㄛㄜㄝㄞㄟㄠㄡㄢㄣㄤㄥㄦ']
];
const TONES = [['ˊ', '2e ton'], ['ˇ', '3e ton'], ['ˋ', '4e ton'], ['˙', 'ton neutre']];

export function keyboardHtml() {
  return `<div class="kb" role="group" aria-label="Clavier zhuyin">${ROWS.map(([lab, keys]) =>
    `<div class="kb-row" aria-label="${lab}">${[...keys].map(k => `<button class="key" data-z="${k}">${k}</button>`).join('')}</div>`).join('')}
    <div class="kb-row kb-tones">${TONES.map(([k, lab]) => `<button class="key tone-key" data-z="${k}" aria-label="${lab}">${k}</button>`).join('')}
    <button class="key wide" data-z=" " aria-label="Espace">espace</button><button class="key wide" data-z="⌫" aria-label="Effacer">⌫</button></div></div>`;
}

/** Applique une touche au texte saisi. */
export function applyKey(text, k) {
  if (k === '⌫') return [...text].slice(0, -1).join('');
  if (k === ' ' && (!text || text.endsWith(' '))) return text;
  return text + k;
}
