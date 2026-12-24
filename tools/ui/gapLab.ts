/** "Later that week": the offer after a passed job, the caption on the black, and that confirm alone keeps him where he is. */
import { capture, type Shot } from './shots'; type P = import('playwright').Page;
const offer = async (p: P) => { await p.waitForFunction("(document.querySelector('.u-gap .ts-hero')?.getBoundingClientRect().width ?? 0) > 0", null, { timeout: 40_000 }); await p.waitForTimeout(500); };
const q = 'screen=hud&mission=pass&gap=5', out: string[] = [], gone = "window.__UI.host.gapState === null";
const S = (name: string, act: Shot['act'], sizes: Shot['sizes'] = ['phone', 'hd']): Shot => ({ name, q, sizes, act });
await capture([S('gap_offer', offer),
  S('gap_black', async (p) => { await offer(p); await p.locator('.u-gap .ts-btns .u-btn').first().click(); await p.waitForTimeout(2300); out.push(`go: ${await p.evaluate(gone)}`); }),
  S('gap_stay', async (p) => { await offer(p); await p.keyboard.press('Enter', { delay: 120 }); await p.waitForTimeout(1200); out.push(`enter: ${await p.evaluate(gone)}`); await p.waitForTimeout(6000); out.push(`asked again: ${await p.evaluate("(document.querySelector('.u-gap .ts-hero')?.getBoundingClientRect().width ?? 0) > 0")}`); }, ['hd'])] as never);
console.log(out.join(' | '));
