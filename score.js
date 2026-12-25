// Férové skóre: každý sa meria voči vlastným cieľom a vlastnej minulosti.
export const WEIGHTS = { cons: 35, steps: 25, prog: 25, reg: 15 };
// Koľko týždenného zlepšenia sily stačí na plný počet bodov (nastaviteľný odhad, nie norma).
export const EXPECTED = { 1: 0.02, 2: 0.01, 3: 0.005 };
export const MIN_TRAIN = 2, MIN_STEPS = 5000;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, Number(x) || 0));
const pad = n => String(n).padStart(2, '0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const monday = s => addDays(s, -((parse(s).getDay() + 6) % 7));
export const weekDays = w => Array.from({ length: 7 }, (_, i) => addDays(w, i));

const norm = s => s.trim().toLowerCase();
// Odhad maxima na 1 opakovanie (Epley); pri cvikoch bez váhy počet opakovaní.
// Výdrž má t: 1 a v reps sekundy; porovnáva sa čas, pri záťaži čas krát kg.
export const kind = s => (s.t ? '|t' : '|') + (s.kg > 0 ? 'kg' : 'r');
// Stroje a kladky (m: 1) sa porovnávajú len v tom istom fitku, voľné váhy všade.
export const exKey = (s, gym) => norm(s.ex) + kind(s) + (s.m && gym ? `@${gym}` : '');
export const lifted = s => s.t ? 0 : s.kg * s.reps;
export const amount = s => !s.t ? s.reps.toLocaleString('sk-SK') : s.reps < 60 ? `${s.reps} s` : `${Math.floor(s.reps / 60)}:${pad(s.reps % 60)} min`;
export const strength = s => s.t ? s.reps * (s.kg > 0 ? s.kg : 1) : s.kg > 0 ? s.kg * (1 + Math.min(s.reps, 12) / 30) : s.reps;
const bests = (days, dates) => {
  const out = {};
  for (const d of dates) for (const ses of days[d]?.sessions || []) for (const s of ses.sets) {
    const k = exKey(s, ses.gym);
    out[k] = Math.max(out[k] || 0, strength(s));
  }
  return out;
};

export function strengthChange(days, week) {
  const now = bests(days, weekDays(week));
  const before = bests(days, Array.from({ length: 28 }, (_, i) => addDays(week, -i - 1)));
  const ch = Object.keys(now).filter(k => before[k] > 0).map(k => now[k] / before[k] - 1);
  return ch.length ? ch.reduce((a, b) => a + b, 0) / ch.length : null;
}

// Najlepšia séria každého cviku v týždni a zmena oproti 4 predošlým týždňom.
export function exercises(days, week) {
  const before = bests(days, Array.from({ length: 28 }, (_, i) => addDays(week, -i - 1))), out = {};
  for (const d of weekDays(week)) for (const ses of days[d]?.sessions || []) for (const s of ses.sets) {
    const k = exKey(s, ses.gym);
    if (!out[k] || strength(s) > strength(out[k])) out[k] = { ex: s.ex, kg: s.kg, reps: s.reps, ...(s.t ? { t: 1 } : {}), ...(s.m ? { m: 1 } : {}), ch: before[k] ? Math.round((strength(s) / before[k] - 1) * 1e4) / 1e4 : null };
  }
  return Object.values(out);
}

export function progressScore(change, level) {
  if (change === null) return null;
  if (change < 0) return clamp(0.6 * (1 + change / 0.1));
  return clamp(0.6 + 0.4 * change / (EXPECTED[level] || EXPECTED[2]));
}

export const monthOf = d => d.slice(0, 7);
export const addMonths = (m, n) => { const [y, k] = m.split('-').map(Number); return iso(new Date(y, k - 1 + n, 1)).slice(0, 7); };
export const monthDays = m => { const out = []; for (let d = `${m}-01`; monthOf(d) === m; d = addDays(d, 1)) out.push(d); return out; };
const trained = d => !!(d?.sessions?.length || d?.activities?.some(a => a.min >= 20));

// Mesačný cieľ: vždy percento z vlastného cieľa. Pri váhe von neposielame čísla.
export function goalProgress(state, m) {
  if (state.gpub) return state.gpub[m] || null;
  const g = state.goals?.[m]; if (!g) return null;
  const days = monthDays(m), D = days.map(d => state.days[d]), n = x => x.toLocaleString('sk-SK', { maximumFractionDigits: 1 });
  if (g.type === 'train') { const now = D.filter(trained).length; return { label: `Tréningové dni: ${g.target}`, pct: clamp(now / g.target), now, unit: '' }; }
  if (g.type === 'steps') { const now = D.reduce((a, d) => a + (d?.steps || 0), 0); return { label: `Kroky spolu: ${n(g.target)}`, pct: clamp(now / g.target), now, unit: '' }; }
  if (g.type === 'lift') {
    const now = Math.max(g.start, ...D.flatMap(d => d?.sessions || []).flatMap(s => s.sets.filter(x => !g.gym || x.m && s.gym === g.gym)).filter(s => !s.t && norm(s.ex) === norm(g.ex)).map(s => s.kg));
    return { label: `${g.ex}: ${n(g.target)} kg`, pct: clamp((now - g.start) / (g.target - g.start)), now, unit: ' kg' };
  }
  if (g.type === 'weight') {
    const w = Object.keys(state.measures).sort().filter(w => state.measures[w].weight && monthOf(addDays(w, 6)) === m).at(-1), now = w ? state.measures[w].weight : g.start;
    return { label: 'Zmena váhy', pct: clamp((now - g.start) / (g.target - g.start)), now, unit: ' kg' };
  }
  return { label: g.text, pct: clamp(g.pct / 100), now: null, unit: '' };
}
export function monthStats(state, m, now = iso(new Date())) {
  const D = monthDays(m).map(d => state.days[d] || {}), g = goalProgress(state, m);
  // Do priemeru idú len ukončené týždne, ktorých nedeľa patrí do mesiaca.
  const sc = monthDays(m).filter(d => parse(d).getDay() === 0 && d <= now).map(monday).filter(w => weekDays(w).some(d => state.days[d])).map(w => total(summarize(state, w).c));
  let tonnage = 0, minutes = 0;
  for (const d of D) { for (const s of d.sessions || []) for (const x of s.sets) tonnage += lifted(x); for (const a of d.activities || []) minutes += a.min; }
  return { m, train: D.filter(trained).length, steps: D.reduce((a, d) => a + (d.steps || 0), 0), tonnage: Math.round(tonnage), minutes, score: sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : null, g: g && { label: g.label, pct: Math.round(g.pct * 100) / 100 } };
}
export function summarize(state, week) {
  const { me, days } = state, wd = weekDays(week);
  const D = wd.map(d => days[d] || {});
  const train = D.filter(trained).length;
  const stepsAvg = Math.round(D.reduce((a, d) => a + (d.steps || 0), 0) / 7);
  const change = strengthChange(days, week);
  const sleep = D.filter(d => d.sleep >= me.sleepGoal).length;
  let tonnage = 0, minutes = 0;
  for (const d of D) {
    for (const s of d.sessions || []) for (const x of s.sets) tonnage += lifted(x);
    for (const a of d.activities || []) minutes += a.min;
  }
  return {
    id: me.id, name: me.name, week,
    c: {
      cons: clamp(train / Math.max(MIN_TRAIN, me.trainGoal)),
      steps: clamp(stepsAvg / Math.max(MIN_STEPS, me.stepsGoal)),
      prog: progressScore(change, me.level),
      reg: sleep / 7
    },
    raw: { train, stepsAvg, change, tonnage: Math.round(tonnage), minutes },
    ex: exercises(days, week)
  };
}

// Ak sa sila nedá porovnať, zložka sa vynechá a zvyšok sa prepočíta na 100.
export function total(c) {
  let pts = 0, max = 0;
  for (const k in WEIGHTS) if (c[k] !== null && c[k] !== undefined) { pts += clamp(c[k]) * WEIGHTS[k]; max += WEIGHTS[k]; }
  return max ? Math.round(pts / max * 100) : 0;
}

// Od iných ľudí berieme len bežné https odkazy.
export const safeUrl = u => { try { const x = new URL(String(u)); return x.protocol === 'https:' && x.href.length <= 300 ? x.href : ''; } catch { return ''; } };
export const str = (x, l) => String(x ?? '').trim().slice(0, l);
