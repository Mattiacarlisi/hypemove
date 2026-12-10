// Pagina «Sprint»: griglia degli sprint, barra dello sprint, fila delle varianti (= colonne del confronto), nove numeri
// su 100 persone a specchio o a colonne, funnel delle domande, ramo in fondo.
// Design: app/_specs/design-flows/kpi-sprint/redesign-v1 (proposta approvata da Danilo il 10/12/2026).
// Dati: tabella sprints (numero, obiettivo, feature) e RPC kpi_sprint_page (solo aggregati).
const SPR = {
  nums: null,          // { [numero]: { goal, features } } degli sprint con numero
  pages: {},           // { [numero]: sprint letto da kpi_sprint_page }
  units: {},           // { [id colonna]: variante normalizzata }
  sprint: null, added: [], open: null, feat: false, menu: null, hover: null, armed: null, pop: null,
  loading: false, error: null,
  // Colori di Retention: serie principale --rv-orange, poi le serie di confronto RV_COL nello stesso ordine.
  colors: () => ['var(--rv-orange)', ...RV_COL],
  KPIS: [
    { k: 'onb', t: 'Finisce le domande' }, { k: 'wk', t: 'Finisce un allenamento' }, { k: 'meal', t: 'Salva un pasto' },
    { k: 'coach', t: 'Scrive al coach' }, { k: 'pw', t: 'Vede un paywall' }, { k: 'tap', t: 'Tocca Acquista' },
    { k: 'conv', t: 'Prova o acquisto' }, { k: 'paid', t: 'Paga' }, { k: 'ret', t: 'Torna un altro giorno' }
  ],
  // Nomi leggibili, uno per pezzo: valgono per ogni ramo che dichiara quel pezzo.
  L: {
    step: { intro: 'Saluto del coach', goals: 'Obiettivo', 'experience-level': 'Livello', consistency: 'Costanza', 'coach-chat-1': 'Prima chat col coach', solution: 'La soluzione', 'session-duration': 'Durata dell’allenamento', 'avoid-exercises': 'Esercizi da evitare', equipment: 'Attrezzi', 'equipment-usage': 'Uso degli attrezzi', 'daily-activity': 'Attività della giornata', 'walking-steps': 'Passi a piedi', gender: 'Genere', body: 'Corpo', 'weight-goal': 'Peso obiettivo', muscle: 'Muscoli', 'coach-chat': 'Chat col coach', trainer: 'Allenatore', 'meal-scan': 'Foto al piatto', future: 'Il tuo futuro', lunch: 'Pranzo', notifications: 'Promemoria', widget: 'Widget', account: 'Salva il profilo' },
    view: { Welcome: 'Benvenuto', Goal: 'goals', Level: 'experience-level', Consistency: 'consistency', CoachChat1: 'coach-chat-1', Solution: 'solution', Duration: 'session-duration', Avoid: 'avoid-exercises', Equipment: 'equipment', EquipmentUsage: 'equipment-usage', DailyActivity: 'daily-activity', WalkingSteps: 'walking-steps', Gender: 'gender', Body: 'body', WeightGoal: 'weight-goal', Weight: 'weight-goal', Muscle: 'muscle', CoachChat: 'coach-chat', Trainer: 'trainer', MealScan: 'meal-scan', Future: 'future', FutureRadar: 'future', Lunch: 'lunch', Notifications: 'notifications', WidgetOffer: 'widget', Account: 'account', Age: 'Età' },
    screen: { onboarding_trial_v2: 'Prova gratuita a fine domande' },
    guidedKpi: { first_meal: 'meal', first_workout: 'wk' },
    guidedDo: { first_meal: 'Salva il primo pasto', first_workout: 'Finisce il primo allenamento' },
    guidedObj: { first_meal: 'il primo pasto', first_workout: 'il primo allenamento' }
  }
};

const SPR_ICON = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  branch: '<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
  megaphone: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  change: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  chev: '<path d="m9 18 6-6-6-6"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  down: '<path d="m6 9 6 6 6-6"/>'
};
const sprIc = (n, px = 16) => `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SPR_ICON[n]}</svg>`;
const sprChev = open => `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" style="transform:rotate(${open ? 90 : 0}deg)" aria-hidden="true">${SPR_ICON.chev}</svg>`;
const sprItem = (icon, body) => `<span class="sx-it${body === '' ? ' sx-off' : ''}"><span class="sx-ic">${sprIc(icon, 17)}</span>${body}</span>`;
const sprPct = (v, n) => n ? Math.round(v / n * 100) : 0;
const sprColor = i => { const c = SPR.colors(); return c[i % c.length]; };
const sprFeats = f => (f || '').split('\n').map(s => s.replace(/^-\s*/, '').trim()).filter(Boolean);

// ── Dati ──
function sprWhen(ts) {
  const d = new Date(ts), p = n => String(n).padStart(2, '0');
  const day = `${p(d.getDate())}/${p(d.getMonth() + 1)}`, hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
  return hm === '00:00' ? day : `${day} ${hm}`;
}
// Fine di un periodo: a mezzanotte vale il giorno prima, intero; altrimenti l'ora esatta.
function sprUntil(end) {
  const d = new Date(end);
  return d.getHours() || d.getMinutes() ? sprWhen(d) : sprWhen(new Date(d - 864e5));
}
// Una variante del database diventa una colonna; uno sprint con una variante sola si chiama col solo numero.
function sprAddSprint(sp) {
  SPR.pages[sp.number] = sp;
  const many = sp.variants.length > 1;
  sp.variants.forEach(v => {
    const k = v.kpi || {}, end = new Date(v.ends_at);
    SPR.units[many ? sp.number + v.segment : String(sp.number)] = {
      sprint: sp.number, variant: many ? v.segment : null,
      dal: sprWhen(v.starts_at), al: end > new Date() ? 'in corso' : sprUntil(end),
      starts: v.starts_at, ends: v.ends_at,
      branch: v.branch || null, ad: v.ad || '', change: v.change_note || '',
      n: k.n || 0, kpi: k, lost: v.lost || [], camps: v.camps || []
    };
  });
  if (many) SPR.units[String(sp.number)] = sprWhole(sp.variants.map(v => SPR.units[sp.number + v.segment]), sp.number);
}
// Lo sprint intero come una colonna sola: somma delle sue varianti.
function sprWhole(us, number) {
  const sum = list => { const m = {}; list.forEach(([k, n]) => { m[k] = (m[k] || 0) + n; }); return Object.entries(m).map(([k, n]) => [k === 'null' ? null : k, n]); };
  const kpi = {}; us.forEach(u => Object.entries(u.kpi).forEach(([k, v]) => { kpi[k] = (kpi[k] || 0) + v; }));
  const b = us[0].branch, same = us.every(u => (u.branch && u.branch.id + '@' + u.branch.version) === (b && b.id + '@' + b.version));
  return { sprint: number, variant: null, whole: true, dal: us[0].dal, al: us[us.length - 1].al, starts: us[0].starts, ends: us[us.length - 1].ends,
    branch: same ? b : null, ad: [...new Set(us.map(u => u.ad).filter(Boolean))].join(' · '), change: '',
    n: us.reduce((s, u) => s + u.n, 0), kpi, lost: sum(us.flatMap(u => u.lost)), camps: sum(us.flatMap(u => u.camps)) };
}
const sprIdsOf = num => Object.keys(SPR.units).filter(id => SPR.units[id].sprint === num && !SPR.units[id].whole)
  .sort((a, b) => (SPR.units[a].variant || '').localeCompare(SPR.units[b].variant || ''));
const sprCols = () => [...sprIdsOf(SPR.sprint), ...SPR.added].slice(0, 4);
const sprSigla = id => { const x = SPR.units[id]; return x.variant ? id : String(x.sprint); };
const sprCanAdd = id => !sprCols().includes(id) && sprCols().length < 4;

async function sprLoad(numbers) {
  const need = numbers.filter(n => !SPR.pages[n]);
  if (!need.length) return;
  const { data, error } = await sb.rpc('kpi_sprint_page', { p_numbers: need });
  if (error) throw error;
  (data.sprints || []).forEach(sprAddSprint);
  SPR.decls = data.branches || [];
  need.forEach(n => { if (!SPR.pages[n]) SPR.pages[n] = { number: n, variants: [] }; });
}
async function fetchSprintPage() {
  SPR.loading = true; SPR.error = null; render();
  try {
    const res = await sb.from('sprints').select('number, goal, features, note').not('number', 'is', null);
    if (res.error) throw res.error;
    SPR.nums = {};
    // Feature rilevanti: la colonna nuova; per gli sprint scritti prima vale la loro nota.
    (res.data || []).forEach(r => { SPR.nums[r.number] = { goal: r.goal || '', features: r.features || r.note || '' }; });
    const all = Object.keys(SPR.nums).map(Number);
    if (SPR.sprint == null && all.length) SPR.sprint = Math.max(...all);
    if (SPR.sprint != null) await sprLoad([SPR.sprint]);
  } catch (e) { console.error('fetchSprintPage', e); SPR.error = e; }
  SPR.loading = false; render();
}

// ── Testa: barra dello sprint ──
function sprBar() {
  const meta = SPR.nums[SPR.sprint] || {}, ids = sprIdsOf(SPR.sprint), us = ids.map(id => SPR.units[id]);
  const feats = sprFeats(meta.features);
  const n = us.reduce((s, u) => s + u.n, 0);
  const dal = us.length ? us[0].dal : '', al = us.length ? us[us.length - 1].al : '';
  const row = `${sprChev(SPR.feat)}${sprItem('target', meta.goal ? `<span class="sx-goal">${esc(meta.goal)}</span>` : '')}${sprItem('list', feats.length ? `<b>${feats.length}</b>` : '')}${sprItem('calendar', us.length ? `${dal} → ${al}` : '')}${sprItem('users', `<b>${n}</b>`)}`;
  // Aprendo si allargano solo le feature, sotto la riga.
  return `<div class="sx-sprint"><button class="sx-srow" data-spr-feat aria-expanded="${SPR.feat}" ${feats.length ? '' : 'disabled'}>${row}</button>${SPR.feat && feats.length ? `<ul class="sx-feats">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}</div>`;
}

// ── Fila delle varianti ──
function sprCard(id, i) {
  const x = SPR.units[id], b = x.branch;
  const added = i >= sprIdsOf(SPR.sprint).length;
  return `<div class="sx-var">${added ? `<button class="sx-rm" data-spr-rm="${id}" aria-label="Togli ${esc(sprSigla(id))} dal confronto">×</button>` : ''}<div class="sx-sig"><span class="sx-sq" style="background:${sprColor(i)}"></span>${esc(sprSigla(id))}</div>
    ${sprItem('calendar', `${x.dal} → ${x.al}`)}${sprItem('branch', b ? esc(b.name) : '')}${sprItem('megaphone', esc(x.ad))}${sprItem('users', `<b>${x.n}</b>`)}
    ${x.change ? sprItem('change', esc(x.change)) : ''}</div>`;
}
function sprRow() {
  const c = sprCols();
  const add = c.length < 4 ? `<span class="sx-addw"><button class="sx-add" data-spr-open="add" aria-expanded="${SPR.menu === 'add'}">+ Aggiungi al confronto</button></span>` : '';
  return `<div class="sx-filaw rv"><div class="sx-fila">${c.map(sprCard).join('')}${add}</div>${SPR.menu === 'add' ? sprGrid('add') : ''}</div>`;
}

// ── Griglia degli sprint: dieci per riga, la stessa per aggiungere al confronto; sotto, numero e obiettivo ──
function sprGrid(kind) {
  const nums = Object.keys(SPR.nums).map(Number), rows = Math.max(1, Math.ceil(Math.max(0, ...nums) / 10));
  const inRow = new Set(sprCols().map(id => SPR.units[id].sprint));
  const cells = [];
  for (let n = 1; n <= rows * 10; n++) {
    const exists = !!SPR.nums[n];
    let cls = 'sx-cell10', off = !exists;
    if (exists && kind === 'sp' && n === SPR.sprint) cls += ' on';
    if (exists && kind === 'add') {
      if (inRow.has(n)) cls += ' mark';
      if (sprCols().length >= 4) off = true;
    }
    if (!exists) cls += ' none';
    if (exists && (SPR.hover === n || SPR.pop === n)) cls += ' hov';
    cells.push(`<button class="${cls}" ${off ? 'disabled' : ''} data-spr-pick="${kind}" data-v="${n}" aria-label="Sprint ${n}">${n}</button>`);
  }
  return `<div class="rv-menu sx-gridm"><div class="sx-grid10">${cells.join('')}</div><div class="sx-strip">${sprStrip()}</div>${kind === 'add' && SPR.pop != null ? sprPop(SPR.pop) : ''}</div>`;
}
// Fumetto sopra la casella di uno sprint con più varianti: lo sprint intero (icona a strati) o una variante.
function sprPop(n) {
  const ids = [String(n), ...sprIdsOf(n)];
  return `<div class="sx-pop" data-for="${n}">${ids.map(id => `<button class="sx-popc" ${sprCanAdd(id) ? '' : 'disabled'} data-spr-addid="${id}" aria-label="${id === String(n) ? 'Sprint ' + n + ' intero' : 'Variante ' + id}">${id === String(n) ? sprIc('layers', 18) : esc(SPR.units[id].variant)}</button>`).join('')}</div>`;
}
function sprPlacePop() {
  const p = document.querySelector('.sx-pop'), m = p && p.closest('.sx-gridm'), c = m && m.querySelector(`.sx-cell10[data-v="${p.dataset.for}"]`);
  if (!c) return;
  const mr = m.getBoundingClientRect(), cr = c.getBoundingClientRect();
  p.style.left = Math.max(0, Math.min(cr.left - mr.left + cr.width / 2 - p.offsetWidth / 2, mr.width - p.offsetWidth)) + 'px';
  p.style.top = (cr.top - mr.top - p.offsetHeight - 10) + 'px';
  p.style.setProperty('--tip', (cr.left - mr.left + cr.width / 2 - parseFloat(p.style.left)) + 'px');
}
function sprStrip() {
  if (SPR.hover == null) return '';
  const g = (SPR.nums[SPR.hover] || {}).goal;
  return `<b class="sx-strip-n">${SPR.hover}</b>${g ? `<span class="sx-ic">${sprIc('target', 17)}</span><span class="sx-strip-g">${esc(g)}</span>` : ''}`;
}
function sprAnchorAdd() {
  const w = document.querySelector('.sx-filaw'), b = document.querySelector('.sx-add'), m = w && w.querySelector(':scope > .sx-gridm');
  if (!m || !b) return;
  const wr = w.getBoundingClientRect(), br = b.getBoundingClientRect();
  m.style.top = (br.top - wr.top + 12) + 'px';
  m.style.left = Math.max(0, Math.min(br.left - wr.left, wr.width - m.offsetWidth)) + 'px';
}

// ── Numeri: a specchio con due colonne, colonne affiancate da tre in su ──
const SPR_NUM_W = 48;
function sprSide(v, w, i, side) {
  const num = `<span class="sx-n">${v}</span>`;
  const bar = v ? `<span class="sx-b" style="width:calc(${w.toFixed(4)} * (100% - ${SPR_NUM_W}px));background:${sprColor(i)}"></span>` : '';
  return `<div class="sx-c ${side}">${side === 'sx-l' ? num + bar : bar + num}</div>`;
}
function sprColCell(v, w, i) {
  return `<div class="sx-c sx-cc"><span class="sx-n">${v}</span><span class="sx-t">${v ? `<span class="sx-b" style="width:${(w * 100).toFixed(1)}%;background:${sprColor(i)}"></span>` : ''}</span></div>`;
}
function sprNumbers() {
  const c = sprCols(), xs = c.map(id => SPR.units[id]), mirror = c.length === 2;
  const max = Math.max(5, ...SPR.KPIS.flatMap(k => xs.map(x => sprPct(x.kpi[k.k] || 0, x.n))));
  const head = (id, i, side) => `<div class="sx-hd ${side}"><span class="sx-sq" style="background:${sprColor(i)}"></span>${esc(sprSigla(id))}</div>`;
  const heads = mirror ? head(c[0], 0, 'sx-l') + '<div class="sx-mid sx-unit">su 100 persone</div>' + head(c[1], 1, 'sx-r')
    : '<div class="sx-mid sx-unit">su 100 persone</div>' + c.map((id, i) => head(id, i, '')).join('');
  const rows = SPR.KPIS.map(k => {
    const has = k.k === 'onb' && xs.some(x => x.n && x.lost.length);
    const lab = has ? `<button class="sx-rowbtn" data-spr-row="${k.k}" aria-expanded="${SPR.open === k.k}">${sprChev(SPR.open === k.k)}${k.t}</button>` : k.t;
    const vals = xs.map(x => sprPct(x.kpi[k.k] || 0, x.n));
    const cells = vals.map((v, i) => mirror ? sprSide(v, v / max, i, i ? 'sx-r' : 'sx-l') : sprColCell(v, v / max, i));
    const line = mirror ? cells[0] + `<div class="sx-mid">${lab}</div>` + cells[1] : `<div class="sx-mid">${lab}</div>` + cells.join('');
    return line + (SPR.open === k.k && has ? sprFunnel(c, xs, mirror) : '');
  }).join('');
  return `<section class="rv-card sx-sec"><div class="sx-g ${mirror ? 'sx-m' : 'sx-k'}" style="--n:${c.length}">${heads}${rows}</div></section>`;
}

// ── Passi delle domande: dove si fermano le persone ──
const sprStepOfPlace = p => SPR.L.step[p] ? p : (SPR.L.step[SPR.L.view[p]] ? SPR.L.view[p] : null);
const sprStepsOf = b => (b.steps || []).map(s => s.step);
function sprStepOrder(x) {
  // Ordine di riferimento: il ramo della colonna, poi tutte le dichiarazioni dalla più completa.
  const decls = (SPR.decls || []).map(sprStepsOf).sort((a, b) => b.length - a.length);
  const lists = x.branch ? [sprStepsOf(x.branch), ...decls] : decls;
  const out = [];
  lists.forEach(l => { let at = -1; l.forEach(s => { const i = out.indexOf(s); if (i >= 0) { at = i; return; } out.splice(at + 1, 0, s); at++; }); });
  return out;
}
// Per ogni colonna: quanti arrivano a ogni passo e quanti si fermano lì, su 100; ognuna conta nel proprio ordine.
function sprQuestionSteps(xs, ref) {
  const keyOf = p => p === 'Welcome' ? 'Welcome' : (sprStepOfPlace(p) || p);
  const stops = xs.map(x => { const m = {}; x.lost.forEach(([p, n]) => { const k = keyOf(p); m[k] = (m[k] || 0) + n; }); return m; });
  // Tutti i passi: il ramo intero; senza ramo scritto, i passi ricavati fino all'ultimo in cui qualcuno si ferma.
  const ownList = (x, i) => {
    const o = sprStepOrder(x), extra = Object.keys(stops[i]).filter(k => k !== 'Welcome' && !o.includes(k));
    if (x.branch) return ['Welcome', ...extra, ...sprStepsOf(x.branch)];
    const list = ['Welcome', ...extra, ...o];
    const last = Math.max(0, ...list.map((k, j) => stops[i][k] ? j : 0));
    return list.slice(0, last + 1);
  };
  const lists = xs.map((x, i) => x.n ? ownList(x, i) : null);
  const per = xs.map((x, i) => {
    if (!lists[i]) return null;
    const m = {}; let gone = 0;
    lists[i].forEach(k => { const st = stops[i][k] || 0, av = sprPct(x.n - gone, x.n); m[k] = { a: av, d: av - sprPct(x.n - gone - st, x.n) }; gone += st; });
    return { m, end: sprPct(x.n - gone, x.n) };
  });
  // Righe: l'elenco di riferimento, poi i passi che ha solo un'altra colonna, dopo l'ultimo passo comune che li precede.
  const ri = Math.max(0, xs.indexOf(ref)), order = [lists[ri], ...lists.filter((l, i) => i !== ri)].filter(Boolean);
  const keys = [];
  order.forEach(l => { let at = -1; l.forEach(k => { const i = keys.indexOf(k); if (i >= 0) { at = i; return; } keys.splice(at + 1, 0, k); at++; }); });
  return { rows: keys.map(k => [k, per.map(p => p && p.m[k] || null)]), end: per.map(p => p ? p.end : null) };
}
const sprStepLabel = k => k === 'Welcome' ? SPR.L.view.Welcome : (SPR.L.step[k] || SPR.L.view[k] || k);
function sprFcell(v, i, side, cs) {
  if (!v) return `<div class="sx-fc ${side}"></div>`;
  const solid = (v.a - v.d) / 100, tip = v.d / 100, s = `background:${cs ? cs[i] : sprColor(i)}`;
  const bar = side === 'sx-l'
    ? `<span class="sx-fb sx-fbl"><span style="flex:${1 - v.a / 100}"></span><span style="flex:${tip};${s};opacity:.4"></span><span style="flex:${solid};${s}"></span></span>`
    : `<span class="sx-fb"><span style="flex:${solid};${s}"></span><span style="flex:${tip};${s};opacity:.4"></span><span style="flex:${1 - v.a / 100}"></span></span>`;
  const nums = `<span class="sx-fa">${v.a}</span><span class="sx-fd">${v.d ? '−' + v.d : ''}</span>`;
  return `<div class="sx-fc ${side}">${side === 'sx-l' ? nums + bar : bar + nums}</div>`;
}
function sprFgrid(n, mirror, rows, cs) {
  const body = rows.map(r => r.sep
    ? `<div class="sx-sep" style="grid-column:1/-1"><span>${esc(r.sep)}</span></div>`
    : mirror ? sprFcell(r.cells[0], 0, 'sx-l', cs) + `<div class="sx-fm">${esc(r.label)}</div>` + sprFcell(r.cells[1], 1, 'sx-r', cs)
      : `<div class="sx-fm">${esc(r.label)}</div>` + r.cells.map((v, i) => sprFcell(v, i, 'sx-r', cs)).join('')).join('');
  return `<div class="sx-g ${mirror ? 'sx-m' : 'sx-k'}" style="--n:${n}">${body}</div>`;
}
function sprFunnel(c, xs, mirror) {
  const q = sprQuestionSteps(xs, xs[0]);
  const rows = q.rows.map(([k, cells]) => ({ label: sprStepLabel(k), cells }));
  rows.push({ label: 'Fine', cells: q.end.map(v => v == null ? null : { a: v, d: 0 }) });
  return `<div class="sx-fbox" style="grid-column:1/-1">${sprFgrid(c.length, mirror, rows)}</div>`;
}

// ── Il ramo: una colonna per ramo attivo; le varianti senza ramo scritto stanno insieme ──
function sprFirstPaywall(b) {
  const j = b.journey || {};
  if (j.end_paywall) return { label: SPR.L.screen[j.end_paywall.screen] || j.end_paywall.screen };
  if (j.wall && j.guided_action) return { label: 'Muro dopo ' + SPR.L.guidedObj[j.guided_action] };
  return null;
}
function sprRamo() {
  const groups = [];
  sprCols().forEach((id, i) => { const u = SPR.units[id], k = u.branch ? u.branch.id + '@' + u.branch.version : '';
    let g = groups.find(g => g.k === k); if (!g) groups.push(g = { k, b: u.branch, ids: [], idx: [] }); g.ids.push(id); g.idx.push(i); });
  const xs = groups.map(g => { const us = g.ids.map(id => SPR.units[id]), kpi = {}, lost = {};
    us.forEach(u => { Object.entries(u.kpi).forEach(([k, v]) => kpi[k] = (kpi[k] || 0) + v); u.lost.forEach(([p, n]) => lost[p] = (lost[p] || 0) + n); });
    return { branch: g.b, n: us.reduce((s, u) => s + u.n, 0), kpi, lost: Object.entries(lost) }; });
  const cs = groups.map(g => sprColor(g.idx[0])), mirror = groups.length === 2;
  const refX = xs.find(x => x.branch && x.n);
  if (!refX) return '';
  const q = sprQuestionSteps(xs, refX), val = (x, key) => x.n ? sprPct(x.kpi[key] || 0, x.n) : null;
  const lines = q.rows.map(([k, cells]) => ({ block: 'Domande', label: sprStepLabel(k), cells: cells.map(v => v && { a: v.a, d: v.d, fixed: true }) }));
  lines.push({ block: 'Domande', label: 'Finisce le domande', cells: xs.map(x => x.n ? { a: val(x, 'onb') } : null) });
  const g = (refX.branch.journey || {}).guided_action;
  if (g) lines.push({ block: 'Primo uso', label: SPR.L.guidedDo[g], cells: xs.map(x => x.n && (!x.branch || (x.branch.journey || {}).guided_action === g) ? { a: val(x, SPR.L.guidedKpi[g]) } : null) });
  const screens = [...new Set(xs.filter(x => x.branch && x.n).map(x => sprFirstPaywall(x.branch)).filter(Boolean).map(p => p.label))];
  screens.forEach(lab => lines.push({ block: 'Paywall', label: lab, cells: xs.map(x => x.n && x.branch && (sprFirstPaywall(x.branch) || {}).label === lab ? { a: val(x, 'pw') } : null) }));
  lines.push({ block: 'Paywall', label: 'Tocca Acquista', cells: xs.map(x => x.n ? { a: val(x, 'tap') } : null) });
  lines.push({ block: 'Paywall', label: 'Prova o acquisto', cells: xs.map(x => x.n ? { a: val(x, 'conv') } : null) });
  // Chi si ferma = differenza con la riga dopo della stessa colonna; senza ramo scritto solo dentro lo stesso blocco.
  lines.forEach((ln, r) => ln.cells.forEach((v, i) => {
    if (!v || v.fixed) return;
    const nx = lines.slice(r + 1).find(l => l.cells[i]);
    v.d = nx && (xs[i].branch || nx.block === ln.block) ? Math.max(0, v.a - nx.cells[i].a) : 0;
  }));
  const rows = [];
  lines.forEach((ln, r) => { if (!r || lines[r - 1].block !== ln.block) rows.push({ sep: ln.block }); rows.push(ln); });
  const head = (gr, side) => `<div class="sx-hd sx-hdr ${side}"><span class="sx-hb${gr.b ? '' : ' sx-off'}">${sprIc('branch', 17)}${gr.b ? esc(gr.b.name) : ''}</span><span class="sx-hsig">${gr.ids.map((id, j) => `<span><span class="sx-sq" style="background:${sprColor(gr.idx[j])}"></span>${esc(sprSigla(id))}</span>`).join('')}</span></div>`;
  const heads = mirror ? head(groups[0], 'sx-l') + '<div class="sx-mid sx-unit"></div>' + head(groups[1], 'sx-r') : '<div class="sx-mid sx-unit"></div>' + groups.map(gr => head(gr, '')).join('');
  return `<section class="rv-card sx-sec"><div class="sx-g ${mirror ? 'sx-m' : 'sx-k'}" style="--n:${groups.length}">${heads}</div>${sprFgrid(groups.length, mirror, rows, cs)}</section>`;
}

// ── Pagina ──
function pageSprintBody() {
  if (SPR.error && !SPR.nums) return `<section class="rv-card"><div class="pt-err-t">Errore nel caricamento</div><button class="pt-retry" data-spr-retry>Riprova</button></section>`;
  if (!SPR.nums || (SPR.loading && SPR.sprint == null)) return `<section class="rv-card"><div class="fun-empty-ring spin"></div></section>`;
  if (SPR.sprint == null) return '';
  return `${sprBar()}${sprRow()}${sprNumbers()}${sprRamo()}`;
}
function pageSprintHead() {
  const sp = SPR.sprint;
  return `<div class="st-head rv sx-head"><button class="nav-toggle nav-toggle-desk" data-nav-toggle title="${state.navCollapsed ? 'Mostra il menu' : 'Nascondi il menu'}" aria-label="Mostra o nascondi il menu">${NAV_PANEL_ICON}</button>
    <h1 class="st-h1">${sp == null ? 'Sprint' : 'Sprint ' + sp}</h1>${SPR.nums ? `<span class="rv-sel"><button class="sx-spbtn" data-spr-open="sp" aria-expanded="${SPR.menu === 'sp'}" aria-label="Cambia sprint">${sprIc('down', 22)}</button>${SPR.menu === 'sp' ? sprGrid('sp') : ''}</span>` : ''}</div>`;
}

let sprBound = false;
function attachSprintPage() {
  if (state.page !== 'sprint') return;
  sprAnchorAdd();
  sprPlacePop();
  if (sprBound) return;
  sprBound = true;
  const touch = () => window.matchMedia('(hover: none)').matches;
  const strip = () => { const s = document.querySelector('.sx-strip'); if (s) s.innerHTML = sprStrip(); document.querySelectorAll('.sx-cell10').forEach(b => b.classList.toggle('hov', +b.dataset.v === SPR.hover)); };
  document.addEventListener('mouseover', e => {
    if (state.page !== 'sprint' || touch()) return;
    const c = e.target.closest('.sx-cell10:not(.none)');
    if (c && SPR.hover !== +c.dataset.v) { SPR.hover = +c.dataset.v; strip(); }
  });
  document.addEventListener('keydown', e => { if (state.page === 'sprint' && e.key === 'Escape' && SPR.menu) { SPR.menu = null; render(); } });
  document.addEventListener('click', async e => {
    if (state.page !== 'sprint') return;
    const t = e.target.closest('button');
    if (!t || !t.closest('.sx-page')) {
      if (SPR.pop != null && !(t && t.closest('.sx-pop'))) { SPR.pop = null; if (!(e.target.closest && e.target.closest('.rv-menu'))) SPR.menu = null; render(); return; }
      if (SPR.menu && !(t && t.closest('.rv-menu'))) { SPR.menu = null; render(); }
      return;
    }
    const d = t.dataset;
    if (d.sprOpen) { SPR.menu = SPR.menu === d.sprOpen ? null : d.sprOpen; SPR.hover = null; SPR.armed = null; SPR.pop = null; render(); return; }
    if (d.sprAddid) { if (sprCanAdd(d.sprAddid)) SPR.added.push(d.sprAddid); SPR.pop = null; SPR.menu = null; render(); return; }
    if (d.sprPick) {
      const n = +d.v;
      // Senza puntatore il primo tocco mostra l'obiettivo, il secondo sulla stessa casella sceglie.
      if (touch() && SPR.armed !== n) { SPR.armed = n; SPR.hover = n; strip(); return; }
      try { await sprLoad([n]); } catch (err) { console.error('kpi_sprint_page', err); SPR.error = err; }
      if (d.sprPick === 'add') {
        // Più varianti: si sceglie dal fumetto. Una sola: entra subito.
        const ids = sprIdsOf(n);
        if (ids.length > 1) { SPR.pop = n; SPR.hover = n; render(); return; }
        if (ids.length && sprCanAdd(ids[0])) SPR.added.push(ids[0]);
      } else { SPR.sprint = n; SPR.added = []; SPR.open = null; SPR.feat = false; }
      SPR.menu = null; SPR.hover = null; SPR.armed = null; SPR.pop = null;
      render(); return;
    }
    if (t.closest('.rv-menu')) return;
    SPR.pop = null;
    SPR.menu = null;
    if (d.sprRow) SPR.open = SPR.open === d.sprRow ? null : d.sprRow;
    else if ('sprFeat' in d) SPR.feat = !SPR.feat;
    else if (d.sprRm) SPR.added = SPR.added.filter(v => v !== d.sprRm);
    else if ('sprRetry' in d) { fetchSprintPage(); return; }
    render();
  });
}
