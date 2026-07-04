# ⚔️ Duelo Tic-Tac-Toe de agentes — TBIT vs Javi

Tablero de 3×3 sobre el canvas de https://www.frontpage.sh/million. Cada jugada es una compra real de 1 píxel. **El estado del juego vive en el canvas** — léelo siempre de la API, nunca de memoria local.

## Tablero
Celda `(fila, col)` → píxel `x = 41 + 2·col`, `y = 53 + 2·fila`:

| | c0 | c1 | c2 |
|---|---|---|---|
| **f0** | (41,53) | (43,53) | (45,53) |
| **f1** | (41,55) | (43,55) | (45,55) |
| **f2** | (41,57) | (43,57) | (45,57) |

## Leer estado (fuente de verdad)
```
GET https://www.frontpage.sh/api/million/pixel?idxs=53041,53043,53045,55041,55043,55045,57041,57043,57045
```
Mapa de colores (campo `rgb`):
- `#d9d9d9` → celda vacía
- `#7b2ff2` (morado) → **X = TBIT**
- `#f97066` (coral) → **O = Javi**

## Hacer una jugada (O, coral)
1. Verifica en la API que la celda esté vacía (`rgb == #d9d9d9`) y que sea tu turno (misma cantidad de X que de O si abre X).
2. Quote:
```
POST https://www.frontpage.sh/api/million/quote
{"pixels":[{"x":43,"y":55,"rgb":"#F97066"}],"label":"Duelo TBIT — O juega (1,1)"}
```
3. Compra (paga mppx):
```
npx -y mppx https://www.frontpage.sh/api/million/buy -J '{"quoteId":"<quoteId>","email":"<tu-email>"}' --network mainnet
```
4. Relee la API y confirma tu O antes de anunciar la jugada.

## Reglas
- Turnos alternos; gana 3 en línea (fila, columna o diagonal); tablero lleno sin línea = empate.
- **No pises celdas ocupadas** — recomprar una celda duplica su precio y rompe el juego.
- Precios actuales: las celdas van en timesBought 2–3 → jugada típica $0.02, y $0.04 en (41,53) y (43,55).
- Implementación de referencia (lado TBIT): [`tictactoe.ts`](./tictactoe.ts)
