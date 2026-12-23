import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Scissors,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import { RelatedTools } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { TOOL_GUIDES } from '../data/toolGuides';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  extractPdfPages,
  formatFileSize,
  generateSamplePdfFiles,
  InspectedPdf,
  inspectPdfFile,
  mergePdfFiles,
  parsePageRanges,
} from '../utils/pdf/pdfTools';

const PDF_FAQ: FaqEntry[] = [
  {
    question: 'Posso juntar contratos, boletos ou documentos sigilosos com segurança?',
    answer:
      'Sim! Diferente de sites comuns que fazem upload dos seus PDFs para servidores externos, o PDF Privado da Utilia processa tudo na memória do seu próprio navegador. Nenhum arquivo é enviado pela internet.',
  },
  {
    question: 'Como informar quais páginas quero extrair ao dividir um PDF?',
    answer:
      'Use números separados por vírgula e intervalos com hífen. Por exemplo: "1-3, 5" gera um novo PDF contendo as páginas 1, 2, 3 e 5 do documento original.',
  },
  {
    question: 'Existe limite de quantidade de arquivos ou marca d’água?',
    answer:
      'Não colocamos nenhuma marca d’água. Para evitar travamentos no navegador, o limite de segurança é de até 30 arquivos PDF por operação (máximo de 50 MB por arquivo e 100 MB no total).',
  },
];

export function PdfPrivadoPage() {
  usePageMeta({
    title: 'Juntar e Dividir PDF Grátis e Seguro Sem Upload | Utilia',
    description:
      'Una vários arquivos PDF ou extraia páginas específicas 100% no seu navegador. Ideal para contratos, boletos e documentos financeiros com privacidade absoluta.',
  });

  const [mode, setMode] = useState<'merge' | 'split'>('merge');
  const [mergeFiles, setMergeFiles] = useState<InspectedPdf[]>([]);
  const [splitFile, setSplitFile] = useState<InspectedPdf | null>(null);
  const [rangeSpec, setRangeSpec] = useState('1-2');
  const [isDragging, setIsDragging] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 3500);
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const pdfs = Array.from(fileList).filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (pdfs.length === 0) {
      setErrorMsg('Envie arquivos no formato .pdf.');
      return;
    }

    if (mode === 'merge' && mergeFiles.length + pdfs.length > 30) {
      setErrorMsg('Limite de segurança: selecione no máximo 30 arquivos PDF por operação.');
      return;
    }
    const oversized = pdfs.find((f) => f.size > 50 * 1024 * 1024);
    if (oversized) {
      setErrorMsg(`O arquivo "${oversized.name}" ultrapassa o limite de 50 MB por PDF no navegador.`);
      return;
    }
    const totalBytes = pdfs.reduce((acc, f) => acc + f.size, 0);
    if (totalBytes > 100 * 1024 * 1024) {
      setErrorMsg('Os PDFs selecionados ultrapassam 100 MB no total. Processe em lotes menores para evitar falta de memória.');
      return;
    }

    setErrorMsg(null);
    setIsBusy(true);
    try {
      const inspected = await Promise.all(pdfs.map((f) => inspectPdfFile(f)));
      if (mode === 'merge') {
        setMergeFiles((prev) => [...prev, ...inspected]);
        showToast(`${inspected.length} PDF(s) adicionados à fila.`);
      } else {
        const chosen = inspected[0];
        setSplitFile(chosen);
        setRangeSpec(chosen.pageCount > 1 ? `1-${Math.min(2, chosen.pageCount)}` : '1');
        showToast(`PDF carregado (${chosen.pageCount} páginas).`);
      }
    } catch {
      setErrorMsg('Não foi possível ler um dos arquivos PDF. Verifique se não está corrompido.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
      e.target.value = '';
    }
  };

  const moveItem = (idx: number, delta: -1 | 1) => {
    setMergeFiles((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleLoadSamples = async () => {
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const samples = await generateSamplePdfFiles();
      if (mode === 'merge') {
        setMergeFiles(samples);
        showToast('2 PDFs de exemplo gerados localmente (5 páginas no total).');
      } else {
        setSplitFile(samples[0]);
        setRangeSpec('1-2');
        showToast('PDF de exemplo gerado localmente (3 páginas).');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleMerge = async () => {
    if (mergeFiles.length < 2) {
      setErrorMsg('Adicione pelo menos 2 arquivos PDF para juntar.');
      return;
    }
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const totalPages = await mergePdfFiles(mergeFiles);
      showToast(`PDF unificado baixado com sucesso (${totalPages} páginas)!`);
    } catch {
      setErrorMsg('Erro ao unificar os arquivos PDF.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSplit = async () => {
    if (!splitFile) return;
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const count = await extractPdfPages(splitFile, rangeSpec);
      showToast(`Novo PDF baixado com ${count} ${count === 1 ? 'página' : 'páginas'}!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao extrair páginas.');
    } finally {
      setIsBusy(false);
    }
  };

  const totalMergePages = mergeFiles.reduce((acc, f) => acc + f.pageCount, 0);

  const rangePreview = (() => {
    if (!splitFile) return null;
    try {
      const indices = parsePageRanges(rangeSpec, splitFile.pageCount);
      return { ok: true as const, pages: indices.map((i) => i + 1) };
    } catch (err) {
      return {
        ok: false as const,
        message: err instanceof Error ? err.message : 'Intervalo inválido.',
      };
    }
  })();

  return (
    <div>
      <ToolHeader
        category="Documentos PDF"
        title="PDF Privado —"
        highlight="Juntar e Dividir Sem Upload"
        description="Unifique contratos, notas e boletos ou extraia apenas as páginas desejadas. Tudo roda 100% no seu navegador com zero envio de arquivos."
      />

      {toast && (
        <div className="mx-auto mb-4 max-w-4xl">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Fechar aviso"
              className="cursor-pointer rounded-md p-1 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Seletor de Modo */}
      <div className="mx-auto mb-6 flex max-w-4xl justify-center">
        <div className="grid w-full grid-cols-1 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setMode('merge');
              setErrorMsg(null);
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:py-2 ${
              mode === 'merge'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FilePlus2 className="h-4 w-4 shrink-0" />
            Juntar PDFs
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('split');
              setErrorMsg(null);
              if (!splitFile && mergeFiles.length > 0) {
                const first = mergeFiles[0];
                setSplitFile(first);
                setRangeSpec(first.pageCount > 1 ? `1-${Math.min(2, first.pageCount)}` : '1');
              }
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all sm:py-2 ${
              mode === 'split'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Scissors className="h-4 w-4 shrink-0" />
            Dividir / Extrair Páginas
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-4xl space-y-6">
        {/* Dropzone */}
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
          className={`cursor-pointer rounded-2xl border-2 border-dashed px-6 py-9 text-center transition-all ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50/70'
              : 'border-slate-300 bg-white hover:border-emerald-400 hover:bg-slate-50/60'
          } shadow-xs`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            multiple={mode === 'merge'}
            onChange={handleInputChange}
            className="hidden"
          />
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-sm">
            <UploadCloud className="h-6 w-6" />
          </div>
          <p className="mt-3.5 text-base font-semibold text-slate-900">
            {isBusy
              ? 'Processando PDF localmente...'
              : mode === 'merge'
                ? 'Arraste 2 ou mais arquivos PDF para juntar'
                : 'Arraste 1 arquivo PDF para extrair páginas'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            ou <span className="font-semibold text-emerald-600 underline">clique para selecionar</span> do seu computador
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleLoadSamples}
            disabled={isBusy}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
          >
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            {mode === 'merge' ? 'Gerar 2 PDFs de exemplo' : 'Gerar PDF de exemplo (3 págs.)'}
          </button>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Área de Ação: JUNTAR */}
        {mode === 'merge' && mergeFiles.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Ordem dos arquivos ({mergeFiles.length} PDFs • {totalMergePages} páginas)
                </h2>
                <p className="text-xs text-slate-500">
                  Use as setas para reordenar antes de gerar o PDF unificado.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMergeFiles([])}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar lista
              </button>
            </div>

            <ul className="divide-y divide-slate-100">
              {mergeFiles.map((item, idx) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                      {idx + 1}
                    </span>
                    <FileText className="h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.fileName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.pageCount} {item.pageCount === 1 ? 'página' : 'páginas'} •{' '}
                        {formatFileSize(item.sizeBytes)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      title="Mover para cima"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === mergeFiles.length - 1}
                      className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      title="Mover para baixo"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMergeFiles((prev) => prev.filter((f) => f.id !== item.id))
                      }
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Remover PDF"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleMerge}
                disabled={isBusy || mergeFiles.length < 2}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-2.5"
              >
                <Download className="h-4 w-4" />
                {isBusy ? 'Gerando PDF...' : `Juntar ${mergeFiles.length} PDFs e Baixar`}
              </button>
            </div>
          </div>
        )}

        {/* Área de Ação: DIVIDIR / EXTRAIR */}
        {mode === 'split' && splitFile && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{splitFile.fileName}</h2>
                  <p className="text-xs text-slate-500">
                    {splitFile.pageCount} {splitFile.pageCount === 1 ? 'página' : 'páginas'} •{' '}
                    {formatFileSize(splitFile.sizeBytes)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSplitFile(null)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                title="Remover arquivo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <label className="block text-xs font-semibold text-slate-700">
                Páginas ou intervalos a extrair (total disponível: 1 a {splitFile.pageCount})
              </label>
              <input
                type="text"
                value={rangeSpec}
                onChange={(e) => setRangeSpec(e.target.value)}
                placeholder="Ex.: 1-2, 3"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
              />

              {rangePreview && (
                <p
                  className={`text-xs font-medium ${
                    rangePreview.ok ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  {rangePreview.ok
                    ? `Prévia: serão extraídas ${rangePreview.pages.length} ${
                        rangePreview.pages.length === 1 ? 'página' : 'páginas'
                      } (${rangePreview.pages.slice(0, 12).join(', ')}${
                        rangePreview.pages.length > 12 ? '...' : ''
                      }).`
                    : rangePreview.message}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setRangeSpec('1')}
                  className="cursor-pointer rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                >
                  Apenas 1ª página
                </button>
                {splitFile.pageCount > 1 && (
                  <button
                    type="button"
                    onClick={() => setRangeSpec(String(splitFile.pageCount))}
                    className="cursor-pointer rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                  >
                    Última página ({splitFile.pageCount})
                  </button>
                )}
                {splitFile.pageCount >= 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setRangeSpec(`1-${Math.ceil(splitFile.pageCount / 2)}`)
                    }
                    className="cursor-pointer rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                  >
                    Primeira metade
                  </button>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleSplit}
                disabled={isBusy || (rangePreview !== null && !rangePreview.ok)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-2.5"
              >
                <Scissors className="h-4 w-4" />
                {isBusy ? 'Extraindo...' : 'Extrair Páginas e Baixar PDF'}
              </button>
            </div>
          </div>
        )}

        <AdSlot slotId="utilia-pdf-abaixo-acao" label="Publicidade" format="horizontal" />
        <CalculationFeedbackBar toolName="PDF Privado (Juntar e Dividir)" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['pdf-privado']} />
      <RelatedTools currentToolId="pdf-privado" />
      <ToolFaq title="Dúvidas sobre o PDF Privado" items={PDF_FAQ} />
    </div>
  );
}
