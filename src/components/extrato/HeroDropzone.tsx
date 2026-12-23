import {
  AlertCircle,
  CheckCircle2,
  FileCode2,
  FileSpreadsheet,
  Lock,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import { LoadedFileSummary } from '../../types/transaction';

interface HeroDropzoneProps {
  loadedFiles: LoadedFileSummary[];
  isProcessing: boolean;
  errorMessage: string | null;
  onFilesSelected: (files: FileList | File[]) => void;
  onRemoveFile: (fileId: string) => void;
  onLoadSample: () => void;
}

const SUPPORTED_BANKS = [
  'Itaú',
  'Bradesco',
  'Banco do Brasil',
  'Santander',
  'Nubank',
  'Caixa',
  'Inter',
  'BTG',
];

export function HeroDropzone({
  loadedFiles,
  isProcessing,
  errorMessage,
  onFilesSelected,
  onRemoveFile,
  onLoadSample,
}: HeroDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const hasFiles = loadedFiles.length > 0;

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFilesSelected(e.target.files);
      e.target.value = '';
    }
  };

  return (
    <section id="topo" className={hasFiles ? 'pt-6 pb-4' : 'pt-10 pb-8 sm:pt-14 sm:pb-10'}>
      {!hasFiles && (
        <div className="mx-auto mb-8 max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 shadow-2xs">
            <Lock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            <span>Seus dados nunca saem do seu navegador • Zero upload para servidor</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
            Converta e limpe extratos{' '}
            <span className="text-emerald-600">OFX e CSV</span> para Excel
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Transforme extratos bancários bagunçados em planilhas{' '}
            <strong className="font-semibold text-slate-800">.xlsx</strong> e{' '}
            <strong className="font-semibold text-slate-800">.csv</strong> limpas, com acentos
            corrigidos, colunas padronizadas e categorias automáticas — grátis e instantâneo.
          </p>
        </div>
      )}

      <div className="mx-auto max-w-4xl">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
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
          aria-label="Área para selecionar arquivos OFX, OFC ou CSV"
          className={`group relative cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-200 ${
            isDragging
              ? 'border-emerald-500 bg-emerald-50/70 scale-[1.005]'
              : 'border-slate-300 bg-white hover:border-emerald-400 hover:bg-slate-50/60'
          } ${hasFiles ? 'px-5 py-4' : 'px-6 py-10 sm:py-12'} shadow-xs`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".ofx,.ofc,.qfx,.csv,text/csv,application/x-ofx"
            multiple
            onChange={handleInputChange}
            className="hidden"
            aria-hidden="true"
          />

          {hasFiles ? (
            <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 transition-colors group-hover:bg-emerald-100">
                  <UploadCloud className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-slate-800">
                    Adicionar mais extratos (.ofx, .ofc ou .csv)
                  </p>
                  <p className="text-xs text-slate-500">
                    Arraste e solte aqui ou clique para unificar com os lançamentos abaixo
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 group-hover:border-emerald-300 group-hover:bg-emerald-50 group-hover:text-emerald-700">
                {isProcessing ? 'Processando...' : 'Selecionar arquivos'}
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-emerald-400 shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5">
                <UploadCloud className="h-7 w-7" aria-hidden="true" />
              </div>

              <p className="mt-4 text-base font-semibold text-slate-900 sm:text-lg">
                {isProcessing
                  ? 'Lendo e limpando seus extratos...'
                  : 'Arraste seus arquivos OFX, OFC ou CSV aqui'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                ou <span className="font-semibold text-emerald-600 underline decoration-emerald-300 underline-offset-2">clique para selecionar</span> um ou vários arquivos do computador
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                  <FileCode2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  .OFX / .OFC (SGML e XML)
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  .CSV (, ou ;)
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700">
                  UTF-8 e ISO-8859-1 automático
                </span>
              </div>
            </div>
          )}
        </div>

        {!hasFiles && (
          <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-medium text-slate-600">Compatível com:</span>
              {SUPPORTED_BANKS.map((bank) => (
                <span key={bank} className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                  {bank}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Testar com extrato de exemplo
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {hasFiles && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {loadedFiles.map((file) => (
              <div
                key={file.id}
                className="inline-flex max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pr-2 pl-3 text-xs shadow-2xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                <span className="truncate font-semibold text-slate-800 max-w-[180px]" title={file.fileName}>
                  {file.fileName}
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {file.format} • {file.encoding}
                  {file.separator ? ` • "${file.separator}"` : ''}
                </span>
                {file.bankName && (
                  <span className="hidden rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 sm:inline">
                    {file.bankName}
                  </span>
                )}
                <span className="text-slate-400">({file.transactionCount})</span>
                <button
                  type="button"
                  onClick={() => onRemoveFile(file.id)}
                  className="ml-0.5 cursor-pointer rounded-md p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-rose-600"
                  aria-label={`Remover arquivo ${file.fileName}`}
                  title="Remover este arquivo"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
