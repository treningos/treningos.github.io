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
export const strength = s => s.kg > 0 ? s.kg * (1 + Math.min(s.reps, 12) / 30) : s.reps;
const bests = (days, dates) => {
  const out = {};
  for (const d of dates) for (const ses of days[d]?.sessions || []) for (const s of ses.sets) {
    const k = norm(s.ex) + (s.kg > 0 ? '|kg' : '|r');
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
    const k = norm(s.ex) + (s.kg > 0 ? '|kg' : '|r');
    if (!out[k] || strength(s) > strength(out[k])) out[k] = { ex: s.ex, kg: s.kg, reps: s.reps, ch: before[k] ? Math.round((strength(s) / before[k] - 1) * 1e4) / 1e4 : null };
  }
  return Object.values(out);
}

export function progressScore(change, level) {
  if (change === null) return null;
  if (change < 0) return clamp(0.6 * (1 + change / 0.1));
  return clamp(0.6 + 0.4 * change / (EXPECTED[level] || EXPECTED[2]));
}

export function summarize(state, week) {
  const { me, days } = state, wd = weekDays(week);
  const D = wd.map(d => days[d] || {});
  const train = D.filter(d => d.sessions?.length || d.activities?.some(a => a.min >= 20)).length;
  const stepsAvg = Math.round(D.reduce((a, d) => a + (d.steps || 0), 0) / 7);
  const change = strengthChange(days, week);
  const sleep = D.filter(d => d.sleep >= me.sleepGoal).length;
  let tonnage = 0, minutes = 0;
  for (const d of D) {
    for (const s of d.sessions || []) for (const x of s.sets) tonnage += x.kg * x.reps;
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
    ex: exercises(days, week).slice(0, 8),
    tips: (state.tips || []).slice(-5)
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
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export const encode = s => b64(JSON.stringify(s));

// Cudzím dátam neveríme: prepustíme len známe polia v rozumných medziach.
export function decode(text) {
  const m = String(text).match(/#t=([\w-]+)/) || String(text).trim().match(/^([\w-]+)$/);
  if (!m) throw new Error('V texte nie je odkaz so súhrnom.');
  let o; try { o = JSON.parse(unb64(m[1])); } catch { throw new Error('Odkaz je poškodený alebo neúplný.'); }
  if (!o || !/^[a-z0-9]{6,40}$/.test(o.id) || !/^\d{4}-\d\d-\d\d$/.test(o.week) || typeof o.name !== 'string' || !o.c || !o.raw || monday(o.week) !== o.week)
    throw new Error('Toto nie je platný týždenný súhrn.');
  const n = (x, max) => clamp(x, 0, max);
  const list = (x, max) => Array.isArray(x) ? x.slice(0, max).filter(i => i && typeof i.ex === 'string' && i.ex.trim()) : [], str = (x, l) => String(x ?? '').trim().slice(0, l);
  return {
    id: o.id, name: o.name.trim().slice(0, 30) || 'Bez mena', week: o.week,
    c: { cons: clamp(o.c.cons), steps: clamp(o.c.steps), prog: o.c.prog === null ? null : clamp(o.c.prog), reg: clamp(o.c.reg) },
    raw: { train: n(o.raw.train, 7), stepsAvg: n(o.raw.stepsAvg, 200000), change: o.raw.change === null ? null : clamp(o.raw.change, -1, 10), tonnage: n(o.raw.tonnage, 1e7), minutes: n(o.raw.minutes, 10080) },
    ex: list(o.ex, 8).map(e => ({ ex: str(e.ex, 50), kg: n(e.kg, 1000), reps: n(e.reps, 10000), ch: e.ch === null || e.ch === undefined ? null : clamp(e.ch, -1, 10) })),
    tips: list(o.tips, 5).map(t => ({ ex: str(t.ex, 50), note: str(t.note, 160), url: safeUrl(t.url) }))
  };
}
