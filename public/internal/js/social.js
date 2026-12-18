// ============================================================
// HYPEMOVE · SOCIAL — Instagram, Facebook e TikTok in cinque pagine: Oggi (cosa serve da te), Post, Programma, Risultati, Idee.
// Ogni post approvato esce su tutte le piattaforme: Facebook con la condivisione automatica di Instagram,
// TikTok quando il post è uscito sul profilo Instagram (mai con la copia di prova). Eccezione: «Non su TikTok».
// Dati: tabelle social_* (RLS: solo operatori, migration 20261125160000 e seguenti).
// Login: lo stesso email+password delle altre pagine interne (stessa sessione di kpi.html).
// Tutto il testo entra con textContent: qui non si costruisce mai HTML da stringhe.
// La pubblicazione su Instagram non passa da qui: publish_at è solo il programma.
// ============================================================
const SUPABASE_URL = 'https://fiwskdxntgcredypplub.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZpd3NrZHhudGdjcmVkeXBwbHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDkwMzIxNzAsImV4cCI6MjA2NDYwODE3MH0.W5b8A2zfm0Oeo746SXcANdeRhd2HsAMk5ND9Uc-q7Uo';
const MEDIA = `${SUPABASE_URL}/storage/v1/object/public/social-media/`;
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const PAGINE = [
  ['oggi', 'Oggi', 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6'],
  ['post', 'Post', 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z'],
  ['storie', 'Storie', 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 7.500a4.500 4.500 0 1 0 0 9a4.500 4.500 0 1 0 0-9z'],
  ['programma', 'Programma', 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4'],
  ['risultati', 'Risultati', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  ['idee', 'Idee', 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.600 10.800c.6.500 1 1.200 1 2.200h5.200c0-1 .4-1.700 1-2.200A6 6 0 0 0 12 3z'],
];
const STATI = { da_vedere: 'Da decidere', revisione: 'Da rifare', rifatto: 'Rifatto, da decidere', approvato: 'Approvato', scartato: 'Scartato', pubblicato: 'Pubblicato', archivio: 'Archivio' };
const TEMI = { sonoio: 'Sono io', parliamone: 'Parliamone', miserve: 'Mi serve', natale: 'Natale' };
const TEMI_NOTA = { sonoio: 'Per le condivisioni', parliamone: 'Per i commenti', miserve: 'Per i salvataggi', natale: 'Dall’8 al 27 dicembre' };
const FORMATI = { fr: 'Frase e risposta', qu: 'Carta a quadretti', pd: 'Prima e dopo', sc: 'Scene da film', fo: 'Foto di casa', na: 'Natale', fi: 'Figurine', tr: 'Tribunale di Moovy', re: 'Reel', tv: 'Quiz in tv', se: 'Da tenere', ar: 'Archivio', st: 'Storia in evidenza' };
// Storie in evidenza (formato 'st', una riga per evidenza): non escono mai nel feed. Le mette Mattia dal telefono,
// perché evidenza e copertina Instagram non si creano via API; il database vieta programma, TikTok e «pubblicato».
const EVIDENZE = ['inizia', 'allenati', 'calorie', 'chi'];
const storia = (p) => p.formato === 'st';
const SETTIMANA = 13;                 // post previsti a settimana (due al giorno, uno la domenica)
const INIZIO = '2026-11-30';

const S = { page: 'oggi', tema: 'tutti', stato: 'decidere', ris: 'numeri', piat: 'instagram', mese: null, risul: null, giorni: 30, link: { instagram: null, instagram_en: null, tiktok: null }, pagIg: 'it', tt: null, ttd: null, ig: null, conn: null, conns: [], prof: null, recenti: new Map(), appena: null, vista: 'calendario', dopo: true, sett: null, apri: null, coda: [], posts: [], storie: [], rev: [], idee: [], ob: [], kpi: null, caricato: false };
try { const p = localStorage.getItem('hm_social_page'); if (PAGINE.some(([k]) => k === p)) S.page = p; } catch (e) {}

// ── piccoli attrezzi ──
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
    else if (k === 'aria') for (const [a, x] of Object.entries(v)) e.setAttribute('aria-' + a, x);
    else if (k === 'role' || k === 'for') e.setAttribute(k, v);
    else e[k] = v;
  }
  e.append(...kids.flat(Infinity).filter((x) => x != null && x !== false));
  return e;
}
const icona = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.900'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('width', '18'); s.setAttribute('height', '18'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p); return s; };
const bottone = (txt, cls, fn, extra) => el('button', { type: 'button', className: 'so-b ' + (cls || ''), textContent: txt, on: { click: fn }, ...(extra || {}) });
const thumb = (m) => MEDIA + m.path.replace('posts/', 'thumbs/').replace(/\.mp4$/, '.jpg');
const ROMA = 'Europe/Rome';
const fmtGiorno = new Intl.DateTimeFormat('sv-SE', { timeZone: ROMA, year: 'numeric', month: '2-digit', day: '2-digit' });
const fmtOra = new Intl.DateTimeFormat('it-IT', { timeZone: ROMA, hour: '2-digit', minute: '2-digit', hour12: false });
const giorno = (d) => fmtGiorno.format(new Date(d));
const ora = (d) => fmtOra.format(new Date(d));
const leggibile = (iso, opz) => new Intl.DateTimeFormat('it-IT', { timeZone: 'UTC', ...(opz || { weekday: 'long', day: 'numeric', month: 'long' }) }).format(new Date(iso + 'T12:00:00Z'));
const piu = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lunedi = (iso) => piu(iso, -((new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7));
// «30 novembre, 12:30» di Roma → istante, anche a cavallo dell'ora legale
function istante(g, h) { const u = new Date(`${g}T${h}:00Z`).getTime(); const sposta = (t) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: ROMA, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(t)).map((x) => [x.type, x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t; }; let t = u - sposta(u); t = u - sposta(t); return new Date(t).toISOString(); }
const num = (v) => v == null ? '–' : new Intl.NumberFormat('it-IT').format(v);
const alza = (t) => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight + 4, 420) + 'px'; };
let toastT;
// azione = [testo, fn]: un tasto dentro il toast (es. «Annulla»), che allora resta più a lungo.
function toast(msg, ok, azione) { document.querySelector('.toast')?.remove(); const t = el('div', { className: 'toast ' + (ok === false ? 'error' : 'success') + (azione ? ' con-tasto' : ''), role: 'status' }, el('span', { textContent: msg }), azione ? el('button', { type: 'button', className: 'so-toast-b', textContent: azione[0], on: { click: () => { t.remove(); azione[1](); } } }) : null); document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), azione ? 7000 : 3200); }
const post = (id) => S.posts.find((p) => p.id === id) || S.storie.find((p) => p.id === id);
const revDi = (id) => S.rev.filter((r) => r.post_id === id).sort((a, b) => a.created_at < b.created_at ? -1 : 1);
const daDecidere = () => S.posts.filter((p) => p.stato === 'da_vedere' || p.stato === 'rifatto');
const approvatiLiberi = () => S.posts.filter((p) => p.stato === 'approvato' && !p.publish_at);
const controlliOk = (p) => Array.isArray(p.controlli) && p.controlli.every((c) => c.ok);
// Controlli della didascalia: si ricalcolano mentre si scrive.
function controllaTesto(t) {
  const out = [];
  const tag = (t.match(/#[\p{L}\d_]+/gu) || []).length;
  if (t.length > 2200) out.push('Troppo lunga: ' + t.length + ' caratteri su 2.200');
  if (tag > 30) out.push(tag + ' hashtag, il massimo è 30');
  if (/\b(gratis|gratuit[aoie])\b/i.test(t)) out.push('C’è «gratis»');
  if (/duolingo/i.test(t)) out.push('C’è «Duolingo»');
  if (/\btagga\b|scrivi v o f/i.test(t)) out.push('Chiede di taggare o di scrivere una parola: Instagram lo penalizza');
  if (/https?:\/\//i.test(t)) out.push('I link nella didascalia non si possono toccare');
  return out;
}
const pronto = (p) => controlliOk(p) && !controllaTesto(p.didascalia).length;
// Reel di prova (lo vedono solo i non follower): 'si' uscito, 'in_corso' chiesto o preso dal cron, 'errore', null mai.
const prova = (p) => p.reel_prova_media_id ? 'si' : p.reel_prova_errore ? 'errore' : p.reel_prova_dal || p.reel_prova_chiesto ? 'in_corso' : null;
const unReel = (p) => p.formato === 're' && p.media.length === 1 && p.media[0].type === 'video';

// ── piattaforme ──
const NOMI = { ig: 'Instagram', fb: 'Facebook', tt: 'TikTok' };
const LOGHI = {
  ig: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM17.500 6.500h.010',
  fb: 'M15 3h-2.500A4.500 4.500 0 0 0 8 7.500V10H5.500v4H8v7h4v-7h3l.700-4H12V7.800c0-.600.400-.800 1-.800h2z',
  tt: 'M14 3v11.500a3.500 3.500 0 1 1-3.500-3.500M14 3c.400 2.600 2.400 4.600 5 5',
};
const ttCollegato = () => !!S.tt?.collegato_il;
// Come sta il post su ogni piattaforma: [{ k, stato: uscito|auto|corso|attesa|errore|escluso, nota, link }].
// Unica fonte per card, calendario e scheda. Solo per i post approvati o pubblicati.
function piattaforme(p) {
  if (!['approvato', 'pubblicato'].includes(p.stato)) return null;
  const fuori = p.stato === 'pubblicato';
  const ig = fuori ? { stato: 'uscito', nota: p.pubblicato_il ? 'Uscito ' + dataBreve(p.pubblicato_il) : 'Uscito', link: p.permalink }
    : p.pubblicazione === 'errore' ? { stato: 'errore', nota: p.pubblicazione_errore || 'Non è uscito' }
    : p.pubblicazione === 'in_corso' ? { stato: 'corso', nota: 'Sta uscendo' }
    : p.etichetta_ia ? { stato: 'attesa', nota: 'Da pubblicare a mano' }
    : { stato: 'attesa', nota: p.publish_at ? 'Esce ' + dataBreve(p.publish_at) : 'Senza data' };
  const fb = fuori ? { stato: 'auto', nota: 'Condiviso in automatico da Instagram' } : { stato: 'attesa', nota: 'Esce insieme a Instagram' };
  const tt = p.account === 2 ? { stato: 'escluso', nota: 'Post inglese: TikTok resta italiano' }
    : p.tt_escluso ? { stato: 'escluso', nota: 'Non su TikTok' }
    : p.tt_stato === 'uscito' ? { stato: 'uscito', nota: p.tt_il ? 'Uscito ' + dataBreve(p.tt_il) : 'Uscito', link: p.tt_permalink }
    : p.tt_stato === 'errore' ? { stato: 'errore', nota: p.tt_errore || 'Non è uscito' }
    : p.tt_stato === 'in_corso' ? { stato: 'corso', nota: 'Sta uscendo' }
    : !ttCollegato() ? { stato: 'attesa', nota: 'TikTok da collegare' }
    : fuori && p.pubblicato_il && S.tt.pubblica_dal && p.pubblicato_il < S.tt.pubblica_dal ? { stato: 'escluso', nota: 'Uscito prima del collegamento TikTok' }
    : !S.tt.prefisso_ok ? { stato: 'attesa', nota: 'TikTok deve ancora verificare la cartella dei file' }
    : { stato: 'attesa', nota: fuori ? 'Esce entro pochi minuti' : 'Esce quando è sul profilo Instagram' };
  // account 2 = @hypemove.coach, la pagina inglese: lo si dice nella nota di Instagram
  if (p.account === 2) ig.nota = '@hypemove.coach (inglese) · ' + ig.nota;
  return [{ k: 'ig', ...ig }, { k: 'fb', ...fb }, { k: 'tt', ...tt }];
}
function logo(k, lato) { const s = icona(LOGHI[k]); s.setAttribute('width', lato || 15); s.setAttribute('height', lato || 15); return s; }
// Tre tondi con lo stato a parole nel title: mai solo colore. «vivo» = link cliccabili (fuori dai bottoni).
function iconePiattaforme(p, vivo) {
  const l = piattaforme(p); if (!l) return null;
  return el('div', { className: 'so-pf' }, l.map((x) => {
    const testo = NOMI[x.k] + ': ' + x.nota, link = vivo && x.link && x.link.startsWith('https://');
    return el(link ? 'a' : 'span', { className: 'so-pf-i ' + x.stato, title: testo, aria: { label: testo }, ...(link ? { href: x.link, target: '_blank', rel: 'noopener', on: { click: (e) => e.stopPropagation() } } : { role: 'img' }) }, logo(x.k));
  }));
}

// ── dati ──
async function carica() {
  const [p, r, i, o, k, c, l, d, pf, lt, t, n, td, le] = await Promise.all([
    sb.from('social_posts').select('*').order('ordine'),
    sb.from('social_revisioni').select('*').order('created_at'),
    sb.from('social_idee').select('*').order('id'),
    sb.from('social_obiettivi').select('*').order('ordine'),
    sb.rpc('social_kpi'),
    sb.from('social_instagram').select('*').order('id'),
    sb.rpc('social_link', { p_giorni: S.giorni }),
    sb.rpc('social_instagram_dati'),
    sb.rpc('social_profilo'),
    sb.rpc('social_link', { p_giorni: S.giorni, p_piattaforma: 'tiktok' }),
    sb.from('social_tiktok').select('*'),
    sb.rpc('social_risultati'),
    sb.rpc('social_tiktok_dati'),
    sb.rpc('social_link', { p_giorni: S.giorni, p_piattaforma: 'instagram_en' }),
  ]);
  const err = [p, r, i, o].find((x) => x.error);
  if (err) throw err.error;
  // Le storie stanno in una lista a parte: così Post, Programma, Profilo e Oggi non le vedono mai come post del feed.
  Object.assign(S, { posts: p.data.filter((x) => !storia(x)), storie: p.data.filter(storia), rev: r.data, idee: i.data, ob: o.data, kpi: k.error ? null : k.data, conn: c.error ? null : c.data?.[0] ?? null, conns: c.error ? [] : c.data ?? [], link: { instagram: l.error ? null : l.data, instagram_en: le.error ? null : le.data, tiktok: lt.error ? null : lt.data }, tt: t.error ? null : t.data?.[0] ?? null, ig: d.error ? null : d.data, prof: pf.error ? null : pf.data, risul: n.error ? null : n.data, ttd: td.error ? null : td.data, caricato: true });
}
// Ogni scrittura: prima il server, poi la pagina si ridisegna con quello che il server ha davvero.
let occupato = false;
async function scrivi(fn, detto) {
  if (occupato) return false;
  occupato = true;
  try {
    const { error } = await fn();
    if (error) throw error;
    await carica();
    if (detto) toast(detto);
    return true;
  } catch (e) {
    console.error('social', e);
    toast(navigator.onLine === false ? 'Sei senza connessione. Non è stato salvato.' : /prima va approvato/.test(e.message || '') ? 'Prima va approvato.' : /controlli non superati/.test(e.message || '') ? 'Prima vanno sistemati i controlli.' : /di prova|preso in carico|etichetta IA|non è un Reel/.test(e.message || '') ? 'Non fatto: ' + e.message + '.' : /tt_escluso_fermo/.test(e.message || '') ? 'È già partito su TikTok.' : 'Non salvato. Riprova.', false);
    return false;
  } finally { occupato = false; disegna(); }
}
const daDec = (p) => p.stato === 'da_vedere' || p.stato === 'rifatto';
async function decidi(id, stato) {
  const prima = post(id)?.stato;
  if (stato !== 'da_vedere' && !S.recenti.has(id)) S.recenti.set(id, prima);
  S.appena = id;
  const ok = await scrivi(() => sb.rpc('social_decidi', { p_post: id, p_stato: stato }));
  if (!ok || stato === 'da_vedere') { S.recenti.delete(id); if (S.appena === id) S.appena = null; disegna(); }
  setTimeout(() => { if (S.appena === id) S.appena = null; }, 900);
  return ok;
}
const dataBreve = (t) => leggibile(giorno(t), { weekday: 'short', day: 'numeric', month: 'short' }) + ' alle ' + ora(t);
// Cosa è successo a questo post, a parole, e cosa succede adesso.
function esito(p) {
  if (storia(p) && p.stato === 'approvato') return p.messa_il ? ['pub', '✓', 'Sul profilo', 'Messa ' + dataBreve(p.messa_il)] : ['si', '✓', 'Approvata', 'Da mettere dal telefono'];
  if (p.pubblicazione === 'errore') return ['no', '!', 'Non è uscito', p.pubblicazione_errore || ''];
  if (p.pubblicazione === 'in_corso') return ['att', '…', 'Sta uscendo', 'Ci vuole un minuto'];
  if (p.stato === 'approvato') return ['si', '✓', 'Approvato', p.publish_at ? 'Esce ' + dataBreve(p.publish_at) : p.etichetta_ia ? 'Da pubblicare a mano' : 'Scegli quando esce'];
  if (p.stato === 'revisione') return ['att', '↻', 'Da rifare', 'L’ha in mano Claude'];
  if (p.stato === 'scartato') return ['no', '✕', 'Scartato', 'Non esce'];
  if (p.stato === 'pubblicato') return ['pub', '✓', 'Pubblicato', p.pubblicato_il ? dataBreve(p.pubblicato_il) : ''];
  return null;
}
function fascia(p, grande) {
  const e = esito(p); if (!e) return null;
  return el('div', { className: 'so-esito ' + e[0] + (grande ? ' grande' : '') + (S.appena === p.id ? ' pop' : ''), role: 'status' }, el('i', { textContent: e[1], aria: { hidden: 'true' } }), el('div', {}, el('b', { textContent: e[2] }), e[3] ? el('span', { textContent: e[3] }) : null));
}
// Primo posto libero per un approvato, lo stesso che userebbe «Distribuisci da solo».
const primoPosto = (id) => pianoAutomatico().find((x) => x.id === id)?.publish_at || null;
const aggiorna = (id, campi, detto) => scrivi(() => sb.from('social_posts').update(campi).eq('id', id), detto);
// Messo in programma: la scheda si chiude, la card si accende con «Esce …» e il toast dice quando, con «Annulla».
async function programma(p, t) {
  const prima = p.publish_at || null;
  if (!(await aggiorna(p.id, { publish_at: t }))) return;
  chiudi(); S.appena = p.id; disegna();
  document.querySelector(`.so-card[data-id="${CSS.escape(p.id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  setTimeout(() => { if (S.appena === p.id) S.appena = null; }, 900);
  toast('Esce ' + leggibile(giorno(t), { weekday: 'long', day: 'numeric', month: 'long' }) + ' alle ' + ora(t), true,
    ['Annulla', () => aggiorna(p.id, { publish_at: prima }, prima ? 'Rimesso com’era' : 'Tolto dal programma')]);
}
const chiediProva = (p, si) => scrivi(() => sb.rpc('social_chiedi_prova', { p_post: p.id, p_si: si }), si ? 'Esce di prova entro 5 minuti' : 'Prova annullata');
// Riquadro della prova nella scheda: com'è andata, oppure il tasto per farla.
function riquadroProva(p) {
  if (!unReel(p)) return null;
  const s = prova(p), quando = p.reel_prova_dal || p.reel_prova_chiesto;
  if (s === 'si') return el('div', { className: 'so-prova si' }, el('div', {}, el('b', { textContent: 'In prova dal ' + dataBreve(quando) }), el('span', { textContent: 'Lo vedono solo i non follower' })), p.reel_prova_permalink ? el('a', { href: p.reel_prova_permalink, target: '_blank', rel: 'noopener', className: 'so-b', textContent: 'Apri su Instagram' }) : null);
  if (s === 'in_corso') return el('div', { className: 'so-prova att' }, el('div', {}, el('b', { textContent: 'Sta uscendo di prova' }), el('span', { textContent: 'Entro 5 minuti' })), p.reel_prova_dal ? null : bottone('Annulla', '', () => chiediProva(p, false)));
  if (s === 'errore') return el('div', { className: 'so-prova no' }, el('div', {}, el('b', { textContent: 'La prova non è uscita' }), el('span', { textContent: p.reel_prova_errore })), bottone('Riprova', 'pri', () => chiediProva(p, true)));
  if (['scartato', 'archivio'].includes(p.stato) || p.etichetta_ia) return null;
  const ok = pronto(p);
  return el('div', { className: 'so-prova' }, el('div', {}, el('b', { textContent: 'Provalo prima sui non follower' }), el('span', { textContent: ok ? 'Non esce sul profilo' : 'Prima vanno sistemati i controlli' })), bottone('Metti in prova adesso', 'pri', () => chiediProva(p, true), { disabled: !ok }));
}
// Riquadro nella scheda: una riga per piattaforma con lo stato, il link e l'eccezione «Non su TikTok».
function riquadroPiattaforme(p) {
  const l = piattaforme(p); if (!l) return null;
  const azione = (x) => {
    if (x.link && x.link.startsWith('https://')) return el('a', { href: x.link, target: '_blank', rel: 'noopener', className: 'so-b', textContent: 'Apri' });
    if (x.k === 'tt' && !p.tt_stato && p.account !== 2) return el('button', { type: 'button', className: 'so-mod', textContent: p.tt_escluso ? 'Rimetti su TikTok' : 'Non su TikTok', on: { click: () => aggiorna(p.id, { tt_escluso: !p.tt_escluso }, p.tt_escluso ? 'Esce anche su TikTok' : 'Non esce su TikTok') } });
    return null;
  };
  return el('div', { className: 'so-pfr' }, el('span', { className: 'so-lab', style: 'margin:0', textContent: 'Dove esce' }), l.map((x) => el('div', { className: 'so-pfr-r ' + x.stato }, el('span', { className: 'so-pf-i ' + x.stato, aria: { hidden: 'true' } }, logo(x.k)), el('div', {}, el('b', { textContent: NOMI[x.k] }), el('span', { textContent: x.nota })), azione(x))));
}

// ── cornice ──
const storieDaMettere = () => S.storie.filter((p) => p.stato === 'approvato' && !p.messa_il);
function conta(k) { return k === 'post' ? daDecidere().length : k === 'storie' ? S.storie.filter(daDec).length + storieDaMettere().length : k === 'programma' ? approvatiLiberi().length : 0; }

// Salva sul telefono le storie di un'evidenza e la copertina: con la condivisione del telefono finiscono nelle foto,
// dove Instagram le prende per la storia. Dove la condivisione di file non c'è (computer) si scaricano.
async function salvaStorie(p) {
  const voci = [...p.media.map((m, i) => [MEDIA + m.path, p.id + '-' + (i + 1) + '.jpg']), ...(p.copertina ? [[MEDIA + p.copertina, p.id + '-copertina.jpg']] : [])];
  let file;
  try { file = await Promise.all(voci.map(async ([u, nome]) => { const r = await fetch(u); if (!r.ok) throw new Error('file ' + r.status); return new File([await r.blob()], nome, { type: 'image/jpeg' }); })); }
  catch (e) { console.error('social', e); toast(navigator.onLine === false ? 'Sei senza connessione.' : 'Le immagini non si scaricano. Riprova.', false); return; }
  if (navigator.canShare?.({ files: file })) {
    try { await navigator.share({ files: file }); } catch (e) { if (e.name !== 'AbortError') toast('Non salvate. Riprova.', false); }
    return;
  }
  for (const f of file) { const u = URL.createObjectURL(f); const a = el('a', { href: u, download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  toast(file.length + ' immagini scaricate');
}
const segnaMessa = (p, si) => aggiorna(p.id, { messa_il: si ? new Date().toISOString() : null }, si ? 'Segnata sul profilo' : 'Tolta la spunta');
// Riquadro nella scheda di un'evidenza approvata: salva, i tre passi sul telefono, «le ho messe».
function riquadroStoria(p) {
  if (!storia(p) || p.stato !== 'approvato') return null;
  return el('div', { className: 'so-box so-ev-come' },
    el('span', { className: 'so-lab', style: 'margin:0', textContent: 'Come si mette' }),
    el('ol', {}, el('li', { textContent: 'Salva le immagini sul telefono.' }), el('li', { textContent: 'Pubblicale come storia, in ordine.' }), el('li', { textContent: 'Tieni premuto sul cerchio Evidenza e scegli la copertina.' })),
    el('div', { className: 'so-due' }, bottone('Salva sul telefono', 'pri', () => salvaStorie(p)), p.messa_il ? bottone('Non è ancora sul profilo', '', () => segnaMessa(p, false)) : bottone('L’ho messa sul profilo', '', () => segnaMessa(p, true))));
}
function vai(k) { S.page = k; S.recenti.clear(); try { localStorage.setItem('hm_social_page', k); } catch (e) {} window.scrollTo(0, 0); disegna(); }
function disegna() {
  const app = document.getElementById('app');
  const voci = (cls) => PAGINE.map(([k, t, d]) => { const n = conta(k); return el('button', { type: 'button', className: cls + (S.page === k ? (cls ? ' active' : 'on') : ''), on: { click: () => vai(k) }, aria: S.page === k ? { current: 'page' } : {} }, icona(d), cls ? t : el('span', { textContent: t }), n ? el('span', { className: 'so-n', textContent: n }) : null); });
  const main = el('main', { className: 'main so-main' });
  app.replaceChildren(
    el('aside', { className: 'sidebar' }, el('a', { className: 'sidebar-logo', href: 'index.html' }, el('div', { className: 'logo-mark' }, 'Hype', el('span', { textContent: 'move' })), el('div', { className: 'logo-sub', textContent: 'Social' })), el('nav', { className: 'nav' }, voci('nav-item')), el('div', { className: 'nav', style: 'flex:none' }, el('button', { type: 'button', className: 'nav-item', textContent: 'Esci', on: { click: esci } }))),
    main,
    el('nav', { className: 'so-bassa', aria: { label: 'Sezioni' } }, voci('')),
  );
  if (!S.caricato) { main.append(el('p', { className: 'so-vuoto', textContent: 'Carico…' })); return; }
  VISTE[S.page](main);
  scheda();
}
const testa = (t, s) => el('div', { className: 'so-head' }, el('h1', { textContent: t }), s ? el('p', { textContent: s }) : null);
const vuoto = (t) => el('p', { className: 'so-vuoto', textContent: t });

// ── carta di un post ──
// Se il file non c'è (caricamento interrotto) lo si dice: prima restava un riquadro vuoto o un lettore a zero secondi.
const senzaFile = (n, video) => n.replaceWith(el('span', { className: 'so-manca', textContent: video ? 'Il video non è stato caricato' : 'Il file non c’è' }));
function carta(p, coda) {
  const m = p.media[0], ultima = revDi(p.id).at(-1);
  const tag = m?.type === 'video' ? 'Reel' : p.media.length > 1 ? p.media.length + ' pagine' : null;
  const fermo = ['pubblicato', 'archivio'].includes(p.stato), deciso = !daDec(p), pr = prova(p);
  const card = el('article', { className: 'so-card' + (S.recenti.has(p.id) ? ' deciso' : '') },
    el('button', { type: 'button', className: 'so-pic' + (m?.type === 'video' ? ' reel' : ''), aria: { label: 'Apri ' + p.titolo }, on: { click: () => apri(p.id, coda) } }, m ? el('img', { src: thumb(m), alt: p.titolo, loading: 'lazy', on: { error: (e) => senzaFile(e.currentTarget, m.type === 'video') } }) : null, m?.type === 'video' ? el('span', { className: 'so-play', textContent: '▶' }) : null, tag ? el('span', { className: 'so-tag', textContent: tag }) : null, pr ? el('span', { className: 'so-tag prova ' + pr, textContent: { si: 'In prova', in_corso: 'Prova in arrivo', errore: 'Prova non uscita' }[pr] }) : null, !pronto(p) && !fermo ? el('span', { className: 'so-tag rosso', textContent: 'Da sistemare' }) : null),
    fascia(p),
    el('div', { className: 'so-cb' },
      iconePiattaforme(p, true),
      p.stato === 'rifatto' ? el('div', { className: 'so-riga' }, el('span', { className: 'so-st rifatto', textContent: 'Rifatto' })) : daDec(p) && p.data_consigliata ? el('div', { className: 'so-riga', textContent: 'Per il ' + leggibile(p.data_consigliata, { day: 'numeric', month: 'long' }) }) : null,
      el('strong', { textContent: p.titolo }),
      p.stato === 'rifatto' && ultima?.risposta ? el('p', { textContent: ultima.risposta, style: 'color:#b7f0cb' }) : p.stato === 'revisione' && ultima ? el('p', { textContent: '«' + ultima.nota + '»' }) : p.didascalia ? el('p', { textContent: p.didascalia }) : null,
      fermo ? null : !deciso ? el('div', { className: 'so-az' },
        bottone('✓ Approva', 'ok', () => decidi(p.id, 'approvato')),
        bottone('Fai rifare', '', () => apri(p.id, coda, true)),
        bottone('Scarta', '', () => decidi(p.id, 'scartato')))
      : el('div', { className: 'so-az' },
        p.stato === 'approvato' && !p.etichetta_ia ? bottone(p.publish_at ? 'Cambia orario' : 'Scegli quando esce', p.publish_at ? '' : 'pri', () => apri(p.id, coda, false, true)) : null,
        bottone(S.recenti.has(p.id) ? 'Annulla' : p.stato === 'scartato' ? 'Recupera' : 'Cambia idea', 'largo', () => decidi(p.id, 'da_vedere')))));
  card.dataset.id = p.id;
  return card;
}
function apri(id, coda, rivedi, data) { S.apri = id; S.coda = coda || [id]; S.rivedi = !!rivedi; S.bozza = {}; scheda(); if (data) document.getElementById('so-g')?.scrollIntoView({ block: 'center' }); }
function chiudi() { S.apri = null; S.bozza = {}; document.querySelector('.so-vel')?.remove(); document.body.style.overflow = ''; }
function sporco() { const p = post(S.apri); return p && ((S.bozza.did != null && S.bozza.did !== p.didascalia) || (S.bozza.nota || '').trim()); }
function chiudiSeSalvato() { if (sporco() && !S.avvisato) { S.avvisato = true; toast('Hai scritto qualcosa che non è salvato. Tocca di nuovo per chiudere.', false); setTimeout(() => { S.avvisato = false; }, 4000); return; } S.avvisato = false; chiudi(); }
function passa(d) { const i = S.coda.indexOf(S.apri) + d; if (i < 0 || i >= S.coda.length) return; if (sporco() && !S.avvisato) { chiudiSeSalvato(); return; } S.avvisato = false; apri(S.coda[i], S.coda); }

// ── scheda di un post ──
function scheda() {
  const vecchia = document.querySelector('.so-vel'), scroll = vecchia?.querySelector('.so-sch')?.scrollTop || 0, stessa = vecchia?.dataset.id === S.apri, sxVecchia = stessa ? vecchia.querySelector('.so-sx') : null;
  vecchia?.remove();
  const p = S.apri && post(S.apri);
  if (!p) { document.body.style.overflow = ''; return; }
  document.body.style.overflow = 'hidden';
  const barra = [];
  const B = S.bozza, chiuso = ['pubblicato', 'archivio'].includes(p.stato);
  const giro = el('div', { className: 'so-giro', tabIndex: 0 }, p.media.map((m, n) => m.type === 'video' ? el('video', { src: MEDIA + m.path, poster: thumb(m), controls: true, playsInline: true, preload: 'metadata', on: { error: (e) => senzaFile(e.currentTarget, true) } }) : el('img', { src: MEDIA + m.path, alt: p.titolo + (p.media.length > 1 ? ', pagina ' + (n + 1) : '') })));
  const pag = p.media.length > 1 ? el('div', { className: 'so-pag', textContent: '1 di ' + p.media.length }) : null;
  // Dal computer non si può trascinare: due frecce sopra l'immagine sfogliano le pagine (dal telefono resta lo scorrimento col dito).
  const freccia = (d) => el('button', { type: 'button', className: 'so-sfoglia ' + (d < 0 ? 'prima' : 'dopo'), textContent: d < 0 ? '‹' : '›', aria: { label: d < 0 ? 'Pagina prima' : 'Pagina dopo' }, on: { click: () => giro.scrollBy({ left: d * giro.clientWidth, behavior: 'smooth' }) } });
  const sl = p.media.length > 1 ? [freccia(-1), freccia(1)] : [];
  // Si parte dalla pagina 1 (il giro non è ancora nella pagina, la sua larghezza è 0): niente freccia indietro.
  const pagina = (n) => { if (pag) pag.textContent = (n + 1) + ' di ' + p.media.length; if (sl.length) { sl[0].hidden = n <= 0; sl[1].hidden = n >= p.media.length - 1; } };
  if (pag) { giro.addEventListener('scroll', () => pagina(Math.round(giro.scrollLeft / giro.clientWidth)), { passive: true }); pagina(0); }
  const sx = el('div', { className: 'so-sx' + (p.media[0]?.type === 'video' ? ' reel' : '') + (storia(p) ? ' storia' : '') }, el('div', { className: 'so-gw' }, giro, sl), pag);
  sx.dataset.media = JSON.stringify(p.media);
  const dx = el('div', { className: 'so-dx' });
  dx.append(el('div', { className: 'so-tit' }, el('div', { style: 'flex:1;min-width:0;display:grid;gap:6px' }, el('div', { className: 'so-riga' }, el('span', { className: 'so-st ' + p.stato, textContent: STATI[p.stato] }), el('span', { textContent: FORMATI[p.formato] || '' }), p.account === 2 ? el('span', { textContent: 'Inglese · @hypemove.coach' }) : null), el('h2', { textContent: p.titolo })), el('button', { type: 'button', className: 'so-x', textContent: '✕', aria: { label: 'Chiudi' }, on: { click: chiudiSeSalvato } })));

  const fa = fascia(p, true);
  if (fa) {
    if (p.stato === 'approvato' && !storia(p) && !p.publish_at && !p.etichetta_ia && pronto(p)) { const posto = primoPosto(p.id); fa.append(el('div', { className: 'so-due' }, posto ? bottone(dataBreve(posto), 'pri', () => programma(p, posto)) : null, bottone('Scelgo io', '', () => document.getElementById('so-g')?.scrollIntoView({ block: 'center' })))); }
    dx.prepend(fa);
  }
  dx.append(riquadroProva(p) || '', (storia(p) ? riquadroStoria(p) : riquadroPiattaforme(p)) || '');
  // didascalia
  const ta = el('textarea', { className: 'so-ta', id: 'so-did', value: B.did ?? p.didascalia, maxLength: 2200, readOnly: chiuso });
  const salva = bottone('Salva didascalia', 'pri', async () => { const v = ta.value.trim(); B.did = null; if (!(await aggiorna(p.id, { didascalia: v }, 'Didascalia salvata'))) { B.did = v; scheda(); } });
  const indietro = p.didascalia_prec != null && p.didascalia_prec !== p.didascalia ? bottone('Torna a quella di prima', '', () => { B.did = null; aggiorna(p.id, { didascalia: p.didascalia_prec }, 'Rimessa quella di prima'); }) : null;
  const avv = el('ul', { className: 'so-avv' }), cont = el('small');
  const stato = () => { const diversa = ta.value.trim() !== p.didascalia; cont.textContent = ta.value.length + ' su 2.200'; avv.replaceChildren(...(chiuso ? [] : controllaTesto(ta.value).map((x) => el('li', { textContent: x })))); salva.hidden = chiuso || !diversa; if (indietro) indietro.hidden = chiuso || diversa; };
  ta.addEventListener('input', () => { B.did = ta.value; alza(ta); stato(); }); stato();
  // Le storie non hanno didascalia: su Instagram il testo sta dentro l'immagine.
  if (!storia(p)) dx.append(el('div', {}, el('label', { className: 'so-lab', for: 'so-did', textContent: 'Didascalia' }), ta, avv, el('div', { className: 'so-fine', style: 'margin-top:8px' }, salva, indietro, cont)));
  if (p.etichetta_ia || p.fonte) dx.append(el('div', { className: 'so-riga' }, p.etichetta_ia ? el('span', { className: 'so-st rifatto', textContent: 'Va pubblicato con l’etichetta IA' }) : null, p.fonte ? el('span', { textContent: p.fonte }) : null));

  if (!['archivio', 'pubblicato'].includes(p.stato)) {
    const cc = Array.isArray(p.controlli) ? p.controlli : [], no = cc.filter((c) => !c.ok);
    dx.append(el('details', { className: 'so-contr' + (cc.length && !no.length ? ' ok' : ' no'), open: no.length > 0 }, el('summary', { textContent: !cc.length ? 'Controlli non ancora fatti' : no.length ? no.length + ' da sistemare' : cc.length + ' controlli superati' }), el('ul', {}, cc.map((c) => el('li', { className: c.ok ? '' : 'no', textContent: (c.ok ? '✓ ' : '✕ ') + c.t })))));
  }
  // decisione
  if (!chiuso) {
    const i = S.coda.indexOf(p.id), altri = [...S.coda.slice(i + 1), ...S.coda.slice(0, Math.max(0, i))], prossimo = altri.find((x) => daDec(post(x) || {})), giro = S.coda.some((x) => S.recenti.has(x) || daDec(post(x) || {}));
    if (daDec(p)) barra.push(
      bottone('Scarta', '', () => decidi(p.id, 'scartato')),
      bottone('Fai rifare', S.rivedi ? 'rev' : '', () => { S.rivedi = !S.rivedi; scheda(); if (S.rivedi) document.getElementById('so-nota')?.scrollIntoView({ block: 'center' }); }, { aria: { expanded: String(!!S.rivedi) } }),
      bottone('✓ Approva', 'ok', () => decidi(p.id, 'approvato')));
    else barra.push(
      bottone(p.stato === 'scartato' ? 'Recupera' : S.recenti.has(p.id) ? 'Annulla' : 'Cambia idea', '', () => decidi(p.id, 'da_vedere')),
      giro ? bottone(prossimo ? 'Prossimo ›' : 'Finito', 'pri', () => { if (!prossimo) { chiudiSeSalvato(); return; } if (sporco() && !S.avvisato) { chiudiSeSalvato(); return; } S.avvisato = false; apri(prossimo, S.coda); }) : null);
    if (S.rivedi) {
      B.cosa ??= 'tutto';
      const nota = el('textarea', { className: 'so-ta', id: 'so-nota', value: B.nota || '', maxLength: 2000, placeholder: 'Cosa non ti piace? Come lo vorresti?' });
      const inv = bottone('Invia', 'pri', async () => { const n = nota.value.trim(); if (!n) { nota.focus(); return; } inv.disabled = true; const pr = p.stato; if (await scrivi(() => sb.rpc('social_rimanda', { p_post: p.id, p_cosa: B.cosa, p_nota: n }))) { S.recenti.set(p.id, pr); S.appena = p.id; S.rivedi = false; S.bozza.nota = ''; scheda(); document.querySelector('.so-sch')?.scrollTo({ top: 0 }); } });
      inv.disabled = !(B.nota || '').trim();
      nota.addEventListener('input', () => { B.nota = nota.value; inv.disabled = !nota.value.trim(); });
      dx.append(el('div', { className: 'so-box' }, el('span', { className: 'so-lab', style: 'margin:0', textContent: 'Cosa va rifatto' }),
        el('div', { className: 'so-tre' }, (storia(p) ? [['tutto', 'Tutte'], ['immagine', 'Una o più immagini']] : [['tutto', 'Tutto'], ['immagine', p.media[0]?.type === 'video' ? 'Video' : 'Immagine'], ['didascalia', 'Didascalia']]).map(([k, t]) => bottone(t, B.cosa === k ? 'rev' : '', () => { B.cosa = k; B.nota = nota.value; scheda(); }, { aria: { pressed: String(B.cosa === k) } }))),
        nota, inv));
    }
  }
  // storia
  const r = revDi(p.id);
  if (r.length) dx.append(el('div', {}, el('span', { className: 'so-lab', textContent: 'Revisioni' }), el('div', { className: 'so-note' }, r.map((x) => [
    el('div', {}, el('small', { textContent: { tutto: 'Tutto', immagine: 'Immagine', didascalia: 'Didascalia' }[x.cosa] + ', ' + leggibile(giorno(x.created_at), { day: 'numeric', month: 'short' }) + ' ' + ora(x.created_at) + (x.stato === 'chiusa' ? ', chiusa' : '') }), x.nota),
    x.risposta ? el('div', { className: 'risp' }, el('small', { textContent: 'Fatto' }), x.risposta) : null]))));

  // programma: solo i post approvati (mai le storie)
  if (p.stato === 'approvato' && !storia(p)) {
    const ok = pronto(p);
    const g = el('input', { type: 'date', className: 'so-in', id: 'so-g', value: p.publish_at ? giorno(p.publish_at) : p.data_consigliata || '', aria: { label: 'Giorno' } });
    const o = el('input', { type: 'time', className: 'so-in', value: p.publish_at ? ora(p.publish_at) : '12:30', aria: { label: 'Ora' } });
    const sal = bottone('Sposta', 'pri', () => { if (!g.value || !o.value) { g.focus(); return; } programma(p, istante(g.value, o.value)); });
    const tog = p.publish_at ? bottone('Togli dal programma', '', () => aggiorna(p.id, { publish_at: null }, 'Tolto dal programma')) : null;
    const agg = () => { sal.hidden = !!p.publish_at && g.value === giorno(p.publish_at) && o.value === ora(p.publish_at); sal.textContent = p.publish_at ? 'Sposta' : 'Metti in programma'; sal.disabled = !ok; };
    g.addEventListener('input', agg); o.addEventListener('input', agg); agg();
    dx.append(el('div', {}, el('label', { className: 'so-lab', for: 'so-g', textContent: 'Quando esce' }), el('div', { className: 'so-due' }, g, o), el('div', { className: 'so-fine', style: 'margin-top:8px' }, sal, tog), ok ? null : el('p', { className: 'so-riga', textContent: 'Prima vanno sistemati i controlli.' })));
  } else if (!['archivio', 'scartato', 'pubblicato'].includes(p.stato) && p.data_consigliata) dx.append(el('p', { className: 'so-riga', textContent: 'Pensato per ' + leggibile(p.data_consigliata) }));
  if (p.pubblicazione === 'errore') dx.append(el('div', { className: 'so-box' }, el('strong', { textContent: 'Non è uscito' }), el('p', { className: 'so-riga', textContent: p.pubblicazione_errore || '' }), bottone('Riprova adesso', 'pri', () => scrivi(() => sb.rpc('social_riprova', { p_post: p.id }), 'Riprovo entro 5 minuti'))));
  if (p.stato === 'approvato' && !storia(p)) {
    const l = el('input', { type: 'url', className: 'so-in', id: 'so-link', placeholder: 'https://www.instagram.com/p/…', style: 'width:100%', value: B.link || '' });
    l.addEventListener('input', () => { B.link = l.value; });
    dx.append(el('details', { className: 'so-mano', open: !!B.link }, el('summary', { textContent: 'L’ho pubblicato a mano' }), el('label', { className: 'so-lab', for: 'so-link', style: 'margin:0', textContent: 'Link del post (se ce l’hai)' }), l, bottone('Segna come pubblicato', '', () => { const v = l.value.trim(); if (v && !/^https:\/\/(www\.)?instagram\.com\//.test(v)) { toast('Il link deve essere di Instagram.', false); return; } aggiorna(p.id, { stato: 'pubblicato', pubblicato_il: new Date().toISOString(), permalink: v || null }, 'Segnato come pubblicato'); })));
  }
  const i = S.coda.indexOf(p.id);
  if (S.coda.length > 1 || barra.length) dx.append(el('div', { className: 'so-frecce' }, bottone('‹', 'fr', () => passa(-1), { disabled: i <= 0, aria: { label: 'Post prima' } }), barra.filter(Boolean), bottone('›', 'fr', () => passa(1), { disabled: i >= S.coda.length - 1, aria: { label: 'Post dopo' } })));

  const box = el('div', { className: 'so-sch', role: 'dialog', aria: { modal: 'true', label: p.titolo } }, sxVecchia && sxVecchia.dataset.media === JSON.stringify(p.media) ? sxVecchia : sx, dx);
  const vel = el('div', { className: 'so-vel', on: { click: (e) => { if (e.target === vel) chiudiSeSalvato(); } } }, box);
  vel.dataset.id = p.id;
  document.body.append(vel);
  alza(ta);
  if (stessa) box.scrollTop = scroll;
  if (S.rivedi && !stessa) box.querySelector('#so-nota')?.scrollIntoView({ block: 'center' });
  if (S.coda.length > 1) box.querySelector('.so-tit .so-riga')?.append(el('span', { textContent: (S.coda.indexOf(p.id) + 1) + ' di ' + S.coda.length }));
}
document.addEventListener('keydown', (e) => { if (!S.apri || /TEXTAREA|INPUT/.test(e.target.tagName)) return; if (e.key === 'Escape') chiudiSeSalvato(); if (e.key === 'ArrowLeft') passa(-1); if (e.key === 'ArrowRight') passa(1); });

// ── pagine ──
const chip = (on, t, n, fn) => el('button', { type: 'button', className: 'so-chip' + (on ? ' on' : ''), aria: { pressed: String(on) }, on: { click: fn } }, t, n != null ? el('b', { textContent: n }) : null);
const quando = (p) => p.stato === 'pubblicato' ? p.pubblicato_il : p.publish_at;
const delGiorno = (g) => S.posts.filter((p) => quando(p) && ['approvato', 'pubblicato'].includes(p.stato) && giorno(quando(p)) === g).sort((a, b) => quando(a) < quando(b) ? -1 : 1);
// Cosa è uscito davvero su Instagram quel giorno, letto dall'import (ogni 30 minuti): Reel di prova, prove condivise
// con tutti dall'app, post fatti a mano. I post del pannello già pubblicati e abbinati li mostra delGiorno.
// Una prova si riconosce perché non è sul profilo, o perché ci è arrivata dopo (sul_profilo_dal oltre un'ora dopo l'uscita).
const eraProva = (m) => !!m.prova_di || !m.sul_profilo || (m.sul_profilo_dal && m.quando && Date.parse(m.sul_profilo_dal) - Date.parse(m.quando) > 3600e3);
function uscite(g) {
  const out = [];
  for (const m of S.prof?.media || []) {
    if (!m.quando) continue;
    if (eraProva(m)) {
      if (giorno(m.quando) === g) out.push({ m, t: m.quando, tipo: 'prova', eti: 'In prova' });
      if (m.sul_profilo && m.sul_profilo_dal && giorno(m.sul_profilo_dal) === g) out.push({ m, t: m.sul_profilo_dal, tipo: 'tutti', eti: 'Condiviso a tutti' });
    } else if (giorno(m.quando) === g && !S.posts.some((p) => p.ig_media_id === m.id)) out.push({ m, t: m.quando, tipo: 'mano', eti: m.post ? 'Pubblicato' : 'A mano' });
  }
  return out.sort((a, b) => a.t < b.t ? -1 : 1);
}
const collegato = () => !!S.conn?.collegato_il;
const perc = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';

// Barre di un solo colore, una per giorno: il dettaglio si legge passando o toccando, e c'è la tabella sotto.
function barre(righe, chiave, titolo) {
  const max = Math.max(1, ...righe.map((r) => r[chiave])), tot = righe.reduce((n, r) => n + r[chiave], 0);
  const base = tot + ' in ' + righe.length + ' giorni', nota = el('span', { textContent: base, role: 'status' });
  const box = el('div', { className: 'so-barre', tabIndex: 0, aria: { label: titolo + ', ' + base } }, righe.map((r) => { const b = el('i', {}); b.style.height = r[chiave] ? Math.max(5, r[chiave] / max * 100) + '%' : '2px'; if (!r[chiave]) b.className = 'zero'; return el('div', {}, b); }));
  let sel = -1;
  const mostra = (i) => { box.children[sel]?.classList.remove('on'); sel = i; if (i < 0) { nota.textContent = base; return; } box.children[i].classList.add('on'); nota.textContent = leggibile(righe[i].g, { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + righe[i][chiave]; };
  const da = (e) => { const r = box.getBoundingClientRect(); mostra(Math.max(0, Math.min(righe.length - 1, Math.floor((e.clientX - r.left) / r.width * righe.length)))); };
  box.addEventListener('pointermove', da); box.addEventListener('pointerdown', da); box.addEventListener('pointerleave', () => mostra(-1)); box.addEventListener('blur', () => mostra(-1));
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); mostra(Math.max(0, Math.min(righe.length - 1, sel < 0 ? righe.length - 1 : sel + (e.key === 'ArrowRight' ? 1 : -1)))); } });
  return el('div', { className: 'so-graf' }, el('div', { className: 'so-gt' }, el('b', { textContent: titolo }), nota), box, el('div', { className: 'so-asse' }, el('span', { textContent: leggibile(righe[0].g, { day: 'numeric', month: 'short' }) }), el('span', { textContent: 'oggi' })));
}
function imbuto(passi) {
  const max = Math.max(1, ...passi.map((x) => x[1] || 0));
  return el('ol', { className: 'so-imb' }, passi.map(([t, n, sotto], i) => el('li', {}, el('div', {}, el('span', { textContent: t }), el('b', { textContent: n == null ? '–' : num(n) })), el('div', { className: 'so-bar' }, el('i', { style: 'width:' + (n ? Math.max(1.5, n / max * 100) : 0) + '%' })), sotto || (i && n != null && passi[i - 1][1] ? el('small', { textContent: perc(n, passi[i - 1][1]) + ' del passo prima' }) : null))));
}

// Mette gli approvati senza data nei primi posti liberi (12:30 e 20:30, la domenica uno), formati alternati; Natale alla sua data.
function pianoAutomatico() {
  const oggi = giorno(Date.now()), dal = oggi < INIZIO ? INIZIO : piu(oggi, 1);
  const pieni = {}, formati = {}; for (const p of S.posts) if (p.publish_at && p.stato === 'approvato') { const g = giorno(p.publish_at); (pieni[g] ??= new Set()).add(ora(p.publish_at)); (formati[g] ??= []).push(p.formato); }
  const orari = (g) => new Date(g + 'T12:00:00Z').getUTCDay() === 0 ? ['12:30'] : ['12:30', '20:30'];
  const metti = (p, g, h) => { (pieni[g] ??= new Set()).add(h); (formati[g] ??= []).push(p.formato); out.push({ id: p.id, publish_at: istante(g, h) }); };
  const out = [], liberi = approvatiLiberi().filter(pronto);
  for (const p of liberi.filter((x) => x.data_consigliata && x.data_consigliata >= oggi)) { const h = ['20:30', '12:30'].find((x) => !pieni[p.data_consigliata]?.has(x)); if (h) metti(p, p.data_consigliata, h); }
  const resto = liberi.filter((x) => !x.data_consigliata);
  for (let i = 0; i < 90 && resto.length; i++) { const g = piu(dal, i); for (const h of orari(g)) { if (pieni[g]?.has(h) || !resto.length) continue; const ieri = formati[piu(g, -1)] || []; let k = resto.findIndex((p) => !(formati[g] || []).includes(p.formato) && !ieri.includes(p.formato)); if (k < 0) k = resto.findIndex((p) => !(formati[g] || []).includes(p.formato)); if (k < 0) k = 0; metti(resto.splice(k, 1)[0], g, h); } }
  return out;
}

const VISTE = {
  oggi(main) {
    const oggi = giorno(Date.now()), d = daDecidere(), rif = S.posts.filter((p) => p.stato === 'rifatto'), rev = S.posts.filter((p) => p.stato === 'revisione'), lib = approvatiLiberi();
    main.append(testa('Oggi', leggibile(oggi)));
    const voce = (n, t, sotto, azione, fn, forte) => el('section', { className: 'so-voce' + (forte ? ' forte' : '') }, el('div', {}, el('b', { className: 'so-num', textContent: n }), el('div', {}, el('strong', { textContent: t }), sotto ? el('span', { textContent: sotto }) : null)), azione ? bottone(azione, forte ? 'pri' : '', fn) : null);
    const box = el('div', { className: 'so-voci' });
    const giu = S.posts.filter((p) => p.pubblicazione === 'errore'); if (giu.length) box.append(voce(giu.length, giu.length === 1 ? 'post non è uscito' : 'post non sono usciti', giu[0].pubblicazione_errore, 'Vedi', () => apri(giu[0].id, giu.map((p) => p.id)), true));
    if (d.length) box.append(voce(d.length, d.length === 1 ? 'post da decidere' : 'post da decidere', rif.length ? rif.length + (rif.length === 1 ? ' rifatto come chiedevi' : ' rifatti come chiedevi') : 'Uno alla volta', 'Inizia', () => { const c = [...rif, ...d.filter((p) => p.stato !== 'rifatto')].map((p) => p.id); apri(c[0], c); }, true));
    if (lib.length) box.append(voce(lib.length, lib.length === 1 ? 'approvato senza data' : 'approvati senza data', null, 'Metti in programma', () => vai('programma'), !d.length));
    if (rev.length) box.append(voce(rev.length, rev.length === 1 ? 'da rifare' : 'da rifare', 'Tocca a Claude', 'Vedi', () => { S.stato = 'revisione'; S.tema = 'tutti'; vai('post'); }));
    const sd = S.storie.filter(daDec), sm = storieDaMettere();
    if (sd.length) box.append(voce(sd.length, sd.length === 1 ? 'evidenza da decidere' : 'evidenze da decidere', 'Storie in evidenza', 'Vedi', () => vai('storie')));
    if (sm.length) box.append(voce(sm.length, sm.length === 1 ? 'evidenza da mettere' : 'evidenze da mettere', 'Dal telefono', 'Vedi', () => vai('storie')));
    if (!d.length && !lib.length && !rev.length && !sd.length && !sm.length) box.append(vuoto('Tutto deciso.'));
    main.append(box);
    if (!collegato() || scaduto()) main.append(el('button', { type: 'button', className: 'so-avviso so-avb', on: { click: () => { S.piat = 'instagram'; S.ris = 'instagram'; vai('risultati'); } } }, scaduto() ? 'Il collegamento con Instagram è scaduto: rinnovalo ›' : 'Instagram da collegare: manca un passaggio tuo ›'));
    else if (S.conn.ultimo_errore) main.append(el('p', { className: 'so-avviso', textContent: 'Instagram non si aggiorna: ' + S.conn.ultimo_errore }));
    main.append(el('h2', { className: 'so-h2' }, 'Prossimi sette giorni'), el('div', { className: 'so-7' }, Array.from({ length: 7 }, (_, i) => piu(oggi, i)).map((g) => { const n = delGiorno(g).length; return el('button', { type: 'button', className: n ? 'pieno' : '', aria: { label: leggibile(g) + ', ' + n + ' post' }, on: { click: () => { S.sett = lunedi(g); vai('programma'); } } }, el('span', { textContent: leggibile(g, { weekday: 'short' }) }), el('b', { textContent: leggibile(g, { day: 'numeric' }) }), el('i', { textContent: n || '–' })); })));
    if (S.link.instagram) { const o = S.link.instagram.ora; main.append(el('h2', { className: 'so-h2' }, 'Link in bio', el('small', { textContent: 'Ultimi ' + S.giorni + ' giorni' })), el('button', { type: 'button', className: 'so-tre so-tile', aria: { label: 'Apri i numeri del link' }, on: { click: () => { S.piat = 'instagram'; S.ris = 'link'; vai('risultati'); } } }, [['Visite', o.visite], ['Tocchi su Android', o.android], ['Primi avvii', o.avvii]].map(([t, n]) => el('span', {}, el('b', { className: 'so-num', textContent: num(n) }), t)))); }
  },

  post(main) {
    const F = { decidere: ['Da decidere', (p) => p.stato === 'da_vedere' || p.stato === 'rifatto'], revisione: ['Da rifare', (p) => p.stato === 'revisione'], approvato: ['Approvati', (p) => p.stato === 'approvato'], prova: ['In prova', (p) => !!prova(p)], pubblicato: ['Pubblicati', (p) => p.stato === 'pubblicato'], scartato: ['Scartati', (p) => p.stato === 'scartato'], archivio: ['Archivio', (p) => p.stato === 'archivio'] };
    const f = F[S.stato][1], senzaTema = ['archivio', 'pubblicato', 'prova'].includes(S.stato);
    main.append(testa('Post'));
    main.append(el('div', { className: 'so-fil', role: 'group', aria: { label: 'Stato' } }, Object.entries(F).map(([k, [t, g]]) => chip(S.stato === k, t, S.posts.filter(g).length, () => { S.stato = k; S.recenti.clear(); disegna(); }))));
    if (!senzaTema) main.append(el('div', { className: 'so-fil', role: 'group', aria: { label: 'Tema' } }, chip(S.tema === 'tutti', 'Tutti i temi', null, () => { S.tema = 'tutti'; disegna(); }), Object.entries(TEMI).map(([k, t]) => chip(S.tema === k, t, S.posts.filter((p) => p.tema === k && f(p)).length, () => { S.tema = k; disegna(); }))));
    const vis = S.posts.filter((p) => (f(p) || S.stato === 'decidere' && S.recenti.has(p.id)) && (senzaTema || S.tema === 'tutti' || p.tema === S.tema)).sort((a, b) => (a.stato === 'rifatto' ? 0 : 1) - (b.stato === 'rifatto' ? 0 : 1) || a.ordine - b.ordine);
    if (S.stato === 'pubblicato') vis.sort((a, b) => a.pubblicato_il < b.pubblicato_il ? 1 : -1);
    if (S.stato === 'prova') vis.sort((a, b) => (a.reel_prova_dal || a.reel_prova_chiesto) < (b.reel_prova_dal || b.reel_prova_chiesto) ? 1 : -1);
    if (!vis.length) { main.append(vuoto({ decidere: 'Hai deciso tutto.', revisione: 'Niente da rifare. Da un post, tocca «Fai rifare».', approvato: 'Nessun post approvato.', pubblicato: 'Ancora niente.', prova: 'Nessun Reel in prova. Da un Reel, tocca «Metti in prova adesso».' }[S.stato] || 'Niente qui.')); return; }
    const gruppi = []; for (const p of vis) { const k = p.stato === 'rifatto' || S.recenti.get(p.id) === 'rifatto' ? 'rifatto' : senzaTema ? S.stato : p.tema + '/' + p.formato; let g = gruppi.find((x) => x.k === k); if (!g) gruppi.push(g = { k, p, l: [] }); g.l.push(p); }
    const coda = gruppi.flatMap((g) => g.l.map((p) => p.id));
    for (const g of gruppi) main.append(g.k === 'rifatto' ? el('h2', { className: 'so-h2' }, 'Rifatti', el('small', { textContent: 'Come chiedevi tu' })) : senzaTema ? '' : el('h2', { className: 'so-h2' }, FORMATI[g.p.formato] || '', el('small', { textContent: g.p.formato === 'na' ? TEMI_NOTA.natale : TEMI[g.p.tema] + '. ' + TEMI_NOTA[g.p.tema] })), el('div', { className: 'so-grid' }, g.l.map((p) => carta(p, coda))));
  },

  // Storie in evidenza: una fila per evidenza, nell'ordine del profilo. Copertina tonda come su Instagram.
  storie(main) {
    main.append(testa('Storie in evidenza', 'Stanno sotto la bio. Non escono mai nel feed: le metti tu dal telefono.'));
    const l = [...S.storie].sort((a, b) => (EVIDENZE.indexOf(a.evidenza) - EVIDENZE.indexOf(b.evidenza)) || a.ordine - b.ordine);
    if (!l.length) { main.append(vuoto('Ancora nessuna storia.')); return; }
    const coda = l.map((p) => p.id);
    for (const p of l) {
      const deciso = !daDec(p), fermo = p.stato === 'archivio', ultima = revDi(p.id).at(-1);
      const sez = el('section', { className: 'so-ev' + (S.recenti.has(p.id) ? ' deciso' : '') },
        el('div', { className: 'so-ev-t' },
          el('button', { type: 'button', className: 'so-ev-cop', aria: { label: 'Apri ' + p.titolo }, on: { click: () => apri(p.id, coda) } }, p.copertina ? el('img', { src: thumb({ path: p.copertina }), alt: '', loading: 'lazy', on: { error: (e) => senzaFile(e.currentTarget) } }) : null),
          el('div', {}, el('strong', { textContent: p.titolo }), el('span', { textContent: p.media.length + (p.media.length === 1 ? ' storia' : ' storie') + (p.stato === 'rifatto' ? ', rifatta' : '') })),
          p.stato === 'revisione' || p.stato === 'scartato' ? el('span', { className: 'so-st ' + p.stato, textContent: STATI[p.stato] }) : null),
        fascia(p),
        p.stato === 'rifatto' && ultima?.risposta ? el('p', { className: 'so-riga', textContent: ultima.risposta }) : p.stato === 'revisione' && ultima ? el('p', { className: 'so-riga', textContent: '«' + ultima.nota + '»' }) : null,
        el('div', { className: 'so-ev-fila' }, p.media.map((m, n) => el('button', { type: 'button', aria: { label: p.titolo + ', storia ' + (n + 1) }, on: { click: () => apri(p.id, coda) } }, el('img', { src: thumb(m), alt: '', loading: 'lazy', on: { error: (e) => senzaFile(e.currentTarget) } })))),
        fermo ? null : el('div', { className: 'so-az so-ev-az' }, !deciso
          ? [bottone('✓ Approva', 'ok', () => decidi(p.id, 'approvato')), bottone('Fai rifare', '', () => apri(p.id, coda, true)), bottone('Scarta', '', () => decidi(p.id, 'scartato'))]
          : [p.stato === 'approvato' ? bottone('Salva sul telefono', p.messa_il ? '' : 'pri', () => salvaStorie(p)) : null,
             p.stato === 'approvato' && !p.messa_il ? bottone('L’ho messa sul profilo', '', () => segnaMessa(p, true)) : null,
             bottone(S.recenti.has(p.id) ? 'Annulla' : p.stato === 'scartato' ? 'Recupera' : 'Cambia idea', '', () => decidi(p.id, 'da_vedere'))]));
      sez.dataset.id = p.id;
      main.append(sez);
    }
  },

  programma(main) {
    const oggi = giorno(Date.now()), lib = approvatiLiberi();
    S.sett ??= lunedi(oggi < INIZIO ? INIZIO : oggi);
    const gg = Array.from({ length: 7 }, (_, n) => piu(S.sett, n)), tutti = gg.flatMap(delGiorno), fuori = gg.flatMap(uscite);
    main.append(testa('Programma', S.vista === 'profilo' ? null : tutti.length + ' post su ' + SETTIMANA + ' questa settimana' + (fuori.length ? ', più ' + fuori.length + (fuori.length === 1 ? ' uscita' : ' uscite') + ' fuori programma' : '')));
    main.append(el('div', { className: 'so-fil', role: 'group', aria: { label: 'Vista' } }, chip(S.vista === 'calendario', 'Calendario', null, () => { S.vista = 'calendario'; disegna(); }), chip(S.vista === 'profilo', 'Profilo Instagram', null, () => { S.vista = 'profilo'; disegna(); })));
    if (S.vista === 'profilo') { vProfilo(main); return; }
    const vivo = collegato() && !scaduto(), acceso = vivo && S.conn.auto;
    main.append(el('section', { className: 'so-voce', style: 'margin-bottom:14px' }, el('div', {}, el('div', {}, el('strong', { textContent: acceso ? 'Pubblicazione accesa' : 'Pubblicazione spenta' }), el('span', { textContent: !collegato() ? 'Instagram non è collegato' : scaduto() ? 'Il collegamento è scaduto' : acceso ? (S.conn.scade_il ? 'Il collegamento scade il ' + leggibile(giorno(S.conn.scade_il), { day: 'numeric', month: 'short' }) + ' alle ' + ora(S.conn.scade_il) : 'Escono da soli i post approvati') : 'Non esce niente' }))), vivo ? bottone(acceso ? 'Ferma tutto' : 'Accendi', acceso ? 'no' : 'pri', () => scrivi(() => sb.rpc('social_auto', { p_acceso: !acceso }), acceso ? 'Fermata' : 'Accesa')) : bottone('Collega', 'pri', () => { S.piat = 'instagram'; S.ris = 'instagram'; vai('risultati'); })));
    // Risposte automatiche (edge social-risposte): chi commenta «app» riceve il link in privato, nella lingua della pagina.
    // Un interruttore per pagina: riga 1 = @hypemove.app (italiano), riga 2 = @hypemove.coach (inglese).
    for (const a of S.conns.filter((x) => x.ig_user_id)) {
      const on = vivo && a.risposte, nome = a.lingua === 'en' ? 'pagina inglese' : 'pagina italiana';
      main.append(el('section', { className: 'so-voce', style: 'margin-bottom:14px' }, el('div', {}, el('div', {}, el('strong', { textContent: 'Risposte «app» ' + (on ? 'accese' : 'spente') + ' · ' + nome }), el('span', { textContent: !vivo ? 'Serve Instagram collegato' : on ? 'Chi commenta «app» su @' + a.username + ' riceve il link in privato entro un minuto' + (a.lingua === 'en' ? ', in inglese' : '') : 'Chi commenta «app» su @' + a.username + ' non riceve niente' }))), vivo ? bottone(on ? 'Spegni' : 'Accendi', on ? 'no' : 'pri', () => scrivi(() => sb.rpc('social_risposte', { p_acceso: !on, p_account: a.id }), on ? 'Spente' : 'Accese')) : null));
    }
    // Da quando sono i dati di Instagram nel calendario, e il tasto per riprenderli subito (giro leggero, ~20 secondi).
    const agg = S.prof?.aggiornato;
    main.append(el('section', { className: 'so-voce', style: 'margin-bottom:14px' }, el('div', {}, el('div', {}, el('strong', { textContent: 'Dati di Instagram' }), el('span', { textContent: agg ? 'Aggiornati ' + dataBreve(agg) + '. Si riprendono da soli ogni 30 minuti' : 'Non ancora presi' }))),
      vivo ? bottone('Riprendi adesso', '', () => scrivi(() => sb.rpc('social_aggiorna_instagram'), 'Sto riprendendo i dati…').then((ok) => { if (ok) setTimeout(async () => { try { await carica(); toast('Dati di Instagram aggiornati'); } catch (e) { console.error('social', e); } disegna(); }, 20000); })) : null));
    if (lib.length) {
      const buoni = lib.filter(pronto), piano = pianoAutomatico();
      main.append(el('section', { className: 'so-box', style: 'margin-bottom:18px' }, el('div', { className: 'so-fine' }, el('strong', { textContent: lib.length === 1 ? '1 approvato senza data' : lib.length + ' approvati senza data' }), buoni.length ? bottone('Distribuisci da solo', 'pri', () => scrivi(async () => { for (const x of piano) { const r = await sb.from('social_posts').update({ publish_at: x.publish_at }).eq('id', x.id); if (r.error) return r; } return {}; }, piano.length + (piano.length === 1 ? ' messo in programma' : ' messi in programma'))) : null),
        el('div', { className: 'so-fila' }, lib.map((p) => el('button', { type: 'button', aria: { label: 'Apri ' + p.titolo }, on: { click: () => apri(p.id, lib.map((x) => x.id)) } }, p.media[0] ? el('img', { src: thumb(p.media[0]), alt: p.titolo, loading: 'lazy' }) : p.titolo)))));
    }
    main.append(el('div', { className: 'so-sett' }, bottone('‹', '', () => { S.sett = piu(S.sett, -7); disegna(); }, { aria: { label: 'Settimana prima' }, style: 'width:46px' }), el('b', { textContent: leggibile(gg[0], { day: 'numeric', month: 'short' }) + ' – ' + leggibile(gg[6], { day: 'numeric', month: 'short' }) }), bottone('›', '', () => { S.sett = piu(S.sett, 7); disegna(); }, { aria: { label: 'Settimana dopo' }, style: 'width:46px' })));
    const coda = tutti.map((p) => p.id);
    main.append(el('div', { className: 'so-gg' }, gg.map((g) => el('section', { className: 'so-g' + (g === oggi ? ' oggi' : '') }, el('b', { textContent: leggibile(g, { weekday: 'short', day: 'numeric', month: 'short' }) }),
      delGiorno(g).map((p) => el('button', { type: 'button', className: 'so-sl ' + p.stato, on: { click: () => apri(p.id, coda) } }, p.media[0] ? el('img', { src: thumb(p.media[0]), alt: '', loading: 'lazy' }) : null, el('span', {}, el('time', { textContent: ora(quando(p)) }), el('span', { textContent: p.titolo }), p.stato === 'pubblicato' ? el('span', { className: 'so-st pubblicato', textContent: 'Pubblicato' }) : p.pubblicazione === 'errore' ? el('span', { className: 'so-st scartato', textContent: 'Non è uscito' }) : p.pubblicazione === 'in_corso' ? el('span', { className: 'so-st rifatto', textContent: 'Sta uscendo' }) : p.etichetta_ia ? el('span', { className: 'so-st revisione', textContent: 'A mano: etichetta IA' }) : null, iconePiattaforme(p, false)))),
      uscite(g).map((u) => { const p = u.m.post ? post(u.m.post) : null, src = p?.media[0] ? thumb(p.media[0]) : u.m.img ? MEDIA + u.m.img : null;
        const dentro = [src ? el('img', { src, alt: '', loading: 'lazy' }) : null, el('span', {}, el('time', { textContent: ora(u.t) }), el('span', { textContent: p?.titolo || u.m.testo || 'Post' }), el('span', { className: 'so-st ' + u.tipo, textContent: u.eti }))];
        return p ? el('button', { type: 'button', className: 'so-sl uscita', on: { click: () => apri(p.id) } }, ...dentro)
          : el('a', { className: 'so-sl uscita', ...(u.m.link && u.m.link.startsWith('https://') ? { href: u.m.link, target: '_blank', rel: 'noopener' } : {}) }, ...dentro); }),
      g >= oggi ? el('button', { type: 'button', className: 'so-piu', textContent: '+ Aggiungi', disabled: !lib.length, on: { click: () => scegli(g) } }) : null))));
    if (!lib.length && !tutti.length) main.append(vuoto('Qui entrano solo i post che approvi.'));
  },

  risultati(main) {
    main.append(testa('Risultati'));
    // In cima la piattaforma: si sceglie qui e tutta la pagina mostra solo i suoi numeri.
    const fol = S.risul?.follower ?? S.ig?.account?.follower ?? null;
    main.append(el('div', { className: 'so-sel', role: 'group', aria: { label: 'Piattaforma' } }, [['instagram', 'ig', fol, 'follower'], ['tiktok', 'tt', S.ttd?.account?.follower ?? null, ttCollegato() ? 'follower' : 'da collegare']].map(([k, l, n, sotto]) =>
      el('button', { type: 'button', className: 'so-sel-b', aria: { pressed: String(S.piat === k) }, on: { click: () => { S.piat = k; S.ris = k === 'tiktok' ? 'obiettivi' : 'numeri'; disegna(); } } },
        el('span', { className: 'so-sel-n' }, logo(l, 22), el('b', { textContent: NOMI[l] })), el('span', { className: 'so-sel-v' }, el('b', { className: 'so-num', textContent: num(n) }), el('small', { textContent: sotto }))))));
    const T = TABS[S.piat];
    if (!T[S.ris]) S.ris = S.piat === 'tiktok' ? 'obiettivi' : 'numeri';
    // TikTok tiene le sue schede; Instagram è una pagina sola, il resto si apre dal fondo e torna con «‹ Tutti i numeri».
    if (S.piat === 'tiktok') main.append(el('div', { className: 'so-fil seg', role: 'group', aria: { label: 'Risultati TikTok' } }, Object.entries(T).map(([k, t]) => chip(S.ris === k, t, null, () => { S.ris = k; disegna(); }))));
    else if (S.ris !== 'numeri') main.append(el('div', { className: 'ris-torna' }, el('button', { type: 'button', className: 'so-b', textContent: '‹ Tutti i numeri', on: { click: () => { S.ris = 'numeri'; disegna(); } } }), el('b', { textContent: T[S.ris] })));
    ({ numeri: vNumeri, obiettivi: S.piat === 'tiktok' ? vObiettiviTikTok : vObiettivi, link: vLink, instagram: vInstagram, tiktok: vTikTok, messaggi: vMessaggi })[S.ris](main);
  },

  idee(main) {
    const vive = S.idee.filter((i) => i.stato === 'riserva' || i.stato === 'da_fare');
    main.append(testa('Riserva di idee', vive.filter((i) => i.stato === 'da_fare').length + ' da fare, ' + vive.filter((i) => i.stato === 'riserva').length + ' in riserva'));
    const t = el('input', { className: 'so-in', style: 'width:100%', placeholder: 'La tua idea', maxLength: 300, aria: { label: 'La tua idea' } }), d = el('input', { className: 'so-in', style: 'width:100%', placeholder: 'Dettagli, se servono', maxLength: 1000, aria: { label: 'Dettagli' } });
    const te = el('select', { className: 'so-in', aria: { label: 'Tema' } }, Object.entries(TEMI).map(([k, x]) => el('option', { value: k, textContent: x })));
    main.append(el('form', { className: 'so-box', on: { submit: (e) => { e.preventDefault(); const v = t.value.trim(); if (!v) { t.focus(); return; } scrivi(() => sb.from('social_idee').insert({ titolo: v, dettaglio: d.value.trim(), tema: te.value, stato: 'da_fare', mia: true }), 'Idea aggiunta'); } } }, t, d, el('div', { className: 'so-due' }, te, el('button', { className: 'so-b pri', textContent: 'Aggiungi' }))));
    const riga = (i) => el('div', { className: 'so-idea' }, el('div', {}, el('b', { textContent: i.titolo }), el('span', { textContent: [i.mia ? 'Tua' : null, i.dettaglio].filter(Boolean).join('. ') })), el('div', {},
      bottone(i.stato === 'da_fare' ? 'Da fare ✓' : 'Falla', i.stato === 'da_fare' ? 'si' : '', () => scrivi(() => sb.from('social_idee').update({ stato: i.stato === 'da_fare' ? 'riserva' : 'da_fare' }).eq('id', i.id))),
      bottone('Scarta', '', () => scrivi(() => sb.from('social_idee').update({ stato: 'scartata' }).eq('id', i.id), 'Scartata'))));
    for (const [k, x] of Object.entries(TEMI)) { const l = vive.filter((i) => i.tema === k).sort((a, b) => (a.stato === 'da_fare' ? 0 : 1) - (b.stato === 'da_fare' ? 0 : 1)); if (l.length) main.append(el('h2', { className: 'so-h2' }, x, el('small', { textContent: TEMI_NOTA[k] })), ...l.map(riga)); }
    const via = S.idee.filter((i) => i.stato === 'scartata');
    if (via.length) main.append(el('details', { style: 'margin-top:24px' }, el('summary', { style: 'cursor:pointer;color:var(--muted);padding:10px 0', textContent: 'Scartate (' + via.length + ')' }), via.map((i) => el('div', { className: 'so-idea' }, el('div', {}, el('b', { textContent: i.titolo })), el('div', {}, bottone('Recupera', '', () => scrivi(() => sb.from('social_idee').update({ stato: 'riserva' }).eq('id', i.id), 'Recuperata')))))));
  },

};

// ── il profilo come si vede su Instagram ──
// I prossimi sei: prima quelli con una data, poi gli approvati senza data, poi (se non bastano) quelli ancora da decidere.
function prossimiSei() {
  const ora0 = new Date().toISOString(), ok = (p) => !/^(acc-|reel-tribunale)/.test(p.id);
  const a = S.posts.filter((p) => p.stato === 'approvato' && p.publish_at && p.publish_at > ora0).sort((x, y) => x.publish_at < y.publish_at ? -1 : 1);
  const piano = pianoAutomatico(), b = approvatiLiberi().filter(ok).sort((x, y) => { const f = (p) => piano.find((z) => z.id === p.id)?.publish_at || '9'; return f(x) < f(y) ? -1 : 1; });
  const c = [], visti = new Set([...a, ...b].map((p) => p.formato));
  for (const p of [...daDecidere().filter((x) => x.tema !== 'natale' && ok(x) && !visti.has(x.formato)), ...daDecidere().filter((x) => x.tema !== 'natale' && ok(x))]) if (!c.includes(p) && (c.filter((x) => x.formato === p.formato).length < 1 || c.length > 6)) c.push(p);
  return [...a.map((p) => [p, leggibile(giorno(p.publish_at), { day: 'numeric', month: 'short' })]), ...b.map((p) => [p, 'senza data']), ...c.map((p) => [p, 'da decidere'])].slice(0, 6);
}
function vProfilo(main) {
  // Sul profilo solo quello che c'è davvero: i Reel di prova non si vedono finché non sono condivisi con tutti.
  const A = S.prof?.account, media = (S.prof?.media || []).filter((m) => m.sul_profilo !== false), sei = prossimiSei();
  const legati = new Set(S.posts.map((p) => p.ig_media_id).filter(Boolean)), solo = S.posts.filter((p) => p.stato === 'pubblicato' && !p.ig_media_id).sort((a, b) => a.pubblicato_il < b.pubblicato_il ? 1 : -1);
  main.append(el('div', { className: 'so-fil', role: 'group', aria: { label: 'Anteprima' } }, chip(S.dopo, 'Con i prossimi ' + sei.length, null, () => { S.dopo = true; disegna(); }), chip(!S.dopo, 'Adesso', null, () => { S.dopo = false; disegna(); })));
  if (!media.length) main.append(el('button', { type: 'button', className: 'so-avviso so-avb', on: { click: () => { S.piat = 'instagram'; S.ris = 'instagram'; vai('risultati'); } } }, 'I post passati arrivano quando colleghi Instagram ›'));
  const coda = sei.map(([p]) => p.id), passati = [...solo.map((p) => ({ t: p.pubblicato_il, p })), ...media.map((m) => ({ t: m.quando, m }))].sort((a, b) => a.t < b.t ? 1 : -1);
  const segno = (k) => k ? el('span', { className: 'so-ig-t', aria: { hidden: 'true' }, textContent: k }) : null;
  const tess = (src, alt, tipo, eti, fn, cls) => el(fn ? 'button' : 'a', { className: 'so-ig-q ' + (cls || ''), ...(fn ? { type: 'button', on: { click: fn } } : {}), aria: { label: alt } }, src ? el('img', { src, alt: '', loading: 'lazy' }) : el('span', { className: 'so-ig-v', textContent: alt.slice(0, 60) }), segno(tipo), eti ? el('span', { className: 'so-ig-e', textContent: eti }) : null);
  const nuovi = S.dopo ? sei.slice().reverse().map(([p, eti]) => tess(p.media[0] ? thumb(p.media[0]) : null, p.titolo, p.media[0]?.type === 'video' ? '▶' : p.media.length > 1 ? '❐' : '', eti, () => apri(p.id, coda), 'nuovo' + (p.stato === 'approvato' ? '' : ' forse'))) : [];
  const vecchi = passati.map((x) => { if (x.p) return tess(x.p.media[0] ? thumb(x.p.media[0]) : null, x.p.titolo, x.p.media[0]?.type === 'video' ? '▶' : x.p.media.length > 1 ? '❐' : '', null, () => apri(x.p.id)); const e = tess(x.m.img ? MEDIA + x.m.img : null, x.m.testo || 'Post', x.m.tipo === 'REELS' ? '▶' : x.m.carosello ? '❐' : '', null, null); if (x.m.link && x.m.link.startsWith('https://')) Object.assign(e, { href: x.m.link, target: '_blank', rel: 'noopener' }); return e; });
  const n = (A?.post ?? passati.length) + (S.dopo ? sei.length : 0);
  main.append(el('section', { className: 'so-ig' },
    el('header', {}, el('i', {}), el('div', {}, el('b', { textContent: A?.username || 'hypemove.app' }), el('div', { className: 'so-ig-n' }, [[A ? n : null, 'post'], [A?.follower, 'follower'], [A?.seguiti, 'seguiti']].filter(([v]) => v != null).map(([v, t]) => el('span', {}, el('b', { textContent: num(v) }), ' ' + t))))),
    A?.nome || A?.bio ? el('p', {}, A.nome ? el('b', { textContent: A.nome }) : null, A.bio ? el('span', { textContent: A.bio }) : null) : null,
    el('div', { className: 'so-ig-g' }, nuovi, vecchi)));
  if (S.dopo && sei.some(([p]) => p.stato !== 'approvato')) main.append(el('p', { className: 'so-riga', style: 'margin-top:10px', textContent: 'I più chiari non li hai ancora approvati: sono lì per riempire i sei posti.' }));
}

// ── risultati ──
const TABS = {
  instagram: { numeri: 'Numeri', link: 'Link in bio giorno per giorno', instagram: 'Collegamento con Instagram', messaggi: 'Risposte «app»', obiettivi: 'Obiettivi fino al 28 febbraio' },
  tiktok: { obiettivi: 'Obiettivi', link: 'Link in bio', tiktok: 'TikTok' },
};

// Instagram mese per mese (social_risultati): tre domande, ogni scheda = numero del mese, confronto a parole,
// da gennaio, un anno fa e 13 barre col mese scelto acceso. Si apre sull'ultimo mese finito.
// Approvata il 05/12 come dashboard (artifact 4mM7XgCb…); qui con i colori del pannello.
const MESI_IT = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const fmtN = new Intl.NumberFormat('it-IT', { useGrouping: 'always' });
const cifra = (n) => n == null ? '–' : fmtN.format(n);
const nomeMese = (m) => MESI_IT[+m.slice(5, 7) - 1];
const meseAnno = (m) => nomeMese(m) + ' ' + m.slice(0, 4);
const maiusc = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const valMese = (r, k) => r == null ? null : k === 'pubblicati' ? r.reel + r.caroselli + r.foto : r[k];
// Mese scelto contro quello prima: «16 volte» da 2× in su, sotto la percentuale.
function contro(M, i, k) {
  const v = valMese(M[i], k), q = valMese(M[i - 1], k), rap = v != null && q > 0 ? v / q : null, anno = M[i].mese.slice(0, 4);
  const da = M.filter((x, j) => j <= i && x.mese.startsWith(anno)).map((x) => valMese(x, k)).filter((x) => x != null);
  return { v, q, volte: rap != null && rap >= 2 ? (rap >= 10 ? Math.round(rap) : Math.round(rap * 10) / 10) : null, varia: rap != null ? Math.round((rap - 1) * 100) : null, daGennaio: da.length ? da.reduce((a, b) => a + b, 0) : null };
}
const COL = { reel: '#8b7cf6', caroselli: '#0891b2', foto: '#e0457b', prove: '#3a3a52', spento: '#33334a', acceso: '#8b7cf6' };

// 13 barre (una per mese) fino al mese scelto. Passando o toccando si legge il mese sotto; un clic sceglie quel mese.
// Il numero sopra la barra accesa è «quanto» (di base la somma delle serie: per i post, le prove restano fuori).
function barreMesi(M, serie, dire, titolo, quanto) {
  const i = M.findIndex((r) => r.mese === S.mese), righe = M.slice(Math.max(0, i - 12), i + 1);
  const tot = (r) => serie.reduce((a, s) => a + (r[s.k] || 0), 0), max = Math.max(1, ...righe.map(tot));
  const base = meseAnno(S.mese) + ': ' + dire(M[i]), nota = el('span', { className: 'ris-nota', role: 'status', textContent: base });
  const box = el('div', { className: 'ris-barre', tabIndex: 0, aria: { label: titolo + ', ultimi ' + righe.length + ' mesi. ' + base } }, righe.map((r) => {
    const on = r.mese === S.mese, col = el('div', { className: on ? 'on' : '' });
    const q = quanto ? quanto(r) : tot(r); if (on && q > 0) col.append(el('span', { className: 'ris-val', textContent: cifra(q) }));
    for (const s of serie) { const v = r[s.k]; if (!v) continue; const b = el('i', {}); b.style.height = Math.max(2, v / max * 100) + '%'; b.style.background = s.colore(on); col.append(b); }
    return col;
  }));
  const asse = el('div', { className: 'ris-asse', aria: { hidden: 'true' } }, righe.map((r) => el('span', { className: r.mese === S.mese ? 'on' : '', textContent: nomeMese(r.mese).charAt(0).toUpperCase() })));
  let sel = -1;
  const mostra = (j) => { sel = j; nota.textContent = j < 0 ? base : meseAnno(righe[j].mese) + ': ' + dire(righe[j]); [...box.children].forEach((c, n) => c.classList.toggle('su', n === j)); };
  const dove = (e) => { const b = box.getBoundingClientRect(); return Math.max(0, Math.min(righe.length - 1, Math.floor((e.clientX - b.left) / b.width * righe.length))); };
  box.addEventListener('pointermove', (e) => mostra(dove(e)));
  box.addEventListener('pointerleave', () => mostra(-1)); box.addEventListener('blur', () => mostra(-1));
  box.addEventListener('click', (e) => { const r = righe[dove(e)]; if (r.mese !== S.mese) { S.mese = r.mese; disegna(); } });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); mostra(Math.max(0, Math.min(righe.length - 1, (sel < 0 ? righe.length - 1 : sel) + (e.key === 'ArrowRight' ? 1 : -1)))); }
    else if (e.key === 'Enter' && sel >= 0 && righe[sel].mese !== S.mese) { S.mese = righe[sel].mese; disegna(); }
  });
  return el('div', { className: 'ris-graf' }, box, asse, nota);
}

function vNumeri(main) {
  if (!collegato() || scaduto()) main.append(el('button', { type: 'button', className: 'so-avviso so-avb', on: { click: () => { S.ris = 'instagram'; disegna(); } } }, scaduto() ? 'Il collegamento con Instagram è scaduto: i numeri sono fermi. Rinnovalo ›' : 'Instagram da collegare ›'));
  else if (S.conn?.ultimo_errore) main.append(el('p', { className: 'so-avviso', textContent: 'Instagram non si aggiorna: ' + S.conn.ultimo_errore }));
  const R = S.risul;
  if (!R?.mesi?.length || R.mesi.length < 3) { main.append(vuoto('I numeri non si caricano. Riapri la pagina.')); altro(main); return; }
  const M = R.mesi, n = M.length, ultimo = M[n - 1].mese;
  if (!M.some((r) => r.mese === S.mese)) S.mese = M[n - 2].mese;
  const i = M.findIndex((r) => r.mese === S.mese), r = M[i], parz = S.mese === ultimo, prima = i > 0 ? nomeMese(M[i - 1].mese) : null;
  const quando = meseAnno(S.mese) + (parz ? ', finora' : '');

  // Mese da guardare: dal primo con post veri (settembre 2025) a oggi.
  const scegli = el('select', { className: 'so-in', aria: { label: 'Mese da guardare' }, on: { change: () => { S.mese = scegli.value; disegna(); } } },
    M.slice().reverse().filter((x) => x.mese >= '2025-09').map((x) => el('option', { value: x.mese, textContent: maiusc(meseAnno(x.mese)) + (x.mese === ultimo ? ' (finora)' : '') })));
  scegli.value = S.mese;
  main.append(el('label', { className: 'ris-mese' }, el('span', { textContent: 'Mese' }), scegli));

  // La frase in cima: sempre l'ultimo mese finito contro quello prima, qualunque mese sia scelto.
  const a = M[n - 2], b = M[n - 3], ra = (k) => [a[k], b[k]];
  const [va, vb] = ra('viste'), rap = vb > 0 ? va / vb : null;
  const vistePrima = rap != null && rap >= 2 ? [', ', el('b', { className: 'su', textContent: cifra(rap >= 10 ? Math.round(rap) : Math.round(rap * 10) / 10) }), ' volte ' + nomeMese(b.mese)]
    : rap != null ? [', il ' + Math.abs(Math.round((rap - 1) * 100)) + '%' + (rap >= 1 ? ' in più di ' : ' in meno di ') + nomeMese(b.mese)] : [' (a ' + nomeMese(b.mese) + ' ' + cifra(vb) + ')'];
  const daA = (k, f) => { const [x, y] = ra(k), verbo = x > y ? (f ? 'sono salite' : 'sono saliti') : x < y ? (f ? 'sono scese' : 'sono scesi') : (f ? 'sono rimaste' : 'sono rimasti'); return x === y ? [verbo + ' ', el('b', { textContent: cifra(x) })] : [verbo + ' da ', el('b', { textContent: cifra(y) }), ' a ', el('b', { className: x > y ? 'su' : 'giu', textContent: cifra(x) })]; };
  main.append(el('p', { className: 'ris-lead' }, 'A ' + nomeMese(a.mese) + ' i post hanno fatto ', el('b', { textContent: cifra(va) }), ' visualizzazioni', vistePrima, '. Le visite al link in bio ', daA('bio_visite', true), ', i primi avvii dell’app ', daA('bio_avvii', false), '.'));

  const confronto = (k) => {
    const c = contro(M, i, k), righe = [], segno = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%';
    if (k === 'follower_nuovi') righe.push(el('div', {}, c.v == null ? 'nuovi a ' + nomeMese(S.mese) + ': non salvati' : [el('b', { className: 'su', textContent: '+' + cifra(c.v) }), ' nuovi a ' + nomeMese(S.mese) + (parz ? ', finora' : '')], c.q != null ? ' · +' + cifra(c.q) + ' a ' + prima : null));
    else if (c.v == null) righe.push(el('div', { textContent: 'non salvato per questo mese' }));
    else if (parz) righe.push(el('div', {}, 'in ' + new Date().getDate() + ' giorni · ' + prima + ' intero: ', el('b', { textContent: cifra(c.q) })));
    else if (c.volte != null) righe.push(el('div', {}, el('b', { className: 'su', textContent: cifra(c.volte) }), ' volte ' + prima + ' (' + cifra(c.q) + ')'));
    else if (c.varia != null) righe.push(el('div', {}, el('b', { className: c.varia > 0 ? 'su' : c.varia < 0 ? 'giu' : '', textContent: segno(c.varia) }), ' rispetto a ' + prima + ' (' + cifra(c.q) + ')'));
    else if (prima) righe.push(el('div', { textContent: prima + ': ' + cifra(c.q ?? 0) }));
    if (k !== 'follower_nuovi' && c.daGennaio != null) righe.push(el('small', { textContent: 'Da gennaio ' + S.mese.slice(0, 4) + ': ' + cifra(c.daGennaio) }));
    const fa = M.find((x) => x.mese === (+S.mese.slice(0, 4) - 1) + S.mese.slice(4));
    if (fa && k !== 'follower_nuovi' && !k.startsWith('bio_') && valMese(fa, k) != null) righe.push(el('small', { textContent: 'Un anno fa, ' + meseAnno(fa.mese) + ': ' + cifra(valMese(fa, k)) }));
    if (k === 'viste' && r.viste_con_pubblicita != null) righe.push(el('small', { textContent: 'Con le pubblicità l’account ne ha fatte ' + cifra(r.viste_con_pubblicita) }));
    return el('div', { className: 'ris-cmp' }, righe);
  };
  const scheda = (titolo, desc, numero, k, grafico, ...dopo) => el('article', { className: 'ris-card' }, el('h3', { textContent: titolo }), el('p', { className: 'ris-desc', textContent: desc }), el('div', { className: 'ris-num', textContent: cifra(numero) }), confronto(k), grafico, dopo);
  const semplice = (k, titolo) => barreMesi(M, [{ k, colore: (on) => on ? COL.acceso : COL.spento }], (x) => x[k] == null ? 'non salvato' : cifra(x[k]), titolo);
  const domanda = (t) => el('h2', { className: 'ris-q' }, t, el('small', { textContent: quando }));

  // 1. Quanta gente ci vede
  main.append(domanda('Quanta gente ci vede'), el('div', { className: 'ris-griglia' },
    scheda('Follower', 'persone che ci seguono oggi', R.follower, 'follower_nuovi', semplice('follower_nuovi', 'Nuovi follower per mese'), el('p', { className: 'ris-pie', textContent: 'Barre: nuovi follower al mese, salvati dal 26 ottobre 2026.' })),
    scheda('Visualizzazioni', 'dei post usciti nel mese, prove comprese', r.viste, 'viste', semplice('viste', 'Visualizzazioni per mese')),
    scheda('Post pubblicati', 'sul profilo: Reel, caroselli e foto', valMese(r, 'pubblicati'), 'pubblicati',
      barreMesi(M, ['reel', 'caroselli', 'foto', 'prove'].map((k) => ({ k, colore: () => COL[k] })), (x) => 'Reel ' + x.reel + ' · caroselli ' + x.caroselli + ' · foto ' + x.foto + ' · prove ' + x.prove, 'Post pubblicati per tipo', (x) => valMese(x, 'pubblicati')),
      el('div', { className: 'ris-leg' }, [['reel', 'Reel'], ['caroselli', 'Caroselli'], ['foto', 'Foto'], ['prove', 'Prove (solo a chi non ci segue)']].map(([k, t]) => el('span', {}, el('i', { style: 'background:' + COL[k] }), t + ' ', el('b', { textContent: cifra(r[k]) })))))));
  main.append(el('p', { className: 'ris-pie', textContent: 'Visite al profilo: non ancora disponibili, Instagram non le passa al nostro import.' }));

  // 2. Quanto piacciono i contenuti
  main.append(domanda('Quanto piacciono i contenuti'), el('div', { className: 'ris-griglia' },
    scheda('Condivisioni', 'volte che i post del mese sono stati mandati ad altri', r.condivisioni, 'condivisioni', semplice('condivisioni', 'Condivisioni per mese')),
    scheda('Salvataggi', 'volte che i post del mese sono stati salvati', r.salvataggi, 'salvataggi', semplice('salvataggi', 'Salvataggi per mese')),
    scheda('Commenti', 'scritti nel mese da altri, senza le nostre risposte', r.commenti, 'commenti', semplice('commenti', 'Commenti per mese'))));
  main.append(tabellaContenuti(R.contenuti || []));

  // 3. Quanti arrivano all'app
  const tutto = M.reduce((t, x) => ({ visite: t.visite + x.bio_visite, android: t.android + x.bio_android, avvii: t.avvii + x.bio_avvii }), { visite: 0, android: 0, avvii: 0 });
  const pc = (x, y) => y ? Math.round(x / y * 100) + '%' : null;
  const passo = (t, v, sotto, colore) => el('li', {}, el('div', {}, el('span', { textContent: t }), el('b', { textContent: cifra(v) })), el('div', { className: 'so-bar' }, el('i', { style: 'width:' + (r.bio_visite ? Math.max(1, v / r.bio_visite * 100) : 0) + '%;background:' + colore })), sotto ? el('small', { textContent: sotto }) : null);
  main.append(domanda('Quanti arrivano all’app'), el('div', { className: 'ris-griglia' },
    scheda('Visite al link in bio', 'aperture di hypemove.app/link arrivate da Instagram', r.bio_visite, 'bio_visite', semplice('bio_visite', 'Visite al link in bio per mese')),
    scheda('Primi avvii dell’app', 'chi ha scaricato l’app dal link in bio e l’ha aperta (solo Android)', r.bio_avvii, 'bio_avvii', semplice('bio_avvii', 'Primi avvii per mese')),
    el('article', { className: 'ris-card' }, el('h3', { textContent: 'Dal link in bio all’app' }), el('p', { className: 'ris-desc', textContent: 'A ' + quando + '. Le percentuali sono sul passo prima.' }),
      r.bio_visite ? el('ol', { className: 'ris-imb' },
        passo('Visite alla pagina', r.bio_visite, null, COL.acceso),
        passo('Tocchi su «Scarica per Android»', r.bio_android, pc(r.bio_android, r.bio_visite) && pc(r.bio_android, r.bio_visite) + ' delle visite', COL.acceso),
        passo('Primi avvii dell’app', r.bio_avvii, pc(r.bio_avvii, r.bio_android) && pc(r.bio_avvii, r.bio_android) + ' dei tocchi su Android', 'var(--mattia)'),
        passo('Tocchi su «iPhone»', r.bio_iphone, pc(r.bio_iphone, r.bio_visite) && pc(r.bio_iphone, r.bio_visite) + ' delle visite', COL.prove)) : el('p', { className: 'ris-pie', textContent: 'Nessuna visita in questo mese.' }),
      el('p', { className: 'ris-pie', textContent: 'Dal 10 ottobre 2026: ' + cifra(tutto.visite) + ' visite, ' + cifra(tutto.android) + ' tocchi su Android, ' + cifra(tutto.avvii) + ' primi avvii.' }))));

  main.append(el('details', { className: 'ris-manca' }, el('summary', { textContent: 'Cosa manca nei dati' }), el('ul', {}, [
    'Visite al profilo: Instagram non le passa ancora al nostro import.',
    'Follower mese per mese: Instagram conserva solo gli ultimi 30 giorni, li salviamo noi dal 26 ottobre 2026.',
    'Primi avvii: contano solo Android. Il link iPhone porta a TestFlight, che non dice da dove arrivi la persona.',
    'Visualizzazioni: sono quelle dei nostri post. Quelle delle pubblicità sono a parte, scritte sotto la scheda.',
    'Post per mese: viste, condivisioni e salvataggi contano nel mese in cui il post è uscito, anche se arrivano dopo.',
  ].map((t) => el('li', { textContent: t })))));
  altro(main);
}

// I contenuti usciti nel mese scelto, dal più visto; le prove dello stesso Reel sono già sommate dal server.
const titoloPost = (s) => { let t = String(s || '').split(/[.?!…](?=\s|$)|\p{Extended_Pictographic}/u)[0].trim(); if (t.startsWith('«') && !t.includes('»')) t += '»'; return t.length > 70 ? t.slice(0, 70).replace(/\s+\S*$/, '') + '…' : t || 'Senza testo'; };
function tabellaContenuti(tutti) {
  const righe = tutti.filter((x) => x.mese === S.mese).sort((a, b) => b.viste - a.viste), campi = ['viste', 'condivisioni', 'salvataggi', 'mi_piace', 'commenti'];
  const box = el('article', { className: 'ris-card ris-cont' }, el('h3', { textContent: 'I contenuti usciti a ' + meseAnno(S.mese) }), el('p', { className: 'ris-desc', textContent: 'Dal più visto. Le prove dello stesso Reel sono sommate al Reel.' }));
  if (!righe.length) { box.append(el('p', { className: 'ris-pie', textContent: 'Nessun post uscito in questo mese.' })); return box; }
  const meglio = Object.fromEntries(campi.map((k) => [k, Math.max(...righe.map((x) => x[k]))]));
  box.append(el('div', { className: 'table-wrap' }, el('table', { className: 'so-tab ris-tab' },
    el('thead', {}, el('tr', {}, ['Contenuto', 'Viste', 'Condivisioni', 'Salvataggi', 'Mi piace', 'Commenti'].map((t) => el('th', { textContent: t })))),
    el('tbody', {}, righe.map((x) => el('tr', {},
      el('td', {}, x.link && x.link.startsWith('https://') ? el('a', { href: x.link, target: '_blank', rel: 'noopener', textContent: titoloPost(x.testo) }) : el('span', { textContent: titoloPost(x.testo) }),
        el('small', { textContent: +x.uscito.slice(8) + ' ' + nomeMese(x.uscito) + ' · ' + x.tipo + (x.prove ? ' · ' + x.prove + (x.prove > 1 ? ' prove sommate' : ' prova sommata') : '') })),
      campi.map((k) => el('td', { className: x[k] > 0 && x[k] === meglio[k] && righe.length > 1 ? 'meglio' : '', textContent: cifra(x[k]) }))))))));
  return box;
}

// In fondo: le pagine che prima erano schede (collegamento, link giorno per giorno, Tribunale, obiettivi).
function altro(main) {
  const C = S.conn, stato = !collegato() ? 'Da collegare' : scaduto() ? 'Scaduto' : C?.aggiornato_il ? 'Aggiornato ' + leggibile(giorno(C.aggiornato_il), { day: 'numeric', month: 'short' }) + ' alle ' + ora(C.aggiornato_il) : 'Collegato';
  main.append(el('h2', { className: 'so-h2' }, 'Altro'), el('div', { className: 'ris-altro' }, [['link', 'Ultimi ' + S.giorni + ' giorni, dove toccano'], ['instagram', stato], ['messaggi', 'Commento «app» → link in privato'], ['obiettivi', 'Il piano dal 30 novembre']].map(([k, sotto]) =>
    el('button', { type: 'button', on: { click: () => { S.ris = k; disegna(); window.scrollTo(0, 0); } } }, el('b', { textContent: TABS.instagram[k] }), el('span', { textContent: sotto }), el('i', { textContent: '›', aria: { hidden: 'true' } })))));
}
// TikTok: niente traguardi fissati. Primi avvii dal link in bio + i numeri letti da TikTok (social_tiktok_dati,
// import ogni ora). Le visite al profilo TikTok le dà con un giorno di ritardo: il mese conta fino a ieri.
function vObiettiviTikTok(main) {
  const ult = S.kpi?.at(-1)?.tiktok, prec = S.kpi?.at(-2)?.tiktok, box = el('div', { className: 'so-ob' });
  box.append(el('article', { className: 'grande' }, el('h3', { textContent: 'Primi avvii da TikTok al mese' }), el('div', { className: 'so-num' }, num(ult?.avvii ?? null)), el('p', { textContent: 'Dal link in bio, questo mese' + (prec ? ', il mese scorso ' + prec.avvii : '') })));
  const pubbl = S.posts.filter((p) => p.tt_stato === 'uscito').length;
  box.append(el('article', {}, el('h3', { textContent: 'Post usciti su TikTok' }), el('div', { className: 'so-num' }, num(pubbl)), el('p', { textContent: ttCollegato() ? 'Escono dopo Instagram' : 'In attesa del collegamento TikTok' })));
  const D = S.ttd, mesi = D?.mesi || [], qui = new Date().toISOString().slice(0, 7), mq = mesi.find((x) => x.mese === qui), mp = mesi.filter((x) => x.mese < qui).at(-1);
  const ob = D?.obiettivi || {}, nPost = (x) => x.n === 1 ? '1 post' : x.n + ' post';
  const tile = (t, v, sotto) => el('article', { className: v == null ? 'spento' : '' }, el('h3', { textContent: t }), el('div', { className: 'so-num' }, num(v)), el('p', { textContent: sotto }));
  const muto = !ttCollegato() ? 'In attesa del collegamento TikTok' : !D?.account?.il ? 'TikTok non ha ancora risposto' : null;
  box.append(
    tile('Visite al profilo al mese', muto ? null : mq?.visite ?? 0, muto || 'Questo mese, fino a ieri' + (mp ? ', a ' + nomeMese(mp.mese) + ' ' + num(mp.visite) : '')),
    tile('Visualizzazioni a post (mediana)', muto || !ob.views?.n ? null : ob.views.v, muto || (ob.views?.n ? 'Mediana di ' + nPost(ob.views) + ' usciti dal pannello' : 'Nessun post uscito dal pannello ancora')),
    tile('Condivisioni a post «Sono io»', muto || !ob.cond?.n ? null : ob.cond.v, muto || (ob.cond?.n ? 'Media di ' + nPost(ob.cond) + ' «Sono io»' : 'Nessun «Sono io» uscito su TikTok ancora')),
    tile('Follower', muto ? null : D.account.follower, muto || 'Letto alle ' + ora(D.account.il) + ' del ' + leggibile(giorno(D.account.il), { day: 'numeric', month: 'short' })));
  main.append(box);
}
function vTikTok(main) {
  if (!ttCollegato()) main.append(el('section', { className: 'so-box', style: 'margin-bottom:14px' }, el('strong', { style: 'font-size:16px', textContent: 'Collega TikTok' }), bottone('Collega TikTok', 'pri', collegaTikTok), el('p', { className: 'so-riga', textContent: 'Una volta sola: TikTok chiede il permesso, premi Continua. Da lì escono anche su TikTok i post che escono su Instagram.' })));
  else {
    main.append(el('p', { className: 'so-riga', style: 'margin-bottom:12px', textContent: '@' + (S.tt.username || 'hypemove.app') + ', collegato dal ' + leggibile(giorno(S.tt.collegato_il), { day: 'numeric', month: 'long' }) }));
    if (S.tt.ultimo_errore) main.append(el('p', { className: 'so-avviso', textContent: S.tt.ultimo_errore }));
    if (!S.tt.prefisso_ok) {
      const b = bottone('Verifica di nuovo', 'pri', async () => {
        b.disabled = true; b.textContent = 'Verifico…';
        const { data, error } = await sb.functions.invoke('social-tiktok', { body: { azione: 'verifica' } });
        let msg = data?.errore; if (error) { try { msg = (await error.context.json()).errore; } catch (e) { msg = 'Non riesco a verificare. Riprova.'; } }
        if (msg) toast(msg, false); else toast('Cartella verificata');
        await carica().catch(() => {}); disegna();
      });
      main.append(el('section', { className: 'so-box', style: 'margin-bottom:14px' }, el('strong', { textContent: 'Manca la verifica della cartella dei file' }), el('p', { className: 'so-riga', textContent: 'TikTok prende video e foto solo da indirizzi verificati. Finché manca, su TikTok non esce niente.' }), b));
    }
  }
  // Ultimi 30 giorni del profilo (fino a ieri): quello che TikTok dà giorno per giorno.
  const g30 = S.ttd?.giorni30 || {}, c30 = (k) => g30.giorni ? g30[k] ?? 0 : null;
  main.append(el('div', { className: 'so-tre so-tile quattro' }, [['Follower', S.ttd?.account?.follower ?? null], ['Visualizzazioni in 30 giorni', c30('visualizzazioni')], ['Visite al profilo in 30 giorni', c30('visite')], ['Mi piace in 30 giorni', c30('mi_piace')]].map(([t, v]) => el('span', {}, el('b', { className: 'so-num', textContent: num(v) }), t))));
  const viste = new Map((S.ttd?.media || []).map((m) => [m.id, m]));
  const usciti = S.posts.filter((p) => p.tt_stato === 'uscito').sort((a, b) => a.tt_il < b.tt_il ? 1 : -1);
  main.append(el('h2', { className: 'so-h2' }, 'Post su TikTok'));
  if (!usciti.length) { main.append(vuoto('Ancora niente su TikTok.')); return; }
  main.append(el('ul', { className: 'so-righe' }, usciti.map((p) => el('li', {}, el('span', { textContent: p.titolo + (viste.get(p.tt_post_id)?.viste != null ? ' · ' + num(viste.get(p.tt_post_id).viste) + ' visualizzazioni' : '') }), p.tt_permalink?.startsWith('https://') ? el('a', { href: p.tt_permalink, target: '_blank', rel: 'noopener', textContent: p.tt_il ? leggibile(giorno(p.tt_il), { day: 'numeric', month: 'short' }) : 'Apri' }) : el('b', { textContent: p.tt_il ? leggibile(giorno(p.tt_il), { day: 'numeric', month: 'short' }) : '' })))));
}
// Obiettivi letti dall'import di Instagram (social_instagram_dati → obiettivi): tema contato e come.
const OB_IG = { cond: ['sonoio', 'Media'], salv: ['miserve', 'Media'], comm: ['parliamone', 'Media'], views: [null, 'Mediana'] };
function vObiettivi(main) {
  main.append(el('p', { className: 'so-riga', style: 'margin-bottom:12px', textContent: 'Dal 30 novembre al 28 febbraio. Bilancio il 3 gennaio.' }));
  const ult = S.kpi?.at(-1), prec = S.kpi?.at(-2), box = el('div', { className: 'so-ob' });
  S.ob.forEach((o, n) => {
    let v = o.valore, sotto = null;
    if (o.id === 'avvii') { v = ult?.avvii ?? null; sotto = ult ? 'Questo mese' + (prec ? ', il mese scorso ' + prec.avvii : '') : null; }
    else if (o.id === 'post') { v = S.posts.filter((p) => p.stato === 'pubblicato').length; sotto = daDecidere().length + ' da decidere, ' + S.posts.filter((p) => p.stato === 'approvato').length + ' approvati'; }
    else if (o.id === 'foll' && S.ig?.account?.follower != null) { v = S.ig.account.follower; sotto = 'Da Instagram'; }
    else if (OB_IG[o.id]) { const x = S.ig?.obiettivi?.[o.id], [tema, come] = OB_IG[o.id]; v = x?.n ? x.v : null; sotto = !S.ig ? 'Instagram non risponde' : x?.n ? come + ' di ' + (x.n === 1 ? '1 post' : x.n + ' post') + (tema ? ' «' + TEMI[tema] + '»' : '') : 'Nessun post' + (tema ? ' «' + TEMI[tema] + '»' : '') + ' uscito ancora'; }
    else if (v == null) sotto = 'Ancora da misurare';
    else sotto = 'Letto il ' + leggibile(o.valore_il, { day: 'numeric', month: 'long' });
    const art = el('article', { className: n === 0 ? 'grande' : '' }, el('h3', { textContent: o.nome + (o.unita ? ' ' + o.unita : '') }), el('div', { className: 'so-num' }, num(v), el('small', { textContent: ' su ' + num(o.obiettivo) })), el('div', { className: 'so-bar' }, el('i', { style: 'width:' + Math.max(0, Math.min(100, (v || 0) / o.obiettivo * 100)) + '%' })), sotto ? el('p', { textContent: sotto }) : null);
    if (!o.automatico && !OB_IG[o.id] && sotto !== 'Da Instagram') art.append(el('button', { type: 'button', className: 'so-mod', textContent: 'Aggiorna a mano', on: { click: (e) => { const inp = el('input', { type: 'number', inputMode: 'decimal', className: 'so-in', style: 'width:100%', value: o.valore ?? '', aria: { label: o.nome } }); e.target.replaceWith(el('div', { className: 'so-due' }, inp, bottone('Salva', 'pri', () => { if (inp.value === '' || !Number.isFinite(+inp.value)) { inp.focus(); return; } scrivi(() => sb.from('social_obiettivi').update({ valore: +inp.value, valore_il: giorno(Date.now()) }).eq('id', o.id), 'Aggiornato'); }))); inp.focus(); } } }));
    box.append(art);
  });
  main.append(box);
}

function vLink(main) {
  // Su Instagram si sceglie la pagina: italiana (@hypemove.app, /link) o inglese (@hypemove.coach, /en/link, sorgente ig_en).
  const tt = S.piat === 'tiktok', en = !tt && S.pagIg === 'en', L = S.link[tt ? 'tiktok' : en ? 'instagram_en' : 'instagram'];
  if (!tt) main.append(el('div', { className: 'so-fil', role: 'group', aria: { label: 'Pagina Instagram' } }, chip(!en, 'Pagina italiana', null, () => { S.pagIg = 'it'; disegna(); }), chip(en, 'Pagina inglese', null, () => { S.pagIg = 'en'; disegna(); })));
  main.append(el('div', { className: 'so-fil', role: 'group', aria: { label: 'Periodo' } }, [7, 30, 90].map((g) => chip(S.giorni === g, g + ' giorni', null, async () => {
    S.giorni = g;
    const r = await Promise.all(['instagram', 'instagram_en', 'tiktok'].map((x) => sb.rpc('social_link', { p_giorni: g, p_piattaforma: x })));
    if (r.some((x) => x.error)) toast('Non si carica. Riprova.', false); else S.link = { instagram: r[0].data, instagram_en: r[1].data, tiktok: r[2].data };
    disegna();
  }))));
  if (!L) { main.append(vuoto('I numeri non si caricano. Riapri la pagina.')); return; }
  if (tt && S.ttd?.account?.business === false) main.append(el('p', { className: 'so-avviso', textContent: 'Il profilo TikTok è un account personale: così il campo Sito web arriva solo a 1.000 follower. Dall’app del telefono: Impostazioni e privacy → Account → Passa a un account Business. Poi Modifica profilo → Sito web: hypemove.app/link?s=tiktok' }));
  else if (tt && !L.ora.visite && !L.prima.visite) main.append(el('p', { className: 'so-avviso', textContent: 'Ancora nessuna visita da TikTok: nella bio di TikTok va il sito hypemove.app/link?s=tiktok (dall’app del telefono, Modifica profilo → Sito web).' }));
  const conf = (a, b) => L.prima_intero ? 'prima ' + num(b) : null;
  main.append(el('div', { className: 'so-tre so-tile' }, [['Visite alla pagina', 'visite'], ['Tocchi su Android', 'android'], ['Primi avvii', 'avvii']].map(([t, k]) => el('span', {}, el('b', { className: 'so-num', textContent: num(L.ora[k]) }), t, conf(L.ora[k], L.prima[k]) ? el('small', { textContent: conf(L.ora[k], L.prima[k]) }) : null))));
  if (!L.prima_intero) main.append(el('p', { className: 'so-riga', style: 'margin:8px 0 0', textContent: 'Contiamo dal 10 ottobre, quindi manca il confronto col periodo prima.' }));
  main.append(el('h2', { className: 'so-h2' }, 'Dalla bio all’app'), imbuto([[tt ? 'Apre hypemove.app/link?s=tiktok' : en ? 'Apre hypemove.app/en/link' : 'Apre hypemove.app/link', L.ora.visite], [en ? 'Tocca «Get it on Android»' : 'Tocca «Scarica per Android»', L.ora.android], ['Apre l’app la prima volta', L.ora.avvii]]));
  main.append(el('p', { className: 'so-riga', style: 'margin-top:8px', textContent: 'Solo Android: su iPhone l’arrivo non si vede. Tolti i robot.' }));
  main.append(el('h2', { className: 'so-h2' }, 'Giorno per giorno'), barre(L.giorni, 'visite', 'Visite'), barre(L.giorni, 'android', 'Tocchi su Android'));
  const N = { android: en ? 'Get it on Android' : 'Scarica per Android', iphone: 'iPhone', sito: 'Sito', guide: 'Guide', coach: 'Coach' };
  if (L.destinazioni.length) main.append(el('h2', { className: 'so-h2' }, 'Dove toccano'), el('ul', { className: 'so-righe' }, L.destinazioni.map((d) => el('li', {}, el('span', { textContent: N[d.link] || d.link }), el('b', { textContent: num(d.n) })))));
  main.append(el('details', { style: 'margin-top:20px' }, el('summary', { className: 'so-sum', textContent: 'Tabella' }), el('div', { className: 'table-wrap' }, el('table', { className: 'so-tab' }, el('thead', {}, el('tr', {}, ['Giorno', 'Visite', 'Android', 'Primi avvii'].map((t) => el('th', { textContent: t })))), el('tbody', {}, L.giorni.slice().reverse().filter((r) => r.visite || r.android || r.avvii).map((r) => el('tr', {}, el('td', { textContent: leggibile(r.g, { day: 'numeric', month: 'short' }) }), [r.visite, r.android, r.avvii].map((v) => el('td', { textContent: v })))))))));
}

// TikTok: stesso codice usa e getta di Instagram come «state»; il ritorno è hypemove.app/internal/tiktok/.
const TT_PERMESSI = 'user.info.basic,user.info.username,user.info.stats,user.info.profile,user.account.type,user.insights,video.publish,video.upload,video.list,video.insights';
async function collegaTikTok() {
  const { data, error } = await sb.rpc('social_oauth_apri');
  if (error || !data) { toast('Non riesco a partire. Riprova.', false); return; }
  location.assign('https://www.tiktok.com/v2/auth/authorize?' + new URLSearchParams({ client_key: '7713161943887904774', scope: TT_PERMESSI, response_type: 'code', redirect_uri: 'https://hypemove.app/internal/tiktok/', state: data, disable_auto_auth: '1' }));
}
const META_PERMESSI = 'instagram_basic,instagram_content_publish,instagram_manage_comments,instagram_manage_insights,instagram_manage_messages,pages_show_list,pages_read_engagement,business_management';
// Si apre nella stessa scheda: dal telefono i popup vengono bloccati.
async function collegaConFacebook() {
  const { data, error } = await sb.rpc('social_oauth_apri');
  if (error || !data) { toast('Non riesco a partire. Riprova.', false); return; }
  location.assign('https://www.facebook.com/v23.0/dialog/oauth?' + new URLSearchParams({ client_id: '1239770904774784', redirect_uri: 'https://hypemove.app/internal/instagram.html', response_type: 'token', scope: META_PERMESSI, state: data }));
}
const scaduto = () => S.conn?.scade_il && new Date(S.conn.scade_il) < new Date();
function modiCollega() {
  const box = el('div', {}), main = box;
    if (scaduto()) main.append(el('p', { className: 'so-avviso', textContent: 'Il collegamento è scaduto il ' + leggibile(giorno(S.conn.scade_il), { day: 'numeric', month: 'long' }) + ' alle ' + ora(S.conn.scade_il) + '.' }));
    main.append(el('section', { className: 'so-box', style: 'margin-bottom:12px' }, el('strong', { style: 'font-size:16px', textContent: 'Veloce, dal telefono' }), bottone('Collega con Facebook', 'pri', collegaConFacebook), el('p', { className: 'so-riga', textContent: 'Dura poco: scarica post e numeri, poi scade.' })));
    const inp = el('input', { type: 'password', className: 'so-in', style: 'width:100%', placeholder: 'Incolla qui la chiave (EAA…)', autocomplete: 'off', aria: { label: 'Chiave di Meta' } }), out = el('p', { className: 'so-riga', role: 'status' });
    const b = bottone('Collega', 'pri', async () => {
      const token = inp.value.trim(); if (!token) { inp.focus(); return; }
      b.disabled = true; out.textContent = 'Controllo con Meta e scarico i dati, ci vuole circa un minuto…';
      const { data, error } = await sb.functions.invoke('social-instagram', { body: { azione: 'collega', token } });
      let msg = data?.errore; if (error) { try { msg = (await error.context.json()).errore; } catch (e) { msg = 'Non riesco a collegarmi. Riprova.'; } }
      inp.value = ''; b.disabled = false;
      if (msg) { out.textContent = msg; return; }
      toast('Collegato: @' + (data.username || 'hypemove.app')); await carica().catch(() => {}); disegna();
    });
    main.append(el('section', { className: 'so-box' }, el('strong', { style: 'font-size:16px', textContent: 'Definitivo, dal computer' }),
      el('ol', { className: 'so-passi' }, el('li', {}, 'Apri ', el('a', { href: 'https://business.facebook.com/latest/settings/system_users?business_id=981913040519792&selected_user_id=61582721401522', target: '_blank', rel: 'noopener', textContent: 'Utenti di sistema su Meta' }), ' e tocca «Genera token».'), el('li', { textContent: 'App «Hypemove», scadenza «Mai».' }), el('li', {}, 'Spunta: ', el('b', { textContent: 'instagram_basic, instagram_content_publish, instagram_manage_comments, instagram_manage_insights, instagram_manage_messages, pages_show_list, pages_read_engagement' }), '.'), el('li', { textContent: 'Copia la chiave e incollala qui.' })),
      inp, b, out, el('p', { className: 'so-riga', textContent: 'Finisce nella cassaforte del server: da qui non si può rileggere.' })));
  return box;
}
function vInstagram(main) {
  if (!collegato() || scaduto()) main.append(modiCollega());
  if (!collegato()) return;
  const I = S.ig, C = S.conn;
  const agg = bottone('Aggiorna ora', '', async () => { agg.disabled = true; agg.textContent = 'Aggiorno…'; const { error } = await sb.functions.invoke('social-instagram', { body: { azione: 'aggiorna' } }); if (error) toast('Non aggiornato. Riprova.', false); else toast('Aggiornato'); await carica().catch(() => {}); disegna(); });
  main.append(el('div', { className: 'so-fine', style: 'margin-bottom:12px' }, el('span', { className: 'so-riga', textContent: '@' + (C.username || 'hypemove.app') + (C.aggiornato_il ? ', aggiornato ' + leggibile(giorno(C.aggiornato_il), { day: 'numeric', month: 'short' }) + ' alle ' + ora(C.aggiornato_il) : '') }), agg));
  if (C.scade_il && !scaduto()) main.append(el('details', { className: 'so-contr no', style: 'margin-bottom:14px' }, el('summary', { textContent: 'Provvisorio: scade il ' + leggibile(giorno(C.scade_il), { day: 'numeric', month: 'long' }) + ' alle ' + ora(C.scade_il) }), el('div', { style: 'padding-bottom:14px' }, modiCollega())));
  if (C.ultimo_errore) main.append(el('p', { className: 'so-avviso', textContent: C.ultimo_errore }));
  if (C.mancanti?.length) main.append(el('p', { className: 'so-avviso', textContent: 'Permessi mancanti: ' + C.mancanti.join(', ') }));
  if (!I) { main.append(vuoto('I numeri non si caricano.')); return; }
  const g = I.giorni30 || {};
  main.append(el('div', { className: 'so-tre so-tile quattro' }, [['Follower', I.account?.follower], ['Visualizzazioni', g.views], ['Persone raggiunte', g.reach], ['Interazioni', g.total_interactions]].map(([t, n]) => el('span', {}, el('b', { className: 'so-num', textContent: num(n ?? null) }), t))));
  main.append(el('p', { className: 'so-riga', style: 'margin-top:8px', textContent: 'Ultimi 30 giorni, pubblicità compresa. «Persone raggiunte» somma i giorni.' }));
  main.append(el('p', { className: 'so-riga', style: 'margin-top:4px', textContent: 'Facebook: i post escono sulla pagina Hypemove con la condivisione automatica di Instagram.' }));
  main.append(el('h2', { className: 'so-h2' }, 'Post per post'), el('div', { className: 'table-wrap' }, el('table', { className: 'so-tab' }, el('thead', {}, el('tr', {}, ['Post', 'Viste', 'Commenti', 'Condivisi', 'Salvati'].map((t) => el('th', { textContent: t })))), el('tbody', {}, I.media.map((m) => el('tr', {}, el('td', {}, el('a', { href: m.link && m.link.startsWith('https://') ? m.link : '#', target: '_blank', rel: 'noopener', textContent: (m.testo || 'Senza testo').slice(0, 46) }), el('small', { style: 'display:block;color:var(--muted)', textContent: m.quando ? leggibile(giorno(m.quando), { day: 'numeric', month: 'short', year: '2-digit' }) : '' })), ['views', 'comments', 'shares', 'saved'].map((k) => el('td', { textContent: num(m.numeri[k] ?? null) }))))))));
}

// Risposte automatiche, pagina per pagina: chi commenta «app» riceve in privato il link (edge social-risposte).
// Pagina italiana: hypemove.app/link?s=instagram_dm; pagina inglese: hypemove.app/en/link?s=ig_en_dm (social_instagram_dati.risposte).
function vMessaggi(main) {
  const R = S.ig?.risposte;
  if (!Array.isArray(R) || !R.length) { main.append(vuoto('I numeri non si caricano. Riapri la pagina.')); return; }
  for (const m of R) {
    const en = m.lingua === 'en';
    main.append(el('h2', { className: 'so-h2', style: 'margin-top:4px' }, (en ? 'Pagina inglese' : 'Pagina italiana') + ' · @' + m.username));
    main.append(el('p', { className: m.acceso ? 'so-riga' : 'so-avviso', textContent: m.acceso ? 'Accese' + (m.dal ? ' dal ' + dataBreve(m.dal) : '') + ': chi commenta «app» riceve ' + (en ? 'hypemove.app/en/link, in inglese,' : 'hypemove.app/link') + ' in privato entro un minuto.' : 'Spente: chi commenta «app» non riceve niente. Si accendono da Programma.' }));
    main.append(imbuto([['Commenti con «app»', m.commenti], ['Messaggi privati partiti', m.privati], ['Aprono il link', m.aperta], ['Toccano Android', m.android], ['Aprono l’app la prima volta', m.avvii]]));
    main.append(el('ul', { className: 'so-righe', style: 'margin-top:12px;margin-bottom:22px' }, [['Toccano iPhone', m.iphone], ['Risposte sotto al commento', m.risposte], ['Messaggi non riusciti', m.errori]].map(([t, n]) => el('li', {}, el('span', { textContent: t }), el('b', { textContent: num(n) })))));
    if (m.ultimo_errore) main.append(el('p', { className: 'so-avviso', style: 'margin:-10px 0 22px', textContent: 'Ultimo errore: ' + m.ultimo_errore }));
  }
  main.append(el('p', { className: 'so-riga', textContent: '«Aprono l’app la prima volta» si vede solo su Android. Robot tolti.' }));
}

// «+ Aggiungi» nel programma: scegli fra i post senza data, prima gli approvati
function scegli(g) {
  const l = S.posts.filter((p) => !p.publish_at && p.stato === 'approvato' && pronto(p));
  const presi = S.posts.filter((p) => p.publish_at && p.stato !== 'scartato' && giorno(p.publish_at) === g).map((p) => ora(p.publish_at));
  const h = presi.includes('12:30') ? '20:30' : '12:30';
  const via = () => { vel.remove(); document.body.style.overflow = ''; };
  const vel = el('div', { className: 'so-vel', on: { click: (e) => { if (e.target === vel) via(); } } }, el('div', { className: 'so-sch', style: 'display:block;padding:18px', role: 'dialog', aria: { modal: 'true', label: 'Scegli un post' } },
    el('div', { className: 'so-tit', style: 'margin-bottom:14px' }, el('h2', { textContent: leggibile(g) + ', ore ' + h }), el('button', { type: 'button', className: 'so-x', textContent: '✕', aria: { label: 'Chiudi' }, on: { click: via } })),
    l.length ? el('div', { className: 'so-grid' }, l.map((p) => el('article', { className: 'so-card' }, el('button', { type: 'button', className: 'so-pic', aria: { label: 'Metti ' + p.titolo }, on: { click: () => { via(); aggiorna(p.id, { publish_at: istante(g, h) }, 'Messo in programma'); } } }, p.media[0] ? el('img', { src: thumb(p.media[0]), alt: '', loading: 'lazy' }) : null), el('div', { className: 'so-cb' }, el('span', { className: 'so-st ' + p.stato, style: 'justify-self:start', textContent: STATI[p.stato] }), el('strong', { textContent: p.titolo }))))) : vuoto('Nessun post approvato senza data. Approvane qualcuno dalla pagina Post.')));
  document.body.style.overflow = 'hidden';
  document.body.append(vel);
}

// ── ingresso ──
function porta(msg) {
  const em = el('input', { type: 'email', className: 'so-in', placeholder: 'Email', autocomplete: 'username', required: true, aria: { label: 'Email' } }), pw = el('input', { type: 'password', className: 'so-in', placeholder: 'Password', autocomplete: 'current-password', required: true, aria: { label: 'Password' } });
  const out = el('p', { textContent: msg || 'Lo stesso accesso della pagina KPI.', role: 'status' });
  document.getElementById('app').replaceChildren(el('div', { className: 'so-gate' }, el('form', { on: { submit: async (e) => { e.preventDefault(); out.textContent = 'Entro…'; const { error } = await sb.auth.signInWithPassword({ email: em.value.trim(), password: pw.value }); if (error) { out.textContent = 'Email o password non corrette.'; return; } avvia(); } } }, el('h1', { textContent: 'Social' }), out, em, pw, el('button', { className: 'so-b pri', textContent: 'Entra' }))));
}
async function esci() { await sb.auth.signOut({ scope: 'local' }); Object.assign(S, { caricato: false, apri: null }); porta(); }
async function avvia() {
  const { data } = await sb.auth.getSession();
  if (!data.session) { porta(); return; }
  const { data: ok, error } = await sb.rpc('is_internal_operator');
  if (error) { document.getElementById('app').replaceChildren(el('div', { className: 'so-gate' }, el('div', { style: 'display:grid;gap:12px;text-align:center' }, el('p', { textContent: 'Non riesco a collegarmi.' }), bottone('Riprova', 'pri', avvia)))); return; }
  if (!ok) { porta('Questo account non è abilitato.'); return; }
  disegna();
  try { await carica(); disegna(); } catch (e) { console.error('social', e); document.querySelector('.so-main')?.replaceChildren(vuoto('Non si carica.'), bottone('Riprova', 'pri', avvia)); }
}
// Se nel frattempo è uscita una versione nuova della pagina la si ricarica: altrimenti un telefono con la
// scheda aperta da ore continua a usare quella vecchia. Mai mentre si scrive.
let versione = null;
async function nuovaVersione() {
  try {
    const r = await fetch('js/social.js', { method: 'HEAD', cache: 'no-store' }), v = r.ok ? r.headers.get('etag') : null;
    if (!v) return false;
    if (versione === null) { versione = v; return false; }
    return v !== versione;
  } catch (e) { return false; }
}
nuovaVersione();
// Una prova chiesta esce al giro del cron (ogni 5 minuti): finché c'è, la pagina si rilegge ogni minuto da sola.
setInterval(async () => { if (document.visibilityState !== 'visible' || !S.caricato || occupato || !S.posts.some((p) => prova(p) === 'in_corso') || /TEXTAREA|INPUT|SELECT/.test(document.activeElement?.tagName || '') || sporco()) return; try { await carica(); disegna(); } catch (e) { console.error('social', e); } }, 60000);
// Tornando sulla pagina si rileggono i dati, anche con una scheda aperta: chi scorre i post con ‹ › la tiene
// aperta per ore e altrimenti vedrebbe le immagini di prima. Mai mentre si scrive o con qualcosa di non salvato;
// la scheda si ridisegna da sola (disegna → scheda) e tiene il carosello se le immagini non sono cambiate.
document.addEventListener('visibilitychange', async () => { if (document.visibilityState !== 'visible' || !S.caricato || occupato || /TEXTAREA|INPUT|SELECT/.test(document.activeElement?.tagName || '') || sporco() || (!S.apri && document.querySelector('.so-vel'))) return; if (await nuovaVersione()) { location.reload(); return; } try { await carica(); disegna(); } catch (e) { console.error('social', e); } });
avvia();
