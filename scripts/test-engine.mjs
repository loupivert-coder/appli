// Tests du moteur (révision espacée, sauvegarde, zhuyin) : node scripts/test-engine.mjs
import assert from 'node:assert/strict';
import { newCard, review, update, gradeFrom, dueList, addDays, daysBetween, isMastered } from '../js/srs.js';
import { migrate, defaults, exportData, importData } from '../js/store.js';
import { zhuyinToPinyin, normZhuyin, tonesOf, hasThirdToneSandhi } from '../js/zhuyin.js';

let n = 0;
const t = (name, fn) => { try { fn(); n++; } catch (e) { console.log('✗ ' + name); throw e; } };

t('dates', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-28', 2), '2026-03-30');   // passage à l'heure d'été
  assert.equal(daysBetween('2026-12-17', '2027-01-02'), 16);
});

t('nouvelle fiche : à revoir le lendemain', () => {
  assert.equal(newCard('2026-12-17').due, '2026-12-18');
});

t('notes', () => {
  assert.equal(gradeFrom({ ok: 1 }), 4);
  assert.equal(gradeFrom({ ok: 3 }), 5);
  assert.equal(gradeFrom({ ok: 3, bad: 1 }), 1);
});

t('intervalles croissants en cas de réussite', () => {
  let c = newCard('2026-01-01'), day = c.due;
  const ivs = [];
  for (let i = 0; i < 6; i++) { c = review(c, 4, day); ivs.push(c.iv); day = c.due; }
  assert.deepEqual(ivs.slice(0, 2), [3, 7]);
  for (let i = 1; i < ivs.length; i++) assert.ok(ivs[i] >= ivs[i - 1], ivs.join(','));
  assert.ok(isMastered(c));
});

t('échec : retour le lendemain, facilité diminuée', () => {
  let c = newCard('2026-01-01');
  c = review(c, 4, '2026-01-02'); c = review(c, 4, '2026-01-03'); c = review(c, 4, '2026-01-06');
  const ef = c.ef;
  c = review(c, 1, c.due);
  assert.equal(c.iv, 1); assert.equal(c.reps, 0); assert.equal(c.lapses, 1); assert.ok(c.ef < ef);
  assert.ok(c.ef >= 1.3);
});

t('réussite avant la date prévue : fiche inchangée ; échec : pris en compte', () => {
  const c = { ...newCard('2026-01-01'), due: '2026-01-10', iv: 5, reps: 2 };
  const a = update(c, { ok: 1 }, '2026-01-05');
  assert.equal(a.due, '2026-01-10'); assert.equal(a.ok, 1);
  const b = update(c, { bad: 1 }, '2026-01-05');
  assert.equal(b.due, '2026-01-06');
});

t('liste du jour triée par retard', () => {
  const cards = { a: { ...newCard('x'), due: '2026-01-05' }, b: { ...newCard('x'), due: '2026-01-03' }, c: { ...newCard('x'), due: '2026-02-01' } };
  assert.deepEqual(dueList(cards, '2026-01-06'), ['b', 'a']);
});

const content = { byId: { ni3hao3: { id: 'ni3hao3' }, xie4xie5: { id: 'xie4xie5' } }, byHanzi: { '你好': { id: 'ni3hao3' }, '謝謝': { id: 'xie4xie5' } } };
t('migration v1 (par caractères) et v2 (par identifiant)', () => {
  const v1 = migrate({ xp: 30, streak: 2, learned: { '你好': 1, '不存在': 1 }, set: { py: true } }, content, '2026-12-17');
  assert.deepEqual(Object.keys(v1.cards), ['ni3hao3']);
  assert.equal(v1.cards.ni3hao3.due, '2026-12-17');
  assert.equal(v1.set.py, true); assert.equal(v1.set.zy, false); assert.equal(v1.set.goal, 30);
  const v2 = migrate({ version: 2, xp: 5, learned: { xie4xie5: 1 } }, content, '2026-12-17');
  assert.deepEqual(Object.keys(v2.cards), ['xie4xie5']);
});

t('export puis import', () => {
  const S = defaults(); S.xp = 42; S.cards.ni3hao3 = newCard('2026-12-17'); S.cards.supprime = newCard('2026-12-17');
  const back = importData(exportData(S), content);
  assert.equal(back.xp, 42); assert.ok(back.cards.ni3hao3); assert.ok(!back.cards.supprime);
  assert.throws(() => importData('{"xp":1}', content), /pas un fichier/);
  assert.throws(() => importData('n’importe quoi', content), /illisible/);
});

t('zhuyin : saisie et tons', () => {
  assert.equal(normZhuyin('ㄋㄧˇ ㄏㄠˇ'), 'ㄋㄧˇㄏㄠˇ');
  assert.equal(normZhuyin('ㄇㄚˉ'), 'ㄇㄚ');
  assert.deepEqual(tonesOf('ㄒㄧㄝˋ ˙ㄒㄧㄝ'), [4, 5]);
  assert.ok(hasThirdToneSandhi('ㄋㄧˇ ㄏㄠˇ')); assert.ok(!hasThirdToneSandhi('ㄗㄠˇ ㄢ'));
  assert.deepEqual(zhuyinToPinyin('ㄐㄩㄝˊ ㄉㄜˊ'), ['jué', 'dé']);
});

console.log(`✓ ${n} tests du moteur réussis.`);
