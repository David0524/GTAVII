/** Narrative's plain neighborhood shops (content/signs_garment.json, `repeat: true`, 9f1689f3f): they stand between the named ones and may stand twice, but at
 *  least three blocks apart (NEVERMIND PAWNBROKER hangs at 486 Eighth, exteriors 2's, where a pawnshop is proven) and never twice on one avenue. Each hangs only over goods of its own trade (interiors' kinds, bayFloors.ts); 0 is a shop of
 *  no particular kind. [front, words, kinds, look] */
export type Beat = 'side' | '6' | '7' | '8' | '9';
export const NEIGHBORS: [Beat, string, number[], number][] = [
  ['side', 'CUPPA & CRUST', [6], 1], ['side', 'NINE STOOLS LUNCH', [6, 8], 2], ['side', 'MARGIN STATIONERS', [0], 3], ['side', 'INSEAM TAILOR', [17], 4], ['side', 'ZIP IT AGAIN · REPAIRS', [17], 5], ['side', 'SPROCKETMAN PARTS', [0, 21], 0], ['side', 'EYE OF THE NEEDLE', [0], 1],
  ['side', 'DULL & DURABLE · LINENS', [5], 3], ['side', 'DOUBLE TIME MESSENGERS', [0], 4], ['side', 'SMUDGE & CO. PRINTERS', [0], 3], ['side', 'SECOND KEY LOCKSMITH', [21], 0], ['side', 'LAST & TONGUE · SHOES', [16], 1], ['side', 'THE CROOKED HEM · BAR', [1], 2], ['side', "MULHOOLIHAN'S BAR", [1], 1], ['side', 'HOTEL OVERNIGHT · ROOMS', [13], 4],
  ['8', 'BOTTOM SHELF LIQUORS', [11], 0], ['8', "TWO SLICE SAL'S PIZZA", [8, 7], 2], ['8', 'SURPLUS OF SURPLUS', [5, 0], 1], ['8', 'STRAPPED LUGGAGE', [0], 3], ['8', 'LOBBY CARD LARRY', [0], 5], ['8', 'CUP & COMPLAINT · COFFEE', [6], 4], ['8', 'THE HEAVY HAND · BAR', [1], 2],
  ['7', 'THRIFTWOOD SAVINGS', [0], 1], ['7', "LAPEL & NEPHEW · MEN'S", [5], 0], ['7', 'TIPPED BRIM MILLINERY', [0, 5], 5], ['7', 'RUN STOPPER HOSIERY', [5, 0], 3], ['7', 'THE STEAM TABLE', [8], 2], ['7', 'PAGE MISSING BOOKS', [12, 0], 1], ['7', 'NOT HERE TRAVEL', [0], 4], ['7', 'SECOND LOOK OPTICIANS', [0], 3],
  ['6', 'FERN & FROND · PLANTS', [9], 1], ['6', 'FRILL SEEKER TRIMMINGS', [0], 5], ['6', 'STEADY WORK AGENCY', [0], 3], ['6', 'JOY BUZZARD NOVELTIES', [0], 2], ['6', 'EGGS ANY WAY · LUNCH', [6, 8], 4],
  ['9', 'SPIN & SIT LAUNDROMAT', [10], 4], ['9', 'LA BUENA HORA GROCERY', [4], 2], ['9', 'THIRD THUMB HARDWARE', [21], 0], ['9', "MIND THE EARS BARBERS", [2], 3], ['9', 'SAN OLVIDO SOCIAL CLUB', [0], 1],
];
