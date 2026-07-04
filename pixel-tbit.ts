// Reto 1 — "tbit" pixel art en frontpage.sh/million
// Uso: bun pixel-tbit.ts preview   → busca zona virgen, muestra ASCII + costo
//      bun pixel-tbit.ts quote     → pide quote real, imprime quoteId + totalUsd + previewUrl

const BASE = 'https://www.frontpage.sh';
const PURPLE = '#7B2FF2';
const MINT = '#3EDCB4';
const SCALE = 2;
const URL_ = 'https://tbit.app';
const LABEL = 'TBIT — Agentes IA para tu negocio en WhatsApp';

// fuente 3x5, '.' vacío, '#' morado, 'm' mint
const GLYPHS: Record<string, string[]> = {
  t: ['.#.', '###', '.#.', '.#.', '.##'],
  b: ['#..', '#..', '###', '#.#', '###'],
  i: ['.m.', '...', '.#.', '.#.', '.#.'],
};

function buildWord(word: string) {
  const rows = 5;
  const cells: { dx: number; dy: number; rgb: string }[] = [];
  let xOff = 0;
  for (const ch of word) {
    const g = GLYPHS[ch];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < g[r].length; c++) {
        const v = g[r][c];
        if (v === '.') continue;
        const rgb = v === 'm' ? MINT : PURPLE;
        for (let sy = 0; sy < SCALE; sy++)
          for (let sx = 0; sx < SCALE; sx++)
            cells.push({ dx: (xOff + c) * SCALE + sx, dy: r * SCALE + sy, rgb });
      }
    xOff += g[0].length + 1;
  }
  const w = (xOff - 1) * SCALE;
  const h = rows * SCALE;
  return { cells, w, h };
}

async function findVirginRect(w: number, h: number, margin = 2) {
  const res = await fetch(`${BASE}/api/million/grid`);
  const grid = await res.json();
  const sold = new Set<number>(grid.pixels.map((p: any) => p.y * 1000 + p.x));
  console.log(`sold total: ${grid.sold}`);
  // barrer candidatos en zona alta-izquierda visible, luego donde sea
  for (let y = 40; y < 960; y += 7) {
    for (let x = 40; x < 960 - w; x += 11) {
      let free = true;
      outer: for (let yy = y - margin; yy < y + h + margin; yy++)
        for (let xx = x - margin; xx < x + w + margin; xx++)
          if (sold.has(yy * 1000 + xx)) { free = false; break outer; }
      if (free) return { x, y };
    }
  }
  throw new Error('no virgin rect found');
}

const { cells, w, h } = buildWord('tbit');
const origin = await findVirginRect(w, h);
const pixels = cells.map(c => ({ x: origin.x + c.dx, y: origin.y + c.dy, rgb: c.rgb }));

// preview ASCII
const map = new Map(cells.map(c => [`${c.dx},${c.dy}`, c.rgb]));
for (let y = 0; y < h; y++) {
  let line = '';
  for (let x = 0; x < w; x++) {
    const v = map.get(`${x},${y}`);
    line += v === MINT ? 'm' : v === PURPLE ? '█' : '·';
  }
  console.log(line);
}
console.log(`\norigin: (${origin.x},${origin.y})  size: ${w}x${h}  pixels: ${pixels.length}  est: $${(pixels.length * 0.005).toFixed(3)}`);

if (process.argv[2] === 'quote') {
  const res = await fetch(`${BASE}/api/million/quote`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pixels, url: URL_, label: LABEL }),
  });
  const q = await res.json();
  if (!res.ok) { console.error('QUOTE ERROR', res.status, JSON.stringify(q)); process.exit(1); }
  const virgin = q.pixels.every((p: any) => p.timesBought === 0);
  console.log(`\nquoteId: ${q.quoteId}\ntotalUsd: $${q.totalUsd}  count: ${q.count}  all-virgin: ${virgin}`);
  console.log(`expiresAt: ${new Date(q.expiresAt * (q.expiresAt > 2e10 ? 1 : 1000)).toISOString()}`);
  console.log(`previewUrl: ${q.previewUrl}`);
  if (Number(q.totalUsd) > 1) { console.error('⚠️ SOBRE PRESUPUESTO — NO COMPRAR'); process.exit(1); }
  console.log(`\nBUY CMD:\nnpx -y mppx ${BASE}/api/million/buy -J '${JSON.stringify({ quoteId: q.quoteId, email: 'clovis@t-bit.io' })}' --network mainnet`);
}
