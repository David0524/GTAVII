/**
 * One queue for every studio thumbnail that borrows the game's renderer (oversight 9.3): engine's itemThumb and
 * vehicles' car thumbnails (host.carThumb). Each render sets the renderer's target and clear colour, draws, and puts
 * them back before it awaits its readback (fb6a9888, vehicles 4bbceff2); the queue keeps an item and a car from ever
 * interleaving on top of that. A failed thumbnail does not stall the ones behind it.
 */
let queue: Promise<unknown> = Promise.resolve();
export function thumbQueue<T>(run: () => Promise<T>): Promise<T> {
  const next = queue.catch(() => undefined).then(run);
  queue = next;
  return next;
}
