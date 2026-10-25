/**
 * Turns UTF-16 code units back into bytes.
 *
 * @param value - Packed string.
 * @param length - How many bytes to keep. Defaults to `value.length * 2`. A shorter length drops
 * the trailing zero that an odd input added.
 * @returns Two bytes per code unit, low byte first, cut to `length`.
 * @throws {TypeError} When `length` is not a finite integer.
 * @throws {RangeError} When `length` is negative or greater than `value.length * 2`.
 */
export function fromCodeUnits(value: string, length = value.length * 2): Uint8Array<ArrayBuffer> {
  // Validation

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

  // Decoding

  const bytes = new Uint8Array(length)
  const units = Math.floor(length / 2)

  for (let i = 0; i < units; i++) {
    const code = value.charCodeAt(i)

    bytes[i * 2] = code & 0xff
    bytes[i * 2 + 1] = code >>> 8
  }

  if (length % 2 !== 0) {
    bytes[length - 1] = value.charCodeAt(units) & 0xff
  }

  return bytes
}
