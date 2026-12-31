/**
 * The Line: everything that may be changed without reading the code (docs/ui/design/README.md). One line runs through the whole game;
 * every screen is another pose of it. Sizes are design units: a 1920th of the width or a 1080th of the height, whichever is less.
 */
export const LOOK = {
  /** the line has the lead's color; the subtitles use the same three */
  lead: { teddy: '#ffbe14', delphine: '#ff8d86', nick: '#6fb7e8' } as Record<string, string>,
  /** money is taxi yellow for everybody: the other two get lost against a noon sky */
  money: '#ffbe14',
  /** the police, with stripes and square stops: never by color alone */
  police: '#e8331c',
  cream: '#fff1d8', ink: '#14100a',
  /** width of the line in menus */
  width: 44,
  /** seconds from one pose to the next; 0 would cut */
  travel: 0.62,
  /** how far the change runs along the line, instead of everywhere at once (0..1) */
  wave: 0.4,
  /** the disc that sits on the chosen stop: outer, inner, and the small stops */
  disc: 36, hole: 19, stop: 10,
  /** spring of the disc: stiffness, damping */
  spring: [620, 34] as [number, number],
};
export function leadColor(lead: string): string { return LOOK.lead[Object.keys(LOOK.lead).find((k) => lead.includes(k)) ?? 'teddy']; }
/** quick away, a touch past, then still */
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 4) * (1 + 2.2 * t));
