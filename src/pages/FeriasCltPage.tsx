import { AlertTriangle, CalendarDays, Check, Copy, Info, Sun, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import { CurrencyInput, parseMoneyInput } from '../components/common/CurrencyInput';
import { RelatedTools } from '../components/common/RelatedTools';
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
import { calculateFeriasClt } from '../utils/tributario/ferias';
import { calculateVacationSchedule } from '../utils/tributario/feriasSchedule';

const FERIAS_META = getToolById('ferias-clt');
const FERIAS_FAQ: FaqEntry[] = FERIAS_META.faq;

export function FeriasCltPage() {
  usePageMeta({
    title: FERIAS_META.seoTitle,
    description: FERIAS_META.seoDescription,
    canonicalPath: FERIAS_META.path,
  });

  const [grossSalary, setGrossSalary] = useState('4800,00');
  const [vacationDays, setVacationDays] = useState('30');
  const [sellTenDays, setSellTenDays] = useState(false);
  const [advance13th, setAdvance13th] = useState(false);
  const [isDoubleVacation, setIsDoubleVacation] = useState(false);
  const [averageExtras, setAverageExtras] = useState('0,00');
  const [dependents, setDependents] = useState('0');
  const [applyIr2026, setApplyIr2026] = useState(true);
  const [admissionDate, setAdmissionDate] = useState('');
  const [plannedStartDate, setPlannedStartDate] = useState('');
  const [copied, setCopied] = useState(false);

  const schedule = useMemo(
    () => calculateVacationSchedule(admissionDate, plannedStartDate || undefined),
    [admissionDate, plannedStartDate],
  );

  const parsedGross = parseMoneyInput(grossSalary);
  const grossError = grossSalary.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedGross === null || parsedGross <= 0
      ? 'Informe um salário bruto maior que zero.'
      : null;

  const parsedDepsNum = dependents.trim() === '' ? 0 : Number(dependents);
  const depsError =
    !Number.isFinite(parsedDepsNum) ||
    !Number.isInteger(parsedDepsNum) ||
    parsedDepsNum < 0 ||
    parsedDepsNum > 15
      ? 'Informe entre 0 e 15 dependentes.'
      : null;

  const hasValidationError = Boolean(grossError || depsError);

  const result = useMemo(
    () =>
      calculateFeriasClt({
        grossSalary: parsedGross ?? 0,
        vacationDays: Number(vacationDays) || 30,
        sellTenDays,
        advanceFirstThirteenth: advance13th,
        isDoubleVacation,
        averageExtras: parseMoneyInput(averageExtras) ?? 0,
        dependents: depsError ? 0 : parsedDepsNum,
        applyIr2026Exemption: applyIr2026,
      }),
    [parsedGross, vacationDays, sellTenDays, advance13th, isDoubleVacation, averageExtras, parsedDepsNum, depsError, applyIr2026],
  );

  useCalculationTracker(
    'ferias-clt',
    !hasValidationError,
    `${grossSalary}|${vacationDays}|${sellTenDays}|${advance13th}|${dependents}`,
  );

  const handleCopySummary = async () => {
    const lines = [
      'Cálculo de Férias CLT 2026 — Utilia',
      `• Salário base: ${formatBRL(result.baseSalary)} | Dias de descanso: ${result.effectiveVacationDays}d${
        result.soldDays > 0 ? ` (+ ${result.soldDays}d vendidos)` : ''
      }`,
      `• Férias + 1/3: ${formatBRL(result.taxableBase)}`,
      result.abonoPecuniario > 0
        ? `• Abono pecuniário + 1/3 (isento): ${formatBRL(result.abonoPecuniario + result.abonoOneThird)}`
        : '',
      result.thirteenthAdvance > 0
        ? `• Adiantamento 1ª parc. 13º: ${formatBRL(result.thirteenthAdvance)}`
        : '',
      `• Descontos (INSS + IRRF): -${formatBRL(result.totalDiscounts)}`,
      `• Total Líquido a Receber: ${formatBRL(result.netTotal)}`,
      'Simulado em https://useutilia.com.br/ferramentas/ferias-clt',
    ].filter(Boolean);

    const ok = await copyToClipboard(lines.join('\n'));
    if (ok) {
      trackExportDownload('ferias-clt', 'copy_summary');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div>
      <ToolHeader
        category="Trabalhista"
        title="Calculadora de"
        highlight="Férias CLT 2026"
        description="Simule férias líquidas com 1/3, abono pecuniário (10 dias), 13º, INSS e IRRF."
      />

      <div className="mx-auto max-w-5xl space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Formulário */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                  <Sun className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Dados das férias</h2>
                  <p className="text-xs text-slate-600">Valores iniciais de exemplo — edite livremente</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (grossSalary) {
                    setGrossSalary('');
                    setAverageExtras('');
                  } else {
                    setGrossSalary('4800,00');
                    setAverageExtras('0,00');
                  }
                }}
                className="shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
              >
                {grossSalary ? 'Limpar' : 'Usar exemplo'}
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="ferias-gross" className="block text-xs font-semibold text-slate-700">
                  Salário Bruto Mensal
                </label>
                <CurrencyInput
                  id="ferias-gross"
                  value={grossSalary}
                  onChange={setGrossSalary}
                  error={grossError}
                  size="lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ferias-days" className="block text-xs font-semibold text-slate-700">
                    Dias de férias
                  </label>
                  <select
                    id="ferias-days"
                    value={sellTenDays ? '20' : vacationDays}
                    disabled={sellTenDays}
                    onChange={(e) => setVacationDays(e.target.value)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 disabled:bg-slate-100"
                  >
                    <option value="30">30 dias</option>
                    <option value="20">20 dias</option>
                    <option value="15">15 dias</option>
                    <option value="14">14 dias</option>
                    <option value="10">10 dias</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ferias-deps" className="block text-xs font-semibold text-slate-700">
                    Dependentes (IRRF)
                  </label>
                  <input
                    id="ferias-deps"
                    type="number"
                    min="0"
                    max="15"
                    value={dependents}
                    aria-invalid={Boolean(depsError)}
                    onChange={(e) => setDependents(e.target.value)}
                    className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm text-slate-900 focus:outline-none ${
                      depsError
                        ? 'border-rose-400 bg-rose-50/40'
                        : 'border-slate-200'
                    }`}
                  />
                  {depsError && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                      {depsError}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="ferias-extras" className="block text-xs font-semibold text-slate-700">
                  Média de horas extras / adicionais (opcional)
                </label>
                <CurrencyInput
                  id="ferias-extras"
                  value={averageExtras}
                  onChange={setAverageExtras}
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={sellTenDays}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSellTenDays(checked);
                      if (checked) {
                        setVacationDays('20');
                      } else {
                        setVacationDays('30');
                      }
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Vender 10 dias (Abono Pecuniário — isento de IR/INSS)
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={advance13th}
                    onChange={(e) => setAdvance13th(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Adiantar 1ª parcela do 13º salário (50%)
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isDoubleVacation}
                    onChange={(e) => setIsDoubleVacation(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Férias em dobro (fora do prazo concessivo — Art. 137 CLT)
                </label>

                {sellTenDays && isDoubleVacation && (
                  <p
                    role="status"
                    className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs leading-relaxed text-amber-950"
                  >
                    <strong>Atenção à combinação:</strong> a dobra do Art. 137 da CLT incide apenas
                    sobre os <strong>20 dias efetivamente gozados</strong> fora do prazo concessivo;
                    os 10 dias de abono pecuniário (Art. 143) são pagos normalmente, sem dobra.
                  </p>
                )}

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
            <div className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm">
              {hasValidationError ? (
                <div className="py-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {grossError ? 'Aguardando salário bruto' : 'Corrija o número de dependentes'}
                  </span>
                  <p className="mt-2.5 text-lg font-bold text-white">
                    {grossError
                      ? 'Informe seu salário bruto para calcular as férias'
                      : 'Informe entre 0 e 15 dependentes para calcular o IRRF'}
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {grossError ?? depsError}
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                <span>
                  {result.effectiveVacationDays} dias de descanso
                  {result.soldDays > 0 ? ` + ${result.soldDays} dias vendidos` : ''}
                </span>
                <Wallet className="h-4 w-4 text-emerald-400" />
              </div>

              <div className="mt-3">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-300">
                  Valor Líquido a Receber nas Férias
                </span>
                <p className="mt-1 text-3xl font-bold text-emerald-400 tabular-nums sm:text-4xl">
                  {formatBRL(result.netTotal)}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  Bruto total {formatBRL(result.totalGross)} − Descontos{' '}
                  {formatBRL(result.totalDiscounts)}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <span className="text-xs text-slate-300">
                  Pagamento até 2 dias antes do início das férias
                </span>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  {copied ? (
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

            {/* Demonstrativo detalhado */}
            {!hasValidationError && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                Demonstrativo de Férias
              </div>

              <div className="divide-y divide-slate-100 text-sm">
                <div className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-slate-900">
                      Férias ({result.effectiveVacationDays} dias)
                    </p>
                    <p className="text-xs text-slate-600">Base: {formatBRL(result.baseSalary)}</p>
                  </div>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    +{formatBRL(result.vacationGross)}
                  </span>
                </div>

                <div className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-slate-900">Adicional de 1/3 constitucional</p>
                    <p className="text-xs text-slate-600">Sobre os dias gozados</p>
                  </div>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    +{formatBRL(result.vacationOneThird)}
                  </span>
                </div>

                {result.doubleVacationPenalty > 0 && (
                  <div className="flex items-center justify-between bg-amber-50/50 px-5 py-3">
                    <div>
                      <p className="font-medium text-slate-900">
                        Dobra das férias + 1/3 (Art. 137 CLT)
                      </p>
                      <p className="text-xs text-slate-600">
                        Parcela indenizatória (isenta de INSS e IRRF — Lei 8.212/91 e ADI SRF 14/2005)
                      </p>
                    </div>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      +{formatBRL(result.doubleVacationPenalty + result.doubleVacationOneThird)}
                    </span>
                  </div>
                )}

                {result.abonoPecuniario > 0 && (
                  <>
                    <div className="flex items-center justify-between px-5 py-3">
                      <div>
                        <p className="font-medium text-slate-900">Abono Pecuniário (10 dias)</p>
                        <p className="text-xs text-slate-600">Isento de INSS e IRRF</p>
                      </div>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        +{formatBRL(result.abonoPecuniario)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-5 py-3">
                      <div>
                        <p className="font-medium text-slate-900">1/3 sobre Abono Pecuniário</p>
                        <p className="text-xs text-slate-600">Isento de INSS e IRRF</p>
                      </div>
                      <span className="font-semibold text-emerald-700 tabular-nums">
                        +{formatBRL(result.abonoOneThird)}
                      </span>
                    </div>
                  </>
                )}

                {result.thirteenthAdvance > 0 && (
                  <div className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="font-medium text-slate-900">Adiantamento 1ª parcela 13º</p>
                      <p className="text-xs text-slate-600">50% do salário base (sem descontos)</p>
                    </div>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      +{formatBRL(result.thirteenthAdvance)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-slate-900">Desconto INSS</p>
                    <p className="text-xs text-slate-600">
                      Sobre Férias + 1/3 ({formatBRL(result.taxableBase)})
                    </p>
                  </div>
                  <span className="font-semibold text-rose-600 tabular-nums">
                    -{formatBRL(result.inss)}
                  </span>
                </div>

                <div className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="font-medium text-slate-900">Desconto IRRF</p>
                    <p className="text-xs text-slate-600">
                      {result.irrf === 0
                        ? 'Isento na faixa informada'
                        : `Redutor 2026 aplicado: ${formatBRL(result.irrf2026Reduction)}`}
                    </p>
                  </div>
                  <span className="font-semibold text-rose-600 tabular-nums">
                    -{formatBRL(result.irrf)}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-200 bg-slate-50/60 px-5 py-3.5 text-sm">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>Total Líquido das Férias</span>
                  <span className="text-emerald-700 tabular-nums">
                    {formatBRL(result.netTotal)}
                  </span>
                </div>
              </div>
            </div>
            )}
          </div>
        </div>

        {/* Calendário Visual de Período Aquisitivo, Concessivo e Pagamento */}
        <section
          aria-label="Calendário de prazos das férias CLT"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Calendário de Prazos das Férias (CLT)
                </h2>
                <p className="text-xs text-slate-600">
                  Informe sua data de admissão para ver o período aquisitivo, o limite concessivo e a data-limite do depósito.
                </p>
              </div>
            </div>
            {!admissionDate && (
              <button
                type="button"
                onClick={() => setAdmissionDate('2025-03-10')}
                className="shrink-0 cursor-pointer self-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 sm:self-center"
              >
                Preencher data de exemplo
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ferias-admission" className="block text-xs font-semibold text-slate-700">
                Sua data de admissão
              </label>
              <input
                id="ferias-admission"
                type="date"
                value={admissionDate}
                onChange={(e) => setAdmissionDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="ferias-start" className="block text-xs font-semibold text-slate-700">
                Início previsto das férias (opcional)
              </label>
              <input
                id="ferias-start"
                type="date"
                value={plannedStartDate}
                onChange={(e) => setPlannedStartDate(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {schedule && (
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  1. Período Aquisitivo (12 meses)
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                  {schedule.acquisitiveStart} a {schedule.acquisitiveEnd}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {schedule.isAcquisitiveComplete
                    ? 'Período completo: direito adquirido às férias.'
                    : 'Em aquisição: o direito completa ao fim dos 12 meses.'}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  2. Período Concessivo (Limite CLT)
                </span>
                <p className="mt-1 text-sm font-bold text-slate-900 tabular-nums">
                  {schedule.concessiveStart} a {schedule.concessiveEnd}
                </p>
                <p className="mt-1 text-xs text-slate-700">
                  As férias devem ser concedidas até <strong>{schedule.concessiveEnd}</strong>; após essa data, são devidas em dobro (Art. 137 CLT).
                </p>
              </div>

              <div
                className={`rounded-xl border p-4 ${
                  schedule.isPastConcessiveLimit
                    ? 'border-amber-300 bg-amber-50/70'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  3. Prazo de Pagamento (Art. 145)
                </span>
                {schedule.paymentDeadline ? (
                  <>
                    <p className="mt-1 text-sm font-bold text-emerald-700 tabular-nums">
                      Até {schedule.paymentDeadline}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      2 dias antes do início em {schedule.plannedStartFormatted}.
                      {schedule.isPastConcessiveLimit && (
                        <strong className="mt-1 block text-amber-800">
                          Atenção: início após o fim do período concessivo ({schedule.concessiveEnd}).
                        </strong>
                      )}
                    </p>
                  </>
                ) : (
                  <p className="mt-1.5 text-xs text-slate-600">
                    Informe o <strong>início previsto das férias</strong> acima para ver a data exata do depósito (até 2 dias antes).
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        <AdSlot slotId="utilia-ferias-abaixo-resumo" label="Publicidade" format="horizontal" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['ferias-clt']} />
      <RelatedTools currentToolId="ferias-clt" />
      <ToolFaq title="Dúvidas sobre Cálculo de Férias CLT" items={FERIAS_FAQ} />

      <div className="mx-auto mt-6 max-w-5xl">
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
              CLT (Arts. 129 a 145)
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
            </a>
            . Descontos específicos do holerite (pensão, consignado ou coparticipação) podem alterar o líquido final.
          </span>
        </p>
        <CalculationFeedbackBar toolName="Calculadora de Férias CLT" />
      </div>
    </div>
  );
}
