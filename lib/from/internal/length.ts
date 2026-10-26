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
