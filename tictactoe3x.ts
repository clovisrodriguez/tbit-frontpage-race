// Tic-Tac-Toe HD — tablero 11×11 px: celdas 3×3 + rejilla 1px, en (41,60)–(51,70)
// Estado = color del PIXEL CENTRAL de cada celda. Jugada = comprar el bloque 3×3 completo.
// Uso: bun tictactoe3x.ts migrate   → compra rejilla + posición migrada del tablero chico
//      bun tictactoe3x.ts state | advise | duel <r> <c>
const BASE = 'https://www.frontpage.sh';
const BX = 41, BY = 60, CELL = 3, STEP = 4;
const EMPTY_CANVAS = null; // celda vacía = pixel virgen (sin comprar)
const PX = '#7B2FF2', PO = '#F97066', GRIDC = '#7B2FF2';
const REPO = 'https://github.com/clovisrodriguez/tbit-frontpage-race';
const EMAIL = 'clovis@t-bit.io';

const blockPixels = (r: number, c: number, rgb: string) => {
  const out: { x: number; y: number; rgb: string }[] = [];
  for (let dy = 0; dy < CELL; dy++) for (let dx = 0; dx < CELL; dx++)
    out.push({ x: BX + c * STEP + dx, y: BY + r * STEP + dy, rgb });
  return out;
};
const center = (r: number, c: number) => ({ x: BX + c * STEP + 1, y: BY + r * STEP + 1 });
const centers = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => center(r, c)));
const idxs = centers.map(p => p.y * 1000 + p.x).join(',');

function mark(rgb?: string): 'X' | 'O' | ' ' {
  const v = rgb?.toLowerCase();
  if (v === PX.toLowerCase()) return 'X';
  if (v === PO.toLowerCase()) return 'O';
  return ' ';
}
async function readBoard(): Promise<('X' | 'O' | ' ')[]> {
  const res = await (await fetch(`${BASE}/api/million/pixel?idxs=${idxs}`)).json();
  const arr = Array.isArray(res) ? res : res.pixels ?? [];
  const byIdx = new Map(arr.map((p: any) => [p.idx ?? p.y * 1000 + p.x, p]));
  return centers.map(p => {
    const doc: any = byIdx.get(p.y * 1000 + p.x);
    return mark(doc && (doc.timesBought ?? 0) > 0 ? doc.rgb : undefined);
  });
}
function winner(b: string[]): string | null {
  const L = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a, m, z] of L) if (b[a] !== ' ' && b[a] === b[m] && b[m] === b[z]) return b[a];
  return b.every(v => v !== ' ') ? 'empate' : null;
}
function minimax(b: string[], isO: boolean): { score: number; move: number } {
  const w = winner(b);
  if (w === 'O') return { score: 1, move: -1 };
  if (w === 'X') return { score: -1, move: -1 };
  if (w === 'empate') return { score: 0, move: -1 };
  let best = { score: isO ? -2 : 2, move: -1 };
  for (let i = 0; i < 9; i++) if (b[i] === ' ') {
    b[i] = isO ? 'O' : 'X';
    const s = minimax(b, !isO).score;
    b[i] = ' ';
    if (isO ? s > best.score : s < best.score) best = { score: s, move: i };
  }
  return best;
}
function draw(b: string[]) {
  console.log('   0   1   2');
  for (let r = 0; r < 3; r++) console.log(`${r}  ${b[r*3]} | ${b[r*3+1]} | ${b[r*3+2]}`);
  const w = winner(b);
  if (w) console.log(w === 'empate' ? '🤝 EMPATE' : `🏆 GANA ${w}`);
}
async function buy(pixels: { x: number; y: number; rgb: string }[], label: string, maxUsd = 0.15) {
  const qr = await fetch(`${BASE}/api/million/quote`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pixels, url: REPO, label }),
  });
  const q = await qr.json();
  if (!qr.ok) throw new Error('QUOTE ' + JSON.stringify(q));
  if (Number(q.totalUsd) > maxUsd) throw new Error(`freno: $${q.totalUsd} > $${maxUsd}`);
  const p = Bun.spawnSync(['npx', '-y', 'mppx', `${BASE}/api/million/buy`, '-J',
    JSON.stringify({ quoteId: q.quoteId, email: EMAIL }), '--network', 'mainnet', '-s']);
  const out = p.stdout.toString() || p.stderr.toString();
  if (!out.includes('"ok":true')) throw new Error('BUY ' + out.slice(0, 200));
  console.log(`💸 ${label}: $${q.totalUsd}`);
}

const cmd = process.argv[2];
if (cmd === 'regrid') {
  const NEWGRID = '#444444';
  const px: { x: number; y: number; rgb: string }[] = [];
  for (let y = BY; y <= BY + 10; y++) { px.push({ x: BX + 3, y, rgb: NEWGRID }, { x: BX + 7, y, rgb: NEWGRID }); }
  for (let x = BX; x <= BX + 10; x++) if (x !== BX + 3 && x !== BX + 7) { px.push({ x, y: BY + 3, rgb: NEWGRID }, { x, y: BY + 7, rgb: NEWGRID }); }
  await buy(px, 'Duelo TBIT HD — rejilla gris', 0.45);
  console.log('rejilla actualizada a', NEWGRID);
} else if (cmd === 'migrate') {
  // rejilla: 2 líneas verticales + 2 horizontales
  const px: { x: number; y: number; rgb: string }[] = [];
  for (let y = BY; y <= BY + 10; y++) { px.push({ x: BX + 3, y, rgb: GRIDC }, { x: BX + 7, y, rgb: GRIDC }); }
  for (let x = BX; x <= BX + 10; x++) if (x !== BX + 3 && x !== BX + 7) { px.push({ x, y: BY + 3, rgb: GRIDC }, { x, y: BY + 7, rgb: GRIDC }); }
  // posición migrada del tablero chico: O(0,2) X(1,1) X(1,2) O(2,2)
  px.push(...blockPixels(0, 2, PO), ...blockPixels(1, 1, PX), ...blockPixels(1, 2, PX), ...blockPixels(2, 2, PO));
  await buy(px, 'Duelo TBIT HD — tablero 11x11, posicion migrada', 0.45);
  draw(await readBoard());
} else if (cmd === 'state') {
  draw(await readBoard());
} else if (cmd === 'advise') {
  const b = await readBoard();
  draw(b);
  if (!winner(b)) {
    const m = minimax([...b], false).move;
    console.log(`🧠 minimax sugiere X en (${Math.floor(m / 3)},${m % 3})`);
  }
} else if (cmd === 'duel') {
  const [r, c] = [Number(process.argv[3]), Number(process.argv[4])];
  let b = await readBoard();
  if (winner(b)) { draw(b); process.exit(0); }
  if (b[r * 3 + c] !== ' ') throw new Error('celda ocupada');
  await buy(blockPixels(r, c, PX), `Duelo TBIT HD — X juega (${r},${c})`);
  draw(await readBoard());
}
