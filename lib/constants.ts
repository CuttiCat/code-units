/**
 * Upper bound on code units in one slice, and the default stream chunk.
 *
 * `String.fromCharCode` stops accepting arguments well below a megabyte.
 */
export const maxUnitsPerChunk = 0x8000
