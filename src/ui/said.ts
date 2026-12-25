/**
 * Gameplay answers a refusal with a word of its own ("no_money"); the player hears a sentence. Everything a screen
 * shows from an action's `text` goes through here: sentences pass, code words are put into plain ones, and a code word
 * nobody wrote a line for reads "Not now." (and says so in the console), never as itself.
 */
export const LINES: Record<string, string> = {
  no_money: 'You\'re short. Come back with the money.', no_permit: 'Not without a permit, friend. Centre Street, then come back.',
  no_stock: 'Fresh out. Try tomorrow.', not_stocked: 'Don\'t carry it.', closed: 'We\'re closed.', full: 'You can\'t carry any more.', locked: 'That one\'s not for sale.',
  not_buying: 'I don\'t buy that.', not_owned: 'You haven\'t got one.', bad_qty: 'Not that many.', unknown: 'Don\'t know it.', not_possible: 'Can\'t be done.',
  no_fit: 'Nothing in your size.', doesnt_fit: 'Nothing in your size.', no_colour: 'Not in that color.', not_here: 'Not here.', owned_already: 'You own one already.', ordered: 'It\'s ordered.', owned: 'It\'s yours.',
  installed: 'Done.', installed_already: 'She\'s got one already.', not_yours: 'That one isn\'t yours.', not_open: 'Not open yet.', cant_buy: 'It\'s not for sale.', cant_rent: 'It\'s not for rent.', moved: 'It\'s yours.', too_much_stash: 'Too much to move at once.',
  applied: 'Forms, prints, a photograph. They\'ll write.', pending: 'They have your papers. They\'ll write.', held: 'You have one already.', none: 'Not today.', refused: 'They turned you down.',
};
const CODE = /^[a-z][a-zA-Z0-9]*(_[a-zA-Z0-9]+)*$/; // one bare word or words_like_this: no sentence starts small and stands alone
export function said(text: string): string;
export function said(text: string | undefined | null): string | undefined;
export function said(text: string | undefined | null): string | undefined {
  if (text === undefined || text === null) return undefined; if (!CODE.test(text)) return text;
  const line = LINES[text.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)]; if (!line) console.warn(`[ui] no line for "${text}"`);
  return line ?? 'Not now.';
}
