export type RatePeriod = 'anual' | 'mensal';
export type DurationUnit = 'anos' | 'meses';

export interface JurosCompostosInput {
  initialAmount: number;
  monthlyContribution: number;
  interestRate: number; // percentage, e.g. 12 for 12%
  ratePeriod: RatePeriod;
  duration: number;
  durationUnit: DurationUnit;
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
  interestSharePercent: number;
  estimatedMonthlyPassiveIncome: number;
  evolution: JurosEvolutionPoint[];
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateJurosCompostos(input: JurosCompostosInput): JurosCompostosResult {
  const initial = Math.max(0, input.initialAmount);
  const monthly = Math.max(0, input.monthlyContribution);
  const ratePct = Math.max(0, input.interestRate);
  const rawDuration = Math.max(0, Math.round(input.duration));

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
  const interestSharePercent = finalAmount > 0 ? round2((totalInterest / finalAmount) * 100) : 0;
  const estimatedMonthlyPassiveIncome = round2(finalAmount * monthlyRate);

  return {
    totalMonths,
    monthlyRatePercent: monthlyRate * 100,
    annualRatePercent: annualRate * 100,
    totalInvested,
    totalInterest,
    finalAmount,
    interestSharePercent,
    estimatedMonthlyPassiveIncome,
    evolution,
  };
}
