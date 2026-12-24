import { track } from '@vercel/analytics';
import { HUB_TOOLS, ToolId } from '../data/tools';

/**
 * Telemetria anônima e estritamente sem dados sensíveis.
 *
 * Política de privacidade garantida por tipo E validação em tempo de execução:
 * - NUNCA recebe ou envia valores financeiros, salários, CPF/CNPJ, nomes de arquivo,
 *   descrições de extrato, conteúdo de XML/PDF ou mensagens livres de usuário.
 * - Somente envia nomes de evento fixos e valores pertencentes a listas explícitas (allowlists).
 */

export type AnalyticsEventName =
  | 'tool_open'
  | 'calculation_complete'
  | 'file_import_success'
  | 'export_download'
  | 'tool_error';

export const ALLOWED_CALCULATION_MODES = [
  'transicao',
  'simples-hibrido',
  'clt-pj',
  'proposta-pj',
  'salario',
  'sem-justa-causa',
  'rescisao-indireta',
  'pedido-demissao',
  'acordo-mutuo',
  'justa-causa',
  'termino-experiencia',
  'projetar',
  'meta',
  'juntar',
  'dividir',
  'rotacionar',
  'imagens-pdf',
  'recibo',
  'cobranca-pix',
] as const;

export type AnalyticsCalculationMode = (typeof ALLOWED_CALCULATION_MODES)[number];

export const ALLOWED_EXPORT_FORMATS = ['xlsx', 'csv', 'pdf', 'copy_summary'] as const;
export type ExportFormat = (typeof ALLOWED_EXPORT_FORMATS)[number];

export const ALLOWED_FILE_COUNT_BUCKETS = ['1', '2-5', '6-20', '21+'] as const;
export type FileCountBucket = (typeof ALLOWED_FILE_COUNT_BUCKETS)[number];

export const ALLOWED_FILE_SOURCE_TYPES = [
  'ofx',
  'csv',
  'xml',
  'zip',
  'pdf',
  'image',
  'sample',
  'mixed',
] as const;
export type FileSourceType = (typeof ALLOWED_FILE_SOURCE_TYPES)[number];

export const ALLOWED_TOOL_ERROR_CATEGORIES = [
  'validation',
  'limit',
  'timeout',
  'corrupt_file',
  'unsupported_format',
  'runtime',
] as const;
export type ToolErrorCategory = (typeof ALLOWED_TOOL_ERROR_CATEGORIES)[number];

export interface AnalyticsPayloadMap {
  tool_open: { tool: ToolId };
  calculation_complete: { tool: ToolId; mode?: AnalyticsCalculationMode };
  file_import_success: {
    tool: ToolId;
    fileCountBucket: FileCountBucket;
    sourceType: FileSourceType;
  };
  export_download: { tool: ToolId; format: ExportFormat };
  tool_error: { tool: ToolId; category: ToolErrorCategory };
}

type AnalyticsDispatcher = (
  name: AnalyticsEventName,
  data: Record<string, string | number | boolean>,
) => void;

const ALLOWED_KEYS_BY_EVENT: Record<AnalyticsEventName, readonly string[]> = {
  tool_open: ['tool'],
  calculation_complete: ['tool', 'mode'],
  file_import_success: ['tool', 'fileCountBucket', 'sourceType'],
  export_download: ['tool', 'format'],
  tool_error: ['tool', 'category'],
};

const ALLOWED_VALUES_BY_KEY: Record<string, ReadonlySet<string>> = {
  tool: new Set<string>(HUB_TOOLS.map((t) => t.id)),
  mode: new Set<string>(ALLOWED_CALCULATION_MODES),
  fileCountBucket: new Set<string>(ALLOWED_FILE_COUNT_BUCKETS),
  sourceType: new Set<string>(ALLOWED_FILE_SOURCE_TYPES),
  format: new Set<string>(ALLOWED_EXPORT_FORMATS),
  category: new Set<string>(ALLOWED_TOOL_ERROR_CATEGORIES),
};

let customDispatcher: AnalyticsDispatcher | null = null;

/** Permite injetar dispatcher em testes automatizados. */
export function setAnalyticsDispatcherForTesting(dispatcher: AnalyticsDispatcher | null): void {
  customDispatcher = dispatcher;
}

export function toFileCountBucket(count: number): FileCountBucket {
  if (count <= 1) return '1';
  if (count <= 5) return '2-5';
  if (count <= 20) return '6-20';
  return '21+';
}

export function sanitizeAnalyticsPayload<E extends AnalyticsEventName>(
  eventName: E,
  rawPayload: Record<string, unknown>,
): Record<string, string> {
  const allowedKeys = ALLOWED_KEYS_BY_EVENT[eventName];
  const clean: Record<string, string> = {};
  for (const key of allowedKeys) {
    const val = rawPayload[key];
    if (typeof val !== 'string') continue;
    const trimmed = val.trim();
    const allowedSet = ALLOWED_VALUES_BY_KEY[key];
    if (allowedSet && allowedSet.has(trimmed)) {
      clean[key] = trimmed;
    }
  }
  return clean;
}

function emitEvent<E extends AnalyticsEventName>(
  eventName: E,
  payload: AnalyticsPayloadMap[E],
): void {
  const clean = sanitizeAnalyticsPayload(eventName, payload as Record<string, unknown>);
  if (!clean.tool) return;

  if (customDispatcher) {
    customDispatcher(eventName, clean);
    return;
  }

  if (typeof window === 'undefined') return;
  try {
    track(eventName, clean);
  } catch {
    // Nunca interrompe a experiência do usuário se o analytics estiver bloqueado
  }
}

export function trackToolOpen(tool: ToolId): void {
  emitEvent('tool_open', { tool });
}

export function trackCalculationComplete(tool: ToolId, mode?: AnalyticsCalculationMode): void {
  emitEvent('calculation_complete', mode ? { tool, mode } : { tool });
}

export function trackFileImportSuccess(
  tool: ToolId,
  fileCount: number,
  sourceType: FileSourceType,
): void {
  emitEvent('file_import_success', {
    tool,
    fileCountBucket: toFileCountBucket(fileCount),
    sourceType,
  });
}

export function trackExportDownload(tool: ToolId, format: ExportFormat): void {
  emitEvent('export_download', { tool, format });
}

export function trackToolError(tool: ToolId, category: ToolErrorCategory): void {
  emitEvent('tool_error', { tool, category });
}
