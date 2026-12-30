/** The bit parts: men narrative describes only as an archetype, whose random build came out as a shopper with a handbag. Small cast sheets of our own. */
const man = (id: string, age: number, skinHex: string, hair: string, hairHex: string, wardrobe: string) => ({ id, name: id, gender: 'male', age, appearance: { skinHex, skinTone: '', hair, hairHex, wardrobeByAct: { act1: wardrobe } } });
const woman = (id: string, age: number, skinHex: string, hair: string, hairHex: string, wardrobe: string) => ({ ...man(id, age, skinHex, hair, hairHex, wardrobe), gender: 'female' });
export const EXTRAS = [
  woman('npc.club_member:0', 34, '#8A5A3C', 'Black afro', '#1C1814', 'Rust turtleneck, tan trousers'),
  woman('npc.club_member:1', 29, '#D2A183', 'Long brown hair', '#4A3626', 'Green blouse, denim skirt'),
  woman('npc.club_member:3', 52, '#6E4A34', 'Gray hair', '#8A857C', 'Navy blouse, charcoal skirt, cardigan'),
  woman('npc.club_member:4', 26, '#B98A67', 'Black curly hair', '#1C1814', 'Yellow blouse, brown skirt'),
  woman('npc.club_member:5', 38, '#D8B496', 'Short red hair', '#7A3A22', 'Brown turtleneck, denim skirt'),
  woman('npc.club_member:6', 45, '#5C3D2C', 'Short black hair', '#1C1814', 'White blouse, tan skirt'),
  woman('npc.club_member:7', 31, '#C99A78', 'Long black hair', '#1C1814', 'Rust blouse, charcoal trousers'),
  woman('npc.club_member:2', 41, '#C99A78', 'Short black hair', '#1C1814', 'Cream blouse, brown trousers, cardigan'),
  man('npc.ice_house_worker:0', 44, '#8A5A3C', 'Short black hair', '#1C1814', 'White undershirt, brown trousers, black rubber apron, flat cap'),
  man('npc.ice_house_worker:1', 31, '#C99A78', 'Short brown hair', '#4A3626', 'Blue work shirt with rolled sleeves, tan trousers'),
  man('npc.prentiss_mover:0', 36, '#D2A183', 'Short brown hair', '#5A4430', 'Tan work shirt with rolled sleeves, brown trousers'),
  man('npc.park_sleeper:0', 58, '#B98A67', 'Gray hair', '#8A857C', 'Brown suit jacket, white undershirt, charcoal trousers'),
  man('npc.park_sleeper:1', 47, '#8A5A3C', 'Short black hair', '#1C1814', 'Olive work jacket, tan trousers, flat cap'),
  man('npc.ball_fan:0', 52, '#D2A183', 'Gray hair', '#8A857C', 'White short-sleeved shirt, charcoal trousers'),
  man('npc.ball_fan:1', 38, '#8A5A3C', 'Short black hair', '#1C1814', 'Yellow knit shirt, brown trousers'),
  man('npc.prentiss_mover:1', 29, '#B98A67', 'Black curly hair', '#1C1814', 'Green work shirt with rolled sleeves, charcoal trousers'),
];
/** the nth part of that kind in a scene */
export const partOf = (cast: string, taken: Iterable<string>) => { const kind = EXTRAS.filter((e) => e.id.startsWith(`${cast}:`)), t = new Set(taken); return kind.find((e) => !t.has(e.id))?.id ?? kind[0]?.id; };
/** the nth man of that kind outside the films, in a fight or a scene: the same people (M2's movers were two others once the fight began). Null: nobody in particular */
export const partAt = (cast: string, n: number): string | null => { const kind = EXTRAS.filter((e) => e.id.startsWith(`${cast}:`)); return kind.length ? kind[n % kind.length].id : null; };
