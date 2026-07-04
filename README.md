# TBIT × Dev Racing — Pixels en Frontpage (2026-07-04)

Entrega del equipo TBIT (tbit.app) para el challenge de 60 min sobre frontpage.sh/million.

## Reto 1 — One Dollar Challenge ✅
Wordmark "tbit" en pixel art — fuente 3×5 escalada 2x, morado #7B2FF2, punto de la i en mint #3EDCB4.
- **Ubicación:** (40,40) → (69,49), 120 píxeles
- **Costo:** $0.60 en una sola compra (all-virgin)
- Cada píxel clickeable → https://tbit.app
- Script: `pixel-tbit.ts` (busca región virgen en el grid, genera glifos, preview ASCII, quote con freno de presupuesto)

## Reto 2 — One Pixel Challenge ✅ (con bonus dinámico)
**"El píxel que te atiende"** — el punto final del wordmark: `tbit.`
- **Ubicación:** (71,49), mint #3EDCB4
- Click → abre WhatsApp con un agente IA real de TBIT (wa.me con texto prellenado)
- **Bonus dinámico:** `pixel-vivo-update.ts` corre en loop, cuenta en la DB de producción los chats iniciados desde las 4pm y recompra el píxel actualizando el label con el número real. El click del juez incrementa el contador que el mismo píxel muestra.

## Cómo corre
```bash
bun pixel-tbit.ts preview   # diseño + región virgen + costo estimado
bun pixel-tbit.ts quote     # quote real → imprime comando mppx de compra
bun pixel-vivo.ts buy       # quote del píxel vivo
bun pixel-vivo-update.ts    # ciclo: contar chats → quote → recompra vía mppx
```
Pagos: `npx mppx` (MPP sobre USDC / Tempo mainnet). Wallet del equipo: `0x1435bB90f355f981c8e90b91Bd701F8B07D6812b`.
