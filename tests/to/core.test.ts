import assert from "node:assert/strict"
import { test } from "node:test"
import { maxUnitsPerChunk } from "#/constants.ts"
import { toCodeUnits } from "#/to/core.ts"

test("toCodeUnits stores the low byte first", () => {
  const packed = toCodeUnits(new Uint8Array([0x34, 0x12, 0x00, 0xd8, 0xff, 0xff]))

  assert.strictEqual(packed.length, 3)
  assert.strictEqual(packed.charCodeAt(0), 0x1234)
  assert.strictEqual(packed.charCodeAt(1), 0xd800)
  assert.strictEqual(packed.charCodeAt(2), 0xffff)
})

test("toCodeUnits pads an odd trailing byte with zero", () => {
  const packed = toCodeUnits(new Uint8Array([0xab]))

  assert.strictEqual(packed.length, 1)
  assert.strictEqual(packed.charCodeAt(0), 0x00ab)
})

test("toCodeUnits turns an empty input into an empty string", () => {
  assert.strictEqual(toCodeUnits(new Uint8Array()), "")
})

test("toCodeUnits writes every code unit from U+0000 through U+FFFF", () => {
  const bytes = new Uint8Array(0x10000 * 2)

  for (let code = 0; code <= 0xffff; code++) {
    bytes[code * 2] = code & 0xff
    bytes[code * 2 + 1] = code >>> 8
  }

  const packed = toCodeUnits(bytes)
  assert.strictEqual(packed.length, 0x10000)

  for (let code = 0; code <= 0xffff; code++) {
    assert.strictEqual(packed.charCodeAt(code), code)
  }
})

test("toCodeUnits splits a payload across fromCharCode chunks", () => {
  const bytes = new Uint8Array(maxUnitsPerChunk * 2 + 2)
  bytes[0] = 0x11
  bytes[1] = 0x22
  bytes[maxUnitsPerChunk * 2] = 0x33
  bytes[maxUnitsPerChunk * 2 + 1] = 0x44

  const packed = toCodeUnits(bytes)

  assert.strictEqual(packed.length, maxUnitsPerChunk + 1)
  assert.strictEqual(packed.charCodeAt(0), 0x2211)
  assert.strictEqual(packed.charCodeAt(maxUnitsPerChunk), 0x4433)
})
