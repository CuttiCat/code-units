import assert from "node:assert/strict"
import { test } from "node:test"
import { maxUnitsPerChunk } from "#/constants.ts"
import { fromCodeUnits } from "#/from/core.ts"
import { fromCodeUnitsStream, fromCodeUnitsTransform } from "#/from/streams.ts"

// Tests

test("fromCodeUnitsStream reads the low byte first", async () => {
  const packed = String.fromCharCode(0x1234, 0xd800, 0xffff)
  const chunks = await readChunks(fromCodeUnitsStream(packed))

  assert.deepStrictEqual(chunks, [fromCodeUnits(packed)])
})

test("fromCodeUnitsStream drops the trailing zero when length says so", async () => {
  const chunks = await readChunks(fromCodeUnitsStream(String.fromCharCode(0x00ab), 1))

  assert.deepStrictEqual(chunks, [new Uint8Array([0xab])])
})

test("fromCodeUnitsStream keeps an odd byte past the first unit", async () => {
  const chunks = await readChunks(fromCodeUnitsStream(String.fromCharCode(0x2211, 0x0033), 3))

  assert.deepStrictEqual(chunks, [new Uint8Array([0x11, 0x22, 0x33])])
})

test("fromCodeUnitsStream closes an empty string without a chunk", async () => {
  assert.deepStrictEqual(await readChunks(fromCodeUnitsStream("")), [])
})

test("fromCodeUnitsStream closes when length is zero", async () => {
  assert.deepStrictEqual(await readChunks(fromCodeUnitsStream(String.fromCharCode(0x00ab), 0)), [])
})

test("fromCodeUnitsStream rejects a length past the stored bytes", () => {
  assert.throws(() => fromCodeUnitsStream(String.fromCharCode(0x00ab), 3), {
    name: "RangeError",
    message: "Code unit length 3 is longer than 2 bytes",
  })
})

test("fromCodeUnitsStream rejects a negative length", () => {
  assert.throws(() => fromCodeUnitsStream(String.fromCharCode(0x00ab), -1), {
    name: "RangeError",
    message: "length is negative: -1",
  })
})

test("fromCodeUnitsStream rejects a non-finite length", () => {
  assert.throws(() => fromCodeUnitsStream(String.fromCharCode(0x00ab), Number.POSITIVE_INFINITY), {
    name: "TypeError",
    message: "length is not a finite number",
  })
})

test("fromCodeUnitsStream rejects a fractional length", () => {
  assert.throws(() => fromCodeUnitsStream(String.fromCharCode(0x00ab), 1.5), {
    name: "TypeError",
    message: "length is not an integer: 1.5",
  })
})

test("fromCodeUnitsStream splits a long string and keeps the odd tail", async () => {
  const head = String.fromCharCode(...codes(maxUnitsPerChunk))
  const packed = head + String.fromCharCode(0x00ab)
  const chunks = await readChunks(fromCodeUnitsStream(packed, maxUnitsPerChunk * 2 + 1))

  assert.strictEqual(chunks.length, 2)
  assert.deepStrictEqual(chunks[0], fromCodeUnits(head))
  assert.deepStrictEqual(chunks[1], new Uint8Array([0xab]))
})

test("fromCodeUnitsStream does not read a code unit until a pull asks for it", async () => {
  const packed = String.fromCharCode(...codes(maxUnitsPerChunk)) + String.fromCharCode(0x00ab)
  const readUnit = String.prototype.charCodeAt
  let reads = 0

  const watch = (text: string): string => {
    const view = new String(text)

    view.charCodeAt = function (index: number) {
      reads += 1
      return readUnit.call(this, index)
    }
    view.slice = function (start?: number, end?: number) {
      return watch(String.prototype.slice.call(this, start, end))
    }

    return view as unknown as string
  }

  const box = watch(packed)

  const stream = fromCodeUnitsStream(box as unknown as string)
  assert.strictEqual(reads, 0)

  const reader = stream.getReader()
  assert.strictEqual(reads, 0)

  const first = await reader.read()
  assert.strictEqual(reads, maxUnitsPerChunk)
  assert.strictEqual(first.done, false)
  if (first.done) return

  assert.strictEqual(first.value.byteLength, maxUnitsPerChunk * 2)

  await reader.cancel()
  assert.strictEqual(reads, maxUnitsPerChunk)
})

test("fromCodeUnitsStream keeps a short chunk and an odd tail", async () => {
  const chunks = await readChunks(fromCodeUnitsStream(String.fromCharCode(0x2211, 0x0033), 3, 1))

  assert.deepStrictEqual(chunks, [new Uint8Array([0x11, 0x22]), new Uint8Array([0x33])])
})

test("fromCodeUnitsStream rejects an empty chunk", () => {
  assert.throws(() => fromCodeUnitsStream(String.fromCharCode(0x00ab), 2, 0), {
    name: "RangeError",
    message: "unitsPerChunk is not positive: 0",
  })
})

test("fromCodeUnitsStream rejects a negative chunk", () => {
  assert.throws(() => fromCodeUnitsStream(String.fromCharCode(0x00ab), 2, -1), {
    name: "RangeError",
    message: "unitsPerChunk is not positive: -1",
  })
})

test("fromCodeUnitsStream rejects a chunk past the maximum", () => {
  assert.throws(() => fromCodeUnitsStream(String.fromCharCode(0x00ab), 2, maxUnitsPerChunk + 1), {
    name: "RangeError",
    message: `unitsPerChunk ${maxUnitsPerChunk + 1} is longer than ${maxUnitsPerChunk}`,
  })
})

test("fromCodeUnitsStream rejects a non-finite chunk", () => {
  assert.throws(
    () => fromCodeUnitsStream(String.fromCharCode(0x00ab), 2, Number.POSITIVE_INFINITY),
    {
      name: "TypeError",
      message: "unitsPerChunk is not a finite number",
    }
  )
})

test("fromCodeUnitsStream rejects a fractional chunk", () => {
  assert.throws(() => fromCodeUnitsStream(String.fromCharCode(0x00ab), 2, 1.5), {
    name: "TypeError",
    message: "unitsPerChunk is not an integer: 1.5",
  })
})

test("fromCodeUnitsTransform turns each string chunk into bytes", async () => {
  const input = new ReadableStream<string>({
    start(controller) {
      controller.enqueue(String.fromCharCode(0x2211))
      controller.enqueue(String.fromCharCode(0x0033))
      controller.close()
    },
  })
  const chunks = await readChunks(input.pipeThrough(fromCodeUnitsTransform(1)))

  assert.deepStrictEqual(chunks, [new Uint8Array([0x11, 0x22]), new Uint8Array([0x33, 0x00])])
})

test("fromCodeUnitsTransform splits a long chunk", async () => {
  const input = new ReadableStream<string>({
    start(controller) {
      controller.enqueue(String.fromCharCode(0x2211, 0x0033))
      controller.close()
    },
  })
  const chunks = await readChunks(input.pipeThrough(fromCodeUnitsTransform(1)))

  assert.deepStrictEqual(chunks, [new Uint8Array([0x11, 0x22]), new Uint8Array([0x33, 0x00])])
})

test("fromCodeUnitsTransform rejects an empty chunk", () => {
  assert.throws(() => fromCodeUnitsTransform(0), {
    name: "RangeError",
    message: "unitsPerChunk is not positive: 0",
  })
})

// Helpers

function codes(count: number): number[] {
  const values: number[] = []
  for (let i = 0; i < count; i++) values.push(i)
  return values
}

async function readChunks(stream: ReadableStream<Uint8Array>): Promise<Uint8Array[]> {
  const reader = stream.getReader()
  const chunks: Uint8Array[] = []

  for (;;) {
    const result = await reader.read()
    if (result.done) return chunks

    chunks.push(result.value)
  }
}
