import { LEAF_FRACTION } from './albumDepth.js'

/**
 * Offset that puts the leaf block's OUTER FACES either side of the album's
 * origin. Half the block's extent is the outermost leaf's own thickness, so
 * centring on the nominal depth leaves the boards proud at one end and short
 * at the other.
 *
 * It lives here, rather than inline in the component, so the tests measure the
 * placement the scene actually uses. How the rest of the book is put together
 * is in lib/bookShape.js.
 */
export const blockCentre = (depth, pageDepth) => depth / 2 - (pageDepth * LEAF_FRACTION) / 2
