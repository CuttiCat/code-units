import assert from "node:assert"
import { test } from "node:test"
import { unitsPerChunk } from "@/internal/units-per-chunk.js"
import { toCodeUnits } from "@/to/core.js"
import { toCodeUnitsStream } from "@/to/stream.js"

// Tests

test("toCodeUnitsStream stores the low byte first", async () => {
  const bytes = new Uint8Array([0x34, 0x12, 0x00, 0xd8, 0xff, 0xff])
  const chunks = await readChunks(toCodeUnitsStream(bytes))

  assert.deepStrictEqual(chunks, [toCodeUnits(bytes)])
})

test("toCodeUnitsStream pads an odd trailing byte in the last chunk", async () => {
  const chunks = await readChunks(toCodeUnitsStream(new Uint8Array([0xab])))

  assert.deepStrictEqual(chunks, [String.fromCharCode(0x00ab)])
})

test("toCodeUnitsStream closes an empty input without a chunk", async () => {
  assert.deepStrictEqual(await readChunks(toCodeUnitsStream(new Uint8Array())), [])
})

test("toCodeUnitsStream splits a payload and pads only the final odd byte", async () => {
  const bytes = new Uint8Array(unitsPerChunk * 2 + 1)
  bytes[0] = 0x11
  bytes[1] = 0x22
  bytes[unitsPerChunk * 2 - 2] = 0x33
  bytes[unitsPerChunk * 2 - 1] = 0x44
  bytes[unitsPerChunk * 2] = 0xab

  const chunks = await readChunks(toCodeUnitsStream(bytes))

  assert.strictEqual(chunks.length, 2)
  assert.strictEqual(chunks[0]?.length, unitsPerChunk)
  assert.strictEqual(chunks[0]?.charCodeAt(0), 0x2211)
  assert.strictEqual(chunks[0]?.charCodeAt(unitsPerChunk - 1), 0x4433)
  assert.strictEqual(chunks[1], String.fromCharCode(0x00ab))
  assert.strictEqual(chunks.join(""), toCodeUnits(bytes))
})

test("toCodeUnitsStream does not read a byte until a pull asks for it", async () => {
  const raw = new Uint8Array(unitsPerChunk * 2 + 1)
  raw[0] = 0x11
  raw[unitsPerChunk * 2] = 0xab

  let reads = 0
  const bytes = new Proxy(raw, {
    get(target, prop) {
      if (typeof prop === "string" && /^\d+$/.test(prop)) reads += 1

      const value = Reflect.get(target, prop, target)
      return typeof value === "function" ? value.bind(target) : value
    },
  })

  const stream = toCodeUnitsStream(bytes as Uint8Array)
  assert.strictEqual(reads, 0)

  const reader = stream.getReader()
  assert.strictEqual(reads, 0)

  const first = await reader.read()
  assert.strictEqual(reads, unitsPerChunk * 2)
  assert.strictEqual(first.done, false)
  if (first.done) return

  assert.strictEqual(first.value.length, unitsPerChunk)

  await reader.cancel()
  assert.strictEqual(reads, unitsPerChunk * 2)
})

test("toCodeUnitsStream packs one code unit when asked", async () => {
  const bytes = new Uint8Array([0x11, 0x22, 0xab])
  const chunks = await readChunks(toCodeUnitsStream(bytes, 1))

  assert.deepStrictEqual(chunks, [String.fromCharCode(0x2211), String.fromCharCode(0x00ab)])
  assert.strictEqual(chunks.join(""), toCodeUnits(bytes))
})

test("toCodeUnitsStream rejects an empty chunk", () => {
  assert.throws(() => toCodeUnitsStream(new Uint8Array([0xab]), 0), {
    name: "RangeError",
    message: "unitsPerChunk is not positive: 0",
  })
})

test("toCodeUnitsStream rejects a negative chunk", () => {
  assert.throws(() => toCodeUnitsStream(new Uint8Array([0xab]), -1), {
    name: "RangeError",
    message: "unitsPerChunk is not positive: -1",
  })
})

test("toCodeUnitsStream rejects a chunk past the maximum", () => {
  assert.throws(() => toCodeUnitsStream(new Uint8Array([0xab]), unitsPerChunk + 1), {
    name: "RangeError",
    message: `unitsPerChunk ${unitsPerChunk + 1} is longer than ${unitsPerChunk}`,
  })
})

test("toCodeUnitsStream rejects a non-finite chunk", () => {
  assert.throws(() => toCodeUnitsStream(new Uint8Array([0xab]), Number.POSITIVE_INFINITY), {
    name: "TypeError",
    message: "unitsPerChunk is not a finite number",
  })
})

test("toCodeUnitsStream rejects a fractional chunk", () => {
  assert.throws(() => toCodeUnitsStream(new Uint8Array([0xab]), 1.5), {
    name: "TypeError",
    message: "unitsPerChunk is not an integer: 1.5",
  })
})

// Helpers

async function readChunks(stream: ReadableStream<string>): Promise<string[]> {
  const reader = stream.getReader()
  const chunks: string[] = []

  for (;;) {
    const result = await reader.read()
    if (result.done) return chunks

    chunks.push(result.value)
  }
}
