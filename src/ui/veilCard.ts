/**
 * The period card's rule (New Game, a load): what the solid bar shows. Engine's castReady progress can sit just under 1
 * for a long time (live 3a883d02: 0.9999 for minutes while warm passes ran), and a bar parked at the end reads as frozen.
 * Until the cast is ready the bar stops at 96 %; ready fills it. Under it a compositor-only creep (gta.css .vl-rule b)
 * keeps the rule moving even when the main thread is busy, so the card never looks hung.
 */
export const CARD_BAR_MAX = 0.96;
export function cardBar(progress: number | undefined, ready: boolean): number {
  if (ready) return 1;
  const p = Number.isFinite(progress) ? (progress as number) : 0;
  return Math.max(0.04, Math.min(CARD_BAR_MAX, p));
}
