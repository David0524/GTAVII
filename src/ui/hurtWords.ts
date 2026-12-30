/** Why health went down, when nobody fought him (first-hour playthrough: 48 points lost on the first walk up Broadway, and nothing said that it was the cars). */
export function hurtBy(type: string | undefined, inCar: boolean): string | undefined {
  return type === 'impact' ? (inCar ? 'Crash' : 'Hit by a car') : type === 'fall' ? 'A bad fall' : type === 'fire' ? 'Burned' : type === 'explosion' ? 'Caught in the blast' : undefined;
}
