/**
 * The 3D view's on-screen rect without a layout read per call (UI projects several world points a frame, between its own
 * DOM writes: each getBoundingClientRect there forced a fresh layout).
 *
 * Kept until something can have moved it: window or visual viewport resize or scroll, rotation, fullscreen, the canvas's
 * own size, a class or style change on the body, #app or the canvas, or `invalidate()`. The rect includes transforms, and
 * a menu scales the view behind it (theme.css body.u-menu .t74-view, eased over .28 s), so while a menu is up or anything
 * is animating on the canvas it is read live, as before.
 */
export interface ViewRect { get(): { left: number; top: number; width: number; height: number }; invalidate(): void }
export function viewRect(view: HTMLElement): ViewRect {
  let kept: DOMRect | null = null;
  const invalidate = () => { kept = null; };
  const on = { capture: true, passive: true } as const;
  for (const e of ['resize', 'scroll', 'orientationchange'] as const) window.addEventListener(e, invalidate, on);
  document.addEventListener('fullscreenchange', invalidate, on);
  for (const e of ['resize', 'scroll'] as const) window.visualViewport?.addEventListener(e, invalidate);
  new ResizeObserver(invalidate).observe(view);
  const mo = new MutationObserver(invalidate);
  for (const el of [document.documentElement, document.body, view.parentElement, view]) if (el) mo.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
  return {
    invalidate,
    get() {
      const menu = document.body.classList.contains('u-menu'); // (asked each call: the observer reports after this task)
      if (kept && !menu) return kept;
      const r = view.getBoundingClientRect();
      // getAnimations is read after the rect: that read is what starts the transition when the menu has just closed
      kept = !menu && r.width > 0 && view.getAnimations?.().length === 0 ? r : null;
      return r;
    },
  };
}
