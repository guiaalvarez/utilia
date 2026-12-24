import { decodeFileBuffer } from '../extrato/encoding';
import { extractXmlsFromZipBuffer } from './nfeZip';

export interface DecodedXmlEntry {
  name: string;
  text: string;
}

export interface NfeBatchWorkerRequest {
  directXmls: Array<{ name: string; buffer: ArrayBuffer }>;
  zipFiles: Array<{ name: string; buffer: ArrayBuffer }>;
  remainingSlots: number;
  initialBatchBytes: number;
}

export interface NfeBatchWorkerResponse {
  xmlEntries: DecodedXmlEntry[];
  warnings: string[];
}

self.onmessage = async (event: MessageEvent<NfeBatchWorkerRequest>) => {
  const { directXmls, zipFiles, remainingSlots, initialBatchBytes } = event.data;
  const xmlEntries: DecodedXmlEntry[] = [];
  const warnings: string[] = [];
  let batchBytes = initialBatchBytes;

  for (const file of directXmls) {
    if (xmlEntries.length >= remainingSlots) break;
    try {
      const { text } = decodeFileBuffer(file.buffer);
      if (!text.trim()) {
        warnings.push(`O arquivo "${file.name}" está vazio ou corrompido.`);
        continue;
      }
      batchBytes += file.buffer.byteLength;
      xmlEntries.push({ name: file.name, text });
    } catch {
      warnings.push(`Não foi possível decodificar "${file.name}".`);
    }
  }

  for (const zip of zipFiles) {
    const slotsLeft = remainingSlots - xmlEntries.length;
    const extracted = await extractXmlsFromZipBuffer(zip.name, zip.buffer, slotsLeft, batchBytes);
    if (extracted.warnings.length > 0) warnings.push(...extracted.warnings);
    for (const item of extracted.files) {
      batchBytes += item.buffer.byteLength;
      try {
        const { text } = decodeFileBuffer(item.buffer);
        if (!text.trim()) {
          warnings.push(`O arquivo "${item.name}" está vazio ou corrompido.`);
          continue;
        }
        xmlEntries.push({ name: item.name, text });
      } catch {
        warnings.push(`Não foi possível decodificar "${item.name}".`);
      }
    }
  }

  const response: NfeBatchWorkerResponse = { xmlEntries, warnings };
  self.postMessage(response);
};
