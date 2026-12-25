/**
 * What a lead owns, between gameplay's books and UI's screens: businesses, homes, cars, the two car dealers, the record page. Gameplay keeps the
 * rules and counts in cents; the screens read dollars. Nothing here decides a price.
 */
import type { Gameplay } from '../gameplay';
import type { UiAction, ActionResult, BusinessView, CarModelRef, CarView, CompletionRow, HomeView, LotView, StatRow } from '../shared/uiHost';
import { HOME_UPGRADES } from '../gameplay';
import { SHOWROOM, POUND_FEE, POUND_DAY, type Listing } from '../gameplay/cars/ownership';
import { MODEL_BY_ID } from '../vehicles/models';
import { resolve } from '../vehicles/registry';

export const DEALERS = { galloway: 'cars.galloway', parkLane: 'cars.park_lane_motors' } as const;
/** the dealers' hours, minutes of the day */
export const DEALER_HOURS: [number, number] = [9 * 60, 21 * 60];

const usd = (cents: number) => Math.ceil(cents / 100), $ = (cents: number) => `$${usd(cents).toLocaleString('en-US')}`;
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
/** gameplay's color words, as paint */
const PAINT: Record<string, number> = { tan: 0xb39a72, green: 0x3f5a3c, maroon: 0x5b1f26, cream: 0xe4d9ba, brown: 0x5a4030, white: 0xe8e6de, 'harvest gold': 0xc9962f, avocado: 0x6b7038, 'powder blue': 0x9fb8cc, black: 0x141414 };
const CLASS: Record<string, string> = { sedan: 'Full-size sedan', compact: 'Compact', wagon: 'Station wagon', hardtop: 'Two-door hardtop', taxi: 'Ex-cab', box_truck: 'Box truck', step_van: 'Step van', coupe: 'Two-door hardtop', luxury: 'Luxury sedan' };
const MODEL: Record<string, string> = { coupe: 'tiverton', luxury: 'promenade' };
const BLOCK: Record<string, string> = { 'block.eighth': 'Eighth Avenue', 'block.ninth': 'Ninth Avenue', 'block.deuce': 'W 42nd St', 'block.garment': 'The Garment District', 'block.penn': 'By Penn Station', 'block.midtown': 'Off Broadway' };
const TIER: Record<string, string> = { starter: 'Small business', mid: 'Going concern', big: 'Property' };
const HOME: Record<string, [string, string]> = { ac: ['Window air conditioner', 'You sleep well through the heat'], safe: ['Wall safe', 'Money at home stays at home'], lock: ['Deadbolt and chain', 'Fewer break-ins'] };
const STAT: [string, string, (s: Record<string, number>) => string][] = [
  ['On the street', 'Walked', (s) => `${(s.distanceOnFoot / 1609).toFixed(1)} mi`], ['On the street', 'Driven', (s) => `${(s.distanceDriven / 1609).toFixed(1)} mi`], ['On the street', 'Phone calls', (s) => `${s.phoneCalls}`], ['On the street', 'Nights slept', (s) => `${s.nightsSlept}`],
  ['Trouble', 'Chases shaken off', (s) => `${s.chasesEscaped}`], ['Trouble', 'Times arrested', (s) => `${s.timesArrested}`], ['Trouble', 'Fights won', (s) => `${s.knockouts}`], ['Trouble', 'Shots fired', (s) => `${s.shotsFired}`], ['Trouble', 'Cars stolen', (s) => `${s.carsStolen}`],
  ['Money', 'Earned', (s) => $(s.moneyEarned)], ['Money', 'Spent', (s) => $(s.moneySpent)], ['Money', 'Cops squared', (s) => $(s.bribeCents)],
];

/** The body for a car of gameplay's: always the same one for the same car, painted as near to its color word as the maker's cards go. */
export function carModel(id: string, vclass: string, colour: string): Required<Pick<CarModelRef, 'id'>> & { variant: number } {
  const want = PAINT[colour] ?? PAINT.tan, d = (hex: string) => { const c = parseInt(hex.slice(1), 16); return [16, 8, 0].reduce((s, b) => s + (((c >> b) & 255) - ((want >> b) & 255)) ** 2, 0); };
  const h = hash(id) % 5000, cls = vclass === 'coupe' ? 'hardtop' : vclass === 'luxury' ? 'sedan' : vclass;
  let best = { id: '', variant: h }, bd = Infinity;
  for (let k = 0; k < 48; k++) { const r = resolve(cls as never, h + k); if (MODEL[vclass] && r.modelId !== MODEL[vclass]) continue; if (best.id && r.modelId !== best.id) continue; const e = d(r.paint); if (e < bd || !best.id) { bd = e; best = { id: r.modelId, variant: h + k }; } }
  return best;
}
/** year and miles of a used car: of a piece with its shape, and the same whenever one looks */
const past = (id: string, condition: number) => { const h = hash(`${id}.past`), year = condition >= 1 ? 1974 : 1973 - Math.round((1 - condition) * 7 + (h % 3)); return { year, mileage: condition >= 1 ? 9 : Math.round(((1974 - year) * (8200 + (h % 5000))) / 100) * 100 }; };
const modelName = (id: string) => MODEL_BY_ID.get(id)?.displayName ?? 'Automobile';

export interface BookDeps {
  g: () => Gameplay | null; lead: () => string;
  /** a home's name and address by lead (content/homes.json) */ homes: { lead: string; name: string; address: string }[];
  /** the nearest corner */ corner: (x: number, z: number) => string;
  /** where a dealer's door is: a bought car waits there */ dealer: (id: string) => { x: number; z: number } | null;
  minutes: () => number; say: (text: string) => void;
}

export class OwnersBook {
  constructor(private d: BookDeps) {}

  businesses(): BusinessView[] {
    const P = this.d.g()?.economy.property; if (!P) return [];
    return [...P.defs.values()].filter((d) => P.owned.has(d.id) || !d.lead || d.lead === this.d.lead()).map((d) => {
      const o = P.owned.get(d.id), net = o ? P.netWeekly(d.id) : d.weeklyBase * P.trafficOf(d.block) - d.wages - d.pad;
      return { id: d.id, name: d.name, kind: TIER[d.tier] ?? 'Business', address: BLOCK[d.block] ?? '', owner: (o?.owner ?? null) as never, price: o ? undefined : usd(d.price), weeklyIncome: Math.round(net / 100), trend: o ? [0, 0, 0, 0, 0, 0, 0, Math.round(net / 100)] : [],
        staff: Math.round(d.wages / 30000), upgrades: d.upgrades.map((u) => ({ id: u.id, name: u.label, cost: usd(u.price), owned: !!o?.upgrades.includes(u.id), effect: u.bonus > 0 ? `${u.visible[0].toUpperCase()}${u.visible.slice(1)}; about ${Math.round(u.bonus * 100)}% more trade` : 'Fewer break-ins' })),
        trouble: [], ledger: o ? [{ week: 'this week', gross: Math.round(P.grossWeekly(d.id) / 100), payroll: Math.round(d.wages / 100), pad: Math.round(d.pad / 100), net: Math.round(net / 100) }] : [] };
    });
  }
  /** The week's end: each till goes to its owner. (Gameplay fills the tills and leaves them standing.) */
  payday() {
    const G = this.d.g(); if (!G) return;
    const got = new Map<string, number>();
    for (const o of G.economy.property.owned.values()) { const c = G.economy.property.collect(o.def); if (c > 0) got.set(o.owner, (got.get(o.owner) ?? 0) + c); }
    for (const [who, c] of got) { G.inv.addMoney(who, c, 'till'); if (who === this.d.lead()) this.d.say(`The week's take: ${$(c)}`); }
  }

  homes(): HomeView[] {
    const G = this.d.g(); if (!G) return [];
    return this.d.homes.map((h) => { const own = G.inv.ensure(h.lead).home; return { id: `home.${h.lead}`, lead: h.lead as never, name: h.name, address: h.address, upgrades: Object.entries(HOME_UPGRADES).map(([id, c]) => ({ id, name: HOME[id]?.[0] ?? id, cost: usd(c), owned: own.has(id as never), effect: HOME[id]?.[1] ?? '' })) }; });
  }

  cars(): CarView[] {
    const G = this.d.g(); if (!G) return [];
    const day = G.clock.clock.day, W = G.ownership;
    return [...W.owned.values()].filter((o) => o.owner === this.d.lead()).flatMap((o) => {
      const c = G.cars.cars.get(o.car); if (!c) return [];
      const m = carModel(o.car, c.vclass, c.colour), owed = W.owed(o), pound = o.parked === 'pound';
      return [{ id: o.car, name: modelName(m.id), ...past(o.car, c.condition), colour: cap(c.colour), plate: G.cars.plate(o.car), condition: c.condition,
        where: { kind: o.parked, x: c.x, z: c.z, label: pound ? 'The city pound' : this.d.corner(c.x, c.z) },
        tickets: o.tickets && !pound ? [{ id: 'all', amount: usd(owed), reason: o.tickets === 1 ? 'Parking summons' : `${o.tickets} parking summonses`, date: '' }] : [],
        booted: o.booted, towed: pound ? { pound: 'City pound', fee: usd(POUND_FEE + POUND_DAY * Math.max(0, day - o.impoundedDay) + owed) } : undefined, trunk: [...c.trunk.keys()].map((i) => G.reg.items.get(i)?.name ?? i), model: { id: m.id, variant: m.variant } }];
    });
  }

  lot(id: string): LotView | null {
    const G = this.d.g(); if (!G) return null;
    const W = G.ownership; W.restockWeek(Math.floor(G.clock.clock.day / 7));
    if (id === DEALERS.galloway) return { id, name: 'Galloway Auto Exchange', kind: 'lot', salesman: 'Dutch Galloway', patter: 'Look all you like. Kick a tire. Every one of them starts, and I was here when they did.',
      cars: W.lot.map((l) => { const m = carModel(`car_${l.id}`, l.vclass, l.colour); return { id: l.id, name: modelName(m.id), ...past(`car_${l.id}`, l.condition), colour: cap(l.colour), cls: CLASS[l.vclass] ?? 'Car', trim: MODEL_BY_ID.get(m.id)?.cls === 'taxi' ? 'Meter taken out' : 'As it stands', condition: l.condition, asking: usd(l.ask), model: { id: m.id, variant: m.variant } }; }) };
    // (the limousine has no body to drive yet: vehicles)
    if (id === DEALERS.parkLane) return { id, name: 'Park Lane Motors', kind: 'showroom', salesman: 'The salesman', patter: 'Good day. The price is the price; the coffee is free.',
      cars: SHOWROOM.filter((s) => MODEL[s.vclass]).map((s) => { const m = carModel(s.model, s.vclass, 'black'); return { id: s.model, name: modelName(m.id), ...past(s.model, 1), colour: 'Black', cls: CLASS[s.vclass], trim: 'New for 1974', condition: 1, asking: usd(s.price), model: { id: m.id, variant: m.variant } }; }) };
    return null;
  }
  open() { const m = this.d.minutes(); return m >= DEALER_HOURS[0] && m < DEALER_HOURS[1]; }

  /** null: not an action of this book */
  act(a: UiAction): ActionResult | null {
    const G = this.d.g(), lead = this.d.lead(); if (!G) return null;
    const money = G.inv.ensure(lead).money, short: ActionResult = { ok: false, text: "You don't have it on you" };
    switch (a.kind) {
      case 'buyBusiness': { const d = G.economy.property.defs.get(a.id); if (!d) return { ok: false, text: 'Not for sale' }; if (money < d.price) return short; return G.economy.buyBusiness(lead, a.id) ? { ok: true, text: `Yours: ${d.name}` } : { ok: false, text: 'Not for sale' }; }
      case 'upgrade': { const u = G.economy.property.defs.get(a.business)?.upgrades.find((x) => x.id === a.upgrade); if (!u) return { ok: false, text: 'Not possible' }; if (money < u.price) return short; return G.economy.buyUpgrade(lead, a.business, a.upgrade) ? { ok: true, text: `Done: ${u.label}` } : { ok: false, text: 'Not possible' }; }
      case 'homeUpgrade': { const c = HOME_UPGRADES[a.upgrade]; if (c === undefined || a.home !== `home.${lead}`) return { ok: false, text: 'Not your place' }; if (money < c) return { ok: false, text: 'Cash up front, he says.' }; return G.buyHomeUpgrade(a.upgrade as never) ? { ok: true, text: 'He puts it in tonight.' } : { ok: false, text: 'Already got that.' }; }
      case 'payTicket': { const o = G.ownership.owned.get(a.car); if (o && money < G.ownership.owed(o)) return short; return G.ownership.payTickets(lead, a.car) ? { ok: true, text: 'Paid. You are square with the city.' } : { ok: false, text: 'Nothing to pay' }; }
      case 'payPound': return G.ownership.release(lead, a.car, G.clock.clock.day) ? { ok: true, text: 'They let it go. It stands where it was taken.' } : short;
      case 'haggle': {
        if (a.lot === DEALERS.parkLane) return { ok: false, text: 'We do not haggle here.' };
        const l = this.listing(a.car); if (!l || l.patience <= 0) return { ok: false, text: 'We are done talking about that one.' };
        const cents = Math.round(a.offer * 100);
        if (cents >= l.floor) return { ok: true, accepted: true, text: "All right. You're robbing me, but all right." }; // (gameplay's offer() would take the money on the spot: the screen asks once more)
        const r = G.ownership.offer(lead, a.car, cents);
        return r.result === 'counter' ? { ok: true, counter: usd(r.ask!), text: `I can't. ${$(r.ask!)}, and that's my rent.` } : { ok: false, text: 'No. We are done talking about that one.' };
      }
      case 'buyCar': {
        const at = this.d.dealer(a.lot); let car: string | null | undefined, cents = Math.round(a.price * 100);
        if (a.lot === DEALERS.parkLane) { cents = SHOWROOM.find((s) => s.model === a.car)?.price ?? Infinity; if (money < cents) return short; car = G.ownership.buyNew(lead, a.car); }
        else { const l = this.listing(a.car); if (!l || cents < l.floor) return { ok: false, text: 'Not at that price.' }; if (money < cents) return short; car = G.ownership.offer(lead, a.car, cents).car; }
        const rec = car ? G.cars.cars.get(car) : null; if (!rec) return { ok: false, text: 'Not possible' };
        if (at) { rec.x = at.x; rec.z = at.z; }
        return { ok: true, text: "It's yours. It stands outside, keys in your hand." };
      }
      default: return null;
    }
  }
  private listing(id: string): Listing | undefined { const W = this.d.g()?.ownership; return W?.lot.find((l) => l.id === id); }

  completion(missions: { done: number; total: number }): CompletionRow[] {
    const G = this.d.g(); if (!G) return [];
    return [{ group: 'The story', label: 'Jobs done', ...missions }, { group: 'The city', label: 'Places discovered', done: 0, total: 1 }, ...G.stats.checklist().map((c) => ({ group: 'Things to try', label: c.label, done: c.done ? 1 : 0, total: 1 }))];
  }
  stats(): StatRow[] { const t = this.d.g()?.stats.totals() as Record<string, number> | undefined; return t ? STAT.map(([group, label, f]) => ({ group, label, value: f(t) })) : []; }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
