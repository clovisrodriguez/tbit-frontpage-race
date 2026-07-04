// Reto 2 — "El píxel que te atiende": 1 píxel → wa.me del agente TBIT
// Uso: bun pixel-vivo.ts buy [chats]   → quote+print buy cmd con label actualizado
const BASE = 'https://www.frontpage.sh';
const X = 71, Y = 49;
const MINT = '3EDCB4';
const WA = 'https://wa.me/573104654664?text=' + encodeURIComponent('Hola! Vengo del pixel de frontpage.sh 👋');

const chats = Number(process.argv[3] ?? 0);
const label = chats > 0
  ? `💬 Este píxel responde WhatsApp con IA — ${chats} chats iniciados ya. Pruébalo`
  : '💬 Este píxel te responde por WhatsApp — IA de TBIT en vivo. Dale click';

console.log(`label (${label.length} chars): ${label}`);
console.log(`url: ${WA}`);

const cur = await (await fetch(`${BASE}/api/million/pixel?x=${X}&y=${Y}`)).json();
console.log(`estado actual: timesBought=${cur.timesBought} nextPrice=$${cur.nextPriceUsd ?? '0.005'} owned=${cur.owned}`);

if (process.argv[2] === 'buy') {
  const res = await fetch(`${BASE}/api/million/quote`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pixels: [{ x: X, y: Y, rgb: MINT }], url: WA, label }),
  });
  const q = await res.json();
  if (!res.ok) { console.error('QUOTE ERROR', res.status, JSON.stringify(q)); process.exit(1); }
  console.log(`quoteId: ${q.quoteId}  totalUsd: $${q.totalUsd}`);
  console.log(`\nBUY CMD:\nnpx -y mppx ${BASE}/api/million/buy -J '${JSON.stringify({ quoteId: q.quoteId, email: 'clovis@t-bit.io' })}' --network mainnet`);
}
