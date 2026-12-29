/* Europe Trip Planner – single-page iPhone web app. Data: encrypted itinerary + on-device additions. */
{
'use strict';
const VERSION = '1.9.2';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
const pad = n => String(n).padStart(2, '0');
const LS = {
  get(k, d) { try { const v = localStorage.getItem('tp.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('tp.' + k, JSON.stringify(v)); } catch (e) { console.warn('storage', e); } },
  del(k) { try { localStorage.removeItem('tp.' + k); } catch {} }
};

/* ---------- icons ---------- */
const P = d => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = {
  flight: P('M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z'),
  bus: P('M4 16c0 .88.39 1.67 1 2.22V20a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h8v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4zm3.5 1a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm9 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM18 11H6V6h12z'),
  train: P('M12 2c-4 0-8 .5-8 4v9.5A3.5 3.5 0 0 0 7.5 19L6 20.5v.5h2.2l2-2H14l2 2h2v-.5L16.5 19a3.5 3.5 0 0 0 3.5-3.5V6c0-3.5-3.6-4-8-4zM7.5 17a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3.5-7H6V6h5zm2 0V6h5v4zm3.5 7a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z'),
  stay: P('M7 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12-6h-8v7H3V5H1v15h2v-3h18v3h2v-9a4 4 0 0 0-4-4z'),
  sight: P('M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z'),
  event: P('M22 10V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v4a2 2 0 0 1 0 4v4a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-4a2 2 0 0 1 0-4zm-9 7.5h-2v-2h2zm0-4.5h-2v-2h2zm0-4.5h-2v-2h2z'),
  food: P('M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z'),
  other: P('M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z'),
  walk: P('M13.5 5.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9.8 8.9 7 23h2.1l1.8-8 2.1 2v6h2v-7.5l-2.1-2 .6-3A7.3 7.3 0 0 0 19 13v-2c-1.9 0-3.5-1-4.3-2.4l-1-1.6a2 2 0 0 0-2.5-.8L6 8.3V13h2V9.6z'),
  car: P('M18.9 6c-.2-.6-.8-1-1.4-1h-11c-.7 0-1.2.4-1.4 1L3 12v8a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-1h12v1a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-8zM6.5 16a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm11 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zM5 11l1.5-4.5h11L19 11z'),
  back: P('M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z'),
  next: P('M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z'),
  plus: P('M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z'),
  cost: P('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15.9V19h-2v-1.1c-1.5-.3-2.6-1.2-2.8-2.7h1.9c.2.6.8 1 1.9 1 1.1 0 1.7-.5 1.7-1.2 0-.8-.5-1.1-2-1.5-1.8-.5-3.4-1.1-3.4-3 0-1.4 1.1-2.4 2.7-2.7V5h2v1.1c1.4.3 2.4 1.2 2.5 2.6h-1.9c-.1-.7-.7-1-1.6-1-1 0-1.5.4-1.5 1 0 .6.4.9 2 1.4 2.1.6 3.4 1.2 3.4 3.1 0 1.4-1 2.3-2.9 2.7z'),
  gear: P('M19.1 12.9a7 7 0 0 0 0-1.8l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.5-.9L14.8 3h-4l-.4 2.5a7 7 0 0 0-1.5.9l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 1.8l-2 1.6 2 3.4 2.4-1c.5.4 1 .7 1.5.9l.4 2.5h4l.4-2.5c.5-.2 1-.5 1.5-.9l2.4 1 2-3.4zM12.8 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z'),
  loc: P('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.9 3A9 9 0 0 0 13 3.1V1h-2v2.1A9 9 0 0 0 3.1 11H1v2h2.1a9 9 0 0 0 7.9 7.9V23h2v-2.1a9 9 0 0 0 7.9-7.9H23v-2zM12 19a7 7 0 1 1 0-14 7 7 0 0 1 0 14z'),
  today: P('M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14zM7 12h5v5H7z')
};
IC.transit = IC.train; IC.plan = IC.sight;
const TYPES = {flight:'Flight', train:'Train', bus:'Bus', stay:'Stay', sight:'Sightseeing', event:'Tickets / event', food:'Food & drink', other:'Other'};
const JOURNEY = new Set(['flight', 'bus', 'train']);
const tcls = t => 't-' + (t === 'plan' ? 'sight' : (TYPES[t] ? t : 'other'));

/* ---------- dates ---------- */
const WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], WDL = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MO = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MOL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const dp = s => { const [y, m, d] = s.split('-').map(Number); return {y, m, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay()}; };
const addDays = (s, n) => { const {y, m, d} = dp(s); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const dayDiff = (a, b) => { const A = dp(a), B = dp(b); return Math.round((Date.UTC(B.y, B.m - 1, B.d) - Date.UTC(A.y, A.m - 1, A.d)) / 864e5); };
const fmtD = s => { const p = dp(s); return `${WD[p.wd]} ${p.d} ${MO[p.m - 1]}`; };
const fmtDL = s => { const p = dp(s); return `${WDL[p.wd]} ${p.d} ${MOL[p.m - 1]} ${p.y}`; };
const today = () => { const t = new Date(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
const minus = (time, mins) => { if (!time) return ''; let [h, m] = time.split(':').map(Number); let t = h * 60 + m - mins, prev = t < 0; t = (t + 1440) % 1440; return `${pad(Math.floor(t / 60))}:${pad(t % 60)}${prev ? ' (day before)' : ''}`; };
const ago = ts => { if (!ts) return 'never'; const m = Math.round((Date.now() - ts) / 6e4); if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; const h = Math.round(m / 60); if (h < 48) return h + ' h ago'; return Math.round(h / 24) + ' days ago'; };

/* ---------- geo ---------- */
const CITIES = [['London',51.507,-0.128],['Frankfurt',50.11,8.682],['Paris',48.857,2.352],['Lyon',45.764,4.836],['Barcelona',41.387,2.17],['Venice',45.44,12.316],['Florence',43.77,11.256],['Rome',41.9,12.496],['Athens',37.984,23.728],['Singapore',1.352,103.82],['Christchurch',-43.532,172.636]];
const hav = (a, b) => { const R = 6371, r = x => x * Math.PI / 180; const dl = r(b.lat - a.lat), dn = r(b.lon - a.lon); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const hasLL = p => p && typeof p.lat === 'number' && typeof p.lon === 'number';
function cityOf(p) {
  if (!p) return '';
  if (hasLL(p)) { let best = null, bd = 1e9; for (const c of CITIES) { const d = hav(p, {lat: c[1], lon: c[2]}); if (d < bd) { bd = d; best = c[0]; } } if (bd < 75) return best; }
  const parts = (p.addr || '').split(',').map(s => s.trim().replace(/^\d{4,5}\s*/, '')).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 2] : (p.name || '');
}

/* ---------- state ---------- */
const S = {
  base: LS.get('base', null), pass: LS.get('pass', ''),
  user: LS.get('user', {added: [], edits: {}, hidden: []}),
  cache: LS.get('cache', {wiki: {}, hours: {}, geo: {}, wx: {}}),
  prefs: LS.get('prefs', {auto: true, lastSync: 0, locOK: false}),
  pos: null, lastDay: null, syncing: false, maps: []
};
for (const k of ['wiki', 'hours', 'geo', 'wx', 'wq']) S.cache[k] = S.cache[k] || {};
const saveCache = () => LS.set('cache', S.cache), savePrefs = () => LS.set('prefs', S.prefs);

/* ---------- change records: every change is a timestamped record, so phones can merge them (latest change wins) ---------- */
S.dev = LS.get('dev', '') || (() => { const d = 'd' + Math.random().toString(36).slice(2, 10); LS.set('dev', d); return d; })();
S.rec = LS.get('rec', null);
if (!S.rec) {
  S.rec = {}; const t = S.user.ts || 1, put = (k, v) => { S.rec[k] = {v, t, d: S.dev}; };
  for (const a of S.user.added || []) put('added:' + a.id, a);
  for (const [k, v] of Object.entries(S.user.edits || {})) put('edit:' + k, v);
  for (const k of S.user.hidden || []) put('hidden:' + k, true);
  for (const k of S.user.detached || []) put('detached:' + k, true);
  for (const [it, arr] of Object.entries(S.user.links || {})) for (const l of arr) put('link:' + l.id, {...l, itemId: it});
  const up = [];
  for (const [it, arr] of Object.entries(LS.get('fidx', {}))) for (const f of arr) { put('file:' + f.id, {...f, itemId: it}); up.push(f.id); }
  LS.set('rec', S.rec); LS.set('upq', up); if (Object.keys(S.rec).length) LS.set('dirty', Date.now());
}
function deriveUser() {
  const u = {added: [], edits: {}, hidden: [], detached: [], links: {}, costs: {}, days: {}, cfg: {}}, fidx = {};
  for (const [k, r] of Object.entries(S.rec).sort((a, b) => a[1].t - b[1].t)) {
    if (!r || r.v == null || r.v === false) continue;
    const c = k.indexOf(':'), kind = k.slice(0, c), id = k.slice(c + 1);
    if (kind === 'added') u.added.push(r.v); else if (kind === 'edit') u.edits[id] = r.v; else if (kind === 'hidden') u.hidden.push(id);
    else if (kind === 'detached') u.detached.push(id);
    else if (kind === 'cost') u.costs[id] = r.v; else if (kind === 'day') u.days[id] = r.v; else if (kind === 'cfg') u.cfg[id] = r.v;
    else if (kind === 'link') (u.links[r.v.itemId] = u.links[r.v.itemId] || []).push(r.v);
    else if (kind === 'file') (fidx[r.v.itemId] = fidx[r.v.itemId] || []).push(r.v);
  }
  S.user = u; S.fidx = fidx;
}
deriveUser();
const live = k => !!(S.rec[k] && S.rec[k].v != null && S.rec[k].v !== false);
function setRec(key, v) { const t = Math.max(Date.now(), (S.rec[key] && S.rec[key].t || 0) + 1); S.rec[key] = {v: v ?? null, t, d: S.dev}; }
function commit() { LS.set('rec', S.rec); LS.set('dirty', Date.now()); deriveUser(); rebuild(); shareSoon(); }
function mergeRecs(rec) {
  let changed = false;
  for (const [k, r] of Object.entries(rec || {})) {
    if (!r || typeof r.t !== 'number') continue; const l = S.rec[k];
    if (!l || r.t > l.t || (r.t === l.t && String(r.d) > String(l.d))) { S.rec[k] = r; changed = true; }
  }
  if (changed) { LS.set('rec', S.rec); deriveUser(); }
  return changed;
}

function normalise(base) {
  const out = [];
  for (const i of base.items || []) {
    const n = {...i};
    if (JOURNEY.has(i.type)) { n.endDate = i.arrDate; n.endTime = i.arrTime; n.endTz = i.arrTz; }
    else { n.endDate = i.date; n.endTime = i.end || ''; }
    delete n.arrDate; delete n.arrTime; delete n.arrTz; delete n.end;
    out.push(n);
  }
  for (const s of base.stays || []) out.push({id: s.id, type: 'stay', title: s.name, city: s.city, date: s.inDate, time: s.inTime || '', endDate: s.outDate, endTime: s.outTime || '', tz: s.tz,
    place: {name: s.name, addr: s.addr || '', lat: s.lat, lon: s.lon, osm: s.osm}, conf: s.conf, phone: s.phone, website: s.website, notes: s.notes,
    details: s.cost ? {'Total cost': s.cost} : undefined});
  for (const p of base.plans || []) out.push({id: 'p-' + p.date, type: 'plan', date: p.date, city: p.city, text: p.text,
    stops: (p.places || []).map(a => ({name: a[0], lat: a[1], lon: a[2], wiki: a[3] || null, osm: a[4] || null}))});
  return out;
}
let ITEMS = [];
function rebuild() {
  const hidden = new Set(S.user.hidden || []);
  const gone = new Set([...hidden, ...(S.user.detached || [])]);
  ITEMS = normalise(S.base).filter(i => !hidden.has(i.id)).map(i => S.user.edits[i.id] ? {...i, ...S.user.edits[i.id], id: i.id} : i)
    .map(i => i.type === 'plan' && i.stops ? {...i, stops: i.stops.map((st, k) => ({...st, k: st.k ?? k})).filter(st => !gone.has(`${i.id}-${st.k}`))} : i)
    .concat((S.user.added || []).filter(i => !hidden.has(i.id)));
}
const byId = id => ITEMS.find(i => i.id === id);
function placeOf(i) { return JOURNEY.has(i.type) ? i.from : i.place; }
function allPlaces(i) {
  if (JOURNEY.has(i.type)) return [i.from, i.to].filter(Boolean);
  if (i.type === 'plan') return i.stops || [];
  return i.place ? [i.place] : [];
}
function stopItem(plan, s, pos) {
  const {k, ...place} = s;
  return {id: `${plan.id}-${k}`, type: 'sight', title: s.name, date: plan.date, place, stop: true, n: pos + 1, planId: plan.id, city: plan.city};
}
const shortName = p => p ? (p.code || (p.name || '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/ (Bus Station|Bus station|Central Station)$/, '').trim()) : '';
function titleOf(i) {
  if (JOURNEY.has(i.type)) return i.title || `${i.number || TYPES[i.type]} · ${shortName(i.from)} → ${shortName(i.to)}`;
  if (i.type === 'plan') return 'Sightseeing';
  return i.title || (i.place && i.place.name) || TYPES[i.type] || 'Activity';
}

/* ---------- calendar model ---------- */
function tripRange() {
  let s = S.base.trip.start, e = S.base.trip.end;
  for (const i of ITEMS) { if (i.date && i.date < s) s = i.date; const ed = i.endDate || i.date; if (ed && ed > e) e = ed; }
  return [s, e];
}
const looseStop = i => i.type === 'sight' && !i.time && i.user;
function entriesFor(d) {
  const out = [], loose = ITEMS.filter(i => i.date === d && looseStop(i));
  let plan = null;
  for (const i of ITEMS) {
    if (i.type === 'plan') { if (i.date === d && !plan && ((i.text || '').trim() || (i.stops || []).length || loose.length)) { plan = {i, role: 'plan', t: '', extras: loose}; out.push(plan); } continue; }
    if (looseStop(i)) continue;
    if (i.date === d) out.push({i, role: i.type === 'stay' ? 'in' : 'start', t: i.time || ''});
    if (i.endDate && i.endDate !== i.date && i.endDate === d) {
      if (i.type === 'stay') out.push({i, role: 'out', t: i.endTime || ''});
      else if (JOURNEY.has(i.type)) out.push({i, role: 'arr', t: i.endTime || ''});
    }
  }
  if (!plan && loose.length) out.push({i: {id: 'p-' + d, type: 'plan', date: d, text: loose.map(x => titleOf(x)).join(', '), stops: [], synthetic: true}, role: 'plan', t: '', extras: loose});
  // a plan stop (or hand-added untimed stop) that is also booked with a time that day is shown once, as the timed entry
  const timedNames = out.filter(e => e.role === 'start' && e.t && !JOURNEY.has(e.i.type) && e.i.type !== 'stay' && e.i.type !== 'plan').map(e => titleOf(e.i));
  const dupOf = nm => timedNames.some(t => norm(nm) === norm(t) || (nameIn(nm, t) && nameIn(t, nm)));
  const pe = out.find(e => e.role === 'plan');
  if (pe && timedNames.length) {
    pe.extras = (pe.extras || []).filter(x => !dupOf(titleOf(x)));
    if ((pe.i.stops || []).some(st => dupOf(st.name))) pe.i = {...pe.i, stops: pe.i.stops.filter(st => !dupOf(st.name))};
  }
  const rank = e => e.role === 'plan' ? '' : (e.t || '99:99');
  return out.sort((a, b) => rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0);
}
function nightOf(d) {
  const stay = ITEMS.find(i => i.type === 'stay' && i.date <= d && (i.endDate || i.date) > d);
  if (stay) return {kind: 'stay', i: stay};
  const ov = ITEMS.find(i => JOURNEY.has(i.type) && i.date <= d && (i.endDate || i.date) > d);
  if (ov) return {kind: 'travel', i: ov};
  return null;
}
function cityFor(d, prev) {
  const js = ITEMS.filter(i => JOURNEY.has(i.type) && i.date === d).sort((a, b) => (a.time || '') < (b.time || '') ? -1 : 1);
  if (js.length) {
    const chain = [cityOf(js[0].from)]; for (const j of js) { const c = cityOf(j.to); if (c && c !== chain[chain.length - 1]) chain.push(c); }
    if (chain.length > 1) return chain.join(' → ');
  }
  const plan = ITEMS.find(i => i.type === 'plan' && i.date === d); if (plan && plan.city) return plan.city;
  const n = nightOf(d); if (n && n.kind === 'stay') return n.i.city || cityOf(n.i.place);
  const arr = ITEMS.find(i => JOURNEY.has(i.type) && i.endDate === d); if (arr) return cityOf(arr.to);
  return prev || '';
}
function chipInfo(e) {
  const i = e.i, plus = (i.endDate && i.endDate > i.date) ? ` +${dayDiff(i.date, i.endDate)}` : '';
  if (e.role === 'plan') { const n = (i.stops || []).length + (e.extras || []).length;
    return {l1: `Sightseeing${n ? ` · ${n} stop${n === 1 ? '' : 's'}` : ''}`, l2: [i.synthetic ? '' : i.text, ...(i.synthetic ? (e.extras || []).map(x => titleOf(x)) : (e.extras || []).filter(x => !nameIn(titleOf(x), i.text || '')).map(x => titleOf(x)))].filter(Boolean).join(', ')}; }
  if (JOURNEY.has(i.type)) {
    if (e.role === 'arr') return {l1: `Arrive ${shortName(i.to)}`, l2: `<span class="tm">Arr ${esc(i.endTime)}</span> · ${esc(i.number || TYPES[i.type])} from ${esc(shortName(i.from))}`, raw: true};
    return {l1: titleOf(i), l2: `<span class="tm">Dep ${esc(i.time)}</span>${i.endTime ? ` · <span class="tm">Arr ${esc(i.endTime)}${plus}</span>` : ''}${i.terminal ? ' · ' + esc(i.terminal) : ''}`, raw: true};
  }
  if (i.type === 'stay') {
    const nights = dayDiff(i.date, i.endDate || i.date);
    if (e.role === 'out') return {l1: `Check out · ${titleOf(i)}`, l2: i.endTime ? `By ${i.endTime}` : ''};
    return {l1: `Check in · ${titleOf(i)}`, l2: `${i.time ? 'From ' + i.time + ' · ' : ''}${nights} night${nights === 1 ? '' : 's'}`};
  }
  const pl = i.place && i.place.name && i.place.name !== i.title ? i.place.name : '';
  return {l1: `${i.time ? i.time + ' ' : ''}${titleOf(i)}`, l2: [pl, i.endTime ? 'until ' + i.endTime : ''].filter(Boolean).join(' · ')};
}

/* ---------- live data ---------- */
async function getJSON(url, opt = {}, ms = 12000) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, {...opt, signal: c.signal}); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); }
}
async function wiki(title) {
  if (!title) return null;
  const c = S.cache.wiki[title]; if (c && Date.now() - c.ts < 14 * 864e5) return c;
  if (!navigator.onLine) return c || null;
  try {
    const j = await getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title));
    const v = {ts: Date.now(), extract: j.extract || '', img: j.thumbnail && j.thumbnail.source || '', url: j.content_urls && j.content_urls.mobile && j.content_urls.mobile.page || ''};
    S.cache.wiki[title] = v; saveCache(); return v;
  } catch { return c || null; }
}
const hkey = p => `${(p.osm || p.name || '').toLowerCase()}@${(+p.lat).toFixed(3)},${(+p.lon).toFixed(3)}`;
async function hours(p, force) {
  if (!hasLL(p)) return null;
  const k = hkey(p), c = S.cache.hours[k];
  if (c && !force && Date.now() - c.ts < 7 * 864e5) return c;
  if (!navigator.onLine) return c || null;
  const word = (p.osm || p.name || '').replace(/\(.*?\)/g, '').split(/[,–-]/)[0].trim().replace(/[.*+?^${}()|[\]\\"]/g, '.');
  const q = `[out:json][timeout:20];nwr(around:300,${p.lat},${p.lon})["opening_hours"]["name"~"${word}",i];out tags 5;`;
  try {
    const j = await getJSON('https://overpass-api.de/api/interpreter', {method: 'POST', body: 'data=' + encodeURIComponent(q), headers: {'Content-Type': 'application/x-www-form-urlencoded'}}, 25000);
    const el = (j.elements || [])[0];
    const v = {ts: Date.now(), oh: el ? el.tags.opening_hours : '', name: el ? el.tags.name : '', web: el ? (el.tags.website || el.tags['contact:website'] || '') : '', phone: el ? (el.tags.phone || el.tags['contact:phone'] || '') : ''};
    S.cache.hours[k] = v; saveCache(); return v;
  } catch { return c || null; }
}
function ohFor(oh, date) {
  if (!oh) return null; if (oh.trim() === '24/7') return '24 hours';
  const p = dp(date), wd = (p.wd + 6) % 7, mo = p.m - 1;
  const DN = ['Mo','Tu','We','Th','Fr','Sa','Su'], MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const expand = (spec, list) => { const s = new Set(); for (const part of spec.split(',')) { const [a, b] = part.trim().split('-').map(x => list.indexOf(x.trim().slice(0, 2 + (list === MN ? 1 : 0)))); if (a < 0) continue; if (b < 0 || b === undefined) { s.add(a); continue; } for (let k = a; ; k = (k + 1) % list.length) { s.add(k); if (k === b) break; } } return s; };
  let res = null;
  for (let rule of oh.split(';')) {
    rule = rule.trim(); if (!rule || /^(PH|SH)\b/.test(rule)) continue;
    const mm = rule.match(/^((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[\w\s,-]*?)\s+(?=Mo|Tu|We|Th|Fr|Sa|Su|\d|off|closed)/);
    if (mm) { if (!expand(mm[1].replace(/\s?\d{1,2}/g, ''), MN).has(mo)) continue; rule = rule.slice(mm[0].length); }
    let days = null; const dm = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?,?)+)(?:,PH)?\s*(.*)$/);
    if (dm) { days = expand(dm[1], DN); rule = dm[2]; }
    if (days && !days.has(wd)) continue;
    rule = rule.replace(/"[^"]*"/g, '').trim();
    if (/^(off|closed)/i.test(rule)) res = 'Closed';
    else if (/\d{1,2}:\d{2}/.test(rule)) res = rule.replace(/(\d)-(\d)/g, '$1–$2').replace(/,\s*/g, ', ');
  }
  return res;
}
async function geocode(q) {
  if (!q || /TBC/i.test(q)) return null;
  const k = q.toLowerCase(); if (S.cache.geo[k]) return S.cache.geo[k];
  if (!navigator.onLine) return null;
  try {
    const j = await getJSON('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=' + encodeURIComponent(q), {headers: {'Accept-Language': 'en'}});
    if (!j[0]) return null; const v = {lat: +j[0].lat, lon: +j[0].lon}; S.cache.geo[k] = v; saveCache(); return v;
  } catch { return null; }
}
const WMO = {0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Fog',51:'Light drizzle',53:'Drizzle',55:'Drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Freezing rain',71:'Light snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Showers',81:'Showers',82:'Heavy showers',85:'Snow showers',86:'Snow showers',95:'Thunderstorm',96:'Thunderstorm',99:'Thunderstorm'};
async function weather(city, date) {
  const c = CITIES.find(x => city && city.split(' → ').pop() === x[0]); if (!c) return null;
  const k = c[0], cc = S.cache.wx[k];
  if (!(cc && Date.now() - cc.ts < 3 * 3600e3) && navigator.onLine) {
    try {
      const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${c[1]}&longitude=${c[2]}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`);
      S.cache.wx[k] = {ts: Date.now(), d: j.daily}; saveCache();
    } catch {}
  }
  const w = S.cache.wx[k]; if (!w) return null;
  const ix = w.d.time.indexOf(date); if (ix < 0) return null;
  return `${WMO[w.d.weather_code[ix]] || ''} · ${Math.round(w.d.temperature_2m_min[ix])}–${Math.round(w.d.temperature_2m_max[ix])}°C${w.d.precipitation_probability_max[ix] != null ? ` · ${w.d.precipitation_probability_max[ix]}% rain` : ''}`;
}

/* ---------- location & travel times ---------- */
function locate(ask) {
  return new Promise(res => {
    if (!navigator.geolocation || (!ask && !S.prefs.locOK)) return res(S.pos);
    navigator.geolocation.getCurrentPosition(p => { S.pos = {lat: p.coords.latitude, lon: p.coords.longitude, ts: Date.now()}; S.prefs.locOK = true; savePrefs(); res(S.pos); },
      () => res(S.pos), {enableHighAccuracy: false, timeout: 10000, maximumAge: 60000});
  });
}
function estimate(dkm, walkS, carS) {
  const walk = walkS != null ? walkS / 60 : dkm * 1.25 / 4.8 * 60;
  const car = carS != null ? carS / 60 : dkm * 1.35 / 24 * 60 + 3;
  const transit = dkm < 1.2 ? null : (dkm < 30 ? 8 + dkm * 3.2 : car * 1.4 + 15);
  return {walk, transit, taxi: car + 4};
}
const fmtMin = m => m == null ? '—' : m < 60 ? Math.max(1, Math.round(m)) + ' min' : `${Math.floor(m / 60)} h ${pad(Math.round(m % 60))}`;
const RT = {};
async function osrm(profile, pts) {
  const k = profile + pts.map(p => p.lat.toFixed(4) + ',' + p.lon.toFixed(4)).join(';');
  if (RT[k] && Date.now() - RT[k].ts < 6e5) return RT[k].v;
  const coords = pts.map(p => `${p.lon},${p.lat}`).join(';');
  const v = pts.length === 2
    ? await getJSON(`https://routing.openstreetmap.de/routed-${profile}/route/v1/driving/${coords}?overview=full&geometries=geojson`)
    : await getJSON(`https://routing.openstreetmap.de/routed-${profile}/table/v1/driving/${coords}?sources=0`);
  RT[k] = {ts: Date.now(), v}; return v;
}
function ttHTML(t, far) {
  if (far) return `<span>${IC.loc} ${esc(far)}</span>`;
  return `<span>${IC.walk} ${fmtMin(t.walk)}</span><span>${IC.transit} ${t.transit == null ? 'walk' : '≈ ' + fmtMin(t.transit)}</span><span>${IC.car} ${fmtMin(t.taxi)}</span>`;
}
const farText = d => d > 150 ? `${Math.round(d).toLocaleString()} km from you` : '';

/* ---------- UI helpers ---------- */
const view = () => $('#view');
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), 2600); }
function clearMaps() { for (const m of S.maps) try { m.remove(); } catch {} S.maps = []; }
function tiles(map) {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
}
const pin = (type, label) => L.divIcon({className: '', iconSize: [26, 26], iconAnchor: [13, 26], html: `<div class="pin ${tcls(type)}"><b>${esc(label)}</b></div>`});
const meIcon = () => L.divIcon({className: '', iconSize: [16, 16], iconAnchor: [8, 8], html: '<div class="me"></div>'});
function header(title, sub, backHash, right = '') {
  return `<header class="top"><div class="row">${backHash != null ? `<a class="ib" href="${esc(backHash || '#')}" aria-label="${backHash && backHash !== '#' ? 'Back' : 'Back to calendar'}">${backHash && backHash !== '#' ? IC.back : IC.today}</a>` : ''}
  <div style="flex:1"><h1>${esc(title)}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>${right}</div></header>`;
}
function gmaps(p, mode) {
  const dest = hasLL(p) ? `${p.lat},${p.lon}` : encodeURIComponent(p.addr || p.name || '');
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=${mode}`;
}
const amaps = p => hasLL(p) ? `https://maps.apple.com/?daddr=${p.lat},${p.lon}&dirflg=r` : `https://maps.apple.com/?daddr=${encodeURIComponent(p.addr || p.name || '')}&dirflg=r`;
const uber = p => `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[latitude]=${p.lat}&dropoff[longitude]=${p.lon}&dropoff[nickname]=${encodeURIComponent(p.name || '')}`;

/* ---------- lock screen ---------- */
function renderLock(msg = '') {
  clearMaps();
  view().innerHTML = `<div class="lock"><form class="box" id="unlock">
    <svg viewBox="0 0 24 24" width="56" height="56" fill="#fff" aria-hidden="true"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg>
    <h1>Europe trip planner</h1><p>Enter the trip passcode to load the itinerary onto this phone. You only need to do this once.</p>
    <label for="pc" style="font-size:13px;font-weight:600">Passcode</label>
    <input id="pc" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Trip passcode" required>
    <button class="btn" type="submit">Unlock</button><div class="err" id="err">${esc(msg)}</div></form></div>`;
  $('#unlock').addEventListener('submit', async e => {
    e.preventDefault(); const pass = $('#pc').value.trim().toLowerCase(); $('#err').textContent = 'Unlocking…';
    try {
      const enc = await getJSON('data.enc.json', {cache: 'no-store'});
      const base = await decrypt(enc, pass);
      S.base = base; S.pass = pass; LS.set('base', base); LS.set('pass', pass); LS.set('encv', enc.iv);
      SKEY = null; rebuild(); location.hash = ''; route(); setTimeout(() => sync(false), 800); shareSoon(1200);
    } catch (err) { $('#err').textContent = navigator.onLine ? 'That passcode didn’t work – check it and try again.' : 'You’re offline. Connect once to load the trip.'; }
  });
}
async function decrypt(enc, pass) {
  const b = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: b(enc.salt), iterations: enc.iter, hash: 'SHA-256'}, km, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
  const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: b(enc.iv)}, key, b(enc.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

/* ---------- home: calendar ---------- */
function renderHome() {
  clearMaps();
  const [start, end] = tripRange(), t = today(), n = dayDiff(start, end) + 1;
  let status = t < start ? `Departs in ${dayDiff(t, start)} day${dayDiff(t, start) === 1 ? '' : 's'}` : t > end ? 'Trip complete' : `Day ${dayDiff(start, t) + 1} of ${n}`;
  const legs = []; let html = '', month = '', prevCity = '';
  for (let k = 0; k < n; k++) {
    const d = addDays(start, k), p = dp(d), mk = `${MOL[p.m - 1]} ${p.y}`;
    if (mk !== month) { month = mk; html += `<div class="month">${esc(mk)}</div>`; }
    const city = cityFor(d, prevCity); const base = city.split(' → ').pop();
    if (!legs.length || legs[legs.length - 1].city !== base) legs.push({city: base, from: d, to: d}); else legs[legs.length - 1].to = d;
    prevCity = base;
    const night = d === end ? null : nightOf(d);
    const nightHTML = d === end ? '' : night ? (night.kind === 'stay' ? `<span class="night">Night: ${esc(titleOf(night.i))}</span>` : `<span class="night">Overnight on ${esc(night.i.number || TYPES[night.i.type])}</span>`) : `<span class="night gap">No accommodation booked</span>`;
    const chips = entriesFor(d).map(e => { const c = chipInfo(e); const type = e.role === 'plan' ? 'sight' : e.i.type;
      return `<a class="chip ${tcls(type)}" href="#day-${d}~${encodeURIComponent(e.i.id)}"><div class="l1">${IC[type] || IC.other}<span>${esc(c.l1)}</span>${e.role === 'plan' ? (e.i.stops || []).map(st => docBadge(e.i.id + '-' + st.k)).join('') + (e.extras || []).map(x => docBadge(x.id)).join('') : docBadge(e.i.id)}</div>${c.l2 ? `<div class="l2">${c.raw ? c.l2 : esc(c.l2)}</div>` : ''}</a>`; }).join('');
    html += `<div class="dayrow${d === t ? ' today' : ''}" id="d-${d}" data-day="${d}" role="link" tabindex="0" aria-label="${esc(fmtDL(d))}"><div class="dnum"><div class="w">${WD[p.wd]}</div><div class="n">${p.d}</div><div class="t">Day ${k + 1}</div></div>
      <div><div class="dhead"><span class="city">${esc(city || '—')}</span>${nightHTML}</div>${chips ? `<div class="chips">${chips}</div>` : '<div class="empty">Free day – tap to add plans</div>'}</div></div>`;
  }
  const legend = Object.keys(TYPES).filter(k => k !== 'other').map(k => `<span><i style="background:var(--${k})"></i>${TYPES[k]}</span>`).join('');
  view().innerHTML = header(S.base.trip.title, `${fmtD(start)} – ${fmtD(end)} ${dp(end).y} · ${status}<br><span class="sync" id="syncline">${syncText()}</span>`, null,
    `<a class="ib" href="#costs" aria-label="Trip costs">${IC.cost}</a><a class="ib" href="#docs" aria-label="Tickets and documents">${IC.clip}</a><a class="ib" href="#settings" aria-label="Settings and sharing">${IC.gear}</a>`) +
    `<nav class="legs" aria-label="Cities">${legs.filter(l => l.city).map(l => `<button class="leg" data-go="${l.from}"><b>${esc(l.city)}</b><span>${dp(l.from).d} ${MO[dp(l.from).m - 1]}${l.to !== l.from ? '–' + dp(l.to).d + ' ' + MO[dp(l.to).m - 1] : ''}</span></button>`).join('')}</nav>
    <div class="legend">${legend}</div>${html}
    <a class="fab" href="#add">${IC.plus}Add</a>`;
  document.documentElement.style.setProperty('--hh', $('.top').offsetHeight + 'px');
  const cal = view();
  cal.addEventListener('click', e => { if (e.target.closest('a,button')) return; const r = e.target.closest('.dayrow'); if (r) location.hash = '#day-' + r.dataset.day; });
  cal.addEventListener('keydown', e => { const r = e.target.closest && e.target.closest('.dayrow'); if (r && (e.key === 'Enter' || e.key === ' ') && e.target === r) { e.preventDefault(); location.hash = '#day-' + r.dataset.day; } });
  $$('.leg').forEach(b => b.addEventListener('click', () => scrollToDay(b.dataset.go)));
  const target = S.lastDay || (t >= start && t <= end ? t : null);
  if (target) requestAnimationFrame(() => scrollToDay(target, true)); else window.scrollTo(0, 0);
}
function scrollToDay(d, instant) {
  const el = document.getElementById('d-' + d); if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY - ($('.top').offsetHeight + 40);
  window.scrollTo({top: y, behavior: instant ? 'auto' : 'smooth'});
}
const syncText = () => (S.syncing ? 'Updating live info…' : `Live info updated ${ago(S.prefs.lastSync)}${navigator.onLine ? '' : ' · offline'}`) + (S.tok ? ' · ' + shText() : '');

/* ---------- day page ---------- */
/* Order a day's stops. Timed stops are fixed anchors (in time order); untimed stops are slotted before/between/after them to
   minimise travel, idle waiting and lateness, starting from A (last night's stay) and ending at B (tonight's stay). */
function orderDay(timed, stops, A, B) {
  const toMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; };
  const pt = it => { const p = placeOf(it); return hasLL(p) ? p : null; };
  const trav = (a, b) => { if (!a || !b) return 10; const d = hav(a, b); return Math.min(d / 5 * 60 + 3, d / 18 * 60 + 10); };
  const anchors = timed.map(it => { const s0 = toMin(it.time), e0 = toMin(it.endTime); return {it, fixed: true, start: s0, dur: e0 > s0 ? Math.min(e0 - s0, 240) : 90}; });
  const mov = stops.filter(pt).map(it => ({it, dur: 45})), rest = stops.filter(it => !pt(it));
  const sim = seq => {
    let clock = 9 * 60, prev = A, cost = 0;
    for (const n of seq) {
      const p = pt(n.it), tr = prev && p ? trav(prev, p) : (prev && !p ? 0 : 0), arr = clock + tr;
      cost += tr; n.arr = arr;
      if (n.fixed) { cost += 5 * Math.max(0, arr - n.start - 5) + 0.3 * Math.max(0, n.start - arr); clock = Math.max(arr, n.start) + n.dur; }
      else clock = arr + n.dur;
      if (p) prev = p;
    }
    if (B && prev) cost += trav(prev, B);
    return cost;
  };
  let seq = anchors.slice();
  for (const m of mov) { let bi = 0, bc = Infinity; for (let j = 0; j <= seq.length; j++) { const t = seq.slice(0, j).concat(m, seq.slice(j)), c = sim(t); if (c < bc) { bc = c; bi = j; } } seq.splice(bi, 0, m); }
  let best = sim(seq), improved = true, guard = 0;
  while (improved && guard++ < 40) {
    improved = false;
    for (const m of mov) {
      const base = seq.filter(x => x !== m);
      for (let j = 0; j <= base.length; j++) { const t = base.slice(0, j).concat(m, base.slice(j)), c = sim(t); if (c + 1e-9 < best) { best = c; seq = t; improved = true; } }
    }
    for (let a = 0; a < seq.length; a++) for (let b = a + 1; b < seq.length; b++) {
      const seg = seq.slice(a, b + 1); if (seg.some(x => x.fixed)) continue;
      const t = seq.slice(0, a).concat(seg.reverse(), seq.slice(b + 1)), c = sim(t); if (c + 1e-9 < best) { best = c; seq = t; improved = true; }
    }
  }
  sim(seq);
  const hm = x => { x = Math.round(x / 5) * 5; return `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  let n = 0; const timedOut = [], stopsOut = [];
  for (const x of seq) { n++; if (x.fixed) timedOut.push({it: x.it, n}); else stopsOut.push({it: x.it, n, est: hm(x.arr)}); }
  rest.forEach(it => { n++; stopsOut.push({it, n}); });
  return {timed: timedOut, stops: stopsOut, ordered: seq.length > anchors.length + 1 && !!(A || B)};
}
function renderDay(d, hl) {
  clearMaps(); S.lastDay = d;
  const [start, end] = tripRange(); const k = dayDiff(start, d);
  let prev = ''; for (let j = 0; j < k; j++) prev = cityFor(addDays(start, j), prev).split(' → ').pop();
  const city = cityFor(d, prev), es = entriesFor(d), plan = es.find(e => e.role === 'plan');
  const night = d === end ? null : nightOf(d);
  const cards = [];
  for (const e of es) { if (e.role !== 'plan') cards.push({i: e.i, role: e.role}); }
  // numbering follows the day's route: timed stops are fixed points; untimed stops fit before/between/after them
  const timedC = cards.filter(c => c.role === 'start' && !JOURNEY.has(c.i.type) && c.i.type !== 'stay' && c.i.time);
  const stayPt = nd => { const x = nd && nd.kind === 'stay' ? placeOf(nd.i) : null; return hasLL(x) ? x : null; };
  const startPt = stayPt(nightOf(addDays(d, -1))), endPt = stayPt(night);
  const rawStops = plan ? (plan.i.stops || []).map((s, ix) => stopItem(plan.i, s, ix)).concat(plan.extras || []) : [];
  const od = orderDay(timedC.map(c => c.i), rawStops, startPt || endPt, endPt || startPt);
  timedC.forEach((c, j) => { c.i = {...c.i, n: od.timed[j].n}; });
  const stops = od.stops.map(x => ({i: {...x.it, n: x.n, est: x.est}, role: 'stop'}));
  const routedNote = od.ordered ? 'Stops are ordered to fit around timed bookings, as a short loop from and back to your accommodation (straight-line distances; times are rough).' : '';
  const planText = plan ? (plan.i.synthetic ? plan.i.text : [plan.i.text, ...(plan.extras || []).filter(x => !nameIn(titleOf(x), plan.i.text || '')).map(x => titleOf(x))].filter(Boolean).join(', ')) : '';
  const all = cards.concat(stops);
  const nav = `<a class="ib" href="#day-${addDays(d, -1)}" aria-label="Previous day" ${d <= start ? 'style="visibility:hidden"' : ''}>${IC.back}</a><a class="ib" href="#day-${addDays(d, 1)}" aria-label="Next day" ${d >= end ? 'style="visibility:hidden"' : ''}>${IC.next}</a>`;
  view().innerHTML = header(fmtDL(d), `${esc(city)} · Day ${k + 1}<div class="wx" id="wx"></div>`, '#', nav) + `<div class="wrap">
    <div class="locbar" id="locbar">${IC.loc}<span id="locmsg">${S.pos ? 'Travel times from your location' : 'Show travel times from where you are'}</span><button class="btn sm" id="locbtn">${S.pos ? 'Refresh' : 'Use my location'}</button></div>
    ${all.some(c => hasLL(placeOf(c.i))) ? '<div class="dmap" id="dmap" role="img" aria-label="Map of the day"></div>' : ''}
    ${night ? `<div class="night" style="margin:0 2px 10px">${night.kind === 'stay' ? 'Tonight: ' + esc(titleOf(night.i)) : 'Overnight on ' + esc(night.i.number || TYPES[night.i.type])}</div>` : (d === end ? '' : '<div class="note" style="margin:0 0 10px">No accommodation booked for tonight.</div>')}
    ${cards.length ? `<h4 style="margin:4px 2px 8px;color:var(--mute);font-size:13px">Travel, stays & activities</h4><div class="tl">${cards.map((c, ix) => actCard(c, ix, hl)).join('')}</div>` : ''}
    ${plan ? `<h4 style="margin:16px 2px 8px;color:var(--mute);font-size:13px">Day plan</h4><div class="planbox" id="a-${esc(plan.i.id)}"><b>Plan</b>${esc(planText)} ${plan.i.synthetic ? '' : `<a href="#edit-${encodeURIComponent(plan.i.id)}" class="copy">Edit</a>`}</div>
      ${routedNote ? `<p class="src" style="margin:0 2px 8px">${routedNote}</p>` : ''}<div class="tl">${stops.map((c, ix) => actCard(c, cards.length + ix, hl && hl === plan.i.id ? null : hl)).join('')}</div>` : ''}
    ${!all.length && !plan ? '<p class="empty" style="font-size:15px">Nothing planned yet.</p>' : ''}
    <div style="margin-top:16px">${dayBudget(d)}</div>
    <div style="margin-top:16px"><a class="btn" href="#add-${d}">${IC.plus}Add to this day</a></div></div>`;
  $('#locbtn').addEventListener('click', async () => { $('#locmsg').textContent = 'Finding you…'; await locate(true); if (!S.pos) { $('#locmsg').textContent = 'Location unavailable – allow location for this app in Settings.'; return; } dayTimes(all); });
  if (hl) { const el = document.getElementById('a-' + hl); if (el) requestAnimationFrame(() => el.scrollIntoView({block: 'center'})); else window.scrollTo(0, 0); } else window.scrollTo(0, 0);
  bindDayBudget(d);
  dayMap(all);
  dayEnrich(d, all, city);
  if (S.prefs.locOK) locate(false).then(() => dayTimes(all)); else dayTimes(all);
}
function keyTimes(i, role, date) {
  const kt = [];
  if (JOURNEY.has(i.type)) {
    if (role === 'arr') { kt.push(['Arrives', i.endTime]); kt.push(['Departed', `${fmtD(i.date)} ${i.time}`]); }
    else { kt.push(['Departs', i.time]); if (i.endTime) kt.push(['Arrives', i.endTime + (i.endDate > i.date ? ` (${fmtD(i.endDate)})` : '')]); const b = beThere(i); if (b) kt.push(['Be there by', b]); }
  } else if (i.type === 'stay') {
    if (i.time) kt.push(['Check in', `${i.time}${role === 'out' ? ' ' + fmtD(i.date) : ''}`]);
    if (i.endTime) kt.push(['Check out', `${i.endTime}${role !== 'out' ? ' ' + fmtD(i.endDate) : ''}`]);
  } else {
    if (i.time) kt.push(['Starts', i.time]); if (i.endTime) kt.push(['Ends', i.endTime]);
  }
  return kt;
}
function longHaul(i) { return hasLL(i.from) && hasLL(i.to) && hav(i.from, i.to) > 3000; }
function beThere(i) {
  if (!i.time) return '';
  if (i.type === 'flight') return minus(i.time, longHaul(i) ? 180 : 120);
  return minus(i.time, i.type === 'bus' ? 15 : 20);
}
function actCard(c, ix, hl) {
  const i = c.i, role = c.role, type = i.type, p = placeOf(i);
  const when = role === 'arr' || role === 'out' ? i.endTime : i.time || (i.est ? '~' + i.est : '');
  const lbl = {start: JOURNEY.has(type) ? 'Dep' : 'Start', arr: 'Arr', in: 'Check in', out: 'Check out', stop: `Stop ${i.n}`}[role] || '';
  const lbl2 = role === 'start' && i.n && !JOURNEY.has(type) ? `Stop ${i.n}` : lbl;
  let sum = '';
  if (JOURNEY.has(type)) sum = `${esc((i.from || {}).name)} → ${esc((i.to || {}).name)}`;
  else if (type === 'stay') { const n = dayDiff(i.date, i.endDate || i.date); sum = role === 'out' ? 'Checking out today' : `${n} night${n === 1 ? '' : 's'} · until ${esc(fmtD(i.endDate))}`; }
  else if (p && p.name && p.name !== i.title) sum = esc(p.name);
  const kt = keyTimes(i, role).map(([k, v]) => `<span><b>${esc(k)}</b>${esc(v)}</span>`).join('');
  const target = role === 'arr' ? i.to : p;
  return `<a class="act ${tcls(type)}${hl && hl === (i.planId || i.id) && !i.stop ? ' hl' : ''}" id="a-${esc(i.id)}" href="#act-${encodeURIComponent(i.id)}">
    <div class="when">${when ? esc(when) : '<span style="color:var(--mute)">·</span>'}<small>${esc(lbl2)}</small></div>
    <div><h3>${IC[type] || IC.other}<span>${esc(role === 'arr' ? 'Arrive ' + shortName(i.to) : titleOf(i))}</span></h3>
    ${sum ? `<p class="sum">${sum}</p>` : ''}<p class="sum" data-wiki="${esc(i.id)}"></p>
    ${kt || target ? `<div class="kt">${kt}${costChip(i.id)}<span data-hrs="${esc(i.id)}"></span></div>` : ''}${docCount(i.id) ? `<div class="kt">${docBadge(i.id)}<span style="color:var(--mute)">ticket${docCount(i.id) === 1 ? '' : 's'} & docs</span></div>` : ''}
    ${target && target.addr ? `<div class="addr">${esc(target.addr)}</div>` : ''}
    ${hasLL(target) ? `<div class="tt" data-tt="${ix}"></div>` : (!JOURNEY.has(type) && type !== 'stay' ? '<div class="src" style="margin-top:6px">No map position yet – tap to choose one</div>' : '')}
    ${i.notes && !i.stop ? (i.user ? `<p class="sum">${esc(i.notes)}</p>` : `<div class="note">${esc(i.notes)}</div>`) : ''}</div></a>`;
}
function dayMap(all) {
  const el = $('#dmap'); if (!el || !window.L) return;
  const map = L.map(el, {zoomControl: false, attributionControl: true, dragging: true, scrollWheelZoom: false}); tiles(map); S.maps.push(map);
  const pts = [];
  all.forEach((c, ix) => { const t = c.role === 'arr' ? c.i.to : placeOf(c.i); if (hasLL(t)) { pts.push([t.lat, t.lon]); L.marker([t.lat, t.lon], {icon: pin(c.i.type, c.i.n || '•')}).addTo(map).on('click', () => location.hash = '#act-' + encodeURIComponent(c.i.id)); } });
  // keep the map local: drop far-away points (e.g. departure airports on travel days) if the rest cluster
  const near = pts.filter(p => hav({lat: p[0], lon: p[1]}, {lat: pts[pts.length - 1][0], lon: pts[pts.length - 1][1]}) < 80);
  const use = near.length ? near : pts;
  if (use.length === 1) map.setView(use[0], 14); else map.fitBounds(use, {padding: [30, 30], maxZoom: 15});
  S.dayMap = map;
}
async function dayEnrich(d, all, city) {
  weather(city, d).then(w => { const el = $('#wx'); if (el && w) el.textContent = w; });
  for (const c of all) {
    const i = c.i, p = c.role === 'arr' ? i.to : placeOf(i);
    const wt = p ? await wikiGuess(i, p).catch(() => null) : null;
    const w = wt ? await wiki(wt) : null;
    const wel = document.querySelector(`[data-wiki="${CSS.escape(i.id)}"]`);
    if (wel && w && w.extract && (i.type === 'sight' || i.type === 'event')) wel.textContent = w.extract.split(/(?<=\.)\s/)[0];
    if (p && hasLL(p) && !JOURNEY.has(i.type) && i.type !== 'stay') {
      const h = S.cache.hours[hkey(p)] || (navigator.onLine ? await hours(p) : null);
      const hel = document.querySelector(`[data-hrs="${CSS.escape(i.id)}"]`);
      const t = h && ohFor(h.oh, d);
      if (hel && t) hel.innerHTML = `<b>Hours</b>${esc(t)}`;
    }
  }
}
async function dayTimes(all) {
  const targets = all.map((c, ix) => ({ix, p: c.role === 'arr' ? c.i.to : placeOf(c.i)})).filter(t => hasLL(t.p));
  const pos = S.pos;
  const fill = (ix, html) => { const el = document.querySelector(`[data-tt="${ix}"]`); if (el) el.innerHTML = html; };
  if (!pos) { targets.forEach(t => fill(t.ix, '')); return; }
  $('#locmsg') && ($('#locmsg').textContent = 'Travel times from your location'); $('#locbtn') && ($('#locbtn').textContent = 'Refresh');
  if (S.dayMap && !S.dayMap._me) { S.dayMap._me = L.marker([pos.lat, pos.lon], {icon: meIcon()}).addTo(S.dayMap); }
  const near = [];
  for (const t of targets) { const d = hav(pos, t.p); if (farText(d)) fill(t.ix, ttHTML(null, farText(d))); else { fill(t.ix, ttHTML(estimate(d))); near.push({...t, d}); } }
  if (!near.length || !navigator.onLine) return;
  try {
    const pts = [pos, ...near.map(t => t.p)];
    const [f, c] = await Promise.all([osrm('foot', pts.length === 2 ? [...pts, pts[1]] : pts), osrm('car', pts.length === 2 ? [...pts, pts[1]] : pts)]);
    near.forEach((t, j) => fill(t.ix, ttHTML(estimate(t.d, f.durations[0][j + 1], c.durations[0][j + 1]))));
  } catch {}
}

/* ---------- activity detail ---------- */
function findAny(id) {
  const m = id.match(/^(p-\d{4}-\d{2}-\d{2})-(\d+)$/);
  if (m) { const plan = byId(m[1]); const st = plan && (plan.stops || []).find(x => x.k === +m[2]); if (st) return stopItem(plan, st, plan.stops.indexOf(st)); }
  return byId(id);
}
function renderAct(id) {
  clearMaps();
  const i = findAny(id);
  if (!i) { location.hash = ''; return; }
  if (i.type === 'plan') { location.hash = '#day-' + i.date; return; }
  const p = placeOf(i), J = JOURNEY.has(i.type);
  const rows = [];
  if (J) {
    rows.push(['Departs', `${fmtD(i.date)} · ${i.time || '—'}${i.tz ? ' (' + i.tz + ')' : ''}`]);
    if (i.endTime) rows.push(['Arrives', `${fmtD(i.endDate || i.date)} · ${i.endTime}${i.endTz ? ' (' + i.endTz + ')' : ''}`]);
    const b = beThere(i); if (b) rows.push([i.type === 'flight' ? 'At the airport by' : 'At the stop by', b + (i.type === 'flight' ? (longHaul(i) ? ' – 3 h before, long-haul' : ' – 2 h before') : ' – 15 min before')]);
    if (i.terminal) rows.push(['Terminal', i.terminal]);
    if (/ryanair/i.test(i.airline || '')) rows.push(['Check-in', 'Ryanair: check in online (free) from 24 h until 2 h before departure – airport check-in costs extra.']);
    else if (i.type === 'flight') rows.push(['Check-in', 'Online check-in usually opens 24–48 h before – use the airline app.']);
  } else if (i.type === 'stay') {
    rows.push(['Check in', `${fmtD(i.date)}${i.time ? ' · from ' + i.time : ''}`]);
    rows.push(['Check out', `${fmtD(i.endDate || i.date)}${i.endTime ? ' · by ' + i.endTime : ''}`]);
    const n = dayDiff(i.date, i.endDate || i.date); rows.push(['Nights', String(n)]);
  } else {
    rows.push(['Date', fmtDL(i.date)]);
    if (i.time) rows.push(['Starts', i.time + (i.tz ? ' (' + i.tz + ')' : '')]);
    if (i.endTime) rows.push(['Ends', i.endTime]);
  }
  const extra = [];
  if (i.conf) extra.push(['Confirmation', i.conf, true]);
  if (i.airline || i.operator) extra.push(['Operator', i.airline || i.operator]);
  for (const [k, v] of Object.entries(i.details || {})) extra.push([k, v, /ticket/i.test(k)]);
  const kv = r => `<dl class="kv">${r.map(([k, v, cp]) => `<dt>${esc(k)}</dt><dd>${esc(v)}${cp ? ` <button class="copy" data-copy="${esc(v)}">Copy</button>` : ''}</dd>`).join('')}</dl>`;
  const back = '#day-' + i.date + '~' + encodeURIComponent(i.stop ? i.planId : i.id);
  const editable = true;
  view().innerHTML = header(fmtD(i.date), esc(i.city || cityOf(p) || ''), back, editable ? `<a class="ib" href="#edit-${encodeURIComponent(i.id)}">Edit</a>` : '') + `<div class="wrap">
    <div class="hero ${tcls(i.type)}"><img id="himg" alt="" class="hidden"><div class="in"><span class="pill">${esc(TYPES[i.type] || 'Activity')}</span><h2>${esc(titleOf(i))}</h2>
      ${J ? `<div class="route"><div class="big">${esc(i.time || '')}</div><div>${esc(i.from && i.from.name)}</div><div class="big">${esc(i.endTime || '')}</div><div>${esc(i.to && i.to.name)}${i.endDate > i.date ? ` <b>+${dayDiff(i.date, i.endDate)}</b>` : ''}</div></div>` : ''}
      <p class="sum" id="wikitext" style="font-size:15px;color:var(--ink)"></p><div class="src" id="wikisrc"></div></div></div>
    <div class="sec"><h4>Key times</h4>${kv(rows)}<div class="hours" id="hrs" style="margin-top:8px"></div></div>
    ${p ? `<div class="sec"><h4>${J ? 'Getting to ' + esc(shortName(p)) : 'Location'}</h4>
      <div style="font-weight:650">${esc(p.name || '')}</div>${p.addr ? `<div class="addr">${esc(p.addr)}</div>` : ''}
      ${hasLL(p) ? `<div class="modes" id="modes"></div><div class="src" id="modesrc">Turn on location to see travel times from where you are.</div>
      <div class="dmapl" id="amap" style="margin-top:10px" role="img" aria-label="Map"></div>` : '<div id="actsug"><p class="src">No map position yet.</p></div>'}
      <div class="links"><a class="btn pri" href="${esc(gmaps(p, 'transit'))}" target="_blank" rel="noopener">Google Maps</a>
      <a class="btn" href="${esc(gmaps(p, 'walking'))}" target="_blank" rel="noopener">${IC.walk}Walk</a>
      <a class="btn" href="${esc(amaps(p))}" target="_blank" rel="noopener">Apple Maps</a>
      ${hasLL(p) ? `<a class="btn" href="${esc(uber(p))}" target="_blank" rel="noopener">${IC.car}Uber</a>` : ''}
      <button class="btn" id="locbtn">${IC.loc}${S.pos ? 'Refresh' : 'My location'}</button></div></div>` : ''}
    ${costSection(i)}
    ${docsSection(i.id)}
    ${extra.length ? `<div class="sec"><h4>Booking details</h4>${kv(extra)}</div>` : ''}
    ${i.website || i.phone ? `<div class="sec"><h4>Contact</h4><div class="links" style="margin-top:0">${safeUrl(i.website) ? `<a class="btn" href="${esc(i.website)}" target="_blank" rel="noopener">Website</a>` : ''}${i.phone ? `<a class="btn" href="tel:${esc(i.phone.replace(/[^\d+]/g, ''))}">Call ${esc(i.phone)}</a>` : ''}</div></div>` : ''}
    ${i.notes ? `<div class="sec"><h4>Notes</h4><div>${esc(i.notes)}</div></div>` : ''}
    ${editable ? `<div class="links"><a class="btn" href="#edit-${encodeURIComponent(i.id)}">Edit</a><button class="btn danger" id="del">Delete</button></div>` : ''}
  </div>`;
  window.scrollTo(0, 0);
  $$('[data-copy]').forEach(b => b.addEventListener('click', async ev => { ev.preventDefault(); try { await navigator.clipboard.writeText(b.dataset.copy); toast('Copied'); } catch { toast(b.dataset.copy); } }));
  const del = $('#del'); if (del) del.addEventListener('click', () => { if (!confirm('Delete this from the plans on this phone?')) return; delItem(i.id); location.hash = '#day-' + i.date; });
  const lb = $('#locbtn'); if (lb) lb.addEventListener('click', async () => { lb.lastChild.textContent = 'Locating…'; await locate(true); if (!S.pos) toast('Location unavailable – allow it in Settings › Privacy › Location'); actRoute(i, p); lb.lastChild.textContent = 'Refresh'; });
  bindDocs(i.id, () => refreshDocs(i.id)); bindCost(i);
  if (i.type === 'sight' && live('added:' + i.id) && planSegments(i.title).length > 1 && $('.hero .in')) {
    const b = document.createElement('button'); b.className = 'btn sm'; b.style.marginTop = '8px';
    b.textContent = `Split into ${planSegments(i.title).length} separate stops`; b.addEventListener('click', () => splitItem(i)); $('.hero .in').append(b);
  }
  if (p && !hasLL(p) && !JOURNEY.has(i.type) && $('#actsug')) {
    const box = $('#actsug'), q = (p.addr && !/TBC/i.test(p.addr) ? p.addr : '') || titleOf(i);
    if (!navigator.onLine) box.innerHTML = '<p class="src">No map position yet – suggestions load when you’re online, or add the address with Edit.</p>';
    else suggestPlaces(q, i.date).then(list => {
      if (!$('#actsug')) return;
      box.innerHTML = sugHTML(list, cityOnDate(i.date)) + '<p class="src">Or add the exact address with Edit.</p>';
      $$('[data-sug]', box).forEach(b => b.addEventListener('click', async () => { await placeItem(i, list[+b.dataset.sug]); toast('Location set'); renderAct(i.id); }));
    });
  }
  actEnrich(i, p);
  if (hasLL(p)) { actMap(i, p); (S.prefs.locOK ? locate(false) : Promise.resolve()).then(() => actRoute(i, p)); }
}
async function actEnrich(i, p) {
  const title = p ? await wikiGuess(i, p).catch(() => null) : null;
  const w = title ? await wiki(title) : null;
  if (w && w.extract && $('#wikitext')) {
    $('#wikitext').textContent = w.extract;
    $('#wikisrc').innerHTML = `Summary from <a href="${esc(safeUrl(w.url) || 'https://en.wikipedia.org')}" target="_blank" rel="noopener">Wikipedia</a>`;
    if (safeUrl(w.img) && !JOURNEY.has(i.type)) { const im = $('#himg'); im.src = w.img; im.classList.remove('hidden'); im.onerror = () => im.classList.add('hidden'); }
  }
  if (p && hasLL(p) && !JOURNEY.has(i.type) && i.type !== 'stay') {
    const el = $('#hrs'); if (!el) return;
    el.innerHTML = '<span class="src">Checking opening hours…</span>';
    const h = await hours(p, navigator.onLine && !(S.cache.hours[hkey(p)] && Date.now() - S.cache.hours[hkey(p)].ts < 864e5));
    if (!$('#hrs')) return;
    if (h && h.oh) {
      const on = ohFor(h.oh, i.date);
      $('#hrs').innerHTML = `<dl class="kv"><dt>Hours ${esc(fmtD(i.date))}</dt><dd>${on ? `<span class="${on === 'Closed' ? 'closed' : 'open'}">${esc(on)}</span>` : 'See full hours'}</dd><dt>All hours</dt><dd>${esc(h.oh.replace(/;\s*/g, '; '))}</dd></dl>
        <div class="src">From OpenStreetMap, checked ${esc(ago(h.ts))}. Holiday hours can differ – confirm on the website.</div>`;
    } else $('#hrs').innerHTML = `<div class="src">${navigator.onLine ? 'No published opening hours found' : 'Opening hours load when you’re online'}${safeUrl(i.website) ? ' – check the website.' : '.'}</div>`;
  }
}
function actMap(i, p) {
  const el = $('#amap'); if (!el || !window.L) return;
  const map = L.map(el, {zoomControl: true, scrollWheelZoom: false}); tiles(map); S.maps.push(map); S.actMap = map;
  L.marker([p.lat, p.lon], {icon: pin(i.type, '●')}).addTo(map);
  if (JOURNEY.has(i.type) && hasLL(i.to) && hav(p, i.to) < 60) L.marker([i.to.lat, i.to.lon], {icon: pin(i.type, '◆')}).addTo(map);
  map.setView([p.lat, p.lon], 15);
}
async function actRoute(i, p) {
  const m = $('#modes'), src = $('#modesrc'); if (!m) return;
  const pos = S.pos;
  if (!pos) { m.innerHTML = ''; return; }
  const d = hav(pos, p);
  const box = t => `<div class="mode">${IC.walk}<div class="v">${fmtMin(t.walk)}</div><div class="k">Walk</div></div><div class="mode">${IC.transit}<div class="v">${t.transit == null ? 'Walk' : '≈ ' + fmtMin(t.transit)}</div><div class="k">Public transport</div></div><div class="mode">${IC.car}<div class="v">${fmtMin(t.taxi)}</div><div class="k">Taxi / rideshare</div></div>`;
  if (farText(d)) { m.innerHTML = ''; src.textContent = `You’re ${farText(d)} – travel times appear when you’re nearby.`; return; }
  m.innerHTML = box(estimate(d)); src.textContent = `${d.toFixed(1)} km away · rough estimate, updating…`;
  const map = S.actMap;
  if (map) { L.marker([pos.lat, pos.lon], {icon: meIcon()}).addTo(map); map.fitBounds([[pos.lat, pos.lon], [p.lat, p.lon]], {padding: [30, 30]}); }
  if (!navigator.onLine) { src.textContent = `${d.toFixed(1)} km away · offline estimate`; return; }
  try {
    const [f, c] = await Promise.all([osrm('foot', [pos, p]), osrm('car', [pos, p])]);
    const fr = f.routes[0], cr = c.routes[0];
    m.innerHTML = box(estimate(d, fr.duration, cr.duration));
    src.innerHTML = `Walking ${(fr.distance / 1000).toFixed(1)} km · public transport is an estimate – tap Google Maps for live times. Routes © OpenStreetMap.`;
    if (map && $('#amap')) { const g = (d < 5 ? fr : cr).geometry; const line = L.geoJSON(g, {style: {color: '#0f4c5c', weight: 5, opacity: .8}}).addTo(map); map.fitBounds(line.getBounds(), {padding: [30, 30]}); }
  } catch { src.textContent = `${d.toFixed(1)} km away · estimate (routing service unavailable)`; }
}


/* ---------- location suggestions (OpenStreetMap + Wikipedia, favouring the city for that day) ---------- */
function cityOnDate(date) {
  const [start] = tripRange(); let prev = '';
  for (let d = start; d < date; d = addDays(d, 1)) prev = cityFor(d, prev).split(' → ').pop();
  const chain = (cityFor(date, prev) || prev).split(' → ');
  // on a travel day, use the city she's in for most of the day: where she leaves from if travel starts in the afternoon or later
  const js = ITEMS.filter(i => JOURNEY.has(i.type) && i.date === date);
  const name = chain.length > 1 && js.length && js.every(j => (j.time || '') >= '14:00') ? chain[0] : chain[chain.length - 1], c = CITIES.find(x => x[0] === name);
  return c ? {name, lat: c[1], lon: c[2]} : null;
}
const SUG = {};
async function suggestPlaces(q, date) {
  q = (q || '').trim(); if (q.length < 3 || !navigator.onLine) return [];
  const city = cityOnDate(date), key = q.toLowerCase() + '|' + (city ? city.name : '');
  if (SUG[key]) return SUG[key];
  const withCity = city && !q.toLowerCase().includes(city.name.toLowerCase()) ? `${q}, ${city.name}` : q;
  const osm = [], wik = [];
  const vb = city ? `&viewbox=${city.lon - .4},${city.lat + .3},${city.lon + .4},${city.lat - .3}` : '';
  await Promise.all([
    getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6${vb}&q=${encodeURIComponent(withCity)}`, {headers: {'Accept-Language': 'en'}})
      .then(j => j.forEach(r => osm.push({name: r.name || r.display_name.split(',')[0], addr: r.display_name.split(', ').slice(0, 5).join(', '), lat: +r.lat, lon: +r.lon, src: 'OpenStreetMap'}))).catch(() => {}),
    getJSON(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=6&prop=coordinates|description&coprimary=primary&gsrsearch=${encodeURIComponent(city ? q + ' ' + city.name : q)}`)
      .then(j => Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index).forEach(p => { if (p.coordinates && p.coordinates[0]) wik.push({name: p.title, addr: p.description || '', lat: p.coordinates[0].lat, lon: p.coordinates[0].lon, wiki: p.title.replace(/ /g, '_'), src: 'Wikipedia'}); })).catch(() => {})
  ]);
  const list = [];
  for (const p of [...osm, ...wik]) {
    if (city && hav(p, city) > 60) continue;
    const twin = list.find(x => hav(x, p) < 0.25);
    if (twin) { twin.wiki = twin.wiki || p.wiki; if (p.src === 'Wikipedia' && twin.src !== p.src) twin.src = 'OpenStreetMap + Wikipedia'; continue; }
    list.push({...p});
  }
  return (SUG[key] = list.slice(0, 5));
}
function sugHTML(list, city) {
  if (!list.length) return `<p class="src" style="margin:4px 0 0">No matches found${city ? ' near ' + esc(city.name) : ''} – try a fuller name, or type the address.</p>`;
  return `<div class="src" style="margin:4px 0 6px">Suggested locations${city ? ' near ' + esc(city.name) : ''} – tap the right one:</div><ul class="docs">${list.map((p, k) =>
    `<li class="doc"><button type="button" class="dl" data-sug="${k}">${IC.sight}<span><b>${esc(p.name)}</b><small>${esc(p.addr || '')}${p.addr ? ' · ' : ''}${esc(p.src)}</small></span></button></li>`).join('')}</ul>`;
}
async function placeItem(i, sug) {
  const place = {...(i.place || {}), name: (i.place && i.place.name) || i.title, addr: sug.addr || sug.name, lat: sug.lat, lon: sug.lon};
  delete place.osm; if (sug.wiki) place.wiki = sug.wiki; else delete place.wiki;
  if (live('added:' + i.id)) setRec('added:' + i.id, {...S.rec['added:' + i.id].v, place});
  else if (i.stop) { const {stop, n, planId, ...rest} = i; setRec('detached:' + i.id, true); setRec('added:' + i.id, {...rest, place, user: true}); }
  else setRec('edit:' + i.id, {...(S.user.edits[i.id] || {}), place});
  commit();
}


/* ---------- costs & budget ---------- */
const COST_CATS = {travel: 'Travel', stay: 'Accommodation', sight: 'Sightseeing & tickets', food: 'Meals', local: 'Local travel', inc: 'Incidentals', other: 'Other'};
const ALLOW = [['stay', 'Accommodation'], ['sight', 'Sightseeing'], ['food', 'Meals'], ['local', 'Local travel'], ['inc', 'Incidentals']];
const catOfType = t => JOURNEY.has(t) ? 'travel' : t === 'stay' ? 'stay' : t === 'sight' || t === 'event' ? 'sight' : t === 'food' ? 'food' : 'other';
const CURS = ['GBP', 'EUR', 'NZD', 'AUD', 'USD'];
const amt = v => { const s = String(v ?? '').replace(/,/g, '').trim(); if (s === '') return null; const x = parseFloat(s); return isFinite(x) && x >= 0 ? Math.round(x * 100) / 100 : null; };
const money = (v, c) => { if (v == null) return '–'; try { return new Intl.NumberFormat(undefined, {style: 'currency', currency: c || 'EUR', minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2}).format(v); } catch { return (c || '') + ' ' + v.toFixed(2); } };
const cfgB = () => (S.user.cfg && S.user.cfg.budget) || {};
const normCur = (v, d) => { const s = String(v || '').trim().toUpperCase(); return /^[A-Z]{3}$/.test(s) ? s : d; };
const guessCur = i => { const p = i && (i.place || i.from) || {}; const t = (p.addr || '') + ' ' + ((i && i.city) || ''); return /London|\bUK\b|England|United Kingdom/i.test(t) ? 'GBP' : (S.prefs.lastCur || cfgB().cur || 'EUR'); };
const curList = () => `<datalist id="curs">${CURS.map(c => `<option value="${c}">`).join('')}</datalist>`;
function tripitCost(i) {
  const raw = i.details && i.details['Total cost']; if (raw == null || raw === '') return null;
  const s = String(raw), m = s.match(/(\d[\d,]*\.?\d*)/); if (!m) return null;
  const cur = /€|EUR/i.test(s) ? 'EUR' : /£|GBP/i.test(s) ? 'GBP' : ((/\b([A-Z]{3})\b/.exec(s) || [])[1] || null);
  return {amount: amt(m[1]), cur, raw: s};
}
const diffText = c => c && c.p != null && c.a != null ? (c.a === c.p ? 'On budget' : `${money(Math.abs(c.a - c.p), c.cur)} ${c.a > c.p ? 'over' : 'under'} plan`) : '';
function costChip(id) {
  const c = S.user.costs && S.user.costs[id]; if (!c || (c.p == null && c.a == null)) return '';
  return `<span><b>Cost</b>${c.p != null ? 'Plan ' + esc(money(c.p, c.cur)) : ''}${c.p != null && c.a != null ? ' · ' : ''}${c.a != null ? 'Actual ' + esc(money(c.a, c.cur)) : ''}</span>`;
}
function costSection(i) {
  if (!i || i.type === 'plan') return '';
  const c = (S.user.costs || {})[i.id] || {}, def = catOfType(i.type), tc = tripitCost(i), cur = c.cur || (tc && tc.cur) || guessCur(i);
  return `<div class="sec" id="costsec"><h4>Cost</h4>
    <div class="costg"><div class="f"><label for="c-p">Planned</label><input id="c-p" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${c.p ?? ''}"></div>
    <div class="f"><label for="c-a">Actual</label><input id="c-a" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${c.a ?? ''}"></div>
    <div class="f"><label for="c-cur">Currency</label><input id="c-cur" list="curs" maxlength="3" autocomplete="off" autocapitalize="characters" value="${esc(cur)}"></div>
    <div class="f"><label for="c-cat">Cost type</label><select id="c-cat">${Object.entries(COST_CATS).map(([k, v]) => `<option value="${k}" ${(c.cat || def) === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>${curList()}
    ${tc && tc.amount != null && c.p == null ? `<p class="src" style="margin:0 0 8px">The TripIt booking lists a total of ${esc(tc.raw)}. <button class="btn sm" id="c-tp" type="button">Use as planned</button></p>` : ''}
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn pri" id="c-save" type="button">Save cost</button><span class="src" id="c-diff" style="margin:0">${esc(diffText(c))}</span></div></div>`;
}
function bindCost(i) {
  const sv = $('#c-save'); if (!sv) return;
  const tp = $('#c-tp'), tc = tripitCost(i);
  if (tp) tp.addEventListener('click', () => { $('#c-p').value = tc.amount; if (tc.cur) $('#c-cur').value = tc.cur; });
  sv.addEventListener('click', () => {
    const p = amt($('#c-p').value), a = amt($('#c-a').value), cur = normCur($('#c-cur').value, guessCur(i)), cat = $('#c-cat').value;
    if (($('#c-p').value.trim() && p == null) || ($('#c-a').value.trim() && a == null)) { toast('Enter amounts as numbers, e.g. 12.50'); return; }
    S.prefs.lastCur = cur; savePrefs();
    const rec = {cur}; if (p != null) rec.p = p; if (a != null) rec.a = a; if (cat !== catOfType(i.type)) rec.cat = cat;
    setRec('cost:' + i.id, p == null && a == null && !rec.cat ? null : rec); commit();
    $('#c-cur').value = cur; $('#c-diff').textContent = diffText(rec); toast(p == null && a == null ? 'Cost cleared' : 'Cost saved');
  });
}
function dayAllow(d) {
  const day = (S.user.days || {})[d] || {}, def = cfgB(), base = day.cur || def.cur || guessCur(null), o = {cur: base};
  for (const [k] of ALLOW) {
    const own = !!(day.p && day.p[k] != null), dp = def.daily && def.daily[k] != null ? def.daily[k] : null;
    const cur = (day.c && day.c[k]) || base;
    // A trip default stays in the trip default's currency, whatever the row is set to.
    o[k] = {cur, pc: own ? cur : (def.cur || base), p: own ? day.p[k] : dp, dp, a: day.a && day.a[k] != null ? day.a[k] : null, own};
  }
  return o;
}
function itemCostList() {
  const out = [];
  for (const [id, c] of Object.entries(S.user.costs || {})) { const it = findAny(id); if (it && it.type !== 'plan') out.push({id, it, c, date: it.date, cat: c.cat || catOfType(it.type), cur: c.cur || 'EUR'}); }
  return out;
}
function costRows() {
  const [start, end] = tripRange(), rows = [];
  for (const x of itemCostList()) rows.push({date: x.date, label: titleOf(x.it), cat: x.cat, cur: x.cur, p: x.c.p ?? null, a: x.c.a ?? null});
  const n = dayDiff(start, end) + 1;
  for (let k = 0; k < n; k++) {
    const d = addDays(start, k), al = dayAllow(d);
    for (const [c, nm] of ALLOW) {
      const {p, a, pc, cur} = al[c], row = {date: d, label: 'Daily ' + nm.toLowerCase(), cat: c, allow: true};
      if (p == null && a == null) continue;
      if (p == null || a == null || pc === cur) rows.push({...row, cur: a == null ? pc : cur, p, a});
      else rows.push({...row, cur: pc, p, a: null}, {...row, cur, p: null, a});
    }
  }
  return rows;
}
const sumMap = (rows, f) => { const m = {}; for (const r of rows) { const o = m[r.cur] = m[r.cur] || {p: 0, a: 0}; o.p += r.p || 0; o.a += r.a || 0; } return m; };
const fmtMap = (m, k) => { const e = Object.entries(m).filter(([, v]) => v[k]); return e.length ? e.map(([c, v]) => money(Math.round(v[k] * 100) / 100, c)).join(' + ') : '–'; };
function dayBudget(d) {
  const rows = costRows().filter(r => r.date === d), items = rows.filter(r => !r.allow), al = rows.filter(r => r.allow);
  const day = (S.user.days || {})[d] || {}, a = dayAllow(d);
  const any = rows.some(r => r.p != null || r.a != null);
  const line = any ? `Planned <b>${esc(fmtMap(sumMap(rows), 'p'))}</b> · Actual <b>${esc(fmtMap(sumMap(rows), 'a'))}</b>` : '<span class="src" style="margin:0">No costs entered for this day.</span>';
  const brk = any && items.length && al.length ? `<p class="src" style="margin:4px 0 0">Planned: activities ${esc(fmtMap(sumMap(items), 'p'))} · allowances ${esc(fmtMap(sumMap(al), 'p'))}</p>` : '';
  return `<div class="sec" id="dbud"><h4>Day budget</h4><div>${line}</div>${brk}
    <details style="margin-top:8px" ${S.dbOpen === d ? 'open' : ''}><summary style="cursor:pointer;color:var(--accent,#0a6);font-weight:600;min-height:32px">Allowances &amp; spending</summary>
    <div class="bgrid cur"><span></span><b>Allowance</b><b>Spent</b><b>Currency</b>
    ${ALLOW.map(([k, nm]) => { const r = a[k], ph = r.dp == null ? '0' : (r.cur === (cfgB().cur || a.cur) ? '' : ({EUR: '€', GBP: '£', USD: '$'}[cfgB().cur] || '')) + r.dp; return `<label for="b-p-${k}">${nm}</label><input id="b-p-${k}" inputmode="decimal" autocomplete="off" placeholder="${esc(ph)}" value="${r.own ? r.p : ''}" aria-label="${nm} allowance"><input id="b-a-${k}" inputmode="decimal" autocomplete="off" placeholder="0" value="${r.a ?? ''}" aria-label="${nm} spent"><select id="b-c-${k}" aria-label="${nm} currency">${[...new Set([...CURS, 'SGD', r.cur])].map(c => `<option ${c === r.cur ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>`; }).join('')}</div>
    <p class="src" style="margin:10px 0 8px">Each row's currency applies to the amounts you type in it. Leave an allowance empty to use the trip default (set on the Trip costs page). Spent is what you actually spend during the day.</p>
    <button class="btn pri" id="b-save" type="button">Save day budget</button></details></div>`;
}
function bindDayBudget(d) {
  const sv = $('#b-save'); if (!sv) return;
  sv.addEventListener('click', () => {
    const p = {}, a = {}, c = {}; let bad = false; const now = dayAllow(d), tripCur = cfgB().cur || now.cur;
    for (const [k] of ALLOW) { const pv = $('#b-p-' + k).value, av = $('#b-a-' + k).value; const x = amt(pv), y = amt(av); if ((pv.trim() && x == null) || (av.trim() && y == null)) bad = true; if (x != null) p[k] = x; if (y != null) a[k] = y; const rc = $('#b-c-' + k).value; if (x != null || y != null || rc !== tripCur) c[k] = rc; }
    if (bad) { toast('Enter amounts as numbers, e.g. 12.50'); return; }
    const empty = !Object.keys(p).length && !Object.keys(a).length && !Object.keys(c).length;
    setRec('day:' + d, empty ? null : {cur: now.cur, c, p, a}); S.dbOpen = d; commit(); renderDay(d); toast('Day budget saved');
  });
}
function renderCosts() {
  clearMaps();
  const rows = costRows(), cfg = cfgB(), [start, end] = tripRange(), n = dayDiff(start, end) + 1;
  const curs = [...new Set(rows.map(r => r.cur))], rep = cfg.rep && /^[A-Z]{3}$/.test(cfg.rep) ? cfg.rep : '', rates = cfg.rates || {};
  const canConv = rep && curs.every(c => c === rep || rates[c] > 0);
  const tbl = (title, rs, conv) => {
    const by = {}; for (const r of rs) { const o = by[r.cat] = by[r.cat] || {p: 0, a: 0}; const f = conv ? (r.cur === rep ? 1 : rates[r.cur]) : 1; o.p += (r.p || 0) * f; o.a += (r.a || 0) * f; }
    const cur = conv ? rep : rs[0].cur; let tp = 0, ta = 0;
    const body = Object.keys(COST_CATS).filter(k => by[k] && (by[k].p || by[k].a)).map(k => { tp += by[k].p; ta += by[k].a; return `<tr><td>${COST_CATS[k]}</td><td>${esc(money(Math.round(by[k].p * 100) / 100, cur))}</td><td>${esc(money(Math.round(by[k].a * 100) / 100, cur))}</td><td>${esc(money(Math.round((by[k].p - by[k].a) * 100) / 100, cur))}</td></tr>`; }).join('');
    return `<div class="sec"><h4>${esc(title)}</h4><table class="ctab"><thead><tr><th></th><th>Planned</th><th>Actual</th><th>Left</th></tr></thead><tbody>${body}</tbody><tfoot><tr><td>Total</td><td>${esc(money(Math.round(tp * 100) / 100, cur))}</td><td>${esc(money(Math.round(ta * 100) / 100, cur))}</td><td>${esc(money(Math.round((tp - ta) * 100) / 100, cur))}</td></tr></tfoot></table></div>`;
  };
  const tables = !rows.some(r => r.p != null || r.a != null) ? '<div class="sec"><p style="margin:0">No costs entered yet. Open any activity and add a planned or actual cost, or set a daily allowance below.</p></div>'
    : (canConv && curs.length > 0 ? tbl(`Whole trip in ${rep}`, rows, true) : '') + curs.map(c => tbl(curs.length > 1 || !canConv ? `Whole trip · ${c}` : `Original currency · ${c}`, rows.filter(r => r.cur === c), false)).join('');
  const dd = cfg.daily || {}, dcur = cfg.cur || S.prefs.lastCur || 'EUR';
  view().innerHTML = header('Trip costs', 'Planned and actual spending', '#') + `<div class="wrap">${tables}
    <p class="src" style="margin:-4px 2px 12px">“Left” is planned minus actual. Stays count on the check-in day; daily allowances count for every day of the trip (${n} days).</p>
    <div class="sec"><h4>Default daily allowance</h4><p class="src" style="margin:0 0 8px">Applied to every day unless you set a different one on that day's page.</p>
      <div class="bgrid"><span></span><b>Per day</b><span></span>${ALLOW.map(([k, nm]) => `<label for="d-${k}">${nm}</label><input id="d-${k}" inputmode="decimal" autocomplete="off" placeholder="0" value="${dd[k] ?? ''}"><span></span>`).join('')}</div>
      <div class="f" style="display:grid;gap:4px;margin:10px 0"><label for="d-cur">Currency</label><input id="d-cur" list="curs" maxlength="3" autocapitalize="characters" value="${esc(dcur)}"></div>${curList()}
      <button class="btn pri" id="d-save" type="button">Save allowance</button></div>
    <div class="sec"><h4>Show everything in one currency</h4><p class="src" style="margin:0 0 8px">Optional. Enter your own exchange rates, then the totals are also shown in one currency.</p>
      <div class="f" style="display:grid;gap:4px;margin-bottom:10px"><label for="r-rep">Total currency</label><input id="r-rep" list="curs" maxlength="3" autocapitalize="characters" value="${esc(rep)}" placeholder="e.g. NZD"></div>
      <div id="r-rates"></div><button class="btn pri" id="r-save" type="button">Save currency settings</button></div>
    <div class="links"><button class="btn" id="csv" type="button">Copy as CSV</button></div></div>`;
  const drawRates = () => {
    const repv = normCur($('#r-rep').value, ''), need = curs.filter(c => c !== repv);
    $('#r-rates').innerHTML = repv && need.length ? need.map(c => `<div class="f" style="display:grid;gap:4px;margin-bottom:10px"><label for="r-${c}">1 ${c} = ? ${repv}</label><input id="r-${c}" inputmode="decimal" autocomplete="off" value="${rates[c] ?? ''}"></div>`).join('') : (repv ? '' : '<p class="src">Enter a currency to convert to.</p>');
  };
  drawRates(); $('#r-rep').addEventListener('input', drawRates);
  $('#d-save').addEventListener('click', () => {
    const daily = {}; let bad = false;
    for (const [k] of ALLOW) { const v = $('#d-' + k).value, x = amt(v); if (v.trim() && x == null) bad = true; if (x != null) daily[k] = x; }
    if (bad) { toast('Enter amounts as numbers, e.g. 30'); return; }
    const cur = normCur($('#d-cur').value, dcur); S.prefs.lastCur = cur; savePrefs();
    setRec('cfg:budget', {...cfgB(), daily, cur}); commit(); renderCosts(); toast('Allowance saved');
  });
  $('#r-save').addEventListener('click', () => {
    const repv = normCur($('#r-rep').value, ''), r = {};
    for (const c of curs) { if (c === repv) continue; const el = $('#r-' + c); const x = el ? parseFloat(el.value) : NaN; if (isFinite(x) && x > 0) r[c] = x; }
    setRec('cfg:budget', {...cfgB(), rep: repv, rates: r}); commit(); renderCosts(); toast('Saved');
  });
  $('#csv').addEventListener('click', async () => {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = ['Date,Item,Type,Currency,Planned,Actual', ...rows.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0).map(r => [r.date, q(r.label), q(COST_CATS[r.cat]), r.cur, r.p ?? '', r.a ?? ''].join(','))].join('\n');
    try { await navigator.clipboard.writeText(csv); toast('Copied – paste into a spreadsheet'); } catch { toast('Could not copy'); }
  });
  window.scrollTo(0, 0);
}

/* ---------- day plan text <-> map stops ---------- */
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const GENERIC = new Set('the of de la le les di del della dei des and st ste saint sainte san santa santo square street museum musee museo museu gallery galleria hill park market mercato mercat basilica cathedral church chiesa palace palazzo palais piazza place plaza placa rue via viale gardens garden jardin bridge ponte pont tower torre temple ancient roman national old new city centre center quarter area walk tour'.split(' '));
const sigWords = s => norm(String(s || '').replace(/\(.*?\)/g, '')).split(' ').filter(w => w.length > 2 && !GENERIC.has(w));
function nameIn(name, text) {
  const t = ' ' + norm(text) + ' ', n = norm(String(name || '').replace(/\(.*?\)/g, ''));
  if (n && t.includes(' ' + n + ' ')) return true;
  const w = sigWords(name); if (!w.length) return false;
  return w.filter(x => t.includes(' ' + x + ' ')).length >= Math.ceil(w.length / 2);
}
const overlap = (a, b) => { const B = ' ' + norm(b) + ' '; return sigWords(a).some(w => B.includes(' ' + w + ' ')); };
function planSegments(text) {
  return String(text || '').replace(/\(([^)]*)\)/g, ', $1, ').split(/[,;.\n]|\s&\s|\s\+\s|\band\b|\bthen\b|\bor\b/i)
    .map(x => x.replace(/^\s*((early|late)\s+)?(morning|afternoon|evening|night|lunch|dinner|breakfast|later|afternoon\/evening|day trip)\s*(to\s+)?:?\s*/i, '')
      .replace(/^\s*(optional|maybe|possibly)\s+/i, '')
      .replace(/^\s*(wander|walk|stroll|visit|explore|cross|go|head|return|take|see|ride|climb|lunch|dinner|coffee)\b(\s+(the\s+streets\s+)?(around|along|through|up|down|to|in|at|over|into|on))*(\s+the)?\s+/i, '')
      .replace(/\b(for lunch|for dinner|after dark|for sunset)\b/gi, '').replace(/\s+/g, ' ').trim())
    .filter(x => x.length > 2 && sigWords(x).length);
}
const hashStr = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
async function resolveStop(seg, date) {
  const list = await suggestPlaces(seg, date);
  const hit = list.find(p => p.wiki && overlap(seg, p.name)) || list.find(p => overlap(seg, p.name));
  return hit ? {name: seg.charAt(0).toUpperCase() + seg.slice(1), lat: hit.lat, lon: hit.lon, wiki: hit.wiki || null, addr: hit.src.includes('OpenStreetMap') ? hit.addr : ''} : null;
}
let resolving = false;
async function resolvePlan(id) {
  const e = S.user.edits[id], plan = byId(id);
  if (!plan || !e || typeof e.text !== 'string' || e.stopsText === e.text) return false;
  const base = ((normalise(S.base).find(x => x.id === id) || {}).stops || []).map((st, k) => ({...st, k}));
  const keep = base.filter(st => nameIn(st.name, e.text));
  const prev = (e.stops || []).filter(st => st.k >= 1000 && nameIn(st.name, e.text));
  const found = [...keep, ...prev]; let complete = true;
  const booked = ITEMS.filter(x => x.date === plan.date && x.type !== 'plan' && !JOURNEY.has(x.type) && x.type !== 'stay' && !looseStop(x)).map(x => titleOf(x));
  for (const seg of planSegments(e.text)) {
    if (found.some(st => nameIn(st.name, seg) || nameIn(seg, st.name))) continue;
    if (booked.some(b => nameIn(b, seg) || nameIn(seg, b))) continue;
    if (!navigator.onLine) { complete = false; break; }
    const r = await resolveStop(seg, plan.date).catch(() => { complete = false; return null; });
    if (r) found.push({...r, k: 1000 + hashStr(norm(seg)) % 1e6});
    await new Promise(z => setTimeout(z, 1100));
  }
  const T = ' ' + norm(e.text) + ' ', pos = st => { const w = [norm(st.name), ...sigWords(st.name)].map(x => T.indexOf(' ' + x + ' ')).filter(x => x >= 0); return w.length ? Math.min(...w) : 1e9; };
  found.sort((a, b) => pos(a) - pos(b));
  const cur = S.user.edits[id] || {};
  if (JSON.stringify(cur.stops || null) === JSON.stringify(found) && (!complete || cur.stopsText === e.text)) return false;
  setRec('edit:' + id, {...cur, stops: found, ...(complete ? {stopsText: e.text} : {})}); commit(); return true;
}
async function resolveAll() {
  if (resolving || !S.base) return; resolving = true; let ch = false;
  try { for (const p of ITEMS.filter(x => x.type === 'plan' && S.user.edits[x.id] && typeof S.user.edits[x.id].text === 'string')) if (await resolvePlan(p.id)) ch = true; }
  finally { resolving = false; }
  if (ch && !/^#(add|edit)/.test(location.hash)) { const y = window.scrollY; route(); requestAnimationFrame(() => window.scrollTo(0, y)); }
}
async function wikiGuess(i, p) {
  if (p.wiki) return p.wiki;
  if (!(i.type === 'sight' || i.type === 'event') || !i.user) return null;
  const nm = p.name || i.title, key = norm(nm) + '|' + i.date.slice(0, 7);
  if (key in S.cache.wq) return S.cache.wq[key];
  if (!navigator.onLine) return null;
  const list = await suggestPlaces(nm, i.date);
  const hit = list.find(x => x.wiki && (!hasLL(p) || hav(x, p) < 3) && overlap(nm, x.name));
  S.cache.wq[key] = hit ? hit.wiki : null; saveCache(); return S.cache.wq[key];
}
async function splitItem(i) {
  const parts = planSegments(i.title); if (parts.length < 2) return;
  toast('Splitting and finding each place…');
  const ids = [];
  for (const part of parts) {
    const id = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const r = navigator.onLine ? await resolveStop(part, i.date).catch(() => null) : null;
    setRec('added:' + id, {id, type: 'sight', date: i.date, time: '', endDate: i.date, endTime: '', user: true, title: part.charAt(0).toUpperCase() + part.slice(1),
      place: r ? {name: part, addr: r.addr || '', lat: r.lat, lon: r.lon, ...(r.wiki ? {wiki: r.wiki} : {})} : {name: part, addr: ''}});
    ids.push(id); if (navigator.onLine) await new Promise(z => setTimeout(z, 1100));
  }
  for (const l of linksOf(i.id)) setRec('link:' + l.id, {...l, itemId: ids[0]});
  for (const f of filesOf(i.id)) setRec('file:' + f.id, {...f, itemId: ids[0]});
  setRec('added:' + i.id, null); commit(); S.lastDay = i.date; location.hash = '#day-' + i.date;
}

/* ---------- add / edit ---------- */
function delItem(id) {
  if (live('added:' + id)) { setRec('added:' + id, null); for (const f of filesOf(id)) removeFile(id, f.id, true); for (const l of linksOf(id)) setRec('link:' + l.id, null); }
  else setRec('hidden:' + id, true);
  if (/^p-\d{4}-\d{2}-\d{2}-\d+$/.test(id)) setRec('hidden:' + id, true);
  if (S.rec['edit:' + id]) setRec('edit:' + id, null);
  commit(); toast('Deleted');
}
function renderForm(id, date) {
  clearMaps();
  const it = id ? findAny(id) : null;
  if (id && !it) { location.hash = ''; return; }
  if (it && it.type === 'plan') return renderPlanForm(it);
  let pinned = null;
  const v = it || {type: 'sight', date: date || S.lastDay || tripRange()[0]};
  const pl = v.place || {}, fr = v.from || {}, to = v.to || {};
  const radio = Object.keys(TYPES).map(k => `<label class="${tcls(k)}"><input type="radio" name="type" value="${k}" ${v.type === k ? 'checked' : ''}><span><i></i>${TYPES[k]}</span></label>`).join('');
  const f = (n, l, val = '', t = 'text', extra = '') => `<div class="f"><label for="f-${n}">${l}</label><input id="f-${n}" name="${n}" type="${t}" value="${esc(val)}" ${extra}></div>`;
  view().innerHTML = header(it ? 'Edit' : 'Add to the plans', it ? esc(titleOf(it)) : 'Travel, a stay, sightseeing or anything else', it ? '#act-' + encodeURIComponent(id) : (date ? '#day-' + date : '#')) + `<form class="wrap" id="frm" novalidate>
    <div class="f"><label>Type</label><div class="types">${radio}</div></div>
    <div id="g-j">${f('number', 'Flight / train / bus number', v.number)}
      <div class="two">${f('fromName', 'From', fr.code || fr.name)}${f('toName', 'To', to.code || to.name)}</div>
      ${f('fromAddr', 'Departure address or station', fr.addr || (fr.code ? '' : ''), 'text', 'placeholder="e.g. Gare de Lyon, Paris"')}${f('toAddr', 'Arrival address or station', to.addr || '', 'text', 'placeholder="e.g. Milano Centrale"')}</div>
    <div id="g-p">${f('title', 'Name', it && !JOURNEY.has(it.type) ? (it.title || pl.name) : '', 'text', 'placeholder="e.g. Hotel name, museum, restaurant"')}
      ${f('addr', 'Address', pl.addr || '', 'text', 'placeholder="Street, city"')}
      <div id="sugbox" style="margin:-6px 0 10px"></div>
      <div style="margin:-4px 0 12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center"><button class="btn sm" type="button" id="here">${IC.loc}Use where I am now</button> <button class="btn sm" type="button" id="findloc">${IC.sight}Find location</button> <span class="src" id="heremsg">${hasLL(pl) && !pl.addr ? 'Currently on the map at the place’s own position – type an address to move it.' : ''}</span></div></div>
    <div class="two">${f('date', '<span id="l-date">Date</span>', v.date, 'date', 'required')}${f('time', '<span id="l-time">Time</span>', v.time || '', 'time')}</div>
    <div class="two">${f('endDate', '<span id="l-edate">End date</span>', v.endDate && v.endDate !== v.date ? v.endDate : (v.endDate || ''), 'date')}${f('endTime', '<span id="l-etime">End time</span>', v.endTime || '', 'time')}</div>
    ${it ? '<p class="src" style="margin:-4px 0 12px">Change the date to move this on the calendar – the end, arrival or check-out date moves with it.</p>' : ''}
    ${f('tz', 'Time zone (optional)', v.tz || '', 'text', 'placeholder="e.g. GMT+1"')}
    <div class="two">${f('conf', 'Confirmation', v.conf || '')}${f('phone', 'Phone', v.phone || '', 'tel')}</div>
    ${f('website', 'Website', v.website || '', 'url', 'placeholder="https://"')}
    <div class="f"><label for="f-notes">Notes</label><textarea id="f-notes" name="notes">${esc(v.notes || '')}</textarea></div>
    <div class="err" id="ferr" style="color:#c0262d"></div>
    <div class="links"><button class="btn pri" type="submit" style="flex:1">Save</button>${it ? '' : ''}</div></form>`;
  const sync = () => { const t = $('input[name=type]:checked').value, J = JOURNEY.has(t);
    $('#g-j').classList.toggle('hidden', !J); $('#g-p').classList.toggle('hidden', J);
    $('#l-date').textContent = t === 'stay' ? 'Check-in date' : J ? 'Departure date' : 'Date';
    $('#l-time').textContent = t === 'stay' ? 'Check-in time' : J ? 'Departs' : 'Starts';
    $('#l-edate').textContent = t === 'stay' ? 'Check-out date' : J ? 'Arrival date' : 'End date (optional)';
    $('#l-etime').textContent = t === 'stay' ? 'Check-out time' : J ? 'Arrives' : 'Ends'; };
  $$('input[name=type]').forEach(r => r.addEventListener('change', sync)); sync();
  let lastD = $('#f-date').value;
  $('#f-date').addEventListener('change', () => { const nd = $('#f-date').value, ed = $('#f-endDate');
    if (nd && lastD && ed.value) ed.value = addDays(ed.value, dayDiff(lastD, nd)); if (nd) lastD = nd; });
  $('#f-addr').addEventListener('input', () => { pinned = null; $('#heremsg').textContent = ''; });
  let sugList = [], sugTimer = null, asked = false;
  const needsLoc = () => !JOURNEY.has($('input[name=type]:checked').value) && !$('#f-addr').value.trim() && !pinned && !(it && hasLL(it.place) && $('#f-title').value === (it.title || pl.name));
  const showSug = async force => {
    const box = $('#sugbox'), q = $('#f-title').value.trim();
    if (!force && !needsLoc()) { box.innerHTML = ''; return []; }
    if (q.length < 3) { if (force) box.innerHTML = '<p class="src" style="margin:4px 0 0">Type the place’s name first.</p>'; return []; }
    if (!navigator.onLine) { box.innerHTML = '<p class="src" style="margin:4px 0 0">Location suggestions need a connection – you can add the address later.</p>'; return []; }
    box.innerHTML = '<p class="src" style="margin:4px 0 0">Looking up locations…</p>';
    const d = $('#f-date').value || v.date; sugList = await suggestPlaces(q, d);
    if (q !== $('#f-title').value.trim()) return sugList;
    box.innerHTML = sugHTML(sugList, cityOnDate(d));
    $$('[data-sug]', box).forEach(b => b.addEventListener('click', () => {
      const p = sugList[+b.dataset.sug]; pinned = {lat: p.lat, lon: p.lon, wiki: p.wiki};
      $('#f-addr').value = p.addr || p.name; box.innerHTML = ''; $('#heremsg').textContent = `Location set: ${p.name}`; $('#ferr').textContent = '';
    }));
    return sugList;
  };
  $('#f-title').addEventListener('input', () => { clearTimeout(sugTimer); asked = false; sugTimer = setTimeout(() => showSug(false), 700); });
  $('#findloc').addEventListener('click', () => showSug(true));
  if (it && !JOURNEY.has(it.type) && !hasLL(it.place)) showSug(false);
  $('#here').addEventListener('click', async () => {
    $('#heremsg').textContent = 'Finding you…'; await locate(true);
    if (!S.pos) { $('#heremsg').textContent = 'Location unavailable – allow location for this app in Settings.'; return; }
    pinned = {lat: S.pos.lat, lon: S.pos.lon}; let addr = `${pinned.lat.toFixed(5)}, ${pinned.lon.toFixed(5)}`;
    try { const j = await getJSON(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pinned.lat}&lon=${pinned.lon}`, {headers: {'Accept-Language': 'en'}});
      if (j.display_name) addr = j.display_name.split(', ').slice(0, 5).join(', '); } catch {}
    $('#f-addr').value = addr; $('#heremsg').textContent = 'Pinned to where you are now.';
  });
  $('#frm').addEventListener('submit', async e => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target).entries()); const t = fd.type, J = JOURNEY.has(t);
    if (!fd.date) { $('#ferr').textContent = 'Please choose a date.'; return; }
    if (J && !(fd.fromName && fd.toName)) { $('#ferr').textContent = 'Please fill in From and To.'; return; }
    if (!J && !fd.title) { $('#ferr').textContent = 'Please give it a name.'; return; }
    if (t === 'stay' && (!fd.endDate || fd.endDate <= fd.date)) { $('#ferr').textContent = 'Check-out date must be after check-in.'; return; }
    if (fd.endDate && fd.endDate < fd.date) { $('#ferr').textContent = J ? 'Arrival date is before the departure date.' : 'End date is before the start date.'; return; }
    if (!J && needsLoc() && navigator.onLine && !asked) {
      asked = true; const l = await showSug(false);
      if (l.length) { $('#ferr').textContent = 'No location yet – pick a suggestion above, or tap Save again to save without one.'; $('#sugbox').scrollIntoView({block: 'center'}); return; }
    }
    $('#ferr').textContent = navigator.onLine ? 'Saving and finding the location…' : 'Saving…';
    const n = {id: it ? it.id : 'u' + Date.now().toString(36), type: t, date: fd.date, time: fd.time, endDate: fd.endDate || fd.date, endTime: fd.endTime, tz: fd.tz,
      conf: fd.conf, phone: fd.phone, website: fd.website, notes: fd.notes, details: it ? it.details : undefined, terminal: it ? it.terminal : undefined, airline: it ? it.airline : undefined, operator: it ? it.operator : undefined, user: true};
    const pinRef = pinned ? {...pinned, addr: fd.addr} : null;
    const loc = async (name, addr, old, usePin) => {
      const pin = usePin ? pinRef : null;
      const o = {...(old || {})};
      const isCode = /^[A-Z]{3}$/.test(name.trim());
      o.code = isCode ? name.trim() : (o.code && o.code === name ? o.code : undefined);
      o.name = isCode && o.name && o.code === name.trim() ? o.name : name; o.addr = addr;
      const changed = !old || (old.addr || '') !== addr || (old.code || old.name || '') !== name;
      if ((old && (old.code || old.name || '') !== name) || !old) { delete o.wiki; delete o.osm; }
      if (pin && addr === pin.addr) { o.lat = pin.lat; o.lon = pin.lon; if (pin.wiki) o.wiki = pin.wiki; return o; }
      if (!addr && usePin && changed) { const c = cityOnDate(fd.date); const g = await geocode(c ? `${name}, ${c.name}` : name); if (g && (!c || hav(g, c) < 60)) { o.lat = g.lat; o.lon = g.lon; } else { delete o.lat; delete o.lon; } return o; }
      if (changed || !hasLL(old)) { const g = await geocode(addr || (isCode ? name + ' airport' : name)); if (g) { o.lat = g.lat; o.lon = g.lon; } else if (changed) { delete o.lat; delete o.lon; } }
      return o;
    };
    if (J) { n.number = fd.number; n.from = await loc(fd.fromName, fd.fromAddr, it && it.from); n.to = await loc(fd.toName, fd.toAddr, it && it.to); }
    else {
      n.title = fd.title; n.place = await loc(fd.title, fd.addr, it && it.place, true);
      const moved = it && it.place && (!hasLL(n.place) || n.place.lat !== it.place.lat || n.place.lon !== it.place.lon);
      if (it && it.city && !moved) n.city = it.city;
    }
    const lost = [n.place, n.from, n.to].some(p => p && (p.addr || '') && !hasLL(p));
    Object.keys(n).forEach(k => n[k] === undefined && delete n[k]);
    if (!it || live('added:' + it.id) || it.stop) {
      // a plan stop that's edited becomes its own activity (same id, so its tickets & documents stay attached)
      if (it && it.stop) setRec('detached:' + it.id, true);
      setRec('added:' + n.id, n);
    } else setRec('edit:' + n.id, n);
    commit(); S.lastDay = n.date;
    toast(it && it.date !== n.date ? `Moved to ${fmtD(n.date)}` : lost ? 'Saved – couldn’t find that address on the map' : 'Saved');
    location.hash = '#act-' + encodeURIComponent(n.id);
  });
}
function renderPlanForm(it) {
  view().innerHTML = header('Edit day plan', esc(fmtDL(it.date)), '#day-' + it.date) + `<form class="wrap" id="pf">
    <div class="two"><div class="f"><label for="pd1">Date</label><input id="pd1" name="date" type="date" value="${esc(it.date)}" required></div>
    <div class="f"><label for="pc1">City</label><input id="pc1" name="city" value="${esc(it.city || '')}"></div></div>
    <p class="src" style="margin:-4px 0 12px">Changing the date moves the whole plan and its stops. To move one stop, open it and tap Edit.</p>
    <div class="f"><label for="pt1">Plan</label><textarea id="pt1" name="text" style="min-height:160px">${esc(it.text || '')}</textarea></div>
    <p class="src">Separate places with commas. Places named in the plan are found and put on the map as stops; places you remove from the text are taken off the map.</p>
    <div class="links"><button class="btn pri" type="submit" style="flex:1">Save</button></div></form>`;
  $('#pf').addEventListener('submit', e => { e.preventDefault(); const fd = Object.fromEntries(new FormData(e.target).entries());
    if (fd.date !== it.date && ITEMS.some(x => x.type === 'plan' && x.date === fd.date && x.id !== it.id)) { toast(`${fmtD(fd.date)} already has a day plan – move single stops instead`); return; }
    setRec('edit:' + it.id, {...(S.user.edits[it.id] || {}), city: fd.city, text: fd.text, date: fd.date || it.date}); commit();
    S.lastDay = fd.date; toast(fd.date !== it.date ? `Moved to ${fmtD(fd.date)}` : navigator.onLine ? 'Saved – updating the map stops…' : 'Saved – map stops update when online'); location.hash = '#day-' + fd.date;
    resolvePlan(it.id).then(ch => { if (ch && location.hash.startsWith('#day-' + fd.date)) route(); }); });
}

/* ---------- tickets & documents ---------- */
IC.clip = P('M16.5 6v11.5a4 4 0 0 1-8 0V5a2.5 2.5 0 0 1 5 0v10.5a1 1 0 0 1-2 0V6H10v9.5a2.5 2.5 0 0 0 5 0V5a4 4 0 0 0-8 0v12.5a5.5 5.5 0 0 0 11 0V6z');
IC.link = P('M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4a5 5 0 0 0 0-10z');
IC.doc = P('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm-1 7V3.5L18.5 9z');
IC.img = P('M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5z');
const DB = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('trip-docs', 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore('files', {keyPath: 'id'}); s.createIndex('item', 'itemId'); };
    r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
  }));
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  const st = async mode => (await open()).transaction('files', mode).objectStore('files');
  return {put: async f => req((await st('readwrite')).put(f)), get: async id => req((await st('readonly')).get(id)),
    del: async id => req((await st('readwrite')).delete(id)), all: async () => req((await st('readonly')).getAll()), keys: async () => req((await st('readonly')).getAllKeys())};
})();
// light index of stored files so lists render without reading the files themselves
const linksOf = id => (S.user.links[id] || []);
const filesOf = id => (S.fidx[id] || []);
const docCount = id => linksOf(id).length + filesOf(id).length;
const fmtSize = n => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
const docIcon = t => /^image\//.test(t) ? IC.img : IC.doc;
async function shrinkImage(file) {
  if (!/^image\/(jpeg|png|heic|heif|webp)/.test(file.type) || file.size < 1.5e6) return {buf: await file.arrayBuffer(), type: file.type || 'application/octet-stream'};
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88));
    return {buf: await blob.arrayBuffer(), type: 'image/jpeg'};
  } catch { return {buf: await file.arrayBuffer(), type: file.type}; }
}
async function addFiles(itemId, files) {
  let n = 0;
  for (const f of files) {
    if (f.size > 40e6) { toast(`${f.name} is over 40 MB – too big to store`); continue; }
    const {buf, type} = await shrinkImage(f);
    let name = f.name || 'Document'; if (type === 'image/jpeg' && !/\.jpe?g$/i.test(name)) name = name.replace(/\.\w+$/, '') + '.jpg';
    const rec = {id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), itemId, name, type, size: buf.byteLength, added: Date.now(), data: buf};
    try { await DB.put(rec); } catch { toast('Couldn’t save – the phone may be low on storage'); continue; }
    setRec('file:' + rec.id, {id: rec.id, itemId, name, type, size: rec.size}); queue('upq', rec.id);
    n++;
  }
  if (n) commit();
  if (n && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  return n;
}
async function removeFile(itemId, fid, noCommit) {
  setRec('file:' + fid, null); queue('delq', fid); unqueue('upq', fid);
  if (!noCommit) commit();
  try { await DB.del(fid); } catch {}
}
function addLink(itemId, title, url) { const id = 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); setRec('link:' + id, {id, itemId, title, url}); commit(); }
function removeLink(itemId, lid) { setRec('link:' + lid, null); commit(); }
let viewerURL = null;
async function openFile(fid) {
  let rec = await DB.get(fid).catch(() => null);
  if (!rec && navigator.onLine) { toast('Downloading…'); rec = await fetchDoc(fid).catch(() => null); }
  if (!rec) { toast(navigator.onLine ? 'That file isn’t available yet – it’s still uploading from the other phone' : 'Connect to the internet to download this file'); return; }
  const blob = new Blob([rec.data], {type: rec.type});
  if (viewerURL) URL.revokeObjectURL(viewerURL); viewerURL = URL.createObjectURL(blob);
  const isImg = /^image\//.test(rec.type), isPdf = rec.type === 'application/pdf';
  const v = document.createElement('div'); v.className = 'viewer'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', rec.name);
  v.innerHTML = `<div class="vbar"><button class="ib" id="vclose" aria-label="Close">${IC.back}</button><div class="vname">${esc(rec.name)}</div>
    <button class="ib" id="vshare">Share</button></div>
    <div class="vbody">${isImg ? `<img src="${viewerURL}" alt="${esc(rec.name)}">` : isPdf ? `<iframe src="${viewerURL}" title="${esc(rec.name)}"></iframe>` :
      `<div class="vmsg">${IC.doc}<p>This file type can’t be previewed here.</p><p>Tap Share to open it in another app (for example Wallet, Files or Mail).</p></div>`}</div>
    ${isPdf ? `<div class="vfoot"><a class="btn" href="${viewerURL}" target="_blank" rel="noopener">Open full screen</a></div>` : ''}`;
  document.body.append(v); document.body.style.overflow = 'hidden';
  const close = () => { v.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', esck); };
  const esck = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esck);
  $('#vclose', v).addEventListener('click', close);
  $('#vshare', v).addEventListener('click', async () => {
    const file = new File([blob], rec.name, {type: rec.type});
    try {
      if (navigator.canShare && navigator.canShare({files: [file]})) await navigator.share({files: [file], title: rec.name});
      else { const a = document.createElement('a'); a.href = viewerURL; a.download = rec.name; document.body.append(a); a.click(); a.remove(); }
    } catch {}
  });
  $('#vclose', v).focus();
}
function docsSection(id) {
  const ls = linksOf(id), fs = filesOf(id);
  const rows = ls.map(l => `<li class="doc"><a class="dl" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${IC.link}<span><b>${esc(l.title || l.url)}</b><small>${esc(l.url.replace(/^https?:\/\//, '').slice(0, 60))}</small></span></a>
      <button class="dx" data-dl="${esc(l.id)}" aria-label="Remove link ${esc(l.title || '')}">×</button></li>`)
    .concat(fs.map(f => `<li class="doc"><button class="dl" data-open="${esc(f.id)}">${docIcon(f.type)}<span><b>${esc(f.name)}</b><small>${esc(f.type === 'application/pdf' ? 'PDF' : (f.type.split('/')[1] || 'file').toUpperCase())} · ${fmtSize(f.size)} · saved on this phone</small></span></button>
      <button class="dx" data-df="${esc(f.id)}" aria-label="Remove ${esc(f.name)}">×</button></li>`)).join('');
  return `<div class="sec" id="docs"><h4>Tickets & documents</h4>
    ${rows ? `<ul class="docs">${rows}</ul>` : '<p class="src" style="margin:0 0 8px">Add e-tickets, boarding passes, booking confirmations, screenshots or links.</p>'}
    <div class="links"><label class="btn pri" for="docfile">${IC.clip}Add file or photo</label><input id="docfile" type="file" multiple accept="application/pdf,image/*,.pkpass,.doc,.docx,.txt,.html,.eml" class="vh">
    <button class="btn" id="doclink">${IC.link}Add link</button></div>
    <form id="linkform" class="hidden" style="margin-top:10px"><div class="f"><label for="lk-u">Link</label><input id="lk-u" type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://… or paste a link" required></div>
      <div class="f"><label for="lk-t">Name (optional)</label><input id="lk-t" placeholder="e.g. Booking confirmation"></div>
      <div class="links" style="margin-top:0"><button class="btn pri" type="submit">Save link</button><button class="btn" type="button" id="lkcancel">Cancel</button></div></form></div>`;
}
function bindDocs(id, rerender) {
  const box = $('#docs'); if (!box) return;
  $('#docfile').addEventListener('change', async e => {
    const files = [...e.target.files]; if (!files.length) return;
    toast('Saving…'); const n = await addFiles(id, files); if (n) toast(n === 1 ? 'Saved to this phone' : `${n} files saved`); rerender();
  });
  $('#doclink').addEventListener('click', () => { $('#linkform').classList.remove('hidden'); $('#lk-u').focus(); });
  $('#lkcancel').addEventListener('click', () => $('#linkform').classList.add('hidden'));
  $('#linkform').addEventListener('submit', e => {
    e.preventDefault(); let u = $('#lk-u').value.trim(); if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u;
    if (!safeUrl(u)) { toast('Enter a web link starting with https://'); return; }
    addLink(id, $('#lk-t').value.trim(), u); toast('Link saved'); rerender();
  });
  $$('[data-open]', box).forEach(b => b.addEventListener('click', () => openFile(b.dataset.open)));
  $$('[data-df]', box).forEach(b => b.addEventListener('click', async () => { if (!confirm('Remove this file from this phone?')) return; await removeFile(id, b.dataset.df); rerender(); }));
  $$('[data-dl]', box).forEach(b => b.addEventListener('click', () => { if (!confirm('Remove this link?')) return; removeLink(id, b.dataset.dl); rerender(); }));
}
function refreshDocs(id) { const box = $('#docs'); if (!box) return; box.outerHTML = docsSection(id); bindDocs(id, () => refreshDocs(id)); }
const docBadge = id => { const n = docCount(id); return n ? `<span class="badge">${IC.clip}${n}</span>` : ''; };
function renderDocs() {
  clearMaps();
  const ids = new Set([...Object.keys(S.user.links || {}), ...Object.keys(S.fidx)].filter(docCount));
  const groups = [...ids].map(id => ({id, i: findAny(id)})).filter(g => g.i).sort((a, b) => (a.i.date + (a.i.time || '')) < (b.i.date + (b.i.time || '')) ? -1 : 1);
  const body = groups.map(g => `<div class="sec ${tcls(g.i.type)}"><h4 style="color:var(--ink);font-size:15px"><a href="#act-${encodeURIComponent(g.id)}" style="text-decoration:none">${esc(fmtD(g.i.date))} · ${esc(titleOf(g.i))}</a></h4>
    <ul class="docs">${linksOf(g.id).map(l => `<li class="doc"><a class="dl" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener">${IC.link}<span><b>${esc(l.title || l.url)}</b></span></a></li>`).join('')}
    ${filesOf(g.id).map(f => `<li class="doc"><button class="dl" data-open="${esc(f.id)}">${docIcon(f.type)}<span><b>${esc(f.name)}</b><small>${fmtSize(f.size)}</small></span></button></li>`).join('')}</ul></div>`).join('');
  view().innerHTML = header('Tickets & documents', 'Everything you’ve attached, in trip order', '#') + `<div class="wrap">${body || `<div class="sec"><p style="margin:0">Nothing attached yet. Open any flight, stay or activity and use <b>Add file or photo</b> or <b>Add link</b> in its Tickets & documents section.</p></div>`}</div>`;
  window.scrollTo(0, 0);
  $$('[data-open]').forEach(b => b.addEventListener('click', () => openFile(b.dataset.open)));
}
// full backup (changes + documents) as a file another phone can import
const bufToB64 = buf => { const b = new Uint8Array(buf); let s = ''; for (let k = 0; k < b.length; k += 0x8000) s += String.fromCharCode.apply(null, b.subarray(k, k + 0x8000)); return btoa(s); };
const b64ToBuf = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
async function backupFile() {
  const files = (await DB.all().catch(() => [])).map(f => ({...f, data: bufToB64(f.data)}));
  const json = JSON.stringify({kind: 'trip-backup', v: 2, rec: S.rec, files});
  return new File([json], `trip-backup-${today()}.json`, {type: 'application/json'});
}
function mergeUser(o) {
  if (o.rec) { if (mergeRecs(o.rec)) { LS.set('dirty', Date.now()); rebuild(); shareSoon(); } return; }
  // older share codes / backups
  for (const x of o.added || []) if (!S.rec['added:' + x.id]) setRec('added:' + x.id, x);
  for (const [k, v] of Object.entries(o.edits || {})) setRec('edit:' + k, v);
  for (const k of o.hidden || []) setRec('hidden:' + k, true);
  for (const k of o.detached || []) setRec('detached:' + k, true);
  for (const [it, arr] of Object.entries(o.links || {})) for (const l of arr) if (!S.rec['link:' + l.id] && safeUrl(l.url)) setRec('link:' + l.id, {...l, itemId: it});
  commit();
}
async function importBackup(file) {
  const o = JSON.parse(await file.text()); if (o.kind !== 'trip-backup') throw new Error('not a backup');
  mergeUser(o.rec ? {rec: o.rec} : (o.user || {})); let n = 0;
  const have = new Set(await DB.keys().catch(() => []));
  for (const f of o.files || []) {
    if (have.has(f.id)) continue;
    await DB.put({...f, data: b64ToBuf(f.data)}); n++;
    if (!S.rec['file:' + f.id]) { setRec('file:' + f.id, {id: f.id, itemId: f.itemId, name: f.name, type: f.type, size: f.size}); queue('upq', f.id); }
  }
  commit(); return n;
}

/* ---------- sync between phones: encrypted with the trip passcode, stored on the app's GitHub repo (branch "sync") ---------- */
const REPO = 'mikey-havoc-builds/europe-trip', BR = 'sync';
const queue = (k, id) => { const q = LS.get(k, []); if (!q.includes(id)) { q.push(id); LS.set(k, q); } };
const unqueue = (k, id) => LS.set(k, LS.get(k, []).filter(x => x !== id));
S.tok = LS.get('tok', '');
S.sh = {busy: false, again: false, last: LS.get('shlast', 0), err: '', devices: LS.get('shdev', 0), timer: null, off: false};
async function gh(path, opt = {}, raw = false) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {...opt, cache: 'no-store', headers: {Authorization: 'Bearer ' + S.tok,
    Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? {'Content-Type': 'application/json'} : {})}});
  if (r.status === 404) return null;
  if (!r.ok) { const e = new Error('GitHub ' + r.status); e.status = r.status; throw e; }
  return raw ? r.arrayBuffer() : r.status === 204 ? true : r.json();
}
let SKEY = null;
async function syncKey(salt) {
  if (SKEY && SKEY.salt === salt && SKEY.pass === S.pass) return SKEY.key;
  const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(S.pass), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({name: 'PBKDF2', salt: new Uint8Array(b64ToBuf(salt)), iterations: 310000, hash: 'SHA-256'}, km, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
  SKEY = {salt, pass: S.pass, key}; return key;
}
async function seal(buf) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, SKEY.key, buf)); const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out.buffer; }
async function unseal(buf) { const b = new Uint8Array(buf); return crypto.subtle.decrypt({name: 'AES-GCM', iv: b.slice(0, 12)}, SKEY.key, b.slice(12)); }
const TE = new TextEncoder(), TD = new TextDecoder();
async function ensureToken() {
  // key.enc holds the sync token encrypted with the trip passcode, so any phone that has unlocked the trip can join automatically
  if (S.tok && LS.get('ssalt', '')) { await syncKey(LS.get('ssalt', '')); return true; }
  let kf = null;
  try { const r = await fetch(`https://raw.githubusercontent.com/${REPO}/${BR}/key.enc?v=${Date.now()}`, {cache: 'no-store'}); if (r.ok) kf = await r.json(); } catch {}
  if (!kf) return false;
  await syncKey(kf.salt);
  const t = JSON.parse(TD.decode(await unseal(b64ToBuf(kf.box))));
  S.tok = t.token; LS.set('tok', S.tok); LS.set('ssalt', kf.salt); return true;
}
async function connectSync(token) {
  S.tok = token.trim(); SKEY = null;
  if (!(await gh(''))) throw new Error('That token can’t see the europe-trip repository – check it was made for that repository.');
  const cur = await gh(`/contents/key.enc?ref=${BR}`);
  const salt = cur ? JSON.parse(TD.decode(b64ToBuf(cur.content.replace(/\s/g, '')))).salt : bufToB64(crypto.getRandomValues(new Uint8Array(16)).buffer);
  await syncKey(salt);
  const box = bufToB64(await seal(TE.encode(JSON.stringify({token: S.tok}))));
  try { await gh('/contents/key.enc', {method: 'PUT', body: JSON.stringify({message: 'Sync key', branch: BR, content: btoa(JSON.stringify({v: 1, salt, box})), ...(cur ? {sha: cur.sha} : {})})}); }
  catch (e) { S.tok = ''; throw new Error(e.status === 403 ? 'The token needs “Contents: Read and write” permission.' : 'GitHub refused the token (' + e.status + ').'); }
  LS.set('tok', S.tok); LS.set('ssalt', salt); LS.set('dirty', Date.now());
  for (const k of Object.keys(S.rec)) if (k.startsWith('file:') && live(k)) queue('upq', k.slice(5));
}
async function fetchDoc(fid) {
  if (!navigator.onLine || !(await ensureToken())) return null;
  const buf = await gh(`/contents/files/${fid}.enc?ref=${BR}`, {}, true); if (!buf) return null;
  const r = S.rec['file:' + fid]; const rec = {...(r && r.v || {id: fid}), added: r ? r.t : Date.now(), data: await unseal(buf)};
  await DB.put(rec); return rec;
}
function shareSoon(ms = 1500) { clearTimeout(S.sh.timer); S.sh.timer = setTimeout(() => shareSync(), ms); }
async function shareSync() {
  if (!S.base || !navigator.onLine) { shStatus(); return; }
  if (S.sh.busy) { S.sh.again = true; return; }
  S.sh.busy = true; S.sh.err = ''; shStatus();
  let changed = false;
  try {
    if (!(await ensureToken())) { S.sh.off = true; return; }
    S.sh.off = false;
    const seen = LS.get('seen', {});
    const list = ((await gh(`/contents/devices?ref=${BR}`)) || []).filter(f => f.name.endsWith('.enc'));
    const mine = list.find(f => f.name === S.dev + '.enc');
    for (const f of list) {
      if (f === mine || seen[f.name] === f.sha) continue;
      try { const o = JSON.parse(TD.decode(await unseal(await gh(`/contents/devices/${f.name}?ref=${BR}`, {}, true)))); if (mergeRecs(o.rec)) changed = true; seen[f.name] = f.sha; }
      catch (e) { console.warn('sync: could not read', f.name, e); }
    }
    LS.set('seen', seen); S.sh.devices = list.length + (mine ? 0 : 1); LS.set('shdev', S.sh.devices);
    // documents: upload new ones, remove deleted ones, download ones from other phones
    for (const fid of LS.get('upq', [])) {
      const f = live('file:' + fid) ? await DB.get(fid).catch(() => null) : null;
      if (f) { try { await gh(`/contents/files/${fid}.enc`, {method: 'PUT', body: JSON.stringify({message: 'Add document', branch: BR, content: bufToB64(await seal(f.data))})}); } catch (e) { if (e.status !== 422) throw e; } }
      unqueue('upq', fid);
    }
    for (const fid of LS.get('delq', [])) {
      const m = await gh(`/contents/files/${fid}.enc?ref=${BR}`);
      if (m) await gh(`/contents/files/${fid}.enc`, {method: 'DELETE', body: JSON.stringify({message: 'Remove document', branch: BR, sha: m.sha})});
      unqueue('delq', fid);
    }
    const dirty = LS.get('dirty', 0);
    if (dirty) {
      const content = bufToB64(await seal(TE.encode(JSON.stringify({rec: S.rec, ts: Date.now()}))));
      const put = sha => gh(`/contents/devices/${S.dev}.enc`, {method: 'PUT', body: JSON.stringify({message: 'Update plans', branch: BR, content, ...(sha ? {sha} : {})})});
      try { await put(mine && mine.sha); } catch (e) { if (e.status !== 409 && e.status !== 422) throw e; const m = await gh(`/contents/devices/${S.dev}.enc?ref=${BR}`); await put(m && m.sha); }
      if (LS.get('dirty', 0) === dirty) LS.set('dirty', 0); else S.sh.again = true;
    }
    const have = new Set(await DB.keys().catch(() => []));
    for (const [k, r] of Object.entries(S.rec)) {
      if (!k.startsWith('file:')) continue; const fid = k.slice(5);
      if (live(k) && !have.has(fid)) { try { await fetchDoc(fid); changed = true; } catch (e) { console.warn('sync: download', fid, e); } }
      else if (!live(k) && have.has(fid)) await DB.del(fid).catch(() => {});
    }
    S.sh.last = Date.now(); LS.set('shlast', S.sh.last);
  } catch (e) {
    console.warn('sync', e);
    if (e.status === 401) { S.tok = ''; LS.del('tok'); }
    S.sh.err = e.status === 401 || e.status === 403 ? 'The sync token was refused – reconnect it in Settings.' : 'Couldn’t reach the sync server – will retry.';
  } finally {
    S.sh.busy = false; shStatus();
    if (changed) { refreshView(); setTimeout(resolveAll, 1500); }
    if (S.sh.again) { S.sh.again = false; shareSoon(800); }
  }
}
function refreshView() {
  rebuild();
  if (/^#(add|edit)/.test(location.hash) || document.querySelector('.viewer')) { toast('Plans updated from another phone'); return; }
  const y = window.scrollY; route(); requestAnimationFrame(() => window.scrollTo(0, y)); toast('Plans updated from another phone');
}
const shText = () => !S.tok && S.sh.off ? 'Sync not set up' : S.sh.busy ? 'Syncing…' : S.sh.err ? S.sh.err : S.sh.last ? `Synced ${ago(S.sh.last)}` : navigator.onLine ? 'Connecting…' : 'Offline – changes will sync later';
function shStatus() { const a = $('#syncline'); if (a) a.textContent = syncText(); const b = $('#shline'); if (b) b.textContent = shText() + (S.sh.devices > 1 ? ` · ${S.sh.devices} phones sharing` : ''); }
setInterval(() => { if (document.visibilityState === 'visible') shareSync(); }, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') shareSoon(300); });

/* ---------- settings / sharing ---------- */
const b64e = s => btoa(unescape(encodeURIComponent(s))), b64d = s => decodeURIComponent(escape(atob(s)));
function renderSettings() {
  clearMaps();
  const code = 'TRIPPLAN1:' + b64e(JSON.stringify({rec: Object.fromEntries(Object.entries(S.rec).filter(([k]) => !k.startsWith('file:')))}));
  const nAdd = (S.user.added || []).length + Object.keys(S.user.edits || {}).length + (S.user.hidden || []).length;
  view().innerHTML = header('Settings & sharing', 'Version ' + VERSION, '#') + `<div class="wrap">
    <div class="sec"><h4>Live information</h4><p style="margin:0 0 8px">Opening hours, place summaries and weather are saved on this phone so they work offline. Directions refresh whenever you open an activity.</p>
      <p class="src" id="sl">${esc(syncText())}</p>
      <label style="display:flex;gap:10px;align-items:center;margin:8px 0"><input type="checkbox" id="auto" style="width:22px;min-height:22px" ${S.prefs.auto ? 'checked' : ''}> Refresh automatically every 6 hours when online</label>
      <button class="btn pri" id="syncnow">Refresh now</button><p class="src">Tip: tap Refresh now on hotel wifi to save mobile data.</p></div>
    <div class="sec" id="shsec"><h4>Sync between phones</h4>
      <p style="margin:0 0 6px;font-weight:600" id="shline">${esc(shText())}</p>
      <p style="margin:0 0 10px">Changes, links and documents added on any phone appear on every other phone that has unlocked the trip, usually within a minute. Everything is encrypted with the trip passcode before it leaves the phone.</p>
      <div id="shset" class="${S.tok ? 'hidden' : ''}"><p class="src" style="margin:0 0 8px">One-time setup on any one device: create a GitHub token at github.com › Settings › Developer settings › Fine-grained tokens, with <b>Only select repositories: europe-trip</b> and <b>Contents: Read and write</b>, then paste it here. Other phones connect automatically.</p>
        <div class="f"><label for="shtok">GitHub token</label><input id="shtok" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…"></div>
        <button class="btn pri" id="shconnect">Connect</button></div>
      <button class="btn ${S.tok ? 'pri' : 'hidden'}" id="shnow">Sync now</button></div>
    <div class="sec"><h4>Share by code (without sync)</h4><p style="margin:0 0 8px">Additions and edits are saved on this phone (${nAdd} change${nAdd === 1 ? '' : 's'}). To put them on another phone, share this code and paste it there under Import. The code includes links but not stored files – use the backup file below for those.</p>
      <div class="links" style="margin-top:0"><button class="btn pri" id="share">Share code</button><button class="btn" id="copycode">Copy code</button></div></div>
    <div class="sec"><h4>Import changes</h4><textarea id="imp" placeholder="Paste a TRIPPLAN1: code"></textarea><button class="btn" id="doimp" style="margin-top:8px">Import and merge</button></div>
    <div class="sec"><h4>Backup file (includes documents)</h4><p style="margin:0 0 8px">Your changes plus every attached ticket and document, in one file. AirDrop or message it to the other phone, then use Import backup file there. Keep a copy in Files or iCloud Drive in case a phone is lost.</p>
      <div class="links" style="margin-top:0"><button class="btn pri" id="bkshare">Share backup file</button><label class="btn" for="bkfile">Import backup file</label><input id="bkfile" type="file" accept=".json,application/json" class="vh"></div>
      <p class="src" id="bkinfo"></p></div>
    <div class="sec"><h4>Install on iPhone</h4><p style="margin:0">In Safari tap Share › Add to Home Screen. The Home Screen app keeps its own copy, so enter the passcode once more after adding it.</p></div>
    <div class="sec"><h4>This phone</h4><button class="btn danger" id="lock">Lock and remove trip from this phone</button></div>
    <p class="src">Maps © OpenStreetMap contributors. Routes: OSRM / FOSSGIS. Hours: OpenStreetMap. Summaries: Wikipedia. Weather: Open-Meteo.</p></div>`;
  $('#shnow').addEventListener('click', () => shareSync());
  $('#shconnect').addEventListener('click', async () => {
    const tk = $('#shtok').value.trim(); if (!tk) { toast('Paste the token first'); return; }
    $('#shline').textContent = 'Connecting…';
    try { await connectSync(tk); toast('Sync is on'); await shareSync(); renderSettings(); }
    catch (e) { $('#shline').textContent = e.message || 'Couldn’t connect'; }
  });
  if (!S.tok) shareSync().then(() => { if (S.tok && $('#shset')) renderSettings(); });
  $('#auto').addEventListener('change', e => { S.prefs.auto = e.target.checked; savePrefs(); });
  $('#syncnow').addEventListener('click', () => sync(true));
  $('#share').addEventListener('click', async () => { try { if (navigator.share) await navigator.share({title: 'Trip plan changes', text: code}); else { await navigator.clipboard.writeText(code); toast('Code copied'); } } catch {} });
  $('#copycode').addEventListener('click', async () => { try { await navigator.clipboard.writeText(code); toast('Code copied'); } catch { $('#imp').value = code; toast('Select and copy the code below'); } });
  $('#doimp').addEventListener('click', () => {
    try {
      const raw = $('#imp').value.trim().replace(/^.*?TRIPPLAN1:/s, '').split(/\s/)[0];
      mergeUser(JSON.parse(b64d(raw))); toast('Imported'); renderSettings();
    } catch { toast('That code didn’t work – copy the whole thing.'); }
  });
  const nf = Object.values(S.fidx).reduce((a, l) => a + l.length, 0), sz = Object.values(S.fidx).flat().reduce((a, f) => a + f.size, 0);
  $('#bkinfo').textContent = nf ? `${nf} file${nf === 1 ? '' : 's'} stored on this phone (${fmtSize(sz)}).` : 'No files stored on this phone yet.';
  $('#bkshare').addEventListener('click', async () => {
    try { const f = await backupFile();
      if (navigator.canShare && navigator.canShare({files: [f]})) await navigator.share({files: [f], title: 'Trip backup'});
      else { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    } catch {} });
  $('#bkfile').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return;
    try { const n = await importBackup(f); toast(`Imported${n ? ` – ${n} file${n === 1 ? '' : 's'} added` : ''}`); renderSettings(); } catch { toast('That isn’t a trip backup file'); } });
  $('#lock').addEventListener('click', () => { if (!confirm('Remove the trip from this phone? Synced changes stay on the other phones.')) return;
    ['base', 'pass', 'user', 'cache', 'encv', 'fidx', 'rec', 'upq', 'delq', 'dirty', 'seen', 'tok', 'ssalt', 'shlast'].forEach(LS.del); try { indexedDB.deleteDatabase('trip-docs'); } catch {} S.rec = {}; S.tok = ''; SKEY = null; deriveUser(); S.base = null; location.hash = ''; renderLock(); });
}

/* ---------- sync ---------- */
async function sync(manual) {
  if (S.syncing) return; if (!navigator.onLine) { if (manual) toast('You’re offline'); return; }
  S.syncing = true; const sl = $('#syncline') || $('#sl'); if (sl) sl.textContent = syncText();
  try {
    try {
      const enc = await getJSON('data.enc.json', {cache: 'no-store'});
      if (enc.iv !== LS.get('encv', '')) { const b = await decrypt(enc, S.pass); S.base = b; LS.set('base', b); LS.set('encv', enc.iv); rebuild(); toast('Itinerary updated'); }
    } catch {}
    for (const a0 of S.user.added || []) { const a = JSON.parse(JSON.stringify(a0)); let hit = false;
      for (const p of allPlaces(a)) if (!hasLL(p) && (p.addr || p.name) && !/TBC/i.test(p.addr || '')) { const g = await geocode(p.addr || p.name); if (g) { p.lat = g.lat; p.lon = g.lon; hit = true; } await new Promise(r => setTimeout(r, 1100)); }
      if (hit) { setRec('added:' + a.id, a); commit(); } }
    const t = today(), list = ITEMS.slice().sort((a, b) => a.date < b.date ? -1 : 1).filter(i => (i.endDate || i.date) >= addDays(t, -1));
    const places = []; for (const i of list) for (const p of allPlaces(i)) places.push({p, i});
    const wq = [...new Set(places.map(x => x.p.wiki).filter(Boolean))].filter(w => !S.cache.wiki[w] || Date.now() - S.cache.wiki[w].ts > 14 * 864e5);
    for (let k = 0; k < wq.length; k += 4) await Promise.all(wq.slice(k, k + 4).map(wiki));
    let n = 0;
    for (const {p, i} of places) {
      if (n >= 30) break; if (JOURNEY.has(i.type) || !hasLL(p)) continue;
      const c = S.cache.hours[hkey(p)]; if (c && Date.now() - c.ts < 7 * 864e5) continue;
      await hours(p, true); n++; await new Promise(r => setTimeout(r, 1500));
    }
    const cities = new Set(); for (let k = 0; k < 16; k++) { const d = addDays(t, k); const c = cityFor(d, ''); if (c) cities.add(c.split(' → ').pop()); }
    for (const c of cities) await weather(c, t);
    S.prefs.lastSync = Date.now(); savePrefs(); if (manual) toast('Live info updated');
  } finally { S.syncing = false; const s2 = $('#syncline') || $('#sl'); if (s2) s2.textContent = syncText(); }
}

/* ---------- router ---------- */
function route() {
  if (!S.base) return renderLock();
  const h = decodeURIComponent(location.hash.slice(1)); let m;
  if ((m = h.match(/^day-(\d{4}-\d{2}-\d{2})(?:~(.+))?$/))) return renderDay(m[1], m[2]);
  if ((m = h.match(/^act-(.+)$/))) return renderAct(m[1]);
  if ((m = h.match(/^add(?:-(\d{4}-\d{2}-\d{2}))?$/))) return renderForm(null, m[1]);
  if ((m = h.match(/^edit-(.+)$/))) return renderForm(m[1]);
  if (h === 'settings') return renderSettings();
  if (h === 'docs') return renderDocs();
  if (h === 'costs') return renderCosts();
  renderHome();
}
window.addEventListener('hashchange', route);
window.addEventListener('online', () => { shareSoon(500); if (S.base && S.prefs.auto && Date.now() - S.prefs.lastSync > 6 * 3600e3) sync(false); const s = $('#syncline'); if (s) s.textContent = syncText(); });
window.addEventListener('offline', () => { const s = $('#syncline'); if (s) s.textContent = syncText(); });
if (S.base) rebuild();
route();
if (S.base) { shareSoon(1000); setTimeout(resolveAll, 4000); }
if (S.base && S.prefs.auto && Date.now() - S.prefs.lastSync > 6 * 3600e3) setTimeout(() => sync(false), 1500);
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker && navigator.serviceWorker.register('sw.js').catch(() => {});
}
