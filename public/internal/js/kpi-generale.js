// Pagina «Generale»: mese, trimestre, anno o date scelte (dal giorno al giorno), periodo in corso compreso.
// Concept approvato il 16/12/2026: app/_specs/design-flows/kpi-generale/concept-v1 (artifact «HypeMove generale»).
// Dati: RPC kpi_generale (una riga per mese, con i paesi); trimestri e anno li somma la pagina. Le date scelte vengono da
// kpi_generale_date (stesso conto dei mesi, più lo stesso numero di giorni subito prima per il confronto). Cartina in js/kpi-mappa.js.
// Modi: 'm' mese, 'q' trimestre, 'y' anno, 'r' date scelte.
const GX = { data: null, loading: false, error: null, mode: 'm', sel: null, ro: null, bound: false, zoom: innerWidth < 600 ? 'e' : 'w', igv: 'tot',
  range: { da: null, a: null, data: null, loading: false, error: null, req: 0 } };
const GX_MN = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
const GX_MS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
// igit / igen = first open arrivati dal link della pagina Instagram italiana / inglese (bio e messaggio dopo «app»):
// kpi_generale li prende con canale_arrivo(), che li tiene fuori dagli annunci Meta.
const GX_K = ['vis', 'ins', 'fo', 'org', 'meta', 'igit', 'igen', 'ios', 'tr', 'pay', 'dir', 'net', 'spend', 'subs'];

async function fetchGenerale(silent) {
  if (!silent) { GX.loading = true; GX.error = null; render(); }
  try {
    const { data, error } = await sb.rpc('kpi_generale', { p_year: null });
    if (error) throw error;
    GX.data = data; GX.error = null;
  } catch (e) { console.error('kpi_generale', e); if (!silent || !GX.data) GX.error = e; }
  GX.loading = false; render();
  if (silent && GX.mode === 'r' && GX.range.da) gxFetchRange(true);
}
// Date scelte: dal giorno R.da al giorno R.a compresi ('AAAA-MM-GG'). Conta solo l'ultima richiesta partita.
async function gxFetchRange(silent) {
  const R = GX.range, req = ++R.req;
  if (!silent) { R.loading = true; R.error = null; render(); }
  try {
    const { data, error } = await sb.rpc('kpi_generale_date', { p_da: R.da, p_a: R.a });
    if (error) throw error;
    if (req !== R.req) return;
    R.data = data; R.error = null;
  } catch (e) { if (req !== R.req) return; console.error('kpi_generale_date', e); if (!silent || !R.data) { R.error = e; R.data = null; } }
  R.loading = false; render();
}
const gxIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function gxSetRange(da, a) {
  if (a < da) [da, a] = [a, da];
  const R = GX.range; R.da = da; R.a = a; gxFetchRange();
}
function gxPreset(n) { const t = gxDate(GX.data.oggi); gxSetRange(gxIso(new Date(t.getFullYear(), t.getMonth(), t.getDate() - n + 1)), gxIso(t)); }

// ── Periodi: mesi dal database, trimestri e anno sommati qui, date scelte da kpi_generale_date ──
// Ogni periodo ha name (chip), title (titolo), nel («a dicembre», «nel 2026», «dal 12/12 al 19/12») e tutto («in tutto dicembre»).
const gxDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
function gxNum(r, o) {
  GX_K.forEach(k => { o[k] = r[k] == null ? null : Number(r[k]); });
  o.spendFin = r.spend_finance; o.paesi = r.paesi || null; o.ig = r.ig || null;
  return o;
}
function gxMonths() {
  const d = GX.data, today = gxDate(d.oggi), cm = today.getMonth() + 1;
  return d.mesi.map(r => {
    const i = r.m - 1, live = d.anno === today.getFullYear() && r.m === cm, dim = new Date(d.anno, r.m, 0).getDate(), n = GX_MN[i].toLowerCase();
    return gxNum(r, { i, name: GX_MN[i], short: GX_MS[i], title: `${GX_MN[i]} ${d.anno}`, nel: `a ${n}`, tutto: `in tutto ${n}`,
      live, days: live ? `${today.getDate()} giorni su ${dim}` : '', start: new Date(d.anno, i, 1), end: new Date(d.anno, r.m, 0) });
  });
}
// somma di più mesi (trimestre, anno): gli abbonati sono quelli dell'ultimo mese
function gxSum(a, o) {
  GX_K.forEach(k => { o[k] = k === 'subs' ? a[a.length - 1].subs : a.every(x => x[k] == null) ? null : a.reduce((s, x) => s + (x[k] || 0), 0); });
  o.foFrom = a.findIndex(x => x.fo != null);
  o.paesi = a.every(x => x.paesi == null) ? null : [].concat(...a.map(x => x.paesi || []));
  o.ig = gxIgSum(a.map(x => x.ig).filter(Boolean));
  o.spendFin = a.some(x => x.spendFin); o.live = a.some(x => x.live); o.start = a[0].start; o.end = a[a.length - 1].end;
  if (o.live) { const today = gxDate(GX.data.oggi), q1 = new Date(o.end.getFullYear(), o.end.getMonth() + 1, 1); o.days = `${Math.round((today - o.start) / 864e5) + 1} giorni su ${Math.round((q1 - o.start) / 864e5)}`; }
  return o;
}
function gxQuarters(ms) {
  const out = [], y = GX.data.anno;
  for (let q = 0; q * 3 < ms.length; q++) {
    const name = `${q + 1}° trimestre`;
    out.push(gxSum(ms.slice(q * 3, q * 3 + 3), { i: q, name, short: `T${q + 1}`, title: `${name} ${y}`, nel: `nel ${name}`, tutto: `in tutto il ${name}` }));
  }
  return out;
}
function gxYear(ms) { const y = GX.data.anno; return gxSum(ms, { i: 0, name: String(y), short: String(y), title: `Il ${y}`, nel: `nel ${y}`, tutto: `in tutto il ${y}` }); }
function gxRangeName(da, a) {
  const d1 = gxDate(da), d2 = gxDate(a), M = x => GX_MN[x.getMonth()].toLowerCase();
  if (da === a) return `${d1.getDate()} ${M(d1)} ${d1.getFullYear()}`;
  if (d1.getMonth() === d2.getMonth() && d1.getFullYear() === d2.getFullYear()) return `${d1.getDate()}–${d2.getDate()} ${M(d2)} ${d2.getFullYear()}`;
  return `${d1.getDate()} ${M(d1)}${d1.getFullYear() !== d2.getFullYear() ? ' ' + d1.getFullYear() : ''} – ${d2.getDate()} ${M(d2)} ${d2.getFullYear()}`;
}
// date scelte: il periodo e, per il confronto, lo stesso numero di giorni subito prima (kpi_generale_date.cur / prev)
function gxRangeP(D) {
  const n = D.giorni, today = gxDate(D.oggi), gg = `${n} ${n === 1 ? 'giorno' : 'giorni'}`;
  const one = (r, da, a, live) => { const nm = gxRangeName(da, a), d1 = gxDate(da), d2 = gxDate(a);
    return gxNum(r, { i: 0, name: nm, short: nm, title: nm[0].toUpperCase() + nm.slice(1), nel: da === a ? `il ${gxDay(da)}` : `dal ${gxDay(da)} al ${gxDay(a)}`,
      tutto: da === a ? `il ${gxDay(da)}` : `dal ${gxDay(da)} al ${gxDay(a)}`, live, days: `${gg}${live ? ', fino a oggi' : ''}`, start: d1, end: d2 }); };
  const prevA = gxIso(new Date(gxDate(D.da).getTime() - 864e5)), prevDa = D.prev.da;
  const x = one(D.cur, D.da, D.a, gxDate(D.a) >= today), pv = one(D.prev, prevDa, prevA, false);
  pv.vsName = `${n === 1 ? 'il giorno prima' : `i ${gg} prima`} (${pv.nel})`;
  return { x, pv };
}
const gxPeriods = () => { const ms = gxMonths(); return GX.mode === 'q' ? gxQuarters(ms) : ms; };
// Il periodo aperto e quello con cui si confronta. Anno: nessun confronto (prima del 2026 non ci sono dati).
function gxCur() {
  if (GX.mode === 'y') return { x: gxYear(gxMonths()), pv: null };
  if (GX.mode === 'r') return GX.range.data ? gxRangeP(GX.range.data) : { x: null, pv: null };
  const ps = gxPeriods();
  if (GX.sel == null || GX.sel >= ps.length) GX.sel = ps.length - 1;
  return { x: ps[GX.sel], pv: ps[GX.sel - 1] || null };
}
// Grafici e tabella: mesi (trimestri nel modo trimestre); acceso il periodo aperto, o i mesi che l'anno o le date toccano.
const gxChartPs = () => gxPeriods();
function gxOn() {
  if (GX.mode === 'm' || GX.mode === 'q') return [GX.sel];
  const ms = gxMonths();
  if (GX.mode === 'y') return ms.map(m => m.i);
  const R = GX.range; if (!R.da) return [];
  const a = gxDate(R.da), b = gxDate(R.a);
  return ms.filter(m => m.end >= a && m.start <= b).map(m => m.i);
}

// ── Formati ──
const gxNf = new Intl.NumberFormat('it-IT');
const gxN = v => v == null ? '—' : gxNf.format(Math.round(v));
const gxEur = v => v == null ? '—' : new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: v >= 1000 ? 0 : 2, minimumFractionDigits: v >= 1000 ? 0 : 2 }).format(v);
const gxPct = (a, b) => a == null || !b ? null : 100 * a / b;
const gxPs = v => v == null ? '—' : v === 0 ? '0%' : (v < 10 ? v.toLocaleString('it-IT', { maximumFractionDigits: 2, minimumFractionDigits: v < 1 ? 2 : 1 }) : Math.round(v)) + '%';
const gxRate = x => ({ tr: gxPct(x.tr, x.fo), pay: gxPct(x.pay, x.fo), org: gxPct(x.org, x.fo), ins: gxPct(x.ins, x.vis),
  cpp: x.pay ? x.spend / x.pay : null, cpf: x.fo ? x.spend / x.fo : null, roas: x.spend ? x.net / x.spend : null });
const gxDay = s => { const d = gxDate(s); return `${d.getDate()}/${d.getMonth() + 1}`; };
// Differenza col periodo prima: punti per le percentuali; per i conteggi solo a periodo chiuso. «neu» = senza giudizio (spesa).
function gxDelta(cur, prev, kind, live) {
  if (cur == null || prev == null) return '';
  if (kind === 'pp') { const d = cur - prev; if (Math.abs(d) < 0.005) return '<span class="gx-d gx-eq">=</span>'; return `<span class="gx-d ${d > 0 ? 'gx-up' : 'gx-dn'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d).toLocaleString('it-IT', { maximumFractionDigits: 2 })} pt</span>`; }
  if (live || !prev) return '';
  const d = 100 * (cur - prev) / prev; if (Math.abs(d) < 0.5) return '<span class="gx-d gx-eq">=</span>';
  const good = kind === 'cost' ? d < 0 : d > 0;
  return `<span class="gx-d ${kind === 'neu' ? 'gx-eq' : good ? 'gx-up' : 'gx-dn'}">${d > 0 ? '▲' : '▼'} ${Math.round(Math.abs(d))}%</span>`;
}

// ── Pagina ──
function pageGenerale() {
  const modes = [['m', 'Mese'], ['q', 'Trimestre'], ['y', 'Anno'], ['r', 'Date']];
  const head = `<div class="st-head rv gx-head"><button class="nav-toggle nav-toggle-desk" data-nav-toggle title="${state.navCollapsed ? 'Mostra il menu' : 'Nascondi il menu'}" aria-label="Mostra o nascondi il menu">${NAV_PANEL_ICON}</button>
    <h1 class="st-h1">Generale</h1><div class="gx-seg" role="group" aria-label="Periodo">${modes.map(([id, l]) => `<button data-gx-mode="${id}" aria-pressed="${GX.mode === id}">${l}</button>`).join('')}</div></div>`;
  if (GX.error && !GX.data) return `<div class="st-page gx-page rv">${head}<section class="rv-card"><div class="pt-err-t">Errore nel caricamento</div><button class="pt-retry" data-gx-retry>Riprova</button></section></div>`;
  if (!GX.data) return `<div class="st-page gx-page rv">${head}<section class="rv-card"><div class="fun-empty-ring spin"></div></section></div>`;
  const R = GX.range, { x, pv } = gxCur();
  // fila sotto il titolo: i periodi da toccare, oppure (date scelte) i due giorni e le scorciatoie
  let chips;
  if (GX.mode === 'r') {
    const pres = [7, 14, 30].map(n => { const t = gxDate(GX.data.oggi), da = gxIso(new Date(t.getFullYear(), t.getMonth(), t.getDate() - n + 1));
      return `<button data-gx-preset="${n}" aria-pressed="${R.da === da && R.a === GX.data.oggi}">Ultimi ${n} giorni</button>`; }).join('');
    chips = `<div class="gx-range"><label>Dal<input type="date" id="gx-da" value="${R.da || ''}" max="${GX.data.oggi}"></label><label>Al<input type="date" id="gx-a" value="${R.a || ''}" max="${GX.data.oggi}"></label></div>
      <div class="gx-chips" role="group" aria-label="Scorciatoie">${pres}</div>`;
  } else if (GX.mode === 'y') chips = `<div class="gx-chips" role="group" aria-label="Anno"><button aria-pressed="true">${GX.data.anno}${gxMonths().some(m => m.live) ? '<span class="gx-live" title="in corso"></span>' : ''}</button></div>`;
  else chips = `<div class="gx-chips" role="group" aria-label="Scegli il periodo">${gxPeriods().map(p => `<button aria-pressed="${p.i === GX.sel}" data-gx-sel="${p.i}">${p.name}${p.live ? '<span class="gx-live" title="in corso"></span>' : ''}</button>`).join('')}</div>`;
  if (!x) {
    const body = R.error ? `<div class="pt-err-t">Errore nel caricamento</div><button class="pt-retry" data-gx-rretry>Riprova</button>` : '<div class="fun-empty-ring spin"></div>';
    return `<div class="st-page gx-page rv">${head}<h2 class="gx-title">Date scelte</h2><p class="gx-sub">Scegli dal giorno al giorno: si aggiornano tutti i numeri della pagina.</p>${chips}<section class="rv-card">${body}</section></div>`;
  }
  const r = gxRate(x), rp = pv ? gxRate(pv) : {}, L = x.live;
  const vs = !pv ? '' : GX.mode === 'r' ? pv.vsName : GX.mode === 'm' ? pv.name.toLowerCase() : `il ${pv.name}`;
  const sub = x.fo == null ? 'I first open si misurano da marzo 2026.'
    : `${gxN(x.fo)} persone nuove${(GX.mode === 'q' || GX.mode === 'y') && x.foFrom > 0 ? ' (first open solo da marzo)' : ''}${x.org ? `, ${gxN(x.org)} arrivate senza annuncio (${gxPs(r.org)})` : ''}${x.days ? ` · ${x.days}` : ''}${vs ? ` · confronto con ${vs}` : ''}`;
  const playTo = GX.data.play_fino && gxDate(GX.data.play_fino) < x.end ? `fino ${[8, 11].includes(gxDate(GX.data.play_fino).getDate()) ? 'all’' : 'al '}${gxDay(GX.data.play_fino)}` : '';
  const arrow = '<svg class="gx-arr" viewBox="0 0 8 12" aria-hidden="true"><path d="M1 1l6 5-6 5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const step = (k, v, rr, dd, hi, last) => `<div class="gx-step${hi ? ' gx-hi' : ''}"><div class="gx-k">${k}</div><div class="gx-big">${v}</div><div class="gx-r">${rr}${dd || ''}</div>${last ? '' : arrow}</div>`;
  const flow = [
    step('Visite alla scheda Play', gxN(x.vis), playTo, playTo ? '' : gxDelta(x.vis, pv && pv.vis, 'n', L)),
    step('Installazioni dalla scheda', gxN(x.ins), r.ins != null ? `<b>${gxPs(r.ins)}</b> delle visite` : '', gxDelta(r.ins, rp.ins, 'pp')),
    step('First open', gxN(x.fo), x.fo != null ? `${gxN(x.org)} organici` : 'non misurato', gxDelta(x.fo, pv && pv.fo, 'n', L)),
    step('Nuove prove', gxN(x.tr), r.tr != null ? `<b>${gxPs(r.tr)}</b> sui first open` : '', gxDelta(r.tr, rp.tr, 'pp'), true),
    step('Nuovi paganti', gxN(x.pay), r.pay != null ? `<b>${gxPs(r.pay)}</b> sui first open` : '', gxDelta(r.pay, rp.pay, 'pp'), true, true)
  ].join('');
  const subsD = pv && x.subs !== pv.subs ? `<span class="gx-d ${x.subs > pv.subs ? 'gx-up' : 'gx-dn'}">${x.subs > pv.subs ? '▲ +' : '▼ −'}${Math.abs(x.subs - pv.subs)}</span>` : '';
  const money = [
    ['Spesa Meta', gxEur(x.spend), r.cpf != null && x.spend ? `${gxEur(r.cpf)} a first open` : '', gxDelta(x.spend, pv && pv.spend, 'neu', L)],
    ['Incassi netti', gxEur(x.net), r.roas != null ? `<b>${gxEur(r.roas)}</b> ogni 1 € di Meta` : '', gxDelta(x.net, pv && pv.net, 'n', L)],
    ['Costo per pagante', r.cpp != null ? gxEur(r.cpp) : '—', x.pay ? `spesa Meta ÷ ${gxN(x.pay)} paganti` : '', gxDelta(r.cpp, rp.cpp, 'cost', L)],
    ['Abbonati paganti', gxN(x.subs), L ? 'oggi' : 'a fine periodo', subsD]
  ].map(a => `<div class="gx-step gx-m"><div class="gx-k">${a[0]}</div><div class="gx-big">${a[1]}</div><div class="gx-r">${a[2]}${a[3] || ''}</div></div>`).join('');
  const per = GX.mode === 'q' ? 'trimestre per trimestre' : 'mese per mese', range = GX.mode === 'r' && R.loading ? '<p class="gx-note">Aggiorno i numeri per le date scelte…</p>' : '';
  return `<div class="st-page gx-page rv">${head}
    <h2 class="gx-title">${x.title}${L ? ', in corso' : ''}</h2><p class="gx-sub">${sub}</p>
    ${chips}${range}
    <div class="gx-flow">${flow}</div><div class="gx-money">${money}</div>
    ${L ? '<p class="gx-note">Periodo in corso: i numeri assoluti salgono fino a fine periodo, le percentuali si confrontano già. Le prove di questi giorni pagano solo dopo 7 giorni.</p>' : ''}
    <div class="gx-sec"><h3 class="gx-h">Il ${GX.data.anno}, ${per}</h3><p class="gx-sub">${GX.mode === 'y' || GX.mode === 'r' ? 'Accesi i mesi del periodo scelto. Tocca una colonna per aprire quel mese.' : 'Tocca una colonna per aprire quel periodo.'}</p>
    <div class="gx-grid">
      <div class="gx-card"><h4>Da dove arrivano i first open</h4><div class="gx-leg"><span><i style="background:var(--gx-org)"></i>Organico (Play, senza annuncio)</span><span><i style="background:var(--gx-meta)"></i>Annuncio Meta</span><span><i style="background:var(--gx-igit)"></i>Instagram italiano</span><span><i style="background:var(--gx-igen)"></i>Instagram inglese</span><span><i style="background:var(--gx-alt)"></i>Non attribuito</span></div><svg class="gx-c" id="gx-c1" role="img" aria-label="First open per canale"></svg></div>
      <div class="gx-card"><h4>Su 100 first open, quanti provano e quanti pagano</h4><div class="gx-leg"><span><i style="background:var(--gx-tr)"></i>Prove</span><span><i style="background:var(--gx-pay)"></i>Paganti</span></div><svg class="gx-c" id="gx-c2" role="img" aria-label="Prove e paganti ogni 100 first open"></svg></div>
      <div class="gx-card"><h4>Spesa Meta e incassi netti</h4><div class="gx-leg"><span><i style="background:var(--gx-meta)"></i>Spesa Meta</span><span><i style="background:var(--gx-in)"></i>Incassi netti Google</span></div><svg class="gx-c" id="gx-c3" role="img" aria-label="Spesa e incassi in euro"></svg></div>
      <div class="gx-card"><h4>Abbonati paganti a fine periodo</h4><div class="gx-leg"><span>Chi ha un periodo pagato in corso, mensile o annuale</span></div><svg class="gx-c" id="gx-c4" role="img" aria-label="Abbonati paganti"></svg></div>
    </div></div>
    ${gxGeo(x)}
    ${gxIg(x)}
    <div class="gx-sec"><h3 class="gx-h">Tutti i numeri</h3><div class="gx-scroll"><table class="gx-tab">${gxTable(gxChartPs())}</table></div>
    <details class="gx-src"><summary>Da dove vengono i numeri</summary><ul>
      <li><b>Visite e installazioni</b>: Play Console, scheda dello store (solo Android). Arrivano a blocchi: ultimo giorno importato ${GX.data.play_fino ? gxDay(GX.data.play_fino) : '—'}.</li>
      <li><b>First open</b>: le persone della pagina Sprint (Android e iPhone), senza robot né account di test. L'evento esiste dal 9/3/2026: i mesi prima restano vuoti.</li>
      <li><b>Organico</b>: Google Play dice che l'installazione non viene da una campagna. Prima di novembre quasi nessuno aveva una sorgente registrata: quella parte è «non attribuito».</li>
      <li><b>Prove e paganti</b>: Google Play, contati nel mese in cui iniziano la prova o pagano la prima volta (anche chi paga senza prova). Senza acquisti di test e interni.</li>
      <li><b>Spesa Meta</b>: Meta Ads giorno per giorno; nei mesi senza quei dati (febbraio e marzo 2026) dal Finance, «Marketing &amp; ADS» con Meta nella descrizione.</li>
      <li><b>Paese</b>: la regione impostata nel telefono (non il GPS); prima di novembre 2026 ricavata dalla lingua del telefono (es. «it-IT»). Prove e paganti per paese sono di chi è arrivato nel periodo, anche se ha pagato più tardi.</li>
      <li><b>Date scelte</b>: gli stessi conti, dal primo all’ultimo giorno compresi, confrontati con lo stesso numero di giorni subito prima. La spesa Meta viene solo dai dati giorno per giorno (il Finance è a mesi interi).</li>
      <li><b>Incassi netti</b>: ordini Google pagati nel periodo (primo, rinnovi, recuperi, meno i rimborsi), dopo la commissione.</li>
    </ul></details></div></div>`;
}
// ── Instagram: dal link all'abbonamento (concept «Funnel Instagram», approvato il 19/12/2026) ──
// kpi_generale.mesi[].ig = { it, en }: aperture del link dalla bio e dal messaggio dopo «app», tocchi Google Play / iPhone / altri,
// primi avvii col link (solo Android, dal Play referrer) e che cosa fanno poi, visualizzazioni e commenti «app».
// ig_info = da quando si misura ogni pezzo, pagina per pagina. Il trimestre somma i mesi.
const GX_IGF = ['bio', 'dm', 'android', 'iphone', 'altri', 'fo', 'onb', 'wk', 'prove', 'pag', 'views', 'reach', 'comm', 'msg', 'rif'];
function gxIgSum(list) {
  if (!list.length) return null;
  const sum = arr => { const o = {}; GX_IGF.forEach(k => { o[k] = arr.every(z => z[k] == null) ? null : arr.reduce((s, z) => s + (Number(z[k]) || 0), 0); }); return o; };
  const out = {}; ['it', 'en'].forEach(l => { out[l] = sum(list.map(g => g[l] || {})); });
  return out;
}
function gxIg(x) {
  const info = GX.data.ig_info || {}, v = GX.igv, ig = x.ig;
  const has = l => info[l] && info[l].link && gxDate(info[l].link) <= x.end && ig && ig[l];
  const segs = [['tot', 'Totale'], ['it', 'Italiano'], ['en', 'Inglese']].map(([id, l]) => `<button data-gx-igv="${id}" aria-pressed="${id === v}">${l}</button>`).join('');
  const head = sub => `<div class="gx-sec"><div class="gx-ch"><h3 class="gx-h">Da Instagram all’abbonamento</h3><div class="gx-seg gx-seg-sm" role="group" aria-label="Pagina Instagram">${segs}</div></div><p class="gx-sub">${sub}</p>`;
  const per = x.nel;
  const ls = v === 'tot' ? ['it', 'en'].filter(has) : has(v) ? [v] : [];
  if (!ls.length) {
    const l = v === 'en' ? 'en' : 'it', dal = info[l] && info[l].link;
    return head(`${v === 'en' ? 'La pagina inglese ha il link' : 'Il link in bio si misura'}${dal ? ` dal ${gxDay(dal)}` : ''}: ${per} non c’è niente da mostrare.`) + '</div>';
  }
  const d = {}; GX_IGF.forEach(k => { const a = ls.map(l => ig[l][k]); d[k] = a.every(z => z == null) ? null : a.reduce((s, z) => s + (Number(z) || 0), 0); });
  const open = d.bio + d.dm, mn = x.name.toLowerCase();
  const pc = (a, b) => b ? gxPs(100 * a / b) : '—';
  const sub = `${gxN(open)} aperture del link, ${gxN(d.fo)} primi avvii, ${d.pag ? gxPl(d.pag, 'pagante', 'paganti') : d.prove ? gxPl(d.prove, 'prova', 'prove') : 'ancora nessuna prova'} · chi arriva da ${{ tot: 'tutte e due le pagine', it: '@hypemove.app', en: '@hypemove.coach' }[v]}, dal link in bio o dal messaggio dopo un commento «app»`;
  // Su Instagram: solo dove la lettura esiste per le pagine scelte
  const insL = ls.filter(l => info[l] && info[l].ins && gxDate(info[l].ins) <= x.end), only = v === 'tot' && insL.length === 1 ? (insL[0] === 'it' ? 'solo pagina italiana' : 'solo pagina inglese') : '';
  const box = (k, n, r, na) => `<div class="gx-igb${na ? ' gx-na' : ''}"><div class="gx-k">${k}</div><div class="gx-big">${n}</div><div class="gx-r">${r}</div></div>`;
  const insDal = l => info[l] && info[l].ins && gxDate(info[l].ins) > new Date(x.end.getFullYear(), x.end.getMonth(), 1) ? `dal ${gxDay(info[l].ins)}` : '';
  const views = insL.length ? box('Visualizzazioni', gxN(d.views), only || insDal(insL[0]) || 'contenuti del periodo') : box('Visualizzazioni', '—', 'non lette per questa pagina', 1);
  const reach = insL.length ? box('Persone raggiunte', gxN(d.reach), only || 'somma dei giorni') : box('Persone raggiunte', '—', 'non lette per questa pagina', 1);
  const rspL = ls.filter(l => info[l] && info[l].risposte && gxDate(info[l].risposte) <= x.end);
  const firstRsp = ls.map(l => info[l] && info[l].risposte).filter(Boolean).sort()[0];
  const comm = rspL.length ? box('Commenti «app»', gxN(d.comm || 0), `${gxPl(d.msg || 0, 'messaggio partito', 'messaggi partiti')}, ${gxPl(d.rif || 0, 'rifiutato', 'rifiutati')}`)
    : box('Commenti «app»', '—', firstRsp ? `risposte automatiche dal ${gxDay(firstRsp)}` : 'risposte automatiche spente', 1);
  // imbuto: le barre sono in proporzione alle aperture del link
  const w = a => open ? Math.max(a ? 1.5 : 0, 100 * a / open) : 0;
  const row = (k, n, bars, r, off) => `<div class="gx-igr${off ? ' gx-off' : ''}"><div class="gx-k">${k}</div><div class="gx-n">${n == null ? '—' : gxN(n)}</div><div class="gx-trk">${bars.map(([c, a]) => `<i style="width:${w(a)}%;background:var(${c})"></i>`).join('')}</div><div class="gx-r">${r}</div></div>`;
  const lost = (a, b) => b > a ? ` <span class="gx-lost">−${gxN(b - a)}</span>` : '';
  const top = row('Pagina del link aperta', open, [['--gx-tr', d.bio], ['--gx-pay', d.dm]],
    `<i class="gx-dot" style="background:var(--gx-tr)"></i>dalla bio <b>${gxN(d.bio)}</b> &nbsp; <i class="gx-dot" style="background:var(--gx-pay)"></i>dal messaggio <b>${gxN(d.dm)}</b>${d.altri ? ` · altri tasti (sito, coach, guide) ${gxN(d.altri)}` : ''}`);
  const and = [
    row('Tocco Google Play', d.android, [['--gx-acc', d.android]], `<b>${pc(d.android, open)}</b> delle aperture`),
    row('Primo avvio', d.fo, [['--gx-acc', d.fo]], `<b>${pc(d.fo, d.android)}</b> dei tocchi${lost(d.fo, d.android)}`),
    row('Onboarding finito', d.onb, [['--gx-acc', d.onb]], `<b>${pc(d.onb, d.fo)}</b> dei primi avvii${lost(d.onb, d.fo)}`),
    row('Primo allenamento finito', d.wk, [['--gx-acc', d.wk]], `<b>${pc(d.wk, d.onb)}</b> di chi ha finito l’onboarding${lost(d.wk, d.onb)}`),
    row('Prova iniziata', d.prove, [['--gx-acc', d.prove]], `<b>${pc(d.prove, d.fo)}</b> dei primi avvii`),
    row('Primo pagamento', d.pag, [['--gx-acc', d.pag]], `<b>${pc(d.pag, d.prove)}</b> delle prove`)
  ].join('');
  const iph = [
    row('Tocco iPhone', d.iphone, [['--gx-acc', d.iphone]], `<b>${pc(d.iphone, open)}</b> delle aperture · porta alla pagina TestFlight`),
    row('Installa con TestFlight', null, [], 'non misurato', 1),
    row('Primo avvio', null, [], 'TestFlight non passa da dove arrivi', 1)
  ].join('');
  return head(sub) + `
    <div class="gx-igbox">${views}${reach}${comm}</div>
    <div class="gx-igtop">${top}</div>
    <div class="gx-igfork">
      <div class="gx-card"><h4>Android</h4>${and}</div>
      <div class="gx-card"><h4>iPhone</h4>${iph}<div class="gx-igstop">Qui il percorso si interrompe. <b>${gxN(x.ios)}</b> primi avvii iPhone ${x.tutto}, da qualsiasi canale.</div></div>
    </div>
    <p class="gx-note">Le barre sono in proporzione alle aperture del link. Onboarding, allenamento, prova e pagamento: che cosa hanno fatto poi le persone arrivate ${per}, anche nei giorni dopo.</p></div>`;
}
function gxTable(ps) {
  const on = gxOn(), rows = [['Imbuto'], ['Visite scheda Play', x => gxN(x.vis)], ['Installazioni dalla scheda', x => gxN(x.ins)], ['First open', x => gxN(x.fo)],
    ['di cui organici', x => gxN(x.org), 1], ['di cui da annuncio Meta', x => gxN(x.meta), 1], ['di cui da Instagram italiano', x => gxN(x.igit), 1], ['di cui da Instagram inglese', x => gxN(x.igen), 1], ['di cui iPhone', x => gxN(x.ios), 1],
    ['Nuove prove', x => gxN(x.tr)], ['% sui first open', x => gxPs(gxRate(x).tr), 1], ['Nuovi paganti', x => gxN(x.pay)], ['% sui first open', x => gxPs(gxRate(x).pay), 1], ['di cui senza prova', x => gxN(x.dir), 1],
    ['Soldi'], ['Spesa Meta', x => gxEur(x.spend)], ['Incassi netti', x => gxEur(x.net)], ['Costo per first open', x => gxRate(x).cpf != null && x.spend ? gxEur(gxRate(x).cpf) : '—'],
    ['Costo per pagante', x => gxRate(x).cpp != null ? gxEur(gxRate(x).cpp) : '—'], ['Abbonati paganti a fine periodo', x => gxN(x.subs)]];
  return `<thead><tr><th>${GX.data.anno}</th>${ps.map(p => `<th data-gx-sel="${p.i}" class="${on.includes(p.i) ? 'gx-on' : ''}">${p.short}${p.live ? ' ●' : ''}</th>`).join('')}</tr></thead><tbody>` +
    rows.map(r => r.length === 1 ? `<tr class="gx-sep"><td>${r[0]}</td><td colspan="${ps.length}"></td></tr>`
      : `<tr${r[2] ? ' class="gx-subr"' : ''}><td>${r[0]}</td>${ps.map(p => { const v = r[1](p); return `<td class="${on.includes(p.i) ? 'gx-on' : ''}${v === '—' ? ' gx-na' : ''}">${v}</td>`; }).join('')}</tr>`).join('') + '</tbody>';
}

// ── Grafici: SVG disegnati alla larghezza reale ──
function gxTip(e, h) { const t = document.getElementById('gx-tip'); if (!t) return; t.innerHTML = h; t.style.opacity = 1; const w = t.offsetWidth; t.style.left = Math.min(innerWidth - w - 8, e.clientX + 12) + 'px'; t.style.top = (e.clientY + 14) + 'px'; }
function gxTipOff() { const t = document.getElementById('gx-tip'); if (t) t.style.opacity = 0; }
function gxNice(v) { if (v <= 0) return 1; const e = 10 ** Math.floor(Math.log10(v)), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; }
function gxChart(id, series, opt) {
  const svg = document.getElementById(id); if (!svg) return;
  const ps = gxChartPs(), W = svg.clientWidth, H = 230, pl = opt.pl || 44, pt = 14, pb = 26, N = ps.length, cw = (W - pl) / N, on = gxOn(), sel = on.length ? on[on.length - 1] : -9;
  if (!W) return;
  const max = gxNice(Math.max(...ps.map(p => opt.total ? series.reduce((s, f) => s + (f.v(p) || 0), 0) : Math.max(...series.map(f => f.v(p) || 0)))) * 1.08 || 1);
  const y = v => pt + (H - pt - pb) * (1 - v / max);
  let g = [0, max / 2, max].map(v => `<line x1="${pl}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rv-line)"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${opt.fmt(v)}</text>`).join('');
  ps.forEach((p, i) => {
    const x0 = pl + i * cw, op = on.includes(p.i) ? 1 : .42;
    if (cw >= 30 || p.i === sel || (i % 2 === N % 2 && Math.abs(p.i - sel) > 1)) g += `<text x="${x0 + cw / 2}" y="${H - 6}" text-anchor="middle" ${on.includes(p.i) ? 'class="gx-v"' : ''}>${p.short}</text>`;
    if (opt.kind === 'stack') { let acc = 0; const bw = Math.min(34, cw * .62), bx = x0 + (cw - bw) / 2;
      series.forEach((f, j) => { const v = f.v(p) || 0; if (!v) return; const y1 = y(acc + v), h = y(acc) - y1 - (acc ? 2 : 0); acc += v;
        g += `<rect x="${bx}" y="${y1}" width="${bw}" height="${Math.max(h, 0)}" rx="${series.slice(j + 1).some(s => s.v(p)) ? 0 : 4}" fill="${f.c}" opacity="${op}"/>`; }); }
    if (opt.kind === 'group') { const bw = Math.min(16, cw * .3); series.forEach((f, j) => { const v = f.v(p); if (!v) return;
        g += `<rect x="${x0 + cw / 2 - bw - 1 + j * (bw + 2)}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" rx="4" fill="${f.c}" opacity="${op}"/>`; }); }
    if (opt.kind === 'bar') { const v = series[0].v(p), bw = Math.min(34, cw * .62);
      if (v) g += `<rect x="${x0 + (cw - bw) / 2}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" rx="4" fill="${series[0].c}" opacity="${op}"/>`;
      if (v && (p.i === sel || i === N - 1)) g += `<text class="gx-v" x="${x0 + cw / 2}" y="${y(v) - 6}" text-anchor="middle">${gxN(v)}</text>`; }
  });
  if (opt.kind === 'line') {
    series.forEach(f => { const pts = ps.map((p, i) => [pl + i * cw + cw / 2, f.v(p), p.i]).filter(q => q[1] != null);
      g += `<polyline fill="none" stroke="${f.c}" stroke-width="2" points="${pts.map(q => q[0] + ',' + y(q[1])).join(' ')}"/>`;
      pts.forEach(q => { g += `<circle cx="${q[0]}" cy="${y(q[1])}" r="${on.includes(q[2]) ? 5 : 3.5}" fill="${f.c}" stroke="var(--rv-card)" stroke-width="2"/>`; }); });
    const si = ps.findIndex(q => q.i === sel), p = ps[si], right = si > N - 2;
    if (p) series.forEach((f, j) => { const v = f.v(p); if (v != null) g += `<text class="gx-v" x="${pl + si * cw + cw / 2 + (right ? -8 : 8)}" y="${y(v) + (j ? 14 : -8)}" text-anchor="${right ? 'end' : 'start'}">${gxPs(v)}</text>`; });
  }
  ps.forEach((p, i) => { g += `<rect class="gx-hit" data-gx-sel="${p.i}" x="${pl + i * cw}" y="0" width="${cw}" height="${H}"/>`; });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
  svg.querySelectorAll('.gx-hit').forEach(h => { const p = ps[+h.dataset.gxSel];
    h.onmousemove = e => gxTip(e, `<b>${p.title || p.name}${p.live ? ' (in corso)' : ''}</b><br>` + opt.tip(p)); h.onmouseleave = gxTipOff; });
}
function gxDraw() {
  if (state.page !== 'generale' || !GX.data) return;
  const alt = p => p.fo == null ? null : p.fo - (p.org || 0) - (p.meta || 0) - (p.igit || 0) - (p.igen || 0);
  gxChart('gx-c1', [{ c: 'var(--gx-org)', v: p => p.org }, { c: 'var(--gx-meta)', v: p => p.meta }, { c: 'var(--gx-igit)', v: p => p.igit }, { c: 'var(--gx-igen)', v: p => p.igen }, { c: 'var(--gx-alt)', v: alt }], { kind: 'stack', total: true, fmt: gxN,
    tip: p => p.fo == null ? 'First open non misurati' : `${gxN(p.fo)} first open<br>Organico ${gxN(p.org)} · Meta ${gxN(p.meta)} · Instagram italiano ${gxN(p.igit)} · inglese ${gxN(p.igen)} · non attribuito ${gxN(alt(p))}${p.ios ? `<br>di cui iPhone ${gxN(p.ios)}` : ''}` });
  gxChart('gx-c2', [{ c: 'var(--gx-tr)', v: p => gxRate(p).tr }, { c: 'var(--gx-pay)', v: p => gxRate(p).pay }], { kind: 'line', fmt: v => v.toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%',
    tip: p => p.fo == null ? 'First open non misurati' : `Prove ${gxN(p.tr)} = ${gxPs(gxRate(p).tr)}<br>Paganti ${gxN(p.pay)} = ${gxPs(gxRate(p).pay)}<br>su ${gxN(p.fo)} first open` });
  gxChart('gx-c3', [{ c: 'var(--gx-meta)', v: p => p.spend }, { c: 'var(--gx-in)', v: p => p.net }], { kind: 'group', pl: 52, fmt: v => gxNf.format(Math.round(v)) + ' €',
    tip: p => `Spesa Meta ${gxEur(p.spend)}${p.spendFin ? ' (dal Finance)' : ''}<br>Incassi netti ${gxEur(p.net)}${p.pay ? `<br>Costo per pagante ${gxEur(p.spend / p.pay)}` : ''}` });
  gxChart('gx-c4', [{ c: 'var(--gx-in)', v: p => p.subs }], { kind: 'bar', fmt: gxN, tip: p => `${gxN(p.subs)} abbonati paganti ${p.live ? 'oggi' : 'a fine periodo'}` });
  const { x } = gxCur(); if (x) gxMap(x);
  gxSpark();
}
// ── Da dove arrivano: paese = regione del telefono (country; prima di novembre dalla lingua «it-IT») ──
// Riga di kpi_generale.mesi[].paesi: [paese, persone, telefono in italiano, prove, paganti, onboarding finito, da campagna].
const GX_PAESI = { IT: 'Italia', GB: 'Regno Unito', US: 'Stati Uniti', CN: 'Cina', CH: 'Svizzera', DE: 'Germania', VA: 'Vaticano', RO: 'Romania', ES: 'Spagna', PH: 'Filippine', SM: 'San Marino', FR: 'Francia', VE: 'Venezuela', PE: 'Perù', RU: 'Russia', TH: 'Thailandia', CI: 'Costa d’Avorio', CO: 'Colombia', PL: 'Polonia', AU: 'Australia', AE: 'Emirati Arabi', BR: 'Brasile', AT: 'Austria', BE: 'Belgio', NL: 'Paesi Bassi', PT: 'Portogallo', GR: 'Grecia', AR: 'Argentina', MX: 'Messico', CA: 'Canada', IN: 'India', AL: 'Albania', HR: 'Croazia', SI: 'Slovenia', IE: 'Irlanda', SE: 'Svezia', NO: 'Norvegia', MA: 'Marocco', EG: 'Egitto', TR: 'Turchia', UA: 'Ucraina', HU: 'Ungheria', CZ: 'Cechia', SK: 'Slovacchia', BG: 'Bulgaria', RS: 'Serbia', DK: 'Danimarca', FI: 'Finlandia', JP: 'Giappone', ZA: 'Sudafrica', NG: 'Nigeria', CL: 'Cile', EC: 'Ecuador', MD: 'Moldavia', TN: 'Tunisia', DZ: 'Algeria', MT: 'Malta', LU: 'Lussemburgo', MC: 'Monaco', '??': 'Non nota' };
const gxPaese = c => GX_PAESI[c] || c;
const gxP1 = v => (v >= 100 || v === 0 ? Math.round(v) : v > 99.9 ? 99.9 : Math.round(v * 10) / 10).toLocaleString('it-IT') + '%';
const gxPl = (k, uno, tanti) => `${gxN(k)} ${k === 1 ? uno : tanti}`;
function gxGeoAgg(rows) {
  const by = {}; let tot = 0;
  rows.forEach(([c, n, it, tr, pay, onb, camp]) => { const o = by[c] || (by[c] = { c, n: 0, it: 0, tr: 0, pay: 0, onb: 0, camp: 0 });
    o.n += n; o.it += it; o.tr += tr; o.pay += pay; o.onb += onb; o.camp += camp; tot += n; });
  return { tot, rows: Object.values(by).sort((a, b) => b.n - a.n || (a.c === '??') - (b.c === '??')) };
}
function gxGeo(x) {
  if (x.paesi == null) return `<div class="gx-sec"><h3 class="gx-h">Da dove arrivano</h3><p class="gx-sub">Nessun dato: i primi avvii si misurano dal 9 marzo 2026.</p></div>`;
  const A = gxGeoAgg(x.paesi), R = A.rows, T = A.tot, it = R.find(r => r.c === 'IT') || { n: 0, it: 0, tr: 0, pay: 0 };
  const out = R.filter(r => r.c !== 'IT' && r.c !== '??'), outN = out.reduce((s, r) => s + r.n, 0);
  const sub = !T ? 'Nessuna persona arrivata in questo periodo.' : `${gxPl(T, 'persona arrivata', 'persone arrivate')} ${x.nel}${x.live ? ' (finora)' : ''} · ${gxP1(100 * it.n / T)} con il telefono in Italia`;
  // torta: Italia, almeno altri due paesi, poi chi supera l'1%; il resto in grigio
  const named = R.filter(r => r.c !== '??'), sl = named.slice(0, 3);
  named.slice(3).forEach(r => { if (100 * r.n / T >= 1 && sl.length < 5) sl.push(r); });
  const cols = ['var(--gx-tr)', 'var(--gx-pay)', 'var(--gx-org)', 'var(--gx-meta)', '#e05aa8'];
  const parts = sl.map((r, i) => ({ name: gxPaese(r.c), v: r.n, c: cols[i] })), rest = T - sl.reduce((s, r) => s + r.n, 0), nRest = R.length - sl.length;
  if (rest) parts.push({ name: `Altri ${nRest} ${nRest === 1 ? 'paese' : 'paesi'}`, v: rest, c: 'var(--gx-alt)' });
  const C = 80, rr = 62, multi = parts.filter(p => p.v).length > 1; let a = -Math.PI / 2, pie = '';
  parts.forEach(p => { const da = T ? 2 * Math.PI * p.v / T : 0, gap = multi ? Math.min(.035, da / 3) : 0; let a0 = a + gap / 2, a1 = a + da - gap / 2;
    if (!multi) pie += `<circle cx="${C}" cy="${C}" r="${rr}" fill="none" stroke="${p.c}" stroke-width="22"/>`;
    else { if (a1 - a0 < .02) { const m = (a0 + a1) / 2; a0 = m - .01; a1 = m + .01; }
      const P = t => `${C + rr * Math.cos(t)},${C + rr * Math.sin(t)}`; pie += `<path d="M${P(a0)}A${rr},${rr} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${P(a1)}" fill="none" stroke="${p.c}" stroke-width="22"/>`; }
    a += da; });
  if (!T) pie = `<circle cx="80" cy="80" r="62" fill="none" stroke="var(--rv-line)" stroke-width="22"/>`;
  else pie += `<text x="80" y="82" text-anchor="middle" font-size="26" font-weight="900">${gxP1(100 * parts[0].v / T)}</text><text x="80" y="102" text-anchor="middle" font-size="13" class="gx-pm">${parts[0].name}</text>`;
  const leg = parts.map(p => `<div><i style="background:${p.c}"></i>${p.name}<b>${gxP1(100 * p.v / T)}</b></div>`).join('');
  // tabella: i primi 6 paesi, poi «altri»
  const top = named.slice(0, 6), oth = R.filter(r => !top.includes(r)), os = oth.reduce((s, r) => ({ n: s.n + r.n, tr: s.tr + r.tr, pay: s.pay + r.pay }), { n: 0, tr: 0, pay: 0 });
  const row = (name, o) => `<tr class="${o.tr || o.pay ? '' : 'gx-zero'}"><td>${name}</td><td>${gxN(o.n)}</td><td>${T ? gxP1(100 * o.n / T) : '—'}</td><td>${gxN(o.tr)}</td><td>${gxN(o.pay)}</td></tr>`;
  const tab = T ? `<table class="gx-ct"><thead><tr><th>Paese</th><th>Persone</th><th>Quota</th><th>Prove</th><th>Paganti</th></tr></thead><tbody>${top.map(r => row(gxPaese(r.c), r)).join('')}${oth.length ? row(`Altri ${oth.length} ${oth.length === 1 ? 'paese' : 'paesi'}`, os) : ''}</tbody></table>` : '';
  // chi prova e chi paga
  const trT = R.reduce((s, r) => s + r.tr, 0), payT = R.reduce((s, r) => s + r.pay, 0), exo = R.filter(r => r.c !== 'IT' && (r.tr || r.pay));
  const payBig = !T ? '—' : trT + payT ? `${gxP1(100 * (it.tr + it.pay) / (trT + payT))} Italia` : 'nessuna prova';
  const payTxt = !T ? '' : !(trT + payT) ? 'Tra chi è arrivato in questo periodo nessuno ha iniziato una prova.'
    : `Tra chi è arrivato in questo periodo: <b>${gxN(trT)}</b> ${trT === 1 ? 'prova' : 'prove'} e <b>${gxN(payT)}</b> ${payT === 1 ? 'pagante' : 'paganti'}, anche se ha pagato più tardi. ` +
      (exo.length ? 'Fuori dall’Italia: ' + exo.map(r => `${gxPaese(r.c)} ${[r.tr ? gxPl(r.tr, 'prova', 'prove') : '', r.pay ? gxPl(r.pay, 'pagante', 'paganti') : ''].filter(Boolean).join(' e ')}`).join(', ') + '.' : 'Tutti con il telefono in Italia.');
  // italiani all'estero
  const ita = out.filter(r => r.it), itaN = ita.reduce((s, r) => s + r.it, 0), vs = ita.some(r => r.c === 'VA' || r.c === 'SM'), fore = it.n - it.it;
  const itaTxt = !T ? '' : (itaN ? `Telefono in italiano, regione fuori dall’Italia: ${ita.map(r => `${gxPaese(r.c)} ${r.it}`).join(', ')}.` : 'Nessun telefono in italiano fuori dall’Italia.') +
    (vs ? ' Vaticano e San Marino possono essere telefoni in Italia con la regione impostata così.' : '') + (fore ? ` Al contrario, <b>${gxN(fore)}</b> ${fore === 1 ? 'telefono' : 'telefoni'} in Italia in un’altra lingua.` : '');
  // note sui paesi esteri con almeno 5 persone: arrivati da un annuncio, o nessuno ha finito l'onboarding
  const flags = out.filter(r => r.n >= 5).map(r => r.camp * 2 >= r.n
    ? `<div><b>${gxPaese(r.c)}:</b> ${gxN(r.n)} telefoni, ${gxN(r.camp)} da un annuncio Meta. In ${gxN(r.onb)} hanno finito l’onboarding, ${r.tr ? gxPl(r.tr, 'prova', 'prove') : 'nessuno ha iniziato una prova'}.</div>`
    : !r.onb ? `<div><b>${gxPaese(r.c)}:</b> ${gxN(r.n)} telefoni, nessuno ha finito l’onboarding. Da capire se sono persone o robot: per ora restano contati.</div>` : '').filter(Boolean).slice(0, 3).join('');
  return `<div class="gx-sec"><h3 class="gx-h">Da dove arrivano</h3><p class="gx-sub">${sub}</p>
    <div class="gx-geo">
      <div class="gx-card"><div class="gx-ch"><h4>Dove sono i telefoni</h4><div class="gx-seg gx-seg-sm" role="group" aria-label="Zoom cartina"><button data-gx-zoom="w" aria-pressed="${GX.zoom === 'w'}">Mondo</button><button data-gx-zoom="e" aria-pressed="${GX.zoom === 'e'}">Europa</button></div></div>
        <svg class="gx-map" id="gx-map" role="img" aria-label="Cartina delle persone arrivate per paese"></svg>
        <p class="gx-mn">Cerchio grande come le persone arrivate · paese colorato = almeno una persona. Il paese è la regione impostata nel telefono, non il GPS.</p></div>
      <div class="gx-card"><h4>Quota per paese</h4><div class="gx-pie"><svg viewBox="0 0 160 160" role="img" aria-label="Quota delle persone per paese">${pie}</svg><div class="gx-pl">${leg}</div></div>${tab}</div>
    </div>
    <div class="gx-ins">
      <div class="gx-card"><h4>Fuori dall’Italia</h4><div class="gx-big">${T ? gxN(outN) : '—'}</div><p>${T ? `<b>${gxP1(100 * outN / T)}</b> delle persone, da ${gxPl(out.length, 'paese', 'paesi')}` : ''}</p>
        <svg class="gx-sp" id="gx-sp" role="img" aria-label="Quota fuori dall’Italia mese per mese"></svg><p class="gx-mn">Quota fuori dall’Italia, mese per mese. Tratteggio: meno di 30 persone, conta poco.</p></div>
      <div class="gx-card"><h4>Chi prova e chi paga</h4><div class="gx-big">${payBig}</div><p>${payTxt}</p></div>
      <div class="gx-card"><h4>Italiani all’estero</h4><div class="gx-big">${T ? gxN(itaN) : '—'}</div><p>${itaTxt}</p></div>
    </div>${flags ? `<div class="gx-flag">${flags}</div>` : ''}</div>`;
}
function gxMap(x) {
  const svg = document.getElementById('gx-map'); if (!svg || typeof GX_MAP === 'undefined') return;
  const W = svg.clientWidth; if (!W) return;
  const R = gxGeoAgg(x.paesi || []).rows, T = R.reduce((s, r) => s + r.n, 0), byc = {}; R.forEach(r => { byc[r.c] = r; });
  const vb = GX.zoom === 'w' ? [0, 0, GX_MAP.W, GX_MAP.H] : GX_MAP.eu, u = vb[2] / W, mx = Math.max(1, ...R.map(r => r.n));
  const maxR = GX.zoom === 'w' ? Math.min(20, W * .028) : Math.min(30, W * .045), fs = W < 500 ? 11 : 13;
  let g = `<path class="gx-land" d="${GX_MAP.rest}"/>`;
  for (const c in GX_MAP.by) g += `<path class="${byc[c] ? 'gx-has' : 'gx-land'}"${byc[c] ? ` data-gx-c="${c}"` : ''} d="${GX_MAP.by[c]}"/>`;
  const pts = R.filter(r => GX_MAP.pts[r.c]), rad = r => Math.max(3.5, maxR * Math.sqrt(r.n / mx));
  pts.forEach(r => { const [px, py] = GX_MAP.pts[r.c]; g += `<circle data-gx-c="${r.c}" cx="${px}" cy="${py}" r="${rad(r) * u}" stroke-width="${1.5 * u}"/>`; });
  // etichette: Italia e i due paesi più grandi dopo (su telefono, a mondo intero, solo l'Italia)
  pts.filter(r => r.c !== 'VA' && r.c !== 'SM').slice(0, GX.zoom === 'w' && W < 500 ? 1 : 3).forEach((r, i) => { const [px, py] = GX_MAP.pts[r.c];
    g += `<text x="${px + (rad(r) + 4) * u}" y="${py + fs * .35 * u}" style="font-size:${fs * u}px;stroke-width:${3 * u}px">${i ? `${gxPaese(r.c)} ${gxN(r.n)}` : `${gxPaese(r.c)} ${gxP1(100 * r.n / T)}`}</text>`; });
  svg.setAttribute('viewBox', vb.join(' ')); svg.innerHTML = g;
  svg.querySelectorAll('[data-gx-c]').forEach(el => { const r = byc[el.dataset.gxC]; if (!r) return;
    el.onmousemove = e => gxTip(e, `<b>${gxPaese(r.c)}</b><br>${gxPl(r.n, 'persona', 'persone')} (${gxP1(100 * r.n / T)})${r.c !== 'IT' && r.it ? `<br>${r.it} col telefono in italiano` : ''}${r.tr || r.pay ? `<br>${gxPl(r.tr, 'prova', 'prove')} · ${gxPl(r.pay, 'pagante', 'paganti')}` : ''}`);
    el.onmouseleave = gxTipOff; });
}
function gxSpark() {
  const svg = document.getElementById('gx-sp'); if (!svg) return;
  const W = svg.clientWidth, H = 96, pb = 18, pt = 16; if (!W) return;
  const ms = gxMonths().filter(m => m.paesi != null), on = GX.mode === 'q' ? [GX.sel * 3, GX.sel * 3 + 1, GX.sel * 3 + 2] : gxOn(), cw = W / Math.max(1, ms.length);
  const v = ms.map(m => { const a = gxGeoAgg(m.paesi), o = a.rows.filter(r => r.c !== 'IT' && r.c !== '??').reduce((s, r) => s + r.n, 0); return { i: m.i, n: a.tot, o, p: a.tot ? 100 * o / a.tot : 0 }; });
  const mx = Math.max(1, ...v.filter(q => q.n >= 30).map(q => q.p)); let g = '';
  v.forEach((q, k) => { const few = q.n < 30, h = Math.min(H - pb - pt, (H - pb - pt) * q.p / mx), x = k * cw + cw * .2, bw = cw * .6, hi = on.includes(q.i);
    if (h > 0) g += few ? `<rect x="${x + .75}" y="${H - pb - h + .75}" width="${bw - 1.5}" height="${Math.max(h - 1.5, 0)}" rx="3" fill="none" stroke="var(--rv-muted)" stroke-dasharray="3 2" stroke-width="1.5"/>`
      : `<rect x="${x}" y="${H - pb - h}" width="${bw}" height="${h}" rx="3" fill="var(--gx-tr)" opacity="${hi ? 1 : .35}"/>`;
    g += `<text x="${x + bw / 2}" y="${H - 4}" text-anchor="middle"${hi ? ' class="gx-v"' : ''}>${GX_MS[q.i].slice(0, cw < 26 ? 1 : 3)}</text>`;
    if (few && q.o) g += `<text x="${x + bw / 2}" y="${H - pb - h - 4}" text-anchor="middle">${q.o} su ${q.n}</text>`;
    else if ((hi && on.length === 1) || (q.p === mx && !few)) g += `<text class="gx-v" x="${Math.min(W - 14, Math.max(14, x + bw / 2))}" y="${H - pb - h - 4}" text-anchor="middle">${gxP1(q.p)}</text>`;
    g += `<rect class="gx-hit" data-gx-m="${q.i}" x="${k * cw}" y="0" width="${cw}" height="${H}"/>`; });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
  svg.querySelectorAll('[data-gx-m]').forEach(h => { const q = v.find(z => z.i === +h.dataset.gxM);
    h.onmousemove = e => gxTip(e, `<b>${GX_MN[q.i]}</b><br>${gxN(q.o)} su ${gxN(q.n)} fuori dall’Italia (${gxP1(q.p)})`); h.onmouseleave = gxTipOff; });
}

// Dopo ogni render: grafici, periodo scelto in vista nella fila e nella tabella.
function attachGenerale() {
  if (!GX.bound) {
    GX.bound = true;
    const tip = document.createElement('div'); tip.id = 'gx-tip'; tip.className = 'gx-tip'; document.body.appendChild(tip);
    GX.ro = new ResizeObserver(() => gxDraw());
    document.addEventListener('click', e => {
      if (state.page !== 'generale') return;
      const z = e.target.closest('[data-gx-zoom]');
      const iv = e.target.closest('[data-gx-igv]');
      if (iv) { GX.igv = iv.dataset.gxIgv; gxTipOff(); render(); return; }
      if (z) { GX.zoom = z.dataset.gxZoom; document.querySelectorAll('[data-gx-zoom]').forEach(b => b.setAttribute('aria-pressed', b.dataset.gxZoom === GX.zoom)); gxDraw(); return; }
      const b = e.target.closest('[data-gx-mode],[data-gx-sel],[data-gx-retry],[data-gx-rretry],[data-gx-preset]');
      if (!b) return;
      if ('gxRetry' in b.dataset) { fetchGenerale(); return; }
      if ('gxRretry' in b.dataset) { gxFetchRange(); return; }
      if (b.dataset.gxPreset) { gxTipOff(); gxPreset(+b.dataset.gxPreset); return; }
      if (b.dataset.gxMode) {
        if (b.dataset.gxMode === GX.mode) return;
        GX.mode = b.dataset.gxMode; GX.sel = null;
        // date scelte: si parte dagli ultimi 7 giorni, poi restano quelle scelte
        if (GX.mode === 'r' && !GX.range.da) { gxTipOff(); gxPreset(7); return; }
      } else {
        // dall'anno o dalle date, una colonna dei grafici o della tabella apre quel mese
        if (GX.mode === 'y' || GX.mode === 'r') GX.mode = 'm';
        GX.sel = +b.dataset.gxSel;
      }
      gxTipOff(); render();
    });
    // date scelte a mano: dal giorno al giorno (se invertite si scambiano)
    document.addEventListener('change', e => {
      if (state.page !== 'generale' || !e.target.matches('#gx-da,#gx-a')) return;
      const da = document.getElementById('gx-da').value, a = document.getElementById('gx-a').value;
      if (da && a) gxSetRange(da, a);
    });
  }
  if (state.page !== 'generale' || !GX.data) return;
  ['gx-c1', 'gx-c2', 'gx-c3', 'gx-c4', 'gx-map', 'gx-sp'].forEach(id => { const s = document.getElementById(id); if (s) GX.ro.observe(s); });
  gxDraw();
  const ch = document.querySelector('.gx-chips'), c = ch && ch.querySelector('[aria-pressed=true]');
  if (c) ch.scrollLeft = c.offsetLeft - ch.offsetLeft - (ch.clientWidth - c.offsetWidth) / 2;
  const sc = document.querySelector('.gx-scroll'), th = sc && sc.querySelector('th.gx-on');
  if (th) { const fc = sc.querySelector('th').offsetWidth; if (th.offsetLeft + th.offsetWidth > sc.scrollLeft + sc.clientWidth || th.offsetLeft < sc.scrollLeft + fc) sc.scrollLeft = th.offsetLeft - fc - (sc.clientWidth - fc - th.offsetWidth) / 2; }
}
