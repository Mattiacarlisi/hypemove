// Pagina «Overview»: una testa (sprint o variante + periodo) che comanda ogni riquadro; sotto i riquadri grandi a tutta
// metà larghezza, due per riga (Prove gratuite, funnel su 100 persone, Spesa e incassi, Retention), poi i quadrati piccoli, fra cui Attivazione per sprint e
// Sprint vs record. Ogni riquadro grande, toccato, apre la sua pagina con lo stesso sprint.
const OV = {
  key: null,          // scelta della griglia: '25' = sprint intero, '24b' = variante
  period: 'oggi',     // 'oggi' | 'ieri' | 'sprint'
  menu: false, gridUi: null, sq: null, days: {}, loading: false, error: null
};
const OV_PERIODS = [['oggi', 'Oggi'], ['ieri', 'Ieri'], ['sprint', 'Sprint']];
const OV_DAY = 864e5;

// ── Dati ──
const ovNum = key => parseInt(key, 10);
const ovIds = key => /[a-z]$/.test(key) ? [key] : sprIdsOf(ovNum(key));
const ovSprintRow = n => (state.sprints || []).find(s => s.number === n);
// Riga della tabella sprints per una scelta: lo sprint intero per numero, una variante per giorno d'inizio e numero nel nome.
function ovRowOf(key) {
  if (!/[a-z]$/.test(key)) return ovSprintRow(ovNum(key));
  const u = SPR.units[key], day = u && romeDay(u.starts), n = String(ovNum(key));
  return (state.sprints || []).find(s => String(s.inizio).slice(0, 10) === day && (s.number === ovNum(key) || (String(s.nome).match(/\d+/) || [])[0] === n)) || null;
}
// Sprint d'apertura: quello in cui cade adesso; se ha meno di SPRINT_MIN_BASE persone, quello prima (stessa regola di Sprint vs record).
async function ovStartKey() {
  const now = new Date(), nums = Object.keys(SPR.nums || {}).map(Number).sort((a, b) => b - a);
  const live = nums.filter(n => { const r = ovSprintRow(n); return r && new Date(ptStamp(String(r.inizio).slice(0, 10), r.inizio_ora).replace(' ', 'T')) <= now; });
  const [cur, prev] = live.length ? live : nums;
  await sprLoad([cur]);
  const n = sprIdsOf(cur).reduce((s, id) => s + SPR.units[id].n, 0);
  return String(n < SPRINT_MIN_BASE && prev != null ? prev : cur);
}

async function ovFetch() {
  OV.loading = true; OV.error = null; render();
  try {
    if (!SPR.nums) await fetchSprintPage();
    if (!state.sprints) await fetchSprints();
    if (OV.key == null) OV.key = await ovStartKey();
    await sprLoad([ovNum(OV.key)]);
    ovRetention();
  } catch (e) { console.error('ovFetch', e); OV.error = e.message || String(e); }
  OV.loading = false; render();
}
function ovRetention() {
  const sp = ovRowOf(OV.key);
  if (!sp || state.rvSp === sp.id) return;
  state.rvSp = sp.id;
  state.rvVs = state.rvVs.filter(id => id !== sp.id);
  fetchRetentionDaily();
}

// «Spesa cumulata e incassi» legge lo sprint dalla scelta della pagina Stats: gruppo per lo sprint intero, riga per la variante.
// La scelta si imposta prima della prima lettura, così i dati arrivano già dello sprint giusto.
function ovStatsSync() {
  if (OV.key == null) return;
  const row = /[a-z]$/.test(OV.key) ? ovRowOf(OV.key) : null;
  const want = row ? 'r:' + row.id : 'g:' + ovNum(OV.key);
  if (!stats.sprints && !stats.loading && !stats.data && stats.scopeKey !== want) stats.scopeKey = want;
  statsEnsure();
  if (stats.loading || !stats.sprints || stats.scopeKey === want) return;
  if (row) statsSelectSprint(row.id); else statsSelectGroup(want);
}
function ovMoney() {
  let card;
  if (stats.error && !stats.data) card = `<div class="st-card st-big" data-st-card="money"><div class="st-title">${ST_TITLES.money}</div><div class="pt-err-t">${esc(stats.error)}</div><button class="pt-retry" data-ov-stats-retry>Riprova</button></div>`;
  else if (!stats.data) card = stSkeletonCard('money', ST_TITLES.money, true);
  else { const { c } = stCards(stats.data); card = stCardHtml({ key: 'money', big: true, title: ST_TITLES.money, ...c.money }); }
  return `<section class="rv-card ov-money">${card}</section>`;
}

// ── Finestra: lo sprint (o la variante) tagliato sul periodo ──
function ovWin(period) {
  const us = ovIds(OV.key).map(id => SPR.units[id]).filter(Boolean);
  if (!us.length) return null;
  const s = new Date(Math.min(...us.map(u => +new Date(u.starts)))), e = new Date(Math.max(...us.map(u => +new Date(u.ends))));
  const now = new Date(), mid = new Date(now); mid.setHours(0, 0, 0, 0);
  let a = s, b = new Date(Math.min(+e, +now));
  if (period === 'oggi') a = new Date(Math.max(+s, +mid));
  if (period === 'ieri') { a = new Date(Math.max(+s, +mid - OV_DAY)); b = new Date(Math.min(+e, +mid)); }
  const days = Math.max(1, Math.round((+e - +s) / OV_DAY));
  return { a, b, s, e, empty: b <= a, day: Math.max(0, Math.min(days, Math.floor((Math.min(+now, +e - 1) - +s) / OV_DAY) + 1)), days };
}

// Numeri di un giorno: kpi_sprint_page con l'intervallo, una lettura per sprint e finestra.
async function ovDayLoad(n, w, key) {
  OV.days[key] = 'loading';
  try {
    const { data, error } = await sb.rpc('kpi_sprint_page', { p_numbers: [n], p_from: w.a.toISOString(), p_to: w.b.toISOString() });
    if (error) throw error;
    OV.days[key] = ((data.sprints || [])[0] || { variants: [] }).variants;
  } catch (e) { console.error('kpi_sprint_page giorno', e); OV.days[key] = null; OV.error = e.message || String(e); }
  render();
}
// Colonne del funnel: le varianti della scelta, ognuna tagliata sulla finestra del periodo.
function ovFunnelIds(w, period) {
  const ids = ovIds(OV.key).filter(id => SPR.units[id]);
  if (period === 'sprint') return ids;
  const n = ovNum(OV.key), key = n + '|' + period + '|' + w.a.toISOString();
  const vs = OV.days[key];
  if (vs === undefined) { setTimeout(() => ovDayLoad(n, w, key), 0); return []; }
  if (!Array.isArray(vs)) return [];
  return ids.map(id => {
    const u = SPR.units[id], v = vs.find(x => (x.segment || null) === (u.variant || vs[0].segment)) || { kpi: { n: 0 }, seen: {} };
    const oid = 'ov:' + id + ':' + key;
    SPR.units[oid] = { ...u, sigla: u.variant ? id : String(u.sprint), n: v.kpi.n || 0, kpi: v.kpi, seen: v.seen || {}, whole: true };
    return oid;
  });
}

// ── Testa ──
const ovIc = (n, px = 18) => sprIc(n, px);
function ovHead(w, n) {
  const key = OV.key, many = /[a-z]$/.test(key);
  const name = key == null ? '' : `Sprint ${ovNum(key)}${many ? key.slice(-1) : ''}`;
  const cur = ovPeriod();
  const pills = OV_PERIODS.map(([k, l]) => `<button class="ov-pill${cur === k ? ' on' : ''}" data-ov-period="${k}" aria-pressed="${cur === k}" ${ovDayOk(k) ? '' : 'disabled'}>${l}</button>`).join('');
  return `<div class="ov-head">
    <button class="nav-toggle nav-toggle-desk" data-nav-toggle title="${state.navCollapsed ? 'Mostra il menu' : 'Nascondi il menu'}" aria-label="Mostra o nascondi il menu">${NAV_PANEL_ICON}</button>
    <span class="rv-sel ov-spw"><button class="ov-sp" data-ov-open aria-expanded="${OV.menu}" aria-label="Cambia sprint">
      <span class="ov-spn">${esc(name)}</span>
      ${w ? `<span class="ov-it">${ovIc('calendar')}<b>${w.day}</b><small>/${w.days}</small></span>` : ''}
      <span class="ov-it">${ovIc('users')}<b>${n == null ? '' : n.toLocaleString('it-IT')}</b></span>
      <span class="ov-chev">${ovIc('down', 20)}</span></button>
      ${OV.menu ? '<div class="rv-menu sx-gridm ov-gridm" data-ov-grid></div>' : ''}</span>
    <div class="ov-pills" role="group" aria-label="Periodo">${pills}</div></div>`;
}

// ── Riquadri ──
// Ogni riquadro grande dichiara il periodo più corto che sa leggere: 'day' segue la pillola, 'sprint' prende sempre lo
// sprint intero. Con Oggi o Ieri scelti, un riquadro 'sprint' porta il calendario barrato accanto alla freccia.
const OV_TILES = [
  { go: 'premium', grain: 'day', html: () => premiumTimelineCard() },
  { go: 'sprint', grain: 'day', html: c => ovFunnel(c.fids) },
  { go: 'stats', grain: 'sprint', html: () => ovMoney() },
  { go: 'retention', grain: 'sprint', html: () => ovRetentionCard() }
];
// Un giorno fuori dalle date dello sprint scelto non si può scegliere: la sua pillola è spenta e vale lo sprint intero.
const ovDayOk = k => k === 'sprint' || !!(OV.key != null && SPR.pages[ovNum(OV.key)] && !ovWin(k).empty);
const ovPeriod = () => ovDayOk(OV.period) ? OV.period : 'sprint';
const ovPeriodOf = grain => grain === 'day' ? ovPeriod() : 'sprint';
const OV_NODAY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M2 2l20 20"/></svg>';
const ovNoDay = grain => ovPeriodOf(grain) !== ovPeriod() ? `<span class="ov-noday" aria-label="Qui vale tutto lo sprint">${OV_NODAY}</span>` : '';
const ovBig = (t, c) => `<div class="ov-big" data-ov-go="${t.go}" role="link" tabindex="0">${t.html(c)}<span class="ov-go">${ovNoDay(t.grain)}<span class="ov-arr">${ovIc('chev', 20)}</span></span></div>`;
// Quadrato piccolo: toccando la testata si allarga a tutta larghezza in cima ai piccoli, ritoccandola torna piccolo.
const ovSq = (k, html) => `<div class="ov-sqw${OV.sq === k ? ' ov-open' : ''}" data-ov-sq="${k}" style="view-transition-name:ov-sq-${k}">${html}</div>`;
function ovFunnel(ids) {
  return `<section class="rv-card ov-fn"><h2 class="pt-title">Funnel</h2>${ids && ids.length ? sprNumbers(ids).replace(/^<section class="rv-card sx-sec">|<\/section>$/g, '') : '<div class="fun-empty-ring spin"></div>'}</section>`;
}
function ovRetentionCard() {
  const r = rvRow(state.rvSp), people = r ? r.n : 0;
  let body;
  if (state.retDLoading || !state.retDSprints) body = '<div class="rv-skel" style="height:300px"></div>';
  else if (state.retDError) body = `<div class="pt-err-t">${esc(state.retDError)}</div>`;
  else if (!r || r.max_day < 1) body = `<div class="ov-none ov-none-t">${ovIc('calendar', 40)}<b>Nessuno ha ancora vissuto il giorno 1</b></div>`;
  else body = rvCards() + rvChart();
  // Le persone sono quelle entrate nello sprint scelto: la stessa coorte del numero in testa alla pagina.
  const cap = r ? `<div class="ov-rv-cap">${people.toLocaleString('it-IT')} persone entrate nello sprint</div>` : '';
  return `<section class="rv-card ov-rv"><h2 class="pt-title">Retention</h2>${cap}<div class="rv">${body}</div></section>`;
}
function ovGrowth() {
  return `<div class="card ov-sq"><div class="ov-sqh"><div class="card-title">Crescita utenti totali</div><div class="ov-seg">${[30, 60, 90, 0].map(r => `<button class="filter-btn ${state.growthRange === r ? 'active' : ''}" data-growth-range="${r}">${r || 'Tutto'}</button>`).join('')}</div></div>
    ${state.extraCharts?.growth?.length ? growthChart(state.extraCharts.growth, state.growthRange) : chartPlaceholder()}</div>`;
}
function ovWeekly() {
  return `<div class="card ov-sq"><div class="ov-sqh"><div class="card-title">Workout settimanali</div><div class="ov-seg">${[4, 8, 12, 16].map(x => `<button class="filter-btn ${state.weeklyRange === x ? 'active' : ''}" data-weekly-range="${x}">${x}sett</button>`).join('')}</div></div>
    ${state.extraCharts?.weekly_workouts?.length ? weeklyWorkoutsChart(state.extraCharts.weekly_workouts, state.weeklyRange) : chartPlaceholder()}</div>`;
}

function pageOverview() {
  if (!OV.loading && !OV.error && (!SPR.nums || OV.key == null)) setTimeout(ovFetch, 0);
  const per = ovPeriodOf('day'), w = OV.key != null && SPR.pages[ovNum(OV.key)] ? ovWin(per) : null;
  const fids = w ? ovFunnelIds(w, per) : [];
  const n = w ? fids.reduce((s, id) => s + (SPR.units[id].n || 0), 0) : null;
  // Le card esistenti ricevono la scelta della testa: finestra per le prove, sprint per record e retention.
  state.ptlWindow = w ? { from: romeDay(w.a), to: romeDay(new Date(Math.max(+w.a, +w.b - 1))), t0: romeStamp(w.empty ? w.b : w.a), t1: romeStamp(w.b) } : null;
  const sp = OV.key != null ? ovRowOf(OV.key) : null;
  const hasRec = !!(sp && state.scoreboard && state.scoreboard.some(r => r.id === sp.id));
  if (hasRec) state.scoreSel = sp.id;
  state.scoreLocked = true;
  const rec = hasRec || !state.scoreboard ? sprintScoreboardCard()
    : `<section class="sbr-card"><div class="sbr-head"><h2 class="sbr-title">Sprint vs record</h2></div><div class="ov-none">${ovIc('calendar', 40)}</div></section>`;
  if (OV.error) return `${ovHead(null, null)}<section class="rv-card"><div class="pt-err-t">${esc(OV.error)}</div><button class="pt-retry" data-ov-retry>Riprova</button></section>`;
  if (OV.key != null) setTimeout(ovStatsSync, 0);
  return `${ovHead(w, n)}
    <div class="ov-bigs">${OV_TILES.map(t => ovBig(t, { fids })).join('')}</div>
    <div class="ov-small">${ovSq('att', sprintActivationCard())}${ovSq('rec', rec)}${ovSq('growth', ovGrowth())}${ovSq('weekly', ovWeekly())}${ovSq('feedback', feedbackCard())}${ovSq('ai', aiChatsCard())}${ovSq('liked', likedExercisesCard())}</div>`;
}

// ── Gesti ──
function ovMountGrid() {
  if (OV.gridUi) { OV.gridUi.destroy(); OV.gridUi = null; }
  const host = document.querySelector('[data-ov-grid]');
  if (!host || !SPR.grid) return;
  OV.gridUi = SprintGrid.mount(host, { sprints: SPR.grid, selected: [OV.key], mode: 'single', variants: true, onChange: async (keys, key) => {
    OV.menu = false; OV.key = key;
    try { await sprLoad([ovNum(key)]); } catch (e) { OV.error = e.message || String(e); }
    ovRetention(); render();
  } });
}
let ovBound = false;
function attachOverview() {
  if (state.page !== 'overview') return;
  ovMountGrid();
  if (stats.data) drawStatsCharts();
  if (ovBound) return;
  ovBound = true;
  document.addEventListener('keydown', e => { if (state.page === 'overview' && e.key === 'Escape' && OV.menu) { OV.menu = false; render(); } });
  document.addEventListener('click', e => {
    if (state.page !== 'overview' || e.target.closest('.rv-menu')) return;
    const t = e.target.closest('button'), d = t ? t.dataset : {};
    if (t && 'ovOpen' in d) { OV.menu = !OV.menu; render(); return; }
    if (OV.menu) { OV.menu = false; render(); return; }
    if (t && d.ovPeriod) { OV.period = d.ovPeriod; render(); return; }
    if (t && 'ovRetry' in d) { ovFetch(); return; }
    if (t && 'ovStatsRetry' in d) { stats.error = null; fetchStats(); return; }
    const sq = e.target.closest('[data-ov-sq]');
    if (sq && !t && e.target.closest('.card-title, .ov-sqh, .card > div:first-child, .sa-head, .sbr-head')) {
      const k = sq.dataset.ovSq, go = () => { OV.sq = OV.sq === k ? null : k; render(); };
      if (document.startViewTransition && !PT_REDUCED()) document.startViewTransition(go); else go();
      return;
    }
    const big = e.target.closest('[data-ov-go]');
    if (big && !e.target.closest('button, a, input, select, .pt-menu')) ovGo(big.dataset.ovGo);
  });
}
// Dal riquadro alla sua pagina, con lo sprint scelto in testa.
function ovGo(page) {
  if (page === 'sprint') { SPR.sprint = ovNum(OV.key); SPR.added = []; SPR.open = null; }
  document.querySelector(`[data-nav="${page}"]`)?.click();
}
