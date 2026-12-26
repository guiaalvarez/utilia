export type RatePeriod = 'anual' | 'mensal';
export type DurationUnit = 'anos' | 'meses';

export interface JurosCompostosInput {
  initialAmount: number;
  monthlyContribution: number;
  interestRate: number; // percentage, e.g. 12 for 12%
  ratePeriod: RatePeriod;
  duration: number;
  durationUnit: DurationUnit;
  /** Quando true, aplica tabela regressiva de IR da renda fixa (22,5% a 15%) sobre o rendimento no resgate */
  applyFixedIncomeIr?: boolean;
  /** Inflação anual estimada em % (ex.: 4.5 para IPCA 4,5% a.a.) para calcular poder de compra real */
  annualInflationRate?: number;
}

export interface JurosEvolutionPoint {
  periodIndex: number; // year (1..N) or month if totalMonths <= 12
  label: string;
  invested: number;
  interest: number;
  total: number;
}

export interface JurosCompostosResult {
  totalMonths: number;
  monthlyRatePercent: number;
  annualRatePercent: number;
  totalInvested: number;
  totalInterest: number;
  finalAmount: number;
  irRatePercent: number;
  irAmount: number;
  netTotalInterest: number;
  netFinalAmount: number;
  inflationAnnualPercent: number;
  realFinalAmount: number;
  interestSharePercent: number;
  netInterestSharePercent: number;
  estimatedMonthlyPassiveIncome: number;
  evolution: JurosEvolutionPoint[];
}

export interface InverseGoalInput {
  targetAmount: number;
  initialAmount: number;
  interestRate: number;
  ratePeriod: RatePeriod;
  duration: number;
  durationUnit: DurationUnit;
  applyFixedIncomeIr?: boolean;
  annualInflationRate?: number;
}

export interface InverseGoalResult {
  requiredMonthly: number;
  alreadyReachedByInitial: boolean;
  projection: JurosCompostosResult;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function safeNonNegative(n: number): number {
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

/**
 * Tabela regressiva oficial de IR de Renda Fixa (Lei nº 11.033/2004):
 * Até 180 dias (6m): 22,5% | 181 a 360d (12m): 20% | 361 a 720d (24m): 17,5% | Acima de 720d (>24m): 15%
 */
export function getFixedIncomeIrRatePercent(totalMonths: number): number {
  if (totalMonths <= 6) return 22.5;
  if (totalMonths <= 12) return 20;
  if (totalMonths <= 24) return 17.5;
  return 15;
}

export function calculateJurosCompostos(input: JurosCompostosInput): JurosCompostosResult {
  const initial = safeNonNegative(input.initialAmount);
  const monthly = safeNonNegative(input.monthlyContribution);
  const ratePct = safeNonNegative(input.interestRate);
  const rawDuration = Math.round(safeNonNegative(input.duration));

  const totalMonths = Math.min(
    720, // cap at 60 years for UI sanity
    input.durationUnit === 'anos' ? rawDuration * 12 : rawDuration,
  );

  // Taxa mensal equivalente composta (padrão financeiro brasileiro)
  const monthlyRate =
    input.ratePeriod === 'anual'
      ? Math.pow(1 + ratePct / 100, 1 / 12) - 1
      : ratePct / 100;

  const annualRate =
    input.ratePeriod === 'anual'
      ? ratePct / 100
      : Math.pow(1 + monthlyRate, 12) - 1;

  let balance = initial;
  let invested = initial;
  const evolution: JurosEvolutionPoint[] = [];

  const groupByMonth = totalMonths <= 12;

  for (let m = 1; m <= totalMonths; m++) {
    balance = balance * (1 + monthlyRate) + monthly;
    invested += monthly;

    if (groupByMonth || m % 12 === 0 || m === totalMonths) {
      const total = round2(balance);
      const inv = round2(invested);
      const interest = round2(Math.max(0, total - inv));
      const idx = groupByMonth ? m : Math.ceil(m / 12);
      evolution.push({
        periodIndex: idx,
        label: groupByMonth ? `Mês ${m}` : m % 12 === 0 ? `Ano ${m / 12}` : `Mês ${m}`,
        invested: inv,
        interest,
        total,
      });
    }
  }

  const finalAmount = round2(balance);
  const totalInvested = round2(invested);
  const totalInterest = round2(Math.max(0, finalAmount - totalInvested));

  const irRatePercent = input.applyFixedIncomeIr ? getFixedIncomeIrRatePercent(totalMonths) : 0;
  const irAmount = round2(totalInterest * (irRatePercent / 100));
  const netTotalInterest = round2(Math.max(0, totalInterest - irAmount));
  const netFinalAmount = round2(Math.max(0, finalAmount - irAmount));

  const inflationAnnualPercent = safeNonNegative(input.annualInflationRate ?? 0);
  const inflationFactor =
    inflationAnnualPercent > 0 && totalMonths > 0
      ? Math.pow(1 + inflationAnnualPercent / 100, totalMonths / 12)
      : 1;
  const realFinalAmount = round2(netFinalAmount / inflationFactor);

  const interestSharePercent = finalAmount > 0 ? round2((totalInterest / finalAmount) * 100) : 0;
  const netInterestSharePercent =
    netFinalAmount > 0 ? round2((netTotalInterest / netFinalAmount) * 100) : 0;
  const baseForIncome = input.applyFixedIncomeIr ? netFinalAmount : finalAmount;
  const estimatedMonthlyPassiveIncome = round2(baseForIncome * monthlyRate);

  return {
    totalMonths,
    monthlyRatePercent: monthlyRate * 100,
    annualRatePercent: annualRate * 100,
    totalInvested,
    totalInterest,
    finalAmount,
    irRatePercent,
    irAmount,
    netTotalInterest,
    netFinalAmount,
    inflationAnnualPercent,
    realFinalAmount,
    interestSharePercent,
    netInterestSharePercent,
    estimatedMonthlyPassiveIncome,
    evolution,
  };
}

/**
 * Meta Inversa: calcula o aporte mensal necessário para atingir targetAmount no prazo informado.
 * Quando applyFixedIncomeIr está ativo, resolve a meta já LÍQUIDA após IR regressivo no resgate.
 */
export function calculateInverseMonthlyGoal(input: InverseGoalInput): InverseGoalResult {
  const target = safeNonNegative(input.targetAmount);
  const initial = safeNonNegative(input.initialAmount);
  const ratePct = safeNonNegative(input.interestRate);
  const rawDuration = Math.max(1, Math.round(safeNonNegative(input.duration)));
  const totalMonths = Math.min(
    720,
    input.durationUnit === 'anos' ? rawDuration * 12 : rawDuration,
  );

  const monthlyRate =
    input.ratePeriod === 'anual'
      ? Math.pow(1 + ratePct / 100, 1 / 12) - 1
      : ratePct / 100;

  const irRate = input.applyFixedIncomeIr ? getFixedIncomeIrRatePercent(totalMonths) / 100 : 0;
  const keepFactor = 1 - irRate;

  const growthFactor = Math.pow(1 + monthlyRate, totalMonths);
  const annuityFactor =
    monthlyRate === 0 ? totalMonths : (growthFactor - 1) / monthlyRate;

  // Valor líquido do capital inicial (principal + rendimento líquido de IR)
  const netFvInitial = initial * ((1 - keepFactor) + keepFactor * growthFactor);
  // Contribuição líquida por R$ 1 de aporte mensal (principal + rendimento líquido de IR)
  const netAnnuityFactor = totalMonths * (1 - keepFactor) + keepFactor * annuityFactor;

  let requiredMonthly = 0;
  let alreadyReachedByInitial = false;

  if (netFvInitial >= target) {
    alreadyReachedByInitial = true;
    requiredMonthly = 0;
  } else {
    requiredMonthly = round2(Math.max(0, (target - netFvInitial) / Math.max(1e-9, netAnnuityFactor)));
  }

  const projection = calculateJurosCompostos({
    initialAmount: initial,
    monthlyContribution: requiredMonthly,
    interestRate: ratePct,
    ratePeriod: input.ratePeriod,
    duration: input.duration,
    durationUnit: input.durationUnit,
    applyFixedIncomeIr: input.applyFixedIncomeIr,
    annualInflationRate: input.annualInflationRate,
  });

  return {
    requiredMonthly,
    alreadyReachedByInitial,
    projection,
  };
}
