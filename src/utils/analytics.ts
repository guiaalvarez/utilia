import { track } from '@vercel/analytics';
import { ToolId } from '../data/tools';

/**
 * Telemetria anônima e estritamente sem dados sensíveis.
 *
 * Política de privacidade garantida por tipo:
 * - NUNCA recebe ou envia valores financeiros, salários, CPF/CNPJ, nomes de arquivo,
 *   descrições de extrato, conteúdo de XML/PDF ou mensagens livres de usuário.
 * - Somente envia nomes de evento fixos e enums/buckets categóricos auditáveis.
 */

export type AnalyticsEventName =
  | 'tool_open'
  | 'calculation_complete'
  | 'file_import_success'
  | 'export_download'
  | 'tool_error';

export type ExportFormat = 'xlsx' | 'csv' | 'pdf' | 'copy_summary';
export type FileCountBucket = '1' | '2-5' | '6-20' | '21+';
export type FileSourceType = 'ofx' | 'csv' | 'xml' | 'zip' | 'pdf' | 'image' | 'sample' | 'mixed';
export type ToolErrorCategory =
  | 'validation'
  | 'limit'
  | 'timeout'
  | 'corrupt_file'
  | 'unsupported_format'
  | 'runtime';

export interface AnalyticsPayloadMap {
  tool_open: { tool: ToolId };
  calculation_complete: { tool: ToolId; mode?: string };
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
  const allowed = ALLOWED_KEYS_BY_EVENT[eventName];
  const clean: Record<string, string> = {};
  for (const key of allowed) {
    const val = rawPayload[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      clean[key] = val.trim().slice(0, 48);
    }
  }
  return clean;
}

function emitEvent<E extends AnalyticsEventName>(eventName: E, payload: AnalyticsPayloadMap[E]): void {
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

export function trackCalculationComplete(tool: ToolId, mode?: string): void {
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
