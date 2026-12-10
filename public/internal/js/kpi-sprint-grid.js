// Griglia degli sprint: un componente a sé, per ogni schermata della dashboard dove si sceglie uno sprint.
// Dieci numeri per riga; sopra, le voci in più della pagina («Il migliore», «Periodo libero»); sotto, la striscia dello
// sprint su cui si passa; uno sprint con più varianti apre un fumetto sopra la sua casella (sprint intero con l'icona
// a strati, poi a, b, c…). Design approvato da Danilo il 10/12/2026. Nessun legame con lo stato delle pagine.
//
//   const sprints = await SprintGrid.load(sb);                       // oppure un elenco costruito dalla pagina
//   const grid = SprintGrid.mount(el, { sprints, selected: ['24'], mode: 'single', onChange: keys => … });
//   grid.update({ selected: ['25'] });  grid.destroy();
//
// Chiave di una scelta: il numero dello sprint ('24' = sprint intero) oppure numero + lettera ('24b' = una variante).
// Opzioni: mode 'single' (una chiave, onChange a ogni scelta) | 'multi' (le chiavi scelte restano segnate e si tolgono
// toccandole di nuovo; oltre max le altre si spengono); variants false = niente fumetto, si sceglie solo lo sprint;
// extras [{ key, label, icon: 'trophy' | 'calendar' }] = voci in più sopra i numeri; canPick(key) spegne una scelta.
const SprintGrid = (() => {
  const ICON = {
    branch: '<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'
  };
  const ic = (n, px) => `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const line = (icon, text) => `<div class="sg-line${text ? '' : ' sg-off'}"><span class="sg-ic">${ic(icon, 16)}</span>${text ? `<span>${esc(text)}</span>` : ''}</div>`;

  // Elenco pronto per la griglia: { number, goal, branch, variants: [{ key, segment, branch, goal }] }.
  // Lo sprint intero ha il ramo solo se tutte le varianti hanno lo stesso; dopo la a, l'obiettivo di una variante è la sua nota di cambio.
  async function load(sb) {
    const [sp, seg, decl] = await Promise.all([
      sb.from('sprints').select('id, number, goal').not('number', 'is', null),
      sb.from('sprint_segments').select('sprint_id, segment, branch_id, change_note'),
      sb.rpc('kpi_sprint_page', { p_numbers: [] })
    ]);
    const err = sp.error || seg.error || decl.error;
    if (err) throw err;
    const names = {}; ((decl.data && decl.data.branches) || []).forEach(b => { names[b.id] = b.name; });
    return (sp.data || []).map(s => {
      const vs = (seg.data || []).filter(g => g.sprint_id === s.id).sort((a, b) => a.segment.localeCompare(b.segment));
      const variants = vs.map((g, i) => ({ key: s.number + g.segment, segment: g.segment, branch: g.branch_id ? names[g.branch_id] || g.branch_id : '', goal: i ? g.change_note || '' : s.goal || '' }));
      return { number: s.number, goal: s.goal || '', branch: variants.length && variants.every(v => v.branch === variants[0].branch) ? variants[0].branch : '', variants };
    }).sort((a, b) => a.number - b.number);
  }

  function mount(el, opts) {
    let o = Object.assign({ sprints: [], selected: [], mode: 'single', variants: true, max: Infinity, extras: [], canPick: () => true, onChange: () => {} }, opts);
    let hover = null, pop = null;
    const byNum = n => o.sprints.find(s => s.number === n);
    const many = s => o.variants && s.variants.length > 1;
    const chosen = key => o.selected.includes(key);
    const ofSprint = n => o.selected.some(k => parseInt(k, 10) === n);
    // Una scelta si può fare se la pagina lo permette e, in multi, se è già scelta (si toglie) o c'è ancora posto.
    const can = key => o.canPick(key) && (o.mode !== 'multi' || chosen(key) || o.selected.length < o.max);
    function pick(key) {
      if (o.mode === 'multi') o.selected = chosen(key) ? o.selected.filter(k => k !== key) : [...o.selected, key];
      else o.selected = [key];
      draw();
      o.onChange(o.selected.slice(), key);
    }

    function draw() {
      const last = Math.max(0, ...o.sprints.map(s => s.number)), cells = [];
      for (let n = 1; n <= Math.max(1, Math.ceil(last / 10)) * 10; n++) {
        const s = byNum(n), key = String(n);
        const off = !s || (!many(s) && !can(key));
        const state = !s ? ' sg-none' : (o.mode === 'single' ? (ofSprint(n) ? ' sg-on' : '') : (ofSprint(n) ? ' sg-mark' : ''));
        cells.push(`<button class="sg-cell${state}" data-n="${n}" ${off ? 'disabled' : ''} aria-label="Sprint ${n}" aria-pressed="${!!(s && ofSprint(n))}">${n}</button>`);
      }
      const extras = o.extras.length ? `<div class="sg-extras">${o.extras.map(x => `<button class="sg-extra${chosen(x.key) ? (o.mode === 'single' ? ' sg-on' : ' sg-mark') : ''}" data-x="${esc(x.key)}" ${can(x.key) ? '' : 'disabled'}><span class="sg-xic">${ic(x.icon, 16)}</span>${esc(x.label)}</button>`).join('')}</div>` : '';
      el.innerHTML = `<div class="sg">${extras}<div class="sg-grid">${cells.join('')}</div><div class="sg-strip"></div></div>`;
      hover = null; pop = null;
      strip();
    }
    function strip() {
      const s = hover != null && byNum(hover), box = el.querySelector('.sg-strip');
      el.querySelectorAll('.sg-cell').forEach(b => b.classList.toggle('sg-hov', +b.dataset.n === hover || +b.dataset.n === pop));
      if (!box) return;
      box.innerHTML = s ? `<b class="sg-n">${s.number}</b><div class="sg-lines">${s.variants.length <= 1 ? line('branch', s.branch) : ''}${line('target', s.goal)}</div>` : '';
    }
    function openPop(n) {
      closePop();
      const s = byNum(n), wrap = el.querySelector('.sg'), cell = el.querySelector(`.sg-cell[data-n="${n}"]`);
      pop = n;
      const choices = [{ key: String(n), branch: s.branch, goal: s.goal, whole: true }, ...s.variants];
      const p = document.createElement('div');
      p.className = 'sg-pop';
      p.innerHTML = `<div class="sg-row">${choices.map(c => `<button class="sg-pc${chosen(c.key) ? ' sg-mark' : ''}" data-k="${c.key}" ${can(c.key) ? '' : 'disabled'} aria-label="${c.whole ? 'Sprint ' + n + ' intero' : 'Variante ' + c.key}">${c.whole ? ic('layers', 18) : esc(c.segment)}</button>`).join('')}</div><div class="sg-info"></div>`;
      wrap.appendChild(p);
      const info = key => { const c = choices.find(x => x.key === key) || choices[0]; p.querySelector('.sg-info').innerHTML = line('branch', c.branch) + line('target', c.goal); };
      info(String(n));
      p.addEventListener('mouseover', e => { const b = e.target.closest('.sg-pc'); if (b) info(b.dataset.k); });
      // Sopra la casella, mai fuori dal riquadro: se a destra non ci sta si allinea a sinistra della casella, e viceversa.
      const wr = wrap.getBoundingClientRect(), cr = cell.getBoundingClientRect();
      let left = cr.left - wr.left;
      if (left + p.offsetWidth > wr.width) left = cr.right - wr.left - p.offsetWidth;
      left = Math.max(0, Math.min(left, wr.width - p.offsetWidth));
      p.style.left = left + 'px';
      p.style.top = Math.max(0, cr.top - wr.top - p.offsetHeight - 10) + 'px';
      p.style.setProperty('--tip', Math.min(Math.max(cr.left - wr.left + cr.width / 2 - left, 12), p.offsetWidth - 12) + 'px');
      strip();
    }
    function closePop() { const p = el.querySelector('.sg-pop'); if (p) p.remove(); pop = null; strip(); }

    const touch = () => window.matchMedia('(hover: none)').matches;
    const onOver = e => { if (touch()) return; const c = e.target.closest('.sg-cell:not(.sg-none)'); if (c && hover !== +c.dataset.n) { hover = +c.dataset.n; strip(); } };
    const onClick = e => {
      const t = e.target.closest('button');
      if (t && el.contains(t)) e.stopPropagation();
      if (t && t.classList.contains('sg-pc')) { pick(t.dataset.k); return; }
      if (t && t.classList.contains('sg-extra')) { pick(t.dataset.x); return; }
      if (!t || !t.classList.contains('sg-cell') || t.disabled) { if (pop != null && !e.target.closest('.sg-pop')) closePop(); return; }
      const n = +t.dataset.n, s = byNum(n);
      hover = n; strip();
      if (many(s)) { if (pop === n) closePop(); else openPop(n); return; }
      pick(String(n));
    };
    el.addEventListener('mouseover', onOver);
    el.addEventListener('click', onClick);
    draw();
    return {
      update(next) { o = Object.assign(o, next); draw(); },
      destroy() { el.removeEventListener('mouseover', onOver); el.removeEventListener('click', onClick); el.innerHTML = ''; }
    };
  }
  return { load, mount };
})();
