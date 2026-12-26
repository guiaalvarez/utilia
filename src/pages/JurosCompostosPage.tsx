import { AlertTriangle, Check, Copy, Info, Target, TrendingUp } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import {
  CurrencyInput,
  MAX_CURRENCY_VALUE,
  parseMoneyInput,
} from '../components/common/CurrencyInput';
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
import { formatBRL, formatPercentBR } from '../utils/extrato/cleaner';
import { formatCompactBRL } from '../utils/formatCompactCurrency';
import {
  calculateInverseMonthlyGoal,
  calculateJurosCompostos,
  DurationUnit,
  RatePeriod,
} from '../utils/tributario/jurosCompostos';

const JUROS_FAQ: FaqEntry[] = [
  {
    question: 'Como a taxa anual é convertida para mensal nos juros compostos?',
    answer:
      'Usamos a fórmula exata de taxa equivalente composta do mercado financeiro brasileiro: (1 + taxa anual)^(1/12) − 1. Por exemplo, 12% ao ano equivale a aproximadamente 0,9489% ao mês (e não 1% ao mês).',
  },
  {
    question: 'Como funciona o desconto de IR regressivo e da inflação (ganho real)?',
    answer:
      'Ao ativar o IR regressivo, aplicamos a tabela oficial da renda fixa (Lei nº 11.033/2004) sobre o lucro no resgate: 22,5% até 6 meses, 20% até 12 meses, 17,5% até 24 meses e 15% acima de 24 meses (modelo CDB/Tesouro sem come-cotas). Já o desconto de inflação deflaciona o montante final pelo IPCA anual informado para mostrar o poder de compra em reais de hoje.',
  },
  {
    question: 'Como usar o modo Meta Inversa?',
    answer:
      'No modo "Meta Inversa", você informa o patrimônio que deseja alcançar (por exemplo, R$ 500.000 em 10 anos), o valor inicial e a taxa estimada — e a calculadora encontra exatamente quanto você precisa aportar por mês.',
  },
];

const RATE_PRESETS = [
  { label: 'CDI / Selic (12% a.a.)', rate: '12', period: 'anual' as RatePeriod, irExempt: false },
  { label: 'LCI / LCA (10% a.a.)', rate: '10', period: 'anual' as RatePeriod, irExempt: true },
  { label: 'IPCA + 6% (Real 6% a.a.)', rate: '6', period: 'anual' as RatePeriod, irExempt: false },
  { label: '1% ao mês', rate: '1', period: 'mensal' as RatePeriod, irExempt: false },
];

function parseNum(v: string): number {
  const n = Number.parseFloat(v.replace(/[^\d.,]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

const JUROS_META = getToolById('juros-compostos');

export function JurosCompostosPage() {
  usePageMeta({
    title: JUROS_META.seoTitle,
    description: JUROS_META.seoDescription,
  });

  const resultCardRef = useRef<HTMLDivElement>(null);
  const [simMode, setSimMode] = useState<'projetar' | 'meta'>('projetar');
  const [initialAmount, setInitialAmount] = useState('10000,00');
  const [monthlyContribution, setMonthlyContribution] = useState('1000,00');
  const [targetAmount, setTargetAmount] = useState('500000,00');
  const [interestRate, setInterestRate] = useState('12');
  const [ratePeriod, setRatePeriod] = useState<RatePeriod>('anual');
  const [duration, setDuration] = useState('10');
  const [durationUnit, setDurationUnit] = useState<DurationUnit>('anos');
  const [applyIr, setApplyIr] = useState(false);
  const [applyInflation, setApplyInflation] = useState(false);
  const [inflationRate, setInflationRate] = useState('4,5');
  const [copied, setCopied] = useState(false);

  const parsedInitial = parseMoneyInput(initialAmount) ?? 0;
  const parsedMonthly = parseMoneyInput(monthlyContribution) ?? 0;
  const parsedTarget = parseMoneyInput(targetAmount) ?? 0;
  const parsedRate = parseMoneyInput(interestRate);
  const parsedInflation = parseMoneyInput(inflationRate) ?? 0;
  const parsedDuration = Math.round(parseNum(duration));

  const maxRate = ratePeriod === 'mensal' ? 15 : 100;
  const maxDuration = durationUnit === 'anos' ? 60 : 720;

  const capitalError =
    simMode === 'projetar'
      ? initialAmount.includes('-') || monthlyContribution.includes('-')
        ? 'Valores negativos não são permitidos.'
        : parsedInitial > MAX_CURRENCY_VALUE || parsedMonthly > MAX_CURRENCY_VALUE
          ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
          : parsedInitial <= 0 && parsedMonthly <= 0
            ? 'Informe um valor inicial ou aporte mensal maior que zero.'
            : null
      : initialAmount.includes('-') || targetAmount.includes('-')
        ? 'Valores negativos não são permitidos.'
        : parsedInitial > MAX_CURRENCY_VALUE || parsedTarget > MAX_CURRENCY_VALUE
          ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
          : parsedTarget <= 0
            ? 'Informe uma meta patrimonial maior que zero.'
            : null;
  const rateError =
    interestRate.includes('-') || parsedRate === null || parsedRate < 0 || parsedRate > maxRate
      ? `Informe uma taxa entre 0% e ${maxRate}% (${ratePeriod === 'mensal' ? 'a.m.' : 'a.a.'}).`
      : null;
  const inflationError =
    applyInflation && (inflationRate.includes('-') || parsedInflation < 0 || parsedInflation > 50)
      ? 'Informe uma inflação anual entre 0% e 50%.'
      : null;
  const durationError =
    duration.includes('-') || parsedDuration <= 0 || parsedDuration > maxDuration
      ? `Informe um prazo entre 1 e ${maxDuration} ${durationUnit} (limite de 60 anos).`
      : null;
  const simReady = !capitalError && !rateError && !durationError && !inflationError;

  useCalculationTracker(
    'juros-compostos',
    simReady,
    `${simMode}|${initialAmount}|${monthlyContribution}|${targetAmount}|${interestRate}|${duration}|${applyIr}|${applyInflation}`,
    simMode,
  );

  const inverseGoal = useMemo(
    () =>
      calculateInverseMonthlyGoal({
        targetAmount: parsedTarget,
        initialAmount: parsedInitial,
        interestRate: parsedRate ?? 0,
        ratePeriod,
        duration: Math.max(1, parsedDuration),
        durationUnit,
        applyFixedIncomeIr: applyIr,
        annualInflationRate: applyInflation ? parsedInflation : 0,
      }),
    [
      parsedTarget,
      parsedInitial,
      parsedRate,
      ratePeriod,
      parsedDuration,
      durationUnit,
      applyIr,
      applyInflation,
      parsedInflation,
    ],
  );

  const forwardResult = useMemo(
    () =>
      calculateJurosCompostos({
        initialAmount: parsedInitial,
        monthlyContribution: parsedMonthly,
        interestRate: parsedRate ?? 0,
        ratePeriod,
        duration: parsedDuration,
        durationUnit,
        applyFixedIncomeIr: applyIr,
        annualInflationRate: applyInflation ? parsedInflation : 0,
      }),
    [
      parsedInitial,
      parsedMonthly,
      parsedRate,
      ratePeriod,
      parsedDuration,
      durationUnit,
      applyIr,
      applyInflation,
      parsedInflation,
    ],
  );

  const result = simMode === 'meta' ? inverseGoal.projection : forwardResult;

  const chartPoints = useMemo(() => {
    // Downsample to at most 16 bars so chart stays clean even for 30-50 years
    if (result.evolution.length <= 16) return result.evolution;
    const step = Math.ceil(result.evolution.length / 15);
    const sampled = result.evolution.filter(
      (_, i) => i % step === 0 || i === result.evolution.length - 1,
    );
    return sampled;
  }, [result.evolution]);

  const maxTotal = Math.max(1, result.finalAmount);

  const handleCopySummary = async () => {
    const lines = [
      simMode === 'meta'
        ? 'Meta Inversa de Juros Compostos — Utilia'
        : 'Simulação de Juros Compostos — Utilia',
      simMode === 'meta'
        ? `• Meta desejada: ${formatBRL(parsedTarget)} | Inicial: ${formatBRL(parsedInitial)} → Aporte mensal necessário: ${formatBRL(inverseGoal.requiredMonthly)}/mês`
        : `• Inicial: ${formatBRL(parsedInitial)} | Aporte mensal: ${formatBRL(parsedMonthly)}`,
      `• Taxa: ${parseNum(interestRate)}% (${ratePeriod}) | Prazo: ${parseNum(duration)} ${durationUnit}`,
      `• Total Investido: ${formatBRL(result.totalInvested)}`,
      `• Juros Brutos: ${formatBRL(result.totalInterest)} | Valor Bruto Final: ${formatBRL(result.finalAmount)}`,
      applyIr
        ? `• IR Regressivo (${formatPercentBR(result.irRatePercent, 1)}): -${formatBRL(result.irAmount)} → Líquido: ${formatBRL(result.netFinalAmount)}`
        : '',
      applyInflation
        ? `• Poder de compra real (IPCA ${formatPercentBR(result.inflationAnnualPercent, 1)} a.a.): ${formatBRL(result.realFinalAmount)}`
        : '',
      `• Renda mensal estimada na mesma taxa: ${formatBRL(result.estimatedMonthlyPassiveIncome)}/mês`,
      'Simulado em https://useutilia.com.br/ferramentas/juros-compostos',
    ].filter(Boolean);
    const ok = await copyToClipboard(lines.join('\n'));
    if (ok) {
      trackExportDownload('juros-compostos', 'copy_summary');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div>
      <ToolHeader
        category="Dia a Dia & PDF"
        title="Simulador de"
        highlight="Juros Compostos"
        description="Projete aportes mensais, juros compostos, evolução patrimonial e renda passiva."
      />

      <div className="mx-auto max-w-5xl space-y-6">
        {/* Seletor de Modo: Projeção vs Meta Inversa */}
        <div className="flex justify-center">
          <div className="grid w-full grid-cols-1 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs sm:inline-flex sm:w-auto">
            <button
              type="button"
              onClick={() => setSimMode('projetar')}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                simMode === 'projetar'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <TrendingUp className="h-4 w-4 shrink-0" />
              Projetar Patrimônio
            </button>
            <button
              type="button"
              onClick={() => setSimMode('meta')}
              className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                simMode === 'meta'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Target className="h-4 w-4 shrink-0" />
              Meta Inversa (Quanto Aportar)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Formulário */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                {simMode === 'meta' ? <Target className="h-5 w-5" /> : <TrendingUp className="h-5 w-5" />}
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {simMode === 'meta' ? 'Definir meta patrimonial' : 'Parâmetros da simulação'}
                </h2>
                <p className="text-xs text-slate-500">
                  {simMode === 'meta'
                    ? 'Descubra o aporte mensal para atingir sua meta'
                    : 'Cálculo composto com taxa equivalente'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {simMode === 'meta' && (
                <div>
                  <label htmlFor="juros-target" className="block text-xs font-semibold text-slate-700">
                    {applyIr
                      ? 'Meta Patrimonial Desejada (Líquida após IR)'
                      : 'Meta Patrimonial Desejada (Bruta)'}
                  </label>
                  <CurrencyInput
                    id="juros-target"
                    value={targetAmount}
                    onChange={setTargetAmount}
                    error={capitalError}
                    size="lg"
                  />
                </div>
              )}

              <div>
                <label htmlFor="juros-initial" className="block text-xs font-semibold text-slate-700">
                  Valor Inicial
                </label>
                <CurrencyInput
                  id="juros-initial"
                  value={initialAmount}
                  onChange={setInitialAmount}
                  error={simMode === 'projetar' ? capitalError : null}
                  size="lg"
                />
              </div>

              {simMode === 'projetar' && (
                <div>
                  <label htmlFor="juros-monthly" className="block text-xs font-semibold text-slate-700">
                    Aporte Mensal
                  </label>
                  <CurrencyInput
                    id="juros-monthly"
                    value={monthlyContribution}
                    onChange={setMonthlyContribution}
                    size="lg"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="juros-rate" className="block text-xs font-semibold text-slate-700">
                    Taxa de Juros (%)
                  </label>
                  <input
                    id="juros-rate"
                    type="text"
                    inputMode="decimal"
                    value={interestRate}
                    aria-invalid={Boolean(rateError)}
                    placeholder="Ex.: 0,8 ou 12"
                    onChange={(e) => {
                      const neg = e.target.value.trimStart().startsWith('-');
                      const digits = e.target.value.replace(/[^\d.,]/g, '');
                      setInterestRate(neg ? `-${digits}` : digits);
                    }}
                    className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                      rateError
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                        : 'border-slate-200 bg-white focus:border-emerald-500'
                    }`}
                  />
                  {rateError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                      {rateError}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="juros-rate-period" className="block text-xs font-semibold text-slate-700">
                    Período taxa
                  </label>
                  <select
                    id="juros-rate-period"
                    value={ratePeriod}
                    onChange={(e) => setRatePeriod(e.target.value as RatePeriod)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="anual">Anual (% a.a.)</option>
                    <option value="mensal">Mensal (% a.m.)</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Atalhos de taxa de juros">
                {RATE_PRESETS.map((p) => {
                  const isActive =
                    ratePeriod === p.period &&
                    Math.abs((parsedRate ?? -1) - Number(p.rate)) < 0.0001;
                  return (
                    <button
                      key={p.label}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setInterestRate(p.rate);
                        setRatePeriod(p.period);
                        if (p.irExempt) setApplyIr(false);
                      }}
                      className={`cursor-pointer rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-emerald-700 bg-emerald-700 text-white shadow-2xs'
                          : 'border-slate-200 bg-slate-100 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="juros-duration" className="block text-xs font-semibold text-slate-700">
                    Prazo
                  </label>
                  <input
                    id="juros-duration"
                    type="text"
                    inputMode="numeric"
                    value={duration}
                    aria-invalid={Boolean(durationError)}
                    onChange={(e) => {
                      const neg = e.target.value.trimStart().startsWith('-');
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setDuration(neg ? `-${digits}` : digits);
                    }}
                    className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                      durationError
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                        : 'border-slate-200 bg-white focus:border-emerald-500'
                    }`}
                  />
                  {durationError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                      {durationError}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="juros-duration-unit" className="block text-xs font-semibold text-slate-700">
                    Unidade
                  </label>
                  <select
                    id="juros-duration-unit"
                    value={durationUnit}
                    onChange={(e) => setDurationUnit(e.target.value as DurationUnit)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="anos">Anos</option>
                    <option value="meses">Meses</option>
                  </select>
                </div>
              </div>

              {/* Opções realistas: IR regressivo + Inflação */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <label className="flex cursor-pointer items-start gap-2 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={applyIr}
                    onChange={(e) => setApplyIr(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>
                    Descontar IR regressivo de renda fixa no resgate{' '}
                    {applyIr && (
                      <span className="text-emerald-700">
                        ({formatPercentBR(result.irRatePercent, 1)} sobre o lucro)
                      </span>
                    )}
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-2 text-xs font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={applyInflation}
                    onChange={(e) => setApplyInflation(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>Descontar inflação estimada (poder de compra hoje)</span>
                </label>

                {applyInflation && (
                  <div className="pl-6">
                    <label htmlFor="juros-inflation" className="block text-xs font-semibold text-slate-700">
                      Inflação anual estimada (IPCA % a.a.)
                    </label>
                    <input
                      id="juros-inflation"
                      type="text"
                      inputMode="decimal"
                      value={inflationRate}
                      aria-invalid={Boolean(inflationError)}
                      onChange={(e) => {
                        const neg = e.target.value.trimStart().startsWith('-');
                        const digits = e.target.value.replace(/[^\d.,]/g, '');
                        setInflationRate(neg ? `-${digits}` : digits);
                      }}
                      className={`mt-1 w-28 rounded-lg border px-2.5 py-1.5 text-xs font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        inflationError
                          ? 'border-rose-400 bg-rose-50/40'
                          : 'border-slate-200 bg-white focus:border-emerald-500'
                      }`}
                    />
                    {inflationError && (
                      <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                        {inflationError}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                Taxa equivalente: <strong>{formatPercentBR(result.monthlyRatePercent, 3)} a.m.</strong> |{' '}
                <strong>{formatPercentBR(result.annualRatePercent, 2)} a.a.</strong>
              </p>
            </div>
          </div>

          {/* Resultados + Gráfico */}
          <div className="space-y-5 lg:sticky lg:top-24 lg:col-span-7 lg:self-start">
            <StickyResultBar
              targetRef={resultCardRef}
              enabled={simReady}
              primaryLabel={
                simMode === 'meta'
                  ? `Aporte mensal (${applyIr ? 'meta líquida' : 'meta bruta'})`
                  : applyIr
                    ? 'Montante líquido (após IR)'
                    : 'Montante final (bruto)'
              }
              primaryValue={
                simMode === 'meta'
                  ? inverseGoal.alreadyReachedByInitial
                    ? 'R$ 0,00 / mês'
                    : `${formatBRL(inverseGoal.requiredMonthly)}/mês`
                  : formatBRL(applyIr ? result.netFinalAmount : result.finalAmount)
              }
              secondaryLabel={applyInflation ? 'Poder de compra hoje' : 'Total investido'}
              secondaryValue={formatBRL(
                applyInflation ? result.realFinalAmount : result.totalInvested,
              )}
            />
            <div
              ref={resultCardRef}
              className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm"
            >
              {!simReady ? (
                <div className="py-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Aguardando parâmetros válidos
                  </span>
                  <p className="mt-2.5 text-lg font-bold text-white">
                    Preencha os valores, a taxa e o prazo para ver a projeção
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {simMode === 'meta'
                      ? 'Informe uma meta patrimonial maior que zero, uma taxa válida e um prazo maior que zero.'
                      : 'Informe pelo menos um valor inicial ou aporte mensal e um prazo maior que zero.'}
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>Projeção em {result.totalMonths} meses</span>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-emerald-300" />
                      Copiar resumo
                    </>
                  )}
                </button>
              </div>

              <div className="mt-3">
                {simMode === 'meta' ? (
                  <>
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-300">
                      Aporte Mensal Necessário para {formatBRL(parsedTarget)}{' '}
                      {applyIr ? '(líquidos após IR)' : '(brutos)'}
                    </span>
                    <p
                      title={
                        inverseGoal.alreadyReachedByInitial
                          ? 'R$ 0,00 / mês'
                          : `${formatBRL(inverseGoal.requiredMonthly)} / mês`
                      }
                      className="mt-1 whitespace-nowrap text-[clamp(1.5rem,3vw,2.25rem)] font-bold text-emerald-400 tabular-nums"
                    >
                      {inverseGoal.alreadyReachedByInitial
                        ? 'R$ 0,00 / mês'
                        : `${formatCompactBRL(inverseGoal.requiredMonthly, 100_000_000)} / mês`}
                    </p>
                    {applyIr && !inverseGoal.alreadyReachedByInitial && (
                      <p className="mt-1 text-xs text-slate-300">
                        Acumula {formatBRL(result.finalAmount)} brutos − IR ({formatPercentBR(result.irRatePercent, 1)}: {formatBRL(result.irAmount)}) ={' '}
                        <strong className="text-white">{formatBRL(result.netFinalAmount)} líquidos</strong>
                      </p>
                    )}
                    {inverseGoal.alreadyReachedByInitial && (
                      <p className="mt-1 text-xs text-emerald-200">
                        Seu valor inicial já supera a meta no prazo e taxa informados sem aportes extras!
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <span className="text-xs font-medium uppercase tracking-wider text-slate-300">
                      {applyIr ? 'Valor Final Líquido (após IR)' : 'Valor Total Final Acumulado (Bruto)'}
                    </span>
                    <p
                      title={formatBRL(applyIr ? result.netFinalAmount : result.finalAmount)}
                      className="mt-1 whitespace-nowrap text-[clamp(1.5rem,3vw,2.25rem)] font-bold text-emerald-400 tabular-nums"
                    >
                      {formatCompactBRL(applyIr ? result.netFinalAmount : result.finalAmount, 100_000_000)}
                      <span className="sr-only">
                        {' '}
                        ({formatBRL(applyIr ? result.netFinalAmount : result.finalAmount)})
                      </span>
                    </p>
                    {applyIr && (
                      <p className="mt-1 text-xs text-slate-300">
                        Bruto: {formatBRL(result.finalAmount)} • IR ({formatPercentBR(result.irRatePercent, 1)}): −{formatBRL(result.irAmount)}
                      </p>
                    )}
                  </>
                )}
              </div>

              {applyInflation && (
                <div className="mt-3.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-xs">
                  <span className="text-emerald-200">
                    Poder de compra real hoje (descontando IPCA de{' '}
                    {formatPercentBR(result.inflationAnnualPercent, 1)} a.a.):{' '}
                  </span>
                  <strong className="font-bold text-white tabular-nums">
                    {formatBRL(result.realFinalAmount)}
                  </strong>
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="min-w-0 rounded-xl bg-white/10 p-3.5">
                  <span className="text-xs uppercase text-slate-300">Total Investido</span>
                  <p className="mt-1 break-words text-base font-bold text-white tabular-nums">
                    {formatBRL(result.totalInvested)}
                  </p>
                </div>
                <div className="min-w-0 rounded-xl border border-emerald-400/30 bg-emerald-500/20 p-3.5">
                  <span className="text-xs uppercase text-emerald-200">
                    {applyIr ? 'Juros Líquidos' : 'Total em Juros'}
                  </span>
                  <p className="mt-1 break-words text-base font-bold text-emerald-300 tabular-nums">
                    +{formatBRL(applyIr ? result.netTotalInterest : result.totalInterest)}
                  </p>
                  <span className="text-xs text-emerald-100/90">
                    {applyIr
                      ? `${formatPercentBR(result.netInterestSharePercent, 1)} do total líquido`
                      : `${formatPercentBR(result.interestSharePercent, 1)} do total bruto`}
                  </span>
                </div>
                <div className="min-w-0 rounded-xl bg-white/10 p-3.5">
                  <span className="text-xs uppercase text-slate-300">Renda Mensal Est.</span>
                  <p className="mt-1 break-words text-base font-bold text-white tabular-nums">
                    {formatBRL(result.estimatedMonthlyPassiveIncome)}
                  </p>
                  <span className="text-xs text-slate-300">mantendo a mesma taxa</span>
                </div>
              </div>
                </>
              )}
            </div>

            {/* Gráfico de evolução empilhado */}
            {simReady && chartPoints.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Evolução do Patrimônio {applyIr ? '(Saldo Bruto — antes do IR no resgate)' : '(Bruto)'}
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-slate-800" />
                      Investido
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                      Juros Compostos
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto pb-1">
                  <div className="flex h-44 min-w-[300px] items-end gap-1.5 pt-2">
                  {chartPoints.map((pt) => {
                    const totalPct = Math.max(4, (pt.total / maxTotal) * 100);
                    const invShare = pt.total > 0 ? (pt.invested / pt.total) * 100 : 100;
                    const intShare = 100 - invShare;
                    return (
                      <div
                        key={pt.label}
                        className="group flex h-full flex-1 flex-col items-center justify-end"
                        title={`${pt.label}: Total ${formatBRL(pt.total)} (Investido ${formatBRL(pt.invested)} + Juros ${formatBRL(pt.interest)})`}
                      >
                        <div
                          className="flex w-full max-w-[34px] flex-col overflow-hidden rounded-t-md transition-all"
                          style={{ height: `${totalPct}%` }}
                        >
                          <div
                            className="w-full bg-emerald-500 transition-all group-hover:bg-emerald-400"
                            style={{ height: `${intShare}%` }}
                          />
                          <div
                            className="w-full bg-slate-800 transition-all group-hover:bg-slate-700"
                            style={{ height: `${invShare}%` }}
                          />
                        </div>
                        <span className="mt-1.5 truncate text-[10px] font-medium text-slate-600">
                          {pt.label.replace('Ano ', 'A').replace('Mês ', 'M')}
                        </span>
                      </div>
                    );
                  })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tabela de evolução */}
        {simReady && result.evolution.length > 0 && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 sm:px-5">
              <span>
                Tabela de Evolução ({result.totalMonths <= 12 ? 'Mês a Mês' : 'Ano a Ano'})
                {applyIr ? ' — Valores Brutos (antes do IR)' : ''}
              </span>
              <span className="text-[11px] font-normal normal-case text-slate-600 sm:hidden">
                ← deslize →
              </span>
            </div>
            <div className="max-h-72 overflow-y-auto overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-600 border-b border-slate-100">
                  <tr>
                    <th className="px-5 py-2.5 font-semibold">Período</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Total Investido</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Juros Brutos Acum.</th>
                    <th className="px-5 py-2.5 text-right font-semibold">Patrimônio Bruto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.evolution.map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50/70">
                      <td className="px-5 py-2.5 font-semibold text-slate-800">{row.label}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                        {formatBRL(row.invested)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium tabular-nums text-emerald-700">
                        +{formatBRL(row.interest)}
                      </td>
                      <td className="px-5 py-2.5 text-right font-bold tabular-nums text-slate-900">
                        {formatBRL(row.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <AdSlot slotId="utilia-juros-abaixo-resumo" label="Publicidade" format="horizontal" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['juros-compostos']} />
      <RelatedTools currentToolId="juros-compostos" />
      <ToolFaq title="Dúvidas sobre Juros Compostos" items={JUROS_FAQ} />

      <div className="mx-auto mt-6 max-w-5xl">
        <p className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <span>
            <strong>Metodologia:</strong> juros compostos com taxa equivalente mensal{' '}
            <code>(1 + taxa anual)^(1/12) − 1</code> (padrão{' '}
            <a
              href="https://www.bcb.gov.br/estabilidadefinanceira/selic"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              Banco Central do Brasil
            </a>{' '}
            e{' '}
            <a
              href="https://www.tesourodireto.com.br/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              Tesouro Direto
            </a>
            ). Simulação matemática para planejamento financeiro; rentabilidades estimadas não garantem retorno futuro.
          </span>
        </p>
        <CalculationFeedbackBar toolName="Simulador de Juros Compostos" />
      </div>
    </div>
  );
}
