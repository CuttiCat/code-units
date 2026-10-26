/**
 * Packs bytes from `start` inclusive to `end` exclusive.
 *
 * @param bytes - Bytes to pack.
 * @param start - First byte index.
 * @param end - Byte index after the last byte.
 * @returns One JavaScript string, two bytes per code unit, low byte first. An odd last byte uses a
 * zero high byte.
 */
export function encodeCodeUnits(bytes: Uint8Array, start: number, end: number): string {
  const codes: number[] = []

  for (let i = start; i < end; i += 2) {
    codes.push(bytes[i]! | ((bytes[i + 1] ?? 0) << 8))
  }

  return String.fromCharCode(...codes)
}
