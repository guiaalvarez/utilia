import {
  AlertTriangle,
  ArrowRightLeft,
  Building2,
  CalendarClock,
  Check,
  Copy,
  Info,
  Landmark,
  Scale,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import { CurrencyInput, parseMoneyInput } from '../components/common/CurrencyInput';
import { RelatedTools } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { TOOL_GUIDES } from '../data/toolGuides';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatBRL, formatPercentBR } from '../utils/extrato/cleaner';
import {
  CURRENT_REGIME_LABELS,
  CurrentTaxRegime,
  SECTOR_REDUCTION_LABELS,
  SIMPLES_ANEXO_LABELS,
  SectorReduction,
  SimplesAnexoReforma,
  calculateReformaTransition,
  calculateSimplesHibrido,
} from '../utils/tributario/reformaTributaria';

type ReformaMode = 'transicao' | 'simples-hibrido';

const REFORMA_FAQ: FaqEntry[] = [
  {
    question: 'O que muda de verdade em janeiro de 2027 na Reforma Tributária?',
    answer:
      'Em 2027 ocorre a extinção do PIS e da COFINS e o início da cobrança efetiva da CBS (Contribuição sobre Bens e Serviços), além do início do IBS com alíquota de 0,1% e do Imposto Seletivo. ICMS e ISS continuam vigentes até começarem a ser reduzidos gradualmente entre 2029 e 2032.',
  },
  {
    question: 'O que é o Simples Nacional Híbrido (CBS/IBS por fora)?',
    answer:
      'Pela LC nº 214/2025, empresas do Simples Nacional podem optar por recolher CBS e IBS por fora do DAS, no regime regular. Isso permite repassar crédito integral de CBS/IBS aos clientes empresas (B2B), evitando perda de competitividade em vendas corporativas.',
  },
  {
    question: 'Quais profissões têm redução de 30% ou 60% na alíquota da CBS e do IBS?',
    answer:
      'Profissões intelectuais regulamentadas por conselho (como contadores, advogados, engenheiros, arquitetos, administradores, economistas e médicos) têm redução de 30%. Serviços de saúde, educação, transporte coletivo, cultura e alimentos da cesta estendida têm redução de 60%, e a Cesta Básica Nacional tem alíquota zero.',
  },
  {
    question: 'Como o Split Payment afeta o fluxo de caixa da empresa?',
    answer:
      'No Split Payment, a parcela de CBS e IBS devida na operação é retida automaticamente no momento da liquidação financeira (Pix, boleto ou cartão) e enviada direto ao Fisco — reduzindo o capital de giro que antes ficava no caixa da empresa até o vencimento da guia no mês seguinte.',
  },
];

function parseRate(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  const n = Number.parseFloat(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

export function ReformaTributariaPage() {
  usePageMeta({
    title: 'Simulador Reforma Tributária 2027 (CBS, IBS e Simples Híbrido) | Utilia',
    description:
      'Simule o impacto da Reforma Tributária (LC 214/2025) de 2027 a 2033: compare PIS/COFINS/ICMS/ISS vs CBS e IBS, avalie o Simples Nacional Híbrido (B2B) e veja o impacto no fluxo de caixa.',
    canonicalPath: '/ferramentas/reforma-tributaria',
  });

  const [mode, setMode] = useState<ReformaMode>('transicao');

  // Parâmetros compartilhados
  const [cbsRefStr, setCbsRefStr] = useState('8,8');
  const [ibsRefStr, setIbsRefStr] = useState('17,7');
  const [sectorReduction, setSectorReduction] = useState<SectorReduction>('padrao');

  // Modo 1: Transição 2027–2033
  const [monthlyRevenue, setMonthlyRevenue] = useState('50000,00');
  const [creditablePurchases, setCreditablePurchases] = useState('12000,00');
  const [currentRegime, setCurrentRegime] = useState<CurrentTaxRegime>('presumido-servicos');
  const [subnationalRateStr, setSubnationalRateStr] = useState('5');

  // Modo 2: Simples Nacional Híbrido
  const [simplesRevenue, setSimplesRevenue] = useState('25000,00');
  const [simplesPurchases, setSimplesPurchases] = useState('5000,00');
  const [simplesAnexo, setSimplesAnexo] = useState<SimplesAnexoReforma>('anexo3');
  const [clientType, setClientType] = useState<'b2b' | 'b2c'>('b2b');

  const [copied, setCopied] = useState(false);

  const parsedCbsRef = parseRate(cbsRefStr);
  const parsedIbsRef = parseRate(ibsRefStr);
  const parsedSubRate = parseRate(subnationalRateStr);

  const parsedRevenue = parseMoneyInput(monthlyRevenue);
  const parsedPurchases = parseMoneyInput(creditablePurchases) ?? 0;

  const parsedSimplesRev = parseMoneyInput(simplesRevenue);
  const parsedSimplesPurch = parseMoneyInput(simplesPurchases) ?? 0;

  const revenueError =
    parsedRevenue === null || parsedRevenue <= 0
      ? 'Informe um faturamento mensal maior que R$ 0,00.'
      : null;
  const subRateError =
    parsedSubRate === null || parsedSubRate > 35
      ? 'Informe uma alíquota válida entre 0% e 35%.'
      : null;
  const cbsError = parsedCbsRef === null || parsedCbsRef > 30 ? 'Alíquota CBS inválida.' : null;
  const ibsError = parsedIbsRef === null || parsedIbsRef > 35 ? 'Alíquota IBS inválida.' : null;
  const transitionReady = !revenueError && !subRateError && !cbsError && !ibsError;

  const simplesRevError =
    parsedSimplesRev === null || parsedSimplesRev <= 0
      ? 'Informe um faturamento mensal maior que R$ 0,00.'
      : null;
  const simplesReady = !simplesRevError && !cbsError && !ibsError;

  const transition = useMemo(
    () =>
      calculateReformaTransition({
        monthlyRevenue: parsedRevenue ?? 0,
        creditablePurchases: parsedPurchases,
        currentRegime,
        currentSubnationalRate: parsedSubRate ?? 5,
        sectorReduction,
        cbsRefRate: parsedCbsRef ?? 8.8,
        ibsRefRate: parsedIbsRef ?? 17.7,
      }),
    [
      parsedRevenue,
      parsedPurchases,
      currentRegime,
      parsedSubRate,
      sectorReduction,
      parsedCbsRef,
      parsedIbsRef,
    ],
  );

  const simples = useMemo(
    () =>
      calculateSimplesHibrido({
        monthlyRevenue: parsedSimplesRev ?? 0,
        anexo: simplesAnexo,
        creditablePurchases: parsedSimplesPurch,
        clientType,
        sectorReduction,
        cbsRefRate: parsedCbsRef ?? 8.8,
        ibsRefRate: parsedIbsRef ?? 17.7,
      }),
    [
      parsedSimplesRev,
      simplesAnexo,
      parsedSimplesPurch,
      clientType,
      sectorReduction,
      parsedCbsRef,
      parsedIbsRef,
    ],
  );

  const handleCopySummary = async () => {
    const lines =
      mode === 'transicao'
        ? [
            'Simulação Reforma Tributária (2027–2033) — Utilia',
            `• Faturamento: ${formatBRL(transition.monthlyRevenue)}/mês | Compras c/ crédito: ${formatBRL(transition.creditablePurchases)}/mês`,
            `• Carga atual estimada: ${formatBRL(transition.currentMonthlyTax)}/mês (${formatPercentBR(transition.currentEffectiveRate, 1)})`,
            `• Estimativa 2027 (CBS + IBS 0,1% + ICMS/ISS): ${formatBRL(transition.tax2027Monthly)}/mês (${formatPercentBR(transition.effectiveRate2027, 1)})`,
            `• Estimativa 2033 (CBS + IBS plenos): ${formatBRL(transition.tax2033Monthly)}/mês (${formatPercentBR(transition.effectiveRate2033, 1)})`,
            `• Alíquota IVA Dual efetiva simulada: ${formatPercentBR(transition.combinedIvaRate, 2)}`,
            'Simulado em https://useutilia.com.br/ferramentas/reforma-tributaria',
          ]
        : [
            'Simulação Simples Nacional Híbrido (Reforma Tributária) — Utilia',
            `• Faturamento: ${formatBRL(simples.monthlyRevenue)}/mês (${SIMPLES_ANEXO_LABELS[simplesAnexo]})`,
            `• Por Dentro (DAS): imposto ${formatBRL(simples.porDentroDasTotal)}/mês | crédito ao cliente: ${formatBRL(simples.porDentroClientCredit)}`,
            `• Híbrido (CBS/IBS por fora): imposto ${formatBRL(simples.hibridoTotalCompanyTax)}/mês | crédito integral ao cliente: ${formatBRL(simples.hibridoClientCredit)}`,
            `• Recomendação (${clientType.toUpperCase()}): ${simples.recommended === 'HIBRIDO' ? 'Simples Híbrido' : simples.recommended === 'POR_DENTRO' ? 'Simples Por Dentro (DAS)' : 'Empate técnico'}`,
            'Simulado em https://useutilia.com.br/ferramentas/reforma-tributaria',
          ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div>
      <ToolHeader
        category="Reforma 2027"
        title="Simulador da"
        highlight="Reforma Tributária 2027"
        description="Projete o impacto da transição de PIS/COFINS/ICMS/ISS para CBS e IBS (2027–2033), avalie o Simples Nacional Híbrido para vendas B2B e estime o efeito do Split Payment no caixa."
      />

      {/* Seletor de Modo */}
      <div className="mx-auto mb-6 flex max-w-5xl flex-col items-center justify-between gap-3 sm:flex-row">
        <div
          role="tablist"
          className="inline-flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'transicao'}
            onClick={() => setMode('transicao')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
              mode === 'transicao'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarClock className="h-4 w-4" aria-hidden="true" />
            Transição 2027–2033 (CBS/IBS)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'simples-hibrido'}
            onClick={() => setMode('simples-hibrido')}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
              mode === 'simples-hibrido'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
            Simples Híbrido (Por Dentro × Por Fora)
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
          <Scale className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Base LC nº 214/2025 • Alíquotas editáveis
        </span>
      </div>

      <div className="mx-auto max-w-5xl space-y-6">
        {mode === 'transicao' ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Formulário Transição */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                  <Landmark className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Dados da operação</h2>
                  <p className="text-xs text-slate-600">Simulação mensal e projeção 2026–2033</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="ref-revenue" className="block text-xs font-semibold text-slate-700">
                    Faturamento Bruto Mensal
                  </label>
                  <CurrencyInput
                    id="ref-revenue"
                    value={monthlyRevenue}
                    onChange={setMonthlyRevenue}
                    error={revenueError}
                    size="lg"
                  />
                </div>

                <div>
                  <label htmlFor="ref-purchases" className="block text-xs font-semibold text-slate-700">
                    Compras e insumos com crédito de CBS/IBS / mês
                  </label>
                  <CurrencyInput
                    id="ref-purchases"
                    value={creditablePurchases}
                    onChange={setCreditablePurchases}
                  />
                  <p className="mt-1 text-xs text-slate-600">
                    Mercadorias, software, aluguel PJ, energia e serviços B2B (folha CLT não gera crédito).
                  </p>
                </div>

                <div>
                  <label htmlFor="ref-regime" className="block text-xs font-semibold text-slate-700">
                    Regime Tributário Atual
                  </label>
                  <select
                    id="ref-regime"
                    value={currentRegime}
                    onChange={(e) => {
                      const next = e.target.value as CurrentTaxRegime;
                      setCurrentRegime(next);
                      setSubnationalRateStr(next.endsWith('comercio') ? '18' : '5');
                    }}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(CURRENT_REGIME_LABELS) as CurrentTaxRegime[]).map((k) => (
                      <option key={k} value={k}>
                        {CURRENT_REGIME_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="ref-sector" className="block text-xs font-semibold text-slate-700">
                    Enquadramento Setorial (LC 214/2025)
                  </label>
                  <select
                    id="ref-sector"
                    value={sectorReduction}
                    onChange={(e) => setSectorReduction(e.target.value as SectorReduction)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(SECTOR_REDUCTION_LABELS) as SectorReduction[]).map((k) => (
                      <option key={k} value={k}>
                        {SECTOR_REDUCTION_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2.5 border-t border-slate-100 pt-3">
                  <div>
                    <label htmlFor="ref-sub-rate" className="block text-xs font-semibold text-slate-700">
                      {currentRegime.endsWith('comercio') ? 'ICMS (%)' : 'ISS (%)'}
                    </label>
                    <input
                      id="ref-sub-rate"
                      type="text"
                      inputMode="decimal"
                      value={subnationalRateStr}
                      aria-invalid={Boolean(subRateError)}
                      onChange={(e) => setSubnationalRateStr(e.target.value.replace(/[^\d.,]/g, ''))}
                      className={`mt-1.5 w-full rounded-xl border px-2.5 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        subRateError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label htmlFor="ref-cbs-rate" className="block text-xs font-semibold text-slate-700">
                      CBS ref. (%)
                    </label>
                    <input
                      id="ref-cbs-rate"
                      type="text"
                      inputMode="decimal"
                      value={cbsRefStr}
                      aria-invalid={Boolean(cbsError)}
                      onChange={(e) => setCbsRefStr(e.target.value.replace(/[^\d.,]/g, ''))}
                      className={`mt-1.5 w-full rounded-xl border px-2.5 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        cbsError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label htmlFor="ref-ibs-rate" className="block text-xs font-semibold text-slate-700">
                      IBS ref. (%)
                    </label>
                    <input
                      id="ref-ibs-rate"
                      type="text"
                      inputMode="decimal"
                      value={ibsRefStr}
                      aria-invalid={Boolean(ibsError)}
                      onChange={(e) => setIbsRefStr(e.target.value.replace(/[^\d.,]/g, ''))}
                      className={`mt-1.5 w-full rounded-xl border px-2.5 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        ibsError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                      }`}
                    />
                  </div>
                </div>
                {(subRateError || cbsError || ibsError) && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {subRateError || cbsError || ibsError}
                  </p>
                )}
              </div>
            </div>

            {/* Resultados Transição */}
            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm">
                {!transitionReady ? (
                  <div className="py-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Aguardando parâmetros válidos
                    </span>
                    <p className="mt-2.5 text-lg font-bold text-white">
                      Informe o faturamento e alíquotas válidas para projetar a transição
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      Preencha um faturamento maior que R$ 0,00 para comparar 2026, 2027 e 2033.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span>
                        Alíquota IVA Dual efetiva:{' '}
                        <strong className="text-white">
                          {formatPercentBR(transition.combinedIvaRate, 2)}
                        </strong>{' '}
                        (CBS {formatPercentBR(transition.cbsEffectiveRate, 2)} + IBS{' '}
                        {formatPercentBR(transition.ibsEffectiveRate, 2)})
                      </span>
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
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

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl bg-white/10 p-4">
                        <span className="text-xs font-medium uppercase text-slate-300">
                          Carga Atual (2026)
                        </span>
                        <p className="mt-1 text-xl font-bold text-white tabular-nums">
                          {formatBRL(transition.currentMonthlyTax)}
                        </p>
                        <span className="text-xs text-slate-300">
                          {formatPercentBR(transition.currentEffectiveRate, 1)} s/ faturamento
                        </span>
                      </div>

                      <div className="rounded-xl border border-amber-400/30 bg-amber-500/15 p-4">
                        <span className="text-xs font-medium uppercase text-amber-200">
                          Virada 2027 (CBS)
                        </span>
                        <p className="mt-1 text-xl font-bold text-amber-200 tabular-nums">
                          {formatBRL(transition.tax2027Monthly)}
                        </p>
                        <span className="text-xs text-amber-100/90">
                          {transition.diff2027Monthly >= 0 ? '+' : ''}
                          {formatBRL(transition.diff2027Monthly)}/mês vs atual
                        </span>
                      </div>

                      <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/20 p-4">
                        <span className="text-xs font-medium uppercase text-emerald-200">
                          Pleno 2033 (CBS+IBS)
                        </span>
                        <p className="mt-1 text-xl font-bold text-emerald-300 tabular-nums">
                          {formatBRL(transition.tax2033Monthly)}
                        </p>
                        <span className="text-xs text-emerald-100/90">
                          {transition.diff2033Monthly >= 0 ? '+' : ''}
                          {formatBRL(transition.diff2033Monthly)}/mês ({formatPercentBR(transition.effectiveRate2033, 1)})
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-slate-200">
                      <strong className="text-white">Alerta de Fluxo de Caixa (Split Payment):</strong>{' '}
                      em 2027, até{' '}
                      <strong className="text-emerald-300 tabular-nums">
                        {formatBRL(transition.splitPayment2027)}/mês
                      </strong>{' '}
                      (e{' '}
                      <strong className="text-emerald-300 tabular-nums">
                        {formatBRL(transition.splitPayment2033)}/mês
                      </strong>{' '}
                      em 2033) podem ser retidos automaticamente na liquidação financeira.
                    </div>
                  </>
                )}
              </div>

              {/* Cronograma ano a ano 2026-2033 */}
              {transitionReady && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                    Cronograma Financeiro da Transição (2026 → 2033)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[540px] text-left text-xs">
                      <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Ano</th>
                          <th className="px-3 py-2.5 font-semibold">Fase</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Tributos/mês</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Efetiva</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Vs. Atual</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {transition.timeline.map((row) => (
                          <tr
                            key={row.year}
                            className={row.year === 2027 ? 'bg-amber-50/50' : 'hover:bg-slate-50/60'}
                          >
                            <td className="px-4 py-2.5 font-bold text-slate-900 tabular-nums">
                              {row.year}
                            </td>
                            <td className="px-3 py-2.5 text-slate-700">{row.phase}</td>
                            <td className="px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                              {formatBRL(row.totalTax)}
                            </td>
                            <td className="px-3 py-2.5 text-right text-slate-600 tabular-nums">
                              {formatPercentBR(row.effectiveRate, 1)}
                            </td>
                            <td
                              className={`px-4 py-2.5 text-right font-semibold tabular-nums ${
                                row.diffVsCurrent > 0
                                  ? 'text-rose-600'
                                  : row.diffVsCurrent < 0
                                    ? 'text-emerald-700'
                                    : 'text-slate-600'
                              }`}
                            >
                              {row.diffVsCurrent > 0 ? '+' : ''}
                              {formatBRL(row.diffVsCurrent)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* MODO 2: SIMPLES NACIONAL HÍBRIDO */
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Simples Nacional na Reforma</h2>
                  <p className="text-xs text-slate-600">DAS tradicional × CBS/IBS por fora</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="simp-rev" className="block text-xs font-semibold text-slate-700">
                    Faturamento Mensal do Simples
                  </label>
                  <CurrencyInput
                    id="simp-rev"
                    value={simplesRevenue}
                    onChange={setSimplesRevenue}
                    error={simplesRevError}
                    size="lg"
                  />
                </div>

                <div>
                  <label htmlFor="simp-anexo" className="block text-xs font-semibold text-slate-700">
                    Anexo do Simples Nacional
                  </label>
                  <select
                    id="simp-anexo"
                    value={simplesAnexo}
                    onChange={(e) => setSimplesAnexo(e.target.value as SimplesAnexoReforma)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(SIMPLES_ANEXO_LABELS) as SimplesAnexoReforma[]).map((k) => (
                      <option key={k} value={k}>
                        {SIMPLES_ANEXO_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="simp-purch" className="block text-xs font-semibold text-slate-700">
                    Compras com crédito de CBS/IBS / mês
                  </label>
                  <CurrencyInput
                    id="simp-purch"
                    value={simplesPurchases}
                    onChange={setSimplesPurchases}
                  />
                </div>

                <div>
                  <label htmlFor="simp-clients" className="block text-xs font-semibold text-slate-700">
                    Perfil predominante dos seus clientes
                  </label>
                  <select
                    id="simp-clients"
                    value={clientType}
                    onChange={(e) => setClientType(e.target.value as 'b2b' | 'b2c')}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="b2b">Empresas (B2B — aproveitam crédito de CBS/IBS)</option>
                    <option value="b2c">Consumidor final (B2C — pessoa física)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="simp-sector" className="block text-xs font-semibold text-slate-700">
                    Enquadramento Setorial (LC 214/2025)
                  </label>
                  <select
                    id="simp-sector"
                    value={sectorReduction}
                    onChange={(e) => setSectorReduction(e.target.value as SectorReduction)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(SECTOR_REDUCTION_LABELS) as SectorReduction[]).map((k) => (
                      <option key={k} value={k}>
                        {SECTOR_REDUCTION_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm">
                {!simplesReady ? (
                  <div className="py-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Aguardando faturamento válido
                    </span>
                    <p className="mt-2.5 text-lg font-bold text-white">
                      Informe o faturamento mensal para comparar Por Dentro × Híbrido
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span>
                        DAS estimado: <strong className="text-white">{formatPercentBR(simples.dasEffectiveRate, 2)}</strong> • Perfil{' '}
                        <strong className="text-white">{clientType.toUpperCase()}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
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

                    <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-emerald-400">
                      {simples.recommended === 'HIBRIDO'
                        ? 'Simples Híbrido (CBS/IBS por fora) é mais competitivo'
                        : simples.recommended === 'POR_DENTRO'
                          ? 'Simples Tradicional (Por Dentro do DAS) compensa mais'
                          : 'Empate técnico — avalie exigência de crédito dos clientes'}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                      {simples.summaryReason}
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-white/10 p-4">
                        <span className="text-xs font-semibold uppercase text-slate-300">
                          Por Dentro (DAS tradicional)
                        </span>
                        <p className="mt-1.5 text-xl font-bold text-white tabular-nums">
                          {formatBRL(simples.porDentroDasTotal)}/mês
                        </p>
                        <p className="mt-1 text-xs text-slate-300">
                          Crédito repassado ao cliente B2B:{' '}
                          <strong className="text-white">{formatBRL(simples.porDentroClientCredit)}</strong>
                        </p>
                      </div>

                      <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/20 p-4">
                        <span className="text-xs font-semibold uppercase text-emerald-200">
                          Simples Híbrido (Por Fora)
                        </span>
                        <p className="mt-1.5 text-xl font-bold text-emerald-300 tabular-nums">
                          {formatBRL(simples.hibridoTotalCompanyTax)}/mês
                        </p>
                        <p className="mt-1 text-xs text-emerald-100/90">
                          Crédito integral ao cliente B2B:{' '}
                          <strong className="text-white">{formatBRL(simples.hibridoClientCredit)}</strong>
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {simplesReady && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                    Comparativo Detalhado (Empresa × Cliente B2B)
                  </div>
                  <div className="divide-y divide-slate-100 text-sm">
                    <div className="flex justify-between px-5 py-3">
                      <span className="text-slate-700">DAS residual no Híbrido (IRPJ, CSLL, CPP)</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatBRL(simples.hibridoDasResidual)}
                      </span>
                    </div>
                    <div className="flex justify-between px-5 py-3">
                      <span className="text-slate-700">CBS + IBS líquido por fora (após seus créditos)</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatBRL(simples.hibridoIvaPayable)}
                      </span>
                    </div>
                    <div className="flex justify-between px-5 py-3">
                      <span className="text-slate-700">Custo líquido real para cliente B2B (Por Dentro)</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatBRL(simples.porDentroNetPriceForB2B)}
                      </span>
                    </div>
                    <div className="flex justify-between bg-slate-50/60 px-5 py-3.5 font-bold text-slate-900">
                      <span>Custo líquido real para cliente B2B (Híbrido)</span>
                      <span className="text-emerald-700 tabular-nums">
                        {formatBRL(simples.hibridoNetPriceForB2B)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <AdSlot slotId="utilia-reforma-abaixo-resumo" label="Publicidade" format="horizontal" />

        <p className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <span>
            <strong>Fontes oficiais:</strong>{' '}
            <a
              href="https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              Lei Complementar nº 214/2025 (CBS, IBS e Imposto Seletivo)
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
            . As alíquotas de referência da CBS e do IBS estão sujeitas a calibragem oficial e podem ser ajustadas nos campos acima. Simulação educativa — valide seu planejamento tributário com um contador.
          </span>
        </p>
        <CalculationFeedbackBar toolName="Simulador da Reforma Tributária 2027" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['reforma-tributaria']} />
      <RelatedTools currentToolId="reforma-tributaria" />
      <ToolFaq title="Dúvidas sobre a Reforma Tributária 2027 (CBS e IBS)" items={REFORMA_FAQ} />
    </div>
  );
}
