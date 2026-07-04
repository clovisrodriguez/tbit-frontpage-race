// Reto 2 bonus dinámico: cuenta chats nuevos del agente TBIT desde el inicio del evento
// y recompra el píxel (71,49) con el label actualizado. Uso: bun _pixel-vivo-update.ts [--dry]
import mongoose from 'mongoose';
const BASE = 'https://www.frontpage.sh';
const X = 71, Y = 49, MINT = '3EDCB4';
const AGENT = '66a54f2f2281f02197cb21bd';
const EVENT_START = new Date('2026-07-04T21:00:00Z'); // 16:00 -05
const MAX_PRICE_USD = 0.35; // freno de presupuesto
const WA = 'https://wa.me/573104654664?text=' + encodeURIComponent('Hola! Vengo del pixel de frontpage.sh 👋');

const uri = (await Bun.file('.env').text())
  .split('\n').find(l => l.startsWith('MONGODB_URI='))!.slice('MONGODB_URI='.length);
await mongoose.connect(uri, { dbName: 'main', serverSelectionTimeoutMS: 5000 });
const count = await mongoose.connection.db.collection('activities').countDocuments({
  agent_id: new mongoose.Types.ObjectId(AGENT),
  created_at: { $gte: EVENT_START },
});
await mongoose.disconnect();

const cur = await (await fetch(`${BASE}/api/million/pixel?x=${X}&y=${Y}`)).json();
console.log(`chats desde 4pm: ${count} | pixel: timesBought=${cur.timesBought} next=$${cur.nextPriceUsd} label="${cur.label}"`);

const label = `💬 Píxel vivo: responde WhatsApp con IA TBIT — ${count} chats desde las 4pm`;
if (cur.label?.includes(`${count} chats`)) { console.log('sin cambios, no recompro'); process.exit(0); }
if (Number(cur.nextPriceUsd) > MAX_PRICE_USD) { console.error('⚠️ precio excede freno, no recompro'); process.exit(1); }
if (process.argv.includes('--dry')) { console.log(`DRY: label="${label}"`); process.exit(0); }

const qr = await fetch(`${BASE}/api/million/quote`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ pixels: [{ x: X, y: Y, rgb: MINT }], url: WA, label }),
});
const q = await qr.json();
if (!qr.ok) { console.error('QUOTE ERROR', JSON.stringify(q)); process.exit(1); }
const proc = Bun.spawnSync(['npx', '-y', 'mppx', `${BASE}/api/million/buy`, '-J',
  JSON.stringify({ quoteId: q.quoteId, email: 'clovis@t-bit.io' }), '--network', 'mainnet', '-s']);
console.log(proc.stdout.toString() || proc.stderr.toString());
console.log(`✅ label actualizado: "${label}" ($${q.totalUsd})`);
