// Pagina «Sprint»: griglia degli sprint, barra dello sprint, fila delle varianti (= colonne del confronto), nove numeri
// su 100 persone a specchio o a colonne, funnel delle domande, ramo in fondo.
// Design: app/_specs/design-flows/kpi-sprint/redesign-v1 (proposta approvata da Danilo il 10/12/2026).
// Dati: tabella sprints (numero, obiettivo, feature) e RPC kpi_sprint_page (solo aggregati).
const SPR = {
  nums: null,          // { [numero]: { goal, features } } degli sprint con numero
  pages: {},           // { [numero]: sprint letto da kpi_sprint_page }
  units: {},           // { [id colonna]: variante normalizzata }
  sprint: null, added: [], open: null, feat: false, menu: null, grid: null, gridUi: null,
  edit: null, editVals: null, editErr: null, saving: false,   // date di una variante in modifica (id colonna)
  loading: false, error: null,
  pcRaw: {},           // { [numero]: { [segmento]: sottopercorsi della variante da kpi_sprint_percorsi } }
  pcNodes: [], pcArrivo: new Set(), pcError: null,
  // Colori di Retention: serie principale --rv-orange, poi le serie di confronto RV_COL nello stesso ordine.
  colors: () => ['var(--rv-orange)', ...RV_COL],
  // Quale percorso di kpi_percorso_nodi apre ogni riga del funnel (le domande hanno il loro funnel sopra).
  PATHS: { wk: ['wk'], meal: ['meal'], coach: ['coach'], pw: ['pw'], tap: ['tap'], conv: ['conv'], paid: ['paid'], ret: [] },
  KPIS: [
    { k: 'onb', t: 'Finisce le domande' }, { k: 'wk', t: 'Finisce un allenamento' }, { k: 'meal', t: 'Salva un pasto' },
    { k: 'coach', t: 'Scrive al coach' }, { k: 'pw', t: 'Vede un paywall' }, { k: 'tap', t: 'Tocca Acquista' },
    { k: 'conv', t: 'Prova o acquisto' }, { k: 'paid', t: 'Paga' }, { k: 'ret', t: 'Torna un altro giorno' }
  ],
  // Nomi leggibili, uno per pezzo: valgono per ogni ramo che dichiara quel pezzo.
  L: {
    step: { intro: 'Saluto del coach', goals: 'Obiettivo', 'experience-level': 'Livello', consistency: 'Costanza', 'coach-chat-1': 'Prima chat col coach', solution: 'La soluzione', 'session-duration': 'Durata dell’allenamento', 'avoid-exercises': 'Esercizi da evitare', equipment: 'Attrezzi', 'equipment-usage': 'Uso degli attrezzi', 'daily-activity': 'Attività della giornata', 'walking-steps': 'Passi a piedi', gender: 'Genere', body: 'Corpo', 'weight-goal': 'Peso obiettivo', muscle: 'Muscoli', 'coach-chat': 'Chat col coach', trainer: 'Allenatore', 'meal-scan': 'Foto al piatto', future: 'Il tuo futuro', lunch: 'Pranzo', notifications: 'Promemoria', widget: 'Widget', account: 'Salva il profilo' },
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
  down: '<path d="m6 9 6 6 6-6"/>',
  pen: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/>'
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
      starts: v.starts_at, ends: v.ends_at, seg: v.segment,
      branch: v.branch || null, ad: v.ad || '', change: v.change_note || '',
      n: k.n || 0, kpi: k, seen: v.seen || {}, camps: v.camps || [], pc: (SPR.pcRaw[sp.number] || {})[v.segment] || null
    };
  });
  if (many) SPR.units[String(sp.number)] = sprWhole(sp.variants.map(v => SPR.units[sp.number + v.segment]), sp.number);
}
// Somma di mappe {chiave: persone}.
const sprSumMaps = ms => { const o = {}; ms.forEach(m => Object.entries(m || {}).forEach(([k, n]) => { o[k] = (o[k] || 0) + n; })); return o; };
// Sottopercorsi di più colonne messe insieme: somma delle persone; un passo resta «non misurato» solo se lo è in tutte.
function sprMergePc(us) {
  const ps = us.map(u => u.pc).filter(Boolean);
  if (!ps.length) return null;
  const nm = new Set([...ps[0].nm].filter(k => ps.every(p => p.nm.has(k))));
  const rit = [];
  ps.forEach(p => p.ritorni.forEach(r => { const t = rit.find(x => x.d === r.d) || (rit.push({ d: r.d, n: 0, osservabili: 0 }), rit[rit.length - 1]); t.n += r.n; t.osservabili += r.osservabili; }));
  return { conti: sprSumMaps(ps.map(p => p.conti)), resti: sprSumMaps(ps.map(p => p.resti)), ritorni: rit, nm };
}
// Lo sprint intero come una colonna sola: somma delle sue varianti.
function sprWhole(us, number) {
  const sum = list => { const m = {}; list.forEach(([k, n]) => { m[k] = (m[k] || 0) + n; }); return Object.entries(m).map(([k, n]) => [k === 'null' ? null : k, n]); };
  const kpi = {}; us.forEach(u => Object.entries(u.kpi).forEach(([k, v]) => { kpi[k] = (kpi[k] || 0) + v; }));
  const b = us[0].branch, same = us.every(u => (u.branch && u.branch.id + '@' + u.branch.version) === (b && b.id + '@' + b.version));
  return { sprint: number, variant: null, whole: true, dal: us[0].dal, al: us[us.length - 1].al, starts: us[0].starts, ends: us[us.length - 1].ends,
    branch: same ? b : null, ad: [...new Set(us.map(u => u.ad).filter(Boolean))].join(' · '), change: '',
    n: us.reduce((s, u) => s + u.n, 0), kpi, seen: sprSumMaps(us.map(u => u.seen)), camps: sum(us.flatMap(u => u.camps)), pc: sprMergePc(us) };
}
const sprIdsOf = num => Object.keys(SPR.units).filter(id => SPR.units[id].sprint === num && !SPR.units[id].whole)
  .sort((a, b) => (SPR.units[a].variant || '').localeCompare(SPR.units[b].variant || ''));
const sprCols = () => [...sprIdsOf(SPR.sprint), ...SPR.added].slice(0, 4);
const sprSigla = id => { const x = SPR.units[id]; return x.sigla || (x.variant ? id : String(x.sprint)); };

async function sprLoad(numbers) {
  const need = numbers.filter(n => !SPR.pages[n]);
  if (!need.length) return;
  const [pg, pcr] = await Promise.all([sb.rpc('kpi_sprint_page', { p_numbers: need }), sb.rpc('kpi_sprint_percorsi', { p_numbers: need })]);
  const { data, error } = pg;
  if (error) throw error;
  // I sottopercorsi sono un di più: se la lettura fallisce la pagina resta com'era e lo dice.
  SPR.pcError = pcr.error || null;
  if (!pcr.error && pcr.data) {
    SPR.pcNodes = pcr.data.nodi || []; SPR.pcArrivo = new Set(pcr.data.in_arrivo || []);
    (pcr.data.sprints || []).forEach(sp => { SPR.pcRaw[sp.number] = {}; sp.variants.forEach(v => { SPR.pcRaw[sp.number][v.segment] = { conti: v.conti || {}, resti: v.resti || {}, ritorni: v.ritorni || [], nm: new Set(v.non_misurati || []) }; }); });
  }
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
    SPR.grid = await SprintGrid.load(sb);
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
    ${x.seg ? (SPR.edit === id ? sprDateEditor(id) : `<button class="sx-dt" data-spr-edit="${id}" title="Cambia le date">${sprItem('calendar', `${x.dal} → ${x.al}<span class="sx-pen">${sprIc('pen', 13)}</span>`)}</button>`) : sprItem('calendar', `${x.dal} → ${x.al}`)}${sprItem('branch', b ? esc(b.name) : '')}${sprItem('megaphone', esc(x.ad))}${sprItem('users', `<b>${x.n}</b>`)}
    ${x.change ? sprItem('change', esc(x.change)) : ''}</div>`;
}
// ── Date di una variante: giorno e ora; l'ora della fine vuota vale il giorno intero, come la mostra la scheda ──
const sprPad = n => String(n).padStart(2, '0');
const sprDay = d => `${d.getFullYear()}-${sprPad(d.getMonth() + 1)}-${sprPad(d.getDate())}`;
const sprHm = d => `${sprPad(d.getHours())}:${sprPad(d.getMinutes())}`;
function sprDateEditor(id) {
  const x = SPR.units[id], s = new Date(x.starts), e = new Date(x.ends);
  const midnight = !e.getHours() && !e.getMinutes();
  const v = SPR.editVals || { sd: sprDay(s), st: sprHm(s),
    ed: sprDay(midnight ? new Date(e.getFullYear(), e.getMonth(), e.getDate() - 1) : e), et: midnight ? '' : sprHm(e) };
  const row = (lab, d, t, dv, tv) => `<label class="sx-edl">${lab}</label><div class="sx-edr"><input type="date" name="${d}" value="${dv}"><input type="time" name="${t}" value="${tv}"></div>`;
  return `<div class="sx-ed">${row('Inizio', 'sd', 'st', v.sd, v.st)}${row('Fine', 'ed', 'et', v.ed, v.et)}
    <div class="sx-edh">Ora della fine vuota = tutto il giorno</div>${SPR.editErr ? `<div class="sx-ede">${esc(SPR.editErr)}</div>` : ''}
    <div class="sx-edb"><button class="sx-edc" data-spr-cancel>Annulla</button><button class="sx-eds" data-spr-save="${id}" ${SPR.saving ? 'disabled' : ''}>${SPR.saving ? 'Salvo…' : 'Salva'}</button></div></div>`;
}
async function sprSaveDates(id) {
  const box = document.querySelector('.sx-ed'), x = SPR.units[id];
  const v = {}; ['sd', 'st', 'ed', 'et'].forEach(k => { v[k] = box.querySelector(`[name=${k}]`).value; });
  SPR.editVals = v; SPR.editErr = null;
  if (!v.sd || !v.ed) { SPR.editErr = 'Servono il giorno di inizio e quello di fine'; render(); return; }
  const start = new Date(`${v.sd}T${v.st || '00:00'}`);
  const [y, m, d] = v.ed.split('-').map(Number);
  const end = v.et ? new Date(`${v.ed}T${v.et}`) : new Date(y, m - 1, d + 1);
  if (end <= start) { SPR.editErr = 'La fine deve venire dopo l’inizio'; render(); return; }
  SPR.saving = true; render();
  const { error } = await sb.rpc('sprint_variante_date', { p_number: x.sprint, p_segment: x.seg, p_starts_at: start.toISOString(), p_ends_at: end.toISOString() });
  SPR.saving = false;
  if (error) { console.error('sprint_variante_date', error); SPR.editErr = error.message || 'Salvataggio non riuscito'; render(); return; }
  SPR.edit = null; SPR.editVals = null;
  // Rilegge gli sprint in pagina: cambiano persone e numeri, e a volte anche la variante accanto.
  const nums = [...new Set(sprCols().map(c => SPR.units[c].sprint))];
  Object.keys(SPR.units).filter(k => nums.includes(SPR.units[k].sprint)).forEach(k => delete SPR.units[k]);
  nums.forEach(n => delete SPR.pages[n]);
  try { await sprLoad(nums); SPR.grid = await SprintGrid.load(sb); } catch (err) { console.error('kpi_sprint_page', err); SPR.error = err; }
  render();
}
function sprRow() {
  const c = sprCols();
  const add = c.length < 4 ? `<span class="sx-addw"><button class="sx-add" data-spr-open="add" aria-expanded="${SPR.menu === 'add'}">+ Aggiungi al confronto</button></span>` : '';
  return `<div class="sx-filaw rv"><div class="sx-fila">${c.map(sprCard).join('')}${add}</div>${SPR.menu === 'add' ? '<div class="rv-menu sx-gridm" data-spr-grid="add"></div>' : ''}</div>`;
}

// La griglia è il componente SprintGrid: accanto al titolo apre uno sprint, in «Aggiungi» mette una scheda in fila.
function sprMountGrid() {
  if (SPR.gridUi) { SPR.gridUi.destroy(); SPR.gridUi = null; }
  const host = document.querySelector('[data-spr-grid]');
  if (!host || !SPR.grid) return;
  const kind = host.dataset.sprGrid, own = sprIdsOf(SPR.sprint);
  SPR.gridUi = kind === 'sp'
    ? SprintGrid.mount(host, { sprints: SPR.grid, selected: [String(SPR.sprint)], mode: 'single', onChange: async (keys, key) => {
        const n = parseInt(key, 10);
        SPR.menu = null; SPR.sprint = n; SPR.added = []; SPR.open = null; SPR.feat = false;
        try { await sprLoad([n]); } catch (err) { console.error('kpi_sprint_page', err); SPR.error = err; }
        render();
      } })
    : SprintGrid.mount(host, { sprints: SPR.grid, selected: sprCols(), mode: 'multi', max: 4, canPick: key => !own.includes(key), onChange: async (keys, key) => {
        try { await sprLoad([parseInt(key, 10)]); } catch (err) { console.error('kpi_sprint_page', err); SPR.error = err; }
        SPR.added = keys.includes(key) ? [...SPR.added, key] : SPR.added.filter(k => k !== key);
        SPR.menu = null; render();
      } });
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
function sprNumbers(c = sprCols()) {
  const xs = c.map(id => SPR.units[id]), mirror = c.length === 2;
  const max = Math.max(5, ...SPR.KPIS.flatMap(k => xs.map(x => sprPct(x.kpi[k.k] || 0, x.n))));
  const head = (id, i, side) => `<div class="sx-hd ${side}"><span class="sx-sq" style="background:${sprColor(i)}"></span>${esc(sprSigla(id))}</div>`;
  const heads = mirror ? head(c[0], 0, 'sx-l') + '<div class="sx-mid sx-unit">su 100 persone</div>' + head(c[1], 1, 'sx-r')
    : '<div class="sx-mid sx-unit">su 100 persone</div>' + c.map((id, i) => head(id, i, '')).join('');
  const rows = SPR.KPIS.map(k => {
    const has = k.k === 'onb' ? xs.some(x => x.n && Object.keys(x.seen).length) : xs.some(x => x.n && x.pc);
    const lab = has ? `<button class="sx-rowbtn" data-spr-row="${k.k}" aria-expanded="${SPR.open === k.k}">${sprChev(SPR.open === k.k)}${k.t}</button>` : k.t;
    const vals = xs.map(x => sprPct(x.kpi[k.k] || 0, x.n));
    const cells = vals.map((v, i) => mirror ? sprSide(v, v / max, i, i ? 'sx-r' : 'sx-l') : sprColCell(v, v / max, i));
    const line = mirror ? cells[0] + `<div class="sx-mid">${lab}</div>` + cells[1] : `<div class="sx-mid">${lab}</div>` + cells.join('');
    return line + (SPR.open === k.k && has ? sprFunnel(c, xs, mirror, k.k) : '');
  }).join('');
  return `<section class="rv-card sx-sec"><div class="sx-g ${mirror ? 'sx-m' : 'sx-k'}" style="--n:${c.length}">${heads}${rows}</div></section>`;
}

// ── Passi delle domande: dove si fermano le persone ──
const sprStepsOf = b => (b.steps || []).map(s => s.step);
// Una sola lista di passi per tutte le colonne: il ramo della prima colonna che ne ha uno; se nessuna lo ha scritto, la dichiarazione più completa.
function sprRefSteps(xs) {
  const x = xs.find(x => x.branch);
  return x ? sprStepsOf(x.branch) : ((SPR.decls || []).map(sprStepsOf).sort((a, b) => b.length - a.length)[0] || []);
}
// Per ogni passo della lista, su 100 entrati: le persone che vedono la sua schermata (la corrispondenza passo-evento sta nel DB).
function sprQuestionSteps(xs) {
  return sprRefSteps(xs).map(k => [k, xs.map(x => x.n && Object.keys(x.seen).length ? { a: sprPct(x.seen[k] || 0, x.n), d: 0 } : null)]);
}
const sprStepLabel = k => SPR.L.step[k] || k;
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
function sprFunnel(c, xs, mirror, key) {
  if (key !== 'onb') return sprPathBox(c, xs, mirror, key);
  const rows = sprQuestionSteps(xs).map(([k, cells]) => ({ label: sprStepLabel(k), cells }));
  rows.push({ label: 'Finisce le domande', cells: xs.map(x => x.n ? { a: sprPct(x.kpi.onb || 0, x.n), d: 0 } : null) });
  return `<div class="sx-fbox" style="grid-column:1/-1">${sprFgrid(c.length, mirror, rows)}</div>`;
}

// ── Sottopercorsi: per ogni riga del funnel, i passi che portano al risultato e dove ci si ferma ──
// I passi sono dichiarati nel DB (kpi_percorso_nodi): la pagina li legge e li disegna, non ne conosce nessuno.
// Ogni passo conta le persone distinte che lo hanno fatto, in qualsiasi giorno; per questo non coincide per forza con la riga sopra (primi 7 giorni).
const sprDepth = (n, byId) => { let d = 0; for (let p = n.parent && byId[n.parent]; p; p = p.parent && byId[p.parent]) d++; return d; };
const sprHuman = v => String(v).replace(/_/g, ' ');
function sprNoteMsg(passo) { return SPR.pcArrivo.has(passo) ? 'misurato dal prossimo rilascio' : 'non registrato in questo periodo'; }
function sprPathRows(percorsi, xs, base) {
  const nodes = SPR.pcNodes.filter(n => percorsi.includes(n.percorso)), byId = {}; SPR.pcNodes.forEach(n => { byId[n.passo] = n; });
  const rows = [];
  const cellFor = (x, passo, count) => {
    if (!x.pc || !x.n) return null;
    if (x.pc.nm.has(passo)) return { msg: sprNoteMsg(passo) };
    return { a: sprPct(count, base(x)), d: 0, cnt: count, tip: count + (count === 1 ? ' persona' : ' persone') };
  };
  const emit = (n, depth) => {
    rows.push({ label: (depth ? '↳ ' : '') + n.label, depth, cells: xs.map(x => cellFor(x, n.passo, (x.pc && x.pc.conti[n.passo]) || 0)), stop: n.tipo === 'stop' });
    nodes.filter(c => c.parent === n.passo).sort((a, b) => a.ordine - b.ordine).forEach(c => emit(c, depth + 1));
    if (n.resto_label) rows.push({ label: '↳ ' + n.resto_label, depth: depth + 1, stop: true, cells: xs.map(x => cellFor(x, n.passo, (x.pc && x.pc.resti[n.passo]) || 0)) });
    if (n.split) {
      const keys = [...new Set(xs.flatMap(x => x.pc ? Object.keys(x.pc.conti).filter(k => k.startsWith(n.passo + ':')) : []))]
        .sort((a, b) => xs.reduce((s, x) => s + ((x.pc && x.pc.conti[b]) || 0), 0) - xs.reduce((s, x) => s + ((x.pc && x.pc.conti[a]) || 0), 0));
      if (keys.length) rows.push({ sep: 'Per origine' });
      keys.forEach(k => rows.push({ label: sprHuman(k.slice(n.passo.length + 1)), depth: 1, cells: xs.map(x => cellFor(x, n.passo, (x.pc && x.pc.conti[k]) || 0)) }));
    }
  };
  nodes.filter(n => !n.parent).sort((a, b) => a.ordine - b.ordine).forEach(n => emit(n, 0));
  return rows;
}
// «Torna un altro giorno»: giorni di calendario di Roma con almeno un evento dopo l'ingresso, su chi ha già vissuto quel giorno.
function sprReturnRows(xs) {
  const rows = [{ label: 'Entrato', cells: xs.map(x => x.n ? { a: 100, d: 0, cnt: x.n, tip: x.n + ' persone' } : null) }];
  for (let d = 1; d <= 7; d++) rows.push({ label: d === 1 ? 'Attivo il giorno dopo' : 'Attivo il giorno +' + d, depth: 1,
    cells: xs.map(x => { if (!x.n) return null; if (!x.pc) return null; const r = x.pc.ritorni.find(r => r.d === d);
      if (!r || !r.osservabili) return { msg: 'non ancora osservabile' };
      return { a: sprPct(r.n, r.osservabili), d: 0, cnt: r.n, tip: r.n + ' su ' + r.osservabili + ' che hanno già vissuto quel giorno' }; }) });
  return rows;
}
function sprPcFgrid(n, mirror, rows, cs) {
  const cell = (v, i, side) => {
    if (!v) return `<div class="sx-fc ${side}"></div>`;
    if (v.msg) return `<div class="sx-fc ${side}"><span class="sx-nm" title="${esc(v.msg)}">${esc(v.msg)}</span></div>`;
    const s = `background:${cs ? cs[i] : sprColor(i)}`, w = Math.max(0, Math.min(100, v.a));
    const bar = side === 'sx-l'
      ? `<span class="sx-fb sx-fbl"><span style="flex:${100 - w}"></span><span style="flex:${w};${s}"></span></span>`
      : `<span class="sx-fb"><span style="flex:${w};${s}"></span><span style="flex:${100 - w}"></span></span>`;
    const nums = `<span class="sx-fa" title="${esc(v.tip || '')}">${v.a}</span><span class="sx-fd">${v.cnt}</span>`;
    return `<div class="sx-fc ${side}">${side === 'sx-l' ? nums + bar : bar + nums}</div>`;
  };
  const lab = r => `<div class="sx-fm${r.stop ? ' sx-stop' : ''}" style="${mirror ? '' : 'padding-left:' + (8 + (r.depth || 0) * 14) + 'px'}">${esc(r.label)}</div>`;
  const body = rows.map(r => r.sep
    ? `<div class="sx-sep" style="grid-column:1/-1"><span>${esc(r.sep)}</span></div>`
    : mirror ? cell(r.cells[0], 0, 'sx-l') + lab(r) + cell(r.cells[1], 1, 'sx-r') : lab(r) + r.cells.map((v, i) => cell(v, i, 'sx-r')).join('')).join('');
  return `<div class="sx-g ${mirror ? 'sx-m' : 'sx-k'}" style="--n:${n}">${body}</div>`;
}
function sprPathBox(c, xs, mirror, key) {
  if (SPR.pcError) return `<div class="sx-fbox" style="grid-column:1/-1"><div class="sx-note">I passi di questa riga non si sono caricati: ${esc(SPR.pcError.message || '')}</div></div>`;
  const rows = key === 'ret' ? sprReturnRows(xs) : sprPathRows(SPR.PATHS[key] || [], xs, x => x.n);
  const note = key === 'ret' ? 'Persone con almeno un evento in quel giorno di calendario (Roma), su chi lo ha già vissuto.'
    : 'Persone distinte che fanno il passo, su 100 entrate, in qualsiasi giorno: la riga sopra conta solo i primi 7 giorni.';
  return `<div class="sx-fbox" style="grid-column:1/-1">${sprPcFgrid(c.length, mirror, rows)}<div class="sx-note">${note}</div></div>`;
}

// ── Primo uso: le due strade decise dalla scelta del widget, una accanto all'altra ──
// Ogni strada conta le persone che l'hanno scelta e, fra loro, chi arriva a ogni passo.
function sprPrimoUso(xs, n, mirror, cs, heads) {
  if (SPR.pcError || !xs.some(x => x.n && x.pc)) return '';
  const road = (percorso, root, title) => {
    const rows = sprPathRows([percorso], xs, x => (x.pc && x.pc.conti[root]) || 0);
    return `<div class="sx-road"><div class="sx-roadt">${title}</div>${sprPcFgrid(n, mirror, rows, cs)}</div>`;
  };
  return `<section class="rv-card sx-sec"><div class="sx-sep"><span>Primo uso</span></div>
    <div class="sx-g ${mirror ? 'sx-m' : 'sx-k'}" style="--n:${n}">${heads}</div>
    <div class="sx-roads">${road('primo_cibo', 'pc_scelta', 'Chi sceglie Cibo')}${road('primo_wk', 'pk_scelta', 'Chi sceglie Allenamento')}</div>
    <div class="sx-note">Su 100 persone che scelgono quella strada nel widget. I passi con eventi non ancora rilasciati dicono «misurato dal prossimo rilascio», non zero.</div></section>`;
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
  const xs = groups.map(g => { const us = g.ids.map(id => SPR.units[id]), kpi = {};
    us.forEach(u => { Object.entries(u.kpi).forEach(([k, v]) => kpi[k] = (kpi[k] || 0) + v); });
    return { branch: g.b, n: us.reduce((s, u) => s + u.n, 0), kpi, seen: sprSumMaps(us.map(u => u.seen)), pc: sprMergePc(us) }; });
  const cs = groups.map(g => sprColor(g.idx[0])), mirror = groups.length === 2;
  const refX = xs.find(x => x.branch && x.n);
  if (!refX) return '';
  const val = (x, key) => x.n ? sprPct(x.kpi[key] || 0, x.n) : null;
  const lines = sprQuestionSteps(xs).map(([k, cells]) => ({ block: 'Domande', label: sprStepLabel(k), cells: cells.map(v => v && { a: v.a, d: v.d, fixed: true }) }));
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
  return `<section class="rv-card sx-sec"><div class="sx-g ${mirror ? 'sx-m' : 'sx-k'}" style="--n:${groups.length}">${heads}</div>${sprFgrid(groups.length, mirror, rows, cs)}</section>${sprPrimoUso(xs, groups.length, mirror, cs, heads)}`;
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
    <h1 class="st-h1">${sp == null ? 'Sprint' : 'Sprint ' + sp}</h1>${SPR.nums ? `<span class="rv-sel"><button class="sx-spbtn" data-spr-open="sp" aria-expanded="${SPR.menu === 'sp'}" aria-label="Cambia sprint">${sprIc('down', 22)}</button>${SPR.menu === 'sp' ? '<div class="rv-menu sx-gridm" data-spr-grid="sp"></div>' : ''}</span>` : ''}</div>`;
}

let sprBound = false;
function attachSprintPage() {
  if (state.page !== 'sprint') return;
  sprMountGrid();
  sprAnchorAdd();
  if (sprBound) return;
  sprBound = true;
  document.addEventListener('keydown', e => {
    if (state.page !== 'sprint' || e.key !== 'Escape') return;
    if (SPR.menu) { SPR.menu = null; render(); } else if (SPR.edit && !SPR.saving) { SPR.edit = null; SPR.editVals = null; SPR.editErr = null; render(); }
  });
  document.addEventListener('click', async e => {
    if (state.page !== 'sprint') return;
    const t = e.target.closest('button');
    if (e.target.closest('.rv-menu')) return;
    if (!t || !t.closest('.sx-page')) { if (SPR.menu) { SPR.menu = null; render(); } return; }
    const d = t.dataset;
    if (d.sprSave) { if (!SPR.saving) sprSaveDates(d.sprSave); return; }
    if ('sprCancel' in d) { SPR.edit = null; SPR.editVals = null; SPR.editErr = null; render(); return; }
    if (d.sprEdit) { SPR.edit = d.sprEdit; SPR.editVals = null; SPR.editErr = null; SPR.menu = null; render(); return; }
    if (d.sprOpen) { SPR.menu = SPR.menu === d.sprOpen ? null : d.sprOpen; render(); return; }
    SPR.menu = null;
    if (d.sprRow) SPR.open = SPR.open === d.sprRow ? null : d.sprRow;
    else if ('sprFeat' in d) SPR.feat = !SPR.feat;
    else if (d.sprRm) SPR.added = SPR.added.filter(v => v !== d.sprRm);
    else if ('sprRetry' in d) { fetchSprintPage(); return; }
    render();
  });
}
