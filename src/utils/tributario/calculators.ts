export type PjRegime =
  | 'simples-anexo-3'
  | 'simples-fator-r'
  | 'simples-anexo-5'
  | 'mei'
  | 'lucro-presumido';

export interface InssBracketBreakdown {
  faixa: string;
  aliquota: number;
  base: number;
  valor: number;
}

export interface NetSalaryResult {
  grossSalary: number;
  inss: number;
  inssEffectiveRate: number;
  inssBrackets: InssBracketBreakdown[];
  irrfBase: number;
  irrfDeductionMethod: 'Simplificado' | 'Legal';
  irrfDeductionAmount: number;
  irrfBeforeReduction: number;
  irrf2026Reduction: number;
  irrf: number;
  irrfEffectiveRate: number;
  otherDiscounts: number;
  netSalary: number;
  totalDiscounts: number;
  netPercentage: number;
}

export interface CltVsPjInput {
  cltGross: number;
  cltBenefits: number; // VR/VA + Plano de Saúde + outros isentos
  cltDependents: number;
  includeFgts: boolean;
  pjGross: number;
  pjRegime: PjRegime;
  pjAccountingCost: number;
  pjOtherCosts: number; // ferramentas, equipamentos etc.
  pjHealthPlan?: number; // plano de saúde PJ
  pjPrivatePension?: number; // previdência privada / reserva patrimonial PJ
  pjIncludeVacation13thProvision?: boolean; // provisão mensal de férias + 13º no PJ
  pjBilledMonthsPerYear: number; // 11 (férias sem faturar) ou 12
  applyIr2026Exemption: boolean;
}

export interface CltVsPjResult {
  clt: {
    monthlyNetSalary: number;
    monthlyInss: number;
    monthlyIrrf: number;
    monthlyBenefits: number;
    monthlyFgts: number;
    monthlyThirteenthProportional: number;
    monthlyVacationBonusProportional: number;
    cashMonthlyEquivalent: number; // salário líquido + 13º + 1/3 férias
    wealthMonthlyEquivalent: number; // FGTS (quando incluído)
    indirectBenefitsMonthly: number; // VR/VA/Saúde
    totalMonthlyEquivalent: number;
    totalAnnualEquivalent: number;
  };
  pj: {
    grossMonthly: number;
    taxRate: number;
    taxAmount: number;
    proLabore: number;
    inssProLabore: number;
    irrfProLabore: number;
    accountingCost: number;
    healthPlanCost: number;
    privatePensionCost: number;
    otherCosts: number;
    vacation13thProvisionMonthly: number;
    monthlyNet: number;
    cashMonthlyEquivalent: number; // líquido anualizado após custos fixos e provisão opcional
    wealthMonthlyEquivalent: number; // previdência privada / reserva patrimonial
    monthlyEquivalentAnnualized: number;
    totalAnnualNet: number;
    meiLimitExceeded: boolean;
    simplesLimitExceeded: boolean;
  };
  winner: 'CLT' | 'PJ' | 'EMPATE';
  monthlyDiff: number;
  annualDiff: number;
  diffPercent: number;
}

export interface PjProposalScenarios {
  optimistic: { pjMonthly: number; description: string };
  probable: { pjMonthly: number; description: string };
  conservative: { pjMonthly: number; description: string };
}

// Faixas progressivas oficiais do INSS 2026 (Portaria Interministerial MPS/MF nº 13, de 9/1/2026)
const INSS_BRACKETS = [
  { upTo: 1621.0, rate: 0.075, label: 'Até R$ 1.621,00' },
  { upTo: 2902.84, rate: 0.09, label: 'De R$ 1.621,01 a R$ 2.902,84' },
  { upTo: 4354.27, rate: 0.12, label: 'De R$ 2.902,85 a R$ 4.354,27' },
  { upTo: 8475.55, rate: 0.14, label: 'De R$ 4.354,28 a R$ 8.475,55' },
];

export const INSS_CEILING = 8475.55;
export const MIN_WAGE = 1621.0;
const DEPENDENT_DEDUCTION = 189.59;
const SIMPLIFIED_IRRF_DEDUCTION = 607.2; // 25% da faixa isenta base (R$ 2.428,80)

// Tabela progressiva mensal do IRRF
const IRRF_BRACKETS = [
  { upTo: 2428.8, rate: 0, deduction: 0 },
  { upTo: 2826.65, rate: 0.075, deduction: 182.16 },
  { upTo: 3751.05, rate: 0.15, deduction: 394.16 },
  { upTo: 4664.68, rate: 0.225, deduction: 675.49 },
  { upTo: Infinity, rate: 0.275, deduction: 908.73 },
];

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function calculateProgressiveInss(gross: number): {
  total: number;
  brackets: InssBracketBreakdown[];
} {
  if (gross <= 0) return { total: 0, brackets: [] };

  let previousLimit = 0;
  let total = 0;
  const brackets: InssBracketBreakdown[] = [];

  for (const b of INSS_BRACKETS) {
    if (gross <= previousLimit) break;
    const taxableInBracket = Math.min(gross, b.upTo) - previousLimit;
    const tax = round2(taxableInBracket * b.rate);
    total += tax;
    brackets.push({
      faixa: b.label,
      aliquota: b.rate * 100,
      base: round2(taxableInBracket),
      valor: tax,
    });
    previousLimit = b.upTo;
  }

  return { total: round2(total), brackets };
}

function calcRawIrrf(base: number): number {
  if (base <= 0) return 0;
  for (const b of IRRF_BRACKETS) {
    if (base <= b.upTo) {
      return Math.max(0, round2(base * b.rate - b.deduction));
    }
  }
  return 0;
}

/**
 * Redutor adicional da Lei 15.270/2025 (vigente em 2026):
 * Isenção total para rendimentos tributáveis até R$ 5.000,00/mês e redução gradual até R$ 7.350,00/mês.
 */
function calcIrrf2026Reduction(grossTaxable: number, taxBeforeReduction: number): number {
  if (taxBeforeReduction <= 0) return 0;
  if (grossTaxable <= 5000) {
    return taxBeforeReduction;
  }
  if (grossTaxable <= 7350) {
    // Redução linear: R$ 978,62 - (0,133145 * rendimento), limitada ao imposto devido
    const reduction = Math.max(0, 978.62 - 0.133145 * grossTaxable);
    return round2(Math.min(taxBeforeReduction, reduction));
  }
  return 0;
}

export function calculateNetSalary(
  grossSalary: number,
  dependents = 0,
  otherDiscounts = 0,
  applyIr2026Exemption = true,
): NetSalaryResult {
  const gross = Math.max(0, grossSalary);
  const { total: inss, brackets: inssBrackets } = calculateProgressiveInss(gross);

  const legalDeduction = round2(inss + Math.max(0, dependents) * DEPENDENT_DEDUCTION);
  const useSimplified = SIMPLIFIED_IRRF_DEDUCTION > legalDeduction;
  const irrfDeductionMethod: 'Simplificado' | 'Legal' = useSimplified ? 'Simplificado' : 'Legal';
  const irrfDeductionAmount = useSimplified ? SIMPLIFIED_IRRF_DEDUCTION : legalDeduction;

  const irrfBase = Math.max(0, round2(gross - irrfDeductionAmount));
  const irrfBeforeReduction = calcRawIrrf(irrfBase);
  const irrf2026Reduction = applyIr2026Exemption
    ? calcIrrf2026Reduction(gross, irrfBeforeReduction)
    : 0;
  const irrf = Math.max(0, round2(irrfBeforeReduction - irrf2026Reduction));

  const extra = Math.max(0, otherDiscounts);
  const totalDiscounts = round2(inss + irrf + extra);
  const netSalary = Math.max(0, round2(gross - totalDiscounts));

  return {
    grossSalary: gross,
    inss,
    inssEffectiveRate: gross > 0 ? round2((inss / gross) * 100) : 0,
    inssBrackets,
    irrfBase,
    irrfDeductionMethod,
    irrfDeductionAmount,
    irrfBeforeReduction,
    irrf2026Reduction,
    irrf,
    irrfEffectiveRate: gross > 0 ? round2((irrf / gross) * 100) : 0,
    otherDiscounts: extra,
    netSalary,
    totalDiscounts,
    netPercentage: gross > 0 ? round2((netSalary / gross) * 100) : 0,
  };
}

/**
 * Alíquota efetiva estimada do Simples Nacional com base no faturamento anual (RBT12 = 12 * mensal).
 */
function getSimplesEffectiveRate(annualRevenue: number, anexo: 'III' | 'V'): number {
  const tableIII = [
    { upTo: 180000, rate: 0.06, pd: 0 },
    { upTo: 360000, rate: 0.112, pd: 9360 },
    { upTo: 720000, rate: 0.135, pd: 17640 },
    { upTo: 1800000, rate: 0.16, pd: 35640 },
    { upTo: 3600000, rate: 0.21, pd: 125640 },
    { upTo: 4800000, rate: 0.33, pd: 648000 },
  ];
  const tableV = [
    { upTo: 180000, rate: 0.155, pd: 0 },
    { upTo: 360000, rate: 0.18, pd: 4500 },
    { upTo: 720000, rate: 0.195, pd: 9900 },
    { upTo: 1800000, rate: 0.205, pd: 17100 },
    { upTo: 3600000, rate: 0.23, pd: 62100 },
    { upTo: 4800000, rate: 0.305, pd: 540000 },
  ];

  const table = anexo === 'III' ? tableIII : tableV;
  const rbt12 = Math.max(1, annualRevenue);
  for (const row of table) {
    if (rbt12 <= row.upTo) {
      return Math.max(0.06, (rbt12 * row.rate - row.pd) / rbt12);
    }
  }
  return anexo === 'III' ? 0.33 : 0.305;
}

export function compareCltVsPj(input: CltVsPjInput): CltVsPjResult {
  // --- CLT ---
  const cltNet = calculateNetSalary(
    input.cltGross,
    input.cltDependents,
    0,
    input.applyIr2026Exemption,
  );
  const monthlyFgts = round2(input.cltGross * 0.08);
  const monthlyThirteenthProportional = round2(cltNet.netSalary / 12);
  // 1/3 constitucional de férias (estimativa líquida aproximada)
  const vacationThirdGross = round2(input.cltGross / 3);
  const monthlyVacationBonusProportional = round2((vacationThirdGross * 0.85) / 12);

  const totalMonthlyEquivalent = round2(
    cltNet.netSalary +
      input.cltBenefits +
      monthlyThirteenthProportional +
      monthlyVacationBonusProportional +
      (input.includeFgts ? monthlyFgts : 0),
  );
  const totalAnnualEquivalent = round2(totalMonthlyEquivalent * 12);

  // --- PJ ---
  const pjGross = Math.max(0, input.pjGross);
  const annualRevenue = pjGross * input.pjBilledMonthsPerYear;

  let taxRate = 0;
  let taxAmount = 0;
  let proLabore = MIN_WAGE;
  let inssProLabore = 0;
  let irrfProLabore = 0;
  const meiLimitExceeded = input.pjRegime === 'mei' && annualRevenue > 81000;
  const simplesLimitExceeded =
    (input.pjRegime === 'simples-anexo-3' ||
      input.pjRegime === 'simples-fator-r' ||
      input.pjRegime === 'simples-anexo-5') &&
    annualRevenue > 4_800_000;

  if (input.pjRegime === 'mei') {
    taxAmount = 86.05; // DAS MEI serviços 2026 (R$ 81,05 INSS + R$ 5,00 ISS)
    taxRate = pjGross > 0 ? taxAmount / pjGross : 0;
    proLabore = 0;
    inssProLabore = 0;
    irrfProLabore = 0;
  } else {
    if (input.pjRegime === 'simples-anexo-3') {
      taxRate = getSimplesEffectiveRate(annualRevenue, 'III');
      proLabore = MIN_WAGE;
    } else if (input.pjRegime === 'simples-fator-r') {
      taxRate = getSimplesEffectiveRate(annualRevenue, 'III');
      proLabore = Math.max(MIN_WAGE, round2(pjGross * 0.28));
    } else if (input.pjRegime === 'simples-anexo-5') {
      taxRate = getSimplesEffectiveRate(annualRevenue, 'V');
      proLabore = MIN_WAGE;
    } else {
      // Lucro Presumido serviços (PIS 0,65% + COFINS 3% + IRPJ 4,8% + CSLL 2,88% + ISS ~3% = ~14,33%)
      taxRate = 0.1433;
      proLabore = MIN_WAGE;
    }

    taxAmount = round2(pjGross * taxRate);
    // Contribuinte individual (sócio): 11% sobre pró-labore limitado ao teto do INSS
    inssProLabore = round2(Math.min(proLabore, INSS_CEILING) * 0.11);
    const proLaboreIrBase = Math.max(
      0,
      round2(proLabore - Math.max(inssProLabore, SIMPLIFIED_IRRF_DEDUCTION)),
    );
    const rawIr = calcRawIrrf(proLaboreIrBase);
    const redIr = input.applyIr2026Exemption ? calcIrrf2026Reduction(proLabore, rawIr) : 0;
    irrfProLabore = Math.max(0, round2(rawIr - redIr));
  }

  const accountingCost = input.pjRegime === 'mei' ? 0 : Math.max(0, input.pjAccountingCost);
  const healthPlanCost = Math.max(0, input.pjHealthPlan ?? 0);
  const privatePensionCost = Math.max(0, input.pjPrivatePension ?? 0);
  const otherCosts = Math.max(0, input.pjOtherCosts);
  const fixedMonthlyCosts = accountingCost + healthPlanCost + otherCosts;

  const monthlyNet = Math.max(
    0,
    round2(pjGross - taxAmount - inssProLabore - irrfProLabore - fixedMonthlyCosts),
  );
  // Se fatura 11 meses (1 mês de descanso), despesas fixas (contabilidade/saúde/outros) continuam no 12º mês
  const totalAnnualNet = Math.max(
    0,
    round2(
      monthlyNet * input.pjBilledMonthsPerYear -
        (12 - input.pjBilledMonthsPerYear) * fixedMonthlyCosts,
    ),
  );
  const monthlyEquivalentAnnualized = round2(totalAnnualNet / 12);

  // Provisão recomendada de 13º + 1/3 férias para o PJ (1,333 / 12 ≈ 11,11% do líquido mensal)
  const vacation13thProvisionMonthly = input.pjIncludeVacation13thProvision
    ? round2(monthlyEquivalentAnnualized * ((1 + 1 / 3) / 13.3333))
    : 0;
  const pjWealthMonthly = round2(Math.min(monthlyEquivalentAnnualized, privatePensionCost));
  const pjCashMonthly = Math.max(
    0,
    round2(monthlyEquivalentAnnualized - pjWealthMonthly - vacation13thProvisionMonthly),
  );

  const cltCashMonthly = round2(
    cltNet.netSalary + monthlyThirteenthProportional + monthlyVacationBonusProportional,
  );
  const cltWealthMonthly = input.includeFgts ? monthlyFgts : 0;
  const cltIndirectBenefits = round2(input.cltBenefits);

  const monthlyDiff = round2(monthlyEquivalentAnnualized - totalMonthlyEquivalent);
  const annualDiff = round2(totalAnnualNet - totalAnnualEquivalent);

  let winner: 'CLT' | 'PJ' | 'EMPATE' = 'EMPATE';
  if (Math.abs(monthlyDiff) >= 50) {
    winner = monthlyDiff > 0 ? 'PJ' : 'CLT';
  }

  const baseCompare = Math.min(totalMonthlyEquivalent, monthlyEquivalentAnnualized);
  const diffPercent =
    baseCompare > 0 ? round2((Math.abs(monthlyDiff) / baseCompare) * 100) : 0;

  return {
    clt: {
      monthlyNetSalary: cltNet.netSalary,
      monthlyInss: cltNet.inss,
      monthlyIrrf: cltNet.irrf,
      monthlyBenefits: input.cltBenefits,
      monthlyFgts,
      monthlyThirteenthProportional,
      monthlyVacationBonusProportional,
      cashMonthlyEquivalent: cltCashMonthly,
      wealthMonthlyEquivalent: cltWealthMonthly,
      indirectBenefitsMonthly: cltIndirectBenefits,
      totalMonthlyEquivalent,
      totalAnnualEquivalent,
    },
    pj: {
      grossMonthly: pjGross,
      taxRate: round2(taxRate * 100),
      taxAmount,
      proLabore,
      inssProLabore,
      irrfProLabore,
      accountingCost,
      healthPlanCost,
      privatePensionCost,
      otherCosts,
      vacation13thProvisionMonthly,
      monthlyNet,
      cashMonthlyEquivalent: pjCashMonthly,
      wealthMonthlyEquivalent: pjWealthMonthly,
      monthlyEquivalentAnnualized,
      totalAnnualNet,
      meiLimitExceeded,
      simplesLimitExceeded,
    },
    winner,
    monthlyDiff,
    annualDiff,
    diffPercent,
  };
}

export const PJ_REGIME_LABELS: Record<PjRegime, string> = {
  'simples-fator-r': 'Simples Nacional — Fator R (Anexo III c/ pró-labore 28%)',
  'simples-anexo-3': 'Simples Nacional — Anexo III (6% inicial)',
  'simples-anexo-5': 'Simples Nacional — Anexo V (15,5% inicial)',
  mei: 'MEI — Microempreendedor Individual (até R$ 81 mil/ano)',
  'lucro-presumido': 'Lucro Presumido — Serviços (~14,33%)',
};

/**
 * Estimates the monthly PJ gross billing needed to match the CLT annualized monthly equivalent.
 */
export function findPjBreakEvenMonthly(input: CltVsPjInput, targetMultiplier = 1): number {
  const base = compareCltVsPj(input);
  const target = base.clt.totalMonthlyEquivalent * targetMultiplier;
  if (target <= 0) return 0;

  let lo = 0;
  let hi = Math.max(target * 2.5, 10000);
  while (compareCltVsPj({ ...input, pjGross: hi }).pj.monthlyEquivalentAnnualized < target && hi < 5_000_000) {
    hi *= 2;
  }

  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    const res = compareCltVsPj({ ...input, pjGross: mid });
    if (res.pj.monthlyEquivalentAnnualized < target) lo = mid;
    else hi = mid;
  }

  return Math.round(((lo + hi) / 2) / 10) * 10;
}

/**
 * Calcula 3 cenários de proposta PJ ("Qual deveria ser minha proposta PJ?")
 * a partir do pacote CLT atual e dos custos/regime PJ informados.
 */
export function calculatePjProposalScenarios(input: CltVsPjInput): PjProposalScenarios {
  const optimisticVal = findPjBreakEvenMonthly({ ...input, pjBilledMonthsPerYear: 12 }, 1);
  const probableVal = findPjBreakEvenMonthly({ ...input, pjBilledMonthsPerYear: 11 }, 1);
  const conservativeVal = findPjBreakEvenMonthly({ ...input, pjBilledMonthsPerYear: 11 }, 1.15);

  return {
    optimistic: {
      pjMonthly: optimisticVal,
      description: 'Empata o pacote CLT faturando os 12 meses do ano (sem pausa não remunerada).',
    },
    probable: {
      pjMonthly: probableVal,
      description: 'Empata o pacote CLT faturando 11 meses/ano (preserva 30 dias de férias sem emitir NF).',
    },
    conservative: {
      pjMonthly: conservativeVal,
      description: 'Cobre 11 meses faturados + 15% de margem para risco contratual, aviso e imprevistos.',
    },
  };
}
