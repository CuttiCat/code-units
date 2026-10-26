/**
 * Upper bound on code units in one slice, and the default stream chunk.
 *
 * `String.fromCharCode` stops accepting arguments well below a megabyte.
 */
export const unitsPerChunk = 0x8000

/**
 * Checks that a stream chunk is within {@link unitsPerChunk}.
 *
 * @param size - Code units requested for one pull.
 * @throws {TypeError} When `size` is not a finite integer.
 * @throws {RangeError} When `size` is below 1 or greater than {@link unitsPerChunk}.
 */
export function assertUnitsPerChunk(size: number): void {
  if (!Number.isFinite(size)) {
    throw new TypeError("unitsPerChunk is not a finite number")
  }

  if (!Number.isInteger(size)) {
    throw new TypeError(`unitsPerChunk is not an integer: ${size}`)
  }

  if (size < 1) {
    throw new RangeError(`unitsPerChunk is not positive: ${size}`)
  }

  if (size > unitsPerChunk) {
    throw new RangeError(`unitsPerChunk ${size} is longer than ${unitsPerChunk}`)
  }
}
