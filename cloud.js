// Účty a synchronizácia. Kľúč nižšie je verejný; prístup k dátam strážia pravidlá v databáze.
import { createClient } from './supabase.js';
import { goalProgress, addDays, iso, safeUrl, str } from './score.js';
import { GIF_URL } from './feed.js';
import { photos } from './store.js';
const URL_ = 'https://qpnvdlvwpdkakheyytfy.supabase.co', KEY = 'sb_publishable_m117zbxmEOGLR0w0sVd1_A__iLHkPRk';
export const startHash = location.hash;
export const sb = createClient(URL_, KEY, { auth: { flowType: 'implicit', storageKey: 'trening-os-auth' } });

// Zápis nezávislý od poradia kľúčov, aby sa dali porovnať lokálne a serverové riadky.
export const canon = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v);
const n = (x, max) => Math.min(max, Math.max(0, Number(x) || 0)), id = x => /^[a-z0-9]{1,40}$/.test(x) ? x : 'x';
const HARD = ['ľahká', 'stredná', 'ťažká'], arr = x => Array.isArray(x) ? x : [];
const dayIn = r => ({
  steps: n(r.steps, 2e5), sleep: n(r.sleep, 24), food: str(r.food, 300), kcal: n(r.kcal, 2e4),
  sessions: arr(r.sessions).map(s => ({ id: id(s?.id), ...(str(s?.name, 30) ? { name: str(s.name, 30) } : {}), ...(s?.rid ? { rid: id(s.rid) } : {}), ...(s?.at ? { at: n(s.at, 4e12) } : {}), ...(s?.gym ? { gym: id(s.gym) } : {}), sets: arr(s?.sets).filter(x => str(x?.ex, 50)).map(x => ({ ex: str(x.ex, 50), kg: n(x.kg, 1000), reps: n(x.reps, 1e4), ...(x.t ? { t: 1 } : {}), ...(x.m ? { m: 1 } : {}) })) })).filter(s => s.sets.length),
  activities: arr(r.activities).map(a => ({ id: id(a?.id), type: str(a?.type, 30), min: n(a?.min, 1440), hard: HARD.includes(a?.hard) ? a.hard : 'stredná', ...(a?.at ? { at: n(a.at, 4e12) } : {}) }))
});
const tipIn = r => ({ i: r.id, k: r.kind === 'food' ? 'food' : 'ex', ex: str(r.title, 50), note: str(r.note, 160), url: safeUrl(r.url), photo: !!r.photo });
const meIn = r => ({ id: r.user_id, name: str(r.name, 30), level: +r.level, trainGoal: +r.train_goal, stepsGoal: +r.steps_goal, sleepGoal: +r.sleep_goal });
const PK = { profiles: ['user_id'], days: ['user_id', 'day'], private_data: ['user_id', 'key'], goals: ['user_id', 'month'], tips: ['id'], extras: ['user_id', 'key'], week_done: ['user_id', 'week'] };
const COLS = { profiles: 'user_id,name,level,train_goal,steps_goal,sleep_goal', days: 'user_id,day,steps,sleep,food,kcal,sessions,activities', private_data: 'user_id,key,data', goals: 'user_id,month,label,pct', tips: 'id,user_id,kind,title,note,url,photo', extras: 'user_id,key,data', week_done: 'user_id,week' };
const keyOf = (t, r) => `${t}|${PK[t].filter(k => k !== 'user_id').map(k => r[k]).join()}`;

function toRows(S, uid) {
  const out = {}, add = (t, r) => { out[keyOf(t, r)] = { t, r: t === 'tips' ? r : { user_id: uid, ...r } }; }, priv = (key, data) => add('private_data', { key, data });
  if (!S.me) return out;
  add('profiles', { name: S.me.name, level: S.me.level, train_goal: S.me.trainGoal, steps_goal: S.me.stepsGoal, sleep_goal: S.me.sleepGoal });
  const rates = {};
  for (const [d, x] of Object.entries(S.days)) {
    if (x.rate) (rates[d.slice(0, 7)] ||= {})[d] = x.rate;
    const c = dayIn(x); c.steps = Math.round(c.steps); c.kcal = Math.round(c.kcal); c.sleep = Math.round(c.sleep * 100) / 100;
    if (c.steps || c.sleep || c.food || c.kcal || c.sessions.length || c.activities.length) add('days', { day: d, ...c });
  }
  for (const m in rates) priv(`rate:${m}`, rates[m]);
  for (const w in S.measures) priv(`meas:${w}`, S.measures[w]);
  for (const w in S.reviews) priv(`review:${w}`, S.reviews[w]);
  for (const m in S.goals) { priv(`goal:${m}`, S.goals[m]); const g = goalProgress(S, m); add('goals', { month: m, label: str(g.label, 90), pct: Math.round(g.pct * 1000) / 1000 }); }
  for (const k in S.routines) priv(`rout:${k}`, S.routines[k]);
  if (S.color || S.seen || S.news || S.focus) priv('ui', { ...(S.focus ? { focus: S.focus } : {}), ...(S.news ? { news: S.news } : {}), ...(S.color ? { color: S.color } : {}), ...(S.seen ? { seen: S.seen } : {}) });
  for (const k in S.x) add('extras', { key: k, data: S.x[k] });
  for (const w in S.done) add('week_done', { week: w });
  for (const t of S.tips) add('tips', { id: t.i, user_id: uid, kind: t.k, title: t.ex, note: t.note, url: t.url, photo: !!t.photo });
  return out;
}
function fromRows(S, rows) {
  const days = {}, measures = {}, reviews = {}, goals = {}, tips = [], routines = {}, x = {}, done = {}, at = d => days[d] ||= {}; let me = null, color, focus, seen = 0, news = 0;
  for (const { t, r } of rows) {
    if (t === 'profiles') me = meIn(r);
    else if (t === 'days') Object.assign(at(r.day), dayIn(r));
    else if (t === 'tips') tips.push(tipIn(r));
    else if (t === 'extras') x[r.key] = r.data;
    else if (t === 'week_done') done[r.week] = S.done?.[r.week] || new Date().toISOString();
    else if (t === 'private_data') {
      const [k, a] = r.key.split(':');
      if (k === 'rate') for (const d in r.data) at(d).rate = r.data[d];
      if (k === 'meas') measures[a] = r.data; if (k === 'review') reviews[a] = r.data; if (k === 'goal') goals[a] = r.data; if (k === 'rout') routines[a] = { ...r.data, name: str(r.data.name, 30) || 'Tréning', ex: arr(r.data.ex).map(x => str(x, 50)).filter(Boolean), ...(arr(r.data.hold).length ? { hold: arr(r.data.hold).map(x => str(x, 50)) } : {}) }; if (k === 'ui') { color = r.data.color; focus = str(r.data.focus, 10) || undefined; seen = n(r.data.seen, 4e12); news = n(r.data.news, 1e6); }
    }
  }
  Object.assign(S, { me, days, measures, reviews, goals, tips, color, routines, seen, news, focus, x, done });
}
async function all(q) {
  const out = [];
  for (let i = 0; ; i += 1000) { const { data, error } = await q().range(i, i + 999); if (error) throw error; out.push(...data); if (data.length < 1000) return out; }
}
const changed = (a, base, k) => (a[k] ? canon(a[k].r) : undefined) !== base[k];

// Najprv odošle zmeny z tohto zariadenia, potom stiahne všetko ostatné. Vráti null, ak sa nič nezmenilo.
export async function sync(S, uid) {
  const base = S.base ||= {}, cur = toRows(S, uid); let bad = null;
  for (const t in PK) {
    const up = Object.entries(cur).filter(([k, v]) => v.t === t && changed(cur, base, k));
    for (let i = 0; i < up.length; i += 200) {
      const part = up.slice(i, i + 200), { error } = await sb.from(t).upsert(part.map(([, v]) => v.r), { onConflict: PK[t].join() });
      if (!error) for (const [k, v] of part) base[k] = canon(v.r); else if (error.code) bad = error; else throw error;
    }
    for (const k of Object.keys(base).filter(k => k.startsWith(t + '|') && !cur[k])) {
      if (!S.me) continue;
      const v = k.slice(t.length + 1), q = sb.from(t).delete(), { error } = await (t === 'tips' ? q.eq('id', v) : q.eq('user_id', uid).eq(PK[t][1], v));
      if (error) throw error; delete base[k];
    }
  }
  const from = addDays(iso(new Date()), -150), get = (t, f = q => q) => all(() => f(sb.from(t).select(COLS[t])).order(PK[t][0]).order(PK[t].at(-1)));
  const [members, prof, mine, others, priv, goals, tips, ratings, invite, gifs, reacts, config, reached, extras, closed] = await Promise.all([
    all(() => sb.from('members').select('user_id,is_owner').order('user_id')), get('profiles'), get('days', q => q.eq('user_id', uid)), get('days', q => q.neq('user_id', uid).gte('day', from)),
    get('private_data'), get('goals'), all(() => sb.from('tips').select(COLS.tips).order('created_at').order('id')),
    all(() => sb.from('ratings').select('rater,target,day,score').gte('day', from).order('rater').order('target').order('day')), sb.from('invite').select('code').then(r => { if (r.error) throw r.error; return r.data; }),
    all(() => sb.from('gifs').select('id,event,user_id,gif,created_at').gte('created_at', new Date(Date.now() - 40 * 864e5).toISOString()).order('created_at').order('id')), all(() => sb.from('event_reactions').select('event,user_id,emoji').gte('created_at', new Date(Date.now() - 40 * 864e5).toISOString()).order('event').order('user_id').order('emoji')),
    sb.from('config').select('giphy_key').then(r => { if (r.error) throw r.error; return r.data; }), all(() => sb.from('goals').select('user_id,month,label,reached_at').gte('pct', 1).order('user_id').order('month')),
    get('extras'), all(() => sb.from('week_done').select('user_id,week,closed_at').order('user_id').order('week'))
  ]);
  const before = canon({ ...S, base: 0 }), server = {}, own = (t, rows) => { for (const r of rows) if (r.user_id === uid) server[keyOf(t, r)] = { t, r }; };
  own('profiles', prof); own('days', mine); own('private_data', priv); own('goals', goals); own('tips', tips); own('extras', extras); own('week_done', closed.map(({ user_id, week }) => ({ user_id, week })));
  // Čo sa medzitým zmenilo tu, má prednosť; odošle sa pri ďalšej synchronizácii.
  const now = toRows(S, uid), rows = [];
  for (const k of new Set([...Object.keys(server), ...Object.keys(now), ...Object.keys(base)])) {
    if (changed(now, base, k)) { if (now[k]) rows.push(now[k]); if (server[k]) base[k] = canon(server[k].r); else delete base[k]; }
    else if (server[k]) { rows.push(server[k]); base[k] = canon(server[k].r); } else delete base[k];
  }
  const order = new Map(tips.map((t, i) => [t.id, i])); rows.sort((a, b) => a.t === 'tips' && b.t === 'tips' ? (order.get(a.r.id) ?? 1e9) - (order.get(b.r.id) ?? 1e9) : 0);
  fromRows(S, rows);
  const mem = new Set(members.map(m => m.user_id)); S.member = mem.has(uid); S.owner = members.some(m => m.user_id === uid && m.is_owner); S.invite = invite[0]?.code || '';
  S.people = {};
  for (const r of prof) if (r.user_id !== uid && mem.has(r.user_id)) S.people[r.user_id] = { me: meIn(r), name: str(r.name, 30), days: {}, measures: {}, goals: {}, gpub: {}, tips: [], done: {} };
  for (const r of others) if (S.people[r.user_id]) S.people[r.user_id].days[r.day] = dayIn(r);
  for (const r of goals) if (S.people[r.user_id]) S.people[r.user_id].gpub[r.month] = { label: str(r.label, 90), pct: n(r.pct, 1), now: null, unit: '' };
  for (const r of tips) if (S.people[r.user_id]) S.people[r.user_id].tips.push(tipIn(r));
  for (const r of closed) { const p = r.user_id === uid ? S : S.people[r.user_id]; if (p && (p !== S || S.done[r.week])) p.done[r.week] = r.closed_at; }
  S.ratings = ratings; S.gifs = gifs.filter(g => GIF_URL.test(g.gif)); S.reacts = reacts; S.giphy = str(config[0]?.giphy_key, 64); S.reached = {};
  for (const g of reached) { const p = g.user_id === uid ? S : S.people[g.user_id]; if (p && g.reached_at) (p.reached ||= {})[g.month] = { at: Date.parse(g.reached_at), label: str(g.label, 90) }; }
  return { changed: canon({ ...S, base: 0 }) !== before, bad, dirty: Object.keys({ ...toRows(S, uid), ...base }).some(k => changed(toRows(S, uid), base, k)) };
}
export const isDirty = (S, uid) => { const r = toRows(S, uid); return Object.keys({ ...r, ...S.base }).some(k => changed(r, S.base || {}, k)); };

// Fotky: telo je súkromné, tipy vidí partia. V zariadení ostáva kópia, aby sa nesťahovali znova.
const toData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const toBlob = d => { const b = atob(d.split(',')[1]); return new Blob([Uint8Array.from(b, c => c.charCodeAt(0))], { type: 'image/jpeg' }); };
export async function putPhoto(bucket, path, data) { const { error } = await sb.storage.from(bucket).upload(path, toBlob(data), { upsert: true, contentType: 'image/jpeg' }); if (error) throw error; }
export async function delPhoto(bucket, path) { const { error } = await sb.storage.from(bucket).remove([path]); if (error) throw error; await photos.del(path); }
export async function syncPhotos(S, uid) {
  const { data, error } = await sb.storage.from('telo').list(uid, { limit: 1000 }); if (error) throw error;
  const want = data.filter(f => /^\d{4}-\d\d-\d\d\.jpg$/.test(f.name)).map(f => ({ id: `${uid}/${f.name}`, b: 'telo', kind: 'week', date: f.name.slice(0, 10), v: f.updated_at || '' }));
  for (const [o, tips] of [[uid, S.tips], ...Object.entries(S.people).map(([k, p]) => [k, p.tips])]) for (const t of tips) if (t.photo) want.push({ id: `${o}/${t.i}.jpg`, b: 'tipy', kind: 'tip', date: '', v: '' });
  const have = new Map((await photos.all()).map(p => [p.id, p])); let hit = false;
  for (const id of have.keys()) if (!want.some(w => w.id === id)) { await photos.del(id); hit = true; }
  for (const w of want) if (have.get(w.id)?.v !== w.v) { const r = await sb.storage.from(w.b).download(w.id); if (r.error) continue; await photos.put({ ...w, data: await toData(r.data) }); hit = true; }
  return hit;
}
