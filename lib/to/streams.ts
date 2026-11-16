import { assertUnitsPerChunk } from "../internal/assertions.ts"
import { maxUnitsPerChunk } from "../constants.ts"
import { toCodeUnits } from "./core.ts"

/**
 * Pipe from byte chunks to packed strings.
 *
 * An odd byte at the end of a chunk waits for the next chunk. When the writable closes, that
 * leftover byte becomes a code unit whose high eight bits are zero. Each output holds at most
 * `unitsPerChunk` code units. An empty input closes without a chunk. Lone surrogates and `U+0000`
 * are kept.
 *
 * @param unitsPerChunk - How many code units one output may hold. Defaults to 32768, which is also
 * the maximum.
 * @returns Transform from `Uint8Array` chunks to strings.
 * @throws {TypeError} When `unitsPerChunk` is not a finite integer. Thrown before the transform is
 * returned.
 * @throws {RangeError} When `unitsPerChunk` is below 1 or past the maximum. Thrown before the
 * transform is returned.
 */
export function toCodeUnitsTransform(
  unitsPerChunk: number = maxUnitsPerChunk
): TransformStream<Uint8Array, string> {
  assertUnitsPerChunk(unitsPerChunk)

  let carry: number | undefined

  // The readable side needs room for one chunk, otherwise a write waits forever.
  return new TransformStream(
    {
      transform(chunk, controller) {
        let source = chunk

        if (carry !== undefined) {
          source = new Uint8Array(chunk.length + 1)
          source[0] = carry
          source.set(chunk, 1)
          carry = undefined
        }

        const even = source.length - (source.length % 2)

        if (even === 0) {
          if (source.length > 0) carry = source[0]
          return
        }

        for (let offset = 0; offset < even; offset += unitsPerChunk * 2) {
          const end = Math.min(offset + unitsPerChunk * 2, even)
          controller.enqueue(toCodeUnits(source.subarray(offset, end)))
        }

        if (even < source.length) carry = source[even]
      },

      flush(controller) {
        if (carry === undefined) return

        const tail = new Uint8Array([carry])
        carry = undefined
        controller.enqueue(toCodeUnits(tail))
      },
    },
    undefined,
    { highWaterMark: 1 }
  )
}

/**
 * Turns bytes into a stream of UTF-16 code units.
 *
 * The bytes stay unpacked until something pulls the stream. Each pull packs one window. An odd
 * trailing byte becomes a unit whose high eight bits are zero, in the last slice only. Joining
 * every chunk gives the same string as `toCodeUnits`. An empty input closes without a chunk. Lone
 * surrogates and `U+0000` are kept.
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
  unitsPerChunk: number = maxUnitsPerChunk
): ReadableStream<string> {
  assertUnitsPerChunk(unitsPerChunk)

  let offset = 0

  return new ReadableStream(
    {
      pull(controller) {
        if (offset >= bytes.length) {
          controller.close()
          return
        }

        const end = Math.min(offset + unitsPerChunk * 2, bytes.length)
        const window = bytes.subarray(offset, end)

        offset = end
        controller.enqueue(toCodeUnits(window))
      },
    },
    // No queued chunk. The next window is packed only when a read is waiting.
    { highWaterMark: 0 }
  )
}
