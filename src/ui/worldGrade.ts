/**
 * Grade the live world behind a big-moment card (GTA VI holds its outcome type over the frame, graded down): a CSS
 * filter on the game's canvas (the biggest on the page), so it costs nothing and can't fight the post pipeline.
 * The cinematics' black-and-white film uses the same trick. null restores the frame.
 */
const GRADES = { done: 'saturate(.45) brightness(.66) contrast(1.06)', failed: 'saturate(.12) brightness(.5) contrast(1.1)', reel: 'saturate(.2) brightness(.42) contrast(1.08)' } as const;
export type WorldGrade = keyof typeof GRADES;
export function gradeWorld(g: WorldGrade | null) {
  const cv = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
  if (!cv) return;
  cv.style.transition = 'filter .45s ease-out';
  cv.style.filter = g ? GRADES[g] : '';
}
