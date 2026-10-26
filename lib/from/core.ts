import { decodeCodeUnits } from "./internal/decode.js"
import { assertCodeUnitLength } from "./internal/length.js"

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
  assertCodeUnitLength(value, length)
  return decodeCodeUnits(value, 0, length)
}
