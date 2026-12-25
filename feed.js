// Udalosti na Nástenke sa počítajú zo zápisov, takže ich netreba ukladať zvlášť.
import { addDays, monday, weekDays, parse, strength, amount, exKey, summarize, total } from './score.js';
export const GIF_URL = /^https:\/\/(media\d*|i)\.giphy\.com\/[\w./=?&%-]+$/;
const noon = d => parse(d).getTime() + 12 * 3600e3, best = sets => Math.max(...sets.map(strength));
const n = (x, d = 0) => x.toLocaleString('sk-SK', { maximumFractionDigits: d }), kg = x => `${x.kg ? n(x.kg, 1) + ' kg × ' : ''}${amount(x)}`;

// Koľko týždňov po sebe je uzavretých, vrátane týždňa w.
export const streak = (done, w) => { let n = 0; for (; done?.[w]; w = addDays(w, -7)) n++; return n; };

export function events(S, today, days = 21) {
  const out = [], from = addDays(today, -days), crew = [S, ...Object.values(S.people)];
  for (const p of crew) {
    const who = p.me.id, name = p.me.name, seen = {}; let steps = 0, count = 0;
    for (const d of Object.keys(p.days).filter(d => d <= today).sort()) {
      const x = p.days[d], show = d >= from;
      for (const s of x.sessions || []) {
        const g = {}; for (const t of s.sets) (g[exKey(t, s.gym)] ||= []).push(t);
        let up = null, rec = null;
        for (const k in g) {
          const b = best(g[k]), o = seen[k], top = g[k].find(t => strength(t) === b);
          if (o) { const c = (b / o.last - 1) * 100; if (c > 0.05 && (!up || c > up.c)) up = { c, ex: top.ex }; if (b > o.max && (!rec || b / o.max > rec.c)) rec = { c: b / o.max, t: top }; }
          seen[k] = { last: b, max: Math.max(b, o?.max || 0) };
        }
        if (show) out.push({ id: `s:${who}:${s.id}`, day: d, ref: s.id, kind: rec ? 'rec' : 'gym', who, at: s.at || noon(d), text: `${name} odcvičil ${s.name || 'tréning'}`, sub: rec ? `Osobný rekord: ${rec.t.ex} ${kg(rec.t)}` : up ? `Najväčšie zlepšenie: ${up.ex}` : `Počet sérií: ${s.sets.length}`, up: up?.c || 0 });
      }
      if (show) for (const a of x.activities || []) if (a.min >= 20) out.push({ id: `a:${who}:${a.id}`, day: d, ref: a.id, kind: 'act', who, at: a.at || noon(d), text: `${name}: ${a.type}`, sub: `${a.min} min, ${a.hard}`, up: 0 });
      // Rekord v krokoch až po týždni zápisov, inak by bol rekordom každý druhý deň.
      if (x.steps) { if (show && count >= 7 && x.steps > steps) out.push({ id: `k:${who}:${d}`, day: d, kind: 'rec', who, at: noon(d) + 8 * 3600e3, text: `${name} má rekord v krokoch`, sub: `${n(x.steps)} za deň`, up: 0 }); steps = Math.max(steps, x.steps); count++; }
    }
    for (const [w, at] of Object.entries(p.done || {})) { const t = Date.parse(at) || 0; if (t >= noon(from)) out.push({ id: `f:${who}:${w}`, week: w, kind: 'done', who, at: t, text: `${name} uzavrel týždeň`, sub: `Týždne po sebe: ${streak(p.done, w)}`, up: 0 }); }
    for (const [m, g] of Object.entries(p.reached || {})) if (g.at >= noon(from)) out.push({ id: `g:${who}:${m}`, month: m, kind: 'rec', who, at: g.at, text: `${name} splnil mesačný cieľ`, sub: g.label, up: 0 });
  }
  for (let w = addDays(monday(today), -7); w >= from; w = addDays(w, -7)) {
    const r = crew.filter(p => weekDays(w).some(d => p.days[d])).map(p => ({ p, s: total(summarize(p, w).c) })), top = Math.max(0, ...r.map(x => x.s)), win = r.filter(x => x.s === top);
    if (r.length > 1 && top) out.push({ id: `w:${w}`, week: w, kind: 'win', who: win[0].p.me.id, at: parse(addDays(w, 7)).getTime(), text: `Víťaz týždňa: ${win.map(x => x.p.me.name).join(', ')}`, sub: `${top} bodov zo 100`, up: 0 });
  }
  return out.map(e => ({ ...e, at: Math.min(e.at, Date.now()) })).sort((a, b) => b.at - a.at).slice(0, 60);
}
