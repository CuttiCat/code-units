import assert from "node:assert/strict"
import { test } from "node:test"
import { maxUnitsPerChunk } from "#/constants.ts"
import { fromCodeUnits } from "#/from/core.ts"

test("fromCodeUnits reads the low byte first", () => {
  assert.deepStrictEqual(
    fromCodeUnits(String.fromCharCode(0x1234, 0xd800, 0xffff)),
    new Uint8Array([0x34, 0x12, 0x00, 0xd8, 0xff, 0xff])
  )
})

test("fromCodeUnits keeps a zero high byte", () => {
  assert.deepStrictEqual(fromCodeUnits(String.fromCharCode(0x00ab)), new Uint8Array([0xab, 0x00]))
})

test("fromCodeUnits drops the trailing zero when length says so", () => {
  assert.deepStrictEqual(fromCodeUnits(String.fromCharCode(0x00ab), 1), new Uint8Array([0xab]))
})

test("fromCodeUnits keeps an odd byte past the first unit", () => {
  assert.deepStrictEqual(
    fromCodeUnits(String.fromCharCode(0x2211, 0x0033), 3),
    new Uint8Array([0x11, 0x22, 0x33])
  )
})

test("fromCodeUnits rejects a length past the stored bytes", () => {
  assert.throws(() => fromCodeUnits(String.fromCharCode(0x00ab), 3), {
    name: "RangeError",
    message: "Code unit length 3 is longer than 2 bytes",
  })
})

test("fromCodeUnits rejects a negative length", () => {
  assert.throws(() => fromCodeUnits(String.fromCharCode(0x00ab), -1), {
    name: "RangeError",
    message: "length is negative: -1",
  })
})

test("fromCodeUnits rejects a non-finite length", () => {
  assert.throws(() => fromCodeUnits(String.fromCharCode(0x00ab), Number.POSITIVE_INFINITY), {
    name: "TypeError",
    message: "length is not a finite number",
  })
})

test("fromCodeUnits rejects a fractional length", () => {
  assert.throws(() => fromCodeUnits(String.fromCharCode(0x00ab), 1.5), {
    name: "TypeError",
    message: "length is not an integer: 1.5",
  })
})

test("fromCodeUnits turns an empty string into an empty array", () => {
  assert.deepStrictEqual(fromCodeUnits(""), new Uint8Array())
})

test("fromCodeUnits reads every code unit from U+0000 through U+FFFF", () => {
  const parts: string[] = []

  for (let offset = 0; offset < 0x10000; offset += maxUnitsPerChunk) {
    const codes: number[] = []
    for (let code = offset; code < offset + maxUnitsPerChunk; code++) codes.push(code)
    parts.push(String.fromCharCode(...codes))
  }

  const bytes = fromCodeUnits(parts.join(""))
  assert.strictEqual(bytes.length, 0x10000 * 2)

  for (let code = 0; code <= 0xffff; code++) {
    assert.strictEqual(bytes[code * 2], code & 0xff)
    assert.strictEqual(bytes[code * 2 + 1], code >>> 8)
  }
})
