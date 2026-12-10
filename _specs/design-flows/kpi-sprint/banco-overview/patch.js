// Dopo gli script della dashboard: la scheda dei soldi si sostituisce con un segnaposto (qui si prova il CARICAMENTO, non il disegno)
// e fetchStats conta le chiamate.
window.stCards = () => ({ c: { money: {} } });
window.stCardHtml = () => '<div class="st-card st-big" id="money-ok">SPESA CUMULATA E INCASSI: dati arrivati</div>';
window.drawStatsCharts = () => {};
window.__st = [];
{ const of = window.fetchStats; window.fetchStats = function () { window.__st.push('scope=' + stats.scopeKey + ' data=' + !!stats.data + ' loading=' + stats.loading); return of.apply(this, arguments); }; }
