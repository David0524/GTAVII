/**
 * What a thing on a counter looks like: one picture per kind, all taken in the same studio. Food is food's
 * (public/food/items, claude/food-74 tools/food/items.py), the rest ours (public/ui/goods, tools/ui/goods.py). Shops name
 * many goods in words only ("potato knish 40¢"), so the match goes by words, id and name together; the first line that fits
 * wins. Nothing fits: null, and the screen shows the street's own model of it (guns, tools) or no picture at all, never a parcel.
 * Loaded when a screen shows it, not before.
 */
const FOOD = 'food/items/', GOODS = 'ui/goods/';
/** [words, picture]. Add food's lines above the dashes, ours below. */
export const PICTURES: [RegExp, string][] = [
  [/grilled cheese/, `${FOOD}grilled_cheese`], [/ham on rye/, `${FOOD}ham_rye`], [/ham on a roll/, `${FOOD}ham_roll`], [/cruller/, `${FOOD}cruller`], [/doughnut/, `${FOOD}doughnut`], [/potato salad/, `${FOOD}potato_salad`], [/pickled egg/, `${FOOD}pickled_egg`], [/cold noodles/, `${FOOD}cold_noodles`],
  [/beef soup/, `${FOOD}beef_soup`], [/mung bean/, `${FOOD}mung_pancake`], [/barley tea/, `${FOOD}barley_tea`],
  [/kraut/, `${FOOD}frank_kraut`], [/hot dog|frank\b|franks\b|red hot/, `${FOOD}hot_dog`], [/pretzel/, `${FOOD}pretzel`], [/knish/, `${FOOD}knish`], [/pizza|slice, plain|plain slice/, `${FOOD}pizza_slice`],
  [/egg cream/, `${FOOD}egg_cream`], [/bialy/, `${FOOD}bialy`], [/buttered roll/, `${FOOD}buttered_roll`], [/souvlaki/, `${FOOD}souvlaki`], [/meatball/, `${FOOD}hero_meatball`], [/salami|hero\b/, `${FOOD}hero_salami`], [/pastelillo/, `${FOOD}pastelillos`],
  [/cheesecake/, `${FOOD}cheesecake`], [/pickles?$|dill pickle|half sour/, `${FOOD}pickles`], [/ice pop/, `${FOOD}ice_pop`], [/reuben/, `${FOOD}reuben`], [/pastrami/, `${FOOD}pastrami`], [/tuna/, `${FOOD}tuna`], [/porterhouse/, `${FOOD}porterhouse`],
  [/short ribs/, `${FOOD}hanyang`], [/diner meal|blue.?plate|eggs, toast|home fries/, `${FOOD}diner_meal`], [/coffee.*(to go|cart|paper|regular)|coffee (cart|van)/, `${FOOD}coffee_paper`], [/\bcoffee\b/, `${FOOD}coffee`], [/\bpie\b/, `${FOOD}pie`],
  // ---
  [/street map|\bmap\b/, `${GOODS}street_map`], [/newspaper|daily ticker|racing form/, `${GOODS}newspaper`], [/magazine/, `${GOODS}magazine`], [/cigarettes?\b/, `${GOODS}cigarettes`], [/pipe tobacco/, `${GOODS}pipe_tobacco`], [/\bcigar\b/, `${GOODS}cigar`],
  [/candy|chocolate bar/, `${GOODS}candy_bar`], [/gum\b/, `${GOODS}chewing_gum`], [/mints?\b/, `${GOODS}mints`], [/peanuts?\b/, `${GOODS}peanuts`], [/chips\b/, `${GOODS}chips`], [/popcorn/, `${GOODS}popcorn`], [/orange drink/, `${GOODS}orange_drink`], [/\bsoda\b|\bcola\b/, `${GOODS}soda`],
  [/subway token/, `${GOODS}subway_token`], [/aspirin/, `${GOODS}aspirin`], [/first aid/, `${GOODS}first_aid`], [/film pack|instant film/, `${GOODS}film_pack`], [/batter(y|ies)\b/, `${GOODS}batteries`], [/flashlight/, `${GOODS}flashlight`], [/\bfan\b/, `${GOODS}fan`],
  [/candles?\b/, `${GOODS}candles`], [/bolt cutters?/, `${GOODS}bolt_cutters`], [/crowbar|pry bar/, `${GOODS}crowbar`], [/tire iron/, `${GOODS}tire_iron`], [/sunglasses/, `${GOODS}sunglasses`], [/\bammo\b|cartridges/, `${GOODS}ammo`],
  [/pint of/, `${GOODS}pint`], [/bottle of wine|\bwine\b/, `${GOODS}wine`], [/bottle of (rye|whiskey|bourbon|scotch)/, `${GOODS}rye`], [/highball/, `${GOODS}highball`], [/whiskey|bourbon|\brye, shot/, `${GOODS}whiskey`], [/\bbeer\b/, `${GOODS}beer`],
  [/\broses?\b/, `${GOODS}roses`], [/dais(y|ies)/, `${GOODS}daisies`], [/carnation/, `${GOODS}carnation`], [/ice block|^item ice\b/, `${GOODS}ice`],
];
export function goodsPicture(id: string, name = ''): string | null {
  const s = `${id} ${name}`.toLowerCase().replace(/[._-]+/g, ' ').replace(/\s+/g, ' ');
  return PICTURES.find(([w]) => w.test(s))?.[1] ?? null;
}
