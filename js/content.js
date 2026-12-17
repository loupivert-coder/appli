// Chargement du contenu pédagogique depuis data/index.json et data/units/*.json.

/** Mot interne : {id, h (caractères), z (zhuyin), p (pinyin), f (français), n (note)} */
const toWord = w => ({ id: w.id, h: w.hanzi, z: w.zhuyin, p: w.pinyin, f: w.fr, n: w.note || '' });

export async function loadContent(base = 'data/') {
  const index = await (await fetch(base + 'index.json')).json();
  const raw = await Promise.all(index.units.map(id => fetch(`${base}units/${id}.json`).then(r => {
    if (!r.ok) throw new Error(`Unité introuvable : ${id}`);
    return r.json();
  })));

  const byId = {};       // id -> mot
  const byHanzi = {};    // caractères -> premier mot introduit
  const units = raw.map(u => {
    const lessons = u.lessons.map(l => l.words.map(w => {
      const x = toWord(w);
      byId[x.id] = x;
      if (!byHanzi[x.h]) byHanzi[x.h] = x;
      return x;
    }));
    return { id: u.id, title: u.title, icon: u.icon, level: u.level || 'A1', grammar: u.grammar || [], lessons, words: lessons.flat(), raw: u };
  });
  // Les jetons des phrases peuvent être des caractères ou des identifiants.
  const tok = t => byId[t] || byHanzi[t] || { id: '', h: t, z: '', p: '', f: '' };
  units.forEach(u => {
    u.sentences = (u.raw.sentences || []).map(s => ({ id: s.id, tok: s.tokens.map(tok), f: s.fr }));
    u.dialogue = (u.raw.dialogue || []).map(d => ({ ...d, tok: (d.tokens || []).map(tok) }));
    delete u.raw;
  });
  return { units, byId, byHanzi, words: Object.values(byId) };
}
