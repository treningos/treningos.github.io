import { WEIGHTS, iso, parse, addDays, monday, weekDays, strength, summarize, total, exercises, safeUrl, monthOf, addMonths, monthDays, monthStats, goalProgress, kind, lifted, amount } from './score.js';
import { uid, fresh, load, save, forget, oldState, photos, shrink } from './store.js';
import { sb, startHash, sync, isDirty, putPhoto, delPhoto, syncPhotos } from './cloud.js';
import { evaluate, FACTS, FOCUS } from './advice.js';
import { events, GIF_URL } from './feed.js';
import { PALETTE, hexOf, theme } from './theme.js';

// Číslo najnovšej položky v news.json, ktorú tento kód už obsahuje.
const BUILD = 6;
let prefillT = false;
const today = () => iso(new Date());
let S = fresh(), P = S, user = null, screen = 'load', step = 1, ob = {}, mail = '', tab = 'me', date = today(), week = monday(date), mode = 'fair', metric = 'score', lifts = 'week', span = 'day', bar = 'steps', month = monthOf(date), bspan = 'week', rank = 'goal', gtype = '', gym = '', dsec = 'sum', wsec = 'sum', back = false, tsec = 'ex', pics = [], cmp = '', prefill = '', series = [], ctx = '';
const $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (x, d = 0) => Number(x).toLocaleString('sk-SK', { maximumFractionDigits: d });
const val = x => { const n = parseFloat(String(x).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };
const short = d => parse(d).toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric' });
const range = w => `${short(w)} až ${short(addDays(w, 6))}`;
const NAMES = { cons: 'Tréningy', steps: 'Kroky', prog: 'Sila', reg: 'Spánok' };
const HARD = ['ľahká', 'stredná', 'ťažká'];
const MEAS = { weight: 'Váha (kg)', waist: 'Pás (cm)', chest: 'Hrudník (cm)', arm: 'Ruka (cm)', thigh: 'Stehno (cm)' };
const SLEEP = Array.from({ length: 13 }, (_, i) => 4 + i / 2);
const DAYS = ['Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'];

// Miery a váha sú po týždňoch, kľúčom je pondelok. Staršie denné zápisy sa priradia k svojmu týždňu.
function migrate(s) {
  const m = {};
  for (const [d, x] of Object.entries(s.days).sort()) if (x.weight) (m[monday(d)] ||= {}).weight = x.weight;
  for (const [d, x] of Object.entries(s.measures).sort()) Object.assign(m[monday(d)] ||= {}, Object.fromEntries(Object.entries(x).filter(([, v]) => v)));
  for (const x of Object.values(s.days)) delete x.weight;
  if (s.draft?.sets) { const g = {}; for (const x of s.draft.sets) (g[x.ex] ||= []).push({ kg: x.kg || '', reps: x.reps, done: true }); s.draft = { date: s.draft.date, rid: '', name: 'Tréning', ex: Object.entries(g).map(([ex, sets]) => ({ ex, sets })) }; }
  s.measures = m; return s;
}
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
const isBody = p => p.kind !== 'meal' && p.kind !== 'tip';
const day = () => S.days[date] ||= {};
function commit(msg, form) { try { save(S, user.id); if (msg) toast(msg); } catch { toast('Nepodarilo sa uložiť, v telefóne chýba miesto.'); } draw(form); push(); }
function setWeek(w) { week = w; date = w === monday(today()) ? today() : addDays(w, 6); }

const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="cut" d="M4 20 20 4"/></svg>';
const field = (l, n, v = '', a = '') => { const f = `<label>${l}<input name="${n}" value="${esc(v)}" ${a}></label>`; return a.includes('type="password"') ? `<div class="pw">${f}<button type="button" data-a="eye" aria-label="Zobraziť heslo" aria-pressed="false">${EYE}</button></div>` : f; };
const dec = 'inputmode="decimal" autocomplete="off"', int = 'inputmode="numeric" autocomplete="off"';
const seg = (act, items, cur) => `<div class="seg">${Object.entries(items).map(([k, n]) => `<button data-a="${act}" data-k="${k}" aria-pressed="${k === cur}">${n}</button>`).join('')}</div>`;
// Ťuknutím na dátum sa otvorí ponuka Deň, Týždeň, Mesiac.
// Kalendár pod dátumom: bodka je deň s tréningom alebo aktivitou, plný krúžok je dnešok.
function calGrid(m) {
  const now = today(), days = monthDays(m), gap = (parse(days[0]).getDay() + 6) % 7, did = d => P.days[d]?.sessions?.length || P.days[d]?.activities?.length;
  return `<div class="calh"><button data-a="calm" data-k="${addMonths(m, -1)}" aria-label="Predošlý mesiac">‹</button><b>${monthName(m)}</b><button data-a="calm" data-k="${addMonths(m, 1)}" aria-label="Ďalší mesiac" ${m >= monthOf(now) ? 'disabled' : ''}>›</button></div>
    <div class="cald">${DAYS.map(d => `<small>${d}</small>`).join('')}${days.map((d, i) => `<button data-a="calday" data-d="${d}" ${i ? '' : `style="grid-column:${gap + 1}"`} class="${d === now ? 'now' : ''}${did(d) ? ' did' : ''}" ${d > now ? 'disabled' : ''} ${span === 'day' && d === date ? 'aria-current="date"' : ''} aria-label="${short(d)}${d === now ? ', dnes' : ''}${did(d) ? ', s tréningom' : ''}">${+d.slice(8)}</button>`).join('')}</div>
    <p class="calf"><span><i></i>${days.filter(did).length ? `Dni s tréningom: ${days.filter(did).length}` : 'Zatiaľ bez tréningu'}</span>${m === monthOf(now) ? '' : `<button data-a="calday" data-d="${now}">Dnes</button>`}</p>`;
}
const when = (act, label, last, menu, items, cur, cal) => `<div class="pager"><button data-a="${act}" data-n="-1" aria-label="Späť">‹</button>${items ? `<details class="menu"><summary>${label}</summary><div ${cal ? 'class="cal"' : ''}>${cal ? '<div class="spans">' : ''}${Object.entries(items).map(([k, t]) => `<button data-a="${menu}" data-k="${k}" aria-pressed="${k === cur}">${t}</button>`).join('')}${cal ? `</div><div id="cal">${calGrid(cal)}</div>` : ''}</div></details>` : `<span>${label}</span>`}<button data-a="${act}" data-n="1" aria-label="Ďalej" ${last ? 'disabled' : ''}>›</button></div>`;
const weekLabel = () => week >= monday(today()) ? 'Tento týždeň' : range(week);
const pager = (menu, items, cur, cal) => when('week', weekLabel(), week >= monday(today()), menu, items, cur, cal);
const dayName = d => d === today() ? 'Dnes' : d === addDays(today(), -1) ? 'Včera' : parse(d).toLocaleDateString('sk-SK', { weekday: 'long' });
const monthName = m => parse(`${m}-01`).toLocaleDateString('sk-SK', { month: 'long', year: 'numeric' });
const thisMonth = () => monthOf(today());
const head = (t, sub, week = true) => `<header><div><h1>${t}</h1><p>${sub}</p></div>${week ? pager() : ''}</header>`;
const setText = s => `${s.kg ? num(s.kg, 1) + ' kg × ' : ''}${amount(s)}`;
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
  return `<section class="card c4"><h2>Zloženie skóre</h2><div class="tiles">
    ${t('cons', `${r.train}${goal ? ` z ${goal}` : ''}`, pts('cons'), p && dni(r.train - p.train))}
    ${t('steps', num(r.stepsAvg), pts('steps'), p && delta(r.stepsAvg - p.stepsAvg, ' denne'))}
    ${t('prog', r.change === null ? '–' : `${r.change > 0 ? '+' : ''}${num(r.change * 100, 1)} %`, pts('prog'), r.change === null ? '<em>nie je s čím porovnať</em>' : '')}
    ${t('reg', `${num(s.c.reg * 7)} zo 7`, pts('reg'), p && dni(Math.round((s.c.reg - prev.c.reg) * 7)))}</div></section>`;
}
function liftCard(list, own) {
  return `<section class="card c4"><h2>${own ? 'Moje cviky' : 'Cviky'}</h2>${seg('lifts', { week: 'Tento týždeň', best: 'Rekordy' }, lifts)}
    ${list.length ? `<ul class="rows">${list.map(e => `<li><span>${esc(e.ex)}<small>${e.when || (e.ch === null ? 'prvé porovnanie nabudúce' : 'najlepšia séria')}</small></span><b>${setText(e)}${e.ch === null || e.ch === undefined ? '' : delta(e.ch * 100, ' %', 1)}</b></li>`).join('')}</ul>` : '<p class="hint">V tomto týždni zatiaľ nie je zapísaný žiadny cvik.</p>'}</section>`;
}
function records() {
  const out = {};
  for (const [d, x] of Object.entries(P.days)) for (const s of (x.sessions || []).flatMap(y => y.sets)) {
    const k = s.ex.trim().toLowerCase() + kind(s);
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
const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
const held = sets => ({ t: 1, reps: sets.reduce((a, x) => a + x.reps, 0) });
const bestOf = sets => sets.length ? Math.max(...sets.map(strength)) : 0, volume = sets => sets.reduce((a, x) => a + lifted(x), 0);
// Kedy a s čím sa cvik robil naposledy pred daným dňom; skip je tréning, ktorý sa práve upravuje.
function past(days, ex, before, skip, t) {
  return Object.keys(days).filter(d => d <= before).sort().reverse().flatMap(d => { const sets = (days[d].sessions || []).filter(x => x.id !== skip && (d < before || !skip || days[d].sessions.findIndex(y => y.id === x.id) < days[d].sessions.findIndex(y => y.id === skip))).flatMap(x => x.sets).filter(x => same(x.ex, ex) && (t === undefined || !!x.t === !!t)); return sets.length ? [{ date: d, sets }] : []; });
}
const byEx = sets => { const g = []; for (const x of sets) { const f = g.find(y => same(y.ex, x.ex) && !!y.t === !!x.t); f ? f.sets.push(x) : g.push({ ex: x.ex, t: x.t, sets: [x] }); } return g; };
function dayList() {
  const d = P.days[date] || {}, own = P === S, del = (l, id, w) => own ? `<button class="x" data-a="del" data-l="${l}" data-id="${id}" aria-label="Zmazať ${esc(w)}">×</button>` : '';
  if (!d.sessions?.length && !d.activities?.length) return '';
  return (d.sessions || []).map(s => `<div class="sess" id="e-${s.id}"><div class="top2"><h3>${esc(s.name || 'Silový tréning')}</h3>${own ? `<button data-a="editw" data-id="${s.id}">Upraviť</button>` : ''}${del('sessions', s.id, 'tréning')}</div><ul class="rows">${byEx(s.sets).map(g => { const h = past(P.days, g.ex, date, s.id, !!g.t)[0], b = h && bestOf(h.sets); return `<li><span>${esc(g.ex)}<small>${g.sets.map(setText).join(', ')}</small>${h ? `<small>Minule ${short(h.date)}: ${h.sets.map(setText).join(', ')}</small>` : ''}</span><b>${b ? delta((bestOf(g.sets) / b - 1) * 100, ' %', 1) : '<em>prvýkrát</em>'}</b></li>`; }).join('')}</ul></div>`).join('')
    + (d.activities?.length ? `<ul class="rows">${d.activities.map(a => `<li id="e-${a.id}"><span>${esc(a.type)}<small>${a.min} min, ${esc(a.hard)}</small></span>${del('activities', a.id, a.type)}</li>`).join('')}</ul>` : '');
}
// Tréningy si každý vytvorí sám: s cvikmi a sériami, alebo len na čas (kind 'time').
const routines = () => Object.entries(S.routines).map(([id, x]) => ({ ...x, id })).filter(x => !x.hidden).sort((a, b) => (a.n || 0) - (b.n || 0));
const lastDate = x => Object.keys(S.days).filter(d => x.kind === 'time' ? S.days[d].activities?.some(a => same(a.type, x.name)) : S.days[d].sessions?.some(y => y.rid === x.id)).sort().at(-1);
function gymCard() {
  const w = S.draft; if (w) return workout(w);
  const back = '<button class="flat" data-a="gym" data-k="">‹ Všetky tréningy</button>', list = routines(), cur = list.find(x => x.id === gym);
  if (gym === 'new') return `<section class="card c12" id="gym">${back}<h2>Nový tréning</h2><form data-f="routine">${field('Názov', 'name', '', 'required maxlength="30" autocomplete="off"')}<label>Druh zápisu<select name="kind"><option value="sets">Cviky, série, váhy a výdrž</option><option value="time">Čas a náročnosť</option></select></label><button class="main">Vytvoriť</button></form></section>`;
  if (cur) { const l = lastDate(cur), a = l && S.days[l].activities.find(y => same(y.type, cur.name)); return `<section class="card c12" id="gym">${back}<h2>${esc(cur.name)}${a ? `<small>Naposledy ${short(l)}: ${a.min} min, ${esc(a.hard)}</small>` : ''}</h2><form data-f="act"><div class="duo">${field('Minúty', 'min', '', int + ' required')}<label>Náročnosť<select name="hard">${HARD.map(h => `<option ${h === 'stredná' ? 'selected' : ''}>${h}</option>`).join('')}</select></label></div><button class="main">Uložiť</button></form><div class="acts tpl"><button class="flat" data-a="renrout">Premenovať tréning</button><button class="flat" data-a="delrout">Odstrániť z ponuky</button></div></section>`; }
  return `<section class="card c12" id="gym"><h2>Tréning<small>${prefill ? `Vyber tréning, do ktorého sa pridá ${esc(prefill)}.` : `Zápis na deň: ${dayName(date).toLowerCase()}, ${short(date)}`}</small></h2>${list.length ? '' : '<p>Zatiaľ nemáš žiadny tréning. Vytvor si prvý, pomenuj ho a pridaj doň vlastné cviky. Nabudúce ho tu už nájdeš.</p>'}<div class="routs">${list.map(x => { const l = lastDate(x); return `<button data-a="startw" data-id="${esc(x.id)}"><b>${esc(x.name)}</b><small>${x.kind === 'time' ? 'Čas a náročnosť' : x.ex.length ? `${x.ex.slice(0, 3).map(esc).join(', ')}${x.ex.length > 3 ? ` a ďalšie (${x.ex.length - 3})` : ''}` : 'Zatiaľ bez cvikov'}</small><small>${l ? `Naposledy ${short(l)}` : 'Ešte neodcvičené'}</small></button>`; }).join('')}<button class="add" data-a="gym" data-k="new"><b>+ Nový tréning</b></button></div></section>`;
}
function workout(w) {
  const n = v => v === '' || v === undefined ? '' : String(v).replace('.', ',');
  return `<section class="card c12 work" id="gym"><div class="top2"><h2>${esc(w.name)}<small>${w.sid ? 'Úprava tréningu' : 'Prebieha'}, ${short(w.date)}</small></h2><button data-a="dropw">${w.sid ? 'Zrušiť úpravu' : 'Zahodiť'}</button></div>
    ${w.ex.length ? '' : '<p class="hint">Pridaj cviky, ktoré v tomto tréningu robíš. Uložia sa a nabudúce tu už budú.</p>'}
    <div class="exs">${w.ex.map((e, i) => { const h = past(S.days, e.ex, w.date, w.sid, !!e.t), last = h[0], now = e.sets.filter(x => x.done).map(x => ({ kg: val(x.kg), reps: val(x.reps), t: e.t })), ch = now.length && last ? (bestOf(now) / bestOf(last.sets) - 1) * 100 : null;
      return `<article><div class="top2"><h3>${esc(e.ex)}${e.t ? '<small>výdrž</small>' : ''}</h3><button class="x" data-a="delex" data-i="${i}" aria-label="Odobrať ${esc(e.ex)}">×</button></div>
      <div class="sets"><div class="hd"><span>Séria</span><span>Minule</span><span>kg</span><span>${e.t ? 'Sekundy' : 'Opak.'}</span><span></span></div>${e.sets.map((x, j) => { const p = last?.sets[j]; return `<div class="${x.done ? 'done' : ''}"><button data-a="delset" data-i="${i}" data-j="${j}" aria-label="Zmazať sériu ${j + 1}">${j + 1}</button><span>${p ? setText(p) : '–'}</span><input data-w="${i}.${j}.kg" value="${n(x.kg)}" placeholder="${p?.kg ? n(p.kg) : '0'}" ${dec} aria-label="${esc(e.ex)}, séria ${j + 1}, kg"><input data-w="${i}.${j}.reps" value="${n(x.reps)}" placeholder="${p ? p.reps : ''}" ${int} aria-label="${esc(e.ex)}, séria ${j + 1}, ${e.t ? 'sekundy' : 'opakovania'}"><button class="tick" data-a="tick" data-i="${i}" data-j="${j}" aria-pressed="${!!x.done}" aria-label="Séria ${j + 1} hotová"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></button></div>`; }).join('')}</div>
      <button class="flat" data-a="addset" data-i="${i}">+ Pridať sériu</button>
      <p class="hint">${last ? `Minule ${short(last.date)}, ${e.t ? `spolu ${amount(held(last.sets))}. Dnes ${amount(held(now))}` : `objem ${num(volume(last.sets))} kg. Dnes ${num(volume(now))} kg`}${ch === null ? '' : `, najlepšia séria ${delta(ch, ' %', 1)}`}.` : 'Prvý zápis tohto cviku. Porovnanie uvidíš nabudúce.'}</p>
      ${h.length > 1 ? `<details><summary>História</summary><ul class="rows">${h.slice(0, 8).map(x => `<li><span>${short(x.date)}</span><b>${x.sets.map(setText).join(', ')}</b></li>`).join('')}</ul></details>` : ''}</article>`; }).join('')}</div>
    <form data-f="addex" class="addex">${field('Pridať cvik', 'ex', '', 'required maxlength="50" autocomplete="off" placeholder="Napíš názov cviku"')}<div class="pick" role="group" aria-label="Druh cviku"><label><input type="radio" name="t" value="" checked><span>Opakovania</span></label><label><input type="radio" name="t" value="1"><span>Výdrž</span></label></div><button>Pridať</button></form>
    <button class="main" data-a="finish">${w.sid ? 'Uložiť zmeny' : 'Dokončiť tréning'}</button>
    ${w.rid && !w.sid ? '<div class="acts tpl"><button class="flat" data-a="renrout">Premenovať tréning</button><button class="flat" data-a="delrout">Odstrániť z ponuky</button></div>' : ''}</section>`;
}
// Stĺpce Po až Ne: v dennom pohľade vyberajú deň, v týždennom ho otvoria.
function weekBars() {
  const steps = bar === 'steps', goal = { steps: P.me.stepsGoal, sleep: P.me.sleepGoal, rate: 0 }[bar], unit = { steps: '', sleep: ' h', rate: ' z 10' }[bar], d = weekDays(week), v = d.map(x => P.days[x]?.[bar] || 0), on = v.filter(Boolean);
  const top = (bar === 'rate' ? 10 : Math.max(goal, ...v)) * 1.08, avg = on.length ? on.reduce((a, b) => a + b, 0) / on.length : 0;
  return `<section class="card c8"><div class="top"><h2>${span === 'day' ? 'Tento deň v týždni' : 'Týždeň po dňoch'}<small>${goal ? `Čiara je cieľ ${num(goal, 1)}${unit}. ` : ''}${on.length ? `Priemer ${num(avg, steps ? 0 : 1)}${unit} zo zapísaných dní` : 'Zatiaľ bez zápisu'}</small></h2>${seg('bar', P === S ? { steps: 'Kroky', sleep: 'Spánok', rate: 'Kvalita spánku' } : { steps: 'Kroky', sleep: 'Spánok' }, bar)}</div>
    <div class="week">${goal ? `<div class="goal" style="bottom:${54 + goal / top * 130}px"></div>` : ''}${d.map((x, i) => `<button data-a="day" data-d="${x}" ${span === 'day' && x === date ? 'aria-current="date"' : ''} ${x > today() ? 'disabled' : ''} aria-label="${dayName(x)} ${short(x)}: ${num(v[i], 1)}${unit}${P.days[x]?.sessions?.length || P.days[x]?.activities?.length ? ', s tréningom' : ''}"><i class="${v[i] >= (goal || 7) ? 'hit' : ''}" style="height:${Math.round(v[i] / top * 130)}px"></i><b>${DAYS[i]}</b><small>${parse(x).getDate()}.</small><u class="${P.days[x]?.sessions?.length || P.days[x]?.activities?.length ? 'on' : ''}"></u></button>`).join('')}</div><p class="hint">Bodka je deň s tréningom.${span === 'week' ? ' Ťukni na deň a otvorí sa.' : ''}</p></section>`;
}
function dayTiles() {
  const d = P.days[date] || {}, sets = (d.sessions || []).flatMap(x => x.sets), min = (d.activities || []).reduce((a, x) => a + x.min, 0);
  const t = (n, v, g, sub) => `<div class="tile"><b>${v}</b><div class="bar"><i style="width:${Math.min(100, g * 100)}%"></i></div><span>${n}<small>${sub}</small></span></div>`;
  return `<section class="card c4 glow"><h2>${dayName(date)} v skratke</h2><div class="tiles">${t('Kroky', num(d.steps || 0), (d.steps || 0) / P.me.stepsGoal, `cieľ ${num(P.me.stepsGoal)}`)}${t('Spánok', `${num(d.sleep || 0, 1)} h`, (d.sleep || 0) / P.me.sleepGoal, d.rate ? `kvalita ${d.rate} z 10` : `cieľ ${num(P.me.sleepGoal, 1)} h`)}${t('Tréning', num(sets.reduce((a, x) => a + lifted(x), 0)) + ' kg', sets.length ? 1 : 0, `počet sérií: ${sets.length}`)}${t('Iná aktivita', `${num(min)} min`, min / 20, 'ráta sa od 20 min')}</div></section>`;
}
// Úzky riadok: vľavo názov, vpravo výber. Uloží sa hneď po zvolení.
const pickRow = (label, c, opts, cur) => `<label class="line"><span>${label}</span><select data-c="${c}"><option value="0">Vybrať</option>${opts.map(([v, t]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
const TEN = Array.from({ length: 10 }, (_, i) => [i + 1, `${i + 1} z 10`]);
const hours = cur => [...new Set([...SLEEP, ...(cur ? [cur] : [])])].sort((a, b) => a - b).map(h => [h, h === 4 ? '4 h a menej' : h === 10 ? '10 h a viac' : `${num(h, 2)} h`]);
const DSEC = { sum: 'Prehľad', gym: 'Tréning', body: 'Spánok a kroky', food: 'Jedlo' }, WSEC = { sum: 'Prehľad', gym: 'Tréning', body: 'Postava', eval: 'Vyhodnotenie' };
function daySection() {
  const d = P.days[date] || {}, own = P === S;
  if (dsec === 'gym') { const list = dayList(); return `${own ? gymCard() : ''}${list || !own ? `<section class="card c12"><h2>${own ? 'Odcvičené v tento deň' : 'Tréning a aktivity'}</h2>${list || '<p class="hint">V tento deň bez zapísaného tréningu.</p>'}</section>` : ''}`; }
  if (dsec === 'food') return own ? `<section class="card c12"><h2>Jedlo</h2><form data-f="food"><label>Jedlo za deň (nepovinné)<textarea name="food" rows="5" maxlength="300">${esc(d.food)}</textarea></label>${field('Kalórie (nepovinné)', 'kcal', d.kcal || '', int)}<button class="main">Uložiť jedlo</button></form></section>`
    : `<section class="card c12"><h2>Jedlo</h2>${d.food || d.kcal ? `<p class="pre">${esc(d.food)}</p>${d.kcal ? `<p><b>${num(d.kcal)} kcal</b></p>` : ''}` : '<p class="hint">Nič nezapísané.</p>'}</section>`;
  if (dsec === 'body' && own) return `<section class="card c6" id="log"><h2>Kroky</h2><form data-f="steps">${field('Počet krokov', 'steps', d.steps || '', int)}<button class="main">Uložiť kroky</button></form></section><section class="card c6"><h2>Spánok</h2>${pickRow('Dĺžka spánku', 'sleep', hours(d.sleep), d.sleep)}${pickRow('Kvalita spánku', 'rate', TEN, d.rate)}</section>`;
  return `${own && !FOCUS[S.focus] ? `<section class="card c12"><h2>Moje zameranie</h2>${pickRow('Čo chcem dosiahnuť', 'focus', FOCI, S.focus)}<p class="hint">Podľa neho sa prispôsobí Vyhodnotenie týždňa. Vidíš ho len ty, zmeníš ho v Nastaveniach.</p></section>` : ''}${dayTiles()}${weekBars()}${marks()}`;
}
const nameOf = id => id === S.me.id ? S.me.name : S.people[id]?.name;
// Hodnotenie dňa od ostatných, do skóre sa neráta.
function marks() {
  const own = P === S, id = P.me.id, list = S.ratings.filter(x => x.target === id && x.day === date && nameOf(x.rater)), mine = list.find(x => x.rater === S.me.id)?.score;
  return `<section class="card c12"><h2>${own ? 'Hodnotenie dňa od ostatných' : 'Hodnotenie dňa'}${list.length ? `<small>priemer ${num(list.reduce((a, x) => a + x.score, 0) / list.length, 1)} z 10</small>` : ''}</h2>
    ${own ? '' : pickRow('Moje hodnotenie', 'mark', TEN, mine)}
    ${list.length ? `<ul class="rows">${list.map(x => `<li>${avatar(nameOf(x.rater))}<span>${esc(nameOf(x.rater))}</span><b>${num(x.score)} z 10</b></li>`).join('')}</ul>` : `<p class="hint">${own ? 'Zatiaľ nikto nehodnotil.' : 'Zatiaľ bez hodnotenia. Do skóre sa to neráta.'}</p>`}</section>`;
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
const basicsForm = m => field('Meno alebo prezývka', 'name', m.name, 'required maxlength="30" autocomplete="nickname"') + `<label>Skúsenosti s posilňovaním<select name="level">${['Začiatočník (do 1 roka)', 'Mierne pokročilý (1 až 3 roky)', 'Pokročilý (viac ako 3 roky)'].map((l, i) => `<option value="${i + 1}" ${m.level === i + 1 ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const FOCI = Object.entries(FOCUS).map(([k, v]) => [k, v[0]]);
const goalsForm = m => `<label>Zameranie<select name="focus">${S.focus ? '' : '<option value="">Vybrať</option>'}${FOCI.map(([k, t]) => `<option value="${k}" ${S.focus === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` + `<label>Spánok za noc<select name="sleepGoal">${[...new Set([5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10, m.sleepGoal || 7.5])].sort((a, b) => a - b).map(h => `<option value="${h}" ${h === (m.sleepGoal || 7.5) ? 'selected' : ''}>${num(h, 1)} h</option>`).join('')}</select></label>` + field('Kroky za deň', 'stepsGoal', m.stepsGoal || 10000, 'type="number" min="5000" max="50000" step="500" required') + field('Tréningy za týždeň', 'trainGoal', m.trainGoal || 3, 'type="number" min="2" max="7" required');
const logged = (w, p = S) => weekDays(w).some(d => p.days[d]);
const crew = () => Object.keys(S.people).length ? `<div class="crew">${[['me', S.me.name], ...Object.entries(S.people).map(([id, p]) => [id, p.name])].map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${avatar(n)}${k === 'me' ? 'Ja' : esc(n)}</button>`).join('')}</div>` : '';
const GOALS = { train: 'Počet tréningových dní', steps: 'Kroky spolu za mesiac', lift: 'Váha na cviku', weight: 'Telesná váha', own: 'Vlastný cieľ' };
const pctBar = (p, pace) => `<div class="bar big"><i style="width:${Math.round(p * 100)}%"></i>${pace > 0 && pace < 1 ? `<u style="left:${pace * 100}%"></u>` : ''}</div>`;
function goalForm(g) {
  const t = gtype || g?.type || 'train', same = g?.type === t ? g : {}, w = S.measures[Object.keys(S.measures).sort().filter(k => S.measures[k].weight).at(-1)]?.weight || '';
  const body = { train: () => field('Počet tréningových dní', 'target', same.target || S.me.trainGoal * 4, 'type="number" min="1" max="31" required'), steps: () => field('Počet krokov spolu', 'target', same.target || S.me.stepsGoal * monthDays(month).length, 'type="number" min="1000" max="5000000" step="1000" required'),
    lift: () => field('Cvik, rovnako ako ho píšeš v tréningu', 'ex', same.ex, 'required maxlength="50" autocomplete="off"') + `<div class="duo">${field('Teraz (kg)', 'start', same.start, dec + ' required')}${field('Cieľ (kg)', 'target', same.target, dec + ' required')}</div>`,
    weight: () => `<div class="duo">${field('Na začiatku (kg)', 'start', same.start || w, dec + ' required')}${field('Cieľ (kg)', 'target', same.target, dec + ' required')}</div><p class="hint">Ostatní uvidia len percento, nie kilá.</p>`,
    own: () => field('Názov cieľa', 'text', same.text, 'required maxlength="80" autocomplete="off" placeholder="Napríklad zabehnúť 10 km"') + '<p class="hint">Percento si budeš posúvať sám.</p>' }[t]();
  return `<form data-f="goal"><label>Druh cieľa<select name="type" data-c="gtype">${Object.entries(GOALS).map(([k, n]) => `<option value="${k}" ${k === t ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${body}<button class="main">${g ? 'Zmeniť cieľ' : 'Stanoviť cieľ'}</button></form>`;
}
function goalCard() {
  if (P !== S) { const g = goalProgress(P, month); return `<section class="card glow c8 score"><h2>Cieľ na ${monthName(month)}</h2>${g ? `<p class="what">${esc(g.label)}</p><strong>${Math.round(g.pct * 100)} %</strong>${pctBar(g.pct)}` : '<p>Zatiaľ bez cieľa.</p>'}</section>`; }
  const g = S.goals[month], p = goalProgress(S, month), now = thisMonth(), days = monthDays(month), gone = month < now ? 1 : month > now ? 0 : days.indexOf(today()) / days.length, left = days.length - days.indexOf(today());
  if (!g) return `<section class="card glow c8" id="goal"><h2>Cieľ na ${monthName(month)}</h2>${month < now ? '<p>V tomto mesiaci si nemal stanovený cieľ.</p>' : goalForm()}</section>`;
  const state = month < now ? (p.pct >= 1 ? 'Splnené' : 'Mesiac sa skončil') : month > now ? 'Začína sa prvého' : p.pct >= 1 ? 'Splnené ešte pred koncom mesiaca' : `Zostáva ${left} ${left === 1 ? 'deň' : left < 5 ? 'dni' : 'dní'} vrátane dneška`;
  return `<section class="card glow c8 score" id="goal"><h2>Cieľ na ${monthName(month)}</h2><p class="what">${esc(p.label)}${g.type === 'weight' ? `, ${num(g.start, 1)} → ${num(g.target, 1)} kg` : ''}</p><strong>${Math.round(p.pct * 100)} %</strong>${pctBar(p.pct, gone)}<span>${p.now === null ? '' : `Teraz ${num(p.now, 1)}${p.unit}. `}${state}.${gone > 0 && gone < 1 ? ' Zvislá čiara ukazuje, koľko z mesiaca už ubehlo.' : ''}</span>
    ${g.type === 'own' && month <= now ? `<form data-f="gpct"><label>Splnená časť cieľa<input type="range" name="pct" min="0" max="100" step="5" value="${g.pct}"></label><button>Uložiť postup</button></form>` : ''}
    ${month >= now ? `<details ${gtype ? 'open' : ''}><summary>Zmeniť cieľ</summary>${goalForm(g)}</details>` : ''}</section>`;
}
function monthView() {
  const s = monthStats(P, month), pm = addMonths(month, -1), p = month < thisMonth() && monthDays(pm).some(d => P.days[d]) ? monthStats(P, pm) : null;
  if (month > thisMonth()) return `<div class="grid">${goalCard()}</div>`;
  const shots = P !== S ? [] : pics.filter(x => isBody(x) && monthOf(addDays(monday(x.date), 6)) === month).sort((a, b) => a.date.localeCompare(b.date)), row = (n, k, u = '') => `<li><span>${n}</span><b>${s[k] === null ? '–' : num(s[k]) + u}${p && s[k] !== null && p[k] !== null ? delta(s[k] - p[k], u) : ''}</b></li>`;
  return `<div class="grid">${goalCard()}<section class="card c4"><h2>${month < thisMonth() ? 'Recap' : 'Mesiac zatiaľ'}${p ? '<small>rozdiel oproti predošlému mesiacu</small>' : ''}</h2><ul class="rows">${row('Tréningové dni', 'train')}${row('Kroky', 'steps')}${row('Zdvihnuté', 'tonnage', ' kg')}${row('Iné aktivity', 'minutes', ' min')}${row('Priemerné týždenné skóre', 'score')}</ul></section>
    ${shots.length > 1 ? `<section class="card c8"><h2>Začiatok a koniec mesiaca</h2><div class="compare">${[shots[0], shots.at(-1)].map(x => `<figure><figcaption>${range(monday(x.date))}</figcaption><img src="${esc(x.data)}" alt="Fotka postavy, ${range(monday(x.date))}"></figure>`).join('')}</div><p class="hint">Fotky vidíš len ty.</p></section>` : ''}
    <section class="card c4"><h2>Porovnanie</h2><p>Porovnanie cieľov všetkých za tento mesiac.</p><button data-a="recap">Otvoriť mesačný leaderboard</button></section></div>`;
}
function monthBoard() {
  const rows = [{ ...monthStats(S, month), id: S.me.id, name: S.me.name }, ...Object.entries(S.people).map(([id, p]) => ({ ...monthStats(p, month), id, name: p.name }))];
  const f = r => rank === 'goal' ? (r.g ? r.g.pct * 100 : -1) : r.score ?? -1, done = month < thisMonth();
  rows.sort((a, b) => f(b) - f(a));
  const best = k => { const m = Math.max(...rows.map(r => r[k] ?? 0)); return m > 0 ? `${rows.filter(r => r[k] === m).map(r => esc(r.name)).join(', ')}<small>${num(m)}</small>` : ''; }, top = rows.filter(r => f(r) >= 0 && f(r) === f(rows[0]));
  return `<div class="grid"><section class="card c8"><h2>${done ? 'Recap' : 'Priebežne'}: ${monthName(month)}</h2>${seg('rank', { goal: 'Splnený cieľ', score: 'Priemerné skóre' }, rank)}
    ${done && rows.length > 1 && top.length ? `<p class="what">Najlepšie: <mark>${top.map(r => esc(r.name)).join(', ')}</mark></p>` : ''}
    <ol class="rank">${rows.map(r => `<li><button data-tab="${r.id === S.me.id ? 'me' : r.id}"><b>${f(r) < 0 ? '–' : 1 + rows.filter(o => f(o) > f(r)).length}</b>${avatar(r.name)}<span>${esc(r.name)}${r.id === S.me.id ? ' (ty)' : ''}<small>${r.g ? esc(r.g.label) : 'bez cieľa'}</small>${rank === 'goal' && r.g ? pctBar(r.g.pct) : ''}</span><strong>${f(r) < 0 ? '–' : num(f(r)) + (rank === 'goal' ? ' %' : ' <small>b.</small>')}</strong></button></li>`).join('')}</ol>
    <p class="hint">Každý sa meria voči cieľu, ktorý si stanovil sám.</p></section>
    <div class="stack c4">${rows.length > 1 ? `<section class="card glow"><h2>Najviac v mesiaci</h2><ul class="rows">${[['Tréningové dni', 'train'], ['Kroky', 'steps'], ['Zdvihnuté kg', 'tonnage'], ['Minúty aktivít', 'minutes']].filter(([, k]) => best(k)).map(([n, k]) => `<li><span>${n}</span><b>${best(k)}</b></li>`).join('')}</ul></section>` : ''}${exchange()}</div></div>`;
}
async function newInvite() { const code = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join(''), { error } = await sb.from('invite').update({ code }).eq('id', true); if (error) throw error; S.invite = code; }
const inviteUrl = () => `${location.origin}${location.pathname}#join=${S.invite}`;
const exchange = () => S.owner ? `<section class="card"><h2>Pozvať ľudí</h2><p>Kto dostane odkaz, vytvorí si účet a hneď sa tu objaví.</p><button class="main" data-a="invite">Poslať pozvánku</button></section>` : '';
function adviceCard() {
  const L = { good: 'Drž', up: 'Zlepši', down: 'Uber', none: 'Málo dát' };
  const f = FOCUS[S.focus];
  return `<section class="card c12"><h2>Moje zameranie</h2>${pickRow('Čo chcem dosiahnuť', 'focus', FOCI, S.focus)}${f ? `<ul class="tips">${f[1].map(t => `<li>${t}</li>`).join('')}</ul>` : ''}<p class="hint">Vidíš ho len ty a skóre nemení. ${['lose', 'cut'].includes(S.focus) ? 'Pri podváhe, do 18 rokov, v tehotenstve alebo pri ťažkostiach s jedlom chudnutie najprv preber s lekárom. ' : ''}${f && S.focus !== 'fit' && S.focus !== 'health' ? 'Pri chorobe obličiek sa na bielkoviny opýtaj lekára.' : ''}</p></section><section class="card c12"><h2>Vyhodnotenie týždňa<small>${week >= monday(today()) ? 'Týždeň ešte beží, hodnotenie sa bude meniť.' : 'Celý týždeň.'}</small></h2><div class="advice">${evaluate(S, week).map(a => `<div class="tile ${a.s}"><em>${L[a.s]}</em><b>${a.t}</b><p>${esc(a.text)}</p></div>`).join('')}</div><p class="hint">Platí pre zdravých dospelých. Hranice pre kvalitu spánku, pre „Uber“ a presné pásma pri váhe sú náš odhad. Pri bolesti alebo dlhej únave choď za lekárom.</p></section>`;
}
const hasPhoto = w => pics.some(p => isBody(p) && monday(p.date) === w);

const V = {
  load: () => '<p class="hint wait">Načítavam…</p>',
  login: () => authCard('Prihlásiť sa', `<form data-f="login">${field('E-mail', 'email', mail, 'type="email" required autocomplete="email"')}${field('Heslo', 'password', '', 'type="password" required autocomplete="current-password"')}<button class="main">Prihlásiť sa</button></form><button class="flat" data-a="screen" data-k="forgot">Zabudol som heslo</button><hr><button data-a="screen" data-k="signup">Vytvoriť účet</button>`),
  signup: () => authCard('Vytvoriť účet', `<form data-f="signup">${field('E-mail', 'email', mail, 'type="email" required autocomplete="email"')}${field('Heslo, aspoň 8 znakov', 'password', '', 'type="password" required minlength="8" maxlength="72" autocomplete="new-password"')}${field('Heslo ešte raz', 'again', '', 'type="password" required minlength="8" maxlength="72" autocomplete="new-password"')}${getInvite() ? '' : field('Odkaz s pozvánkou', 'invite', '', 'required autocomplete="off"') + '<p class="hint">Bez pozvánky sa účet vytvoriť nedá. Vypýtaj si ju od toho, kto partiu vedie.</p>'}<button class="main">Vytvoriť účet</button></form><button class="flat" data-a="screen" data-k="login">Už mám účet</button>`),
  forgot: () => authCard('Zabudnuté heslo', `<p>Pošleme ti e-mail s odkazom, cez ktorý si nastavíš nové.</p><form data-f="forgot">${field('E-mail', 'email', mail, 'type="email" required autocomplete="email"')}<button class="main">Poslať odkaz</button></form><button class="flat" data-a="screen" data-k="login">Späť na prihlásenie</button>`),
  sent: () => authCard('Pozri si e-mail', `<p>Na <b>${esc(mail)}</b> sme poslali odkaz. Otvor ho a potom sa prihlás. Ak nič neprišlo, pozri aj spam.</p><button class="main" data-a="screen" data-k="login">Prihlásiť sa</button><button class="flat" data-a="resend">Poslať potvrdenie znova</button>`),
  newpass: () => authCard('Nové heslo', `<form data-f="newpass">${field('Nové heslo, aspoň 8 znakov', 'password', '', 'type="password" required minlength="8" maxlength="72" autocomplete="new-password"')}${field('Heslo ešte raz', 'again', '', 'type="password" required minlength="8" maxlength="72" autocomplete="new-password"')}<button class="main">Uložiť heslo</button></form>`),
  out: () => authCard('Účet nie je v partii', `<p>Účet máš, len nemáš prístup do partie. Vlož novú pozvánku a vrátiš sa.</p><form data-f="join">${field('Odkaz s pozvánkou', 'invite', '', 'required autocomplete="off"')}<button class="main">Vrátiť sa do partie</button></form><button class="flat" data-a="signout">Odhlásiť sa</button>`),
  setup() {
    if (step === 1) return authCard('Základné údaje', `<p class="hint">Krok 1 z 2</p><form data-f="ob1">${basicsForm(ob)}<button class="main">Ďalej</button></form>`);
    return authCard('Tvoje ciele', `<p class="hint">Krok 2 z 2</p><p>Podľa nich sa ti bude počítať skóre. Neskôr ich zmeníš v Nastaveniach.</p><form data-f="ob2">${goalsForm(ob)}${oldState() ? '<label class="check"><input type="checkbox" name="old" value="1"><span>Preniesť aj zápisy a fotky, ktoré som mal v tomto zariadení pred vytvorením účtu</span></label>' : ''}<button class="main">Hotovo</button></form><p class="hint">Partia uvidí tvoje meno, kroky, dĺžku spánku, jedlo, tréningy, mesačný cieľ a tipy. Fotky postavy, váhu, miery, hodnotenie spánku a týždenný update vidíš v appke len ty.</p><button class="flat" data-a="step1">Späť</button>`);
  },
  me() {
    const own = P === S, day = span === 'day', mon = span === 'month';
    const spans = { day: 'Deň', week: 'Týždeň', month: 'Mesiac' }, pick = day ? when('step', `${dayName(date)}, ${short(date)}`, date >= today(), 'span', spans, span, monthOf(date)) : mon ? when('month', monthName(month), month >= addMonths(thisMonth(), 1), 'span', spans, span, month > thisMonth() ? thisMonth() : month) : pager('span', spans, span, monthOf(date));
    const top = `<header><div><h1>${own ? 'Vitaj, ' : ''}<mark>${esc(P.me.name)}</mark></h1><p>${day ? 'Denný prehľad.' : mon ? 'Mesačný cieľ a recap.' : 'Týždenný prehľad.'}</p></div>${pick}</header>${back ? '<button class="flat" data-a="backfeed">‹ Späť na Nástenku</button>' : ''}${crew()}`;
    if (mon) return top + monthView();
    if (day) return top + tabs('dsec', own ? DSEC : { sum: DSEC.sum, gym: DSEC.gym, food: DSEC.food }, !own && dsec === 'body' ? 'sum' : dsec, S.draft && own ? 'gym' : '') + `<div class="grid">${daySection()}</div>`;
    const s = summarize(P, week), pw = addDays(week, -7), prev = logged(pw, P) ? summarize(P, pw) : null, r = S.reviews[week] || {};
    if (metric === 'weight') metric = 'score';
    series = Array.from({ length: 12 }, (_, i) => addDays(week, (i - 11) * 7)).filter(w => logged(w, P)).map(w => { const x = summarize(P, w); return [w, metric === 'score' ? total(x.c) : metric === 'steps' ? x.raw.stepsAvg : x.raw.tonnage]; });
    const secs = own ? WSEC : { sum: WSEC.sum, gym: WSEC.gym }, sec = secs[wsec] ? wsec : 'sum', head2 = top + tabs('wsec', secs, sec, own && !hasPhoto(week) && week === monday(today()) && parse(today()).getDay() === 0 ? 'body' : '');
    if (sec === 'gym') return head2 + `<div class="grid">${liftCard(lifts === 'best' ? records() : exercises(P.days, week), own).replace('card c4', 'card c8')}<section class="card c4"><h2>Spolu za týždeň</h2><ul class="rows"><li><span>Tréningové dni</span><b>${s.raw.train}</b></li><li><span>Zdvihnuté</span><b>${num(s.raw.tonnage)} kg</b></li><li><span>Iné aktivity</span><b>${num(s.raw.minutes)} min</b></li></ul></section></div>`;
    if (sec === 'body') { const ws = Object.keys(S.measures).sort().filter(w => S.measures[w].weight && w <= week).slice(-12); metric = 'weight'; series = ws.map(w => [w, S.measures[w].weight]); return head2 + `<div class="grid">${checkin().replace('card c8', 'card c12')}<section class="card c12"><h2>Vývoj váhy</h2><div id="chart"></div></section></div>`; }
    if (sec === 'eval') return head2 + `<div class="grid">${adviceCard()}<form class="card c12" data-f="review"><h2>Týždenný update</h2>${[['good', 'Pozitíva'], ['bad', 'Negatíva'], ['focus', 'Zameranie na ďalší týždeň']].map(([k, l]) => `<label>${l}<textarea name="${k}" rows="2" maxlength="500">${esc(r[k])}</textarea></label>`).join('')}<button class="main">Uložiť update</button><p class="hint">Update vidíš len ty.</p></form></div>`;
    return head2 + `<div class="grid">${scoreCard(s, prev)}${weekBars()}${tiles(s, prev, P.me.trainGoal).replace('card c4', 'card c12 wide4')}${chartCard({ score: 'Skóre', steps: 'Kroky denne', tonnage: 'Zdvihnuté kg' })}${own ? '' : tipCards(P.tips.map(t => ({ ...t, by: P.me.name, owner: P.me.id })))}</div>`;
  },
  feed() {
    const list = feed();
    return head('Nástenka', 'Čo sa v partii podarilo. Reaguje sa smajlíkom, odpovedá sa GIFom.', false) + `<div class="feed">${S.giphy ? '' : `<section class="card"><h2>GIFy ešte nie sú zapnuté</h2><p>${S.owner ? 'Vlož kľúč GIPHY v Nastaveniach.' : 'Zapne ich ten, kto partiu vedie.'}</p>${S.owner ? '<button data-tab="settings">Otvoriť Nastavenia</button>' : ''}</section>`}
      ${list.length ? list.map(e => { const gs = S.gifs.filter(g => g.event === e.id && nameOf(g.user_id)); return `<article class="card ${e.kind}">${`<button class="ev" data-a="goev" data-id="${esc(e.id)}">${e.kind === 'win' ? '<i class="ava" aria-hidden="true">1.</i>' : avatar(nameOf(e.who))}<span><b>${esc(e.text)}</b><small>${[e.sub && esc(e.sub), ago(e.at)].filter(Boolean).join(' · ')}</small></span>${e.up ? `<em class="up">+${num(e.up, 1)} %</em>` : ''}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`}${emoRow(e.id)}${gs.length ? `<div class="gifs">${gs.map(gifCard).join('')}</div>` : ''}${S.giphy ? `<button data-a="gif" data-id="${esc(e.id)}">Odpovedať GIFom</button>` : ''}</article>`; }).join('') : '<section class="card"><p>Zatiaľ sa nič nedeje. Prvý odcvičený tréning sa tu objaví sám.</p></section>'}${S.giphy ? '<p class="hint">Powered by GIPHY</p>' : ''}</div>`;
  },
  board() {
    const mon = bspan === 'month'; if (mon && month > thisMonth()) month = thisMonth();
    const top = `${back ? '<button class="flat" data-a="backfeed">‹ Späť na Nástenku</button>' : ''}<header><div><h1>Leaderboard</h1><p>Každý voči vlastným cieľom, ako HDP na obyvateľa v parite kúpnej sily.</p></div>${mon ? when('month', monthName(month), month >= thisMonth(), 'bspan', { week: 'Týždeň', month: 'Mesiac' }, bspan) : pager('bspan', { week: 'Týždeň', month: 'Mesiac' }, bspan)}</header>`;
    if (mon) return top + monthBoard();
    const rows = [S, ...Object.values(S.people)].map(p => summarize(p, week));
    const M = { fair: ['Férové skóre', s => total(s.c), 'b.'], tonnage: ['Zdvihnuté kg', s => s.raw.tonnage, 'kg'], stepsAvg: ['Kroky', s => s.raw.stepsAvg, 'denne'] }, f = M[mode][1];
    rows.sort((a, b) => f(b) - f(a));
    const best = k => { const r = rows.filter(s => s.c[k] !== null), m = Math.max(...r.map(s => s.c[k])); return m > 0 ? r.filter(s => s.c[k] === m).map(s => esc(s.name)).join(', ') : ''; };
    return top + `<div class="grid">
      <section class="card c8">${seg('mode', Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m[0]])), mode)}<ol class="rank">${rows.map(s => `<li><button data-tab="${s.id === S.me.id ? 'me' : s.id}"><b>${1 + rows.filter(o => f(o) > f(s)).length}</b>${avatar(s.name)}<span>${esc(s.name)}${s.id === S.me.id ? ' (ty)' : ''}</span><strong>${num(f(s))} <small>${M[mode][2]}</small></strong></button></li>`).join('')}</ol>
      <p class="hint">${mode === 'fair' ? '' : 'Absolútne číslo pre zaujímavosť. O víťazovi rozhoduje férové skóre.'}</p><details><summary>Výpočet skóre</summary>${HOW}</details></section>
      <div class="stack c4">${rows.length > 1 ? `<section class="card glow"><h2>Najlepší v týždni</h2><ul class="rows">${Object.keys(WEIGHTS).filter(best).map(k => `<li><span>${NAMES[k]}</span><b>${best(k)}</b></li>`).join('')}</ul></section>` : ''}
${exchange()}</div></div>`;
  },
  tips() {
    const T = { ex: 'Tipy na cviky', food: 'Tipy na jedlo', others: 'Tréningy ostatných', science: 'Podľa štúdií' };
    const sub = { ex: 'Cviky, ktoré si navzájom odporúčate.', food: 'Jedlá, ktoré sa vám osvedčili.', others: 'Najlepšie série z posledného týždňa, keď cvičili. Ťukni na cvik a vyskúšaj ho.', science: 'Odporúčania pre spánok, pohyb a jedlo.' };
    const top = `<header><div><h1>${T[tsec]}</h1><p>${sub[tsec]}</p></div><details class="menu dots"><summary aria-label="Vybrať druh tipov"><i></i><i></i><i></i></summary><div>${Object.entries(T).map(([k, n]) => `<button data-a="tsec" data-k="${k}" aria-pressed="${k === tsec}">${n}</button>`).join('')}</div></details></header>`;
    if (tsec === 'science') return top + `<div class="grid">${[['sleep', 'Spánok a regenerácia'], ['move', 'Pohyb a tréning'], ['food', 'Jedlo']].map(([g, n]) => `<section class="card c4"><h2>${n}</h2>${FACTS.filter(f => f[0] === g).map(f => `<div class="fact"><b>${f[1]}</b><p>${f[2]}</p></div>`).join('')}</section>`).join('')}</div><p class="hint">Pre zdravých dospelých. Je to stručný výber z väčších prehľadov výskumu a odporúčaní.</p>`;
    if (tsec === 'others') {
      const cards = Object.entries(S.people).map(([id, p]) => { const d = Object.keys(p.days).filter(d => p.days[d].sessions.length).sort().at(-1), s = d && summarize(p, monday(d)); return s?.ex.length ? `<section class="card c4"><button class="who" data-tab="${id}">${avatar(p.name)}<span>${esc(p.name)}<small>${range(s.week)}, tréningové dni: ${s.raw.train}</small></span></button><div class="lifts">${s.ex.map(e => `<button data-a="try" data-k="${esc(e.ex)}" data-t="${e.t || ''}"><span>${esc(e.ex)}</span><strong>${e.kg ? `${num(e.kg, 1)}<small>kg × ${amount(e)}</small>` : e.t ? amount(e) : `${num(e.reps)}<small>opakovaní</small>`}</strong>${e.ch === null ? '' : delta(e.ch * 100, ' %', 1)}</button>`).join('')}</div></section>` : ''; }).join('');
      return top + `<div class="grid">${cards || '<section class="card c12"><p>Zatiaľ nikto iný nezapísal tréning.</p></section>'}</div>`;
    }
    const food = tsec === 'food', all = [...S.tips.map((t, i) => ({ ...t, by: S.me.name, owner: S.me.id, own: i })).reverse(), ...Object.entries(S.people).flatMap(([id, p]) => (p.tips || []).map(t => ({ ...t, by: p.name, owner: id })))].filter(t => (t.k === 'food') === food);
    return top + `<div class="grid"><form class="card c4" data-f="tip"><h2>${food ? 'Odporučiť jedlo' : 'Odporučiť cvik'}</h2>${field(food ? 'Jedlo' : 'Cvik', 'ex', '', 'required maxlength="50" autocomplete="off"')}<label>${food ? 'Zloženie a popis' : 'Popis a technika'}<textarea name="note" rows="3" maxlength="160"></textarea></label><label>Fotka (nepovinné)<input type="file" name="photo" accept="image/*"></label>${field(food ? 'Odkaz na recept (nepovinné)' : 'Odkaz na video (nepovinné)', 'url', '', 'type="url" maxlength="300" placeholder="https://" autocomplete="off"')}<button class="main">Pridať tip</button><p class="hint">Tip aj s fotkou hneď uvidí celá partia.</p></form>
      ${all.length ? `<div class="tipgrid c8">${tipCards(all)}</div>` : `<section class="card c8"><p class="hint">Zatiaľ tu nie je žiadny tip. Pridaj prvý.</p></section>`}</div>`;
  },
  settings() {
    return head('Nastavenia', esc(user.email || ''), false) + `<div class="grid"><form class="card c4" data-f="goals"><h2>Moje ciele</h2>${goalsForm(S.me)}<button class="main">Uložiť ciele</button></form>
      <form class="card c4" data-f="basics"><h2>O mne</h2>${basicsForm(S.me)}<button class="main">Uložiť</button></form>
      <section class="card c4"><h2>Farba</h2><div class="colors">${PALETTE.map(([n, h]) => `<button data-a="color" data-k="${h}" aria-pressed="${h === hexOf(S.color)}" aria-label="${n}" title="${n}" style="--c:${h}"></button>`).join('')}</div><label class="btn pickc">Vybrať vlastnú farbu<input type="color" data-c="color" value="${hexOf(S.color)}"></label><p class="hint">Farbu vidíš len ty, na všetkých svojich zariadeniach.</p></section>
      ${S.owner ? `<section class="card c4"><h2>Partia</h2><button class="main" data-a="invite">Poslať pozvánku</button><p class="hint">Ak sa odkaz dostal k niekomu cudziemu, zruš ho a pošli nový.</p><button data-a="reinvite">Zrušiť starú pozvánku</button>${Object.keys(S.people).length ? `<ul class="rows">${Object.entries(S.people).map(([id, p]) => `<li>${avatar(p.name)}<span>${esc(p.name)}</span><button class="x" data-a="kick" data-id="${id}" aria-label="Odobrať ${esc(p.name)}">×</button></li>`).join('')}</ul>` : ''}</section>` : ''}
      ${S.owner ? `<section class="card c4"><h2>GIFy na Nástenke</h2><p>Kľúč si zadarmo vytvoríš na <a href="https://developers.giphy.com/dashboard/" target="_blank" rel="noopener noreferrer">stránke GIPHY</a>. Vložíš ho raz a platí pre celú partiu.</p><form data-f="giphy">${field('Kľúč GIPHY (API Key)', 'key', S.giphy, 'maxlength="64" autocomplete="off" spellcheck="false"')}<button class="main">Uložiť kľúč</button></form></section>` : ''}
      <section class="card c4"><h2>Účet</h2><div class="acts"><button data-a="changepass">Zmeniť heslo</button><button data-a="shownews">Čo je nové</button><button data-a="backup">Stiahnuť moje dáta</button><button data-a="signout">Odhlásiť sa</button></div></section></div>`;
  }
};
const tabs = (act, items, cur, dot) => `<div class="tabs" role="group" aria-label="Karty">${Object.entries(items).map(([k, n]) => `<button data-a="${act}" data-k="${k}" aria-pressed="${k === cur}">${n}${k === dot ? '<i></i>' : ''}</button>`).join('')}</div>`;
// Nástenka: udalosti sa skladajú zo zápisov, reaguje sa smajlíkom, odpovedá GIFom.
const EMO = ['❤️', '😂', '🔥', '💪', '👏', '😮'];
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)), d = iso(new Date(t)); return m < 1 ? 'teraz' : m < 60 ? `pred ${m} min` : d === today() ? `dnes ${new Date(t).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' })}` : d === addDays(today(), -1) ? 'včera' : short(d); };
const feed = () => events(S, today());
const news = () => { const n = S.seen || 0; return feed().filter(e => e.who !== S.me.id && e.at > n).length + S.gifs.filter(g => g.user_id !== S.me.id && Date.parse(g.created_at) > n).length; };
let gifFor = '', gifFound = [], gifMemo = {};
async function findGifs(q) {
  const box = $('#gifs .found'), say = t => { box.innerHTML = `<p class="hint">${t}</p>`; };
  if (!gifMemo[q]) {
    say('Hľadám…');
    try {
      const u = new URL(`https://api.giphy.com/v1/gifs/${q ? 'search' : 'trending'}`); u.search = new URLSearchParams({ api_key: S.giphy, limit: '24', rating: 'pg-13', ...(q ? { q, lang: 'sk' } : {}) });
      const x = await fetch(u, { referrerPolicy: 'no-referrer' }); if (!x.ok) return say(x.status === 429 ? 'Veľa hľadaní za hodinu. Skús to neskôr.' : x.status === 401 || x.status === 403 ? 'Kľúč GIPHY neplatí. Správca ho opraví v Nastaveniach.' : 'GIFy sa nedajú načítať.');
      gifMemo[q] = (await x.json()).data.map(g => ({ t: String(g.title || 'GIF').slice(0, 80), u: g.images?.fixed_width?.url })).filter(g => GIF_URL.test(g.u));
    } catch { return say('Bez spojenia s GIPHY. Skús to znova.'); }
  }
  if ($('#gifs input').value.trim() !== q) return;
  gifFound = gifMemo[q]; if (!gifFound.length) return say('Nič sa nenašlo, skús iné slovo.');
  box.innerHTML = gifFound.map((g, i) => `<button data-a="sendgif" data-i="${i}" aria-label="Poslať: ${esc(g.t)}"><img src="${esc(g.u)}" alt="" loading="lazy" referrerpolicy="no-referrer"></button>`).join('');
}
function gifCard(g) {
  return `<figure class="gif"><img src="${esc(g.gif)}" alt="GIF od ${esc(nameOf(g.user_id))}" loading="lazy" referrerpolicy="no-referrer"><figcaption>${esc(nameOf(g.user_id))}, ${ago(Date.parse(g.created_at))}</figcaption>${g.user_id === S.me.id || S.owner ? `<button class="x" data-a="delgif" data-id="${esc(g.id)}" aria-label="Zmazať GIF">×</button>` : ''}</figure>`;
}
function emoRow(id) {
  const list = S.reacts.filter(x => x.event === id && nameOf(x.user_id)), mine = e => list.some(x => x.emoji === e && x.user_id === S.me.id), used = EMO.filter(e => list.some(x => x.emoji === e)), who = e => list.filter(x => x.emoji === e).map(x => nameOf(x.user_id)).join(', ');
  return `<div class="emo">${used.map(e => `<button data-a="react" data-id="${esc(id)}" data-k="${e}" aria-pressed="${mine(e)}" title="${esc(who(e))}">${e} ${list.filter(x => x.emoji === e).length}</button>`).join('')}<details class="menu"><summary aria-label="Pridať reakciu">☺+</summary><div>${EMO.map(e => `<button data-a="react" data-id="${esc(id)}" data-k="${e}" aria-pressed="${mine(e)}">${e}</button>`).join('')}</div></details></div>`;
}
const authCard = (t, body) => `<div class="auth"><p class="logo">Tréning OS</p><section class="card glow"><h1>${t}</h1>${body}</section></div>`;
function tipCards(list) {
  return list.map(t => { const u = safeUrl(t.url), p = t.photo && pics.find(x => x.id === `${t.owner}/${t.i}.jpg`); return `<section class="card c4 tipcard">${p ? `<img src="${esc(p.data)}" alt="${esc(t.ex)}">` : ''}<p class="by">${avatar(t.by)}${esc(t.by)} odporúča</p><h2>${esc(t.ex)}</h2>${t.note ? `<p>${esc(t.note)}</p>` : ''}<div class="acts">${t.k === 'food' ? '' : `<button data-a="try" data-k="${esc(t.ex)}">Vyskúšať</button>`}${u ? `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t.k === 'food' ? 'Recept' : 'Video'}: ${esc(new URL(u).hostname.replace(/^www\./, ''))}</a>` : ''}${t.own !== undefined ? `<button class="x" data-a="deltip" data-i="${t.own}" aria-label="Zmazať tip">×</button>` : ''}</div></section>`; }).join('');
}
function nav() {
  const fresh_ = tab === 'feed' ? 0 : news();
  const b = (k, n, i) => `<button data-tab="${k}" ${tab === k ? 'aria-current="page"' : ''}>${i}<span>${n}</span></button>`, ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  $('nav').innerHTML = `<p class="logo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6M7 6v12M17 6v12M21 9v6M7 12h10"/></svg>Tréning OS</p>${b('me', 'Môj profil', avatar(S.me.name))}${b('feed', 'Nástenka' + (fresh_ ? `<sup>${fresh_ > 9 ? '9+' : fresh_}</sup>` : ''), ic('M4 5h16v11H9l-5 4z'))}${b('board', 'Leaderboard', ic('M5 20v-7M12 20V4M19 20v-10'))}${b('tips', 'Tipy', ic('M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.8.8 1 1.500 1 2.500h6c0-1 .2-1.700 1-2.500A6 6 0 0 0 12 3z'))}<div class="ppl"><h3>Ľudia</h3>${Object.entries(S.people).map(([id, p]) => b(id, esc(p.name), avatar(p.name))).join('') || '<p class="none">Pribudnú, keď si vytvoria účet.</p>'}</div><div class="gap"></div>${b('settings', 'Nastavenia', ic('M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4'))}`;
}
const inputs = () => [...view.querySelectorAll('form[data-f] :is(input,textarea,select)')].filter(e => e.name && e.type !== 'file').map(e => [`${e.form.dataset.f}.${e.name}`, e]);
const orig = e => e.tagName === 'SELECT' ? ([...e.options].find(o => o.defaultSelected) || e.options[0]).value : e.defaultValue;
// Pri prekreslení nestratíme rozpísané polia v ostatných formulároch.
const paintTheme = c => { for (const [k, v] of Object.entries(theme(c))) document.documentElement.style.setProperty(k, v); };
let stale = false;
function draw(saved) {
  const ready = !!(user && S.me && screen === 'app'), now = [screen, step, tab, tsec, dsec, wsec, gym, span, date, week, month].join(), keep = now === ctx ? inputs().filter(([k, e]) => k.split('.')[0] !== saved && (e.type === 'checkbox' ? e.checked : e.value !== orig(e))).map(([k, e]) => [k, e.value]) : [];
  if (ready && tab === 'feed') { const top = Math.max(0, ...feed().map(e => e.at), ...S.gifs.map(g => Date.parse(g.created_at))); if (top > (S.seen || 0)) { S.seen = top; save(S, user.id); push(); } }
  if (ready && !V[tab] && !S.people[tab]) tab = 'me';
  P = S.people[tab] || S; if (P !== S) { if (bar === 'rate') bar = 'steps'; if (metric === 'weight') metric = 'score'; }
  paintTheme(S.color); document.body.classList.toggle('in', ready);
  $('nav').hidden = !ready; if (ready) nav();
  view.innerHTML = ready ? (S.people[tab] ? V.me() : V[tab]()) : V[screen === 'app' ? 'load' : screen]();
  const fields = new Map(inputs()); for (const [k, v] of keep) if (fields.has(k)) { const e = fields.get(k); if (e.type === 'checkbox') e.checked = true; else e.value = v; }
  ctx = now; stale = false; paint();
}
function open(t) { tab = t; back = false; draw(); scrollTo(0, 0); $('nav [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
const go = id => $('#' + id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
// V nedeľu za tento týždeň, v pondelok a utorok ešte za minulý, ak sa v ňom niečo zapisovalo.
function remind() {
  if (screen !== 'app' || !S.me || document.querySelector('dialog[open]')) return;
  const ask = (d, h, t, b) => { const a = $('#ask'); delete a.dataset.w; delete a.dataset.m; Object.assign(a.dataset, d); a.querySelector('h2').textContent = h; a.querySelector('p').textContent = t; a.querySelector('.main').textContent = b; save(S, user.id); a.showModal(); };
  // Prvý týždeň v mesiaci raz ponúkne recap za minulý mesiac.
  const pm = addMonths(thisMonth(), -1);
  if (+today().slice(8) <= 7 && S.recap !== pm && (S.goals[pm] || monthDays(pm).some(d => S.days[d]))) { S.recap = pm; return ask({ m: pm }, `Recap: ${monthName(pm)}`, 'Pozri si, ako ti vyšiel mesiac. Potom si stanov nový cieľ.', 'Otvoriť recap'); }
  if (S.asked === today()) return;
  const wd = parse(today()).getDay(), w = wd === 0 ? monday(today()) : wd <= 2 ? addDays(monday(today()), -7) : null;
  if (!w || hasPhoto(w) || (wd && !logged(w))) return;
  S.asked = today(); ask({ w }, 'Čas na fotku týždňa', `Týždeň ${range(w)}: pridaj jednu fotku a miery, nech vidíš progres.`, 'Odfotiť sa a zmerať');
}
// Synchronizácia: po každej zmene a potom každých 20 sekúnd, kým je appka otvorená.
let busy = null, again = false, timer;
const idle = () => !document.querySelector('.menu[open], dialog[open]') && !document.activeElement?.matches('input,textarea,select');
const refresh = () => { if (screen !== 'app' || idle()) draw(); else stale = true; };
function push() { clearTimeout(timer); timer = setTimeout(run, 400); }
function run() {
  if (busy) { again = true; return busy; }
  return busy = (async () => {
    const u = user, state = S; if (!u) return;
    try {
      const r = await sync(state, u.id); if (user !== u || S !== state) return;
      save(S, u.id); $('#net').hidden = true;
      if (r.bad) { console.error(r.bad); toast('Niektorý zápis sa neuložil. Skontroluj, či nie je príliš dlhý.'); }
      if (!S.member && getInvite() && await joinCrew()) { again = true; return; }
      const next = !S.member ? 'out' : ['newpass'].includes(screen) ? screen : S.me ? 'app' : 'setup';
      if (next !== screen) { screen = next; draw(); } else if (r.changed || stale) refresh();
      if (screen === 'app') checkNews().then(shown => { if (!shown) remind(); });
      if (S.member) syncPhotos(S, u.id).then(async hit => { if (hit && user === u) { pics = await photos.all(); refresh(); } }).catch(console.warn);
      if (r.dirty && !r.bad) again = true;
    } catch (e) { console.warn(e); $('#net').hidden = false; }
  })().finally(() => { busy = null; if (again) { again = false; push(); } });
}
setInterval(() => { if (user && !document.hidden) run(); }, 20000);
addEventListener('online', run);
async function onAuth(event, session) {
  if (event === 'PASSWORD_RECOVERY') screen = 'newpass';
  if (!session) { if (user) { S = P = fresh(); pics = []; ctx = ''; } user = null; if (!['signup', 'forgot', 'sent', 'login'].includes(screen)) screen = getInvite() && !localStorage.getItem('trening-os-seen') ? 'signup' : 'login'; return draw(); }
  if (user?.id === session.user.id) { if (event === 'PASSWORD_RECOVERY') draw(); return; }
  user = session.user; S = P = migrate(load(user.id)); ob = {}; step = 1; tab = 'me'; localStorage.setItem('trening-os-seen', '1');
  if (screen !== 'newpass') screen = S.me && S.member ? 'app' : 'load';
  pics = await photos.all().catch(() => []); draw(); navigator.storage?.persist?.(); await run();
}
const getInvite = () => localStorage.getItem('trening-os-invite') || '';
const readInvite = t => { const m = String(t).match(/#join=([a-z0-9]{20,64})/) || String(t).trim().match(/^([a-z0-9]{20,64})$/); if (m) localStorage.setItem('trening-os-invite', m[1]); return !!m; };
// Účet bez partie skúsi uloženú pozvánku raz; neplatnú zahodíme.
async function joinCrew() { const { data, error } = await sb.rpc('join_crew', { c: getInvite() }); if (error) throw error; localStorage.removeItem('trening-os-invite'); return !!data; }
const backTo = () => location.origin + location.pathname;
// Chyby prihlásenia po slovensky.
function authError(e) {
  const c = `${e.code || ''} ${e.message || ''}`;
  toast(/invalid_credentials|Invalid login/.test(c) ? 'Nesprávny e-mail alebo heslo.' : /not_confirmed|not confirmed/.test(c) ? 'Najprv potvrď e-mail cez odkaz, ktorý sme ti poslali.' : /already/.test(c) ? 'Tento e-mail už účet má. Prihlás sa.' : /Database error|invalid invite|unexpected_failure/.test(c) ? 'Účet sa nedal vytvoriť. Pozvánka zrejme neplatí, vypýtaj si novú.' : /email_send_rate|email rate limit/.test(c) ? 'Appka teraz nemôže poslať viac e-mailov. Nie je to tvoja chyba, daj vedieť tomu, kto ťa pozval.' : /rate/.test(c) ? 'Priveľa pokusov. Skús to o chvíľu.' : /not_authorized|not authorized|sending/i.test(c) ? 'E-mail sa nepodarilo poslať. Odosielanie ešte nie je nastavené.' : /same_password/.test(c) ? 'Nové heslo musí byť iné ako staré.' : /weak/.test(c) ? 'Heslo je slabé, zvoľ iné.' : /fetch|network/i.test(c) ? 'Bez spojenia. Skús to znova.' : 'Nepodarilo sa. Skús to ešte raz.');
}
const addPic = async file => { const w = week, id = `${user.id}/${w}.jpg`, data = await shrink(file); await putPhoto('telo', id, data); const p = { id, b: 'telo', kind: 'week', date: w, v: '', data }; await photos.put(p); pics = [...pics.filter(x => x.id !== id), p]; push(); };
async function send(text, url) {
  try { if (navigator.share) await navigator.share({ text: `${text}\n${url}` }); else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Skopírované, vlož to do správy.'); } }
  catch (e) { if (e.name !== 'AbortError') prompt('Skopíruj odkaz:', url); }
}
async function bringOld() {
  const o = migrate(oldState());
  for (const k of ['days', 'measures', 'reviews', 'goals']) S[k] = { ...o[k], ...S[k] };
  S.tips = [...o.tips.map(t => ({ ...t, i: /^[a-z0-9]{6,40}$/.test(t.i) ? t.i : uid(), photo: false })), ...S.tips];
  for (const p of await photos.old().catch(() => [])) if (isBody(p)) await putPhoto('telo', `${user.id}/${monday(p.date)}.jpg`, p.data).catch(console.warn);
}
const setFocus = k => { if (FOCUS[k]) S.focus = k; };
const goalsOf = f => ({ trainGoal: +f.trainGoal, stepsGoal: +f.stepsGoal, sleepGoal: +f.sleepGoal }), basicsOf = f => ({ name: f.name.trim() || 'Bez mena', level: +f.level });

// Nový cvik dostane toľko sérií, koľko mal minule, inak tri.
function addEx(ex, t) { const w = S.draft; if (t === undefined) t = !!past(S.days, ex, w.date, w.sid)[0]?.sets[0].t; const h = past(S.days, ex, w.date, w.sid, !!t)[0]; if (w.ex.length < 30) w.ex.push({ ex, ...(t ? { t: 1 } : {}), sets: Array.from({ length: h?.sets.length || 3 }, () => ({ kg: '', reps: '', done: false })) }); }
function startWork(id) { const x = routines().find(y => y.id === id); S.draft = { date, rid: id, name: x.name, ex: [] }; for (const e of x.ex) addEx(e, !!x.hold?.some(h => same(h, e))); if (prefill && !x.ex.some(e => same(e, prefill))) addEx(prefill, prefillT || undefined); prefill = ''; prefillT = false; commit(); go('gym'); }

// Čo je nové: news.json sa sťahuje čerstvé, aby sa o zmene dozvedel aj ten, kto má appku otvorenú.
let news_ = [], newsAt = 0;
function showNews(list, from) {
  const d = $('#news'), l = list.filter(n => n.id > from && n.id <= BUILD); if (!l.length || document.querySelector('dialog[open]')) return false;
  d.querySelector('.list').innerHTML = l.map(n => `<h3>${short(n.date)}</h3>${n.items.map(i => `<div class="fact"><b>${esc(i.t)}</b><p>${esc(i.how)}</p></div>`).join('')}`).join(''); d.showModal(); d.querySelector('.list').scrollTop = 0; return true;
}
async function checkNews() {
  if (Date.now() - newsAt > 120000) {
    try { const x = await fetch('news.json', { cache: 'no-store' }); if (x.ok) { const l = await x.json(); if (Array.isArray(l)) { news_ = l; newsAt = Date.now(); } } } catch { }
  }
  $('#upd').hidden = !(user && news_.some(n => n.id > BUILD));
  if (screen === 'app' && S.me && (S.news || 0) < BUILD && news_.length) return showNews(news_, S.news || 0);
}
let gifTimer;
document.addEventListener('input', e => { if (e.target.id === 'gifq') { clearTimeout(gifTimer); gifTimer = setTimeout(() => findGifs(e.target.value.trim().slice(0, 50)), 700); } });
const F = {
  async login(f) { mail = f.email.trim(); const { error } = await sb.auth.signInWithPassword({ email: mail, password: f.password }); if (error) authError(error); },
  async signup(f) {
    mail = f.email.trim(); if (f.password !== f.again) return toast('Heslá sa nezhodujú.');
    if (f.invite && !readInvite(f.invite)) return toast('Toto nie je odkaz s pozvánkou.');
    const { data, error } = await sb.auth.signUp({ email: mail, password: f.password, options: { data: { invite: getInvite() }, emailRedirectTo: backTo() } });
    if (error) { if (/already/.test(`${error.code} ${error.message}`)) { screen = 'login'; draw(); } if (/Database error|unexpected_failure/.test(`${error.code} ${error.message}`)) { localStorage.removeItem('trening-os-invite'); draw(); } return authError(error); }
    if (data.user?.identities && !data.user.identities.length) { screen = 'login'; draw(); return authError({ message: 'already' }); }
    if (!data.session) { screen = 'sent'; draw(); }
  },
  async join(f) { if (!readInvite(f.invite)) return toast('Toto nie je odkaz s pozvánkou.'); if (!await joinCrew()) return toast('Pozvánka už neplatí. Vypýtaj si novú.'); toast('Si späť v partii'); await run(); },
  async forgot(f) { mail = f.email.trim(); const { error } = await sb.auth.resetPasswordForEmail(mail, { redirectTo: backTo() }); if (error) return authError(error); toast('Ak účet existuje, odkaz je na ceste.'); screen = 'login'; draw(); },
  async newpass(f) { if (f.password !== f.again) return toast('Heslá sa nezhodujú.'); const { error } = await sb.auth.updateUser({ password: f.password }); if (error) return authError(error); toast('Heslo je zmenené'); screen = S.me ? 'app' : 'load'; ctx = ''; draw(); run(); },
  ob1(f) { Object.assign(ob, basicsOf(f)); step = 2; draw(); scrollTo(0, 0); },
  async ob2(f) { S.me = { id: user.id, ...ob, ...goalsOf(f) }; setFocus(f.focus); S.news = BUILD; step = 1; ob = {}; if (f.old) await bringOld(); screen = 'app'; tab = 'me'; span = 'day'; commit('Hotovo, môžeš zapisovať'); scrollTo(0, 0); },
  basics(f) { Object.assign(S.me, basicsOf(f)); commit('Uložené', 'basics'); },
  async giphy(f) { const k = f.key.trim(); if (!/^[A-Za-z0-9]{0,64}$/.test(k)) return toast('Kľúč má mať len písmená a číslice.'); const { error } = await sb.from('config').update({ giphy_key: k }).eq('id', true); if (error) throw error; S.giphy = k; gifMemo = {}; commit(k ? 'GIFy sú zapnuté' : 'GIFy sú vypnuté', 'giphy'); },
  goals(f) { Object.assign(S.me, goalsOf(f)); setFocus(f.focus); commit('Ciele uložené', 'goals'); },
  food(f) { Object.assign(day(), { food: f.food.trim(), kcal: Math.min(20000, Math.round(val(f.kcal))) }); commit('Jedlo uložené', 'food'); },
  steps(f) { day().steps = Math.min(200000, Math.round(val(f.steps))); commit('Kroky uložené', 'steps'); },
  addex(f) { const ex = f.ex.trim(); if (!ex) return; if (S.draft.ex.some(e => same(e.ex, ex))) return toast('Tento cvik tam už je.'); addEx(ex, !!f.t); commit('', 'addex'); $('[data-f=addex] input')?.scrollIntoView({ block: 'center' }); },
  routine(f) { const name = f.name.trim(), id = uid(); if (!name) return; S.routines[id] = { name, ex: [], n: Date.now(), ...(f.kind === 'time' ? { kind: 'time' } : {}) }; if (f.kind === 'time') { gym = id; commit('Tréning vytvorený', 'routine'); } else { gym = ''; startWork(id); } },
  act(f) { const min = Math.round(val(f.min)); if (!min) return toast('Doplň počet minút.'); (day().activities ||= []).push({ id: uid(), type: S.routines[gym].name, min, hard: f.hard, at: Date.now() }); gym = ''; commit('Tréning uložený', 'act'); },
  meas(f) { S.measures[week] = Object.fromEntries(Object.keys(MEAS).map(k => [k, val(f[k])])); commit('Miery uložené', 'meas'); },
  review(f) { S.reviews[week] = { good: f.good, bad: f.bad, focus: f.focus }; commit('Update uložený', 'review'); },
  async tip(f) {
    const u = f.url.trim(); if (u && !safeUrl(u)) return toast('Odkaz musí začínať https://');
    const t = { i: uid(), k: tsec, ex: f.ex.trim(), note: f.note.trim(), url: safeUrl(u) };
    if (f.photo?.size) { const p = { id: `${user.id}/${t.i}.jpg`, b: 'tipy', date: '', kind: 'tip', v: '', data: await shrink(f.photo, 1000) }; await putPhoto('tipy', p.id, p.data); await photos.put(p); pics.push(p); t.photo = true; }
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
  gpct(f) { S.goals[month].pct = +f.pct; commit('Postup uložený', 'gpct'); }
};
const A = {
  day(b) { date = b.d; const jump = span === 'week'; span = 'day'; draw(); if (jump) scrollTo(0, 0); },
  step(b) { date = addDays(date, +b.n); week = monday(date); draw(); },
  calm(b) { $('#cal').innerHTML = calGrid(b.k); $('#cal .calh b').scrollIntoView({ block: 'nearest' }); },
  calday(b) { setWeek(monday(b.d)); date = b.d; span = 'day'; back = false; draw(); scrollTo(0, 0); },
  span(b) { span = b.k; gtype = ''; if (span === 'month') month = monthOf(date); draw(); },
  bspan(b) { bspan = b.k; if (bspan === 'month') month = monthOf(date); draw(); }, rank(b) { rank = b.k; draw(); },
  month(b) { month = addMonths(month, +b.n); gtype = ''; draw(); },
  recap() { bspan = 'month'; open('board'); }, bar(b) { bar = b.k; draw(); },
  week(b) { setWeek(addDays(week, 7 * b.n)); draw(); },
    goev(b) {
    const e = feed().find(x => x.id === b.id); if (!e) return;
    if (e.kind === 'win') { bspan = 'week'; mode = 'fair'; setWeek(e.week); open('board'); }
    else {
      if (e.month) { span = 'month'; month = e.month; } else { span = 'day'; date = e.day; week = monday(date); dsec = e.ref ? 'gym' : 'sum'; }
      open(e.who === S.me.id ? 'me' : e.who);
    }
    back = true; draw();
    const x = e.ref && $(`#e-${e.ref}`); if (x) { x.classList.add('hit'); x.scrollIntoView({ block: 'center' }); }
  },
  backfeed() { open('feed'); },
  shownews() { showNews(news_, 0); },
  closenews() { $('#news').close(); S.news = Math.max(S.news || 0, BUILD); save(S, user.id); push(); remind(); },
  reload() { location.reload(); },
  gif(b) { gifFor = b.id; const d = $('#gifs'); d.querySelector('input').value = ''; d.showModal(); findGifs(''); },
  closegif() { $('#gifs').close(); },
  async sendgif(b) {
    const g = gifFound[b.i], x = { id: crypto.randomUUID(), event: gifFor, user_id: user.id, gif: g.u }; $('#gifs').close();
    const { error } = await sb.from('gifs').insert(x); if (error) throw error; S.gifs.push({ ...x, created_at: new Date().toISOString() }); save(S, user.id); draw();
  },
  async delgif(b) { if (!confirm('Zmazať tento GIF?')) return; const { error } = await sb.from('gifs').delete().eq('id', b.id); if (error) throw error; S.gifs = S.gifs.filter(g => g.id !== b.id); save(S, user.id); draw(); },
  async react(b) {
    const row = { event: b.id, user_id: user.id, emoji: b.k }, is = x => x.event === b.id && x.user_id === user.id && x.emoji === b.k, had = S.reacts.some(is);
    const { error } = had ? await sb.from('event_reactions').delete().match(row) : await sb.from('event_reactions').insert(row); if (error && error.code !== '23505') throw error;
    S.reacts = S.reacts.filter(x => !is(x)); if (!had) S.reacts.push(row); save(S, user.id); draw();
  },
  tsec(b) { tsec = b.k; draw(); },
  del(b) { if (!confirm('Zmazať tento záznam?')) return; day()[b.l] = day()[b.l].filter(i => i.id !== b.id); commit(); },
  gym(b) { gym = b.k; draw(); },
  dsec(b) { dsec = b.k; draw(); }, wsec(b) { wsec = b.k; draw(); },
  startw(b) { if (S.routines[b.id].kind === 'time') { gym = b.id; draw(); } else startWork(b.id); },
  editw(b) { if (S.draft) return toast('Najprv dokonči rozpísaný tréning.'); const x = day().sessions.find(y => y.id === b.id); S.draft = { date, rid: x.rid || '', sid: x.id, name: x.name || 'Tréning', ex: byEx(x.sets).map(g => ({ ex: g.ex, ...(g.t ? { t: 1 } : {}), sets: g.sets.map(y => ({ kg: y.kg || '', reps: y.reps, done: true })) })) }; commit(); go('gym'); },
  dropw() { if (!confirm(S.draft.sid ? 'Zrušiť úpravu? Pôvodný tréning zostane.' : 'Zahodiť rozpísaný tréning?')) return; S.draft = null; commit(); },
  addset(b) { const e = S.draft.ex[b.i]; e.sets.push({ kg: e.sets.at(-1)?.kg || '', reps: '', done: false }); commit(); },
  delset(b) { const e = S.draft.ex[b.i]; if (e.sets.length < 2) return toast('Cvik odoberieš krížikom pri názve.'); if (!confirm('Zmazať túto sériu?')) return; e.sets.splice(+b.j, 1); commit(); },
  delex(b) { if (!confirm('Odobrať tento cvik z tréningu?')) return; S.draft.ex.splice(+b.i, 1); commit(); },
  tick(b) {
    const w = S.draft, e = w.ex[b.i], x = e.sets[b.j], p = past(S.days, e.ex, w.date, w.sid, !!e.t)[0]?.sets[b.j];
    // Prázdne políčka pri odškrtnutí prevezmú minulé hodnoty.
    if (!x.done) { if (x.reps === '' && p) x.reps = p.reps; if (x.kg === '' && p?.kg) x.kg = p.kg; if (!Math.round(val(x.reps))) return toast(e.t ? 'Doplň sekundy.' : 'Doplň opakovania.'); }
    x.done = !x.done; commit();
  },
  renrout() { const id = S.draft?.rid || gym, x = S.routines[id], name = prompt('Názov tréningu', S.draft?.name || x?.name)?.trim().slice(0, 30); if (!name) return; if (S.draft) S.draft.name = name; S.routines[id] = { ex: [], n: Date.now(), ...x, name }; commit('Premenované'); },
  delrout() { const id = S.draft?.rid || gym; if (!confirm(`Odstrániť ${S.routines[id]?.name || S.draft?.name} z ponuky? Odcvičené tréningy zostanú.`)) return; delete S.routines[id]; S.draft = null; gym = ''; commit('Odstránené'); },
  finish() {
    const w = S.draft, sets = w.ex.flatMap(e => e.sets.filter(x => Math.round(val(x.reps)) > 0).map(x => ({ ex: e.ex, kg: Math.min(1000, val(x.kg)), reps: Math.min(10000, Math.round(val(x.reps))), ...(e.t ? { t: 1 } : {}) })));
    if (!sets.length) return toast('Doplň aspoň jednu sériu.');
    const g = byEx(sets), cmpd = g.map(e => [e, past(S.days, e.ex, w.date, w.sid, !!e.t)[0]]).filter(x => x[1]), up = cmpd.filter(([e, h]) => bestOf(e.sets) > bestOf(h.sets)).length;
    const d = S.days[w.date] ||= {}, x = { id: w.sid || uid(), name: w.name, sets, at: (w.sid && d.sessions?.find(y => y.id === w.sid)?.at) || Date.now() }; if (w.rid) x.rid = w.rid;
    d.sessions = w.sid ? (d.sessions || []).map(y => y.id === w.sid ? x : y) : [...(d.sessions || []), x];
    if (w.rid && !w.sid) S.routines[w.rid] = { n: Date.now(), ...S.routines[w.rid], name: w.name, ex: w.ex.map(e => e.ex), hold: w.ex.filter(e => e.t).map(e => e.ex) };
    S.draft = null; commit(cmpd.length ? `Tréning uložený. Zlepšenie: ${up} z ${cmpd.length} cvikov.` : 'Tréning uložený. Cviky tu nabudúce nájdeš.');
  },
  async delpic(b) { if (!confirm('Natrvalo zmazať túto fotku?')) return; await delPhoto('telo', b.id); pics = pics.filter(p => p.id !== b.id); draw(); },
  async deltip(b) { if (!confirm('Zmazať tento tip?')) return; const t = S.tips[+b.i], id = `${user.id}/${t.i}.jpg`; if (t.photo) { await delPhoto('tipy', id); pics = pics.filter(p => p.id !== id); } S.tips = S.tips.filter(x => x !== t); commit(); },
  try(b) { const ex = b.k; span = 'day'; dsec = 'gym'; if (S.draft) { if (!S.draft.ex.some(e => same(e.ex, ex))) addEx(ex, b.t ? true : undefined); save(S, user.id); } else { prefill = ex; prefillT = !!b.t; gym = ''; setWeek(monday(today())); } open('me'); go('gym'); },
  color(b) { S.color = b.k; commit(); },
  later() { $('#ask').close(); },
gocheck() {
    const { w, m } = $('#ask').dataset; $('#ask').close();
    if (m) { month = m; span = 'month'; open('me'); } else { setWeek(w); span = 'week'; wsec = 'body'; open('me'); }
  },
  mode(b) { mode = b.k; draw(); }, metric(b) { metric = b.k; draw(); }, lifts(b) { lifts = b.k; draw(); },
  eye(_, b) { const i = b.parentNode.querySelector('input'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Skryť heslo' : 'Zobraziť heslo'); },
  screen(b) { screen = b.k; draw(); scrollTo(0, 0); },
  step1() { step = 1; draw(); },
  async resend() { const { error } = await sb.auth.resend({ type: 'signup', email: mail, options: { emailRedirectTo: backTo() } }); error ? authError(error) : toast('Poslané znova'); },
  changepass() { screen = 'newpass'; draw(); },
  async signout() {
    if (user && isDirty(S, user.id)) { await run(); if (isDirty(S, user.id) && !confirm('Niektoré zápisy sa ešte neodoslali a odhlásením ich stratíš. Odhlásiť sa aj tak?')) return; }
    const id = user?.id; await sb.auth.signOut({ scope: 'local' }); if (id) forget(id); await photos.clear(); screen = 'login'; draw();
  },
  invite() { return send('Pridaj sa k nám do Tréning OS:', inviteUrl()); },
  async reinvite() { if (!confirm('Starý odkaz prestane platiť. Kto už účet má, zostáva.')) return; await newInvite(); commit('Nová pozvánka je pripravená'); },
  async kick(b) { if (!confirm(`Odobrať ${S.people[b.id].name}? Natrvalo sa zmažú aj jeho zápisy. Doterajšia pozvánka prestane platiť, vrátiť sa môže len s novou.`)) return; const { error } = await sb.from('members').delete().eq('user_id', b.id); if (error) throw error; delete S.people[b.id]; await newInvite(); commit('Odobraté'); },
  backup() {
    const u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'trening-os', state: { ...S, base: undefined, people: undefined, invite: undefined }, photos: pics.filter(isBody) })], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: u, download: `trening-os-${today()}.json` }).click(); setTimeout(() => URL.revokeObjectURL(u), 9000);
  }
};
const C = {
  focus(e) { setFocus(e.value); commit('Zameranie uložené'); },
  cmp(e) { cmp = e.value; draw(); },
  sleep(e) { day().sleep = +e.value; commit('Dĺžka spánku uložená'); },
  rate(e) { day().rate = +e.value; commit('Kvalita spánku uložená'); },
  async mark(e) {
    const k = +e.value, row = { rater: user.id, target: P.me.id, day: date }, q = sb.from('ratings'), { error } = k ? await q.upsert({ ...row, score: k }, { onConflict: 'rater,target,day' }) : await q.delete().match(row);
    if (error) { draw(); throw error; }
    S.ratings = S.ratings.filter(x => !(x.rater === row.rater && x.target === row.target && x.day === row.day)); if (k) S.ratings.push({ ...row, score: k }); save(S, user.id); toast(k ? 'Hodnotenie uložené' : 'Hodnotenie zrušené'); draw();
  },
  color(e) { S.color = hexOf(e.value); commit('Farba uložená'); },
  gtype(e) { gtype = e.value; draw('goal'); },
  async photo(e) { await addPic(e.files[0]); toast('Fotka uložená'); draw(); }
};
const guard = f => async (...a) => { try { await f(...a); } catch (e) { console.error(e); toast('Nepodarilo sa. Skús to ešte raz.'); } };
document.addEventListener('submit', guard(async e => { e.preventDefault(); await F[e.target.dataset.f](Object.fromEntries(new FormData(e.target))); }));
document.addEventListener('click', e => document.querySelectorAll('.menu[open]').forEach(m => { if (!e.composedPath().includes(m)) m.open = false; }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.menu[open]').forEach(m => { m.open = false; m.querySelector('summary').focus(); }); });
document.addEventListener('click', guard(async e => { const b = e.target.closest('button'); if (b?.dataset.tab) open(b.dataset.tab); else if (b?.dataset.a) await A[b.dataset.a](b.dataset, b); }));
document.addEventListener('change', guard(async e => { const c = e.target.dataset.c; if (c && (e.target.type !== 'file' || e.target.files.length)) await C[c](e.target); }));
document.addEventListener('input', e => { if (e.target.type === 'color') paintTheme(e.target.value); const w = e.target.dataset.w; if (w && S.draft) { const [i, j, k] = w.split('.'); S.draft.ex[i].sets[j][k] = e.target.value; save(S, user.id); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) remind(); });
addEventListener('resize', paint);
document.addEventListener('focusout', () => setTimeout(() => { if (stale && idle()) draw(); }, 150));
document.addEventListener('visibilitychange', () => { if (!document.hidden && user) run(); });
if (readInvite(startHash.startsWith('#join=') ? startHash : '')) history.replaceState(null, '', location.pathname);
if (/error_code=/.test(startHash)) { history.replaceState(null, '', location.pathname); toast('Odkaz už neplatí. Vyžiadaj si nový.'); }
if (/type=recovery/.test(startHash)) screen = 'newpass';
addEventListener('hashchange', () => { if ((!user || screen === 'out') && readInvite(location.hash)) { history.replaceState(null, '', location.pathname); if (user) run(); else { screen = 'signup'; draw(); } } });

draw(); document.fonts?.ready.then(paint);
sb.auth.onAuthStateChange((e, session) => { setTimeout(guard(() => onAuth(e, session)), 0); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
