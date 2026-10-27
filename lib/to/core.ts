import { maxUnitsPerChunk } from "../constants.js"

/**
 * Turns bytes into UTF-16 code units.
 *
 * Each unit holds two bytes. The first byte is the low eight bits. An odd trailing byte becomes a
 * unit whose high eight bits are zero. Pass the original length to `fromCodeUnits` to drop that
 * extra byte. Lone surrogates and `U+0000` are kept.
 *
 * @param bytes - Bytes to pack.
 * @returns JavaScript string.
 */
export function toCodeUnits(bytes: Uint8Array): string {
  const parts: string[] = []

  for (let offset = 0; offset < bytes.length; offset += maxUnitsPerChunk * 2) {
    const end = Math.min(offset + maxUnitsPerChunk * 2, bytes.length)
    const window = bytes.subarray(offset, end)
    const codes: number[] = []

    for (let i = 0; i < window.length; i += 2) {
      codes.push(window[i]! | ((window[i + 1] ?? 0) << 8))
    }

    parts.push(String.fromCharCode(...codes))
  }

  return parts.join("")
}
