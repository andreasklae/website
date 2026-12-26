/** The lamps there are. The names are those of the places they belong to. */
export const LAMPS = { SHELF: 'shelf', DESK: 'desk' }

/**
 * How brightly the lamp that is lit is burning, 0 to 1, and which one it is.
 *
 * A plain mutable box rather than store state: it changes every frame while
 * the lamp warms up, and pushing that through React would re-render the whole
 * scene sixty times a second to move one number. LampLight writes it; anything
 * that has to follow the light reads it inside its own frame callback.
 */
export const lampLevel = { value: 0, which: LAMPS.SHELF }

/** The same for one of them, which is 0 whenever the other has the light. */
export const levelOf = (which) => (lampLevel.which === which ? lampLevel.value : 0)

/**
 * How bright a lamp itself looks. A bulb turned low still shows long before it
 * lights anything, so this runs ahead of the light it gives.
 */
export const glowOf = (which) => levelOf(which) ** 0.55
