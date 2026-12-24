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
import { usePageMeta } from '../hooks/usePageMeta';
import { copyToClipboard } from '../utils/clipboard';
import { formatBRL } from '../utils/extrato/cleaner';
import { decodeFileBuffer } from '../utils/extrato/encoding';
import {
  aggregateNfeByCfop,
  aggregateNfeBySupplier,
  exportNfeToCsv,
  exportNfeToExcel,
} from '../utils/nfe/nfeExporter';
import { NfeInvoice, parseNfeXml } from '../utils/nfe/nfeParser';
import {
  extractXmlsFromZip,
  MAX_XML_BATCH_BYTES,
  MAX_XML_SINGLE_BYTES,
} from '../utils/nfe/nfeZip';
import { getSampleNfeInvoices } from '../utils/nfe/sampleNfe';

const NFE_FAQ: FaqEntry[] = [
  {
    question: 'Quais modelos de nota fiscal XML são suportados?',
    answer:
      'Suporta XML padrão SEFAZ (versões 3.10 e 4.00) de NF-e (modelo 55) e NFC-e (modelo 65), tanto arquivos autorizados (<nfeProc>) quanto XMLs puros (<NFe>), soltos ou compactados dentro de arquivos .zip.',
  },
  {
    question: 'Quais abas vêm na planilha Excel gerada?',
    answer:
      'A planilha .xlsx traz 4 abas prontas: "Notas Fiscais" (emitente, destinatário, chave, tributos legados e CBS/IBS), "Itens das Notas" (produtos com NCM e CFOP), "Por Fornecedor" (totais consolidados por CNPJ) e "Por CFOP" (totais por código fiscal de operação).',
  },
  {
    question: 'Posso enviar um arquivo .zip com dezenas ou centenas de XMLs?',
    answer:
      'Sim! O .zip é descompactado 100% na memória do seu navegador (sem upload). Por segurança e fluidez, o limite é de até 200 XMLs por lote (até 5 MB por XML e 40 MB descompactados).',
  },
];

export function XmlNfePage() {
  usePageMeta({
    title: 'Converter XML de NF-e para Excel (.xlsx) Grátis em Lote | Utilia',
    description:
      'Extraia notas fiscais eletrônicas (XML NF-e e NFC-e) em lote para Excel com aba de notas, tributos (ICMS, PIS, COFINS, IPI) e itens detalhados (NCM e CFOP). Zero upload.',
  });

  const [invoices, setInvoices] = useState<NfeInvoice[]>([]);
  const [activeTab, setActiveTab] = useState<'notas' | 'itens' | 'fornecedores' | 'cfop'>('notas');
  const [search, setSearch] = useState('');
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
      return;
    }

    setErrorMsg(null);
    if (zipFiles.length > 0) setIsReadingZip(true);

    const xmlPayloads: { name: string; buffer: ArrayBuffer }[] = [];
    const errors: string[] = [];
    let batchBytes = 0;

    try {
      for (const file of directXmls) {
        if (invoices.length + xmlPayloads.length >= 200) {
          errors.push('Limite de segurança: processe no máximo 200 arquivos XML por lote.');
          break;
        }
        if (file.size > MAX_XML_SINGLE_BYTES) {
          errors.push(`O arquivo "${file.name}" ultrapassa o limite de 5 MB por XML.`);
          continue;
        }
        if (batchBytes + file.size > MAX_XML_BATCH_BYTES) {
          errors.push('O lote ultrapassa 40 MB no total. Processe em lotes menores.');
          break;
        }
        batchBytes += file.size;
        xmlPayloads.push({ name: file.name, buffer: await file.arrayBuffer() });
      }

      for (const zipFile of zipFiles) {
        const remaining = 200 - (invoices.length + xmlPayloads.length);
        const extracted = await extractXmlsFromZip(zipFile, remaining, batchBytes);
        if (extracted.warnings.length > 0) errors.push(...extracted.warnings);
        for (const item of extracted.files) {
          batchBytes += item.buffer.byteLength;
          xmlPayloads.push(item);
        }
      }
    } finally {
      setIsReadingZip(false);
    }

    const parsed: NfeInvoice[] = [];
    for (const payload of xmlPayloads) {
      try {
        const { text } = decodeFileBuffer(payload.buffer);
        parsed.push(parseNfeXml(text, payload.name));
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Erro ao ler ${payload.name}`);
      }
    }

    if (errors.length > 0) setErrorMsg(errors.slice(0, 5).join(' | '));
    if (parsed.length > 0) {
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
    showToast('2 NF-e de exemplo carregadas (4 itens extraídos).');
  };

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((n) =>
      `${n.numero} ${n.emitenteNome} ${n.emitenteCnpj} ${n.destinatarioNome} ${n.chaveAcesso} ${n.dataEmissao}`
        .toLowerCase()
        .includes(q),
    );
  }, [invoices, search]);

  const filteredItems = useMemo(() => {
    const all = invoices.flatMap((n) => n.itens);
    const q = search.trim().toLowerCase();
    if (!q) return all;
    return all.filter((it) =>
      `${it.nfeNumero} ${it.emitenteNome} ${it.codigo} ${it.descricao} ${it.ncm} ${it.cfop}`
        .toLowerCase()
        .includes(q),
    );
  }, [invoices, search]);

  const supplierSummary = useMemo(
    () => aggregateNfeBySupplier(filteredInvoices),
    [filteredInvoices],
  );

  const cfopSummary = useMemo(
    () => aggregateNfeByCfop(filteredInvoices),
    [filteredInvoices],
  );

  const stats = useMemo(() => {
    const totalValue = filteredInvoices.reduce((acc, n) => acc + n.valorTotal, 0);
    const totalTaxes = filteredInvoices.reduce((acc, n) => acc + n.valorTributosTotal, 0);
    const totalItems = filteredInvoices.reduce((acc, n) => acc + n.itens.length, 0);
    return {
      count: filteredInvoices.length,
      totalValue: Math.round(totalValue * 100) / 100,
      totalTaxes: Math.round(totalTaxes * 100) / 100,
      totalItems,
    };
  }, [filteredInvoices]);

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
        description="Extraia notas fiscais eletrônicas (NF-e e NFC-e), tributos (ICMS, IPI, PIS, COFINS) e todos os itens (NCM e CFOP) em planilhas .xlsx prontas — sem enviar nenhum XML para servidores."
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
          {/* KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Notas Carregadas</span>
                <ReceiptText className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-slate-900">{stats.count}</p>
              <p className="mt-1 text-xs text-slate-500">
                {invoices.length}/200 arquivos carregados
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Valor Total (NF-e)</span>
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-emerald-600">
                {formatBRL(stats.totalValue)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Soma do valor total das notas</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Tributos Destacados</span>
                <FileText className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-slate-900">
                {formatBRL(stats.totalTaxes)}
              </p>
              <p className="mt-1 text-xs text-slate-400">ICMS, IPI, PIS e COFINS</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Itens / Produtos</span>
                <Package className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2.5 text-2xl font-bold text-slate-900">{stats.totalItems}</p>
              <p className="mt-1 text-xs text-slate-400">Com NCM, CFOP e unitário</p>
            </div>
          </div>

          <AdSlot slotId="utilia-nfe-abaixo-resumo" label="Publicidade" format="horizontal" />

          {/* Barra de exportação */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Exportar relatório fiscal</h2>
              <p className="text-xs text-slate-500">
                O Excel inclui 4 abas prontas: &ldquo;Notas Fiscais&rdquo;, &ldquo;Itens das Notas&rdquo;, &ldquo;Por Fornecedor&rdquo; e &ldquo;Por CFOP&rdquo;.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={filteredInvoices.length === 0}
                onClick={async () => {
                  await exportNfeToExcel(filteredInvoices);
                  showToast('Planilha Excel de NF-e gerada com sucesso!');
                }}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-2.5"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Baixar Excel (.xlsx)
                <Download className="h-3.5 w-3.5 opacity-80" />
              </button>
              <button
                type="button"
                disabled={filteredInvoices.length === 0}
                onClick={() => {
                  exportNfeToCsv(filteredInvoices);
                  showToast('CSV de NF-e baixado com sucesso!');
                }}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              >
                <FileText className="h-4 w-4 text-slate-500" />
                CSV (BR)
              </button>
              <button
                type="button"
                disabled={filteredInvoices.length === 0}
                onClick={async () => {
                  const summary = [
                    'Resumo XML NF-e — Utilia',
                    `• Notas fiscais: ${stats.count} (${stats.totalItems} itens)`,
                    `• Valor total: ${formatBRL(stats.totalValue)}`,
                    `• Tributos destacados: ${formatBRL(stats.totalTaxes)}`,
                    'Processado localmente em https://useutilia.com.br/ferramentas/xml-nfe-excel',
                  ].join('\n');
                  const ok = await copyToClipboard(summary);
                  if (ok) {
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
                  placeholder="Buscar por emitente, CNPJ, NF, NCM, produto..."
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
                      filteredInvoices.map((n) => (
                      <tr key={n.id} className="hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-3 tabular-nums text-slate-600">
                          {n.dataEmissao}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="font-semibold text-slate-900">{n.numero}</span>
                          <span className="ml-1.5 text-xs text-slate-400">Sér. {n.serie}</span>
                          <div className="text-[11px] text-slate-400">{n.modelo}</div>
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
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-slate-600">
                          {formatBRL(n.valorTributosTotal)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-emerald-700">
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
                      ))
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
              ) : (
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
