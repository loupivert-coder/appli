// Chargement du contenu pédagogique depuis data/index.json et data/units/*.json.

/** Mot interne : {id, h (caractères), z (zhuyin), p (pinyin), f (français), n (note)} */
const toWord = w => ({ id: w.id, h: w.hanzi, z: w.zhuyin, p: w.pinyin, f: w.fr, n: w.note || '' });
export const isPunct = t => /^[\p{P}\s]+$/u.test(t);

export async function loadContent(base = 'data/') {
  const index = await (await fetch(base + 'index.json')).json();
  const [raw, strokes, readings] = await Promise.all([
    Promise.all(index.units.map(id => fetch(`${base}units/${id}.json`).then(r => {
      if (!r.ok) throw new Error(`Unité introuvable : ${id}`);
      return r.json();
    }))),
    fetch(base + 'strokes/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({})),
    fetch(base + 'readings.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))
  ]);

  const byId = {};       // id -> mot
  const byHanzi = {};    // caractères -> premier mot introduit
  const units = raw.map((u, ui) => {
    const lessons = u.lessons.map((l, li) => l.words.map(w => {
      const x = { ...toWord(w), unit: ui, lesson: li };
      byId[x.id] = x;
      if (!byHanzi[x.h]) byHanzi[x.h] = x;
      return x;
    }));
    return { id: u.id, title: u.title, icon: u.icon, level: u.level || 'A1', grammar: u.grammar || [], lessons, words: lessons.flat(), raw: u };
  });
  // Les jetons des phrases peuvent être des caractères, des identifiants ou de la ponctuation.
  const tok = t => byId[t] || byHanzi[t] || { id: '', h: t, z: '', p: '', f: '', punct: isPunct(t) };
  const text = toks => toks.map(t => t.h).join('');
  units.forEach(u => {
    u.sentences = (u.raw.sentences || []).map(s => {
      const all = s.tokens.map(tok);
      return { id: s.id, all, tok: all.filter(t => !t.punct), f: s.fr, text: text(all) };
    });
    const d = u.raw.dialogue;
    u.dialogue = d && d.lines ? {
      context: d.context,
      lines: d.lines.map(l => { const all = l.tokens.map(tok); return { id: l.id, who: l.who, all, tok: all.filter(t => !t.punct), f: l.fr, text: text(all) }; })
    } : null;
    delete u.raw;
  });
  return { units, byId, byHanzi, words: Object.values(byId), strokes, readings };
}
