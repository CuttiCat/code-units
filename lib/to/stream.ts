import {
  assertUnitsPerChunk,
  unitsPerChunk as maxUnitsPerChunk,
} from "../internal/units-per-chunk.js"
import { encodeCodeUnits } from "./internal/encode.js"

/**
 * Turns bytes into a stream of UTF-16 code units.
 *
 * The bytes stay unpacked until something pulls the stream. A pull packs the next slice, and
 * cancelling leaves the rest alone. An odd trailing byte becomes a unit whose high eight bits are
 * zero, in the last slice only. Joining every chunk gives the same string as `toCodeUnits`. An
 * empty input closes without a chunk. Lone surrogates and `U+0000` are kept.
 *
 * @param bytes - Bytes to pack.
 * @param unitsPerChunk - How many code units one pull may hold. Defaults to 32768, which is also
 * the maximum.
 * @returns Stream of JavaScript strings.
 * @throws {TypeError} When `unitsPerChunk` is not a finite integer. Thrown before the stream is
 * returned.
 * @throws {RangeError} When `unitsPerChunk` is below 1 or past the maximum. Thrown before the
 * stream is returned.
 */
export function toCodeUnitsStream(
  bytes: Uint8Array,
  unitsPerChunk = maxUnitsPerChunk
): ReadableStream<string> {
  assertUnitsPerChunk(unitsPerChunk)

  // Stream

  let offset = 0

  return new ReadableStream(
    {
      pull(controller) {
        if (offset >= bytes.length) {
          controller.close()
          return
        }

        const end = Math.min(offset + unitsPerChunk * 2, bytes.length)
        const packed = encodeCodeUnits(bytes, offset, end)

        offset = end
        controller.enqueue(packed)

        if (offset >= bytes.length) controller.close()
      },
    },
    // No queued chunk. The next slice is packed only when a read is waiting.
    { highWaterMark: 0 }
  )
}
