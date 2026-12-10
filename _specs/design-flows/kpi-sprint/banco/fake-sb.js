// Supabase finto per il banco della pagina Sprint: sprints e kpi_sprint_page rispondono con window.__FIX.
(function () {
  const F = window.__FIX;
  const ok = d => new Promise(r => setTimeout(() => r({ data: d, error: null }), 50));
  const chain = rows => { const p = new Proxy(function () {}, { get(t, k) { if (k === 'then') return r => r({ data: rows, error: null }); return () => p; }, apply() { return p; } }); return p; };
  const sb = {
    auth: { getSession: () => ok({ session: { user: { email: 'operatore@hypemove.app', id: 'x' }, access_token: 't' } }),
      getUser: () => ok({ user: { email: 'operatore@hypemove.app' } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: () => ok(null) },
    rpc(name, a) {
      if (name === 'kpi_sprint_page') return ok({ sprints: a.p_numbers.map(n => F.pages[n]).filter(Boolean), branches: F.branches });
      if (name === 'kpi_sprint_percorsi') return ok({ nodi: F.pc.nodi, in_arrivo: F.pc.in_arrivo, sprints: F.pc.sprints.filter(p => a.p_numbers.includes(p.number)) });
      if (name === 'is_internal_operator') return ok(true);
      return ok(null);
    },
    from: t => chain(t === 'sprints' ? F.nums : t === 'sprint_segments' ? F.segs : []),
    channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}
  };
  window.supabase = { createClient: () => sb };
  window.__boot = () => { state.page = 'sprint'; const s = new URLSearchParams(location.search).get('sprint'); if (s) SPR.sprint = +s; fetchSprintPage(); };
})();
