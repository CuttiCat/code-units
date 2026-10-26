/**
 * Reads `count` bytes from `value`, starting at byte `offset`.
 *
 * `offset` is even, so the slice starts on a code unit. An odd `count` keeps the low byte of the
 * last unit.
 *
 * @param value - Packed string.
 * @param offset - First byte to read.
 * @param count - How many bytes to read.
 * @returns Two bytes per code unit, low byte first.
 */
export function decodeCodeUnits(
  value: string,
  offset: number,
  count: number
): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(count)
  const units = Math.floor(count / 2)
  const start = Math.floor(offset / 2)

  for (let i = 0; i < units; i++) {
    const code = value.charCodeAt(start + i)

    bytes[i * 2] = code & 0xff
    bytes[i * 2 + 1] = code >>> 8
  }

  if (count % 2 !== 0) bytes[count - 1] = value.charCodeAt(start + units) & 0xff

  return bytes
}
