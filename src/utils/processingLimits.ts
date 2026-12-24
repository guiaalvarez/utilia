/**
 * Limites consistentes de processamento local (quantidade, tamanho individual,
 * tamanho total do lote, tempo máximo e isolamento de arquivos vazios/corrompidos).
 */

export interface ToolProcessingLimits {
  toolLabel: string;
  maxFiles: number;
  maxFileBytes: number;
  maxTotalBytes: number;
  maxProcessingMs: number;
  maxZipBytes?: number;
}

const MB = 1024 * 1024;

export const PROCESSING_LIMITS = {
  xmlNfe: {
    toolLabel: 'XML NF-e',
    maxFiles: 200,
    maxFileBytes: 5 * MB,
    maxZipBytes: 25 * MB,
    maxTotalBytes: 40 * MB,
    maxProcessingMs: 25_000,
  },
  limpaExtrato: {
    toolLabel: 'LimpaExtrato',
    maxFiles: 20,
    maxFileBytes: 15 * MB,
    maxTotalBytes: 30 * MB,
    maxProcessingMs: 20_000,
  },
  pdfPrivado: {
    toolLabel: 'PDF Privado',
    maxFiles: 30,
    maxFileBytes: 50 * MB,
    maxTotalBytes: 100 * MB,
    maxProcessingMs: 30_000,
  },
  pdfImages: {
    toolLabel: 'Imagens para PDF',
    maxFiles: 30,
    maxFileBytes: 25 * MB,
    maxTotalBytes: 100 * MB,
    maxProcessingMs: 30_000,
  },
} as const satisfies Record<string, ToolProcessingLimits>;

export class ProcessingTimeoutError extends Error {
  readonly timeoutMs: number;

  constructor(operationLabel: string, timeoutMs: number) {
    const secs = Math.max(1, Math.round(timeoutMs / 1000));
    super(
      `O processamento de ${operationLabel} excedeu o tempo máximo de segurança (${secs}s) e foi interrompido. Tente dividir em lotes menores.`,
    );
    this.name = 'ProcessingTimeoutError';
    this.timeoutMs = timeoutMs;
  }
}

export function formatLimitMB(bytes: number): string {
  const mb = bytes / MB;
  return Number.isInteger(mb) ? `${mb} MB` : `${mb.toFixed(1).replace('.', ',')} MB`;
}

export interface BatchValidationResult<T extends { name: string; size: number }> {
  accepted: T[];
  errors: string[];
  totalAcceptedBytes: number;
}

/**
 * Valida um lote de arquivos de forma consistente:
 * - Rejeita arquivos vazios (0 bytes) sem abortar o lote inteiro.
 * - Rejeita arquivos acima do limite individual sem abortar os válidos.
 * - Aplica teto de quantidade máxima de arquivos e tamanho total acumulado.
 */
export function validateFileBatch<T extends { name: string; size: number }>(
  incoming: T[],
  existingCount: number,
  existingBytes: number,
  limits: ToolProcessingLimits,
  options?: { allowZipUpTo?: number },
): BatchValidationResult<T> {
  const accepted: T[] = [];
  const errors: string[] = [];
  let runningBytes = existingBytes;
  let countLimitWarned = false;
  let totalSizeWarned = false;

  for (const file of incoming) {
    if (existingCount + accepted.length >= limits.maxFiles) {
      if (!countLimitWarned) {
        errors.push(
          `Limite de segurança atingido: máximo de ${limits.maxFiles} arquivos por lote em ${limits.toolLabel}.`,
        );
        countLimitWarned = true;
      }
      break;
    }

    if (file.size <= 0) {
      errors.push(`O arquivo "${file.name}" está vazio (0 bytes) ou corrompido e foi ignorado.`);
      continue;
    }

    const isZip = file.name.toLowerCase().endsWith('.zip');
    const maxSingle =
      isZip && options?.allowZipUpTo ? options.allowZipUpTo : limits.maxFileBytes;

    if (file.size > maxSingle) {
      errors.push(
        `O arquivo "${file.name}" ultrapassa o limite individual de ${formatLimitMB(maxSingle)}.`,
      );
      continue;
    }

    if (!isZip && runningBytes + file.size > limits.maxTotalBytes) {
      if (!totalSizeWarned) {
        errors.push(
          `O lote ultrapassa o limite total de ${formatLimitMB(limits.maxTotalBytes)}. Divida em lotes menores.`,
        );
        totalSizeWarned = true;
      }
      continue;
    }

    if (!isZip) {
      runningBytes += file.size;
    }
    accepted.push(file);
  }

  return {
    accepted,
    errors,
    totalAcceptedBytes: runningBytes - existingBytes,
  };
}

/**
 * Executa uma operação assíncrona com tempo máximo garantido.
 * O callback `onTimeout` é chamado antes de rejeitar (ideal para `worker.terminate()`).
 */
export async function withProcessingTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  operationLabel: string,
  onTimeout?: () => void,
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      try {
        onTimeout?.();
      } finally {
        reject(new ProcessingTimeoutError(operationLabel, timeoutMs));
      }
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) clearTimeout(timerId);
  }
}

/**
 * Devolve o controle brevemente ao event loop para evitar congelamento da interface
 * durante lotes grandes no fallback de thread principal.
 */
export function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}
