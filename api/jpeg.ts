// Reject EXIF/IPTC/comments and malformed JPEGs. Decoder/re-encoding happens in browser;
// server validates encoded bytes and dimensions, never trusts Content-Type or filename.
export function jpegDimensions(
  b: Uint8Array,
): { width: number; height: number } | null {
  if (
    b.length < 12 ||
    b[0] !== 255 ||
    b[1] !== 216 ||
    b[b.length - 2] !== 255 ||
    b[b.length - 1] !== 217
  )
    return null;
  let i = 2,
    dimensions: { width: number; height: number } | null = null;
  while (i + 3 < b.length) {
    if (b[i++] !== 255) return null;
    const marker = b[i++];
    if (marker === 0xda) return dimensions;
    if ([0xe1, 0xed, 0xfe].includes(marker)) return null;
    const length = (b[i] << 8) | b[i + 1];
    if (length < 2 || i + length > b.length) return null;
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      if (length < 8) return null;
      dimensions = {
        height: b[i + 3] * 256 + b[i + 4],
        width: b[i + 5] * 256 + b[i + 6],
      };
    }
    i += length;
  }
  return null;
}
