// Zostavenie programu z odpovedí v dotazníku. Pevné pravidlá, žiadny náhodný výber.
import { EXDB, GROUPS } from './exdb.js';
const T = {
  'Celé telo A': ['squat', 'hpush', 'hpull', 'hinge', 'vpush', 'core', 'bi'], 'Celé telo B': ['hinge', 'vpull', 'ipush', 'lunge', 'lat', 'core', 'tri'], 'Celé telo C': ['lunge', 'hpush', 'hpull', 'glute', 'rear', 'core', 'calf'],
  'Upper A': ['hpush', 'hpull', 'vpush', 'vpull', 'bi', 'tri', 'lat'], 'Upper B': ['vpull', 'ipush', 'hpull', 'lat', 'fly', 'tri', 'bi'], 'Lower A': ['squat', 'hinge', 'ham', 'quad', 'calf', 'core', 'glute'], 'Lower B': ['hinge', 'lunge', 'glute', 'ham', 'core', 'calf', 'quad'],
  'Push': ['hpush', 'vpush', 'ipush', 'lat', 'tri', 'fly', 'core'], 'Pull': ['vpull', 'hpull', 'rear', 'bi', 'hpull', 'core', 'bi'], 'Legs': ['squat', 'hinge', 'lunge', 'ham', 'calf', 'core', 'quad']
};
const X = 'Kondička', FA = 'Celé telo A', FB = 'Celé telo B', FC = 'Celé telo C', UA = 'Upper A', UB = 'Upper B', LA = 'Lower A', LB = 'Lower B', PPL = ['Push', 'Pull', 'Legs'];
export const SPLITS = {
  full2: ['Celé telo 2x', 2, [FA, FB]], ul2: ['Upper a Lower', 2, [UA, LA]], fk2: ['Celé telo a kondička', 2, [FA, X]],
  full3: ['Celé telo 3x', 3, [FA, FB, FC]], ppl3: ['Push, Pull, Legs', 3, PPL], ulk3: ['Upper, Lower a kondička', 3, [UA, LA, X]],
  ul4: ['Upper a Lower 2x', 4, [UA, LA, UB, LB]], full4: ['Celé telo 3x a kondička', 4, [FA, FB, X, FC]], ppl4: ['Push, Pull, Legs a kondička', 4, [...PPL, X]],
  ulppl5: ['Upper, Lower, Push, Pull, Legs', 5, [UA, LA, ...PPL]], ul5: ['Upper a Lower 2x a kondička', 5, [UA, LA, X, UB, LB]],
  ppl6: ['Push, Pull, Legs 2x', 6, [...PPL, 'Push 2', 'Pull 2', 'Legs 2']], ul6: ['Upper a Lower 2x a kondička 2x', 6, [UA, LA, X, UB, LB, 'Kondička 2']]
};
export const splitsFor = days => Object.entries(SPLITS).filter(([, s]) => s[1] === days).map(([id, s]) => ({ id, name: s[0], days: s[2] }));
export const isCardio = n => n.startsWith(X);
// Kondícia dostane kondičku, začiatočník celé telo, ostatní prvú možnosť.
export function recommend({ days, focus, level }) {
  const l = splitsFor(days), k = l.find(s => s.days.some(isCardio)), f = l.find(s => s.name.startsWith('Celé telo') && !s.days.some(isCardio));
  return (focus === 'fit' && k || level === 1 && f || l[0]).id;
}
export const PLACES = { gym: 'Fitko', dumb: 'Doma s jednoručkami a lavičkou', dumbn: 'Doma s jednoručkami bez lavičky', none: 'Bez náčinia' }, RISKS = { k: 'Kolená', l: 'Kríže', s: 'Ramená' };
const at = { gym: 'fdb', dumb: 'db', dumbn: 'db', none: 'b' }, ISO = ['quad', 'ham', 'glute', 'calf', 'fly', 'lat', 'rear', 'bi', 'tri', 'core'];
// Technicky ťažké cviky sa začiatočníkovi neponúkajú samy, vybrať si ich však môže.
const HARD = ['deadlift', 'pull-up', 'nordic-hamstring-curl', 'single-leg-romanian-deadlift', 'hanging-knee-raise', 'pike-push-ups', 'ohp', 'bulgarian-split-squat'], EASY = ['knee-push-ups', 'incline-push-ups'];
export const options = (p, { place = 'gym', avoid = '', level = 2 }) => EXDB.filter(e => e.p === p && at[place].includes(e.at) && !(e.b && place === 'dumbn') && ![...avoid].some(r => e.risk.includes(r))).map((e, i) => [e, i - (level === 1 && e.m ? 100 : 0)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
export function dose(e, { focus = 'health', level = 2, min = 60 }) {
  const iso = ISO.includes(e.p), sets = min <= 30 || level === 1 && iso ? 2 : 3;
  if (e.t) return { sets, lo: level === 1 ? 20 : 30, hi: level === 1 ? 40 : 60 };
  if (e.p === 'core' || e.p === 'calf' || e.at === 'b') return { sets, lo: 10, hi: 15 };
  if (iso) return { sets, lo: 10, hi: 15 };
  return level === 1 || focus === 'fit' || focus === 'health' ? { sets, lo: 8, hi: 12 } : { sets, lo: 6, hi: 10 };
}
export function build(a) {
  const n = a.min <= 30 ? 4 : a.min <= 45 ? 5 : a.min <= 60 ? 6 : 7, used = {};
  return SPLITS[a.split][2].map(day => {
    if (isCardio(day)) return { name: day, kind: 'time', ex: [] };
    const base = day.replace(/ 2$/, ''), out = [];
    // Skupiny z dňa; keď niečo vypadne, doplní sa ďalšou skupinou z toho istého dňa.
    for (const p of [...T[base], ...T[base], 'core', 'core', 'core', 'rear', 'glute']) {
      if (out.length >= n) break;
      const all = options(p, a).filter(e => !out.some(o => o.id === e.id)), fit = all.filter(e => !(a.level === 1 ? HARD : EASY).includes(e.id)), free = fit.length || a.level === 1 ? fit : all; if (!free.length) continue;
      const e = free.reduce((b, x) => (used[x.id] || 0) < (used[b.id] || 0) ? x : b); used[e.id] = (used[e.id] || 0) + 1;
      out.push({ id: e.id, ex: e.name, ...(e.t ? { t: 1 } : {}), ...(e.m ? { m: 1 } : {}), ...dose(e, a) });
    }
    return { name: day, ex: out };
  });
}
export { GROUPS };
// Dvojitá progresia: keď sú všetky série na hornej hranici, nabudúce o kúsok viac.
export function advice(plan, sets) {
  if (!plan || !sets?.length || sets.length < plan.sets) return '';
  const top = sets.every(s => s.reps >= plan.hi), low = sets.every(s => s.reps < plan.lo), kg = Math.max(...sets.map(s => s.kg));
  const f = x => x.toLocaleString('sk-SK', { maximumFractionDigits: 2 });
  if (top) return kg ? `Minule si mal všade horný počet. Dnes skús ${f(kg + (kg < 20 ? 1 : 2.5))} kg.` : plan.t ? 'Minule si mal všade horný čas. Dnes skús ťažšiu verziu alebo pár sekúnd navyše.' : 'Minule si mal všade horný počet. Dnes skús ťažšiu verziu alebo pár opakovaní navyše.';
  if (low && kg) return 'Minule to bolo pod rozsahom. Dnes môžeš váhu trochu ubrať.';
  return '';
}
