import { decodeFileBuffer } from '../extrato/encoding';
import { PROCESSING_LIMITS, withProcessingTimeout, yieldToMainThread } from '../processingLimits';
import { extractXmlsFromZipBuffer } from './nfeZip';
import type {
  DecodedXmlEntry,
  NfeBatchWorkerRequest,
  NfeBatchWorkerResponse,
} from './nfeBatch.worker';

export interface PreparedNfeBatch {
  xmlEntries: DecodedXmlEntry[];
  warnings: string[];
  usedWorker: boolean;
}

/**
 * Descompacta arquivos `.zip` (com defesa anti zip-bomb) e decodifica buffers UTF-8/ISO-8859-1
 * em um Web Worker dedicado, com tempo máximo de segurança e fallback automático para a thread principal.
 */
export async function prepareNfeXmlBatchInWorker(
  directXmlFiles: File[],
  zipFiles: File[],
  remainingSlots: number,
  initialBatchBytes = 0,
  timeoutMs = PROCESSING_LIMITS.xmlNfe.maxProcessingMs,
): Promise<PreparedNfeBatch> {
  const directBuffers = await Promise.all(
    directXmlFiles.map(async (f) => ({ name: f.name, buffer: await f.arrayBuffer() })),
  );
  const zipBuffers = await Promise.all(
    zipFiles.map(async (f) => ({ name: f.name, buffer: await f.arrayBuffer() })),
  );

  if (typeof Worker !== 'undefined') {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('./nfeBatch.worker.ts', import.meta.url), {
        type: 'module',
      });
      const activeWorker = worker;

      const runPromise = new Promise<NfeBatchWorkerResponse>((resolve, reject) => {
        activeWorker.onmessage = (ev: MessageEvent<NfeBatchWorkerResponse>) => {
          resolve(ev.data);
        };
        activeWorker.onerror = (ev: ErrorEvent) => {
          reject(new Error(ev.message || 'Erro interno no Web Worker de NF-e.'));
        };
        const req: NfeBatchWorkerRequest = {
          directXmls: directBuffers,
          zipFiles: zipBuffers,
          remainingSlots,
          initialBatchBytes,
        };
        const transferables = [
          ...directBuffers.map((d) => d.buffer),
          ...zipBuffers.map((z) => z.buffer),
        ];
        activeWorker.postMessage(req, transferables);
      });

      const response = await withProcessingTimeout(
        runPromise,
        timeoutMs,
        'lote de XML/ZIP NF-e',
        () => activeWorker.terminate(),
      );

      activeWorker.terminate();
      return {
        xmlEntries: response.xmlEntries,
        warnings: response.warnings,
        usedWorker: true,
      };
    } catch (err) {
      worker?.terminate();
      if (err instanceof Error && err.name === 'ProcessingTimeoutError') {
        throw err;
      }
      // Fallback: re-lê os buffers pois os anteriores podem ter sido transferidos
      const fallbackDirect = await Promise.all(
        directXmlFiles.map(async (f) => ({ name: f.name, buffer: await f.arrayBuffer() })),
      );
      const fallbackZips = await Promise.all(
        zipFiles.map(async (f) => ({ name: f.name, buffer: await f.arrayBuffer() })),
      );
      return runMainThreadFallback(
        fallbackDirect,
        fallbackZips,
        remainingSlots,
        initialBatchBytes,
        timeoutMs,
      );
    }
  }

  return runMainThreadFallback(
    directBuffers,
    zipBuffers,
    remainingSlots,
    initialBatchBytes,
    timeoutMs,
  );
}

async function runMainThreadFallback(
  directBuffers: Array<{ name: string; buffer: ArrayBuffer }>,
  zipBuffers: Array<{ name: string; buffer: ArrayBuffer }>,
  remainingSlots: number,
  initialBatchBytes: number,
  timeoutMs: number,
): Promise<PreparedNfeBatch> {
  const xmlEntries: DecodedXmlEntry[] = [];
  const warnings: string[] = [];
  let batchBytes = initialBatchBytes;
  const deadline = Date.now() + timeoutMs;

  for (let i = 0; i < directBuffers.length; i++) {
    if (xmlEntries.length >= remainingSlots) break;
    if (Date.now() > deadline) {
      warnings.push('Tempo limite de processamento atingido; arquivos excedentes foram ignorados.');
      break;
    }
    const item = directBuffers[i];
    try {
      const { text } = decodeFileBuffer(item.buffer);
      if (!text.trim()) {
        warnings.push(`O arquivo "${item.name}" está vazio ou corrompido.`);
        continue;
      }
      batchBytes += item.buffer.byteLength;
      xmlEntries.push({ name: item.name, text });
    } catch {
      warnings.push(`Não foi possível decodificar "${item.name}".`);
    }
    if ((i + 1) % 20 === 0) await yieldToMainThread();
  }

  for (const zip of zipBuffers) {
    if (Date.now() > deadline) {
      warnings.push('Tempo limite de processamento atingido durante a descompactação.');
      break;
    }
    const slotsLeft = remainingSlots - xmlEntries.length;
    const extracted = await extractXmlsFromZipBuffer(zip.name, zip.buffer, slotsLeft, batchBytes);
    if (extracted.warnings.length > 0) warnings.push(...extracted.warnings);
    for (let i = 0; i < extracted.files.length; i++) {
      const item = extracted.files[i];
      batchBytes += item.buffer.byteLength;
      try {
        const { text } = decodeFileBuffer(item.buffer);
        if (text.trim()) xmlEntries.push({ name: item.name, text });
      } catch {
        warnings.push(`Não foi possível decodificar "${item.name}".`);
      }
      if ((i + 1) % 20 === 0) await yieldToMainThread();
    }
  }

  return { xmlEntries, warnings, usedWorker: false };
}
