/**
 * The device-loss card (oversight 9.3). When the GPU goes (iOS backgrounding, a driver reset, a lost WebGL context or
 * WebGPU device), the world can't be drawn again in this page. The game saves at once, before anyone taps (iOS may
 * kill the tab next), and a period card on black says so in plain words. A tap anywhere, or any key or pad button,
 * reloads; the title then continues the save it just wrote, so the player picks up where they were.
 * It is plain DOM above everything (the veil included) and needs nothing from the input stack, which may be dead too.
 */
import type { UiHost } from '../../shared/uiHost';

export const RESUME_KEY = 't74.resumeAfterGraphicsLost';

export function pictureOut(host: UiHost, toastSaved: (label: string) => void = () => {}) {
  let shown = false;
  const show = async (info?: { reason?: string; saved?: string | null }) => {
    if (shown) return; shown = true;
    const el = document.createElement('div'); el.className = 't74-picout'; el.setAttribute('role', 'alertdialog');
    el.innerHTML = `<div class="po-card"><i class="po-rule"></i><b class="po-head">The picture went out.</b>`
      + `<span class="po-line">${document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Press any key'} to pick up where you left off.</span><span class="po-saved">Saving…</span></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    const saved = el.querySelector<HTMLElement>('.po-saved')!;
    let ok = false;
    if (info && 'saved' in info) ok = !!info.saved; // engine's event: it already saved (or the player had no control)
    else try { const m = await host.saves?.autosave(`graphics-lost${info?.reason ? `: ${info.reason}` : ''}`); ok = !!m; if (m) toastSaved(m.label); }
    catch (e) { console.warn('graphics lost: the save failed', e); }
    saved.textContent = ok ? 'Saved.' : 'You’ll pick up from your last save.';
    el.classList.add('ready');
    const go = () => { try { sessionStorage.setItem(RESUME_KEY, '1'); } catch { /* private mode: the title still offers Continue */ } location.reload(); };
    el.addEventListener('pointerup', go, { once: true });
    window.addEventListener('keydown', go, { once: true });
    const pad = () => { if ([...(navigator.getGamepads?.() ?? [])].some((g) => g?.buttons.some((b) => b.pressed))) go(); else requestAnimationFrame(pad); };
    requestAnimationFrame(pad);
  };
  host.on('graphicsLost', (e) => void show(e)); // engine 6965c77b
  host.onGraphicsLost?.((info) => void show(info)); // the hook form, if a host offers it
  return { show };
}

/** True once, on the load right after the card: the title goes straight to Continue. */
export function resumeAfterGraphicsLost(): boolean {
  try { if (sessionStorage.getItem(RESUME_KEY)) { sessionStorage.removeItem(RESUME_KEY); return true; } } catch { /* no storage */ }
  return false;
}
