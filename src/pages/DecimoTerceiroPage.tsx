import { AlertTriangle, Calendar, Check, Copy, Gift, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import { CurrencyInput, parseMoneyInput } from '../components/common/CurrencyInput';
import { RelatedTools } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { TOOL_GUIDES } from '../data/toolGuides';
import { useCalculationTracker } from '../hooks/useCalculationTracker';
import { usePageMeta } from '../hooks/usePageMeta';
import { trackExportDownload } from '../utils/analytics';
import { copyToClipboard } from '../utils/clipboard';
import { formatBRL } from '../utils/extrato/cleaner';
import { calculateDecimoTerceiro } from '../utils/tributario/decimoTerceiro';

const DECIMO_FAQ: FaqEntry[] = [
  {
    question: 'Por que a 2ª parcela do 13º salário é menor do que a 1ª?',
    answer:
      'Porque a 1ª parcela (paga até 30 de novembro) equivale a 50% do valor bruto sem nenhum desconto. Já na 2ª parcela (paga até 20 de dezembro) são descontados integralmente o INSS e o IRRF calculados sobre o valor total do 13º.',
  },
  {
    question: 'Como saber quantos meses (avos) trabalhei no ano?',
    answer:
      'Cada mês em que você trabalhou pelo menos 15 dias conta como 1/12 avo de 13º salário. Quem trabalhou o ano inteiro recebe 12/12.',
  },
  {
    question: 'O 13º salário tem tributação separada do salário mensal?',
    answer:
      'Sim! Tanto o INSS quanto o IRRF do 13º são calculados em separado (tributação exclusiva na fonte), sem somar com o salário normal de dezembro.',
  },
];

function parseNum(v: string): number {
  const n = Number.parseFloat(v.replace(/[^\d.,]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

export function DecimoTerceiroPage() {
  usePageMeta({
    title: 'Calculadora de 13º Salário 2026 — 1ª e 2ª Parcela, INSS e IRRF | Utilia',
    description:
      'Calcule seu 13º salário líquido grátis (integral ou proporcional): veja exatamente quanto cai na 1ª parcela (novembro) e na 2ª parcela (dezembro) com INSS e IRRF 2026.',
  });

  const [grossSalary, setGrossSalary] = useState('5000,00');
  const [monthsWorked, setMonthsWorked] = useState('12');
  const [averageExtras, setAverageExtras] = useState('0,00');
  const [dependents, setDependents] = useState('0');
  const [applyIr2026, setApplyIr2026] = useState(true);
  const [copied, setCopied] = useState(false);

  const parsedGross = parseMoneyInput(grossSalary);
  const grossError =
    parsedGross === null || parsedGross <= 0
      ? 'Informe um salário bruto maior que zero.'
      : null;

  const result = useMemo(
    () =>
      calculateDecimoTerceiro({
        grossSalary: parsedGross ?? 0,
        monthsWorked: Number(monthsWorked) || 12,
        averageExtras: parseMoneyInput(averageExtras) ?? 0,
        dependents: Math.floor(parseNum(dependents)),
        applyIr2026Exemption: applyIr2026,
      }),
    [parsedGross, monthsWorked, averageExtras, dependents, applyIr2026],
  );

  useCalculationTracker(
    'decimo-terceiro',
    !grossError,
    `${grossSalary}|${monthsWorked}|${averageExtras}|${dependents}`,
  );

  const handleCopySummary = async () => {
    const lines = [
      'Cálculo de 13º Salário 2026 — Utilia',
      `• Base: ${formatBRL(result.baseSalary)} (${result.monthsWorked}/12 avos) → Bruto: ${formatBRL(result.totalGross)}`,
      `• 1ª Parcela (até 30/nov): ${formatBRL(result.firstInstallment)}`,
      `• 2ª Parcela (até 20/dez): ${formatBRL(result.secondInstallment)}`,
      `• Descontos (INSS ${formatBRL(result.inss)} + IRRF ${formatBRL(result.irrf)}): -${formatBRL(result.totalDiscounts)}`,
      `• Total Líquido do 13º: ${formatBRL(result.totalNet)}`,
      'Simulado em https://useutilia.com.br/ferramentas/decimo-terceiro',
    ];
    const ok = await copyToClipboard(lines.join('\n'));
    if (ok) {
      trackExportDownload('decimo-terceiro', 'copy_summary');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div>
      <ToolHeader
        category="Tributário & Renda"
        title="Calculadora de"
        highlight="13º Salário 2026"
        description="Descubra o valor exato da 1ª parcela (sem descontos) e da 2ª parcela (com INSS e IRRF 2026) do seu décimo terceiro integral ou proporcional."
      />

      <div className="mx-auto max-w-5xl space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Formulário */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
            <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                  <Gift className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Dados do 13º salário</h2>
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
                    setGrossSalary('5000,00');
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
                <label htmlFor="decimo-gross" className="block text-xs font-semibold text-slate-700">
                  Salário Bruto Mensal
                </label>
                <CurrencyInput
                  id="decimo-gross"
                  value={grossSalary}
                  onChange={setGrossSalary}
                  error={grossError}
                  size="lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="decimo-months" className="block text-xs font-semibold text-slate-700">
                    Meses trabalhados no ano
                  </label>
                  <select
                    id="decimo-months"
                    value={monthsWorked}
                    onChange={(e) => setMonthsWorked(e.target.value)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {Array.from({ length: 12 }, (_, i) => 12 - i).map((m) => (
                      <option key={m} value={m}>
                        {m} {m === 1 ? 'mês' : 'meses'} ({m}/12)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="decimo-deps" className="block text-xs font-semibold text-slate-700">
                    Dependentes (IRRF)
                  </label>
                  <input
                    id="decimo-deps"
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
                <label htmlFor="decimo-extras" className="block text-xs font-semibold text-slate-700">
                  Média de horas extras / comissões (opcional)
                </label>
                <CurrencyInput
                  id="decimo-extras"
                  value={averageExtras}
                  onChange={setAverageExtras}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-medium text-slate-600">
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

          {/* Resultado */}
          <div className="space-y-5 lg:sticky lg:top-24 lg:col-span-7 lg:self-start">
            <div className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm">
              {grossError ? (
                <div className="py-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Aguardando salário bruto
                  </span>
                  <p className="mt-2.5 text-lg font-bold text-white">
                    Informe seu salário bruto para calcular o 13º salário
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    Digite um valor maior que R$ 0,00 no campo ao lado.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                <span>
                  13º Salário ({result.monthsWorked}/12 avos) • Bruto {formatBRL(result.totalGross)}
                </span>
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
                <span className="text-xs font-medium uppercase tracking-wider text-slate-300">
                  Total Líquido do 13º Salário
                </span>
                <p className="mt-1 text-3xl font-bold text-emerald-400 tabular-nums sm:text-4xl">
                  {formatBRL(result.totalNet)}
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/10 p-4">
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>1ª Parcela (até 30/nov)</span>
                    <Calendar className="h-3.5 w-3.5 text-emerald-300" />
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-white tabular-nums">
                    {formatBRL(result.firstInstallment)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300">50% do bruto • Sem descontos</p>
                </div>

                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/20 p-4">
                  <div className="flex items-center justify-between text-xs text-emerald-200">
                    <span>2ª Parcela (até 20/dez)</span>
                    <Calendar className="h-3.5 w-3.5 text-emerald-300" />
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-emerald-300 tabular-nums">
                    {formatBRL(result.secondInstallment)}
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-100/80">
                    Já com INSS e IRRF descontados
                  </p>
                </div>
              </div>
                </>
              )}
            </div>

            {/* Tabela de descontos */}
            {!grossError && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                Detalhamento de Proventos e Descontos
              </div>
              <div className="divide-y divide-slate-100 text-sm">
                <div className="flex justify-between px-5 py-3">
                  <span className="text-slate-700">
                    13º Salário Bruto ({result.monthsWorked}/12)
                  </span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    +{formatBRL(result.totalGross)}
                  </span>
                </div>
                <div className="flex justify-between px-5 py-3">
                  <span className="text-slate-700">Desconto INSS (tributação exclusiva)</span>
                  <span className="font-semibold text-rose-600 tabular-nums">
                    -{formatBRL(result.inss)}
                  </span>
                </div>
                <div className="flex justify-between px-5 py-3">
                  <span className="text-slate-700">
                    Desconto IRRF{' '}
                    {result.irrf === 0 ? '(isento)' : `(redutor 2026: ${formatBRL(result.irrf2026Reduction)})`}
                  </span>
                  <span className="font-semibold text-rose-600 tabular-nums">
                    -{formatBRL(result.irrf)}
                  </span>
                </div>
                <div className="flex justify-between bg-slate-50/60 px-5 py-3.5 font-bold text-slate-900">
                  <span>Total Líquido (1ª + 2ª Parcela)</span>
                  <span className="text-emerald-700 tabular-nums">
                    {formatBRL(result.totalNet)}
                  </span>
                </div>
              </div>
            </div>
            )}
          </div>
        </div>

        {/* Calendário legal do 13º Salário */}
        <section
          aria-label="Calendário legal de pagamento do 13º salário"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Calendário Legal do 13º Salário (Lei nº 4.749/1965)
              </h2>
              <p className="text-xs text-slate-600">
                Datas-limite oficiais de solicitação nas férias e pagamento das duas parcelas.
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Até 31 de janeiro
              </span>
              <p className="mt-1 text-sm font-bold text-slate-900">Adiantamento nas férias (opcional)</p>
              <p className="mt-1 text-xs text-slate-600">
                Prazo legal para pedir por escrito ao RH o recebimento da 1ª parcela junto com suas férias do ano.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                01/fev até 30 de novembro
              </span>
              <p className="mt-1 text-sm font-bold text-slate-900">
                1ª Parcela {!grossError ? `(${formatBRL(result.firstInstallment)})` : ''}
              </p>
              <p className="mt-1 text-xs text-slate-700">
                50% do 13º bruto sem descontos de INSS ou IRRF. Se 30/nov cair em fim de semana, antecipa para o dia útil anterior.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Até 20 de dezembro
              </span>
              <p className="mt-1 text-sm font-bold text-emerald-700">
                2ª Parcela {!grossError ? `(${formatBRL(result.secondInstallment)})` : ''}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Saldo restante com desconto integral do INSS e do IRRF (tributação exclusiva na fonte).
              </p>
            </div>
          </div>
        </section>

        <AdSlot slotId="utilia-13-abaixo-resumo" label="Publicidade" format="horizontal" />

        <p className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-relaxed text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
          <span>
            <strong>Fontes oficiais (vigência 2026):</strong>{' '}
            <a
              href="https://www.planalto.gov.br/ccivil_03/leis/l4090.htm"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-emerald-700 underline hover:text-emerald-800"
            >
              Lei nº 4.090/1962 (13º Salário)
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
            . Se você recebeu a 1ª parcela adiantada nas férias, em dezembro receberá apenas a 2ª parcela acima.
          </span>
        </p>
        <CalculationFeedbackBar toolName="Calculadora de 13º Salário" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['decimo-terceiro']} />
      <RelatedTools currentToolId="decimo-terceiro" />
      <ToolFaq title="Dúvidas sobre o 13º Salário" items={DECIMO_FAQ} />
    </div>
  );
}
