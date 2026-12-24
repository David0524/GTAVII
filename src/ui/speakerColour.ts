/**
 * One colour per speaker for subtitles (GTA V gives each protagonist a colour; the user asked for the speaker's name in
 * their colour before the line). The three leads are fixed and readable on a dark street; everyone else gets a stable
 * colour from a small palette by name, so Mayhew is always the same green and Hollis always the same lilac.
 */
const LEADS: Record<string, string> = { teddy: '#e6b85c', delphine: '#ec7a66', nick: '#86aee0' };
const PALETTE = ['#9fd08c', '#d3a6e6', '#7fd3c9', '#e8d07a', '#ef9f6e', '#a8b6f2', '#eaa2b8', '#bcd97c', '#8fc6ea', '#d8b48c'];
const OVERRIDE: Record<string, string> = { radio: '#9fb4c8', 'nyc radio': '#9fb4c8', dispatch: '#9fb4c8', 'precinct radio': '#9fb4c8' };

export function speakerColour(speaker: string): string {
  const s = speaker.trim().toLowerCase().replace(/^char\./, '').replace(/[_\s]+/g, ' ');
  if (!s) return '#ffffff';
  if (OVERRIDE[s]) return OVERRIDE[s];
  const first = s.split(' ')[0];
  if (LEADS[first]) return LEADS[first];
  let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0;
  return PALETTE[Math.abs(h) % PALETTE.length];
}
