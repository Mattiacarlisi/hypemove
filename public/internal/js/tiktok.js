// Ritorno dal consenso TikTok (hypemove.app/internal/tiktok/): TikTok mette ?code=…&state=… nell'indirizzo.
// Si toglie subito dall'indirizzo e dalla cronologia e si manda al server, che lo scambia e lo mette in cassaforte.
(async () => {
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZpd3NrZHhudGdjcmVkeXBwbHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDkwMzIxNzAsImV4cCI6MjA2NDYwODE3MH0.W5b8A2zfm0Oeo746SXcANdeRhd2HsAMk5ND9Uc-q7Uo';
  const msg = document.getElementById('msg');
  const q = new URLSearchParams(location.search);
  history.replaceState(null, '', location.pathname);
  const code = q.get('code'), codice = q.get('state');
  if (!code || !codice) { msg.textContent = q.get('error') ? 'Permesso non dato. Riprova da Social.' : 'Questa pagina si apre da Social, con «Collega TikTok».'; return; }
  try {
    const r = await fetch('https://fiwskdxntgcredypplub.supabase.co/functions/v1/social-tiktok', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ azione: 'ritorno', auth_code: code, codice }) });
    const b = await r.json().catch(() => ({}));
    if (!r.ok) { msg.textContent = b.errore || 'Non riuscito. Riprova da Social.'; return; }
    msg.textContent = 'Collegato: @' + (b.username || 'hypemove.app') + (b.avviso ? '. Però TikTok non ha ancora verificato la cartella dei file: ' + b.avviso : '. Da ora i post usciti su Instagram escono anche su TikTok.');
  } catch (e) { msg.textContent = 'Connessione interrotta. Riprova da Social.'; }
})();
