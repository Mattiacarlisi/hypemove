// Pagina «Generale»: l'anno mese per mese o trimestre per trimestre, mese in corso compreso.
// Concept approvato il 16/12/2026: app/_specs/design-flows/kpi-generale/concept-v1 (artifact «HypeMove generale»).
// Dati: RPC kpi_generale (una riga per mese); i trimestri li somma la pagina.
const GX = { data: null, loading: false, error: null, mode: 'm', sel: null, ro: null, bound: false };
const GX_MN = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
const GX_MS = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const GX_K = ['vis', 'ins', 'fo', 'org', 'meta', 'ios', 'tr', 'pay', 'dir', 'net', 'spend', 'subs'];

async function fetchGenerale(silent) {
  if (!silent) { GX.loading = true; GX.error = null; render(); }
  try {
    const { data, error } = await sb.rpc('kpi_generale', { p_year: null });
    if (error) throw error;
    GX.data = data; GX.error = null;
  } catch (e) { console.error('kpi_generale', e); if (!silent || !GX.data) GX.error = e; }
  GX.loading = false; render();
}

// ── Periodi: mesi dal database, trimestri sommati qui ──
const gxDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
function gxMonths() {
  const d = GX.data, today = gxDate(d.oggi), cm = today.getMonth() + 1;
  return d.mesi.map(r => {
    const i = r.m - 1, live = d.anno === today.getFullYear() && r.m === cm, dim = new Date(d.anno, r.m, 0).getDate();
    const o = { i, name: GX_MN[i], short: GX_MS[i], live, days: live ? `${today.getDate()} giorni su ${dim}` : '', end: new Date(d.anno, r.m, 0), spendFin: r.spend_finance };
    GX_K.forEach(k => { o[k] = r[k] == null ? null : Number(r[k]); });
    return o;
  });
}
function gxQuarters(ms) {
  const today = gxDate(GX.data.oggi), out = [];
  for (let q = 0; q * 3 < ms.length; q++) {
    const a = ms.slice(q * 3, q * 3 + 3), live = a.some(x => x.live), o = { i: q, name: `${q + 1}° trimestre`, short: `T${q + 1}`, live, end: a[a.length - 1].end };
    if (live) { const q0 = new Date(GX.data.anno, q * 3, 1), q1 = new Date(GX.data.anno, q * 3 + 3, 1); o.days = `${Math.round((today - q0) / 864e5) + 1} giorni su ${Math.round((q1 - q0) / 864e5)}`; }
    GX_K.forEach(k => { o[k] = k === 'subs' ? a[a.length - 1].subs : a.every(x => x[k] == null) ? null : a.reduce((s, x) => s + (x[k] || 0), 0); });
    o.foFrom = a.findIndex(x => x.fo != null);
    out.push(o);
  }
  return out;
}
const gxPeriods = () => { const ms = gxMonths(); return GX.mode === 'm' ? ms : gxQuarters(ms); };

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
  const head = `<div class="st-head rv gx-head"><button class="nav-toggle nav-toggle-desk" data-nav-toggle title="${state.navCollapsed ? 'Mostra il menu' : 'Nascondi il menu'}" aria-label="Mostra o nascondi il menu">${NAV_PANEL_ICON}</button>
    <h1 class="st-h1">Generale</h1><div class="gx-seg" role="group" aria-label="Periodo"><button data-gx-mode="m" aria-pressed="${GX.mode === 'm'}">Mese</button><button data-gx-mode="q" aria-pressed="${GX.mode === 'q'}">Trimestre</button></div></div>`;
  if (GX.error && !GX.data) return `<div class="st-page gx-page rv">${head}<section class="rv-card"><div class="pt-err-t">Errore nel caricamento</div><button class="pt-retry" data-gx-retry>Riprova</button></section></div>`;
  if (!GX.data) return `<div class="st-page gx-page rv">${head}<section class="rv-card"><div class="fun-empty-ring spin"></div></section></div>`;
  const ps = gxPeriods();
  if (GX.sel == null || GX.sel >= ps.length) GX.sel = ps.length - 1;
  const x = ps[GX.sel], pv = ps[GX.sel - 1], r = gxRate(x), rp = pv ? gxRate(pv) : {}, L = x.live;
  const vs = pv ? (GX.mode === 'm' ? pv.name.toLowerCase() : `il ${pv.name}`) : '';
  const sub = x.fo == null ? 'I first open si misurano da marzo 2026.'
    : `${gxN(x.fo)} persone nuove${GX.mode === 'q' && x.foFrom > 0 ? ' (first open solo da marzo)' : ''}${x.org ? `, ${gxN(x.org)} arrivate senza annuncio (${gxPs(r.org)})` : ''}${L ? ` · ${x.days}` : ''}${vs ? ` · confronto con ${vs}` : ''}`;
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
  const subsD = pv && x.subs !== pv.subs ? `<span class="gx-d ${x.subs > pv.subs ? 'gx-up' : 'gx-dn'}">${x.subs > pv.subs ? '▲ +' : '▼ '}${x.subs - pv.subs}</span>` : '';
  const money = [
    ['Spesa Meta', gxEur(x.spend), r.cpf != null && x.spend ? `${gxEur(r.cpf)} a first open` : '', gxDelta(x.spend, pv && pv.spend, 'neu', L)],
    ['Incassi netti', gxEur(x.net), r.roas != null ? `<b>${gxEur(r.roas)}</b> ogni 1 € di Meta` : '', gxDelta(x.net, pv && pv.net, 'n', L)],
    ['Costo per pagante', r.cpp != null ? gxEur(r.cpp) : '—', x.pay ? `spesa Meta ÷ ${gxN(x.pay)} paganti` : '', gxDelta(r.cpp, rp.cpp, 'cost', L)],
    ['Abbonati paganti', gxN(x.subs), L ? 'oggi' : 'a fine periodo', subsD]
  ].map(a => `<div class="gx-step gx-m"><div class="gx-k">${a[0]}</div><div class="gx-big">${a[1]}</div><div class="gx-r">${a[2]}${a[3] || ''}</div></div>`).join('');
  const chips = ps.map(p => `<button aria-pressed="${p.i === GX.sel}" data-gx-sel="${p.i}">${p.name}${p.live ? '<span class="gx-live" title="in corso"></span>' : ''}</button>`).join('');
  const per = GX.mode === 'm' ? 'mese per mese' : 'trimestre per trimestre';
  return `<div class="st-page gx-page rv">${head}
    <h2 class="gx-title">${x.name} ${GX.data.anno}${L ? ', in corso' : ''}</h2><p class="gx-sub">${sub}</p>
    <div class="gx-chips" role="group" aria-label="Scegli il periodo">${chips}</div>
    <div class="gx-flow">${flow}</div><div class="gx-money">${money}</div>
    ${L ? '<p class="gx-note">Periodo in corso: i numeri assoluti salgono fino a fine periodo, le percentuali si confrontano già. Le prove di questi giorni pagano solo dopo 7 giorni.</p>' : ''}
    <div class="gx-sec"><h3 class="gx-h">Il ${GX.data.anno}, ${per}</h3><p class="gx-sub">Tocca una colonna per aprire quel periodo.</p>
    <div class="gx-grid">
      <div class="gx-card"><h4>Da dove arrivano i first open</h4><div class="gx-leg"><span><i style="background:var(--gx-org)"></i>Organico (Play, senza annuncio)</span><span><i style="background:var(--gx-meta)"></i>Annuncio Meta</span><span><i style="background:var(--gx-alt)"></i>Non attribuito</span></div><svg class="gx-c" id="gx-c1" role="img" aria-label="First open per canale"></svg></div>
      <div class="gx-card"><h4>Su 100 first open, quanti provano e quanti pagano</h4><div class="gx-leg"><span><i style="background:var(--gx-tr)"></i>Prove</span><span><i style="background:var(--gx-pay)"></i>Paganti</span></div><svg class="gx-c" id="gx-c2" role="img" aria-label="Prove e paganti ogni 100 first open"></svg></div>
      <div class="gx-card"><h4>Spesa Meta e incassi netti</h4><div class="gx-leg"><span><i style="background:var(--gx-meta)"></i>Spesa Meta</span><span><i style="background:var(--gx-in)"></i>Incassi netti Google</span></div><svg class="gx-c" id="gx-c3" role="img" aria-label="Spesa e incassi in euro"></svg></div>
      <div class="gx-card"><h4>Abbonati paganti a fine periodo</h4><div class="gx-leg"><span>Chi ha un periodo pagato in corso, mensile o annuale</span></div><svg class="gx-c" id="gx-c4" role="img" aria-label="Abbonati paganti"></svg></div>
    </div></div>
    <div class="gx-sec"><h3 class="gx-h">Tutti i numeri</h3><div class="gx-scroll"><table class="gx-tab">${gxTable(ps)}</table></div>
    <details class="gx-src"><summary>Da dove vengono i numeri</summary><ul>
      <li><b>Visite e installazioni</b>: Play Console, scheda dello store (solo Android). Arrivano a blocchi: ultimo giorno importato ${GX.data.play_fino ? gxDay(GX.data.play_fino) : '—'}.</li>
      <li><b>First open</b>: le persone della pagina Sprint (Android e iPhone), senza robot né account di test. L'evento esiste dal 9/3/2026: i mesi prima restano vuoti.</li>
      <li><b>Organico</b>: Google Play dice che l'installazione non viene da una campagna. Prima di novembre quasi nessuno aveva una sorgente registrata: quella parte è «non attribuito».</li>
      <li><b>Prove e paganti</b>: Google Play, contati nel mese in cui iniziano la prova o pagano la prima volta (anche chi paga senza prova). Senza acquisti di test e interni.</li>
      <li><b>Spesa Meta</b>: Meta Ads giorno per giorno; nei mesi senza quei dati (febbraio e marzo 2026) dal Finance, «Marketing &amp; ADS» con Meta nella descrizione.</li>
      <li><b>Incassi netti</b>: ordini Google pagati nel periodo (primo, rinnovi, recuperi, meno i rimborsi), dopo la commissione.</li>
    </ul></details></div></div>`;
}
function gxTable(ps) {
  const sel = GX.sel, rows = [['Imbuto'], ['Visite scheda Play', x => gxN(x.vis)], ['Installazioni dalla scheda', x => gxN(x.ins)], ['First open', x => gxN(x.fo)],
    ['di cui organici', x => gxN(x.org), 1], ['di cui da annuncio Meta', x => gxN(x.meta), 1], ['di cui iPhone', x => gxN(x.ios), 1],
    ['Nuove prove', x => gxN(x.tr)], ['% sui first open', x => gxPs(gxRate(x).tr), 1], ['Nuovi paganti', x => gxN(x.pay)], ['% sui first open', x => gxPs(gxRate(x).pay), 1], ['di cui senza prova', x => gxN(x.dir), 1],
    ['Soldi'], ['Spesa Meta', x => gxEur(x.spend)], ['Incassi netti', x => gxEur(x.net)], ['Costo per first open', x => gxRate(x).cpf != null && x.spend ? gxEur(gxRate(x).cpf) : '—'],
    ['Costo per pagante', x => gxRate(x).cpp != null ? gxEur(gxRate(x).cpp) : '—'], ['Abbonati paganti a fine periodo', x => gxN(x.subs)]];
  return `<thead><tr><th>${GX.data.anno}</th>${ps.map(p => `<th data-gx-sel="${p.i}" class="${p.i === sel ? 'gx-on' : ''}">${p.short}${p.live ? ' ●' : ''}</th>`).join('')}</tr></thead><tbody>` +
    rows.map(r => r.length === 1 ? `<tr class="gx-sep"><td>${r[0]}</td><td colspan="${ps.length}"></td></tr>`
      : `<tr${r[2] ? ' class="gx-subr"' : ''}><td>${r[0]}</td>${ps.map(p => { const v = r[1](p); return `<td class="${p.i === sel ? 'gx-on' : ''}${v === '—' ? ' gx-na' : ''}">${v}</td>`; }).join('')}</tr>`).join('') + '</tbody>';
}

// ── Grafici: SVG disegnati alla larghezza reale ──
function gxTip(e, h) { const t = document.getElementById('gx-tip'); if (!t) return; t.innerHTML = h; t.style.opacity = 1; const w = t.offsetWidth; t.style.left = Math.min(innerWidth - w - 8, e.clientX + 12) + 'px'; t.style.top = (e.clientY + 14) + 'px'; }
function gxTipOff() { const t = document.getElementById('gx-tip'); if (t) t.style.opacity = 0; }
function gxNice(v) { if (v <= 0) return 1; const e = 10 ** Math.floor(Math.log10(v)), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; }
function gxChart(id, series, opt) {
  const svg = document.getElementById(id); if (!svg) return;
  const ps = gxPeriods(), W = svg.clientWidth, H = 230, pl = opt.pl || 44, pt = 14, pb = 26, N = ps.length, cw = (W - pl) / N, sel = GX.sel;
  if (!W) return;
  const max = gxNice(Math.max(...ps.map(p => opt.total ? series.reduce((s, f) => s + (f.v(p) || 0), 0) : Math.max(...series.map(f => f.v(p) || 0)))) * 1.08 || 1);
  const y = v => pt + (H - pt - pb) * (1 - v / max);
  let g = [0, max / 2, max].map(v => `<line x1="${pl}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--rv-line)"/><text x="${pl - 6}" y="${y(v) + 4}" text-anchor="end">${opt.fmt(v)}</text>`).join('');
  ps.forEach((p, i) => {
    const x0 = pl + i * cw, op = p.i === sel ? 1 : .42;
    if (cw >= 30 || p.i === sel || (i % 2 === N % 2 && Math.abs(p.i - sel) > 1)) g += `<text x="${x0 + cw / 2}" y="${H - 6}" text-anchor="middle" ${p.i === sel ? 'class="gx-v"' : ''}>${p.short}</text>`;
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
      pts.forEach(q => { g += `<circle cx="${q[0]}" cy="${y(q[1])}" r="${q[2] === sel ? 5 : 3.5}" fill="${f.c}" stroke="var(--rv-card)" stroke-width="2"/>`; }); });
    const p = ps[sel], right = sel > N - 2;
    series.forEach((f, j) => { const v = f.v(p); if (v != null) g += `<text class="gx-v" x="${pl + sel * cw + cw / 2 + (right ? -8 : 8)}" y="${y(v) + (j ? 14 : -8)}" text-anchor="${right ? 'end' : 'start'}">${gxPs(v)}</text>`; });
  }
  ps.forEach((p, i) => { g += `<rect class="gx-hit" data-gx-sel="${p.i}" x="${pl + i * cw}" y="0" width="${cw}" height="${H}"/>`; });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = g;
  svg.querySelectorAll('.gx-hit').forEach(h => { const p = ps[+h.dataset.gxSel];
    h.onmousemove = e => gxTip(e, `<b>${p.name}${p.live ? ' (in corso)' : ''}</b><br>` + opt.tip(p)); h.onmouseleave = gxTipOff; });
}
function gxDraw() {
  if (state.page !== 'generale' || !GX.data) return;
  const alt = p => p.fo == null ? null : p.fo - (p.org || 0) - (p.meta || 0);
  gxChart('gx-c1', [{ c: 'var(--gx-org)', v: p => p.org }, { c: 'var(--gx-meta)', v: p => p.meta }, { c: 'var(--gx-alt)', v: alt }], { kind: 'stack', total: true, fmt: gxN,
    tip: p => p.fo == null ? 'First open non misurati' : `${gxN(p.fo)} first open<br>Organico ${gxN(p.org)} · Meta ${gxN(p.meta)} · non attribuito ${gxN(alt(p))}${p.ios ? `<br>di cui iPhone ${gxN(p.ios)}` : ''}` });
  gxChart('gx-c2', [{ c: 'var(--gx-tr)', v: p => gxRate(p).tr }, { c: 'var(--gx-pay)', v: p => gxRate(p).pay }], { kind: 'line', fmt: v => v.toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%',
    tip: p => p.fo == null ? 'First open non misurati' : `Prove ${gxN(p.tr)} = ${gxPs(gxRate(p).tr)}<br>Paganti ${gxN(p.pay)} = ${gxPs(gxRate(p).pay)}<br>su ${gxN(p.fo)} first open` });
  gxChart('gx-c3', [{ c: 'var(--gx-meta)', v: p => p.spend }, { c: 'var(--gx-in)', v: p => p.net }], { kind: 'group', pl: 52, fmt: v => gxNf.format(Math.round(v)) + ' €',
    tip: p => `Spesa Meta ${gxEur(p.spend)}${p.spendFin ? ' (dal Finance)' : ''}<br>Incassi netti ${gxEur(p.net)}${p.pay ? `<br>Costo per pagante ${gxEur(p.spend / p.pay)}` : ''}` });
  gxChart('gx-c4', [{ c: 'var(--gx-in)', v: p => p.subs }], { kind: 'bar', fmt: gxN, tip: p => `${gxN(p.subs)} abbonati paganti ${p.live ? 'oggi' : 'a fine periodo'}` });
}
// Dopo ogni render: grafici, periodo scelto in vista nella fila e nella tabella.
function attachGenerale() {
  if (!GX.bound) {
    GX.bound = true;
    const tip = document.createElement('div'); tip.id = 'gx-tip'; tip.className = 'gx-tip'; document.body.appendChild(tip);
    GX.ro = new ResizeObserver(() => gxDraw());
    document.addEventListener('click', e => {
      if (state.page !== 'generale') return;
      const b = e.target.closest('[data-gx-mode],[data-gx-sel],[data-gx-retry]');
      if (!b) return;
      if ('gxRetry' in b.dataset) { fetchGenerale(); return; }
      if (b.dataset.gxMode) { if (b.dataset.gxMode === GX.mode) return; GX.mode = b.dataset.gxMode; GX.sel = null; }
      else GX.sel = +b.dataset.gxSel;
      gxTipOff(); render();
    });
  }
  if (state.page !== 'generale' || !GX.data) return;
  ['gx-c1', 'gx-c2', 'gx-c3', 'gx-c4'].forEach(id => { const s = document.getElementById(id); if (s) GX.ro.observe(s); });
  gxDraw();
  const ch = document.querySelector('.gx-chips'), c = ch && ch.querySelector('[aria-pressed=true]');
  if (c) ch.scrollLeft = c.offsetLeft - ch.offsetLeft - (ch.clientWidth - c.offsetWidth) / 2;
  const sc = document.querySelector('.gx-scroll'), th = sc && sc.querySelector('th.gx-on');
  if (th) { const fc = sc.querySelector('th').offsetWidth; if (th.offsetLeft + th.offsetWidth > sc.scrollLeft + sc.clientWidth || th.offsetLeft < sc.scrollLeft + fc) sc.scrollLeft = th.offsetLeft - fc - (sc.clientWidth - fc - th.offsetWidth) / 2; }
}
