import { WEIGHTS, iso, parse, addDays, monday, weekDays, strength, summarize, total, encode, decode, exercises, safeUrl, monthOf, addMonths, monthDays, monthStats, goalProgress, encodeTip, decodeTip } from './score.js';
import { uid, fresh, load, save, photos, shrink, thumb } from './store.js';
import { evaluate, FACTS, SOURCES } from './advice.js';

const today = () => iso(new Date());
let S = migrate(load()), tab = 'me', date = today(), week = monday(date), mode = 'fair', metric = 'score', lifts = 'week', span = 'day', bar = 'steps', month = monthOf(date), bspan = 'week', rank = 'goal', gtype = '', tsec = 'ex', pics = [], cmp = '', prefill = '', series = [], ctx = '';
const $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (x, d = 0) => Number(x).toLocaleString('sk-SK', { maximumFractionDigits: d });
const val = x => { const n = parseFloat(String(x).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };
const short = d => parse(d).toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric' });
const range = w => `${short(w)} až ${short(addDays(w, 6))}`;
const NAMES = { cons: 'Tréningy', steps: 'Kroky', prog: 'Sila', reg: 'Spánok' };
const ACT = ['Beh', 'Bicykel', 'Futbal', 'Plávanie', 'Turistika', 'Tenis', 'Basketbal', 'Joga', 'Iné'];
const MEAS = { weight: 'Váha (kg)', waist: 'Pás (cm)', chest: 'Hrudník (cm)', arm: 'Ruka (cm)', thigh: 'Stehno (cm)' };
const COLORS = { ice: 'Modrá', mint: 'Zelená', amber: 'Jantárová', violet: 'Fialová' };
const DAYS = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];

// Miery a váha sú po týždňoch, kľúčom je pondelok. Staršie denné zápisy sa priradia k svojmu týždňu.
function migrate(s) {
  const m = {};
  for (const [d, x] of Object.entries(s.days).sort()) if (x.weight) (m[monday(d)] ||= {}).weight = x.weight;
  for (const [d, x] of Object.entries(s.measures).sort()) Object.assign(m[monday(d)] ||= {}, Object.fromEntries(Object.entries(x).filter(([, v]) => v)));
  for (const x of Object.values(s.days)) delete x.weight;
  for (const t of s.tips) t.i ||= uid();
  s.measures = m; return s;
}
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
const isBody = p => p.kind !== 'meal' && p.kind !== 'tip';
const day = () => S.days[date] ||= {};
function commit(msg, form) { try { save(S); if (msg) toast(msg); } catch { toast('Nepodarilo sa uložiť, v telefóne chýba miesto.'); } draw(form); }
function setWeek(w) { week = w; date = w === monday(today()) ? today() : addDays(w, 6); }

const field = (l, n, v = '', a = '') => `<label>${l}<input name="${n}" value="${esc(v)}" ${a}></label>`;
const dec = 'inputmode="decimal" autocomplete="off"', int = 'inputmode="numeric" autocomplete="off"';
const seg = (act, items, cur) => `<div class="seg">${Object.entries(items).map(([k, n]) => `<button data-a="${act}" data-k="${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
// Ťuknutím na dátum sa otvorí ponuka Deň, Týždeň, Mesiac.
const when = (act, label, last, menu, items, cur) => `<div class="pager"><button data-a="${act}" data-n="-1" aria-label="Späť">‹</button>${items ? `<details class="menu"><summary>${label}</summary><div>${Object.entries(items).map(([k, t]) => `<button data-a="${menu}" data-k="${k}" aria-pressed="${k === cur}">${t}</button>`).join('')}</div></details>` : `<span>${label}</span>`}<button data-a="${act}" data-n="1" aria-label="Ďalej" ${last ? 'disabled' : ''}>›</button></div>`;
const weekLabel = () => week >= monday(today()) ? 'Tento týždeň' : range(week);
const pager = (menu, items, cur) => when('week', weekLabel(), week >= monday(today()), menu, items, cur);
const dayName = d => d === today() ? 'Dnes' : d === addDays(today(), -1) ? 'Včera' : parse(d).toLocaleDateString('sk-SK', { weekday: 'long' });
const monthName = m => parse(`${m}-01`).toLocaleDateString('sk-SK', { month: 'long', year: 'numeric' });
const thisMonth = () => monthOf(today());
const head = (t, sub, week = true) => `<header><div><h1>${t}</h1><p>${sub}</p></div>${week ? pager() : ''}</header>`;
const setText = s => `${s.kg ? num(s.kg, 1) + ' kg × ' : ''}${num(s.reps)}`;
const delta = (x, unit, d = 0) => x === null ? '' : `<em class="${x < 0 ? 'down' : 'up'}">${x > 0 ? '+' : ''}${num(x, d)}${unit}</em>`;
const dni = x => delta(x, Math.abs(x) === 1 ? ' deň' : Math.abs(x) > 1 && Math.abs(x) < 5 ? ' dni' : ' dní');
const avatar = n => `<i class="ava" aria-hidden="true">${esc([...n.trim()][0]?.toUpperCase() || '?')}</i>`;

function scoreCard(s, prev) {
  return `<section class="card glow c4 score"><h2>Týždenné skóre</h2><strong>${s ? total(s.c) : '–'}</strong><span>zo 100 bodov ${s && prev ? delta(total(s.c) - total(prev.c), ' oproti minulému') : ''}</span></section>`;
}
function tiles(s, prev, goal) {
  const r = s.raw, p = prev?.raw, pct = k => Math.round((s.c[k] || 0) * 100);
  const t = (k, v, sub, d) => `<div class="tile"><b>${v}</b>${d || '<em>&nbsp;</em>'}<div class="bar"><i style="width:${pct(k)}%"></i></div><span>${NAMES[k]}<small>${sub}</small></span></div>`;
  const pts = k => s.c[k] === null ? 'neráta sa' : `${num(s.c[k] * WEIGHTS[k])} z ${WEIGHTS[k]} b.`;
  return `<section class="card c4"><h2>Z čoho je skóre</h2><div class="tiles">
    ${t('cons', `${r.train}${goal ? ` z ${goal}` : ''}`, pts('cons'), p && dni(r.train - p.train))}
    ${t('steps', num(r.stepsAvg), pts('steps'), p && delta(r.stepsAvg - p.stepsAvg, ' denne'))}
    ${t('prog', r.change === null ? '–' : `${r.change > 0 ? '+' : ''}${num(r.change * 100, 1)} %`, pts('prog'), r.change === null ? '<em>nie je s čím porovnať</em>' : '')}
    ${t('reg', `${num(s.c.reg * 7)} zo 7`, pts('reg'), p && dni(Math.round((s.c.reg - prev.c.reg) * 7)))}</div></section>`;
}
function liftCard(list, own) {
  return `<section class="card c4"><h2>${own ? 'Moje cviky' : 'Čo cvičil(a)'}</h2>${own ? seg('lifts', { week: 'Tento týždeň', best: 'Rekordy' }, lifts) : ''}
    ${list.length ? `<ul class="rows">${list.map(e => `<li><span>${esc(e.ex)}<small>${e.when || (e.ch === null ? 'prvé porovnanie nabudúce' : 'najlepšia séria')}</small></span><b>${setText(e)}${e.ch === null || e.ch === undefined ? '' : delta(e.ch * 100, ' %', 1)}</b></li>`).join('')}</ul>` : '<p class="hint">V tomto týždni zatiaľ nie je zapísaný žiadny cvik.</p>'}</section>`;
}
function records() {
  const out = {};
  for (const [d, x] of Object.entries(S.days)) for (const s of (x.sessions || []).flatMap(y => y.sets)) {
    const k = s.ex.trim().toLowerCase() + (s.kg > 0);
    if (!out[k] || strength(s) > strength(out[k])) out[k] = { ...s, when: short(d) };
  }
  return Object.values(out).slice(0, 12);
}
const chartCard = m => `<section class="card c12"><div class="top"><h2>Vývoj po týždňoch</h2>${seg('metric', m, metric)}</div><div id="chart"></div></section>`;
function paint() {
  const box = $('#chart'); if (!box) return;
  if (!series.length) { box.innerHTML = '<p class="hint">Graf sa ukáže po prvom zápise.</p>'; return; }
  const W = Math.max(260, box.clientWidth), H = 230, L = 52, R = 26, T = 46, B = 28, v = series.map(p => p[1]);
  let hi = Math.max(...v), lo = metric === 'weight' ? Math.min(...v) - 1 : 0; if (metric === 'weight') hi += 1; if (metric === 'score') hi = 100; if (hi <= lo) hi = lo + 1;
  const X = i => series.length < 2 ? (L + W - R) / 2 : L + i * (W - L - R) / (series.length - 1), Y = y => H - B - (y - lo) / (hi - lo) * (H - T - B);
  const pts = series.map((p, i) => [X(i), Y(p[1])]), line = pts.map(p => p.map(n => n.toFixed(1)).join()).join(' '), step = Math.ceil(series.length / (W / 62));
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Vývoj: ${series.map(p => `${short(p[0])} ${num(p[1], 1)}`).join(', ')}"><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--a)" stop-opacity=".34"/><stop offset="1" stop-color="var(--a)" stop-opacity="0"/></linearGradient></defs>
    ${[0, 1, 2].map(i => { const y = lo + (hi - lo) * i / 2; return `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}"/><text x="${L - 8}" y="${Y(y) + 4}" text-anchor="end">${num(y, hi - lo < 5 ? 1 : 0)}</text>`; }).join('')}
    ${pts.length > 1 ? `<polygon fill="url(#fill)" points="${X(0)},${H - B} ${line} ${X(pts.length - 1)},${H - B}"/><polyline points="${line}"/>` : ''}
    ${series.map((p, i) => (series.length - 1 - i) % step ? '' : `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${short(p[0])}</text>`).join('')}<line class="mark" y1="${T}" y2="${H - B}"/><circle r="6"/></svg><div class="tip"></div>`;
  const pick = i => {
    const [x, y] = pts[i], tip = box.querySelector('.tip'), c = box.querySelector('circle'), l = box.querySelector('.mark');
    c.setAttribute('cx', x); c.setAttribute('cy', y); l.setAttribute('x1', x); l.setAttribute('x2', x);
    tip.innerHTML = `${short(series[i][0])} <b>${num(series[i][1], 1)} ${{ score: 'b.', steps: 'krokov', tonnage: 'kg', weight: 'kg' }[metric]}</b>`;
    tip.style.left = `${Math.min(W - tip.offsetWidth, Math.max(0, x - tip.offsetWidth / 2))}px`;
  };
  pick(pts.length - 1);
  box.onpointermove = box.onpointerdown = e => { const x = e.clientX - box.getBoundingClientRect().left; pick(pts.reduce((b, p, i) => Math.abs(p[0] - x) < Math.abs(pts[b][0] - x) ? i : b, 0)); };
}
function dayList() {
  const d = S.days[date] || {}, del = (l, id, w) => `<button class="x" data-a="del" data-l="${l}" data-id="${id}" aria-label="Zmazať ${esc(w)}">×</button>`;
  if (!d.sessions?.length && !d.activities?.length) return '';
  return `<ul class="rows">${(d.sessions || []).map(s => `<li><span>Silový tréning<small>${esc(Object.entries(s.sets.reduce((a, x) => ((a[x.ex] ||= []).push(setText(x)), a), {})).map(([e, x]) => `${e}: ${x.join(', ')}`).join(' | '))}</small></span>${del('sessions', s.id, 'tréning')}</li>`).join('')}${(d.activities || []).map(a => `<li><span>${esc(a.type)}<small>${a.min} min, ${esc(a.hard)}</small></span>${del('activities', a.id, a.type)}</li>`).join('')}</ul>`;
}
// Stĺpce Po až Ne: v dennom pohľade vyberajú deň, v týždennom ho otvoria.
function weekBars() {
  const steps = bar === 'steps', goal = { steps: S.me.stepsGoal, sleep: S.me.sleepGoal, rate: 0 }[bar], unit = { steps: '', sleep: ' h', rate: ' z 10' }[bar], d = weekDays(week), v = d.map(x => S.days[x]?.[bar] || 0), on = v.filter(Boolean);
  const top = (bar === 'rate' ? 10 : Math.max(goal, ...v)) * 1.08, avg = on.length ? on.reduce((a, b) => a + b, 0) / on.length : 0;
  return `<section class="card c8"><div class="top"><h2>${span === 'day' ? 'Tento deň v týždni' : 'Týždeň po dňoch'}<small>${goal ? `Čiara je cieľ ${num(goal, 1)}${unit}. ` : ''}${on.length ? `Priemer ${num(avg, steps ? 0 : 1)}${unit} zo zapísaných dní` : 'Zatiaľ bez zápisu'}</small></h2>${seg('bar', { steps: 'Kroky', sleep: 'Spánok', rate: 'Kvalita spánku' }, bar)}</div>
    <div class="week">${goal ? `<div class="goal" style="bottom:${54 + goal / top * 130}px"></div>` : ''}${d.map((x, i) => `<button data-a="day" data-d="${x}" ${span === 'day' && x === date ? 'aria-current="date"' : ''} ${x > today() ? 'disabled' : ''} aria-label="${dayName(x)} ${short(x)}: ${num(v[i], 1)}${unit}${S.days[x]?.sessions?.length || S.days[x]?.activities?.length ? ', s tréningom' : ''}"><i class="${v[i] >= (goal || 7) ? 'hit' : ''}" style="height:${Math.round(v[i] / top * 130)}px"></i><b>${DAYS[i]}</b><small>${parse(x).getDate()}.</small><u class="${S.days[x]?.sessions?.length || S.days[x]?.activities?.length ? 'on' : ''}"></u></button>`).join('')}</div><p class="hint">Bodka je deň s tréningom.${span === 'week' ? ' Ťukni na deň a otvorí sa.' : ''}</p></section>`;
}
function dayTiles() {
  const d = S.days[date] || {}, sets = (d.sessions || []).flatMap(x => x.sets), min = (d.activities || []).reduce((a, x) => a + x.min, 0);
  const t = (n, v, g, sub) => `<div class="tile"><b>${v}</b><div class="bar"><i style="width:${Math.min(100, g * 100)}%"></i></div><span>${n}<small>${sub}</small></span></div>`;
  return `<section class="card c4 glow"><h2>${dayName(date)} v skratke</h2><div class="tiles">${t('Kroky', num(d.steps || 0), (d.steps || 0) / S.me.stepsGoal, `cieľ ${num(S.me.stepsGoal)}`)}${t('Spánok', `${num(d.sleep || 0, 1)} h`, (d.sleep || 0) / S.me.sleepGoal, d.rate ? `pocit ${d.rate} z 10` : `cieľ ${num(S.me.sleepGoal, 1)} h`)}${t('Posilňovanie', num(sets.reduce((a, x) => a + x.kg * x.reps, 0)) + ' kg', sets.length ? 1 : 0, `počet sérií: ${sets.length}`)}${t('Iná aktivita', `${num(min)} min`, min / 20, 'ráta sa od 20 min')}</div></section>`;
}
function logCards() {
  const d = S.days[date] || {}, sets = S.draft?.sets || [], last = sets.at(-1), ex = prefill || last?.ex || '', list = dayList();
  return `<section class="card c4" id="log"><h2>Kroky</h2><form data-f="steps">${field('Koľko krokov', 'steps', d.steps || '', int)}<button class="main">Uložiť kroky</button></form></section>
    <section class="card c8"><h2>Spánok</h2><div class="split"><form data-f="sleep">${field('Koľko hodín', 'sleep', d.sleep || '', dec)}<button class="main">Uložiť spánok</button></form>
      <div role="group" aria-labelledby="ratel"><p class="lab" id="ratel">Ako si sa vyspal? 1 je zle, 10 výborne</p><div class="rate">${Array.from({ length: 10 }, (_, i) => `<button data-a="rate" data-k="${i + 1}" aria-pressed="${d.rate === i + 1}">${i + 1}</button>`).join('')}</div></div></div></section>
    <section class="card c8" id="gym"><h2>Silový tréning</h2>
      <form data-f="set">${field('Cvik', 'ex', ex, 'required maxlength="50" autocomplete="off" placeholder="Napíš názov cviku"')}<p class="hint" id="prev">${prev(ex)}</p>
      <div class="duo">${field('Váha (kg)', 'kg', last?.ex === ex ? last.kg || '' : '', dec)}${field('Opakovania', 'reps', last?.ex === ex ? last.reps : '', int + ' required')}</div><button>Pridať sériu</button></form>
      ${sets.length ? `<ul class="rows">${sets.map((s, i) => `<li><span>${esc(s.ex)}</span><b>${setText(s)}</b><button class="x" data-a="undraft" data-i="${i}" aria-label="Zmazať sériu">×</button></li>`).join('')}</ul><button class="main" data-a="finish">Uložiť tréning na ${short(S.draft.date)}</button>` : ''}</section>
    <section class="card c4"><h2>Iná aktivita</h2><form data-f="act"><label>Druh<select name="type">${ACT.map(a => `<option>${a}</option>`).join('')}</select></label><div class="duo">${field('Minúty', 'min', '', int + ' required')}<label>Náročnosť<select name="hard"><option>ľahká</option><option selected>stredná</option><option>ťažká</option></select></label></div><button class="main">Pridať aktivitu</button></form></section>
    ${list ? `<section class="card c12"><h2>Čo si v tento deň cvičil</h2>${list}</section>` : ''}`;
}
function checkin() {
  const by = {}; for (const p of pics) if (isBody(p)) by[monday(p.date)] = p;
  const cur = by[week], older = Object.keys(by).filter(w => w < week).sort(), old = older.includes(cmp) ? cmp : older.at(-1);
  const m = S.measures[week] || {}, before = S.measures[Object.keys(S.measures).sort().filter(w => w < week).at(-1)] || {};
  const img = (p, t) => `<figure><figcaption>${t}</figcaption>${p ? `<img src="${esc(p.data)}" alt="Fotka postavy, ${t}"><button class="x" data-a="delpic" data-id="${esc(p.id)}" aria-label="Zmazať fotku">×</button>` : '<div class="empty">Zatiaľ bez fotky</div>'}</figure>`;
  return `<section class="card c8" id="checkin"><h2>Fotka a miery týždňa</h2><div class="split"><div>
    <div class="compare">${old ? img(by[old], range(old)) : ''}${img(cur, range(week))}</div>
    ${older.length > 1 ? `<label>Porovnať s týždňom<select data-c="cmp">${older.map(w => `<option value="${w}" ${w === old ? 'selected' : ''}>${range(w)} ${w.slice(0, 4)}</option>`).join('')}</select></label>` : ''}
    <label class="btn">${cur ? 'Vymeniť fotku' : 'Pridať fotku týždňa'}<input type="file" accept="image/*" data-c="photo" hidden></label></div>
    <form data-f="meas"><div class="duo">${Object.entries(MEAS).map(([k, n]) => field(n + (m[k] && before[k] ? `, ${m[k] >= before[k] ? '+' : ''}${num(m[k] - before[k], 1)}` : ''), k, m[k] || '', dec)).join('')}</div><button class="main">Uložiť miery</button><p class="hint">Stačí raz za týždeň. Vidíš to len ty, do súhrnu to nejde.</p></form></div></section>`;
}
const HOW = `<p><b>Tréningy, 35 b.</b> Tréningové dni voči tvojmu plánu. Ráta sa silový tréning alebo aktivita aspoň 20 minút.</p><p><b>Kroky, 25 b.</b> Denný priemer voči tvojmu cieľu.</p><p><b>Sila, 25 b.</b> Zmena v tvojich cvikoch oproti tvojmu najlepšiemu výkonu za 4 predošlé týždne. Udržanie dáva 15 b. Na plný počet stačí začiatočníkovi +2 %, mierne pokročilému +1 % a pokročilému +0,5 %. Tieto hranice sú náš dohodnutý odhad.</p><p><b>Spánok, 15 b.</b> Dni, keď si splnil svoj cieľ spánku.</p><p>Nad 100 % cieľa sa body nepridávajú. Ak sa sila nemá s čím porovnať, vynechá sa a zvyšok sa prepočíta na 100. Váha, miery ani vzhľad sa nehodnotia.</p>`;
const profile = m => field('Meno alebo prezývka', 'name', m.name, 'required maxlength="30"') + `<label>Skúsenosti s posilňovaním<select name="level">${['Začiatočník (do 1 roka)', 'Mierne pokročilý (1 až 3 roky)', 'Pokročilý (viac ako 3 roky)'].map((l, i) => `<option value="${i + 1}" ${m.level === i + 1 ? 'selected' : ''}>${l}</option>`).join('')}</select></label><div class="duo">${field('Tréningy za týždeň', 'trainGoal', m.trainGoal || 3, 'type="number" min="2" max="7" required')}${field('Spánok (h)', 'sleepGoal', m.sleepGoal || 7, 'type="number" min="5" max="12" step="0.5" required')}</div>${field('Kroky za deň', 'stepsGoal', m.stepsGoal || 8000, 'type="number" min="5000" max="50000" step="500" required')}`;
const logged = w => weekDays(w).some(d => S.days[d]);
const GOALS = { train: 'Počet tréningových dní', steps: 'Kroky spolu za mesiac', lift: 'Váha na cviku', weight: 'Telesná váha', own: 'Vlastný cieľ' };
const pctBar = (p, pace) => `<div class="bar big"><i style="width:${Math.round(p * 100)}%"></i>${pace > 0 && pace < 1 ? `<u style="left:${pace * 100}%"></u>` : ''}</div>`;
function goalForm(g) {
  const t = gtype || g?.type || 'train', same = g?.type === t ? g : {}, w = S.measures[Object.keys(S.measures).sort().filter(k => S.measures[k].weight).at(-1)]?.weight || '';
  const body = { train: () => field('Koľko dní chceš cvičiť', 'target', same.target || S.me.trainGoal * 4, 'type="number" min="1" max="31" required'), steps: () => field('Koľko krokov spolu', 'target', same.target || S.me.stepsGoal * monthDays(month).length, 'type="number" min="1000" max="5000000" step="1000" required'),
    lift: () => field('Cvik, rovnako ako ho píšeš v tréningu', 'ex', same.ex, 'required maxlength="50" autocomplete="off"') + `<div class="duo">${field('Teraz (kg)', 'start', same.start, dec + ' required')}${field('Cieľ (kg)', 'target', same.target, dec + ' required')}</div>`,
    weight: () => `<div class="duo">${field('Na začiatku (kg)', 'start', same.start || w, dec + ' required')}${field('Cieľ (kg)', 'target', same.target, dec + ' required')}</div><p class="hint">Ostatní uvidia len percento, nie kilá.</p>`,
    own: () => field('Čo chceš dosiahnuť', 'text', same.text, 'required maxlength="80" autocomplete="off" placeholder="Napríklad zabehnúť 10 km"') + '<p class="hint">Percento si budeš posúvať sám.</p>' }[t]();
  return `<form data-f="goal"><label>Druh cieľa<select name="type" data-c="gtype">${Object.entries(GOALS).map(([k, n]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${body}<button class="main">${g ? 'Zmeniť cieľ' : 'Stanoviť cieľ'}</button></form>`;
}
function goalCard() {
  const g = S.goals[month], p = goalProgress(S, month), now = thisMonth(), days = monthDays(month), gone = month < now ? 1 : month > now ? 0 : days.indexOf(today()) / days.length, left = days.length - days.indexOf(today());
  if (!g) return `<section class="card glow c8" id="goal"><h2>Cieľ na ${monthName(month)}</h2>${month < now ? '<p>V tomto mesiaci si nemal stanovený cieľ.</p>' : goalForm()}</section>`;
  const state = month < now ? (p.pct >= 1 ? 'Splnené' : 'Mesiac sa skončil') : month > now ? 'Začína sa prvého' : p.pct >= 1 ? 'Splnené ešte pred koncom mesiaca' : `Zostáva ${left} ${left === 1 ? 'deň' : left < 5 ? 'dni' : 'dní'} vrátane dneška`;
  return `<section class="card glow c8 score" id="goal"><h2>Cieľ na ${monthName(month)}</h2><p class="what">${esc(p.label)}${g.type === 'weight' ? `, ${num(g.start, 1)} → ${num(g.target, 1)} kg` : ''}</p><strong>${Math.round(p.pct * 100)} %</strong>${pctBar(p.pct, gone)}<span>${p.now === null ? '' : `Teraz ${num(p.now, 1)}${p.unit}. `}${state}.${gone > 0 && gone < 1 ? ' Zvislá čiara ukazuje, koľko z mesiaca už ubehlo.' : ''}</span>
    ${g.type === 'own' && month <= now ? `<form data-f="gpct"><label>Koľko z cieľa máš hotové<input type="range" name="pct" min="0" max="100" step="5" value="${g.pct}"></label><button>Uložiť postup</button></form>` : ''}
    ${month >= now ? `<details ${gtype ? 'open' : ''}><summary>Zmeniť cieľ</summary>${goalForm(g)}</details>` : ''}</section>`;
}
function monthView() {
  const s = monthStats(S, month), pm = addMonths(month, -1), p = month < thisMonth() && monthDays(pm).some(d => S.days[d]) ? monthStats(S, pm) : null;
  if (month > thisMonth()) return `<div class="grid">${goalCard()}</div>`;
  const shots = pics.filter(x => isBody(x) && monthOf(addDays(monday(x.date), 6)) === month).sort((a, b) => a.date.localeCompare(b.date)), row = (n, k, u = '') => `<li><span>${n}</span><b>${s[k] === null ? '–' : num(s[k]) + u}${p && s[k] !== null && p[k] !== null ? delta(s[k] - p[k], u) : ''}</b></li>`;
  return `<div class="grid">${goalCard()}<section class="card c4"><h2>${month < thisMonth() ? 'Tvoj recap' : 'Mesiac zatiaľ'}${p ? '<small>rozdiel oproti predošlému mesiacu</small>' : ''}</h2><ul class="rows">${row('Tréningové dni', 'train')}${row('Kroky', 'steps')}${row('Zdvihnuté', 'tonnage', ' kg')}${row('Iné aktivity', 'minutes', ' min')}${row('Priemerné týždenné skóre', 'score')}</ul></section>
    ${shots.length > 1 ? `<section class="card c8"><h2>Začiatok a koniec mesiaca</h2><div class="compare">${[shots[0], shots.at(-1)].map(x => `<figure><figcaption>${range(monday(x.date))}</figcaption><img src="${esc(x.data)}" alt="Fotka postavy, ${range(monday(x.date))}"></figure>`).join('')}</div><p class="hint">Fotky vidíš len ty.</p></section>` : ''}
    <section class="card c4"><h2>Kto ako</h2><p>Porovnanie cieľov všetkých za tento mesiac.</p><button data-a="recap">Otvoriť mesačný leaderboard</button></section></div>`;
}
function monthBoard() {
  const rows = [{ ...monthStats(S, month), id: S.me.id, name: S.me.name }, ...Object.entries(S.people).filter(([, p]) => p.months?.[month]).map(([id, p]) => ({ ...p.months[month], id, name: p.name }))];
  const f = r => rank === 'goal' ? (r.g ? r.g.pct * 100 : -1) : r.score ?? -1, done = month < thisMonth(), missing = Object.values(S.people).filter(p => !p.months?.[month]);
  rows.sort((a, b) => f(b) - f(a));
  const best = k => { const m = Math.max(...rows.map(r => r[k] ?? 0)); return m > 0 ? `${rows.filter(r => r[k] === m).map(r => esc(r.name)).join(', ')}<small>${num(m)}</small>` : ''; }, top = rows.filter(r => f(r) >= 0 && f(r) === f(rows[0]));
  return `<div class="grid"><section class="card c8"><h2>${done ? 'Recap' : 'Priebežne'}: ${monthName(month)}</h2>${seg('rank', { goal: 'Splnený cieľ', score: 'Priemerné skóre' }, rank)}
    ${done && rows.length > 1 && top.length ? `<p class="what">Najlepšie: <mark>${top.map(r => esc(r.name)).join(', ')}</mark></p>` : ''}
    <ol class="rank">${rows.map(r => `<li><button data-tab="${r.id === S.me.id ? 'me' : r.id}"><b>${f(r) < 0 ? '–' : 1 + rows.filter(o => f(o) > f(r)).length}</b>${avatar(r.name)}<span>${esc(r.name)}${r.id === S.me.id ? ' (ty)' : ''}<small>${r.g ? esc(r.g.label) : 'bez cieľa'}</small>${rank === 'goal' && r.g ? pctBar(r.g.pct) : ''}</span><strong>${f(r) < 0 ? '–' : num(f(r)) + (rank === 'goal' ? ' %' : ' <small>b.</small>')}</strong></button></li>`).join('')}</ol>
    <p class="hint">Každý sa meria voči cieľu, ktorý si stanovil sám.${missing.length ? ` Chýba súhrn: ${missing.map(p => esc(p.name)).join(', ')}.` : ''}</p></section>
    <div class="stack c4">${rows.length > 1 ? `<section class="card glow"><h2>Najviac v mesiaci</h2><ul class="rows">${[['Tréningové dni', 'train'], ['Kroky', 'steps'], ['Zdvihnuté kg', 'tonnage'], ['Minúty aktivít', 'minutes']].filter(([, k]) => best(k)).map(([n, k]) => `<li><span>${n}</span><b>${best(k)}</b></li>`).join('')}</ul></section>` : ''}${exchange()}</div></div>`;
}
const exchange = () => `<section class="card"><h2>Výmena súhrnov</h2><p>Pošli svoj odkaz do skupiny a vlož sem odkazy od ostatných.</p><button class="main" data-a="share">Poslať môj súhrn</button><p class="hint">Kto odkaz dostane, vidí v ňom meno, body, týždenné a mesačné čísla, mesačný cieľ, cviky a tvoje tipy. Váha, miery ani fotky v ňom nie sú.</p>
      <form data-f="import"><label>Odkazy od ostatných<textarea name="text" rows="3" required placeholder="Môžeš vložiť aj viac naraz"></textarea></label><button>Pridať do porovnania</button></form></section>`;
const srcLink = k => `<a href="${SOURCES[k][1]}" target="_blank" rel="noopener noreferrer">${SOURCES[k][0]}</a>`;
function adviceCard() {
  const L = { good: 'Drž', up: 'Zlepši', down: 'Uber', none: 'Málo dát' };
  return `<section class="card c12"><h2>Čo na to štúdie<small>${week >= monday(today()) ? 'Týždeň ešte beží, hodnotenie sa bude meniť.' : 'Vyhodnotenie celého týždňa.'}</small></h2><div class="advice">${evaluate(S, week).map(a => `<div class="tile ${a.s}"><em>${L[a.s]}</em><b>${a.t}</b><p>${esc(a.text)}</p>${srcLink(a.src)}</div>`).join('')}</div><p class="hint">Platí pre zdravých dospelých. Hranice pre pocit zo spánku a pre „Uber“ sú náš odhad. Pri bolesti alebo dlhej únave choď za lekárom.</p></section>`;
}
const hasPhoto = w => pics.some(p => isBody(p) && monday(p.date) === w);

const V = {
  start() {
    return `<div class="grid start">${`<section class="card glow c12"><h1>Tréning OS</h1><p>Zapisuj si tréning, kroky a spánok, raz za týždeň sa odfoť a zmeraj. V nedeľu sa porovnáte férovo: každý voči vlastným cieľom.</p></section>`}
    <form data-f="me" class="card c12">${profile({})}<button class="main">Začať</button></form></div>
    <p class="hint">Bez účtu a hesla. Zápisy a fotky zostávajú v tomto zariadení. Na iPhone si stránku najprv pridaj na plochu (Zdieľať, Pridať na plochu) a začni až v nej, lebo Safari a ikona na ploche môžu mať oddelené dáta.</p>
    <label class="link">Mám zálohu, chcem ju obnoviť<input type="file" accept="application/json,.json" data-c="restore" hidden></label>`;
  },
  me() {
    const day = span === 'day', mon = span === 'month';
    const spans = { day: 'Deň', week: 'Týždeň', month: 'Mesiac' }, pick = day ? when('step', `${dayName(date)}, ${short(date)}`, date >= today(), 'span', spans, span) : mon ? when('month', monthName(month), month >= addMonths(thisMonth(), 1), 'span', spans, span) : pager('span', spans, span);
    const top = `<header><div><h1>Vitaj, <mark>${esc(S.me.name)}</mark></h1><p>${day ? 'Čo si spravil v jeden deň.' : mon ? 'Tvoj cieľ a recap za mesiac.' : 'Ako ti vyšiel celý týždeň.'}</p></div>${pick}</header>`;
    if (mon) return top + monthView();
    if (day) return top + `<div class="grid">${dayTiles()}${weekBars()}${logCards()}</div>`;
    const s = summarize(S, week), pw = addDays(week, -7), prev = logged(pw) ? summarize(S, pw) : null, r = S.reviews[week] || {};
    if (metric === 'weight') series = Object.keys(S.measures).sort().filter(w => S.measures[w].weight && w <= week).slice(-12).map(w => [w, S.measures[w].weight]);
    else series = Array.from({ length: 12 }, (_, i) => addDays(week, (i - 11) * 7)).filter(logged).map(w => { const x = summarize(S, w); return [w, metric === 'score' ? total(x.c) : metric === 'steps' ? x.raw.stepsAvg : x.raw.tonnage]; });
    return top + `<div class="grid">
      ${scoreCard(s, prev)}${weekBars()}
      ${tiles(s, prev, S.me.trainGoal)}${liftCard(lifts === 'best' ? records() : exercises(S.days, week), true)}
      ${hasPhoto(week) ? `<section class="card c4"><h2>Spolu za týždeň</h2><ul class="rows"><li><span>Zdvihnuté</span><b>${num(s.raw.tonnage)} kg</b></li><li><span>Iné aktivity</span><b>${num(s.raw.minutes)} min</b></li></ul></section>` : '<section class="card arc c4"><h2>Fotka týždňa</h2><p>Jedna fotka a miery za týždeň, nech vidíš progres.</p><button class="main" data-a="go" data-k="checkin">Odfotiť sa a zmerať</button></section>'}
      ${adviceCard()}
      ${chartCard({ score: 'Skóre', steps: 'Kroky denne', tonnage: 'Zdvihnuté kg', weight: 'Váha' })}
      ${checkin()}
      <form class="card c4" data-f="review"><h2>Týždenný update</h2>${[['good', 'Čo išlo?'], ['bad', 'Čo nešlo?'], ['focus', 'Na čo sa zameriaš?']].map(([k, l]) => `<label>${l}<textarea name="${k}" rows="2" maxlength="500">${esc(r[k])}</textarea></label>`).join('')}<button class="main">Uložiť update</button><p class="hint">Update vidíš len ty.</p></form></div>`;
  },
  person(p, id) {
    const s = p.weeks[week], prev = p.weeks[addDays(week, -7)], pm = monthOf(addDays(week, 6)), g = p.months?.[pm]?.g; if (metric === 'weight') metric = 'score';
    series = Object.values(p.weeks).sort((a, b) => a.week.localeCompare(b.week)).slice(-12).map(x => [x.week, metric === 'score' ? total(x.c) : metric === 'steps' ? x.raw.stepsAvg : x.raw.tonnage]);
    return head(`<mark>${esc(p.name)}</mark>`, 'Údaje z posledného súhrnu, ktorý ti prišiel.') + `<div class="grid">
      ${s ? `<div class="stack c4">${scoreCard(s, prev)}<section class="card c4"><h2>Spolu za týždeň</h2><ul class="rows"><li><span>Zdvihnuté</span><b>${num(s.raw.tonnage)} kg</b></li><li><span>Iné aktivity</span><b>${num(s.raw.minutes)} min</b></li></ul></section></div>${liftCard(s.ex || [], false)}${tiles(s, prev)}` : '<section class="card c12"><p>Súhrn za tento týždeň ešte neprišiel.</p><button data-tab="board">Vložiť odkaz</button></section>'}
      ${g ? `<section class="card c12"><h2>Cieľ na ${monthName(pm)}</h2><p class="what">${esc(g.label)}, splnené na ${Math.round(g.pct * 100)} %</p>${pctBar(g.pct)}</section>` : ''}
      ${chartCard({ score: 'Skóre', steps: 'Kroky', tonnage: 'Zdvihnuté kg' })}
      ${tipCards((p.tips || []).map(t => ({ ...t, by: p.name, photo: `${id}-${t.i}` })))}</div><button data-a="delperson" data-id="${id}">Odstrániť z porovnania</button>`;
  },
  board() {
    const mon = bspan === 'month'; if (mon && month > thisMonth()) month = thisMonth();
    const top = `<header><div><h1>Leaderboard</h1><p>Každý voči vlastným cieľom, ako HDP na obyvateľa v parite kúpnej sily.</p></div>${mon ? when('month', monthName(month), month >= thisMonth(), 'bspan', { week: 'Týždeň', month: 'Mesiac' }, bspan) : pager('bspan', { week: 'Týždeň', month: 'Mesiac' }, bspan)}</header>`;
    if (mon) return top + monthBoard();
    const rows = [summarize(S, week), ...Object.values(S.people).map(p => p.weeks[week]).filter(Boolean)];
    const M = { fair: ['Férové skóre', s => total(s.c), 'b.'], tonnage: ['Zdvihnuté kg', s => s.raw.tonnage, 'kg'], stepsAvg: ['Kroky', s => s.raw.stepsAvg, 'denne'] }, f = M[mode][1];
    rows.sort((a, b) => f(b) - f(a));
    const missing = Object.values(S.people).filter(p => !p.weeks[week]);
    const best = k => { const r = rows.filter(s => s.c[k] !== null), m = Math.max(...r.map(s => s.c[k])); return m > 0 ? r.filter(s => s.c[k] === m).map(s => esc(s.name)).join(', ') : ''; };
    return top + `<div class="grid">
      <section class="card c8">${seg('mode', Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m[0]])), mode)}<ol class="rank">${rows.map(s => `<li><button data-tab="${s.id === S.me.id ? 'me' : s.id}"><b>${1 + rows.filter(o => f(o) > f(s)).length}</b>${avatar(s.name)}<span>${esc(s.name)}${s.id === S.me.id ? ' (ty)' : ''}</span><strong>${num(f(s))} <small>${M[mode][2]}</small></strong></button></li>`).join('')}</ol>
      <p class="hint">${mode === 'fair' ? '' : 'Absolútne číslo pre zaujímavosť. O víťazovi rozhoduje férové skóre.'}${missing.length ? ` Chýba súhrn: ${missing.map(p => esc(p.name)).join(', ')}.` : ''}</p><details><summary>Ako sa počíta skóre</summary>${HOW}</details></section>
      <div class="stack c4">${rows.length > 1 ? `<section class="card glow"><h2>Najlepší v týždni</h2><ul class="rows">${Object.keys(WEIGHTS).filter(best).map(k => `<li><span>${NAMES[k]}</span><b>${best(k)}</b></li>`).join('')}</ul></section>` : ''}
${exchange()}</div></div>`;
  },
  tips() {
    const T = { ex: 'Tipy na cviky', food: 'Tipy na jedlo', others: 'Čo cvičia ostatní', science: 'Podľa štúdií' };
    const sub = { ex: 'Cviky, ktoré si navzájom odporúčate.', food: 'Jedlá, ktoré sa vám osvedčili.', others: 'Najlepšie série z posledného súhrnu. Ťukni na cvik a vyskúšaj ho.', science: 'Čo sa oplatí a čo netreba preháňať.' };
    const top = `<header><div><h1>${T[tsec]}</h1><p>${sub[tsec]}</p></div><details class="menu dots"><summary aria-label="Vybrať druh tipov"><i></i><i></i><i></i></summary><div>${Object.entries(T).map(([k, n]) => `<button data-a="tsec" data-k="${k}" aria-pressed="${k === tsec}">${n}</button>`).join('')}</div></details></header>`;
    if (tsec === 'science') return top + `<div class="grid">${[['sleep', 'Spánok a regenerácia'], ['move', 'Pohyb a tréning'], ['food', 'Jedlo']].map(([g, n]) => `<section class="card c4"><h2>${n}</h2>${FACTS.filter(f => f[0] === g).map(f => `<div class="fact"><b>${f[1]}</b><p>${f[2]}</p>${srcLink(f[3])}</div>`).join('')}</section>`).join('')}</div><p class="hint">Pre zdravých dospelých. Je to výber z väčších prehľadov a odporúčaní, nie úplný prehľad výskumu.</p>`;
    if (tsec === 'others') {
      const cards = Object.entries(S.people).map(([id, p]) => { const s = Object.values(p.weeks).sort((a, b) => a.week.localeCompare(b.week)).at(-1); return s?.ex?.length ? `<section class="card c4"><button class="who" data-tab="${id}">${avatar(p.name)}<span>${esc(p.name)}<small>${range(s.week)}, tréningové dni: ${s.raw.train}</small></span></button><div class="lifts">${s.ex.map(e => `<button data-a="try" data-k="${esc(e.ex)}"><span>${esc(e.ex)}</span><strong>${e.kg ? `${num(e.kg, 1)}<small>kg × ${num(e.reps)}</small>` : `${num(e.reps)}<small>opakovaní</small>`}</strong>${e.ch === null ? '' : delta(e.ch * 100, ' %', 1)}</button>`).join('')}</div></section>` : ''; }).join('');
      return top + `<div class="grid">${cards || '<section class="card c12"><p>Zatiaľ tu nič nie je. Pridaj súhrny ostatných v Leaderboarde.</p><button data-tab="board">Otvoriť Leaderboard</button></section>'}</div>`;
    }
    const food = tsec === 'food', all = [...S.tips.map((t, i) => ({ ...t, by: S.me.name, own: i })).reverse(), ...Object.entries(S.people).flatMap(([id, p]) => (p.tips || []).map(t => ({ ...t, by: p.name, photo: `${id}-${t.i}` })))].filter(t => (t.k === 'food') === food);
    return top + `<div class="grid"><form class="card c4" data-f="tip"><h2>${food ? 'Odporučiť jedlo' : 'Odporučiť cvik'}</h2>${field(food ? 'Jedlo' : 'Cvik', 'ex', '', 'required maxlength="50" autocomplete="off"')}<label>${food ? 'Z čoho je a kedy sa hodí' : 'Prečo je dobrý, na čo si dať pozor'}<textarea name="note" rows="3" maxlength="160"></textarea></label><label>Fotka, ako to vyzerá (nepovinné)<input type="file" name="photo" accept="image/*"></label>${field(food ? 'Odkaz na recept (nepovinné)' : 'Odkaz na video (nepovinné)', 'url', '', 'type="url" maxlength="300" placeholder="https://" autocomplete="off"')}<button class="main">Pridať tip</button><p class="hint">Text príde ostatným s tvojím súhrnom. Ak chceš poslať aj fotku, ťukni pri tipe na Poslať.</p></form>
      ${all.length ? `<div class="tipgrid c8">${tipCards(all)}</div>` : `<section class="card c8"><p class="hint">Zatiaľ tu nie je žiadny tip. Pridaj prvý.</p></section>`}</div>`;
  },
  settings() {
    return head('Nastavenia', 'Profil, farba a záloha.', false) + `<div class="grid"><form class="card c4" data-f="me"><h2>Môj profil</h2>${profile(S.me)}<button class="main">Uložiť profil</button></form>
      <section class="card c4"><h2>Farba</h2><div class="colors">${Object.entries(COLORS).map(([k, n]) => `<button data-a="color" data-k="${k}" data-color="${k}" aria-pressed="${k === (S.color || 'ice')}"><i></i>${n}</button>`).join('')}</div></section>
      <section class="card c4"><h2>Záloha</h2><p>Dáta sú len v tomto zariadení. Ak vymažeš dáta prehliadača alebo stratíš telefón, prídeš o ne. Raz za čas si ulož zálohu. Sú v nej aj fotky.</p><button class="main" data-a="backup">Stiahnuť zálohu</button><label class="link">Obnoviť zo zálohy<input type="file" accept="application/json,.json" data-c="restore" hidden></label></section></div>`;
  }
};
function tipCards(list) {
  return list.map(t => { const u = safeUrl(t.url), p = pics.find(x => x.kind === 'tip' && x.id === t.photo); return `<section class="card c4 tipcard">${p ? `<img src="${esc(p.data)}" alt="${esc(t.ex)}">` : ''}<p class="by">${avatar(t.by)}${esc(t.by)} odporúča</p><h2>${esc(t.ex)}</h2>${t.note ? `<p>${esc(t.note)}</p>` : ''}<div class="acts">${t.k === 'food' ? '' : `<button data-a="try" data-k="${esc(t.ex)}">Vyskúšať</button>`}${u ? `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t.k === 'food' ? 'Recept' : 'Video'}: ${esc(new URL(u).hostname.replace(/^www\./, ''))}</a>` : ''}${t.own !== undefined ? `<button data-a="sendtip" data-i="${t.own}">Poslať</button><button class="x" data-a="deltip" data-i="${t.own}" aria-label="Zmazať tip">×</button>` : ''}</div></section>`; }).join('');
}
function prev(ex) {
  const k = ex.trim().toLowerCase(); if (!k) return '';
  const h = Object.entries(S.days).filter(([d]) => d < date).sort(([a], [b]) => b.localeCompare(a)).map(([d, x]) => [d, (x.sessions || []).flatMap(s => s.sets).filter(s => s.ex.trim().toLowerCase() === k)]).filter(x => x[1].length);
  if (!h.length) return 'Tento cvik zapisuješ prvýkrát.';
  const best = h.flatMap(x => x[1]).reduce((a, b) => strength(b) > strength(a) ? b : a);
  return esc(`Naposledy ${short(h[0][0])}: ${h[0][1].map(setText).join(', ')}. Rekord: ${setText(best)}.`);
}
function nav() {
  const b = (k, n, i) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ''}>${i}<span>${n}</span></button>`, ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  $('nav').innerHTML = `<p class="logo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6M7 6v12M17 6v12M21 9v6M7 12h10"/></svg>Tréning OS</p>${b('me', esc(S.me.name), avatar(S.me.name))}${b('board', 'Leaderboard', ic('M5 20v-7M12 20V4M19 20v-10'))}${b('tips', 'Tipy', ic('M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.8.8 1 1.500 1 2.500h6c0-1 .2-1.700 1-2.500A6 6 0 0 0 12 3z'))}<h3>Ľudia</h3>${Object.entries(S.people).map(([id, p]) => b(id, esc(p.name), avatar(p.name))).join('') || '<p class="none">Pribudnú s prvým odkazom.</p>'}<div class="gap"></div>${b('settings', 'Nastavenia', ic('M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4'))}`;
}
const inputs = () => [...view.querySelectorAll('form[data-f] :is(input,textarea,select)')].filter(e => e.name && e.type !== 'file').map(e => [`${e.form.dataset.f}.${e.name}`, e]);
const orig = e => e.tagName === 'SELECT' ? ([...e.options].find(o => o.defaultSelected) || e.options[0]).value : e.defaultValue;
// Pri prekreslení nestratíme rozpísané polia v ostatných formulároch.
function draw(saved) {
  const now = [tab, tsec, span, date, week, month].join(), keep = now === ctx ? inputs().filter(([k, e]) => k.split('.')[0] !== saved && e.value !== orig(e)).map(([k, e]) => [k, e.value]) : [];
  document.documentElement.dataset.color = S.color || 'ice'; document.body.classList.toggle('in', !!S.me);
  $('nav').hidden = !S.me; if (S.me) { if (!V[tab] && !S.people[tab]) tab = 'me'; nav(); }
  view.innerHTML = !S.me ? V.start() : S.people[tab] ? V.person(S.people[tab], tab) : V[tab]();
  const fields = new Map(inputs()); for (const [k, v] of keep) if (fields.has(k)) fields.get(k).value = v;
  ctx = now; paint();
}
function open(t) { tab = t; draw(); scrollTo(0, 0); $('nav [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
const go = id => $('#' + id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
// V nedeľu za tento týždeň, v pondelok a utorok ešte za minulý, ak sa v ňom niečo zapisovalo.
function remind() {
  if (!S.me || $('#ask').open) return;
  const ask = (d, h, t, b) => { const a = $('#ask'); delete a.dataset.w; delete a.dataset.m; Object.assign(a.dataset, d); a.querySelector('h2').textContent = h; a.querySelector('p').textContent = t; a.querySelector('.main').textContent = b; save(S); a.showModal(); };
  // Prvý týždeň v mesiaci raz ponúkne recap za minulý mesiac.
  const pm = addMonths(thisMonth(), -1);
  if (+today().slice(8) <= 7 && S.recap !== pm && (S.goals[pm] || monthDays(pm).some(d => S.days[d]))) { S.recap = pm; return ask({ m: pm }, `Recap: ${monthName(pm)}`, 'Pozri si, ako ti vyšiel mesiac. Potom pošli súhrn ostatným a stanov si nový cieľ.', 'Otvoriť recap'); }
  if (S.asked === today()) return;
  const wd = parse(today()).getDay(), w = wd === 0 ? monday(today()) : wd <= 2 ? addDays(monday(today()), -7) : null;
  if (!w || hasPhoto(w) || (wd && !logged(w))) return;
  S.asked = today(); ask({ w }, 'Čas na fotku týždňa', `Týždeň ${range(w)}: pridaj jednu fotku a miery, nech vidíš progres.`, 'Odfotiť sa a zmerať');
}
const addPic = async file => {
  const w = week, data = await shrink(file), old = pics.filter(p => isBody(p) && monday(p.date) === w), p = { id: uid(), date: w, kind: 'week', data };
  await photos.put(p); for (const o of old) await photos.del(o.id);
  pics = [...pics.filter(x => !old.includes(x)), p];
};
async function take(text) {
  let n = 0, got = 0, own = 0, err = null;
  for (const part of text.split(/\s+/).filter(x => /#[tp]=/.test(x) || /^[\w-]{60,}$/.test(x))) try {
    if (part.includes('#p=')) {
      const d = decodeTip(part); if (d.id === S.me.id) { own++; continue; }
      const p = S.people[d.id] ||= { name: d.name, weeks: {} }, id = `${d.id}-${d.tip.i}`;
      p.tips = [...(p.tips || []).filter(t => t.i !== d.tip.i), { ...d.tip, direct: true }]; tsec = d.tip.k; got++;
      if (d.photo) { const f = { id, date: today(), kind: 'tip', data: d.photo }; await photos.put(f); pics = [...pics.filter(x => x.id !== id), f]; }
      continue;
    }
    const { tips, mo, ...s } = decode(part); if (s.id === S.me.id) { own++; continue; }
    const p = S.people[s.id] ||= { weeks: {} };
    if (Object.keys(p.weeks).every(w => w <= s.week)) { p.name = s.name; p.tips = [...(p.tips || []).filter(t => t.direct && !tips.some(x => x.i === t.i)), ...tips]; }
    p.months ||= {}; for (const x of mo) if (!p.months[x.m] || p.months[x.m].w <= s.week) p.months[x.m] = { ...x, w: s.week };
    p.weeks[s.week] = s; setWeek(s.week); n++;
  } catch (e) { err = e.message; }
  if (got && !n) tab = 'tips';
  commit(n || got ? [n && `Pridané súhrny: ${n}`, got && `Pridané tipy: ${got}`].filter(Boolean).join(', ') : own ? 'To je tvoj vlastný odkaz.' : err || 'V texte nie je odkaz z appky.', n || got ? 'import' : undefined);
}

async function send(text, url) {
  try { if (navigator.share) await navigator.share({ text: `${text}\n${url}` }); else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Skopírované, vlož to do skupiny.'); } }
  catch (e) { if (e.name !== 'AbortError') prompt('Skopíruj odkaz:', url); }
}

const F = {
  me(f) { S.me = { id: S.me?.id || uid(), name: f.name.trim() || 'Bez mena', level: +f.level, trainGoal: +f.trainGoal, stepsGoal: +f.stepsGoal, sleepGoal: +f.sleepGoal }; navigator.storage?.persist?.(); commit('Profil uložený', 'me'); if (location.hash) hash(); },
  steps(f) { day().steps = Math.round(val(f.steps)); commit('Kroky uložené', 'steps'); },
  sleep(f) { day().sleep = Math.min(24, val(f.sleep)); commit('Spánok uložený', 'sleep'); },
  set(f) { const reps = Math.round(val(f.reps)), ex = f.ex.trim(); if (!ex || !reps) return toast('Doplň cvik a počet opakovaní.'); (S.draft ||= { date, sets: [] }).sets.push({ ex, kg: val(f.kg), reps }); prefill = ''; commit('', 'set'); },
  act(f) { const min = Math.round(val(f.min)); if (!min) return toast('Doplň počet minút.'); (day().activities ||= []).push({ id: uid(), type: f.type, min, hard: f.hard }); commit('Aktivita pridaná', 'act'); },
  meas(f) { S.measures[week] = Object.fromEntries(Object.keys(MEAS).map(k => [k, val(f[k])])); commit('Miery uložené', 'meas'); },
  review(f) { S.reviews[week] = { good: f.good, bad: f.bad, focus: f.focus }; commit('Update uložený', 'review'); },
  async tip(f) {
    const u = f.url.trim(); if (u && !safeUrl(u)) return toast('Odkaz musí začínať https://');
    const t = { i: uid(), k: tsec, ex: f.ex.trim(), note: f.note.trim(), url: safeUrl(u) };
    if (f.photo?.size) { const p = { id: uid(), date: today(), kind: 'tip', data: await shrink(f.photo, 1000) }; await photos.put(p); pics.push(p); t.photo = p.id; }
    S.tips.push(t); commit('Tip pridaný', 'tip');
  },
  goal(f) {
    const g = { type: f.type }, t = val(f.target), a = val(f.start);
    if (f.type === 'own') Object.assign(g, { text: f.text.trim(), pct: 0 }); else g.target = t;
    if (f.type === 'lift') { Object.assign(g, { ex: f.ex.trim(), start: a }); if (t <= a) return toast('Cieľ musí byť vyšší ako to, čo dvíhaš teraz.'); }
    if (f.type === 'weight') { g.start = a; if (!t || !a || t === a) return toast('Doplň váhu na začiatku a odlišný cieľ.'); }
    if (f.type === 'own' ? !g.text : !t) return toast('Doplň cieľ.');
    S.goals[month] = g; gtype = ''; commit('Cieľ uložený', 'goal');
  },
  gpct(f) { S.goals[month].pct = +f.pct; commit('Postup uložený', 'gpct'); },
  import(f) { return take(f.text); }
};
const A = {
  day(b) { date = b.d; const jump = span === 'week'; span = 'day'; draw(); if (jump) scrollTo(0, 0); },
  step(b) { date = addDays(date, +b.n); week = monday(date); draw(); },
  span(b) { span = b.k; gtype = ''; if (span === 'month') month = monthOf(date); draw(); },
  bspan(b) { bspan = b.k; if (bspan === 'month') month = monthOf(date); draw(); }, rank(b) { rank = b.k; draw(); },
  month(b) { month = addMonths(month, +b.n); gtype = ''; draw(); },
  recap() { bspan = 'month'; open('board'); }, bar(b) { bar = b.k; draw(); },
  week(b) { setWeek(addDays(week, 7 * b.n)); draw(); },
  go(b) { go(b.k); },
  rate(b) { const d = day(), k = +b.k; d.rate = d.rate === k ? 0 : k; commit(d.rate ? 'Hodnotenie uložené' : 'Hodnotenie zrušené'); },
  tsec(b) { tsec = b.k; draw(); },
  del(b) { if (!confirm('Zmazať tento záznam?')) return; day()[b.l] = day()[b.l].filter(i => i.id !== b.id); commit(); },
  undraft(b) { S.draft.sets.splice(+b.i, 1); if (!S.draft.sets.length) S.draft = null; commit(); },
  finish() { ((S.days[S.draft.date] ||= {}).sessions ||= []).push({ id: uid(), sets: S.draft.sets }); S.draft = null; commit('Tréning uložený', 'set'); },
  async delpic(b) { if (!confirm('Natrvalo zmazať túto fotku?')) return; await photos.del(b.id); pics = pics.filter(p => p.id !== b.id); draw(); },
  async deltip(b) { if (!confirm('Zmazať tento tip?')) return; const [t] = S.tips.splice(+b.i, 1); if (t.photo) { await photos.del(t.photo); pics = pics.filter(p => p.id !== t.photo); } commit(); },
  async sendtip(b) { const t = S.tips[+b.i], p = pics.find(x => x.id === t.photo); await send(`${S.me.name} odporúča: ${t.ex}`, `${location.origin}${location.pathname}#p=${encodeTip(S.me, t, p ? await thumb(p.data) : '')}`); },
  try(b) { prefill = b.k; span = 'day'; setWeek(monday(today())); open('me'); go('gym'); },
  color(b) { S.color = b.k; commit(); },
  later() { $('#ask').close(); },
gocheck() {
    const { w, m } = $('#ask').dataset; $('#ask').close();
    if (m) { month = m; span = 'month'; open('me'); } else { setWeek(w); span = 'week'; open('me'); go('checkin'); }
  },
  mode(b) { mode = b.k; draw(); }, metric(b) { metric = b.k; draw(); }, lifts(b) { lifts = b.k; draw(); },
  async delperson(b) { if (!confirm('Odstrániť aj s históriou súhrnov?')) return; for (const p of pics.filter(p => p.kind === 'tip' && p.id.startsWith(b.id + '-'))) await photos.del(p.id); pics = pics.filter(p => p.kind !== 'tip' || !p.id.startsWith(b.id + '-')); delete S.people[b.id]; tab = 'board'; commit(); },
  async share() {
    const wk = bspan === 'month' ? monday(today()) : week, s = summarize(S, wk), url = `${location.origin}${location.pathname}#t=${encode(s)}`, text = `${S.me.name}, ${range(wk)}: ${total(s.c)} bodov`;
    await send(text, url);
  },
  backup() {
    const u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'trening-os', state: S, photos: pics })], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: u, download: `trening-os-${today()}.json` }).click(); setTimeout(() => URL.revokeObjectURL(u), 9000);
  }
};
const C = {
  cmp(e) { cmp = e.value; draw(); },
  gtype(e) { gtype = e.value; draw('goal'); },
  async photo(e) { await addPic(e.files[0]); toast('Fotka uložená'); draw(); },
  async restore(e) {
    let o; try { o = JSON.parse(await e.files[0].text()); } catch { }
    if (o?.app !== 'trening-os' || !o.state?.me || !Array.isArray(o.photos)) return toast('Toto nie je záloha z Tréning OS.');
    if (S.me && !confirm('Záloha prepíše všetko, čo je teraz v tomto zariadení. Pokračovať?')) return;
    await photos.clear(); for (const p of o.photos) await photos.put(p);
    pics = o.photos; S = migrate({ ...fresh(), ...o.state }); tab = 'me'; ctx = ''; commit('Záloha obnovená');
  }
};
const guard = f => async (...a) => { try { await f(...a); } catch (e) { console.error(e); toast('Nepodarilo sa. Skús to ešte raz.'); } };
document.addEventListener('submit', guard(async e => { e.preventDefault(); await F[e.target.dataset.f](Object.fromEntries(new FormData(e.target))); }));
document.addEventListener('click', e => document.querySelectorAll('.menu[open]').forEach(m => { if (!m.contains(e.target)) m.open = false; }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.menu[open]').forEach(m => { m.open = false; m.querySelector('summary').focus(); }); });
document.addEventListener('click', guard(async e => { const b = e.target.closest('button'); if (b?.dataset.tab) open(b.dataset.tab); else if (b?.dataset.a) await A[b.dataset.a](b.dataset); }));
document.addEventListener('change', guard(async e => { const c = e.target.dataset.c; if (c && (e.target.type !== 'file' || e.target.files.length)) await C[c](e.target); }));
document.addEventListener('input', e => { if (e.target.name === 'ex' && $('#prev')) $('#prev').innerHTML = prev(e.target.value); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) remind(); });
addEventListener('resize', paint);
function hash() { if (!S.me || !/^#[tp]=/.test(location.hash)) return; const h = location.hash; history.replaceState(null, '', location.pathname); tab = 'board'; guard(take)(h); }
addEventListener('hashchange', hash);

draw(); hash(); document.fonts?.ready.then(paint);
photos.all().then(p => { pics = [...p, ...pics.filter(x => !p.some(y => y.id === x.id))]; if (p.length) draw(); remind(); }).catch(() => toast('Fotky sa v tomto prehliadači nedajú ukladať.'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
