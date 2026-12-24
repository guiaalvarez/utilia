import { ParseResult } from '../../types/transaction';
import { parseCsvContent } from './csvParser';
import { decodeFileBuffer } from './encoding';
import { parseOfxContent } from './ofxParser';

/**
 * Processa um extrato bancário (OFX, OFC, QFX ou CSV) a partir de um ArrayBuffer puro.
 * 100% independente de DOM — pode rodar tanto em Web Worker quanto na thread principal.
 */
export function processBankBuffer(fileName: string, buffer: ArrayBuffer): ParseResult {
  if (buffer.byteLength === 0) {
    throw new Error(`O arquivo "${fileName}" está vazio ou corrompido.`);
  }

  const { text, encoding } = decodeFileBuffer(buffer);
  if (!text.trim()) {
    throw new Error(`O arquivo "${fileName}" não contém texto legível.`);
  }

  const fileId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  const looksLikeOfx =
    ext === 'ofx' ||
    ext === 'ofc' ||
    ext === 'qfx' ||
    /<OFX>|<OFC>|OFXHEADER\s*:/i.test(text.slice(0, 1000));

  if (looksLikeOfx) {
    return parseOfxContent(text, fileName, encoding, fileId);
  }

  return parseCsvContent(text, fileName, encoding, fileId);
}

export async function processBankFile(file: File): Promise<ParseResult> {
  const buffer = await file.arrayBuffer();
  return processBankBuffer(file.name, buffer);
}
