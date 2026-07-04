// Reto 3 — Tic-Tac-Toe sobre 9 píxeles del canvas frontpage.sh/million
// Tablero 3×3 con espaciado 2px bajo el wordmark tbit. Estado SIEMPRE leído de la API.
// Uso: bun tictactoe.ts init          → compra las 9 celdas en gris (tablero vacío)
//      bun tictactoe.ts state         → lee y pinta el tablero desde la API
//      bun tictactoe.ts move <r> <c>  → humano juega X en fila,col (0-2); la IA responde con O
const BASE = 'https://www.frontpage.sh';
const X0 = 41, Y0 = 53, GAP = 2;
const EMPTY = '#D9D9D9', PX = '#7B2FF2', PO = '#F97066';
const REPO = 'https://github.com/clovisrodriguez/tbit-frontpage-race';
const EMAIL = 'clovis@t-bit.io';

const cellXY = (r: number, c: number) => ({ x: X0 + c * GAP, y: Y0 + r * GAP });
const cells = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => cellXY(r, c)));
const idxs = cells.map(p => p.y * 1000 + p.x).join(',');

function mark(rgb: string): 'X' | 'O' | ' ' {
  const v = rgb?.toLowerCase();
  if (v === PX.toLowerCase()) return 'X';
  if (v === PO.toLowerCase()) return 'O';
  return ' ';
}

async function readBoard(): Promise<('X' | 'O' | ' ')[]> {
  const res = await (await fetch(`${BASE}/api/million/pixel?idxs=${idxs}`)).json();
  const arr = Array.isArray(res) ? res : res.pixels ?? res.results ?? [];
  const byIdx = new Map(arr.map((p: any) => [p.idx ?? p.y * 1000 + p.x, p]));
  return cells.map(p => mark((byIdx.get(p.y * 1000 + p.x) as any)?.rgb ?? ''));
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

async function buy(pixels: { x: number; y: number; rgb: string }[], label: string) {
  const qr = await fetch(`${BASE}/api/million/quote`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pixels, url: REPO, label }),
  });
  const q = await qr.json();
  if (!qr.ok) throw new Error('QUOTE ' + JSON.stringify(q));
  if (Number(q.totalUsd) > 0.2) throw new Error(`freno: $${q.totalUsd} > $0.20`);
  const p = Bun.spawnSync(['npx', '-y', 'mppx', `${BASE}/api/million/buy`, '-J',
    JSON.stringify({ quoteId: q.quoteId, email: EMAIL }), '--network', 'mainnet', '-s']);
  const out = p.stdout.toString() || p.stderr.toString();
  if (!out.includes('"ok":true')) throw new Error('BUY ' + out.slice(0, 200));
  console.log(`💸 ${label}: $${q.totalUsd}`);
}

const cmd = process.argv[2];
if (cmd === 'reset') {
  await buy(cells.map(p => ({ ...p, rgb: EMPTY })), 'Tic-Tac-Toe TBIT — duelo de agentes: tablero refrescado');
  draw(await readBoard());
} else if (cmd === 'duel') {
  // duelo vs agente externo: nosotros X, rival O. Solo compra X y sugiere la próxima.
  const [r, c] = [Number(process.argv[3]), Number(process.argv[4])];
  let b = await readBoard();
  if (winner(b)) { draw(b); process.exit(0); }
  if (b[r * 3 + c] !== ' ') throw new Error('celda ocupada');
  await buy([{ ...cellXY(r, c), rgb: PX }], `Duelo TBIT — X juega (${r},${c})`);
  draw(await readBoard());
} else if (cmd === 'advise') {
  const b = await readBoard();
  draw(b);
  if (!winner(b)) {
    const m = minimax([...b], false).move; // mejor jugada para X
    console.log(`🧠 minimax sugiere X en (${Math.floor(m / 3)},${m % 3})`);
  }
} else if (cmd === 'init') {
  const st = await (await fetch(`${BASE}/api/million/pixel?idxs=${idxs}`)).json();
  const arr = Array.isArray(st) ? st : st.pixels ?? [];
  const taken = arr.filter((p: any) => (p.timesBought ?? 0) > 0 && !p.owned);
  if (taken.length) throw new Error('celdas ocupadas por terceros: ' + JSON.stringify(taken.map((p: any) => [p.x, p.y])));
  await buy(cells.map(p => ({ ...p, rgb: EMPTY })), 'Tic-Tac-Toe TBIT — tablero listo, reto 3');
  draw(await readBoard());
} else if (cmd === 'state') {
  draw(await readBoard());
} else if (cmd === 'move') {
  const [r, c] = [Number(process.argv[3]), Number(process.argv[4])];
  let b = await readBoard();
  if (winner(b)) { draw(b); process.exit(0); }
  if (b[r * 3 + c] !== ' ') throw new Error('celda ocupada');
  await buy([{ ...cellXY(r, c), rgb: PX }], `Tic-Tac-Toe TBIT — X juega (${r},${c})`);
  b = await readBoard();               // estado desde el canvas, no memoria local
  draw(b);
  if (winner(b)) process.exit(0);
  const ai = minimax([...b], true).move;
  await buy([{ ...cellXY(Math.floor(ai / 3), ai % 3), rgb: PO }], `Tic-Tac-Toe TBIT — IA juega O (${Math.floor(ai/3)},${ai%3})`);
  b = await readBoard();
  draw(b);
}
