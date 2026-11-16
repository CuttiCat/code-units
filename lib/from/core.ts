import { assertCodeUnitLength } from "../internal/assertions.ts"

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
export function fromCodeUnits(
  value: string,
  length: number = value.length * 2
): Uint8Array<ArrayBuffer> {
  assertCodeUnitLength(value, length)

  const bytes = new Uint8Array(length)
  const units = Math.floor(length / 2)

  for (let i = 0; i < units; i++) {
    const code = value.charCodeAt(i)

    bytes[i * 2] = code & 0xff
    bytes[i * 2 + 1] = code >>> 8
  }

  if (length % 2 !== 0) bytes[length - 1] = value.charCodeAt(units) & 0xff

  return bytes
}
