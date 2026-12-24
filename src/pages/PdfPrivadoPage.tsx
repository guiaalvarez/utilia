import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  RotateCw,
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
  trackExportDownload,
  trackFileImportSuccess,
  trackToolError,
} from '../utils/analytics';
import {
  extractPdfPages,
  formatFileSize,
  generateSamplePdfFiles,
  ImagePdfPageMode,
  imagesToPdf,
  InspectedPdf,
  inspectPdfFile,
  mergePdfFiles,
  parsePageRanges,
  rotatePdfPages,
} from '../utils/pdf/pdfTools';
import {
  PROCESSING_LIMITS,
  validateFileBatch,
  withProcessingTimeout,
} from '../utils/processingLimits';

const PDF_FAQ: FaqEntry[] = [
  {
    question: 'Posso juntar, dividir, rotacionar ou transformar fotos em PDF com segurança?',
    answer:
      'Sim! Diferente de sites comuns que fazem upload dos seus documentos para servidores externos, o PDF Privado da Utilia processa tudo na memória do seu próprio navegador. Nenhum PDF ou foto é enviado pela internet.',
  },
  {
    question: 'Quais formatos de imagem funcionam em Imagens → PDF?',
    answer:
      'Aceita JPG, JPEG, PNG e WebP. Você pode reordenar as imagens e escolher entre ajustar em folha A4 (retrato ou paisagem) ou manter o tamanho original de cada imagem.',
  },
  {
    question: 'Existe limite de quantidade de arquivos ou marca d’água?',
    answer:
      'Não colocamos nenhuma marca d’água. Para evitar travamentos no navegador, o limite de segurança é de até 30 arquivos por operação (máximo de 50 MB por arquivo e 100 MB no total).',
  },
];

interface QueuedImage {
  id: string;
  file: File;
  fileName: string;
  sizeBytes: number;
}

export function PdfPrivadoPage() {
  usePageMeta({
    title: 'PDF Privado — Juntar, Dividir, Rotacionar e Imagens para PDF | Utilia',
    description:
      'Una PDFs, extraia páginas, rotacione documentos ou transforme fotos (JPG/PNG) em PDF 100% no seu navegador, sem upload e sem marca d’água.',
  });

  const [mode, setMode] = useState<'merge' | 'split' | 'rotate' | 'images'>('merge');
  const [mergeFiles, setMergeFiles] = useState<InspectedPdf[]>([]);
  const [splitFile, setSplitFile] = useState<InspectedPdf | null>(null);
  const [rangeSpec, setRangeSpec] = useState('1-2');
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [rotateScope, setRotateScope] = useState<'all' | 'custom'>('all');
  const [rotateRange, setRotateRange] = useState('1');
  const [imageFiles, setImageFiles] = useState<QueuedImage[]>([]);
  const [imagePageMode, setImagePageMode] = useState<ImagePdfPageMode>('a4-portrait');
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
    const incoming = Array.from(fileList);

    if (mode === 'images') {
      const imgs = incoming.filter((f) => {
        const lower = f.name.toLowerCase();
        return (
          f.type.startsWith('image/') ||
          lower.endsWith('.jpg') ||
          lower.endsWith('.jpeg') ||
          lower.endsWith('.png') ||
          lower.endsWith('.webp')
        );
      });
      if (imgs.length === 0) {
        setErrorMsg('Envie imagens nos formatos JPG, PNG ou WebP.');
        trackToolError('pdf-privado', 'unsupported_format');
        return;
      }
      const existingImgBytes = imageFiles.reduce((a, i) => a + i.sizeBytes, 0);
      const validatedImgs = validateFileBatch(
        imgs,
        imageFiles.length,
        existingImgBytes,
        PROCESSING_LIMITS.pdfImages,
      );
      if (validatedImgs.accepted.length === 0) {
        setErrorMsg(validatedImgs.errors[0] ?? 'Nenhuma imagem válida dentro dos limites.');
        trackToolError('pdf-privado', 'limit');
        return;
      }
      setErrorMsg(validatedImgs.errors.length > 0 ? validatedImgs.errors.slice(0, 3).join(' | ') : null);
      const queued: QueuedImage[] = validatedImgs.accepted.map((f) => ({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file: f,
        fileName: f.name,
        sizeBytes: f.size,
      }));
      setImageFiles((prev) => [...prev, ...queued]);
      trackFileImportSuccess('pdf-privado', queued.length, 'image');
      showToast(`${queued.length} imagem(ns) adicionada(s) à fila.`);
      return;
    }

    const pdfs = incoming.filter((f) => f.name.toLowerCase().endsWith('.pdf'));
    if (pdfs.length === 0) {
      setErrorMsg('Envie arquivos no formato .pdf.');
      trackToolError('pdf-privado', 'unsupported_format');
      return;
    }

    const existingPdfBytes =
      mode === 'merge' ? mergeFiles.reduce((acc, f) => acc + f.sizeBytes, 0) : 0;
    const validatedPdfs = validateFileBatch(
      pdfs,
      mode === 'merge' ? mergeFiles.length : 0,
      existingPdfBytes,
      PROCESSING_LIMITS.pdfPrivado,
    );
    if (validatedPdfs.accepted.length === 0) {
      setErrorMsg(validatedPdfs.errors[0] ?? 'Nenhum PDF válido dentro dos limites de segurança.');
      trackToolError('pdf-privado', 'limit');
      return;
    }

    setErrorMsg(null);
    setIsBusy(true);
    const errors: string[] = [...validatedPdfs.errors];
    try {
      const inspected: InspectedPdf[] = [];
      for (const pdfFile of validatedPdfs.accepted) {
        try {
          const item = await withProcessingTimeout(
            inspectPdfFile(pdfFile),
            PROCESSING_LIMITS.pdfPrivado.maxProcessingMs,
            `leitura do PDF "${pdfFile.name}"`,
          );
          inspected.push(item);
        } catch (err) {
          errors.push(
            err instanceof Error && err.name === 'ProcessingTimeoutError'
              ? err.message
              : `O arquivo "${pdfFile.name}" parece corrompido ou protegido e foi ignorado.`,
          );
        }
      }
      if (errors.length > 0) setErrorMsg(errors.slice(0, 4).join(' | '));
      if (inspected.length > 0) {
        trackFileImportSuccess('pdf-privado', inspected.length, 'pdf');
        if (mode === 'merge') {
          setMergeFiles((prev) => [...prev, ...inspected]);
          showToast(`${inspected.length} PDF(s) adicionados à fila.`);
        } else {
          const chosen = inspected[0];
          setSplitFile(chosen);
          setRangeSpec(chosen.pageCount > 1 ? `1-${Math.min(2, chosen.pageCount)}` : '1');
          setRotateRange('1');
          showToast(`PDF carregado (${chosen.pageCount} páginas).`);
        }
      }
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
      const totalPages = await withProcessingTimeout(
        mergePdfFiles(mergeFiles),
        PROCESSING_LIMITS.pdfPrivado.maxProcessingMs,
        'unificação de PDFs',
      );
      trackExportDownload('pdf-privado', 'pdf');
      showToast(`PDF unificado baixado com sucesso (${totalPages} páginas)!`);
    } catch (err) {
      trackToolError(
        'pdf-privado',
        err instanceof Error && err.name === 'ProcessingTimeoutError' ? 'timeout' : 'runtime',
      );
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao unificar os arquivos PDF.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSplit = async () => {
    if (!splitFile) return;
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const count = await withProcessingTimeout(
        extractPdfPages(splitFile, rangeSpec),
        PROCESSING_LIMITS.pdfPrivado.maxProcessingMs,
        'extração de páginas do PDF',
      );
      trackExportDownload('pdf-privado', 'pdf');
      showToast(`Novo PDF baixado com ${count} ${count === 1 ? 'página' : 'páginas'}!`);
    } catch (err) {
      trackToolError(
        'pdf-privado',
        err instanceof Error && err.name === 'ProcessingTimeoutError' ? 'timeout' : 'validation',
      );
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao extrair páginas.');
    } finally {
      setIsBusy(false);
    }
  };

  const moveImageItem = (idx: number, delta: -1 | 1) => {
    setImageFiles((prev) => {
      const next = [...prev];
      const target = idx + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleRotate = async () => {
    if (!splitFile) return;
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const count = await withProcessingTimeout(
        rotatePdfPages(
          splitFile,
          rotateAngle,
          rotateScope === 'custom' ? rotateRange : undefined,
        ),
        PROCESSING_LIMITS.pdfPrivado.maxProcessingMs,
        'rotação do PDF',
      );
      trackExportDownload('pdf-privado', 'pdf');
      showToast(`PDF rotacionado em ${rotateAngle}° (${count} ${count === 1 ? 'página' : 'páginas'})!`);
    } catch (err) {
      trackToolError(
        'pdf-privado',
        err instanceof Error && err.name === 'ProcessingTimeoutError' ? 'timeout' : 'validation',
      );
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao rotacionar PDF.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleImagesToPdf = async () => {
    if (imageFiles.length === 0) return;
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const count = await withProcessingTimeout(
        imagesToPdf(
          imageFiles.map((i) => i.file),
          imagePageMode,
        ),
        PROCESSING_LIMITS.pdfImages.maxProcessingMs,
        'conversão de imagens para PDF',
      );
      trackExportDownload('pdf-privado', 'pdf');
      showToast(`PDF gerado a partir de ${count} ${count === 1 ? 'imagem' : 'imagens'}!`);
    } catch (err) {
      trackToolError(
        'pdf-privado',
        err instanceof Error && err.name === 'ProcessingTimeoutError' ? 'timeout' : 'runtime',
      );
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao converter imagens em PDF.');
    } finally {
      setIsBusy(false);
    }
  };

  const totalMergePages = mergeFiles.reduce((acc, f) => acc + f.pageCount, 0);

  const rotateRangePreview = (() => {
    if (!splitFile || rotateScope !== 'custom') return null;
    try {
      const indices = parsePageRanges(rotateRange, splitFile.pageCount);
      return { ok: true as const, pages: indices.map((i) => i + 1) };
    } catch (err) {
      return {
        ok: false as const,
        message: err instanceof Error ? err.message : 'Intervalo inválido.',
      };
    }
  })();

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
        highlight="Juntar, Dividir, Girar e Imagens → PDF"
        description="Unifique contratos e boletos, extraia ou rotacione páginas e transforme fotos (JPG/PNG) em PDF de forma simples e rápida."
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
        <div className="grid w-full grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => {
              setMode('merge');
              setErrorMsg(null);
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm sm:py-2 ${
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
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm sm:py-2 ${
              mode === 'split'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Scissors className="h-4 w-4 shrink-0" />
            Dividir / Extrair
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('rotate');
              setErrorMsg(null);
              if (!splitFile && mergeFiles.length > 0) {
                setSplitFile(mergeFiles[0]);
              }
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm sm:py-2 ${
              mode === 'rotate'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <RotateCw className="h-4 w-4 shrink-0" />
            Rotacionar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('images');
              setErrorMsg(null);
            }}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm sm:py-2 ${
              mode === 'images'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="h-4 w-4 shrink-0" />
            Imagens → PDF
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
            accept={
              mode === 'images'
                ? 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp'
                : '.pdf,application/pdf'
            }
            multiple={mode === 'merge' || mode === 'images'}
            onChange={handleInputChange}
            className="hidden"
          />
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-sm">
            {mode === 'images' ? <ImageIcon className="h-6 w-6" /> : <UploadCloud className="h-6 w-6" />}
          </div>
          <p className="mt-3.5 text-base font-semibold text-slate-900">
            {isBusy
              ? 'Processando localmente...'
              : mode === 'merge'
                ? 'Arraste 2 ou mais arquivos PDF para juntar'
                : mode === 'split'
                  ? 'Arraste 1 arquivo PDF para extrair páginas'
                  : mode === 'rotate'
                    ? 'Arraste 1 arquivo PDF para rotacionar páginas'
                    : 'Arraste imagens JPG, PNG ou WebP para transformar em PDF'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            ou <span className="font-semibold text-emerald-600 underline">clique para selecionar</span> do seu dispositivo
          </p>
        </div>

        <p className="text-center text-xs text-slate-600">
          Limites por operação: até <strong>30 arquivos</strong> • <strong>50 MB</strong> por PDF (
          <strong>25 MB</strong> por imagem) • <strong>100 MB</strong> no total
        </p>

        {mode !== 'images' && (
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
        )}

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
              <label htmlFor="pdf-split-range" className="block text-xs font-semibold text-slate-700">
                Páginas ou intervalos a extrair (total disponível: 1 a {splitFile.pageCount})
              </label>
              <input
                id="pdf-split-range"
                type="text"
                value={rangeSpec}
                aria-invalid={Boolean(rangePreview && !rangePreview.ok)}
                onChange={(e) => setRangeSpec(e.target.value)}
                placeholder="Ex.: 1-2, 3"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none ${
                  rangePreview && !rangePreview.ok
                    ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                    : 'border-slate-200 focus:border-emerald-500'
                }`}
              />

              {rangePreview && (
                <p
                  role={rangePreview.ok ? 'status' : 'alert'}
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

        {/* Área de Ação: ROTACIONAR */}
        {mode === 'rotate' && splitFile && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <RotateCw className="h-5 w-5" />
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

            <div className="mt-5 space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700">Sentido da rotação</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(
                    [
                      { value: 90, label: '90° horário (direita)' },
                      { value: 180, label: '180° (inverter)' },
                      { value: 270, label: '90° anti-horário (esquerda)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRotateAngle(opt.value)}
                      className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-all ${
                        rotateAngle === opt.value
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700">Quais páginas girar?</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setRotateScope('all')}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      rotateScope === 'all'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    Todas as páginas ({splitFile.pageCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotateScope('custom')}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      rotateScope === 'custom'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    Páginas específicas
                  </button>
                </div>

                {rotateScope === 'custom' && (
                  <div className="mt-3">
                    <label htmlFor="pdf-rotate-range" className="block text-xs font-semibold text-slate-700">
                      Páginas ou intervalos (1 a {splitFile.pageCount})
                    </label>
                    <input
                      id="pdf-rotate-range"
                      type="text"
                      value={rotateRange}
                      aria-invalid={Boolean(rotateRangePreview && !rotateRangePreview.ok)}
                      onChange={(e) => setRotateRange(e.target.value)}
                      placeholder="Ex.: 1, 3-5"
                      className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm font-semibold text-slate-900 focus:outline-none ${
                        rotateRangePreview && !rotateRangePreview.ok
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                          : 'border-slate-200 focus:border-emerald-500'
                      }`}
                    />
                    {rotateRangePreview && (
                      <p
                        role={rotateRangePreview.ok ? 'status' : 'alert'}
                        className={`mt-1 text-xs font-medium ${
                          rotateRangePreview.ok ? 'text-emerald-700' : 'text-rose-600'
                        }`}
                      >
                        {rotateRangePreview.ok
                          ? `Serão giradas ${rotateRangePreview.pages.length} página(s).`
                          : rotateRangePreview.message}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleRotate}
                disabled={isBusy || (rotateRangePreview !== null && !rotateRangePreview.ok)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-2.5"
              >
                <RotateCw className="h-4 w-4" />
                {isBusy ? 'Rotacionando...' : 'Rotacionar e Baixar PDF'}
              </button>
            </div>
          </div>
        )}

        {/* Área de Ação: IMAGENS -> PDF */}
        {mode === 'images' && imageFiles.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Ordem das imagens ({imageFiles.length}{' '}
                  {imageFiles.length === 1 ? 'imagem' : 'imagens'})
                </h2>
                <p className="text-xs text-slate-500">
                  Cada imagem vira uma página do PDF final. Reordene com as setas.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImageFiles([])}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Limpar lista
              </button>
            </div>

            <div className="mb-4">
              <label htmlFor="pdf-image-layout" className="block text-xs font-semibold text-slate-700">
                Tamanho da página no PDF
              </label>
              <select
                id="pdf-image-layout"
                value={imagePageMode}
                onChange={(e) => setImagePageMode(e.target.value as ImagePdfPageMode)}
                className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 sm:max-w-xs"
              >
                <option value="a4-portrait">Folha A4 Retrato (ajustar com margem)</option>
                <option value="a4-landscape">Folha A4 Paisagem (horizontal)</option>
                <option value="original">Tamanho original de cada imagem</option>
              </select>
            </div>

            <ul className="divide-y divide-slate-100">
              {imageFiles.map((item, idx) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                      {idx + 1}
                    </span>
                    <ImageIcon className="h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.fileName}
                      </p>
                      <p className="text-xs text-slate-500">{formatFileSize(item.sizeBytes)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveImageItem(idx, -1)}
                      disabled={idx === 0}
                      className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      title="Mover para cima"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveImageItem(idx, 1)}
                      disabled={idx === imageFiles.length - 1}
                      className="cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      title="Mover para baixo"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setImageFiles((prev) => prev.filter((f) => f.id !== item.id))
                      }
                      className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Remover imagem"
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
                onClick={handleImagesToPdf}
                disabled={isBusy || imageFiles.length === 0}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:py-2.5"
              >
                <Download className="h-4 w-4" />
                {isBusy ? 'Gerando PDF...' : `Converter ${imageFiles.length} ${imageFiles.length === 1 ? 'imagem' : 'imagens'} em PDF`}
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
