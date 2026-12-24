import { Check, Copy, Download, FileSpreadsheet, FileText, Trash2 } from 'lucide-react';

interface ExportBarProps {
  visibleCount: number;
  totalCount: number;
  isFiltered: boolean;
  copiedSummary?: boolean;
  onCopySummary?: () => void;
  onExportExcel: () => void;
  onExportCsv: () => void;
  onClearAll: () => void;
}

export function ExportBar({
  visibleCount,
  totalCount,
  isFiltered,
  copiedSummary = false,
  onCopySummary,
  onExportExcel,
  onExportCsv,
  onClearAll,
}: ExportBarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">
          Exportar planilha pronta
        </h2>
        <p className="text-xs text-slate-500">
          {isFiltered
            ? `Exportando ${visibleCount} de ${totalCount} lançamentos filtrados.`
            : `${totalCount} lançamentos prontos com formatação brasileira.`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onExportExcel}
          disabled={visibleCount === 0}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs transition-all hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none sm:w-auto sm:py-2.5"
        >
          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
          <span>Baixar Excel (.xlsx)</span>
          <Download className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onExportCsv}
          disabled={visibleCount === 0}
          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
        >
          <FileText className="h-4 w-4 text-slate-500" aria-hidden="true" />
          <span>CSV (BR)</span>
        </button>

        {onCopySummary && (
          <button
            type="button"
            onClick={onCopySummary}
            disabled={visibleCount === 0}
            className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition-all hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
          >
            {copiedSummary ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Resumo copiado!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Copiar resumo</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-transparent px-3 py-2.5 text-sm font-medium text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 focus:outline-none"
          title="Limpar todos os arquivos carregados"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span className="hidden md:inline">Limpar</span>
        </button>
      </div>
    </div>
  );
}
