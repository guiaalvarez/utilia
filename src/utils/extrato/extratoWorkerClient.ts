import { ParseResult } from '../../types/transaction';
import { PROCESSING_LIMITS, withProcessingTimeout, yieldToMainThread } from '../processingLimits';
import { processBankBuffer } from './fileProcessor';
import type { ExtratoWorkerRequest, ExtratoWorkerResponse } from './extrato.worker';

export interface ExtratoBatchOutput {
  results: ParseResult[];
  errors: string[];
  usedWorker: boolean;
}

/**
 * Processa um lote de extratos (OFX/OFC/CSV) em Web Worker dedicado, mantendo a interface
 * responsiva e aplicando tempo máximo de segurança com `worker.terminate()`.
 * Faz fallback automático para a thread principal em ambientes sem Worker (ex.: testes jsdom).
 */
export async function processBankFilesInWorker(
  files: File[],
  timeoutMs = PROCESSING_LIMITS.limpaExtrato.maxProcessingMs,
): Promise<ExtratoBatchOutput> {
  const payloads = await Promise.all(
    files.map(async (f) => ({ name: f.name, buffer: await f.arrayBuffer() })),
  );

  if (typeof Worker !== 'undefined') {
    let worker: Worker | null = null;
    try {
      worker = new Worker(new URL('./extrato.worker.ts', import.meta.url), {
        type: 'module',
      });

      const activeWorker = worker;
      const runPromise = new Promise<ExtratoWorkerResponse>((resolve, reject) => {
        activeWorker.onmessage = (ev: MessageEvent<ExtratoWorkerResponse>) => {
          resolve(ev.data);
        };
        activeWorker.onerror = (ev: ErrorEvent) => {
          reject(new Error(ev.message || 'Erro interno no Web Worker de extratos.'));
        };
        const req: ExtratoWorkerRequest = { files: payloads };
        const transferables = payloads.map((p) => p.buffer);
        activeWorker.postMessage(req, transferables);
      });

      const response = await withProcessingTimeout(
        runPromise,
        timeoutMs,
        'extratos bancários',
        () => activeWorker.terminate(),
      );

      activeWorker.terminate();
      return {
        results: response.results,
        errors: response.errors,
        usedWorker: true,
      };
    } catch (err) {
      worker?.terminate();
      // Se estourou timeout, propaga o erro de tempo máximo ao usuário
      if (err instanceof Error && err.name === 'ProcessingTimeoutError') {
        throw err;
      }
      // Caso contrário (ex.: ambiente sem suporte a module worker), cai para fallback local
      // Re-lê os buffers pois os anteriores podem ter sido transferidos ao worker
      const fallbackPayloads = await Promise.all(
        files.map(async (f) => ({ name: f.name, buffer: await f.arrayBuffer() })),
      );
      return runFallback(fallbackPayloads, timeoutMs);
    }
  }

  return runFallback(payloads, timeoutMs);
}

async function runFallback(
  payloads: Array<{ name: string; buffer: ArrayBuffer }>,
  timeoutMs: number,
): Promise<ExtratoBatchOutput> {
  const results: ParseResult[] = [];
  const errors: string[] = [];
  const deadline = Date.now() + timeoutMs;

  for (let i = 0; i < payloads.length; i++) {
    if (Date.now() > deadline) {
      errors.push('Tempo limite de processamento atingido; os arquivos restantes foram ignorados.');
      break;
    }
    const item = payloads[i];
    try {
      results.push(processBankBuffer(item.name, item.buffer));
    } catch (err) {
      errors.push(
        err instanceof Error
          ? err.message
          : `Não foi possível ler "${item.name}". Verifique se o arquivo está íntegro.`,
      );
    }
    if ((i + 1) % 5 === 0) await yieldToMainThread();
  }

  return { results, errors, usedWorker: false };
}
