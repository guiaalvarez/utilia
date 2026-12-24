import {
  BadgeCheck,
  CalendarDays,
  Check,
  Copy,
  FileCheck2,
  Info,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import { CurrencyInput, parseMoneyInput } from '../components/common/CurrencyInput';
import { RelatedTools } from '../components/common/RelatedTools';
import { StickyResultBar } from '../components/common/StickyResultBar';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { TOOL_GUIDES } from '../data/toolGuides';
import { getToolById } from '../data/tools';
import { useCalculationTracker } from '../hooks/useCalculationTracker';
import { usePageMeta } from '../hooks/usePageMeta';
import { trackExportDownload } from '../utils/analytics';
import { copyToClipboard } from '../utils/clipboard';
import { formatBRL } from '../utils/extrato/cleaner';
import {
  calculateRescisaoClt,
  calculateSeguroDesemprego2026,
  compareRescisaoDates,
  NoticeType,
  RESCISAO_REASON_LABELS,
  RescisaoReason,
  UnemploymentRequestNumber,
} from '../utils/tributario/rescisao';

const RESCISAO_FAQ: FaqEntry[] = [
  {
    question: 'Quais verbas rescisórias têm desconto de INSS e IRRF?',
    answer:
      'Incide INSS e IRRF sobre o Saldo de Salário e, de forma separada (tributação exclusiva), sobre o 13º salário proporcional. Já o Aviso Prévio Indenizado, as Férias Vencidas/Proporcionais indenizadas + 1/3 constitucional e a Multa do FGTS são isentos de INSS e IRRF.',
  },
  {
    question: 'Como funciona o aviso prévio proporcional (Lei 12.506/2011)?',
    answer:
      'Na demissão sem justa causa, o trabalhador tem direito a 30 dias de aviso prévio acrescidos de 3 dias por ano completo trabalhado na mesma empresa, até o limite máximo de 90 dias. A projeção do aviso também entra no cálculo de 13º e férias proporcionais.',
  },
  {
    question: 'Qual a diferença entre demissão sem justa causa e acordo mútuo (Art. 484-A)?',
    answer:
      'No acordo mútuo, o empregado recebe metade (50%) do aviso prévio indenizado, multa de 20% sobre o FGTS (em vez de 40%), pode sacar até 80% do saldo do FGTS e não tem direito ao seguro-desemprego.',
  },
];

function parseNumber(v: string): number {
  const parsed = Number.parseFloat(v.replace(/[^\d.,]/g, '').replace(',', '.'));
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function formatTenurePT(totalMonths: number): string {
  const months = Math.max(0, Math.round(totalMonths));
  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  if (years === 0) {
    return `${remMonths} ${remMonths === 1 ? 'mês' : 'meses'}`;
  }
  const yLabel = `${years} ${years === 1 ? 'ano' : 'anos'}`;
  if (remMonths === 0) return yLabel;
  return `${yLabel} e ${remMonths} ${remMonths === 1 ? 'mês' : 'meses'}`;
}

const RESCISAO_META = getToolById('rescisao-clt');

export function RescisaoCltPage() {
  usePageMeta({
    title: RESCISAO_META.seoTitle,
    description: RESCISAO_META.seoDescription,
  });

  const resultCardRef = useRef<HTMLDivElement>(null);
  const [grossSalary, setGrossSalary] = useState('5200,00');
  const [admissionDate, setAdmissionDate] = useState('2023-03-10');
  const [dismissalDate, setDismissalDate] = useState('2026-12-22');
  const [reason, setReason] = useState<RescisaoReason>('sem-justa-causa');
  const [noticeType, setNoticeType] = useState<NoticeType>('indenizado');
  const [expiredVacations, setExpiredVacations] = useState<0 | 1 | 2>(0);
  const [fgtsBalance, setFgtsBalance] = useState('');
  const [dependents, setDependents] = useState('0');
  const [applyIr2026, setApplyIr2026] = useState(true);
  const [alreadyReceived13th, setAlreadyReceived13th] = useState(false);
  const [unemploymentReq, setUnemploymentReq] = useState<UnemploymentRequestNumber>(1);
  const [avgSalaryLast3, setAvgSalaryLast3] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const parsedGross = parseMoneyInput(grossSalary);
  const grossError =
    parsedGross === null || parsedGross <= 0
      ? 'Informe o último salário bruto maior que zero.'
      : null;

  const result = useMemo(
    () =>
      calculateRescisaoClt({
        grossSalary: parsedGross ?? 0,
        admissionDate,
        dismissalDate,
        reason,
        noticeType,
        expiredVacationsCount: expiredVacations,
        fgtsBalance: parseMoneyInput(fgtsBalance) ?? 0,
        dependents: Math.floor(parseNumber(dependents)),
        applyIr2026Exemption: applyIr2026,
        alreadyReceivedYearThirteenth: alreadyReceived13th,
      }),
    [
      parsedGross,
      admissionDate,
      dismissalDate,
      reason,
      noticeType,
      expiredVacations,
      fgtsBalance,
      dependents,
      applyIr2026,
      alreadyReceived13th,
    ],
  );

  useCalculationTracker(
    'rescisao-clt',
    !grossError && !result.datesInverted,
    `${grossSalary}|${admissionDate}|${dismissalDate}|${reason}|${noticeType}|${expiredVacations}`,
    reason,
  );

  const seguroEstimate = useMemo(() => {
    if (!result.hasUnemploymentInsurance || grossError) return null;
    const avg = parseMoneyInput(avgSalaryLast3) ?? (parsedGross ?? 0);
    return calculateSeguroDesemprego2026({
      averageSalaryLast3Months: avg > 0 ? avg : parsedGross ?? 0,
      monthsWorked: result.totalMonthsApprox,
      requestNumber: unemploymentReq,
      taxYear: result.appliedTaxYear,
    });
  }, [
    result.hasUnemploymentInsurance,
    result.totalMonthsApprox,
    result.appliedTaxYear,
    grossError,
    avgSalaryLast3,
    parsedGross,
    unemploymentReq,
  ]);

  const dateComparison = useMemo(() => {
    if (grossError || result.datesInverted) return [];
    return compareRescisaoDates({
      grossSalary: parsedGross ?? 0,
      admissionDate,
      dismissalDate,
      reason,
      noticeType,
      expiredVacationsCount: expiredVacations,
      fgtsBalance: parseMoneyInput(fgtsBalance) ?? 0,
      dependents: Math.floor(parseNumber(dependents)),
      applyIr2026Exemption: applyIr2026,
      alreadyReceivedYearThirteenth: alreadyReceived13th,
    });
  }, [
    grossError,
    result.datesInverted,
    parsedGross,
    admissionDate,
    dismissalDate,
    reason,
    noticeType,
    expiredVacations,
    fgtsBalance,
    dependents,
    applyIr2026,
    alreadyReceived13th,
  ]);

  const showNoticeSelector =
    reason === 'sem-justa-causa' || reason === 'acordo-mutuo' || reason === 'pedido-demissao';

  const handleCopySummary = async () => {
    const lines = [
      'Simulação de Rescisão CLT 2026 — Utilia',
      `• Motivo: ${RESCISAO_REASON_LABELS[reason]}`,
      `• Salário bruto: ${formatBRL(parseNumber(grossSalary))} (${formatTenurePT(result.totalMonthsApprox)} de casa)`,
      `• Líquido da rescisão (TRCT): ${formatBRL(result.netRescisao)}`,
      result.fgtsWithdrawable > 0
        ? `• Total com saque FGTS: ${formatBRL(result.totalWithFgts)} (FGTS liberado: ${formatBRL(result.fgtsWithdrawable)})`
        : '• Saque FGTS: não aplicável neste motivo',
      'Simulado em https://useutilia.com.br/ferramentas/rescisao-clt',
    ];
    const ok = await copyToClipboard(lines.join('\n'));
    if (ok) {
      trackExportDownload('rescisao-clt', 'copy_summary');
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    }
  };

  return (
    <div>
      <ToolHeader
        category="Tributário & Renda"
        title="Calculadora de"
        highlight="Rescisão CLT"
        description="Simule todas as verbas rescisórias (saldo de salário, aviso prévio proporcional, 13º, férias + 1/3, INSS, IRRF, multa do FGTS e seguro-desemprego)."
      />

      <div className="mx-auto max-w-5xl space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Formulário */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Dados do contrato</h2>
                <p className="text-xs text-slate-500">Cálculo instantâneo em tempo real</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="resc-gross" className="block text-xs font-semibold text-slate-700">
                  Último Salário Bruto Mensal
                </label>
                <CurrencyInput
                  id="resc-gross"
                  value={grossSalary}
                  onChange={setGrossSalary}
                  error={grossError}
                  size="lg"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="resc-admission" className="block text-xs font-semibold text-slate-700">
                    Data de Admissão
                  </label>
                  <input
                    id="resc-admission"
                    type="date"
                    value={admissionDate}
                    onChange={(e) => setAdmissionDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="resc-dismissal" className="block text-xs font-semibold text-slate-700">
                    Data de Demissão
                  </label>
                  <input
                    id="resc-dismissal"
                    type="date"
                    value={dismissalDate}
                    onChange={(e) => setDismissalDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="resc-reason" className="block text-xs font-semibold text-slate-700">
                  Motivo da Rescisão
                </label>
                <select
                  id="resc-reason"
                  value={reason}
                  onChange={(e) => {
                    const next = e.target.value as RescisaoReason;
                    setReason(next);
                    if (next === 'pedido-demissao') setNoticeType('trabalhado');
                    else setNoticeType('indenizado');
                  }}
                  className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
                >
                  {(Object.keys(RESCISAO_REASON_LABELS) as RescisaoReason[]).map((k) => (
                    <option key={k} value={k}>
                      {RESCISAO_REASON_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              {showNoticeSelector && (
                <div>
                  <label htmlFor="resc-notice" className="block text-xs font-semibold text-slate-700">
                    Aviso Prévio
                  </label>
                  <select
                    id="resc-notice"
                    value={noticeType}
                    onChange={(e) => setNoticeType(e.target.value as NoticeType)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
                  >
                    {reason === 'pedido-demissao' ? (
                      <>
                        <option value="trabalhado">Trabalhado ou dispensado pela empresa</option>
                        <option value="nao-cumprido">Não cumprido (descontado pela empresa)</option>
                      </>
                    ) : (
                      <>
                        <option value="indenizado">
                          Indenizado pela empresa ({result.noticeDays} dias)
                        </option>
                        <option value="trabalhado">Trabalhado pelo empregado</option>
                      </>
                    )}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="resc-expired-vac" className="block text-xs font-semibold text-slate-700">
                    Férias vencidas?
                  </label>
                  <select
                    id="resc-expired-vac"
                    value={expiredVacations}
                    onChange={(e) => setExpiredVacations(Number(e.target.value) as 0 | 1 | 2)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value={0}>Não possuo</option>
                    <option value={1}>Sim (1 período)</option>
                    <option value={2}>Sim (2 períodos)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="resc-deps" className="block text-xs font-semibold text-slate-700">
                    Dependentes (IRRF)
                  </label>
                  <input
                    id="resc-deps"
                    type="number"
                    min="0"
                    max="15"
                    value={dependents}
                    aria-invalid={Number(dependents) < 0 || Number(dependents) > 15}
                    onChange={(e) => setDependents(e.target.value)}
                    className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm text-slate-900 focus:outline-none ${
                      Number(dependents) < 0 || Number(dependents) > 15
                        ? 'border-rose-400 bg-rose-50/40'
                        : 'border-slate-200'
                    }`}
                  />
                  {(Number(dependents) < 0 || Number(dependents) > 15) && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                      Informe entre 0 e 15 dependentes.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="resc-fgts" className="block text-xs font-semibold text-slate-700">
                  Saldo atual do FGTS (opcional)
                </label>
                <CurrencyInput
                  id="resc-fgts"
                  value={fgtsBalance}
                  onChange={setFgtsBalance}
                  placeholder="Vazio = estimativa automática (8%/mês)"
                />
              </div>

              {reason === 'sem-justa-causa' && (
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="resc-seguro-req" className="block text-xs font-semibold text-slate-700">
                      Seguro-Desemprego (solicitação)
                    </label>
                    <select
                      id="resc-seguro-req"
                      value={unemploymentReq}
                      onChange={(e) =>
                        setUnemploymentReq(Number(e.target.value) as UnemploymentRequestNumber)
                      }
                      className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                    >
                      <option value={1}>1ª solicitação (mín. 12m)</option>
                      <option value={2}>2ª solicitação (mín. 9m)</option>
                      <option value={3}>3ª ou mais (mín. 6m)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="resc-avg3" className="block text-xs font-semibold text-slate-700">
                      Média últimos 3 salários (opc.)
                    </label>
                    <CurrencyInput
                      id="resc-avg3"
                      value={avgSalaryLast3}
                      onChange={setAvgSalaryLast3}
                      placeholder="Vazio = salário atual"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={alreadyReceived13th}
                    onChange={(e) => setAlreadyReceived13th(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Já recebi o 13º salário deste ano
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={applyIr2026}
                    onChange={(e) => setApplyIr2026(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Aplicar regra IRRF 2026 (isento até R$ 5.000)
                </label>
              </div>
            </div>
          </div>

          {/* Resultado */}
          <div className="space-y-5 lg:sticky lg:top-24 lg:col-span-7 lg:self-start">
            {(result.appliedTaxYear !== 2026 || result.taxYearFallback) && (
              <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                <span>
                  {result.taxYearFallback
                    ? `Tabela oficial de ${result.requestedTaxYear} ainda não cadastrada: aplicando automaticamente as faixas oficiais de ${result.appliedTaxYear}.`
                    : `Cálculo histórico: aplicando automaticamente as tabelas oficiais de INSS, IRRF e Seguro-Desemprego vigentes em ${result.appliedTaxYear} (conforme a data de desligamento).`}
                </span>
              </div>
            )}

            {result.datesInverted && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  A data de demissão está anterior à data de admissão. Ajuste as datas ao lado para
                  um cálculo preciso.
                </span>
              </div>
            )}
            {result.tenureImplausible && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Atenção: o período de vínculo informado ({formatTenurePT(result.totalMonthsApprox)})
                  supera 50 anos ou possui data de admissão anterior a 1950. Confira se o ano foi
                  digitado corretamente — a estimativa automática de FGTS pode ficar distorcida.
                </span>
              </div>
            )}
            {/* Banner de Totais */}
            <StickyResultBar
              targetRef={resultCardRef}
              enabled={!grossError}
              primaryLabel="Líquido da rescisão"
              primaryValue={formatBRL(result.netRescisao)}
              secondaryLabel="Total com FGTS"
              secondaryValue={formatBRL(result.totalWithFgts)}
            />
            <div
              ref={resultCardRef}
              className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm"
            >
              {grossError ? (
                <div className="py-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Aguardando salário bruto
                  </span>
                  <p className="mt-2.5 text-lg font-bold text-white">
                    Informe o último salário bruto para calcular a rescisão
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    Digite um valor maior que R$ 0,00 no campo ao lado para ver as verbas do TRCT e o saque do FGTS.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-emerald-400" />
                  Tempo de casa: <strong>{formatTenurePT(result.totalMonthsApprox)}</strong>
                </span>
                {result.hasUnemploymentInsurance ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-semibold text-emerald-300">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Direito a Seguro-Desemprego*
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-slate-300">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Sem Seguro-Desemprego
                  </span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-300">
                    Líquido a receber na rescisão
                  </span>
                  <p className="mt-1 text-3xl font-bold text-emerald-400 tabular-nums">
                    {formatBRL(result.netRescisao)}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Proventos {formatBRL(result.totalProventos)} − Descontos{' '}
                    {formatBRL(result.totalDescontos)}
                  </p>
                </div>

                <div className="rounded-xl bg-white/10 p-4 border border-white/10">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>Total com Saque FGTS</span>
                    <Wallet className="h-4 w-4 text-emerald-400" />
                  </div>
                  <p className="mt-1 text-2xl font-bold text-white tabular-nums">
                    {formatBRL(result.totalWithFgts)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">
                    {result.fgtsWithdrawable > 0
                      ? `Inclui ${formatBRL(result.fgtsWithdrawable)} de FGTS${
                          result.fgtsPenaltyRate > 0
                            ? ` (c/ multa ${result.fgtsPenaltyRate}%: ${formatBRL(result.fgtsPenaltyAmount)})`
                            : ''
                        }`
                      : 'Sem saque de FGTS neste motivo de rescisão'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <span className="text-[11px] text-slate-400">
                  Tabelas INSS, IRRF e Seguro-Desemprego 2026
                </span>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      Resumo copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-emerald-300" />
                      Copiar resumo (WhatsApp)
                    </>
                  )}
                </button>
              </div>
                </>
              )}
            </div>

            {/* Demonstrativo TRCT */}
            {!grossError && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Demonstrativo das Verbas Rescisórias
                </h3>
                <span className="text-xs font-medium text-slate-600">
                  {result.items.length} rubricas
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {result.items.map((item) => {
                  const isDiscount = item.kind === 'desconto';
                  return (
                    <div
                      key={item.label}
                      className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{item.label}</p>
                        <p className="text-xs text-slate-600">{item.detail}</p>
                      </div>
                      <span
                        className={`whitespace-nowrap font-semibold tabular-nums ${
                          isDiscount ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {isDiscount ? '-' : '+'}
                        {formatBRL(item.amount)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-200 bg-slate-50/60 px-5 py-3.5 text-sm">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>Valor Líquido da Rescisão (TRCT)</span>
                  <span className="text-emerald-700 tabular-nums">
                    {formatBRL(result.netRescisao)}
                  </span>
                </div>
              </div>
            </div>
            )}

            {/* Bloco FGTS detalhado */}
            {!grossError && result.fgtsWithdrawable > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Estimativa de FGTS ({fgtsBalance ? 'saldo informado' : 'saldo estimado a 8%/mês'})
                </h3>
                <div className="flex justify-between text-slate-600">
                  <span>Base FGTS acumulada + depósito da rescisão</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatBRL(result.fgtsEstimatedBalance)}
                  </span>
                </div>
                {result.fgtsPenaltyRate > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Multa rescisória ({result.fgtsPenaltyRate}%)</span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      +{formatBRL(result.fgtsPenaltyAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-2 font-bold text-slate-900">
                  <span>
                    Valor liberado para saque{' '}
                    {reason === 'acordo-mutuo' ? '(80% no acordo mútuo)' : '(100%)'}
                  </span>
                  <span className="text-emerald-700 tabular-nums">
                    {formatBRL(result.fgtsWithdrawable)}
                  </span>
                </div>
              </div>
            )}
            {/* Bloco Seguro-Desemprego 2026 */}
            {seguroEstimate && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-xs text-xs space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                    Estimativa de Seguro-Desemprego (Tabela Oficial 2026)
                  </h3>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200">
                    {unemploymentReq === 1
                      ? '1ª solicitação'
                      : unemploymentReq === 2
                        ? '2ª solicitação'
                        : '3ª+ solicitação'}
                  </span>
                </div>

                {seguroEstimate.eligible ? (
                  <>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-100">
                        <span className="text-[11px] text-slate-500">Valor da parcela</span>
                        <p className="mt-0.5 text-base font-bold text-emerald-700 tabular-nums">
                          {formatBRL(seguroEstimate.installmentAmount)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-100">
                        <span className="text-[11px] text-slate-500">Parcelas estimadas</span>
                        <p className="mt-0.5 text-base font-bold text-slate-900 tabular-nums">
                          {seguroEstimate.installments}x mensais
                        </p>
                      </div>
                      <div className="rounded-xl bg-white p-3 ring-1 ring-emerald-100">
                        <span className="text-[11px] text-slate-500">Total estimado</span>
                        <p className="mt-0.5 text-base font-bold text-slate-900 tabular-nums">
                          {formatBRL(seguroEstimate.totalEstimated)}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-700">
                      <strong>Regra de parcelas (Lei nº 7.998/1990):</strong> {seguroEstimate.installmentsReason}
                    </p>
                    <p className="text-[11px] leading-relaxed text-slate-600">
                      <strong>Enquadramento:</strong> {seguroEstimate.bracketLabel}. Piso de R$ 1.621,00 e teto de R$ 2.518,65 (MTE/CODEFAT, vigência 11/01/2026). Requer cumprimento dos requisitos legais (como não possuir renda própria de CNPJ ativo).
                    </p>
                  </>
                ) : (
                  <p className="text-xs font-medium text-amber-900">
                    {seguroEstimate.reasonIfIneligible} Caso tenha trabalhado em outro emprego CLT recente dentro da janela legal, os meses podem ser somados pelo MTE.
                  </p>
                )}
              </div>
            )}

            {/* Comparação de datas de desligamento */}
            {dateComparison.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Comparação de Datas (Último dia × 1º dia × Dia 15)
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Veja como a data da saída altera o líquido da rescisão e o total com FGTS (clique para aplicar a data).
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {dateComparison.map((item) => {
                    const isCurrent = item.dateIso === dismissalDate;
                    return (
                      <div
                        key={item.dateIso}
                        className={`flex flex-col justify-between gap-2 px-5 py-3 sm:flex-row sm:items-center ${
                          isCurrent ? 'bg-emerald-50/50' : 'hover:bg-slate-50/60'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {item.label} ({item.dateBR})
                            </span>
                            {isCurrent && (
                              <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                Data atual
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-600">{item.note}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <div className="text-right">
                            <p className="text-xs font-bold text-slate-900 tabular-nums">
                              TRCT: {formatBRL(item.netRescisao)}
                            </p>
                            <p
                              className={`text-[11px] font-semibold tabular-nums ${
                                item.diffNetVsSelected > 0
                                  ? 'text-emerald-700'
                                  : item.diffNetVsSelected < 0
                                    ? 'text-rose-600'
                                    : 'text-slate-500'
                              }`}
                            >
                              {item.diffNetVsSelected > 0 ? '+' : ''}
                              {formatBRL(item.diffNetVsSelected)} vs data atual
                            </p>
                          </div>
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => setDismissalDate(item.dateIso)}
                              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                            >
                              Usar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <AdSlot slotId="utilia-rescisao-abaixo-resumo" label="Publicidade" format="horizontal" />

        <p className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <span>
            <strong>Fontes oficiais (vigência 2026):</strong>{' '}
            <a
              href="https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              CLT (Decreto-Lei nº 5.452/1943, Art. 484-A)
            </a>
            ,{' '}
            <a
              href="https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12506.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              Lei nº 12.506/2011 (Aviso Prévio)
            </a>
            ,{' '}
            <a
              href="https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              INSS 2026 (Portaria Interministerial MPS/MF nº 13, de 09/01/2026)
            </a>{' '}
            e{' '}
            <a
              href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15270.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              IRRF 2026 (Lei nº 15.270, de 26/11/2025)
            </a>{' '}
            e{' '}
            <a
              href="https://www.gov.br/pt-br/servicos/solicitar-o-seguro-desemprego"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              Seguro-Desemprego 2026 (MTE / Lei nº 7.998/1990)
            </a>
            . Médias de horas extras, adicionais e convenções coletivas podem alterar os valores finais do TRCT.
          </span>
        </p>
        <CalculationFeedbackBar toolName="Calculadora de Rescisão CLT" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['rescisao-clt']} />
      <RelatedTools currentToolId="rescisao-clt" />
      <ToolFaq title="Dúvidas sobre Cálculo de Rescisão CLT" items={RESCISAO_FAQ} />
    </div>
  );
}
