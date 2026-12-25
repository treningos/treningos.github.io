import test from 'node:test'; import assert from 'node:assert/strict';
import { monday, addDays, summarize, total, progressScore, goalProgress, monthStats, monthDays, addMonths, safeUrl } from './score.js'; import { evaluate, FACTS, FOCUS, weightPace } from './advice.js';
const W = '2026-12-14', me = (o = {}) => ({ id: 'abcdef12', name: 'Žofia', level: 1, trainGoal: 3, stepsGoal: 8000, sleepGoal: 7, ...o });
const build = (kg, steps) => { const days = {}; for (let i = 0; i < 7; i++) days[addDays(W, i)] = { steps, sleep: 8, sessions: i < 3 ? [{ sets: [{ ex: 'Drep', kg: kg * 1.02, reps: 5 }] }] : [] }; days[addDays(W, -7)] = { sessions: [{ sets: [{ ex: 'drep ', kg, reps: 5 }] }] }; return days; };
test('týždeň začína pondelkom aj cez zmenu času a roka', () => { assert.equal(monday('2026-12-20'), W); assert.equal(monday('2027-01-01'), '2026-12-28'); assert.equal(addDays('2026-10-24', 2), '2026-10-26'); });
test('slabší a silnejší s rovnakým relatívnym progresom majú rovnako', () => { const a = summarize({ me: me(), days: build(40, 8000) }, W), b = summarize({ me: me(), days: build(160, 8000) }, W); assert.equal(total(a.c), 100); assert.equal(total(b.c), 100); assert.ok(b.raw.tonnage > a.raw.tonnage); });
test('kroky nad cieľ nepridajú body', () => assert.equal(summarize({ me: me(), days: build(40, 40000) }, W).c.steps, 1));
test('nízky cieľ neobíde minimum', () => assert.equal(summarize({ me: me({ stepsGoal: 100 }), days: build(40, 2500) }, W).c.steps, .5));
test('pokročilému stačí menší progres', () => { assert.equal(progressScore(.005, 3), 1); assert.ok(progressScore(.005, 1) < 1); assert.equal(progressScore(0, 2), .6); assert.equal(progressScore(-.2, 2), 0); });
test('prázdny týždeň má nulu a chýbajúca sila sa vynechá', () => { const s = summarize({ me: me(), days: {} }, W); assert.equal(s.c.prog, null); assert.equal(total(s.c), 0); });
test('mesiace', () => { assert.equal(monthDays('2028-02').length, 29); assert.equal(addMonths('2026-12', 1), '2027-01'); assert.equal(addMonths('2027-01', -1), '2026-12'); });
test('mesačné ciele sa merajú voči vlastnému začiatku', () => {
  const st = g => ({ me: me(), days: build(40, 8000), measures: { [W]: { weight: 81 } }, goals: { '2026-12': g } }), p = g => goalProgress(st(g), '2026-12').pct;
  assert.equal(p({ type: 'train', target: 8 }), .5); assert.equal(p({ type: 'steps', target: 112000 }), .5);
  assert.ok(Math.abs(p({ type: 'lift', ex: 'DREP', start: 40, target: 41.6 }) - .5) < 1e-9);
  assert.equal(p({ type: 'weight', start: 82, target: 80 }), .5); assert.equal(p({ type: 'weight', start: 80, target: 82 }), .5); assert.equal(p({ type: 'weight', start: 80, target: 78 }), 0);
  assert.equal(p({ type: 'own', text: 'Beh 10 km', pct: 30 }), .3);
});
test('rozbehnutý týždeň nekazí mesačný priemer skóre', () => { const st = { me: me(), days: build(40, 8000), measures: {}, goals: {} }; st.days['2026-12-21'] = { steps: 1 }; assert.equal(monthStats(st, '2026-12', '2026-12-21').score, monthStats(st, '2026-12', '2026-12-20').score); });
test('hodnotenie týždňa', () => {
  const mk = (sleep, rate, steps, train) => ({ days: Object.fromEntries(Array.from({ length: 7 }, (_, i) => [addDays(W, i), { sleep, rate, steps, sessions: i < train ? [{ sets: [{ ex: 'Drep', kg: 50, reps: 5 }] }] : [], activities: i < 2 ? [{ min: 40, hard: 'ťažká' }] : [] }])) }), S = s => Object.fromEntries(evaluate(s, W).map(x => [x.t, x.s]));
  assert.deepEqual(S(mk(7.5, 8, 9000, 3)), { 'Dĺžka spánku': 'good', 'Kvalita spánku': 'good', Kroky: 'good', 'Posilňovanie': 'good', 'Kondícia': 'good', 'Regenerácia': 'good' });
  assert.deepEqual(S(mk(6, 4, 5000, 1)), { 'Dĺžka spánku': 'up', 'Kvalita spánku': 'up', Kroky: 'up', 'Posilňovanie': 'up', 'Kondícia': 'good', 'Regenerácia': 'down' });
  assert.equal(S({ days: {} })['Dĺžka spánku'], 'none'); assert.equal(S({ days: {} })['Regenerácia'], 'none');
});
test('nebezpečný odkaz neprejde', () => { assert.equal(safeUrl('javascript:alert(1)'), ''); assert.equal(safeUrl('https://a.sk/'), 'https://a.sk/'); });
import { theme, PALETTE, hexOf, hsl, hex, contrast } from './theme.js';
test('každá farba ostane čitateľná', () => {
  const all = PALETTE.map(p => p[1]); for (let h = 0; h < 360; h += 15) for (const s of [0, 50, 100]) for (const l of [0, 20, 50, 80, 100]) all.push(hex(h, s, l));
  for (const c of all) { const t = theme(c); assert.ok(contrast(t['--btn'], t['--btnink']) >= 4.5, c); assert.ok(contrast(t['--a'], '#0a0c10') >= 7, c); assert.ok(contrast(t['--b'], '#0a0c10') >= 1.4, c + contrast(t['--b'], '#0a0c10')); }
  assert.equal(hexOf('mint'), '#43ab82'); assert.equal(hexOf('zle'), '#5b9bd3'); assert.equal(hex(...hsl('#800020')), '#800020');
});
import { events, GIF_URL } from './feed.js';
test('nástenka: zlepšenie, rekord, víťaz a cieľ', () => {
  const P = (id, name, kgs, steps) => ({ me: me({ id, name }), tips: [], people: {}, days: Object.fromEntries(kgs.map((k, i) => [addDays(W, i * 2), { steps, sleep: 8, sessions: [{ id: 'x' + i, name: 'Push', at: 1000 + i, sets: [{ ex: i ? 'bench ' : 'Bench', kg: k, reps: 5 }] }] }])) });
  const S = { ...P('aaaaaaaa', 'Matúš', [50], 3000), people: { b: { ...P('bbbbbbbb', 'Palko', [100, 106, 103], 9000), reached: { '2026-12': { at: Date.parse('2026-12-20'), label: 'Beh' } } } } }, e = events(S, '2026-12-22'), f = i => e.find(x => x.id === i);
  assert.equal(Math.round(f('s:bbbbbbbb:x1').up), 6); assert.match(f('s:bbbbbbbb:x1').sub, /rekord: bench/); assert.equal(f('s:bbbbbbbb:x2').up, 0); assert.equal(f('s:bbbbbbbb:x2').kind, 'gym');
  assert.match(f('w:' + W).text, /Palko/); assert.ok(f('g:bbbbbbbb:2026-12')); assert.equal(f('s:bbbbbbbb:x0').kind, 'gym'); assert.equal(events({ ...S, people: {} }, '2026-12-22').some(x => x.kind === 'win'), false);
  assert.ok(GIF_URL.test('https://media1.giphy.com/media/v1.Y2lk/abc/200w.gif?cid=1&ct=g')); assert.ok(!GIF_URL.test('https://zlo.sk/media1.giphy.com/a.gif')); assert.ok(!GIF_URL.test('https://media.giphy.com.zlo.sk/a.gif'));
});
import { readFileSync } from 'node:fs';
test('novinky sedia s verziou', () => { const l = JSON.parse(readFileSync('news.json')), b = +readFileSync('app.js', 'utf8').match(/const BUILD = (\d+)/)[1]; assert.equal(Math.max(...l.map(x => x.id)), b); assert.deepEqual(l.map(x => x.id), l.map(x => x.id).sort((p, q) => q - p)); for (const x of l) assert.ok(x.date && x.items.every(i => i.t && i.how)); });
test('zameranie mení vyhodnotenie', () => {
  const ms = (a, step) => Object.fromEntries([-21, -14, -7, 0].map((d, i) => [addDays(W, d), { weight: a * (1 + step * i) }])), get = (focus, step, level = 1) => evaluate({ days: {}, focus, me: { level }, measures: ms(80, step) }, W).find(x => x.t === 'Váha')?.s;
  assert.ok(Math.abs(weightPace(ms(80, -0.01), W) + 1) < 0.05); assert.equal(weightPace({ [W]: { weight: 80 } }, W), null); assert.equal(weightPace({ [W]: { weight: 80 }, [addDays(W, -7)]: { weight: 81 } }, W), null);
  assert.equal(get('lose', -0.007), 'good'); assert.equal(get('lose', -0.02), 'down'); assert.equal(get('lose', 0), 'up'); assert.equal(get('cut', -0.01), 'down'); assert.equal(get('cut', -0.005), 'good');
  assert.equal(get('gain', 0.004), 'good'); assert.equal(get('gain', 0.012), 'down'); assert.equal(get('gain', 0), 'up'); assert.equal(get('fit', 0), undefined); assert.equal(get(undefined, 0), undefined);
  assert.equal(evaluate({ days: {}, focus: 'fit' }, W)[0].t, 'Kondícia'); for (const k in FOCUS) assert.ok(evaluate({ days: {}, focus: k, measures: {} }, W).length >= 6);
});
import { strengthChange, exercises, amount, lifted } from './score.js';
test('výdrž: čas sa porovnáva zvlášť a neráta sa do kg', () => {
  const d = (n, sets) => ({ [addDays(W, n)]: { sessions: [{ sets }] } }), h = (reps, kg = 0) => ({ ex: 'Plank', kg, reps, t: 1 });
  assert.ok(Math.abs(strengthChange({ ...d(-3, [h(40)]), ...d(1, [h(50)]) }, W) - 0.25) < 1e-9);
  assert.equal(strengthChange({ ...d(-3, [{ ex: 'Plank', kg: 0, reps: 40 }]), ...d(1, [h(50)]) }, W), null);
  assert.equal(exercises(d(1, [h(50)]), W)[0].t, 1); assert.equal(lifted(h(60, 20)), 0); assert.equal(amount(h(45)), '45 s'); assert.equal(amount(h(75)), '1:15 min');
});
import { SPLITS, build as makePlan, recommend, splitsFor, options, advice as tipFor } from './program.js';
import { EXDB, findEx, looksMachine } from './exdb.js';
import { kcalRange } from './kcal.js';
import { streak } from './feed.js';
import { existsSync } from 'node:fs';
test('stroje sa porovnávajú len v tom istom fitku', () => {
  const d = (g1, g2, m) => ({ [addDays(W, -3)]: { sessions: [{ gym: g1, sets: [{ ex: 'Kladka', kg: 45, reps: 8, ...m }] }] }, [addDays(W, 1)]: { sessions: [{ gym: g2, sets: [{ ex: 'Kladka', kg: 70, reps: 8, ...m }] }] } });
  assert.equal(strengthChange(d('a', 'b', { m: 1 }), W), null); assert.ok(strengthChange(d('a', 'a', { m: 1 }), W) > 0.5); assert.ok(strengthChange(d('a', 'b', {}), W) > 0.5);
  assert.ok(looksMachine('Sťahovanie kladky') && looksMachine('Leg press') && !looksMachine('Bench press'));
});
test('program: každé rozdelenie má cviky podľa vybavenia', () => {
  for (const split in SPLITS) for (const place of ['gym', 'dumb', 'dumbn', 'none']) for (const avoid of ['', 'k', 'kls']) for (const min of [30, 60, 75]) for (const level of [1, 2, 3]) {
    const days = makePlan({ split, place, avoid, min, level, focus: 'gain' }); assert.equal(days.length, SPLITS[split][1]);
    for (const x of days.filter(y => !y.kind)) { assert.ok(x.ex.length >= 4, `${split} ${place} ${avoid} ${x.name}`); assert.equal(new Set(x.ex.map(e => e.ex)).size, x.ex.length); for (const e of x.ex) { const b = findEx(e.ex); assert.ok(![...avoid].some(r => b.risk.includes(r))); if (place === 'none') assert.equal(b.at, 'b'); if (place === 'dumbn') assert.ok(!b.b && b.at !== 'f'); assert.ok(e.lo < e.hi && e.sets >= 2); } }
  }
  for (const n of [2, 3, 4, 5, 6]) { assert.ok(splitsFor(n).length > 1); assert.match(SPLITS[recommend({ days: n, focus: 'fit', level: 2 })][2].join(), /Kondička/); }
  assert.match(SPLITS[recommend({ days: 3, focus: 'gain', level: 1 })][0], /Celé telo/); assert.ok(options('squat', { place: 'gym', level: 1 })[0].m);
});
test('zbierka cvikov má obrázky aj postup', () => { assert.equal(new Set(EXDB.map(e => e.name)).size, EXDB.length); for (const e of EXDB) { assert.ok(e.how && e.bad && e.muscles, e.id); for (const i of e.w ? [] : e.t ? [1] : [1, 2]) assert.ok(existsSync(`cviky/${e.id}-${i}.webp`), e.id); } });
test('pridanie váhy až po splnení rozsahu', () => { const p = { sets: 2, lo: 6, hi: 10 }, s = (...r) => r.map(reps => ({ kg: 80, reps })); assert.match(tipFor(p, s(10, 10)), /82,5/); assert.equal(tipFor(p, s(10, 9)), ''); assert.equal(tipFor(p, s(10)), ''); });
test('kalórie: rozsah a poistky', () => {
  const b = { kg: 80, cm: 180, age: 25, sex: 'm', trainGoal: 4, steps: 10000 }, k = o => kcalRange({ ...b, ...o });
  assert.ok(k({ focus: 'lose' }).hi < k({ focus: 'health' }).lo + 200 && k({ focus: 'gain' }).lo > k({ focus: 'health' }).lo); assert.equal(k({ age: 17 }).why, 'age'); assert.equal(k({ focus: 'lose', kg: 62 }).why, 'low'); assert.equal(k({ cm: 0 }).why, 'data');
  for (const sex of ['m', 'f', 'x']) for (const kg of [50, 60, 90, 140]) for (const cm of [150, 165, 190]) for (const age of [18, 40, 75]) for (const focus of ['lose', 'cut', 'gain', 'fit']) for (const pace of [null, 0, -2, 1]) { const r = kcalRange({ kg, cm, age, sex, focus, pace, trainGoal: 2, steps: 5000 }); if (r.lo) assert.ok(r.lo >= 1500 && r.hi - r.lo >= 150 && r.hi - r.lo <= 300, JSON.stringify([kg, cm, age, sex, focus, pace, r])); }
});
test('séria týždňov a udalosť na Nástenke', () => {
  const done = { [W]: `${addDays(W, 6)}T18:00:00Z`, [addDays(W, -7)]: '2026-01-01', [addDays(W, -21)]: '2026-01-01' }; assert.equal(streak(done, W), 2); assert.equal(streak(done, addDays(W, 7)), 0);
  const e = events({ me: { id: 'a', name: 'A' }, days: {}, people: {}, done }, addDays(W, 7)).find(x => x.kind === 'done'); assert.match(e.sub, /2/); assert.equal(e.week, W);
});
import { partOf, groupParts } from './exdb.js';
test('cviky sa zoskupia podľa partií', () => {
  for (const [n, p] of [['Bench press', 'chest'], ['Tricepsové sťahovanie kladky', 'tri'], ['Triceps lano', 'tri'], ['Prsia stroj', 'chest'], ['Tlak nad hlavu', 'shoulders'], ['Leg curl', 'legs'], ['Biceps na lavičke', 'bi'], ['Zhyby široké', 'back'], ['Drep', 'legs'], ['Xyz', '']]) assert.equal(partOf(n), p, n);
  assert.deepEqual(groupParts(['Bench press', 'Triceps lano', 'Xyz', 'Pec deck', 'Úzke kliky'].map(ex => ({ ex }))).map(e => e.ex), ['Bench press', 'Pec deck', 'Triceps lano', 'Úzke kliky', 'Xyz']);
});
import { musclesOf, known } from './body.js';
test('každý cvik má na postave hlavný sval', () => { for (const e of EXDB) { assert.ok(musclesOf(e).main.length, e.id); for (const n of e.muscles.split(', ')) assert.ok(known(n) || n === 'rovnováha', n); } });
