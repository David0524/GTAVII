/**
 * Grade the live world behind a big-moment card (GTA VI holds its outcome type over the frame, graded down): a CSS
 * filter on the game's canvas (the biggest on the page), so it costs nothing and can't fight the post pipeline.
 * The cinematics' black-and-white film uses the same trick. null restores the frame.
 */
const GRADES = { done: 'saturate(.45) brightness(.66) contrast(1.06)', failed: 'saturate(.12) brightness(.5) contrast(1.1)', reel: 'saturate(.2) brightness(.42) contrast(1.08)' } as const;
export type WorldGrade = keyof typeof GRADES;
export function gradeWorld(g: WorldGrade | null) {
  // the game's canvas when it fills the screen; the lab's picture backdrop otherwise
  const big = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
  const cv = big && big.clientWidth * big.clientHeight > innerWidth * innerHeight * 0.4 ? big : document.getElementById('backdrop');
  if (!cv) return;
  cv.style.transition = 'filter .45s ease-out';
  cv.style.filter = g ? GRADES[g] : '';
  // the HUD and the touch controls step aside while a card holds the frame (GTA clears the screen for its big moments)
  document.body.classList.toggle('u-outcome', !!g && g !== 'reel');
}
