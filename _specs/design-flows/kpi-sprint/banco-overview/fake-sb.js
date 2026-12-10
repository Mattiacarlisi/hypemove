// Banco Overview: Supabase finto con uscite vere (forma) di kpi_sprint_page e delle RPC retention/stats.
(function () {
  const F = window.__FIX, Q = new URLSearchParams(location.search);
  window.__calls = {};
  const ok = d => new Promise(r => setTimeout(() => r({ data: d, error: null }), 50));
  const bad = m => new Promise(r => setTimeout(() => r({ data: null, error: { message: m } }), 50));
  const rows = [
    { id: '434ed90a-e9e4-43e6-b3f2-9d847b8af8de', number: 25, nome: 'Sprint 25', inizio: '2026-12-10', inizio_ora: '09:40:00', fine: '2026-12-23', fine_ora: null, goal: null, features: null, note: null },
    { id: '620d6f2e-1603-4918-8081-489d0d351e7c', number: 24, nome: 'Sprint 24 - branch', inizio: '2026-12-06', inizio_ora: null, fine: '2026-12-09', fine_ora: null, goal: null, features: null, note: null }];
  const z = n => Array(n).fill(0);
  const chain = rs => { const p = new Proxy(function () {}, { get(t, k) { if (k === 'then') return r => r({ data: rs, error: null }); return () => p; }, apply() { return p; } }); return p; };
  const sb = {
    auth: { getSession: () => ok({ session: { user: { email: 'operatore@hypemove.app', id: 'x' }, access_token: 't' } }),
      getUser: () => ok({ user: { email: 'operatore@hypemove.app' } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: () => ok(null) },
    rpc(name, a) {
      const kk = name + (a && a.p_query ? ':' + a.p_query + ':' + a.p_scope : ''); window.__calls[kk] = (window.__calls[kk] || 0) + 1;
      if (name === 'kpi_sprint_page') return ok({ sprints: a.p_numbers.map(n => F.pages[n]).filter(Boolean), branches: F.branches });
      if (name === 'is_internal_operator') return ok(true);
      if (name === 'kpi_retention_daily_cohort_sizes') return ok([{ sprint_id: rows[0].id, nome: 'Sprint 25', inizio: '2026-12-10', fine: '2026-12-23', cohort_size: 25, first_opens: 31, max_day: -1 }]);
      if (name === 'kpi_retention_voices') return ok([{ evento: 'app_open', etichetta: "Apre l'app" }]);
      if (name === 'kpi_retention_event_daily') return ok([{ sprint_id: rows[0].id, n: 31, max_day: -1, days: z(31), base: z(31) }]);
      if (name === 'kpi_stats_sprints') return ok(rows.map(r => ({ id: r.id, numero: r.number, nome: r.nome, inizio: r.inizio, fine: r.fine, predefinito: r.number === 25 })));
      if (name === 'kpi_cache_get') return Q.get('err') ? bad('Errore di prova: il database non risponde') : ok({ data: { sprint_curves: { sprints: [] }, meta: { sprint: { id: rows[0].id, numero: 25, nome: 'Sprint 25', inizio: '2026-12-10', fine: '2026-12-23' }, oggi: '2026-12-10' } }, computed_at: new Date().toISOString(), stale: false });
      return ok(null);
    },
    from: t => chain(t === 'sprints' ? rows : t === 'sprint_segments' ? F.segs : []),
    channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}
  };
  window.supabase = { createClient: () => sb };
  window.__boot = () => {};
})();
