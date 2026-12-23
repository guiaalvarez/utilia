import { ParseResult } from '../../types/transaction';
import { parseCsvContent } from './csvParser';
import { decodeFileBuffer } from './encoding';
import { parseOfxContent } from './ofxParser';

export async function processBankFile(file: File): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  const { text, encoding } = decodeFileBuffer(buffer);
  const fileId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const looksLikeOfx =
    ext === 'ofx' ||
    ext === 'ofc' ||
    ext === 'qfx' ||
    /<OFX>|<OFC>|OFXHEADER\s*:/i.test(text.slice(0, 1000));

  if (looksLikeOfx) {
    return parseOfxContent(text, file.name, encoding, fileId);
  }

  return parseCsvContent(text, file.name, encoding, fileId);
}
