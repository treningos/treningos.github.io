import { WEIGHTS, iso, parse, addDays, monday, weekDays, strength, summarize, total, encode, decode } from './score.js';
import { uid, fresh, load, save, photos, shrink } from './store.js';

let S = load(), tab = 'dnes', date = iso(new Date()), week = monday(date), mode = 'fair', person = null, pics = [], draft = [], cmp = {}, lastEx = '';
const $ = s => document.querySelector(s), view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (x, d = 0) => Number(x).toLocaleString('sk-SK', { maximumFractionDigits: d });
const val = x => { const n = parseFloat(String(x).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : 0; };
const nice = d => parse(d).toLocaleDateString('sk-SK', { weekday: 'long', day: 'numeric', month: 'long' });
const short = d => parse(d).toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric' });
const range = w => `${short(w)} až ${short(addDays(w, 6))}`;
const NAMES = { cons: 'Tréningy', steps: 'Kroky', prog: 'Sila', reg: 'Režim' };
const EX = ['Drep', 'Bench press', 'Mŕtvy ťah', 'Tlak nad hlavu', 'Zhyby', 'Kliky', 'Príťahy v predklone', 'Sťahovanie kladky', 'Legpress', 'Bicepsový zdvih', 'Tricepsové sťahovanie', 'Upažovanie', 'Výpady', 'Plank'];
const ACT = ['Beh', 'Bicykel', 'Futbal', 'Plávanie', 'Turistika', 'Tenis', 'Basketbal', 'Joga', 'Iné'];
const POSE = { front: 'Spredu', side: 'Zboku', back: 'Zozadu' };
const MEAS = { waist: 'Pás', chest: 'Hrudník', arm: 'Ruka', thigh: 'Stehno' };

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
const today = () => iso(new Date());
const day = () => S.days[date] ||= {};
function commit(msg) { try { save(S); if (msg) toast(msg); } catch { toast('Nepodarilo sa uložiť, v telefóne chýba miesto.'); } draw(); }

const field = (l, n, v = '', a = '') => `<label>${l}<input name="${n}" value="${esc(v)}" ${a}></label>`;
const dec = 'inputmode="decimal" autocomplete="off"', int = 'inputmode="numeric" autocomplete="off"';
const pager = (label, kind, last) => `<div class="pager"><button data-a="${kind}" data-n="-1" aria-label="Späť">‹</button><h1>${label}</h1><button data-a="${kind}" data-n="1" aria-label="Ďalej" ${last ? 'disabled' : ''}>›</button></div>`;
const datePager = () => pager(date === today() ? `Dnes, ${short(date)}` : nice(date), 'day', date >= today());
const del = (list, id, what) => `<button class="x" data-a="del" data-l="${list}" data-id="${id}" aria-label="Zmazať ${esc(what)}">×</button>`;

function chart(points, unit) {
  if (points.length < 2) return '<p class="hint">Graf sa ukáže po dvoch zápisoch.</p>';
  const v = points.map(p => p[1]), lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
  const xy = points.map((p, i) => [8 + i * 304 / (points.length - 1), 78 - (p[1] - lo) / r * 62]);
  const [lx, ly] = xy.at(-1);
  return `<svg class="chart" viewBox="0 0 320 90" role="img" aria-label="Vývoj od ${num(v[0], 1)} po ${num(v.at(-1), 1)} ${unit}"><polyline points="${xy.map(p => p.join()).join(' ')}"/><circle cx="${lx}" cy="${ly}" r="5"/></svg><div class="ends"><span>${short(points[0][0])}: ${num(v[0], 1)} ${unit}</span><b>${short(points.at(-1)[0])}: ${num(v.at(-1), 1)} ${unit}</b></div>`;
}
function bars(c) {
  return `<dl class="bars">${Object.keys(WEIGHTS).map(k => `<div><dt>${NAMES[k]}</dt><dd><i style="width:${c[k] === null ? 0 : Math.round(c[k] * 100)}%"></i></dd><span>${c[k] === null ? 'bez porovnania' : `${num(c[k] * WEIGHTS[k])} / ${WEIGHTS[k]}`}</span></div>`).join('')}</dl>`;
}

const V = {
  start() {
    return `<section class="hero"><h1>Tréning OS</h1><p>Zapisuj si jedlo, tréning, kroky a postavu. V nedeľu sa porovnáte férovo: každý voči vlastným cieľom.</p></section>
    <form data-f="me" class="card">${profile({})}<button class="main">Začať</button></form>
    <p class="hint">Bez účtu a hesla. Zápisy a fotky zostávajú v tomto zariadení. Na iPhone si stránku najprv pridaj na plochu (Zdieľať, Pridať na plochu) a začni až v nej, lebo Safari a ikona na ploche môžu mať oddelené dáta.</p>
    <label class="link">Mám zálohu, chcem ju obnoviť<input type="file" accept="application/json,.json" data-c="restore" hidden></label>`;
  },
  dnes() {
    const d = S.days[date] || {}, meals = d.meals || [], freq = {};
    for (const x of Object.values(S.days)) for (const m of x.meals || []) if (m.text) (freq[m.text] ||= { ...m, n: 0 }).n++;
    const fav = Object.values(freq).filter(m => m.n > 1).sort((a, b) => b.n - a.n).slice(0, 5);
    const kcal = meals.reduce((a, m) => a + m.kcal, 0), pro = meals.reduce((a, m) => a + m.protein, 0);
    return datePager() + `
    <form data-f="basic" class="card trio">${field('Kroky', 'steps', d.steps || '', int)}${field('Váha (kg)', 'weight', d.weight || '', dec)}${field('Spánok (h)', 'sleep', d.sleep || '', dec)}<button class="main">Uložiť</button></form>
    <section class="card"><h2>Jedlo</h2>${meals.length ? `<ul>${meals.map(m => { const p = pics.find(p => p.id === m.photo); return `<li>${p ? `<img class="thumb" src="${esc(p.data)}" alt="">` : ''}<span>${esc(m.text || 'Fotka jedla')}<small>${[m.kcal && num(m.kcal) + ' kcal', m.protein && num(m.protein) + ' g bielkovín'].filter(Boolean).join(', ')}</small></span>${del('meals', m.id, m.text)}</li>`; }).join('')}</ul>${kcal || pro ? `<p class="sum">Spolu ${num(kcal)} kcal, ${num(pro)} g bielkovín</p>` : ''}` : '<p class="hint">Zatiaľ nič. Stačí krátky popis alebo fotka.</p>'}
      ${fav.length ? `<div class="chips">${fav.map(m => `<button data-a="fav" data-t="${esc(m.text)}" data-k="${m.kcal}" data-p="${m.protein}">+ ${esc(m.text)}</button>`).join('')}</div>` : ''}
      <form data-f="meal">${field('Čo si jedol?', 'text', '', 'maxlength="120" autocomplete="off"')}<div class="duo">${field('Kalórie (nepovinné)', 'kcal', '', int)}${field('Bielkoviny v g (nepovinné)', 'protein', '', int)}</div><label class="file">Fotka jedla (nepovinné)<input type="file" name="photo" accept="image/*"></label><button class="main">Pridať jedlo</button></form></section>`;
  },
  trening() {
    const d = S.days[date] || {}, all = [...new Set([...EX, ...Object.values(S.days).flatMap(x => (x.sessions || []).flatMap(s => s.sets.map(y => y.ex)))])];
    return datePager() + `
    <section class="card"><h2>Silový tréning</h2>
      ${draft.length ? `<ul>${draft.map((s, i) => `<li><span>${esc(s.ex)}<small>${s.kg ? num(s.kg, 1) + ' kg' : 'vlastná váha'}, ${s.reps} opakovaní</small></span><button class="x" data-a="undraft" data-i="${i}" aria-label="Zmazať sériu">×</button></li>`).join('')}</ul>` : ''}
      <form data-f="set">${field('Cvik', 'ex', lastEx, 'list="ex" required maxlength="50" autocomplete="off"')}<datalist id="ex">${all.map(e => `<option value="${esc(e)}">`).join('')}</datalist><p class="hint" id="prev">${prev(lastEx)}</p>
      <div class="duo">${field('Váha (kg)', 'kg', draft.at(-1)?.kg || '', dec)}${field('Opakovania', 'reps', draft.at(-1)?.reps || '', int + ' required')}</div><button>Pridať sériu</button></form>
      ${draft.length ? `<button class="main" data-a="finish">Uložiť tréning (${draft.length})</button>` : ''}</section>
    <section class="card"><h2>Iná aktivita</h2><form data-f="act"><label>Druh<select name="type">${ACT.map(a => `<option>${a}</option>`).join('')}</select></label><div class="duo">${field('Minúty', 'min', '', int + ' required')}<label>Náročnosť<select name="hard"><option>ľahká</option><option selected>stredná</option><option>ťažká</option></select></label></div><button class="main">Pridať aktivitu</button></form></section>
    ${d.sessions?.length || d.activities?.length ? `<section class="card"><h2>V tento deň</h2><ul>${(d.sessions || []).map(s => `<li><span>Silový tréning<small>${esc(Object.entries(s.sets.reduce((a, x) => ((a[x.ex] ||= []).push(`${num(x.kg, 1)}×${x.reps}`), a), {})).map(([e, x]) => `${e}: ${x.join(', ')}`).join(' | '))}</small></span>${del('sessions', s.id, 'tréning')}</li>`).join('')}${(d.activities || []).map(a => `<li><span>${esc(a.type)}<small>${a.min} min, ${esc(a.hard)}</small></span>${del('activities', a.id, a.type)}</li>`).join('')}</ul></section>` : ''}`;
  },
  postava() {
    const body = pics.filter(p => POSE[p.kind]).sort((a, b) => a.date.localeCompare(b.date)), dates = [...new Set(body.map(p => p.date))];
    const pose = cmp.pose || 'front', a = dates.includes(cmp.a) ? cmp.a : dates[0], b = dates.includes(cmp.b) ? cmp.b : dates.at(-1);
    const shot = d => { const p = body.findLast(p => p.date === d && p.kind === pose); return `<figure>${p ? `<img src="${esc(p.data)}" alt="${POSE[pose]}, ${short(d)}"><button class="x" data-a="delpic" data-id="${esc(p.id)}" aria-label="Zmazať fotku">×</button>` : '<div class="empty">Bez fotky v tejto póze</div>'}</figure>`; };
    const sel = (n, v) => `<select data-c="cmp" data-k="${n}" aria-label="${n === 'a' ? 'Prvý' : 'Druhý'} dátum">${dates.map(d => `<option value="${d}" ${d === v ? 'selected' : ''}>${short(d)} ${d.slice(0, 4)}</option>`).join('')}</select>`;
    const ms = Object.entries(S.measures).sort(([x], [y]) => x.localeCompare(y)), last = ms.at(-1)?.[1] || {}, first = ms[0]?.[1] || {};
    return `<h1>Postava</h1><section class="card"><div class="seg">${Object.entries(POSE).map(([k, n]) => `<button data-a="pose" data-k="${k}" aria-pressed="${k === pose}">${n}</button>`).join('')}</div>
      ${dates.length ? `<div class="compare">${sel('a', a)}${sel('b', b)}${shot(a)}${shot(b)}</div>` : '<p class="hint">Odfoť sa raz za týždeň, v rovnakom svetle a z rovnakého miesta.</p>'}
      <label class="main btn">Pridať fotku: ${POSE[pose].toLowerCase()}<input type="file" accept="image/*" data-c="photo" data-k="${pose}" hidden></label><p class="hint">Fotky nikam neodchádzajú, ani do týždenného súhrnu.</p></section>
    <section class="card"><h2>Váha</h2>${chart(Object.entries(S.days).filter(([, d]) => d.weight).sort(([x], [y]) => x.localeCompare(y)).map(([k, d]) => [k, d.weight]), 'kg')}</section>
    <section class="card"><h2>Miery (cm)</h2><form data-f="meas"><div class="duo">${Object.entries(MEAS).map(([k, n]) => field(n + (last[k] && first[k] && ms.length > 1 ? ` (${last[k] - first[k] > 0 ? '+' : ''}${num(last[k] - first[k], 1)} od začiatku)` : ''), k, last[k] || '', dec)).join('')}</div><button class="main">Uložiť miery na dnes</button></form></section>`;
  },
  tyzden() {
    const s = summarize(S, week), r = S.reviews[week] || {}, p = summarize(S, addDays(week, -7)), hasPrev = weekDays(addDays(week, -7)).some(d => S.days[d]);
    const diff = (a, b, u) => hasPrev ? `<small>${a - b >= 0 ? '+' : ''}${num(a - b)} ${u} oproti minulému týždňu</small>` : '';
    const wk = Array.from({ length: 8 }, (_, i) => addDays(week, (i - 7) * 7)).filter(w => weekDays(w).some(d => S.days[d]));
    return pager(week === monday(today()) ? 'Tento týždeň' : range(week), 'week', week >= monday(today())) + `
    <section class="card score"><strong>${total(s.c)}</strong><span>bodov zo 100</span>${bars(s.c)}<details><summary>Ako sa to počíta</summary>${HOW}</details></section>
    <section class="card"><h2>Čísla</h2><ul><li><span>Tréningové dni: ${s.raw.train} z ${S.me.trainGoal}${diff(s.raw.train, p.raw.train, '')}</span></li><li><span>${num(s.raw.stepsAvg)} krokov denne${diff(s.raw.stepsAvg, p.raw.stepsAvg, 'krokov')}</span></li><li><span>${num(s.raw.tonnage)} kg zdvihnutých spolu${diff(s.raw.tonnage, p.raw.tonnage, 'kg')}</span></li><li><span>${num(s.raw.minutes)} minút iných aktivít${diff(s.raw.minutes, p.raw.minutes, 'min')}</span></li></ul></section>
    <section class="card"><h2>Skóre po týždňoch</h2>${chart(wk.map(w => [w, total(summarize(S, w).c)]), 'b.')}</section>
    <form class="card" data-f="review"><h2>Týždenný update</h2>${[['good', 'Čo išlo?'], ['bad', 'Čo nešlo?'], ['focus', 'Na čo sa zameriaš?']].map(([k, l]) => `<label>${l}<textarea name="${k}" rows="2" maxlength="500">${esc(r[k])}</textarea></label>`).join('')}<button class="main">Uložiť update</button><p class="hint">Update vidíš len ty.</p></form>`;
  },
  ludia() {
    if (person) return V.osoba();
    const mine = summarize(S, week), rows = [mine, ...Object.values(S.people).map(p => p.weeks[week]).filter(Boolean)];
    const M = { fair: ['Férové skóre', s => total(s.c), 'b.'], tonnage: ['Zdvihnuté kg', s => s.raw.tonnage, 'kg'], stepsAvg: ['Kroky', s => s.raw.stepsAvg, 'denne'] };
    const f = M[mode][1]; rows.sort((a, b) => f(b) - f(a));
    const missing = Object.values(S.people).filter(p => !p.weeks[week]);
    const best = k => { const r = rows.filter(s => s.c[k] !== null), m = Math.max(...r.map(s => s.c[k])); return m > 0 ? r.filter(s => s.c[k] === m).map(s => esc(s.name)).join(', ') : null; };
    return pager(week === monday(today()) ? 'Tento týždeň' : range(week), 'week', week >= monday(today())) + `
    <section class="card"><div class="seg">${Object.entries(M).map(([k, m]) => `<button data-a="mode" data-k="${k}" aria-pressed="${k === mode}">${m[0]}</button>`).join('')}</div>
    <ol class="rank">${rows.map(s => `<li><button data-a="person" data-id="${s.id}"><b>${1 + rows.filter(o => f(o) > f(s)).length}.</b><span>${esc(s.name)}${s.id === S.me.id ? ' (ty)' : ''}</span><strong>${num(f(s))} <small>${M[mode][2]}</small></strong></button></li>`).join('')}</ol>
    <p class="hint">${mode === 'fair' ? 'Každý voči vlastným cieľom, ako HDP na obyvateľa v parite kúpnej sily.' : 'Absolútne číslo pre zaujímavosť. O víťazovi rozhoduje férové skóre.'}${missing.length ? ` Chýba súhrn: ${missing.map(p => esc(p.name)).join(', ')}.` : ''}</p></section>
    ${rows.length > 1 ? `<section class="card"><h2>Najlepší v týždni</h2><ul>${Object.keys(WEIGHTS).map(k => best(k) && `<li><span>${NAMES[k]}</span><b>${best(k)}</b></li>`).filter(Boolean).join('')}</ul></section>` : ''}
    <section class="card"><h2>Výmena súhrnov</h2><p>Pošli svoj odkaz do skupiny a vlož sem odkazy od ostatných. Každý, kto odkaz dostane, v ňom vidí meno, body a týždenné čísla. Jedlo, váha, miery ani fotky v ňom nie sú.</p><button class="main" data-a="share">Poslať môj súhrn</button>
    <form data-f="import"><label>Odkazy od ostatných<textarea name="text" rows="3" required placeholder="Môžeš vložiť aj viac naraz"></textarea></label><button>Pridať do porovnania</button></form></section>
    <section class="card"><h2>Môj profil</h2><form data-f="me">${profile(S.me)}<button class="main">Uložiť profil</button></form></section>
    <section class="card"><h2>Záloha</h2><p>Dáta sú len v tomto zariadení. Ak vymažeš dáta prehliadača alebo stratíš telefón, prídeš o ne. Raz za čas si ulož zálohu. Sú v nej aj fotky.</p><button data-a="backup">Stiahnuť zálohu</button><label class="link">Obnoviť zo zálohy<input type="file" accept="application/json,.json" data-c="restore" hidden></label></section>`;
  },
  osoba() {
    const me = person === S.me.id, p = me ? { name: S.me.name } : S.people[person], s = me ? summarize(S, week) : p.weeks[week];
    const hist = me ? [] : Object.values(p.weeks).sort((a, b) => a.week.localeCompare(b.week));
    return `<button class="back" data-a="person" data-id="">‹ Všetci</button><h1>${esc(p.name)}</h1><p class="hint">${range(week)}</p>
    ${s ? `<section class="card score"><strong>${total(s.c)}</strong><span>bodov zo 100</span>${bars(s.c)}</section><section class="card"><ul><li><span>Tréningové dni</span><b>${s.raw.train}</b></li><li><span>Kroky denne</span><b>${num(s.raw.stepsAvg)}</b></li><li><span>Zmena sily</span><b>${s.raw.change === null ? 'bez porovnania' : num(s.raw.change * 100, 1) + ' %'}</b></li><li><span>Zdvihnuté spolu</span><b>${num(s.raw.tonnage)} kg</b></li><li><span>Iné aktivity</span><b>${num(s.raw.minutes)} min</b></li></ul></section>` : '<p class="card">Za tento týždeň ešte súhrn neposlal(a).</p>'}
    ${me ? '' : `<section class="card"><h2>Skóre po týždňoch</h2>${chart(hist.map(h => [h.week, total(h.c)]), 'b.')}</section><button data-a="delperson" data-id="${person}">Odstrániť z porovnania</button>`}`;
  }
};
const HOW = `<p><b>Tréningy, 35 b.</b> Tréningové dni voči tvojmu plánu. Ráta sa silový tréning alebo aktivita aspoň 20 minút.</p><p><b>Kroky, 25 b.</b> Denný priemer voči tvojmu cieľu.</p><p><b>Sila, 25 b.</b> Zmena v tvojich cvikoch oproti tvojmu najlepšiemu výkonu za 4 predošlé týždne. Udržanie dáva 15 b. Na plný počet stačí začiatočníkovi +2 %, mierne pokročilému +1 % a pokročilému +0,5 %. Tieto hranice sú náš dohodnutý odhad.</p><p><b>Režim, 15 b.</b> Dni so zapísaným jedlom a dni so splneným spánkom.</p><p>Nad 100 % cieľa sa body nepridávajú. Ak sa sila nemá s čím porovnať, vynechá sa a zvyšok sa prepočíta na 100. Váha, kalórie, miery ani vzhľad sa nehodnotia.</p>`;
function profile(m) {
  return field('Meno alebo prezývka', 'name', m.name, 'required maxlength="30"') + `<label>Skúsenosti s posilňovaním<select name="level">${['Začiatočník (do 1 roka)', 'Mierne pokročilý (1 až 3 roky)', 'Pokročilý (viac ako 3 roky)'].map((l, i) => `<option value="${i + 1}" ${m.level === i + 1 ? 'selected' : ''}>${l}</option>`).join('')}</select></label><div class="trio">${field('Tréningy za týždeň', 'trainGoal', m.trainGoal || 3, 'type="number" min="2" max="7" required')}${field('Kroky za deň', 'stepsGoal', m.stepsGoal || 8000, 'type="number" min="5000" max="50000" step="500" required')}${field('Spánok (h)', 'sleepGoal', m.sleepGoal || 7, 'type="number" min="5" max="12" step="0.5" required')}</div>`;
}
function prev(ex) {
  const k = ex.trim().toLowerCase(); if (!k) return '';
  const h = Object.entries(S.days).filter(([d]) => d < date).sort(([a], [b]) => b.localeCompare(a)).map(([d, x]) => [d, (x.sessions || []).flatMap(s => s.sets).filter(s => s.ex.toLowerCase() === k)]).filter(x => x[1].length);
  if (!h.length) return 'Tento cvik zapisuješ prvýkrát.';
  const best = h.flatMap(x => x[1]).reduce((a, b) => strength(b) > strength(a) ? b : a), f = s => `${s.kg ? num(s.kg, 1) + ' kg × ' : ''}${s.reps}`;
  return esc(`Naposledy ${short(h[0][0])}: ${h[0][1].map(f).join(', ')}. Rekord: ${f(best)}.`);
}
function draw() {
  $('nav').hidden = !S.me;
  view.innerHTML = S.me ? V[tab]() : V.start();
  document.querySelectorAll('nav button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
const addPic = async (file, kind) => { const p = { id: uid(), date: kind === 'meal' ? date : today(), kind, data: await shrink(file) }; await photos.put(p); pics.push(p); return p.id; };
function take(text) {
  let n = 0, own = 0, err = null;
  for (const part of text.split(/\s+/).filter(x => x.includes('#t=') || /^[\w-]{60,}$/.test(x))) try {
    const s = decode(part); if (s.id === S.me.id) { own++; continue; }
    const p = S.people[s.id] ||= { weeks: {} }; p.name = s.name; p.weeks[s.week] = s; week = s.week; n++;
  } catch (e) { err = e.message; }
  commit(n ? `Pridané súhrny: ${n}` : own ? 'To je tvoj vlastný súhrn.' : err || 'V texte nie je odkaz so súhrnom.');
}

const F = {
  me(f) { S.me = { id: S.me?.id || uid(), name: f.name.trim() || 'Bez mena', level: +f.level, trainGoal: +f.trainGoal, stepsGoal: +f.stepsGoal, sleepGoal: +f.sleepGoal }; navigator.storage?.persist?.(); commit('Profil uložený'); if (location.hash) hash(); },
  basic(f) { Object.assign(day(), { steps: Math.round(val(f.steps)), weight: val(f.weight), sleep: Math.min(24, val(f.sleep)) }); commit('Uložené'); },
  async meal(f) {
    const has = f.photo?.size > 0, text = f.text.trim(); if (!has && !text) return toast('Napíš, čo si jedol, alebo pridaj fotku.');
    const target = day(), m = { id: uid(), text, kcal: val(f.kcal), protein: val(f.protein) };
    if (has) m.photo = await addPic(f.photo, 'meal');
    (target.meals ||= []).push(m); commit('Jedlo pridané');
  },
  set(f) { const reps = Math.round(val(f.reps)), ex = f.ex.trim(); if (!ex || !reps) return toast('Doplň cvik a počet opakovaní.'); lastEx = ex; draft.push({ ex, kg: val(f.kg), reps }); draw(); },
  act(f) { const min = Math.round(val(f.min)); if (!min) return toast('Doplň počet minút.'); (day().activities ||= []).push({ id: uid(), type: f.type, min, hard: f.hard }); commit('Aktivita pridaná'); },
  meas(f) { S.measures[today()] = Object.fromEntries(Object.keys(MEAS).map(k => [k, val(f[k])])); commit('Miery uložené'); },
  review(f) { S.reviews[week] = { good: f.good, bad: f.bad, focus: f.focus }; commit('Update uložený'); },
  import(f) { take(f.text); }
};
const A = {
  day(b) { if (draft.length) return toast('Najprv ulož rozpísaný tréning.'); date = addDays(date, +b.n); draw(); },
  week(b) { week = addDays(week, 7 * b.n); draw(); },
  fav(b) { (day().meals ||= []).push({ id: uid(), text: b.t, kcal: +b.k, protein: +b.p }); commit('Jedlo pridané'); },
  async del(b) { const l = day()[b.l], x = l.find(i => i.id === b.id); if (!confirm('Zmazať tento záznam?')) return; day()[b.l] = l.filter(i => i !== x); if (x.photo) { await photos.del(x.photo); pics = pics.filter(p => p.id !== x.photo); } commit(); },
  undraft(b) { draft.splice(+b.i, 1); draw(); },
  finish() { (day().sessions ||= []).push({ id: uid(), sets: draft }); draft = []; lastEx = ''; commit('Tréning uložený'); },
  pose(b) { cmp.pose = b.k; draw(); },
  async delpic(b) { if (!confirm('Natrvalo zmazať túto fotku?')) return; await photos.del(b.id); pics = pics.filter(p => p.id !== b.id); draw(); },
  mode(b) { mode = b.k; draw(); },
  person(b) { person = b.id || null; draw(); scrollTo(0, 0); },
  delperson(b) { if (!confirm('Odstrániť aj s históriou súhrnov?')) return; delete S.people[b.id]; person = null; commit(); },
  async share() {
    const s = summarize(S, week), url = `${location.origin}${location.pathname}#t=${encode(s)}`, text = `${S.me.name}, ${range(week)}: ${total(s.c)} bodov`;
    try { if (navigator.share) await navigator.share({ text: `${text}\n${url}` }); else { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Skopírované, vlož to do skupiny.'); } }
    catch (e) { if (e.name !== 'AbortError') prompt('Skopíruj odkaz:', url); }
  },
  backup() {
    const u = URL.createObjectURL(new Blob([JSON.stringify({ app: 'trening-os', state: S, photos: pics })], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: u, download: `trening-os-${today()}.json` }).click(); setTimeout(() => URL.revokeObjectURL(u), 9000);
  }
};
const C = {
  cmp(e) { cmp[e.dataset.k] = e.value; draw(); },
  async photo(e) { await addPic(e.files[0], e.dataset.k); cmp.b = today(); toast('Fotka uložená'); draw(); },
  async restore(e) {
    let o; try { o = JSON.parse(await e.files[0].text()); } catch { }
    if (o?.app !== 'trening-os' || !o.state?.me || !Array.isArray(o.photos)) return toast('Toto nie je záloha z Tréning OS.');
    if (S.me && !confirm('Záloha prepíše všetko, čo je teraz v tomto zariadení. Pokračovať?')) return;
    await photos.clear(); for (const p of o.photos) await photos.put(p);
    pics = o.photos; S = { ...fresh(), ...o.state }; tab = 'dnes'; commit('Záloha obnovená');
  }
};
const guard = f => async (...a) => { try { await f(...a); } catch (e) { console.error(e); toast('Nepodarilo sa. Skús to ešte raz.'); } };
document.addEventListener('submit', guard(async e => { e.preventDefault(); await F[e.target.dataset.f](Object.fromEntries(new FormData(e.target))); }));
document.addEventListener('click', guard(async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { tab = b.dataset.tab; person = null; draw(); scrollTo(0, 0); } else if (b.dataset.a) await A[b.dataset.a](b.dataset);
}));
document.addEventListener('change', guard(async e => { const c = e.target.dataset.c; if (c && (e.target.type !== 'file' || e.target.files.length)) await C[c](e.target); }));
document.addEventListener('input', e => { if (e.target.name === 'ex') { lastEx = e.target.value; $('#prev').textContent = ''; $('#prev').innerHTML = prev(lastEx); } });
function hash() { if (!S.me || !location.hash.startsWith('#t=')) return; const h = location.hash; history.replaceState(null, '', location.pathname); tab = 'ludia'; take(h); }
addEventListener('hashchange', hash);

draw(); hash();
photos.all().then(p => { pics = p; if (p.length && !document.activeElement?.matches('input,textarea')) draw(); }).catch(() => toast('Fotky sa v tomto prehliadači nedajú ukladať.'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
