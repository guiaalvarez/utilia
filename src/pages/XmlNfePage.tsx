import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Package,
  ReceiptText,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { ChangeEvent, DragEvent, useMemo, useRef, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import { RelatedTools } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { TOOL_GUIDES } from '../data/toolGuides';
import { getToolById } from '../data/tools';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  trackExportDownload,
  trackFileImportSuccess,
  trackToolError,
} from '../utils/analytics';
import { copyToClipboard } from '../utils/clipboard';
import { formatBRL, formatPercentBR } from '../utils/extrato/cleaner';
import {
  analyzeNfeBatch,
  computeNfeSummaryStats,
  filterValidNfeInvoices,
  isCancelledOrDeniedNfe,
} from '../utils/nfe/nfeAnalyzer';
import {
  aggregateNfeByCfop,
  aggregateNfeBySupplier,
  exportNfeToCsv,
  exportNfeToExcel,
} from '../utils/nfe/nfeExporter';
import { NfeInvoice, parseNfeXml } from '../utils/nfe/nfeParser';
import { prepareNfeXmlBatchInWorker } from '../utils/nfe/nfeWorkerClient';
import { getSampleNfeInvoices } from '../utils/nfe/sampleNfe';
import {
  PROCESSING_LIMITS,
  validateFileBatch,
  yieldToMainThread,
} from '../utils/processingLimits';

const NFE_META = getToolById('xml-nfe-excel');
const NFE_FAQ: FaqEntry[] = NFE_META.faq;

export function XmlNfePage() {
  usePageMeta({
    title: NFE_META.seoTitle,
    description: NFE_META.seoDescription,
    canonicalPath: NFE_META.path,
  });

  const [invoices, setInvoices] = useState<NfeInvoice[]>([]);
  const [isSampleData, setIsSampleData] = useState(false);
  const [includeCancelled, setIncludeCancelled] = useState(false);
  const [activeTab, setActiveTab] = useState<'notas' | 'itens' | 'fornecedores' | 'cfop' | 'auditoria'>('notas');
  const [search, setSearch] = useState('');
  const [cfopFilter, setCfopFilter] = useState('Todos');
  const [ncmFilter, setNcmFilter] = useState('Todos');
  const [cstFilter, setCstFilter] = useState('Todos');
  const [isDragging, setIsDragging] = useState(false);
  const [isReadingZip, setIsReadingZip] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 3500);
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const allIncoming = Array.from(fileList);
    const directXmls = allIncoming.filter((f) => f.name.toLowerCase().endsWith('.xml'));
    const zipFiles = allIncoming.filter((f) => f.name.toLowerCase().endsWith('.zip'));

    if (directXmls.length === 0 && zipFiles.length === 0) {
      setErrorMsg('Envie arquivos .xml de NF-e/NFC-e ou lotes compactados em .zip.');
      trackToolError('xml-nfe-excel', 'unsupported_format');
      return;
    }

    setErrorMsg(null);
    setIsReadingZip(true);

    const errors: string[] = [];
    const limits = PROCESSING_LIMITS.xmlNfe;
    const directValidated = validateFileBatch(directXmls, invoices.length, 0, limits);
    const zipValidated = validateFileBatch(
      zipFiles,
      0,
      0,
      { ...limits, maxFiles: 20 },
      { allowZipUpTo: limits.maxZipBytes },
    );
    errors.push(...directValidated.errors, ...zipValidated.errors);

    const parsed: NfeInvoice[] = [];
    const deadline = Date.now() + limits.maxProcessingMs;

    try {
      const remainingSlots = Math.max(0, limits.maxFiles - invoices.length);
      const prepared = await prepareNfeXmlBatchInWorker(
        directValidated.accepted,
        zipValidated.accepted,
        remainingSlots,
        0,
        limits.maxProcessingMs,
      );
      if (prepared.warnings.length > 0) errors.push(...prepared.warnings);

      for (let i = 0; i < prepared.xmlEntries.length; i++) {
        if (Date.now() > deadline) {
          errors.push(
            `Tempo limite de segurança (${Math.round(limits.maxProcessingMs / 1000)}s) atingido. Processe em lotes menores.`,
          );
          break;
        }
        const entry = prepared.xmlEntries[i];
        try {
          parsed.push(parseNfeXml(entry.text, entry.name));
        } catch (err) {
          errors.push(err instanceof Error ? err.message : `Erro ao ler ${entry.name}`);
        }
        if ((i + 1) % 20 === 0) await yieldToMainThread();
      }
    } catch (err) {
      trackToolError(
        'xml-nfe-excel',
        err instanceof Error && err.name === 'ProcessingTimeoutError' ? 'timeout' : 'runtime',
      );
      errors.push(
        err instanceof Error
          ? err.message
          : 'Erro ao processar o lote de arquivos XML/ZIP.',
      );
    } finally {
      setIsReadingZip(false);
    }

    if (errors.length > 0) {
      setErrorMsg(errors.slice(0, 5).join(' | '));
      if (parsed.length === 0) {
        trackToolError('xml-nfe-excel', 'corrupt_file');
      }
    }
    if (parsed.length > 0) {
      trackFileImportSuccess(
        'xml-nfe-excel',
        parsed.length,
        zipFiles.length > 0 ? (directXmls.length > 0 ? 'mixed' : 'zip') : 'xml',
      );
      const existingChaves = new Set(
        invoices.map((i) => i.chaveAcesso).filter((c) => c.length === 44),
      );
      const uniqueNew: NfeInvoice[] = [];
      let skipped = 0;
      for (const inv of parsed) {
        if (inv.chaveAcesso.length === 44 && existingChaves.has(inv.chaveAcesso)) {
          skipped++;
          continue;
        }
        if (inv.chaveAcesso.length === 44) existingChaves.add(inv.chaveAcesso);
        uniqueNew.push(inv);
      }
      if (uniqueNew.length > 0) {
        setIsSampleData(false);
        setInvoices((prev) => [...prev, ...uniqueNew]);
      }
      const fromZipLabel = zipFiles.length > 0 ? ' (via .zip)' : '';
      showToast(
        skipped > 0
          ? `${uniqueNew.length} nota(s) importada(s)${fromZipLabel} (${skipped} duplicada(s) ignorada(s)).`
          : `${uniqueNew.length} ${uniqueNew.length === 1 ? 'nota importada' : 'notas importadas'}${fromZipLabel} com sucesso.`,
      );
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleLoadSample = () => {
    setErrorMsg(null);
    const sample = getSampleNfeInvoices();
    setInvoices(sample);
    setIsSampleData(true);
    trackFileImportSuccess('xml-nfe-excel', sample.length, 'sample');
    const sampleIssuesCount = analyzeNfeBatch(sample).issues.length;
    showToast(
      `Exemplo fictício carregado: ${sample.length} NF-e com CBS/IBS e ${sampleIssuesCount} ${
        sampleIssuesCount === 1 ? 'alerta de auditoria' : 'alertas de auditoria'
      }.`,
    );
  };

  const batchAnalysis = useMemo(
    () => analyzeNfeBatch(invoices, { includeCancelledInSummary: includeCancelled }),
    [invoices, includeCancelled],
  );

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((n) => {
      if (cfopFilter !== 'Todos' && !n.itens.some((it) => it.cfop === cfopFilter)) return false;
      if (ncmFilter !== 'Todos' && !n.itens.some((it) => it.ncm === ncmFilter)) return false;
      if (cstFilter !== 'Todos' && !n.itens.some((it) => it.cst === cstFilter)) return false;
      if (!q) return true;
      return `${n.numero} ${n.emitenteNome} ${n.emitenteCnpj} ${n.destinatarioNome} ${n.chaveAcesso} ${n.dataEmissao} ${n.statusLabel}`
        .toLowerCase()
        .includes(q);
    });
  }, [invoices, search, cfopFilter, ncmFilter, cstFilter]);

  const activeInvoices = useMemo(
    () => filterValidNfeInvoices(filteredInvoices, includeCancelled),
    [filteredInvoices, includeCancelled],
  );

  const filteredItems = useMemo(() => {
    const all = activeInvoices.flatMap((n) => n.itens);
    const q = search.trim().toLowerCase();
    return all.filter((it) => {
      if (cfopFilter !== 'Todos' && it.cfop !== cfopFilter) return false;
      if (ncmFilter !== 'Todos' && it.ncm !== ncmFilter) return false;
      if (cstFilter !== 'Todos' && it.cst !== cstFilter) return false;
      if (!q) return true;
      return `${it.nfeNumero} ${it.emitenteNome} ${it.codigo} ${it.descricao} ${it.ncm} ${it.cfop} ${it.cst}`
        .toLowerCase()
        .includes(q);
    });
  }, [activeInvoices, search, cfopFilter, ncmFilter, cstFilter]);

  const filteredAnalysis = useMemo(
    () => analyzeNfeBatch(filteredInvoices, { includeCancelledInSummary: includeCancelled }),
    [filteredInvoices, includeCancelled],
  );

  const supplierSummary = useMemo(
    () => aggregateNfeBySupplier(filteredInvoices, includeCancelled),
    [filteredInvoices, includeCancelled],
  );

  const cfopSummary = useMemo(
    () => aggregateNfeByCfop(filteredInvoices, includeCancelled),
    [filteredInvoices, includeCancelled],
  );

  const isFiltered =
    search.trim().length > 0 ||
    cfopFilter !== 'Todos' ||
    ncmFilter !== 'Todos' ||
    cstFilter !== 'Todos';

  const stats = useMemo(
    () => computeNfeSummaryStats(filteredInvoices, includeCancelled, filteredItems.length),
    [filteredInvoices, includeCancelled, filteredItems.length],
  );

  const hasData = invoices.length > 0;

  return (
    <div>
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <ToolHeader
        category="Planilhas & Notas"
        title="Converter XML de NF-e"
        highlight="para Excel em Lote"
        description="Extraia notas fiscais eletrônicas (NF-e e NFC-e), tributos (ICMS, IPI, PIS, COFINS, CBS e IBS) e todos os itens (NCM e CFOP) em planilhas .xlsx prontas."
        compact={hasData}
      />

      {/* Dropzone */}
      <div className="mx-auto mb-6 max-w-4xl">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`group cursor-pointer rounded-2xl border-2 border-dashed transition-all ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50/70'
              : 'border-slate-300 bg-white hover:border-emerald-400 hover:bg-slate-50/60'
          } ${hasData ? 'px-5 py-4' : 'px-6 py-10'} shadow-xs`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xml,.zip,text/xml,application/xml,application/zip,application/x-zip-compressed"
            multiple
            onChange={handleChange}
            className="hidden"
          />

          {hasData ? (
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {isReadingZip
                      ? 'Descompactando arquivos .zip localmente...'
                      : 'Adicionar mais arquivos XML ou lotes .zip de NF-e / NFC-e'}
                  </p>
                  <p className="text-xs text-slate-500">
                    Arraste mais notas soltas ou compactadas em .zip para somar no mesmo Excel
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 tabular-nums">
                  {invoices.length}/200 arquivos
                </span>
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
                  Selecionar XML / ZIP
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-sm">
                <FileCode2 className="h-7 w-7" />
              </div>
              <p className="mt-4 text-base font-semibold text-slate-900 sm:text-lg">
                {isReadingZip
                  ? 'Descompactando lote .zip localmente...'
                  : 'Arraste seus arquivos XML ou um lote .zip de NF-e / NFC-e aqui'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                ou <span className="font-semibold text-emerald-600 underline">clique para selecionar</span> — aceita arquivos <code className="font-mono text-xs text-slate-700">.xml</code> soltos ou pastas compactadas em <code className="font-mono text-xs text-slate-700">.zip</code>
              </p>
            </div>
          )}
        </div>

        <p className="mt-2.5 text-center text-xs text-slate-600">
          Limites por lote: até <strong>200 XMLs</strong> • <strong>5 MB</strong> por XML •{' '}
          <strong>25 MB</strong> por .zip (<strong>40 MB</strong> descompactados)
        </p>

        {!hasData && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Extrai: Chave 44 dígitos • Emitente/CNPJ • ICMS/IPI/PIS/COFINS • Itens com NCM e CFOP
            </p>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              Testar com 2 NF-e de exemplo
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {hasData ? (
        <div className="space-y-6 pb-4">
          {isSampleData && (
            <div
              role="status"
              className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <span>
                  <strong>Exemplo fictício carregado:</strong> 2 NF-e demonstrativas contendo tags de{' '}
                  <strong>CBS e IBS</strong> (NT 2025.002) e{' '}
                  <strong>1 nota cancelada (cStat 101)</strong>, automaticamente excluída dos totais.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('auditoria')}
                className="shrink-0 cursor-pointer self-start rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 sm:self-auto"
              >
                Ver auditoria ({filteredAnalysis.issues.length})
              </button>
            </div>
          )}

          {(stats.cancelledCount > 0 || batchAnalysis.cancelledCount > 0) && (
            <div
              role="status"
              className={`flex flex-col gap-2 rounded-2xl border px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between ${
                includeCancelled
                  ? 'border-amber-300 bg-amber-50/90 text-amber-950'
                  : 'border-rose-200 bg-rose-50/70 text-rose-950'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    includeCancelled
                      ? 'bg-amber-200 text-amber-950'
                      : 'bg-rose-200/80 text-rose-950'
                  }`}
                >
                  {stats.cancelledCount === 0 && batchAnalysis.cancelledCount > 0
                    ? `${batchAnalysis.cancelledCount} ${batchAnalysis.cancelledCount === 1 ? 'cancelada no lote' : 'canceladas no lote'} (oculta pelo filtro)`
                    : includeCancelled
                      ? `Inclui ${stats.cancelledCount} ${stats.cancelledCount === 1 ? 'cancelada' : 'canceladas'}`
                      : `${stats.excludedCancelledCount} ${stats.excludedCancelledCount === 1 ? 'cancelada excluída' : 'canceladas excluídas'} dos totais`}
                </span>
                <span>
                  {stats.cancelledCount === 0 && batchAnalysis.cancelledCount > 0
                    ? 'Nenhuma nota corresponde ao filtro atual; limpe a busca para visualizar o lote completo.'
                    : includeCancelled
                      ? 'Atenção: os totais, resumos e exportações abaixo incluem notas canceladas/denegadas.'
                      : 'Notas canceladas ou denegadas (SEFAZ) não somam em Valor Total, Tributos, Itens nem exportações.'}
                </span>
              </div>
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={includeCancelled}
                  onChange={(e) => setIncludeCancelled(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                <span>Incluir canceladas nos totais</span>
              </label>
            </div>
          )}

          {/* KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-600">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  {includeCancelled ? 'Notas (inclui canceladas)' : 'Notas Válidas'}
                  {isFiltered && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold normal-case text-emerald-800">
                      Filtrado
                    </span>
                  )}
                </span>
                <ReceiptText className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-slate-900">{stats.count}</p>
              <p className="mt-1 text-xs text-slate-500">
                {stats.excludedCancelledCount > 0
                  ? `${invoices.length}/200 arquivos (${stats.excludedCancelledCount} cancelada excluída)`
                  : `${invoices.length}/200 arquivos carregados`}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  Valor Total (NF-e)
                  {stats.includesCancelled && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold normal-case text-amber-900">
                      Inclui canceladas
                    </span>
                  )}
                  {isFiltered && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold normal-case text-emerald-800">
                      Filtrado
                    </span>
                  )}
                </span>
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-emerald-600">
                {formatBRL(stats.totalValue)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {stats.includesCancelled
                  ? 'Inclui notas canceladas (opção ativa)'
                  : 'Soma das notas válidas'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  Tributos Destacados
                  {stats.includesCancelled && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold normal-case text-amber-900">
                      Inclui canceladas
                    </span>
                  )}
                  {isFiltered && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold normal-case text-emerald-800">
                      Filtrado
                    </span>
                  )}
                </span>
                <FileText className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-slate-900">
                {formatBRL(stats.totalTaxes)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stats.totalCbsIbs > 0
                  ? `CBS + IBS: ${formatBRL(stats.totalCbsIbs)} • + legados`
                  : 'ICMS, IPI, PIS e COFINS'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span className="inline-flex flex-wrap items-center gap-1.5">
                  Itens / Produtos
                  {isFiltered && (
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold normal-case text-emerald-800">
                      Filtrado
                    </span>
                  )}
                </span>
                <Package className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-slate-900">{stats.totalItems}</p>
              <p className="mt-1 text-xs text-slate-400">
                {stats.includesCancelled
                  ? 'Itens de todas as notas (inclui canceladas)'
                  : 'Itens de notas válidas (NCM/CFOP)'}
              </p>
            </div>
          </div>

          <AdSlot slotId="utilia-nfe-abaixo-resumo" label="Publicidade" format="horizontal" />

          {/* Barra de exportação */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Exportar relatório fiscal</h2>
              <p className="text-xs text-slate-500">
                O Excel inclui 6 abas: &ldquo;Notas Fiscais&rdquo;, &ldquo;Itens&rdquo; (c/ CST), &ldquo;Por Fornecedor&rdquo;, &ldquo;Por CFOP&rdquo;, &ldquo;Resumo Mensal&rdquo; e &ldquo;Auditoria Fiscal&rdquo;.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={activeInvoices.length === 0}
                title={
                  activeInvoices.length === 0
                    ? 'Nenhuma nota válida corresponde ao filtro atual para exportar'
                    : undefined
                }
                onClick={async () => {
                  await exportNfeToExcel(filteredInvoices, { includeCancelled });
                  trackExportDownload('xml-nfe-excel', 'xlsx');
                  showToast('Planilha Excel de NF-e gerada com sucesso!');
                }}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none sm:w-auto sm:py-2.5"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Baixar Excel (.xlsx)
                <Download className="h-3.5 w-3.5 opacity-80" />
              </button>
              <button
                type="button"
                disabled={activeInvoices.length === 0}
                onClick={() => {
                  exportNfeToCsv(filteredInvoices, { includeCancelled });
                  trackExportDownload('xml-nfe-excel', 'csv');
                  showToast('CSV de NF-e baixado com sucesso!');
                }}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              >
                <FileText className="h-4 w-4 text-slate-500" />
                CSV (BR)
              </button>
              <button
                type="button"
                disabled={activeInvoices.length === 0}
                onClick={async () => {
                  const summary = [
                    'Resumo XML NF-e — Utilia',
                    `• Notas fiscais: ${stats.count} (${stats.totalItems} itens)${
                      stats.excludedCancelledCount > 0
                        ? ` — ${stats.excludedCancelledCount} cancelada(s) excluída(s)`
                        : stats.includesCancelled
                          ? ' — inclui canceladas'
                          : ''
                    }`,
                    `• Valor total: ${formatBRL(stats.totalValue)}`,
                    `• Tributos destacados: ${formatBRL(stats.totalTaxes)}${
                      stats.totalCbsIbs > 0 ? ` (CBS+IBS: ${formatBRL(stats.totalCbsIbs)})` : ''
                    }`,
                    'Processado localmente em https://useutilia.com.br/ferramentas/xml-nfe-excel',
                  ].join('\n');
                  const ok = await copyToClipboard(summary);
                  if (ok) {
                    trackExportDownload('xml-nfe-excel', 'copy_summary');
                    setCopiedSummary(true);
                    showToast('Resumo das notas copiado!');
                    window.setTimeout(() => setCopiedSummary(false), 2500);
                  }
                }}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-500" />
                    Copiar resumo
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setInvoices([]);
                  setIsSampleData(false);
                  setSearch('');
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
                Limpar
              </button>
            </div>
          </div>

          {/* Tabela com abas Notas vs Itens */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('notas')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeTab === 'notas'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Notas ({filteredInvoices.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('itens')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeTab === 'itens'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Itens ({filteredItems.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('fornecedores')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeTab === 'fornecedores'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Por Fornecedor ({supplierSummary.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('cfop')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeTab === 'cfop'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Por CFOP ({cfopSummary.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('auditoria')}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    activeTab === 'auditoria'
                      ? 'bg-slate-900 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Auditoria & Mensal ({filteredAnalysis.issues.length})
                </button>
              </div>

              <div className="relative flex-1 max-w-sm">
                <label htmlFor="nfe-search" className="sr-only">
                  Buscar por emitente, CNPJ, número da NF, NCM ou produto
                </label>
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="nfe-search"
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filtrar NF, CNPJ, NCM..."
                  title="Buscar por emitente, CNPJ, número da NF, NCM ou produto"
                  aria-label="Buscar notas fiscais ou itens"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-slate-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Filtros fiscais por CFOP, NCM e CST/CSOSN */}
            {(batchAnalysis.distinctCfops.length > 0 ||
              batchAnalysis.distinctNcms.length > 0 ||
              batchAnalysis.distinctCsts.length > 0) && (
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white px-4 py-2.5 text-xs">
                <span className="font-semibold text-slate-600">Filtros fiscais:</span>
                <select
                  aria-label="Filtrar por CFOP"
                  value={cfopFilter}
                  onChange={(e) => setCfopFilter(e.target.value)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                >
                  <option value="Todos">Todos os CFOPs</option>
                  {batchAnalysis.distinctCfops.map((c) => (
                    <option key={c} value={c}>
                      CFOP {c}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filtrar por NCM"
                  value={ncmFilter}
                  onChange={(e) => setNcmFilter(e.target.value)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                >
                  <option value="Todos">Todos os NCMs</option>
                  {batchAnalysis.distinctNcms.map((n) => (
                    <option key={n} value={n}>
                      NCM {n}
                    </option>
                  ))}
                </select>
                {batchAnalysis.distinctCsts.length > 0 && (
                  <select
                    aria-label="Filtrar por CST ou CSOSN"
                    value={cstFilter}
                    onChange={(e) => setCstFilter(e.target.value)}
                    className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    <option value="Todos">Todos os CST/CSOSN</option>
                    {batchAnalysis.distinctCsts.map((s) => (
                      <option key={s} value={s}>
                        CST/CSOSN {s}
                      </option>
                    ))}
                  </select>
                )}
                {(cfopFilter !== 'Todos' || ncmFilter !== 'Todos' || cstFilter !== 'Todos') && (
                  <button
                    type="button"
                    onClick={() => {
                      setCfopFilter('Todos');
                      setNcmFilter('Todos');
                      setCstFilter('Todos');
                    }}
                    className="cursor-pointer font-semibold text-emerald-700 hover:underline"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            )}

            <div className="overflow-x-auto">
              {activeTab === 'notas' ? (
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Data</th>
                      <th className="px-4 py-3">Nº / Série</th>
                      <th className="px-4 py-3">Emitente</th>
                      <th className="px-4 py-3">Destinatário</th>
                      <th className="px-4 py-3 text-right">Tributos</th>
                      <th className="px-4 py-3 text-right">Total NF</th>
                      <th className="px-3 py-3 text-center">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredInvoices.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-600">
                          <p>Nenhuma nota fiscal encontrada para &ldquo;{search}&rdquo;.</p>
                          <button
                            type="button"
                            onClick={() => setSearch('')}
                            className="mt-2 cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            Limpar busca
                          </button>
                        </td>
                      </tr>
                    ) : (
                      filteredInvoices.map((n) => {
                        const cancelled = isCancelledOrDeniedNfe(n);
                        const excluded = cancelled && !includeCancelled;
                        return (
                      <tr
                        key={n.id}
                        className={excluded ? 'bg-rose-50/35 text-slate-500' : 'hover:bg-slate-50/70'}
                      >
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-600">
                          {n.dataEmissao}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="font-semibold text-slate-900">{n.numero}</span>
                          <span className="ml-1.5 text-xs text-slate-400">Sér. {n.serie}</span>
                          <div className="flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
                            <span>{n.modelo}</span>
                            {cancelled && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  excluded
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {excluded ? `${n.statusLabel} • fora dos totais` : `${n.statusLabel} • incluída`}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{n.emitenteNome}</div>
                          <div className="text-xs text-slate-500">
                            {n.emitenteCnpj} • {n.emitenteUf}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-700">{n.destinatarioNome}</div>
                          <div className="text-xs text-slate-400">{n.destinatarioDoc}</div>
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 text-right tabular-nums ${
                            excluded ? 'line-through text-slate-400' : 'text-slate-600'
                          }`}
                        >
                          {formatBRL(n.valorTributosTotal)}
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums ${
                            excluded ? 'line-through text-slate-400' : 'text-emerald-700'
                          }`}
                        >
                          {formatBRL(n.valorTotal)}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setInvoices((prev) => prev.filter((item) => item.id !== n.id))
                            }
                            className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Remover esta nota"
                            aria-label={`Remover nota ${n.numero}`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              ) : activeTab === 'itens' ? (
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">NF</th>
                      <th className="px-4 py-3">Produto / Descrição</th>
                      <th className="px-4 py-3">NCM</th>
                      <th className="px-4 py-3">CFOP</th>
                      <th className="px-4 py-3">CST</th>
                      <th className="px-4 py-3 text-right">Qtd.</th>
                      <th className="px-4 py-3 text-right">Unitário</th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-600">
                          <p>Nenhum item encontrado para &ldquo;{search}&rdquo;.</p>
                          <button
                            type="button"
                            onClick={() => setSearch('')}
                            className="mt-2 cursor-pointer text-xs font-semibold text-emerald-700 hover:underline"
                          >
                            Limpar busca
                          </button>
                        </td>
                      </tr>
                    ) : (
                      filteredItems.map((it) => (
                      <tr key={it.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-700">
                          #{it.nfeNumero}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{it.descricao}</div>
                          <div className="text-xs text-slate-400">
                            Cód.: {it.codigo} • {it.emitenteNome}
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                          {it.ncm}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                          {it.cfop}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">
                          {it.cst}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                          {it.quantidade} {it.unidade}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                          {formatBRL(it.valorUnitario)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-slate-900">
                          {formatBRL(it.valorTotal)}
                        </td>
                      </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : activeTab === 'fornecedores' ? (
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Fornecedor / Emitente</th>
                      <th className="px-4 py-3">UF</th>
                      <th className="px-4 py-3 text-right">Notas</th>
                      <th className="px-4 py-3 text-right">Itens</th>
                      <th className="px-4 py-3 text-right">Tributos</th>
                      <th className="px-4 py-3 text-right">Total NF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supplierSummary.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-600">
                          Nenhum fornecedor encontrado para o filtro atual.
                        </td>
                      </tr>
                    ) : (
                      supplierSummary.map((s) => (
                        <tr key={`${s.emitenteCnpj}-${s.emitenteNome}`} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900">{s.emitenteNome}</div>
                            <div className="text-xs text-slate-500">{s.emitenteCnpj}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-slate-600">{s.emitenteUf}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">
                            {s.qtdNotas}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                            {s.qtdItens}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                            {formatBRL(s.valorTributosLegados + s.valorCbs + s.valorIbs)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">
                            {formatBRL(s.valorTotal)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : activeTab === 'cfop' ? (
                <table className="w-full min-w-[740px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">CFOP</th>
                      <th className="px-4 py-3">Natureza / Operação</th>
                      <th className="px-4 py-3 text-right">Notas</th>
                      <th className="px-4 py-3 text-right">Itens</th>
                      <th className="px-4 py-3 text-right">Valor Bruto</th>
                      <th className="px-4 py-3 text-right">Valor Líquido</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cfopSummary.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-600">
                          Nenhum CFOP encontrado para o filtro atual.
                        </td>
                      </tr>
                    ) : (
                      cfopSummary.map((c) => (
                        <tr key={c.cfop} className="hover:bg-slate-50/70">
                          <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-slate-900">
                            {c.cfop}
                          </td>
                          <td className="px-4 py-3 text-slate-700">{c.descricaoCfop}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-700">
                            {c.qtdNotas}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                            {c.qtdItens}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                            {formatBRL(c.valorProdutos)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">
                            {formatBRL(c.valorLiquido)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                <div className="space-y-5 p-5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Relatório de Inconsistências Fiscais ({filteredAnalysis.issues.length})
                    </h3>
                    {filteredAnalysis.issues.length === 0 ? (
                      batchAnalysis.issues.length > 0 ? (
                        <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
                          <p className="font-semibold">
                            Nenhuma inconsistência nas notas visíveis pelo filtro atual — mas existem{' '}
                            {batchAnalysis.issues.length}{' '}
                            {batchAnalysis.issues.length === 1 ? 'alerta' : 'alertas'} no lote completo
                            {batchAnalysis.cancelledCount > 0
                              ? ` (incluindo ${batchAnalysis.cancelledCount} ${batchAnalysis.cancelledCount === 1 ? 'nota cancelada' : 'notas canceladas'} oculta pelo filtro)`
                              : ''}
                            .
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setSearch('');
                              setCfopFilter('Todos');
                              setNcmFilter('Todos');
                              setCstFilter('Todos');
                            }}
                            className="mt-1.5 cursor-pointer font-bold text-amber-950 underline hover:text-emerald-800"
                          >
                            Limpar filtros para ver toda a auditoria
                          </button>
                        </div>
                      ) : (
                        <p className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-xs font-medium text-emerald-900">
                          Nenhuma inconsistência detectada no lote (sem notas canceladas, duplicidades de número/série ou divergências de soma de itens/vProd).
                        </p>
                      )
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {filteredAnalysis.issues.map((issue) => (
                          <li
                            key={issue.id}
                            className={`rounded-xl border px-4 py-2.5 text-xs ${
                              issue.severity === 'alta'
                                ? 'border-rose-200 bg-rose-50/60 text-rose-900'
                                : issue.severity === 'media'
                                  ? 'border-amber-200 bg-amber-50/60 text-amber-950'
                                  : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            <strong>
                              [{issue.category}] NF #{issue.nfeNumero} — {issue.emitenteNome}:
                            </strong>{' '}
                            {issue.message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                      Consolidação Mensal ({filteredAnalysis.monthlySummary.length}{' '}
                      {filteredAnalysis.monthlySummary.length === 1 ? 'período' : 'períodos'})
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-[620px] text-left text-xs">
                        <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Mês</th>
                            <th className="px-3 py-2.5 text-right font-semibold">Notas</th>
                            <th className="px-3 py-2.5 text-right font-semibold">Produtos</th>
                            <th className="px-3 py-2.5 text-right font-semibold">Tributos Leg.</th>
                            <th className="px-3 py-2.5 text-right font-semibold">CBS + IBS</th>
                            <th className="px-3 py-2.5 text-right font-semibold">Total NF</th>
                            <th className="px-4 py-2.5 text-right font-semibold">Vs. Mês Ant.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filteredAnalysis.monthlySummary.map((m) => (
                            <tr key={m.ym} className="hover:bg-slate-50/70">
                              <td className="px-4 py-2.5 font-bold text-slate-900">{m.label}</td>
                              <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                                {m.qtdNotas}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">
                                {formatBRL(m.valorProdutos)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-600">
                                {formatBRL(m.valorTributosLegados)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-600">
                                {formatBRL(m.valorCbs + m.valorIbs)}
                              </td>
                              <td className="whitespace-nowrap px-3 py-2.5 text-right font-bold tabular-nums text-emerald-700">
                                {formatBRL(m.valorTotal)}
                              </td>
                              <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-slate-600">
                                {m.deltaPercentVsPrev === null
                                  ? '—'
                                  : `${m.deltaPercentVsPrev > 0 ? '+' : ''}${formatPercentBR(m.deltaPercentVsPrev, 1)}`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="py-4">
          <AdSlot slotId="utilia-nfe-abaixo-resumo" label="Publicidade" format="horizontal" />
        </div>
      )}

      <div className="mx-auto max-w-6xl">
        <CalculationFeedbackBar toolName="Conversor XML NF-e para Excel" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['xml-nfe-excel']} />
      <RelatedTools currentToolId="xml-nfe-excel" />
      <ToolFaq title="Dúvidas sobre XML de NF-e para Excel" items={NFE_FAQ} />
    </div>
  );
}
