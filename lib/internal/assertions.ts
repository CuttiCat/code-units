import { maxUnitsPerChunk } from "../constants.js"

/**
 * Checks that a stream chunk is within {@link maxUnitsPerChunk}.
 *
 * @param size - Code units requested for one pull.
 * @throws {TypeError} When `size` is not a finite integer.
 * @throws {RangeError} When `size` is below 1 or greater than {@link maxUnitsPerChunk}.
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

  if (size > maxUnitsPerChunk) {
    throw new RangeError(`unitsPerChunk ${size} is longer than ${maxUnitsPerChunk}`)
  }
}

/**
 * Checks that `length` counts bytes stored in `value`.
 *
 * @param value - Packed string.
 * @param length - How many bytes to keep.
 * @throws {TypeError} When `length` is not a finite integer.
 * @throws {RangeError} When `length` is negative or greater than `value.length * 2`.
 */
export function assertCodeUnitLength(value: string, length: number): void {
  const maxLength = value.length * 2

  if (!Number.isFinite(length)) {
    throw new TypeError("length is not a finite number")
  }

  if (!Number.isInteger(length)) {
    throw new TypeError(`length is not an integer: ${length}`)
  }

  if (length < 0) {
    throw new RangeError(`length is negative: ${length}`)
  }

  if (length > maxLength) {
    throw new RangeError(`Code unit length ${length} is longer than ${maxLength} bytes`)
  }
}
