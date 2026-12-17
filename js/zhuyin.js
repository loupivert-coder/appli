// Conversion zhuyin (bopomofo) -> pinyin, partagée par l'appli et par les tests.
// Fonctionne dans le navigateur et dans Node (module ES sans dépendance).

export const INITIALS = {
  'ㄅ': 'b', 'ㄆ': 'p', 'ㄇ': 'm', 'ㄈ': 'f', 'ㄉ': 'd', 'ㄊ': 't', 'ㄋ': 'n', 'ㄌ': 'l',
  'ㄍ': 'g', 'ㄎ': 'k', 'ㄏ': 'h', 'ㄐ': 'j', 'ㄑ': 'q', 'ㄒ': 'x',
  'ㄓ': 'zh', 'ㄔ': 'ch', 'ㄕ': 'sh', 'ㄖ': 'r', 'ㄗ': 'z', 'ㄘ': 'c', 'ㄙ': 's'
};
export const MEDIALS = { 'ㄧ': 'i', 'ㄨ': 'u', 'ㄩ': 'ü' };
export const FINALS = {
  'ㄚ': 'a', 'ㄛ': 'o', 'ㄜ': 'e', 'ㄝ': 'ê', 'ㄞ': 'ai', 'ㄟ': 'ei', 'ㄠ': 'ao', 'ㄡ': 'ou',
  'ㄢ': 'an', 'ㄣ': 'en', 'ㄤ': 'ang', 'ㄥ': 'eng', 'ㄦ': 'er'
};
// Signe de ton -> numéro. Le 1er ton n'a normalement pas de signe (ˉ toléré).
export const TONE_MARKS = { 'ˉ': 1, 'ˊ': 2, 'ˇ': 3, 'ˋ': 4, '˙': 5 };

const TONED = {
  a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', 'ü': 'ǖǘǚǜ', 'ê': 'ê̄ếê̌ề'
};

/** Découpe une syllabe zhuyin en {initial, medial, final, tone}. Lève une erreur si invalide. */
export function parseSyllable(syl) {
  let s = syl.normalize('NFC').trim();
  let tone = 1;
  if (s.startsWith('˙')) { tone = 5; s = s.slice(1); }
  const last = s.slice(-1);
  if (last in TONE_MARKS) {
    if (tone === 5) throw new Error(`deux signes de ton dans « ${syl} »`);
    tone = TONE_MARKS[last]; s = s.slice(0, -1);
  }
  const chars = [...s];
  let i = 0, initial = '', medial = '', final = '';
  if (chars[i] in INITIALS) initial = chars[i++];
  if (chars[i] in MEDIALS) medial = chars[i++];
  if (chars[i] in FINALS) final = chars[i++];
  if (i !== chars.length || (!initial && !medial && !final)) {
    throw new Error(`syllabe zhuyin invalide « ${syl} »`);
  }
  return { initial, medial, final, tone };
}

/** Syllabe pinyin sans ton (ex. ㄐㄩㄢ -> "juan"). */
export function toneless({ initial, medial, final }) {
  const I = INITIALS[initial] || '';
  const F = FINALS[final] || '';
  if (!medial) {
    if (!final) {
      if (/^(zh|ch|sh|r|z|c|s)$/.test(I)) return I + 'i';
      throw new Error('initiale seule impossible');
    }
    if (F === 'ê' && I) throw new Error('ㄝ ne suit pas une initiale sans médiane');
    return I + F;
  }
  if (medial === 'ㄧ') {
    const map = { '': 'i', a: 'ia', o: 'io', 'ê': 'ie', ai: 'iai', ao: 'iao', ou: 'iou', an: 'ian', en: 'in', ang: 'iang', eng: 'ing' };
    let r = map[F];
    if (r === undefined) throw new Error(`ㄧ + ${final} impossible`);
    if (!I) return r === 'i' ? 'yi' : r === 'in' ? 'yin' : r === 'ing' ? 'ying' : 'y' + r.slice(1);
    if (r === 'iou') r = 'iu';
    return I + r;
  }
  if (medial === 'ㄨ') {
    const map = { '': 'u', a: 'ua', o: 'uo', ai: 'uai', ei: 'uei', an: 'uan', en: 'uen', ang: 'uang', eng: 'ueng' };
    let r = map[F];
    if (r === undefined) throw new Error(`ㄨ + ${final} impossible`);
    if (!I) return r === 'u' ? 'wu' : 'w' + r.slice(1);
    if (r === 'uei') r = 'ui';
    else if (r === 'uen') r = 'un';
    else if (r === 'ueng') r = 'ong';
    return I + r;
  }
  // ㄩ
  const map = { '': 'ü', 'ê': 'üe', an: 'üan', en: 'ün', eng: 'iong' };
  let r = map[F];
  if (r === undefined) throw new Error(`ㄩ + ${final} impossible`);
  if (!I) return r === 'iong' ? 'yong' : 'yu' + r.slice(1);
  if (/^[jqx]$/.test(I)) r = r.replace('ü', 'u');
  else if (!/^[nl]$/.test(I)) throw new Error(`${initial} + ㄩ impossible`);
  return I + r;
}

/** Place le diacritique du ton sur une syllabe pinyin sans ton. */
export function addTone(syl, tone) {
  if (tone === 5) return syl;
  const idx = (() => {
    for (const v of ['a', 'e', 'ê']) { const k = syl.indexOf(v); if (k >= 0) return k; }
    const ou = syl.indexOf('ou'); if (ou >= 0) return ou;
    for (let k = syl.length - 1; k >= 0; k--) if ('iouü'.includes(syl[k])) return k;
    return -1;
  })();
  if (idx < 0) return syl;
  const v = syl[idx];
  return syl.slice(0, idx) + TONED[v][tone - 1] + syl.slice(idx + 1);
}

/** Convertit une syllabe zhuyin en pinyin accentué. */
export function syllableToPinyin(syl) {
  const p = parseSyllable(syl);
  return addTone(toneless(p), p.tone);
}

/** Convertit une chaîne zhuyin (syllabes séparées par des espaces) en tableau de syllabes pinyin. */
export function zhuyinToPinyin(zy) {
  return zy.trim().split(/\s+/).map(syllableToPinyin);
}

/** Pinyin avec numéro de ton, sans accent (ex. "ni3"). Utile pour les identifiants. */
export function syllableToNumbered(syl) {
  const p = parseSyllable(syl);
  return toneless(p).replace('ü', 'v') + p.tone;
}

/** Normalise un pinyin saisi pour comparaison : minuscules, sans espaces ni ponctuation. */
export function normPinyin(py) {
  return py.normalize('NFC').toLowerCase().replace(/[\s'’\-·,.!?…，。？！]/g, '');
}

/** Nombre de caractères chinois (Han) dans une chaîne. */
export function hanCount(str) {
  return [...str].filter(c => /\p{Script=Han}/u.test(c)).length;
}

/** Zhuyin normalisé pour comparer une saisie : sans espaces, sans signe de 1er ton facultatif. */
export function normZhuyin(zy) {
  return zy.normalize('NFC').replace(/[\sˉ]/g, '');
}

/** Tons d'une chaîne zhuyin, ex. "ㄋㄧˇ ㄏㄠˇ" -> [3, 3]. */
export function tonesOf(zy) {
  return zy.trim().split(/\s+/).map(s => parseSyllable(s).tone);
}

/** Vrai si deux 3e tons se suivent : la prononciation réelle diffère alors de l'écrit (sandhi). */
export function hasThirdToneSandhi(zy) {
  const t = tonesOf(zy);
  return t.some((x, i) => x === 3 && t[i + 1] === 3);
}
