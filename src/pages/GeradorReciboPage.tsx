import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Printer,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import {
  CurrencyInput,
  MAX_CURRENCY_VALUE,
  parseMoneyInput,
} from '../components/common/CurrencyInput';
import { RelatedTools } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { TOOL_GUIDES } from '../data/toolGuides';
import { usePageMeta } from '../hooks/usePageMeta';
import { copyToClipboard } from '../utils/clipboard';
import { validateOptionalCpfCnpj } from '../utils/documentValidator';
import { formatBRL } from '../utils/extrato/cleaner';
import { formatLongDatePT, generateReceiptPdf } from '../utils/pdf/reciboPdf';
import { valorPorExtensoBRL } from '../utils/pdf/valorPorExtenso';

const RECIBO_FAQ: FaqEntry[] = [
  {
    question: 'O recibo gerado em PDF tem validade para aluguel e prestação de serviços?',
    answer:
      'Sim! O recibo de pagamento simples com identificação de pagador, emitente (CPF/CNPJ), valor numérico e por extenso, referência, data e assinatura serve como comprovante formal de quitação para serviços autônomos, aluguéis e negociações entre pessoas físicas ou jurídicas.',
  },
  {
    question: 'Os dados preenchidos no recibo ficam salvos em algum servidor?',
    answer:
      'Não. O arquivo PDF é montado 100% dentro do seu navegador. Nenhum CPF, CNPJ, nome ou valor preenchido é enviado pela internet.',
  },
  {
    question: 'Posso gerar 2 vias na mesma folha A4 para imprimir e cortar?',
    answer:
      'Sim! Basta manter marcada a opção "Gerar 2 vias na mesma folha A4" — o PDF já sai pronto com 1ª Via (Pagador), linha pontilhada de corte no meio e 2ª Via (Emitente).',
  },
];

const PAYMENT_METHODS = [
  'Pix',
  'Transferência Bancária (TED/DOC)',
  'Dinheiro',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Boleto Bancário',
  'Cheque',
];

const QUICK_REFS = [
  {
    label: 'Consultoria mensal',
    text: 'Prestação de serviços de consultoria referente ao mês vigente',
  },
  {
    label: 'Aluguel residencial',
    text: 'Pagamento de aluguel residencial mensal',
  },
  {
    label: 'Manutenção e suporte',
    text: 'Serviços de manutenção e suporte técnico',
  },
  {
    label: 'Venda de mercadoria',
    text: 'Venda de mercadoria conforme combinado',
  },
];

export function GeradorReciboPage() {
  usePageMeta({
    title: 'Gerador de Recibo em PDF Grátis (1 ou 2 Vias c/ Valor por Extenso) | Utilia',
    description:
      'Crie e baixe recibos profissionais de pagamento em PDF grátis, com valor por extenso automático, CPF/CNPJ, Pix e opção de 2 vias na mesma folha A4. 100% privado no navegador.',
  });

  const todayIso = new Date().toISOString().slice(0, 10);

  const [numero, setNumero] = useState('001/2026');
  const [valorStr, setValorStr] = useState('1250,00');
  const [pagadorNome, setPagadorNome] = useState('');
  const [pagadorDoc, setPagadorDoc] = useState('');
  const [referente, setReferente] = useState(
    'Prestação de serviços de consultoria referente ao mês de dezembro/2026',
  );
  const [formaPagamento, setFormaPagamento] = useState('Pix');
  const [cidade, setCidade] = useState('São Paulo - SP');
  const [data, setData] = useState(todayIso);
  const [emitenteNome, setEmitenteNome] = useState('');
  const [emitenteDoc, setEmitenteDoc] = useState('');
  const [emitenteContato, setEmitenteContato] = useState('');
  const [duasVias, setDuasVias] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const parsedValor = parseMoneyInput(valorStr);
  const valorError = valorStr.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedValor === null || parsedValor <= 0
      ? 'Informe um valor maior que zero.'
      : parsedValor > MAX_CURRENCY_VALUE
        ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
        : null;
  const pagadorError = !pagadorNome.trim() ? 'Informe o nome ou razão social do pagador.' : null;
  const emitenteError = !emitenteNome.trim() ? 'Informe o nome ou empresa emitente.' : null;
  const pagadorDocError = validateOptionalCpfCnpj(pagadorDoc);
  const emitenteDocError = validateOptionalCpfCnpj(emitenteDoc);
  const canGenerate =
    !valorError && !pagadorError && !emitenteError && !pagadorDocError && !emitenteDocError;

  const valor = parsedValor ?? 0;
  const extenso = valorPorExtensoBRL(valor);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 3500);
  };

  const handleFillExample = () => {
    setNumero('042/2026');
    setValorStr('2450,50');
    setPagadorNome('Construtora Horizonte Paulista Ltda');
    setPagadorDoc('11.222.333/0001-81');
    setReferente('Prestação de serviços de consultoria financeira e revisão de planilhas (Dez/2026)');
    setFormaPagamento('Pix');
    setCidade('São Paulo - SP');
    setData(todayIso);
    setEmitenteNome('Silva & Martins Consultoria ME');
    setEmitenteDoc('12.345.678/0001-95');
    setEmitenteContato('(11) 99999-0000');
    setDuasVias(true);
    showToast('Campos preenchidos com dados de exemplo.');
  };

  const handleCopySummary = async () => {
    const lines = [
      `Recibo de Pagamento ${numero.trim() ? `Nº ${numero.trim()} ` : ''}— Utilia`,
      `• Valor: ${formatBRL(valor)} (${extenso})`,
      `• Pagador: ${pagadorNome.trim() || 'Não informado'}${pagadorDoc.trim() ? ` (${pagadorDoc.trim()})` : ''}`,
      `• Emitente: ${emitenteNome.trim() || 'Não informado'}${emitenteDoc.trim() ? ` (${emitenteDoc.trim()})` : ''}`,
      `• Referente a: ${referente.trim() || 'Serviços prestados'}`,
      `• Forma de pagamento: ${formaPagamento} • ${cidade.trim() || 'Local'}, ${formatLongDatePT(data)}`,
    ];
    const ok = await copyToClipboard(lines.join('\n'));
    if (ok) {
      setCopiedSummary(true);
      showToast('Resumo do recibo copiado!');
      window.setTimeout(() => setCopiedSummary(false), 2500);
    }
  };

  const handleDownloadPdf = async () => {
    setIsGenerating(true);
    try {
      await generateReceiptPdf({
        numero,
        valor,
        pagadorNome,
        pagadorDoc,
        referente,
        formaPagamento,
        cidade,
        data,
        emitenteNome,
        emitenteDoc,
        emitenteContato,
        duasVias,
      });
      showToast(
        duasVias
          ? 'Recibo em PDF (2 vias A4) gerado com sucesso!'
          : 'Recibo em PDF gerado com sucesso!',
      );
    } finally {
      setIsGenerating(false);
    }
  };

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
        category="Documentos PDF"
        title="Gerador de Recibo"
        highlight="em PDF Grátis"
        description="Crie recibos profissionais de pagamento ou aluguel com valor por extenso automático e opção de 2 vias na mesma folha A4 — gerado 100% no seu navegador."
      />

      <div className="mx-auto max-w-6xl space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Formulário */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6">
            <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Dados do Recibo</h2>
                  <p className="text-xs text-slate-500">Valor por extenso calculado automaticamente</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleFillExample}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
              >
                <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                Exemplo
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="recibo-valor" className="block text-xs font-semibold text-slate-700">
                    Valor do Recibo
                  </label>
                  <CurrencyInput
                    id="recibo-valor"
                    value={valorStr}
                    onChange={setValorStr}
                    error={valorError}
                    size="lg"
                  />
                </div>
                <div>
                  <label htmlFor="recibo-numero" className="block text-xs font-semibold text-slate-700">
                    Número do Recibo
                  </label>
                  <input
                    id="recibo-numero"
                    type="text"
                    value={numero}
                    onChange={(e) => setNumero(e.target.value)}
                    placeholder="Ex.: 001/2026"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="recibo-pagador-nome" className="block text-xs font-semibold text-slate-700">
                    Recebi de (Pagador) *
                  </label>
                  <input
                    id="recibo-pagador-nome"
                    type="text"
                    value={pagadorNome}
                    aria-invalid={Boolean(pagadorError)}
                    onChange={(e) => setPagadorNome(e.target.value)}
                    placeholder="Nome ou razão social"
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm text-slate-900 focus:outline-none ${
                      pagadorError
                        ? 'border-amber-400 bg-amber-50/30 focus:border-amber-500'
                        : 'border-slate-200 focus:border-emerald-500'
                    }`}
                  />
                  {pagadorError && (
                    <p className="mt-1 text-xs font-medium text-amber-700">{pagadorError}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="recibo-pagador-doc" className="block text-xs font-semibold text-slate-700">
                    CPF / CNPJ do Pagador (opcional)
                  </label>
                  <input
                    id="recibo-pagador-doc"
                    type="text"
                    value={pagadorDoc}
                    aria-invalid={Boolean(pagadorDocError)}
                    onChange={(e) => setPagadorDoc(e.target.value)}
                    placeholder="000.000.000-00"
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm text-slate-900 focus:outline-none ${
                      pagadorDocError
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                        : 'border-slate-200 focus:border-emerald-500'
                    }`}
                  />
                  {pagadorDocError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                      {pagadorDocError}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="recibo-referente" className="block text-xs font-semibold text-slate-700">
                  Referente a (Descrição)
                </label>
                <textarea
                  id="recibo-referente"
                  rows={2}
                  value={referente}
                  onChange={(e) => setReferente(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {QUICK_REFS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setReferente(preset.text)}
                      className="cursor-pointer rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-800"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="recibo-forma" className="block text-xs font-semibold text-slate-700">
                    Forma de Pagamento
                  </label>
                  <select
                    id="recibo-forma"
                    value={formaPagamento}
                    onChange={(e) => setFormaPagamento(e.target.value)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="recibo-cidade" className="block text-xs font-semibold text-slate-700">
                    Cidade / UF
                  </label>
                  <input
                    id="recibo-cidade"
                    type="text"
                    value={cidade}
                    onChange={(e) => setCidade(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="recibo-data" className="block text-xs font-semibold text-slate-700">
                    Data
                  </label>
                  <input
                    id="recibo-data"
                    type="date"
                    value={data}
                    onChange={(e) => setData(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                  Dados do Emitente (quem recebeu)
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="recibo-emitente-nome" className="block text-xs font-semibold text-slate-700">
                      Nome / Empresa Emitente *
                    </label>
                    <input
                      id="recibo-emitente-nome"
                      type="text"
                      value={emitenteNome}
                      aria-invalid={Boolean(emitenteError)}
                      onChange={(e) => setEmitenteNome(e.target.value)}
                      placeholder="Seu nome ou empresa"
                      className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm text-slate-900 focus:outline-none ${
                        emitenteError
                          ? 'border-amber-400 bg-amber-50/30 focus:border-amber-500'
                          : 'border-slate-200 focus:border-emerald-500'
                      }`}
                    />
                    {emitenteError && (
                      <p className="mt-1 text-xs font-medium text-amber-700">{emitenteError}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="recibo-emitente-doc" className="block text-xs font-semibold text-slate-700">
                      CPF / CNPJ Emitente (opcional)
                    </label>
                    <input
                      id="recibo-emitente-doc"
                      type="text"
                      value={emitenteDoc}
                      aria-invalid={Boolean(emitenteDocError)}
                      onChange={(e) => setEmitenteDoc(e.target.value)}
                      placeholder="00.000.000/0001-00"
                      className={`mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm text-slate-900 focus:outline-none ${
                        emitenteDocError
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                          : 'border-slate-200 focus:border-emerald-500'
                      }`}
                    />
                    {emitenteDocError && (
                      <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                        {emitenteDocError}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-3">
                  <label htmlFor="recibo-emitente-contato" className="block text-xs font-semibold text-slate-700">
                    Telefone ou E-mail (opcional)
                  </label>
                  <input
                    id="recibo-emitente-contato"
                    type="text"
                    value={emitenteContato}
                    onChange={(e) => setEmitenteContato(e.target.value)}
                    placeholder="(11) 99999-0000"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={duasVias}
                  onChange={(e) => setDuasVias(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                <Printer className="h-3.5 w-3.5 text-slate-500" />
                Gerar 2 vias na mesma folha A4 (1ª Via Pagador + 2ª Via Emitente)
              </label>
            </div>
          </div>

          {/* Pré-visualização ao vivo + Ação PDF */}
          <div className="flex flex-col justify-between space-y-5 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              {/* Cabeçalho visual do recibo */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-6 py-4 text-white">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    <span>
                      RECIBO DE PAGAMENTO {numero.trim() ? `Nº ${numero.trim()}` : ''}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {duasVias ? 'Prévia da 1ª Via — Pagador (PDF sai em 2 vias A4)' : 'Prévia — Folha única A4'}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-600 px-4 py-2 text-lg font-bold tracking-tight text-white tabular-nums shadow-xs">
                  {formatBRL(valor)}
                </div>
              </div>

              {/* Corpo do recibo */}
              <div className="space-y-5 p-6 text-sm leading-relaxed text-slate-700">
                <p>
                  Recebi(emos) de{' '}
                  <strong className="font-semibold text-slate-900">
                    {pagadorNome.trim() || '__________________________'}
                  </strong>
                  {pagadorDoc.trim() && (
                    <span className="text-slate-500"> (CPF/CNPJ: {pagadorDoc.trim()})</span>
                  )}
                  , a importância de{' '}
                  <strong className="font-semibold text-emerald-700">{formatBRL(valor)}</strong> (
                  <em className="text-slate-800">{extenso}</em>), referente a:{' '}
                  <strong className="font-medium text-slate-900">
                    {referente.trim() || 'serviços prestados'}
                  </strong>
                  .
                </p>

                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  <strong>Forma de pagamento:</strong> {formaPagamento} &nbsp;|&nbsp; Para maior
                  clareza, firmo(amos) o presente recibo dando plena quitação.
                </div>

                <p className="text-xs text-slate-600">
                  {cidade.trim() || 'Local'}, {formatLongDatePT(data)}.
                </p>

                <div className="pt-8 text-center">
                  <div className="mx-auto w-64 border-t border-slate-400 pt-2" />
                  <p className="text-sm font-bold text-slate-900">
                    {emitenteNome.trim() || 'Assinatura do Emitente'}
                  </p>
                  {(emitenteDoc.trim() || emitenteContato.trim()) && (
                    <p className="mt-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      {emitenteDoc.trim() && (
                        <span className="whitespace-nowrap">CPF/CNPJ: {emitenteDoc.trim()}</span>
                      )}
                      {emitenteDoc.trim() && emitenteContato.trim() && <span>•</span>}
                      {emitenteContato.trim() && (
                        <span className="whitespace-nowrap">{emitenteContato.trim()}</span>
                      )}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isGenerating || !canGenerate}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-emerald-600 px-6 py-4 text-base font-bold text-white shadow-sm transition-all hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Download className="h-5 w-5" />
                  <span>
                    {isGenerating
                      ? 'Gerando PDF no navegador...'
                      : duasVias
                        ? 'Baixar Recibo em PDF (2 Vias A4)'
                        : 'Baixar Recibo em PDF (.pdf)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  disabled={!canGenerate}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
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
              </div>
              {!canGenerate && (
                <p className="text-center text-xs font-medium text-slate-600">
                  Preencha o nome do pagador, o nome do emitente e corrija eventuais CPFs/CNPJs inválidos (ou clique em &ldquo;Exemplo&rdquo;) para gerar o PDF.
                </p>
              )}
            </div>
          </div>
        </div>

        <AdSlot slotId="utilia-recibo-abaixo-acao" label="Publicidade" format="horizontal" />
        <CalculationFeedbackBar toolName="Gerador de Recibo em PDF" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['gerador-recibo-pdf']} />
      <RelatedTools currentToolId="gerador-recibo-pdf" />
      <ToolFaq title="Dúvidas sobre o Gerador de Recibo em PDF" items={RECIBO_FAQ} />
    </div>
  );
}
