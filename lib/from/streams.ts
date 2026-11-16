import { assertCodeUnitLength, assertUnitsPerChunk } from "../internal/assertions.ts"
import { maxUnitsPerChunk } from "../constants.ts"
import { fromCodeUnits } from "./core.ts"

/**
 * Pipe from packed string chunks to bytes.
 *
 * Each output holds at most `unitsPerChunk` code units, two bytes per unit, low byte first. A
 * string chunk always ends on a code unit, so nothing is carried to the next chunk. An empty input
 * closes without a chunk.
 *
 * @param unitsPerChunk - How many code units one output may hold. Defaults to 32768, which is also
 * the maximum.
 * @returns Transform from strings to `Uint8Array` chunks.
 * @throws {TypeError} When `unitsPerChunk` is not a finite integer. Thrown before the transform is
 * returned.
 * @throws {RangeError} When `unitsPerChunk` is below 1 or past the maximum. Thrown before the
 * transform is returned.
 */
export function fromCodeUnitsTransform(
  unitsPerChunk: number = maxUnitsPerChunk
): TransformStream<string, Uint8Array<ArrayBuffer>> {
  assertUnitsPerChunk(unitsPerChunk)

  // The readable side needs room for one chunk, otherwise a write waits forever.
  return new TransformStream(
    {
      transform(chunk, controller) {
        for (let offset = 0; offset < chunk.length; offset += unitsPerChunk) {
          const end = Math.min(offset + unitsPerChunk, chunk.length)
          controller.enqueue(fromCodeUnits(chunk.slice(offset, end)))
        }
      },
    },
    undefined,
    { highWaterMark: 1 }
  )
}

/**
 * Turns a packed string into a stream of bytes.
 *
 * The string stays unread until something pulls the stream. Each pull decodes one window.
 * Cancelling leaves the rest alone. `length` defaults to `value.length * 2`. A shorter length
 * drops the trailing zero that an odd input added. The last slice may be shorter. An empty result
 * closes without a chunk.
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
  length: number = value.length * 2,
  unitsPerChunk: number = maxUnitsPerChunk
): ReadableStream<Uint8Array<ArrayBuffer>> {
  assertCodeUnitLength(value, length)
  assertUnitsPerChunk(unitsPerChunk)

  let offset = 0

  return new ReadableStream(
    {
      pull(controller) {
        if (offset >= length) {
          controller.close()
          return
        }

        const count = Math.min(unitsPerChunk * 2, length - offset)
        const start = offset / 2
        const units = value.slice(start, start + Math.ceil(count / 2))

        offset += count
        controller.enqueue(fromCodeUnits(units, count))
      },
    },
    // No queued chunk. The next window is decoded only when a read is waiting.
    { highWaterMark: 0 }
  )
}
