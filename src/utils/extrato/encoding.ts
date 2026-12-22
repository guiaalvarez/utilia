export interface DecodedBuffer {
  text: string;
  encoding: 'UTF-8' | 'ISO-8859-1';
}

/**
 * Decodes an ArrayBuffer automatically detecting UTF-8 vs ISO-8859-1 (Windows-1252).
 * Brazilian legacy OFX and bank CSV exports frequently use ISO-8859-1 / Windows-1252.
 */
export function decodeFileBuffer(buffer: ArrayBuffer): DecodedBuffer {
  const bytes = new Uint8Array(buffer);

  // Explicit UTF-8 BOM
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    const text = new TextDecoder('utf-8').decode(bytes.subarray(3));
    return { text, encoding: 'UTF-8' };
  }

  // Try strict UTF-8 decoding first; any invalid UTF-8 byte sequence (like Latin-1 ç, ã, é)
  // throws immediately so we fall back cleanly to Windows-1252 (superset of ISO-8859-1).
  try {
    const utf8Text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    // Double-check OFX headers that declare CHARSET:1252 / ISO-8859-1 on pure-ASCII files
    const headerSample = utf8Text.slice(0, 600).toUpperCase();
    const hasHighBytes = bytes.some((b) => b >= 0x80);
    if (!hasHighBytes && (headerSample.includes('CHARSET:1252') || headerSample.includes('ISO-8859-1'))) {
      return { text: utf8Text, encoding: 'ISO-8859-1' };
    }
    return { text: utf8Text, encoding: 'UTF-8' };
  } catch {
    const latinText = new TextDecoder('windows-1252').decode(bytes);
    return { text: latinText, encoding: 'ISO-8859-1' };
  }
}
