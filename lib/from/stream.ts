import {
  assertUnitsPerChunk,
  unitsPerChunk as maxUnitsPerChunk,
} from "../internal/units-per-chunk.js"
import { decodeCodeUnits } from "./internal/decode.js"
import { assertCodeUnitLength } from "./internal/length.js"

/**
 * Turns a packed string into a stream of bytes.
 *
 * The string stays unread until something pulls the stream. A pull decodes the next slice, and
 * cancelling leaves the rest alone. `length` defaults to `value.length * 2`. A shorter length drops
 * the trailing zero that an odd input added. The last slice may be shorter. An empty result closes
 * without a chunk.
 *
 * @param value - Packed string.
 * @param length - How many bytes to keep.
 * @param unitsPerChunk - How many code units one pull may hold. Defaults to 32768, which is also
 * the maximum.
 * @returns Two bytes per code unit, low byte first, cut to `length`.
 * @throws {TypeError} When `length` or `unitsPerChunk` is not a finite integer. Thrown before the
 * stream is returned.
 * @throws {RangeError} When `length` is negative or past the stored bytes, or `unitsPerChunk` is
 * below 1 or past the maximum. Thrown before the stream is returned.
 */
export function fromCodeUnitsStream(
  value: string,
  length = value.length * 2,
  unitsPerChunk = maxUnitsPerChunk
): ReadableStream<Uint8Array<ArrayBuffer>> {
  assertCodeUnitLength(value, length)
  assertUnitsPerChunk(unitsPerChunk)

  // Stream

  let offset = 0

  return new ReadableStream(
    {
      pull(controller) {
        if (offset >= length) {
          controller.close()
          return
        }

        const count = Math.min(unitsPerChunk * 2, length - offset)
        const bytes = decodeCodeUnits(value, offset, count)

        offset += count
        controller.enqueue(bytes)

        if (offset >= length) controller.close()
      },
    },
    // No queued chunk. The next slice is decoded only when a read is waiting.
    { highWaterMark: 0 }
  )
}
