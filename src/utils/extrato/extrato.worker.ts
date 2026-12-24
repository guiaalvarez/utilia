import { ParseResult } from '../../types/transaction';
import { processBankBuffer } from './fileProcessor';

export interface ExtratoWorkerRequest {
  files: Array<{ name: string; buffer: ArrayBuffer }>;
}

export interface ExtratoWorkerResponse {
  results: ParseResult[];
  errors: string[];
}

self.onmessage = (event: MessageEvent<ExtratoWorkerRequest>) => {
  const results: ParseResult[] = [];
  const errors: string[] = [];

  for (const item of event.data.files) {
    try {
      results.push(processBankBuffer(item.name, item.buffer));
    } catch (err) {
      errors.push(
        err instanceof Error
          ? err.message
          : `Não foi possível ler "${item.name}". Verifique se o arquivo está íntegro.`,
      );
    }
  }

  const response: ExtratoWorkerResponse = { results, errors };
  self.postMessage(response);
};
