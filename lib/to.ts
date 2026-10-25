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
  // String.fromCharCode stops accepting arguments well below a megabyte.
  const unitsPerChunk = 0x8000

  for (let i = 0; i < bytes.length; i += unitsPerChunk * 2) {
    const end = Math.min(i + unitsPerChunk * 2, bytes.length)
    const codes: number[] = []

    for (let j = i; j < end; j += 2) {
      codes.push(bytes[j]! | ((bytes[j + 1] ?? 0) << 8))
    }

    parts.push(String.fromCharCode(...codes))
  }

  return parts.join("")
}
