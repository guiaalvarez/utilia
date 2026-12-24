import {
  AlertTriangle,
  Award,
  Briefcase,
  Building2,
  Calculator,
  Check,
  Copy,
  Info,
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
import { BreakEvenChart } from '../components/tributario/BreakEvenChart';
import { TOOL_GUIDES } from '../data/toolGuides';
import { getToolById } from '../data/tools';
import { useCalculationTracker } from '../hooks/useCalculationTracker';
import { usePageMeta } from '../hooks/usePageMeta';
import { trackExportDownload } from '../utils/analytics';
import { copyToClipboard } from '../utils/clipboard';
import { formatBRL, formatPercentBR } from '../utils/extrato/cleaner';
import {
  calculateNetSalary,
  calculatePjProposalScenarios,
  compareCltVsPj,
  findPjBreakEvenMonthly,
  PJ_REGIME_LABELS,
  PjRegime,
} from '../utils/tributario/calculators';

const TRIBUTARIO_FAQ: FaqEntry[] = [
  {
    question: 'Como funciona o Fator R no Simples Nacional para PJ?',
    answer:
      'Atividades intelectuais (como TI, engenharia, consultoria e marketing) normalmente pagam Anexo V (a partir de 15,5%). Porém, se o pró-labore for igual ou superior a 28% do faturamento bruto, a empresa pode tributar pelo Anexo III (a partir de 6%), reduzindo bastante o imposto.',
  },
  {
    question: 'A calculadora considera a isenção de IRRF até R$ 5.000 em 2026?',
    answer:
      'Sim! Por padrão ativamos o redutor adicional de IRRF vigente em 2026 (isenção total para salários até R$ 5.000/mês e redução gradual até R$ 7.350/mês), além de escolher automaticamente entre desconto simplificado ou deduções legais (INSS + dependentes).',
  },
  {
    question: 'Por que o comparador pergunta se o PJ fatura 11 ou 12 meses no ano?',
    answer:
      'Na CLT você recebe férias remuneradas + 1/3 constitucional + 13º salário. No PJ, se você tirar 30 dias de descanso sem emitir nota, fatura 11 meses no ano enquanto contabilidade e plano de saúde continuam nos 12 meses. Essa opção torna a comparação anual justa.',
  },
];

function parseNumericInput(val: string): number {
  const cleaned = val.replace(/[^\d.,]/g, '').replace(',', '.');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

const CLT_PJ_META = getToolById('clt-vs-pj');

export function CltVsPjPage() {
  usePageMeta({
    title: CLT_PJ_META.seoTitle,
    description: CLT_PJ_META.seoDescription,
  });

  const resultCardRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'clt-pj' | 'proposta-pj' | 'salario'>('clt-pj');

  // Estado Comparador CLT vs PJ
  const [cltGross, setCltGross] = useState('8000,00');
  const [cltBenefits, setCltBenefits] = useState('1400,00');
  const [cltDependents, setCltDependents] = useState('0');
  const [includeFgts, setIncludeFgts] = useState(true);

  const [pjGross, setPjGross] = useState('12500,00');
  const [pjRegime, setPjRegime] = useState<PjRegime>('simples-fator-r');
  const [pjAccountingCost, setPjAccountingCost] = useState('250,00');
  const [pjHealthPlan, setPjHealthPlan] = useState('500,00');
  const [pjPrivatePension, setPjPrivatePension] = useState('300,00');
  const [pjOtherCosts, setPjOtherCosts] = useState('100,00');
  const [pjProvision13thVac, setPjProvision13thVac] = useState(true);
  const [pjProfitDistStr, setPjProfitDistStr] = useState('100');
  const [pjBilledMonths, setPjBilledMonths] = useState<number>(11);
  const [applyIr2026, setApplyIr2026] = useState(true);

  // Estado Salário Líquido
  const [salGross, setSalGross] = useState('6500,00');
  const [salDeps, setSalDeps] = useState('0');
  const [salOtherDiscounts, setSalOtherDiscounts] = useState('0,00');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const parsedCltGross = parseMoneyInput(cltGross);
  const parsedPjGross = parseMoneyInput(pjGross);
  const parsedSalGross = parseMoneyInput(salGross);

  const cltGrossError =
    parsedCltGross === null || parsedCltGross <= 0
      ? 'Informe um salário bruto CLT maior que zero.'
      : null;
  const pjGrossError =
    parsedPjGross === null || parsedPjGross <= 0
      ? 'Informe um faturamento mensal PJ maior que zero.'
      : null;
  const salGrossError =
    parsedSalGross === null || parsedSalGross <= 0
      ? 'Informe um salário bruto maior que zero.'
      : null;
  const comparisonReady = !cltGrossError && !pjGrossError;

  const comparisonInput = useMemo(
    () => ({
      cltGross: parsedCltGross ?? 0,
      cltBenefits: parseMoneyInput(cltBenefits) ?? 0,
      cltDependents: Math.floor(parseNumericInput(cltDependents)),
      includeFgts,
      pjGross: parsedPjGross ?? 0,
      pjRegime,
      pjAccountingCost: parseMoneyInput(pjAccountingCost) ?? 0,
      pjHealthPlan: parseMoneyInput(pjHealthPlan) ?? 0,
      pjPrivatePension: parseMoneyInput(pjPrivatePension) ?? 0,
      pjOtherCosts: parseMoneyInput(pjOtherCosts) ?? 0,
      pjIncludeVacation13thProvision: pjProvision13thVac,
      pjProfitDistributionPercent: Math.min(100, Math.max(0, parseNumericInput(pjProfitDistStr))),
      pjBilledMonthsPerYear: pjBilledMonths,
      applyIr2026Exemption: applyIr2026,
    }),
    [
      parsedCltGross,
      cltBenefits,
      cltDependents,
      includeFgts,
      parsedPjGross,
      pjRegime,
      pjAccountingCost,
      pjHealthPlan,
      pjPrivatePension,
      pjOtherCosts,
      pjProvision13thVac,
      pjProfitDistStr,
      pjBilledMonths,
      applyIr2026,
    ],
  );

  const comparison = useMemo(() => compareCltVsPj(comparisonInput), [comparisonInput]);
  const pjBreakEven = useMemo(
    () => (comparisonReady ? findPjBreakEvenMonthly(comparisonInput) : 0),
    [comparisonInput, comparisonReady],
  );
  const proposalScenarios = useMemo(
    () => (!cltGrossError ? calculatePjProposalScenarios(comparisonInput) : null),
    [comparisonInput, cltGrossError],
  );

  const netSalary = useMemo(
    () =>
      calculateNetSalary(
        parsedSalGross ?? 0,
        Math.floor(parseNumericInput(salDeps)),
        parseMoneyInput(salOtherDiscounts) ?? 0,
        applyIr2026,
      ),
    [parsedSalGross, salDeps, salOtherDiscounts, applyIr2026],
  );

  useCalculationTracker(
    'clt-vs-pj',
    mode === 'clt-pj' ? comparisonReady : mode === 'proposta-pj' ? !cltGrossError : !salGrossError,
    `${mode}|${cltGross}|${pjGross}|${pjRegime}|${salGross}`,
    mode,
  );

  const handleCopySummary = async () => {
    const lines =
      mode === 'clt-pj'
        ? [
            'Simulação CLT vs PJ — Utilia',
            `• CLT Bruto: ${formatBRL(comparisonInput.cltGross)} → Equivalente líquido/mês: ${formatBRL(comparison.clt.totalMonthlyEquivalent)}`,
            `• PJ Bruto (${PJ_REGIME_LABELS[pjRegime]}): ${formatBRL(comparisonInput.pjGross)} → Equivalente líquido/mês: ${formatBRL(comparison.pj.monthlyEquivalentAnnualized)}`,
            `• Resultado: ${
              comparison.winner === 'EMPATE'
                ? 'Empate técnico'
                : `${comparison.winner} compensa ${formatBRL(Math.abs(comparison.monthlyDiff))}/mês a mais (${formatBRL(Math.abs(comparison.annualDiff))}/ano)`
            }`,
            pjBreakEven > 0 ? `• Ponto de equilíbrio PJ: ${formatBRL(pjBreakEven)}/mês` : '',
            'Simulado em https://useutilia.com.br/ferramentas/clt-vs-pj',
          ].filter(Boolean)
        : [
            'Cálculo de Salário Líquido 2026 — Utilia',
            `• Salário Bruto: ${formatBRL(parseNumericInput(salGross))}`,
            `• INSS: -${formatBRL(netSalary.inss)} | IRRF: -${formatBRL(netSalary.irrf)}`,
            `• Salário Líquido: ${formatBRL(netSalary.netSalary)} (${formatPercentBR(netSalary.netPercentage, 1)} do bruto)`,
            'Simulado em https://useutilia.com.br/ferramentas/clt-vs-pj',
          ];

    const ok = await copyToClipboard(lines.join('\n'));
    if (ok) {
      trackExportDownload('clt-vs-pj', 'copy_summary');
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    }
  };

  return (
    <div>
      <ToolHeader
        category="Trabalhista & Renda"
        title="CLT vs PJ &"
        highlight="Salário Líquido 2026"
        description="Simule propostas de emprego comparando salário líquido real, benefícios, FGTS, 13º, férias, Simples Nacional (Anexo III, V, Fator R) e MEI."
      />

      {/* Seletor de Modo + Toggle IRRF 2026 */}
      <div className="mx-auto mb-6 flex max-w-5xl flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div
          role="tablist"
          className="grid w-full grid-cols-1 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs sm:inline-flex sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'clt-pj'}
            onClick={() => setMode('clt-pj')}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm sm:py-2 ${
              mode === 'clt-pj'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Briefcase className="h-4 w-4 shrink-0" />
            Comparador CLT vs PJ
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'proposta-pj'}
            onClick={() => setMode('proposta-pj')}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm sm:py-2 ${
              mode === 'proposta-pj'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Award className="h-4 w-4 shrink-0" />
            Qual proposta PJ pedir?
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'salario'}
            onClick={() => setMode('salario')}
            className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all sm:text-sm sm:py-2 ${
              mode === 'salario'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calculator className="h-4 w-4 shrink-0" />
            Salário Líquido
          </button>
        </div>

        <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 shadow-2xs sm:py-2">
          <input
            type="checkbox"
            checked={applyIr2026}
            onChange={(e) => setApplyIr2026(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>Aplicar regra IRRF 2026 (isento até R$ 5.000)</span>
        </label>
      </div>

      {mode === 'clt-pj' ? (
        <div className="mx-auto max-w-5xl space-y-6">
          <StickyResultBar
            targetRef={resultCardRef}
            enabled={comparisonReady}
            primaryLabel={
              comparison.winner === 'EMPATE'
                ? 'Empate técnico CLT × PJ'
                : `${comparison.winner} compensa mais`
            }
            primaryValue={
              comparison.winner === 'EMPATE'
                ? `${formatBRL(comparison.pj.monthlyEquivalentAnnualized)}/mês`
                : `+${formatBRL(Math.abs(comparison.monthlyDiff))}/mês`
            }
            secondaryLabel="CLT × PJ (equiv./mês)"
            secondaryValue={`${formatBRL(comparison.clt.totalMonthlyEquivalent)} × ${formatBRL(comparison.pj.monthlyEquivalentAnnualized)}`}
          />
          {/* Veredito principal */}
          <div
            ref={resultCardRef}
            className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm"
          >
            {!comparisonReady ? (
              <div className="flex flex-col items-start justify-between gap-3 py-2 sm:flex-row sm:items-center">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Aguardando valores válidos
                  </span>
                  <h2 className="mt-2.5 text-xl font-bold tracking-tight text-white">
                    Preencha o salário bruto CLT e o faturamento PJ para ver a comparação
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    Informe valores maiores que R$ 0,00 nos dois campos abaixo para calcular o líquido equivalente e o ponto de equilíbrio.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                      <Award className="h-3.5 w-3.5" />
                      Resultado da simulação anualizada
                    </div>
                    <h2 className="mt-2.5 text-2xl font-bold tracking-tight sm:text-3xl">
                      {comparison.winner === 'EMPATE'
                        ? 'Empate técnico entre CLT e PJ'
                        : comparison.winner === 'PJ'
                          ? `PJ compensa ${formatBRL(Math.abs(comparison.monthlyDiff))}/mês a mais`
                          : `CLT compensa ${formatBRL(Math.abs(comparison.monthlyDiff))}/mês a mais`}
                    </h2>
                    <p className="mt-1 text-sm text-slate-300">
                      {comparison.winner === 'EMPATE'
                        ? 'A diferença líquida mensal entre as duas propostas é inferior a R$ 50.'
                        : `Diferença estimada de ${formatBRL(Math.abs(comparison.annualDiff))} por ano (+${formatPercentBR(comparison.diffPercent, 1)} líquido equivalente).`}
                    </p>
                    {pjBreakEven > 0 && (
                      <p className="mt-2 text-xs text-emerald-200/90">
                        Ponto de equilíbrio: no regime escolhido, faturar{' '}
                        <strong className="font-semibold text-white">{formatBRL(pjBreakEven)}/mês</strong>{' '}
                        no PJ empata com esta proposta CLT.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col items-stretch gap-2.5 shrink-0">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-white/10 px-4 py-3 backdrop-blur-xs">
                        <span className="text-[11px] font-medium uppercase text-slate-300">
                          Equivalente CLT / mês
                        </span>
                        <p className="mt-1 text-lg font-bold text-white tabular-nums">
                          {formatBRL(comparison.clt.totalMonthlyEquivalent)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-emerald-500/20 px-4 py-3 border border-emerald-400/30">
                        <span className="text-[11px] font-medium uppercase text-emerald-200">
                          Equivalente PJ / mês
                        </span>
                        <p className="mt-1 text-lg font-bold text-emerald-300 tabular-nums">
                          {formatBRL(comparison.pj.monthlyEquivalentAnnualized)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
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
                </div>

                {comparison.pj.meiLimitExceeded && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-500/20 px-4 py-2.5 text-xs font-medium text-amber-200 border border-amber-400/30">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>
                      Atenção: este faturamento anual ultrapassa o teto do MEI (R$ 81.000/ano).
                      Considere simular no Simples Nacional (Anexo III ou Fator R).
                    </span>
                  </div>
                )}
                {comparison.pj.simplesLimitExceeded && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-500/20 px-4 py-2.5 text-xs font-medium text-amber-200 border border-amber-400/30">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>
                      Atenção: este faturamento anual ({formatBRL(comparisonInput.pjGross * comparisonInput.pjBilledMonthsPerYear)}/ano) ultrapassa o teto legal do Simples Nacional (R$ 4,8 milhões/ano). Simule no Lucro Presumido ou consulte um contador.
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Formulários lado a lado */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Card CLT */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Proposta CLT</h3>
                  <p className="text-xs text-slate-500">Salário bruto, benefícios, 13º, férias e FGTS</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="clt-gross" className="block text-xs font-semibold text-slate-700">
                    Salário Bruto Mensal
                  </label>
                  <CurrencyInput
                    id="clt-gross"
                    value={cltGross}
                    onChange={setCltGross}
                    error={cltGrossError}
                    size="lg"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="clt-benefits" className="block text-xs font-semibold text-slate-700">
                      Benefícios / mês (VR, VA, Saúde)
                    </label>
                    <CurrencyInput
                      id="clt-benefits"
                      value={cltBenefits}
                      onChange={setCltBenefits}
                    />
                  </div>
                  <div>
                    <label htmlFor="clt-dependents" className="block text-xs font-semibold text-slate-700">
                      Dependentes (IRRF)
                    </label>
                    <input
                      id="clt-dependents"
                      type="number"
                      min="0"
                      max="15"
                      value={cltDependents}
                      aria-invalid={Number(cltDependents) < 0 || Number(cltDependents) > 15}
                      onChange={(e) => setCltDependents(e.target.value)}
                      className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none ${
                        Number(cltDependents) < 0 || Number(cltDependents) > 15
                          ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                          : 'border-slate-200 focus:border-emerald-500'
                      }`}
                    />
                    {(Number(cltDependents) < 0 || Number(cltDependents) > 15) && (
                      <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                        Informe entre 0 e 15 dependentes.
                      </p>
                    )}
                  </div>
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={includeFgts}
                    onChange={(e) => setIncludeFgts(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Incluir FGTS (8%) no ganho equivalente CLT
                </label>

                {comparisonReady && (
                <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Salário líquido no holerite</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatBRL(comparison.clt.monthlyNetSalary)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Descontos mensais (INSS + IRRF)</span>
                    <span className="tabular-nums">
                      -{formatBRL(comparison.clt.monthlyInss + comparison.clt.monthlyIrrf)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Benefícios isentos (VR/VA/Saúde)</span>
                    <span className="tabular-nums">+{formatBRL(comparison.clt.monthlyBenefits)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>13º + 1/3 Férias (proporcional mensal)</span>
                    <span className="tabular-nums">
                      +
                      {formatBRL(
                        comparison.clt.monthlyThirteenthProportional +
                          comparison.clt.monthlyVacationBonusProportional,
                      )}
                    </span>
                  </div>
                  {includeFgts && (
                    <div className="space-y-1 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-[11px] text-slate-600">
                      <div className="flex justify-between font-medium text-slate-800">
                        <span>FGTS anualizado / mês (salários + 13º + 1/3 férias)</span>
                        <span className="tabular-nums text-emerald-700">
                          +{formatBRL(comparison.clt.wealthMonthlyEquivalent)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>• FGTS mensal (8% × 12 salários)</span>
                        <span className="tabular-nums">
                          {formatBRL(comparison.clt.monthlyFgts)}/mês ({formatBRL(comparison.clt.annualFgtsOnSalaries)}/ano)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>• FGTS sobre 13º salário (8%)</span>
                        <span className="tabular-nums">
                          {formatBRL(comparison.clt.annualFgtsOnThirteenth)}/ano
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>• FGTS sobre 1/3 de férias gozadas (8%)</span>
                        <span className="tabular-nums">
                          {formatBRL(comparison.clt.annualFgtsOnVacationThird)}/ano
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-slate-900">
                    <span>Total Equivalente CLT / mês</span>
                    <span className="text-emerald-700 tabular-nums">
                      {formatBRL(comparison.clt.totalMonthlyEquivalent)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-600">
                    <span>Total líquido anual estimado</span>
                    <span className="font-semibold tabular-nums">
                      {formatBRL(comparison.clt.totalAnnualEquivalent)}
                    </span>
                  </div>
                </div>
                )}
              </div>
            </div>

            {/* Card PJ */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Proposta PJ</h3>
                  <p className="text-xs text-slate-500">Impostos, pró-labore, contabilidade e férias</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="pj-gross" className="block text-xs font-semibold text-slate-700">
                    Faturamento Bruto Mensal PJ
                  </label>
                  <CurrencyInput
                    id="pj-gross"
                    value={pjGross}
                    onChange={setPjGross}
                    error={pjGrossError}
                    size="lg"
                  />
                </div>

                <div>
                  <label htmlFor="pj-regime" className="block text-xs font-semibold text-slate-700">
                    Regime Tributário
                  </label>
                  <select
                    id="pj-regime"
                    value={pjRegime}
                    title={PJ_REGIME_LABELS[pjRegime]}
                    onChange={(e) => setPjRegime(e.target.value as PjRegime)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
                  >
                    {(Object.keys(PJ_REGIME_LABELS) as PjRegime[]).map((key) => (
                      <option key={key} value={key}>
                        {PJ_REGIME_LABELS[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pj-accounting" className="block text-xs font-semibold text-slate-700">
                      Contabilidade / mês
                    </label>
                    <CurrencyInput
                      id="pj-accounting"
                      disabled={pjRegime === 'mei'}
                      value={pjRegime === 'mei' ? '0,00' : pjAccountingCost}
                      onChange={setPjAccountingCost}
                    />
                  </div>
                  <div>
                    <label htmlFor="pj-health-cost" className="block text-xs font-semibold text-slate-700">
                      Plano de Saúde PJ / mês
                    </label>
                    <CurrencyInput
                      id="pj-health-cost"
                      value={pjHealthPlan}
                      onChange={setPjHealthPlan}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pj-pension-cost" className="block text-xs font-semibold text-slate-700">
                      Previdência / Reserva PJ (opcional)
                    </label>
                    <CurrencyInput
                      id="pj-pension-cost"
                      value={pjPrivatePension}
                      onChange={setPjPrivatePension}
                    />
                  </div>
                  <div>
                    <label htmlFor="pj-other-costs" className="block text-xs font-semibold text-slate-700">
                      Outros custos PJ / mês
                    </label>
                    <CurrencyInput
                      id="pj-other-costs"
                      value={pjOtherCosts}
                      onChange={setPjOtherCosts}
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={pjProvision13thVac}
                    onChange={(e) => setPjProvision13thVac(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600"
                  />
                  <span>
                    Separar reserva financeira de 13º + 1/3 férias (11,11% = (1+1/3)/12)
                    <span className="block text-[11px] font-normal text-slate-500">
                      Reserva patrimonial pessoal — não é tributo e não reduz o total líquido anual PJ.
                    </span>
                  </span>
                </label>

                {pjRegime !== 'mei' && (
                  <div>
                    <label
                      htmlFor="pj-profit-dist"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Distribuição mensal de lucros à PF (%)
                    </label>
                    <input
                      id="pj-profit-dist"
                      type="number"
                      min="0"
                      max="100"
                      step="5"
                      value={pjProfitDistStr}
                      onChange={(e) => setPjProfitDistStr(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:border-emerald-500 focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] leading-snug text-slate-600">
                      Padrão 100%. Em 2026 (Lei nº 15.270/2025), o IRRF de 10% incide se o lucro efetivamente distribuído à PF ultrapassar R$ 50 mil/mês; o restante permanece retido no caixa PJ.
                    </p>
                  </div>
                )}

                <div>
                  <label htmlFor="pj-billed-months" className="block text-xs font-semibold text-slate-700">
                    Meses faturados por ano
                  </label>
                  <select
                    id="pj-billed-months"
                    value={pjBilledMonths}
                    onChange={(e) => setPjBilledMonths(Number(e.target.value))}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
                  >
                    <option value={11}>11 meses faturados (com 1 mês de férias)</option>
                    <option value={12}>12 meses faturados (sem pausa no ano)</option>
                  </select>
                  <p className="mt-1 text-xs text-slate-600">
                    Com 11 meses faturados, os custos fixos mensais (contabilidade e saúde) continuam sendo descontados nos 12 meses do ano.
                  </p>
                </div>

                {comparisonReady && (
                <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Imposto PJ (DAS / Tributos — {formatPercentBR(comparison.pj.taxRate, 2)})</span>
                    <span className="tabular-nums text-rose-700">
                      -{formatBRL(comparison.pj.taxAmount)}
                    </span>
                  </div>
                  {comparison.pj.proLabore > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>
                        INSS (11%) + IRRF s/ pró-labore ({formatBRL(comparison.pj.proLabore)})
                      </span>
                      <span className="tabular-nums text-rose-700">
                        -{formatBRL(comparison.pj.inssProLabore + comparison.pj.irrfProLabore)}
                      </span>
                    </div>
                  )}
                  {comparison.pj.cppProLabore > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>CPP patronal (20% s/ pró-labore — Lei 8.212/91)</span>
                      <span className="tabular-nums text-rose-700">
                        -{formatBRL(comparison.pj.cppProLabore)}
                      </span>
                    </div>
                  )}
                  {comparison.pj.dividendIrrfApplied && (
                    <div className="flex justify-between text-amber-800 font-medium">
                      <span>
                        IRRF 10% s/ lucros distribuídos ({formatBRL(comparison.pj.distributedProfitMonthly)} &gt; R$ 50 mil/mês — Lei 15.270/25)
                      </span>
                      <span className="tabular-nums text-rose-700">
                        -{formatBRL(comparison.pj.dividendIrrf)}
                      </span>
                    </div>
                  )}
                  {comparison.pj.dividendIrrfPremiseNote && (
                    <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900">
                      {comparison.pj.dividendIrrfPremiseNote}
                    </p>
                  )}
                  {comparison.pj.retainedProfitMonthly > 0 && (
                    <div className="flex justify-between text-sky-800">
                      <span>
                        Lucro retido na conta PJ ({formatPercentBR(100 - comparison.pj.profitDistributionPercent, 0)} não distribuído no mês)
                      </span>
                      <span className="font-semibold tabular-nums">
                        {formatBRL(comparison.pj.retainedProfitMonthly)}/mês
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600">
                    <span>Contabilidade + outros custos mensais</span>
                    <span className="tabular-nums text-rose-700">
                      -{formatBRL(comparison.pj.accountingCost + comparison.pj.otherCosts)}
                    </span>
                  </div>
                  {comparison.pj.healthPlanCost > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Plano de saúde PJ (descontado nos 12 meses)</span>
                      <span className="tabular-nums text-rose-700">
                        -{formatBRL(comparison.pj.healthPlanCost)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-700 font-medium">
                    <span>Líquido no mês faturado</span>
                    <span className="tabular-nums">{formatBRL(comparison.pj.monthlyNet)}</span>
                  </div>
                  <div className="mt-2 space-y-1 rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-[11px] text-slate-600">
                    <div className="flex justify-between">
                      <span>
                        {comparison.pj.billedMonths} meses faturados ({comparison.pj.billedMonths} ×{' '}
                        {formatBRL(comparison.pj.monthlyNet)})
                      </span>
                      <span className="font-semibold tabular-nums text-slate-800">
                        {formatBRL(comparison.pj.annualBilledNetSubtotal)}
                      </span>
                    </div>
                    {comparison.pj.unbilledMonths > 0 && (
                      <div className="flex justify-between text-rose-700">
                        <span>
                          {comparison.pj.unbilledMonths} mês de férias (custos fixos continuam:{' '}
                          {formatBRL(comparison.pj.fixedMonthlyCosts)})
                        </span>
                        <span className="font-semibold tabular-nums">
                          -{formatBRL(comparison.pj.annualUnbilledFixedCosts)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between border-t border-slate-100 pt-1 text-slate-800 font-semibold">
                      <span>Total líquido anual (12 meses)</span>
                      <span className="tabular-nums">{formatBRL(comparison.pj.totalAnnualNet)}</span>
                    </div>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2.5 text-sm font-bold text-slate-900">
                    <span>Equivalente PJ / mês (total anual ÷ 12)</span>
                    <span className="text-emerald-700 tabular-nums">
                      {formatBRL(comparison.pj.monthlyEquivalentAnnualized)}
                    </span>
                  </div>
                </div>
                )}
              </div>
            </div>
          </div>

          {comparisonReady && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                Comparação Mensal e Anual — Líquido, Patrimônio e Benefícios
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">Componente</th>
                      <th className="px-4 py-2.5 text-right font-semibold">CLT / mês</th>
                      <th className="px-4 py-2.5 text-right font-semibold">PJ / mês</th>
                      <th className="px-4 py-2.5 text-right font-semibold">CLT / ano</th>
                      <th className="px-5 py-2.5 text-right font-semibold">PJ / ano</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="px-5 py-2.5 font-medium text-slate-800">
                        Remuneração líquida livre (caixa mensal)
                        {pjProvision13thVac && comparison.pj.vacation13thProvisionMonthly > 0 && (
                          <span className="block text-[11px] font-normal text-slate-500">
                            PJ após separar reserva financeira (não tributo) de {formatBRL(comparison.pj.vacation13thProvisionMonthly)}/mês (11,11% para férias + 13º)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                        {formatBRL(comparison.clt.cashMonthlyEquivalent)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                        {formatBRL(comparison.pj.cashMonthlyEquivalent)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                        {formatBRL(comparison.clt.cashAnnualEquivalent)}
                      </td>
                      <td className="px-5 py-2.5 text-right tabular-nums text-slate-600">
                        {formatBRL(comparison.pj.cashAnnualEquivalent)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-medium text-slate-800">
                        Patrimônio acumulado (FGTS × Previdência/Reserva PJ)
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                        {formatBRL(comparison.clt.wealthMonthlyEquivalent)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                        {formatBRL(comparison.pj.wealthMonthlyEquivalent + comparison.pj.vacation13thProvisionMonthly)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                        {formatBRL(comparison.clt.wealthAnnualEquivalent)}
                      </td>
                      <td className="px-5 py-2.5 text-right tabular-nums text-slate-600">
                        {formatBRL(comparison.pj.wealthAnnualEquivalent + comparison.pj.vacation13thProvisionAnnual)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-5 py-2.5 font-medium text-slate-800">
                        Benefícios indiretos (VR/VA/Saúde CLT)
                        {comparison.pj.healthPlanCost > 0 && (
                          <span className="block text-[11px] font-normal text-slate-600">
                            No PJ, o plano de saúde ({formatBRL(comparison.pj.healthPlanCost)}/mês × 12 ={' '}
                            {formatBRL(comparison.pj.healthPlanCost * 12)}/ano) já foi abatido como custo acima.
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                        {formatBRL(comparison.clt.indirectBenefitsMonthly)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">
                        R$ 0,00
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-slate-600">
                        {formatBRL(comparison.clt.indirectBenefitsAnnual)}
                      </td>
                      <td className="px-5 py-2.5 text-right tabular-nums text-slate-500">
                        R$ 0,00
                      </td>
                    </tr>
                    <tr className="bg-slate-50/70 font-bold text-slate-900">
                      <td className="px-5 py-3">Pacote econômico total</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatBRL(comparison.clt.totalMonthlyEquivalent)}
                      </td>
                      <td className="px-4 py-3 text-right text-emerald-700 tabular-nums">
                        {formatBRL(comparison.pj.monthlyEquivalentAnnualized)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatBRL(comparison.clt.totalAnnualEquivalent)}
                      </td>
                      <td className="px-5 py-3 text-right text-emerald-700 tabular-nums">
                        {formatBRL(comparison.pj.totalAnnualNet)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {comparisonReady && pjBreakEven > 0 && (
            <BreakEvenChart
              input={comparisonInput}
              comparison={comparison}
              breakEven={pjBreakEven}
            />
          )}

          <AdSlot slotId="utilia-cltpj-abaixo-resumo" label="Publicidade" format="horizontal" />
        </div>
      ) : mode === 'proposta-pj' ? (
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">Sua referência CLT e custos PJ</h2>
              <p className="mt-1 text-xs text-slate-600">
                Informe quanto você ganha (ou recebeu de proposta) na CLT para descobrir quanto pedir como PJ.
              </p>

              <div className="mt-4 space-y-4">
                <div>
                  <label htmlFor="prop-clt-gross" className="block text-xs font-semibold text-slate-700">
                    Salário Bruto CLT
                  </label>
                  <CurrencyInput
                    id="prop-clt-gross"
                    value={cltGross}
                    onChange={setCltGross}
                    error={cltGrossError}
                    size="lg"
                  />
                </div>
                <div>
                  <label htmlFor="prop-clt-ben" className="block text-xs font-semibold text-slate-700">
                    Benefícios CLT / mês (VR, VA, Saúde)
                  </label>
                  <CurrencyInput id="prop-clt-ben" value={cltBenefits} onChange={setCltBenefits} />
                </div>
                <div>
                  <label htmlFor="prop-pj-regime" className="block text-xs font-semibold text-slate-700">
                    Regime tributário PJ pretendido
                  </label>
                  <select
                    id="prop-pj-regime"
                    value={pjRegime}
                    title={PJ_REGIME_LABELS[pjRegime]}
                    onChange={(e) => setPjRegime(e.target.value as PjRegime)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(PJ_REGIME_LABELS) as PjRegime[]).map((k) => (
                      <option key={k} value={k}>
                        {PJ_REGIME_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="prop-pj-acc" className="block text-xs font-semibold text-slate-700">
                      Contabilidade / mês
                    </label>
                    <CurrencyInput
                      id="prop-pj-acc"
                      value={pjAccountingCost}
                      onChange={setPjAccountingCost}
                      disabled={pjRegime === 'mei'}
                    />
                  </div>
                  <div>
                    <label htmlFor="prop-pj-health" className="block text-xs font-semibold text-slate-700">
                      Plano de Saúde PJ
                    </label>
                    <CurrencyInput
                      id="prop-pj-health"
                      value={pjHealthPlan}
                      onChange={setPjHealthPlan}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:sticky lg:top-24 lg:col-span-7 lg:self-start">
              {proposalScenarios ? (
                <>
                  <StickyResultBar
                    targetRef={resultCardRef}
                    enabled={Boolean(proposalScenarios)}
                    primaryLabel="Proposta PJ sugerida (11m)"
                    primaryValue={`${formatBRL(proposalScenarios.probable.pjMonthly)}/mês`}
                    secondaryLabel="Equivalente CLT"
                    secondaryValue={`${formatBRL(comparison.clt.totalMonthlyEquivalent)}/mês`}
                  />
                  <div
                    ref={resultCardRef}
                    className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                      <Award className="h-3.5 w-3.5" />
                      Proposta PJ sugerida (cenário provável — 11 meses faturados)
                    </span>
                    <p className="mt-3 text-3xl font-bold text-emerald-400 tabular-nums sm:text-4xl">
                      {formatBRL(proposalScenarios.probable.pjMonthly)}
                      <span className="text-base font-medium text-slate-300"> / mês</span>
                    </p>
                    <p className="mt-1.5 text-xs text-slate-300">
                      Para preservar o mesmo padrão econômico do seu pacote CLT de{' '}
                      <strong className="text-white">{formatBRL(comparison.clt.totalMonthlyEquivalent)}/mês</strong>{' '}
                      (equivalente a {formatBRL(comparison.clt.totalAnnualEquivalent)}/ano).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          key: 'optimistic',
                          badge: 'Otimista (12m)',
                          title: 'Mínimo p/ empatar',
                          data: proposalScenarios.optimistic,
                          accent: 'border-slate-200 bg-white',
                        },
                        {
                          key: 'probable',
                          badge: 'Provável (11m)',
                          title: 'Equilíbrio real',
                          data: proposalScenarios.probable,
                          accent: 'border-emerald-300 bg-emerald-50/50',
                        },
                        {
                          key: 'conservative',
                          badge: 'Conservador (+15%)',
                          title: 'Com margem de risco',
                          data: proposalScenarios.conservative,
                          accent: 'border-slate-300 bg-white',
                        },
                      ] as const
                    ).map((card) => (
                      <div
                        key={card.key}
                        className={`flex flex-col justify-between rounded-2xl border p-4 shadow-2xs ${card.accent}`}
                      >
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                            {card.badge}
                          </span>
                          <p className="mt-1 text-xs font-semibold text-slate-600">{card.title}</p>
                          <p className="mt-1.5 text-xl font-bold text-slate-900 tabular-nums">
                            {formatBRL(card.data.pjMonthly)}
                          </p>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                            {card.data.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPjGross(card.data.pjMonthly.toFixed(2).replace('.', ','));
                            setPjBilledMonths(card.key === 'optimistic' ? 12 : 11);
                            setMode('clt-pj');
                          }}
                          className="mt-3 w-full cursor-pointer rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Simular este valor
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                  Informe um salário bruto CLT maior que zero para calcular os cenários de proposta PJ.
                </div>
              )}
            </div>
          </div>

          <AdSlot slotId="utilia-cltpj-abaixo-resumo" label="Publicidade" format="horizontal" />
        </div>
      ) : (
        <div className="mx-auto max-w-5xl space-y-6">
          {/* Calculadora de Salário Líquido */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <h2 className="text-base font-bold text-slate-900">Dados do holerite</h2>
              <p className="mt-1 text-xs text-slate-500">
                Preencha seu salário bruto para calcular INSS e IRRF automaticamente.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="sal-gross" className="block text-xs font-semibold text-slate-700">
                    Salário Bruto Mensal
                  </label>
                  <CurrencyInput
                    id="sal-gross"
                    value={salGross}
                    onChange={setSalGross}
                    error={salGrossError}
                    size="lg"
                  />
                </div>
                <div>
                  <label htmlFor="sal-deps" className="block text-xs font-semibold text-slate-700">
                    Número de dependentes
                  </label>
                  <input
                    id="sal-deps"
                    type="number"
                    min="0"
                    max="15"
                    value={salDeps}
                    aria-invalid={Number(salDeps) < 0 || Number(salDeps) > 15}
                    onChange={(e) => setSalDeps(e.target.value)}
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none ${
                      Number(salDeps) < 0 || Number(salDeps) > 15
                        ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                        : 'border-slate-200 focus:border-emerald-500'
                    }`}
                  />
                  {(Number(salDeps) < 0 || Number(salDeps) > 15) && (
                    <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
                      Informe entre 0 e 15 dependentes.
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="sal-other-discounts" className="block text-xs font-semibold text-slate-700">
                    Outros descontos (VT, Plano de saúde, etc.)
                  </label>
                  <CurrencyInput
                    id="sal-other-discounts"
                    value={salOtherDiscounts}
                    onChange={setSalOtherDiscounts}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <StickyResultBar
                targetRef={resultCardRef}
                enabled={!salGrossError}
                primaryLabel="Salário Líquido Estimado"
                primaryValue={formatBRL(netSalary.netSalary)}
                secondaryLabel="Descontos totais"
                secondaryValue={`-${formatBRL(netSalary.totalDiscounts)}`}
              />
              <div
                ref={resultCardRef}
                className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm"
              >
                {salGrossError ? (
                  <div className="py-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Aguardando salário bruto
                    </span>
                    <p className="mt-2.5 text-lg font-bold text-white">
                      Informe um salário bruto para calcular INSS e IRRF
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      Digite um valor maior que R$ 0,00 no campo ao lado.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                        Salário Líquido Estimado
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopySummary}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
                        >
                          {copiedSummary ? (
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
                        <Wallet className="h-5 w-5 text-emerald-400" />
                      </div>
                    </div>
                    <p className="mt-2 text-3xl font-bold text-emerald-400 tabular-nums sm:text-4xl">
                      {formatBRL(netSalary.netSalary)}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      Você recebe <strong className="text-white">{formatPercentBR(netSalary.netPercentage, 1)}</strong> do salário
                      bruto ({formatBRL(netSalary.totalDiscounts)} em descontos totais).
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-white/10 p-3.5">
                        <span className="text-[11px] font-semibold uppercase text-slate-300">INSS</span>
                        <p className="mt-1 text-base font-bold text-white tabular-nums">
                          -{formatBRL(netSalary.inss)}
                        </p>
                        <span className="text-[11px] text-slate-300">
                          Efetiva: {formatPercentBR(netSalary.inssEffectiveRate, 2)}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white/10 p-3.5">
                        <span className="text-[11px] font-semibold uppercase text-slate-300">IRRF</span>
                        <p className="mt-1 text-base font-bold text-white tabular-nums">
                          -{formatBRL(netSalary.irrf)}
                        </p>
                        <span className="text-[11px] text-slate-300">
                          Método: {netSalary.irrfDeductionMethod}
                        </span>
                      </div>
                      <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/20 p-3.5">
                        <span className="text-[11px] font-semibold uppercase text-emerald-200">
                          Redutor IR 2026
                        </span>
                        <p className="mt-1 text-base font-bold text-emerald-300 tabular-nums">
                          {formatBRL(netSalary.irrf2026Reduction)}
                        </p>
                        <span className="text-[11px] text-emerald-100/80">Economia mensal</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Detalhamento progressivo INSS */}
              {!salGrossError && netSalary.inssBrackets.length > 0 && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                    Detalhamento progressivo do INSS
                  </div>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400">
                        <th className="px-5 py-2.5">Faixa</th>
                        <th className="px-3 py-2.5 text-right">Alíquota</th>
                        <th className="px-3 py-2.5 text-right">Base</th>
                        <th className="px-5 py-2.5 text-right">Desconto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {netSalary.inssBrackets.map((b) => (
                        <tr key={b.faixa}>
                          <td className="px-5 py-2.5 text-slate-700">{b.faixa}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">
                            {formatPercentBR(b.aliquota, 1)}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">
                            {formatBRL(b.base)}
                          </td>
                          <td className="px-5 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                            {formatBRL(b.valor)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <AdSlot slotId="utilia-cltpj-abaixo-resumo" label="Publicidade" format="horizontal" />
        </div>
      )}

      <div className="mx-auto mt-6 max-w-5xl">
        <p className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <span>
            <strong>Fontes oficiais (vigência 2026):</strong>{' '}
            <a
              href="https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              INSS 2026 (Portaria Interministerial MPS/MF nº 13, de 09/01/2026 — mínimo R$ 1.621,00 / teto R$ 8.475,55)
            </a>
            ,{' '}
            <a
              href="https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/L15270.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              IRRF 2026 (Lei nº 15.270, de 26/11/2025 — isenção até R$ 5.000)
            </a>{' '}
            e{' '}
            <a
              href="https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              Simples Nacional (LC nº 123/2006)
            </a>
            . Simulação estimativa — valide enquadramento CNAE e ISS municipal com um contador.
          </span>
        </p>
        <CalculationFeedbackBar toolName="CLT vs PJ e Salário Líquido" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['clt-vs-pj']} />
      <RelatedTools currentToolId="clt-vs-pj" />
      <ToolFaq title="Dúvidas sobre CLT, PJ, INSS e IRRF" items={TRIBUTARIO_FAQ} />
    </div>
  );
}
