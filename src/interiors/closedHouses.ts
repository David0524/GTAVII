/**
 * Plain map houses (no exteriors front yet) whose street floor has no room behind it, for whoever draws that floor (engine; oversight, 31 Dec): no stocked window may
 * stand there. Pure data, by house id. Sources: SHOPS_1974.md on claude/building-research-74-west and blocks 858 to 867 on claude/building-research-74, which rest
 * mostly on the city's photographs of the 1980s. Where a unit of the index is open (flag 16 not set) its bay stays open: 1169, 4934 and 4941 have rooms on other sides.
 */
/** no shops: a plain or stone street floor with grilled or curtained windows (Lancaster Hotel, a dwelling, a house front with wooden doors, a base with loading bays) */
export const NO_SHOP: readonly number[] = [5025, 5027, 5029, 5033, 5707, 2157, 5587, 4941];
/** garages: one wide vehicle door */
export const GARAGE: readonly number[] = [201, 290, 529];
/** had shops, or nobody knows: gates down, dark behind, until a front with doors is drawn. 1169, 3081, 4808, 4818, 619, 3518, 3856 and 3845 had shops */
export const CLOSED: readonly number[] = [4377, 4934, 5185, 5219, 1169, 3081, 4808, 4818, 619, 3518, 3856, 3845];
