import {
  fromCents,
  mulCentsByBpsExact,
  mulCurrency,
  percentOf,
  roundCurrency,
  subCurrency,
  sumCurrency,
  toCents,
  truncateBpsScaledToReais,
} from './money';
import {
  DEFAULT_TAX_YEAR,
  resolveTaxConfig,
  TAX_CONFIG_2026,
  TaxConfigResolutionStatus,
  TaxYearConfig,
} from './taxConfigs';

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
  taxYear: number;
  competenceId: string;
  effectivePeriodLabel: string;
  taxConfigStatus: TaxConfigResolutionStatus;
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
  /** Percentual (0 a 100) do lucro distribuível efetivamente pago à pessoa física no mês (padrão 100%) */
  pjProfitDistributionPercent?: number;
  pjBilledMonthsPerYear: number; // 11 (férias sem faturar) ou 12
  applyIr2026Exemption: boolean;
  taxYear?: number | string | Date;
}

export interface CltVsPjResult {
  taxYear: number;
  competenceId: string;
  effectivePeriodLabel: string;
  taxConfigStatus: TaxConfigResolutionStatus;
  clt: {
    monthlyNetSalary: number;
    monthlyInss: number;
    monthlyIrrf: number;
    monthlyBenefits: number;
    monthlyFgts: number;
    monthlyThirteenthProportional: number;
    monthlyVacationBonusProportional: number;
    cashMonthlyEquivalent: number; // salário líquido + 13º + 1/3 férias
    wealthMonthlyEquivalent: number; // FGTS anualizado mensal (salários + 13º + 1/3 férias gozadas)
    indirectBenefitsMonthly: number; // VR/VA/Saúde
    annualNetSalaries: number;
    annualNetThirteenth: number;
    annualNetVacationBonus: number;
    annualBenefits: number;
    /** FGTS de 8% sobre os 12 salários mensais */
    annualFgtsOnSalaries: number;
    /** FGTS de 8% sobre o 13º salário (Lei nº 8.036/1990, Art. 15) */
    annualFgtsOnThirteenth: number;
    /** FGTS de 8% sobre o 1/3 constitucional de férias gozadas (Art. 15 Lei 8.036/1990; STJ/TST) */
    annualFgtsOnVacationThird: number;
    annualFgts: number;
    cashAnnualEquivalent: number;
    wealthAnnualEquivalent: number;
    indirectBenefitsAnnual: number;
    totalMonthlyEquivalent: number;
    totalAnnualEquivalent: number;
  };
  pj: {
    grossMonthly: number;
    billedMonths: number;
    unbilledMonths: number;
    taxRate: number;
    taxAmount: number;
    proLabore: number;
    inssProLabore: number;
    /** CPP patronal de 20% sobre pró-labore no Lucro Presumido (Lei nº 8.212/1991, Art. 22, III) */
    cppProLabore: number;
    irrfProLabore: number;
    /** Lucro mensal distribuível após tributos PJ, pró-labore, CPP e despesas operacionais */
    distributableProfitMonthly: number;
    /** Percentual aplicado de distribuição mensal de lucros (0 a 100%) */
    profitDistributionPercent: number;
    /** Lucro efetivamente distribuído à PF no mês (base para verificação do limite de R$ 50 mil) */
    distributedProfitMonthly: number;
    /** Lucro mantido no caixa/patrimônio da PJ no mês (não distribuído) */
    retainedProfitMonthly: number;
    /** IRRF de 10% sobre o total de dividendos/lucros distribuídos > R$ 50.000/mês em 2026 (Lei nº 15.270/2025, Art. 6º-A) */
    dividendIrrf: number;
    dividendIrrfApplied: boolean;
    /** Premissa legal explícita aplicada ao cálculo de IRRF sobre dividendos */
    dividendIrrfPremiseNote: string | null;
    accountingCost: number;
    healthPlanCost: number;
    privatePensionCost: number;
    otherCosts: number;
    fixedMonthlyCosts: number;
    /** Reserva financeira mensal (11,11% = (1 + 1/3)/12) destinada a 13º e 1/3 de férias — não é tributo */
    vacation13thProvisionMonthly: number;
    vacation13thProvisionAnnual: number;
    monthlyNet: number;
    annualGrossBilled: number;
    annualBilledNetSubtotal: number;
    annualUnbilledFixedCosts: number;
    annualFixedCostsTotal: number;
    cashMonthlyEquivalent: number; // líquido anualizado disponível após custos fixos, previdência e reserva opcional
    wealthMonthlyEquivalent: number; // previdência privada / reserva patrimonial
    cashAnnualEquivalent: number;
    wealthAnnualEquivalent: number;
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

export const INSS_CEILING = TAX_CONFIG_2026.inssCeiling;
export const MIN_WAGE = TAX_CONFIG_2026.minimumWage;

/**
 * Calcula o INSS progressivo mensal utilizando aritmética exata em centavos × pontos-base.
 *
 * Regra de precisão (eSocial / IN RFB nº 2.110/2022):
 * Cada faixa é calculada sem arredondamento intermediário em escala inteira
 * (`baseCents * rateBps`), acumulada com precisão exata e truncada para 2 casas
 * decimais apenas no total final — garantindo o teto oficial exato (ex.: R$ 988,09 em 2026
 * e R$ 951,63 em 2025).
 */
export function calculateProgressiveInss(
  gross: number,
  yearOrDate?: number | string | Date,
): {
  total: number;
  brackets: InssBracketBreakdown[];
  taxYear: number;
  competenceId: string;
} {
  const resolved = resolveTaxConfig(yearOrDate ?? DEFAULT_TAX_YEAR);
  const config = resolved.config;
  const grossCents = toCents(Math.max(0, gross));
  if (grossCents <= 0) {
    return { total: 0, brackets: [], taxYear: config.year, competenceId: config.competenceId };
  }

  let previousLimitCents = 0;
  let totalScaled = 0;
  const rawBrackets: Array<{
    faixa: string;
    aliquota: number;
    base: number;
    floorCents: number;
    remainder: number;
  }> = [];

  for (const b of config.inssBrackets) {
    if (grossCents <= previousLimitCents) break;
    const bracketCeilingCents = toCents(b.upTo);
    const taxableCents = Math.min(grossCents, bracketCeilingCents) - previousLimitCents;
    const bracketScaled = mulCentsByBpsExact(taxableCents, b.rateBps);
    totalScaled += bracketScaled;

    rawBrackets.push({
      faixa: b.label,
      aliquota: b.rateBps / 100,
      base: fromCents(taxableCents),
      floorCents: Math.trunc(bracketScaled / 10_000),
      remainder: bracketScaled % 10_000,
    });
    previousLimitCents = bracketCeilingCents;
  }

  const total = truncateBpsScaledToReais(totalScaled);
  const targetTotalCents = toCents(total);
  const sumFloorCents = rawBrackets.reduce((acc, b) => acc + b.floorCents, 0);
  const deltaCents = Math.max(0, targetTotalCents - sumFloorCents);

  // Reconciliação exata por maior resto (método Hamilton):
  // preserva o total truncado oficial do eSocial e garante soma(faixas) === total ao centavo.
  const reconciledCents = rawBrackets.map((b) => b.floorCents);
  if (deltaCents > 0) {
    const order = rawBrackets
      .map((b, idx) => ({ idx, remainder: b.remainder }))
      .sort((a, b) => b.remainder - a.remainder || b.idx - a.idx);
    for (let k = 0; k < Math.min(deltaCents, order.length); k++) {
      reconciledCents[order[k].idx] += 1;
    }
  }

  const brackets: InssBracketBreakdown[] = rawBrackets.map((b, idx) => ({
    faixa: b.faixa,
    aliquota: b.aliquota,
    base: b.base,
    valor: fromCents(reconciledCents[idx]),
  }));

  return {
    total,
    brackets,
    taxYear: config.year,
    competenceId: config.competenceId,
  };
}

function calcRawIrrf(base: number, config: TaxYearConfig): number {
  const baseCents = toCents(base);
  if (baseCents <= 0) return 0;

  for (const b of config.irrfBrackets) {
    const limitCents = Number.isFinite(b.upTo) ? toCents(b.upTo) : Number.POSITIVE_INFINITY;
    if (baseCents <= limitCents) {
      if (b.rateBps === 0) return 0;
      const grossTax = roundCurrency(mulCentsByBpsExact(baseCents, b.rateBps) / 1_000_000);
      return Math.max(0, subCurrency(grossTax, b.deduction));
    }
  }
  return 0;
}

/**
 * Redutor adicional da Lei nº 15.270/2025 (Art. 3º-A da Lei nº 9.250/1995, vigente em 2026):
 * - Até R$ 5.000,00: redução de até R$ 312,89 (zerando o imposto devido).
 * - De R$ 5.000,01 até R$ 7.350,00: redução linear = 978,62 - (0,133145 × rendimentos tributáveis),
 *   limitada ao imposto devido e ao teto legal de R$ 312,89.
 * - Acima de R$ 7.350,00: sem redução adicional.
 */
function calcIrrfReduction(
  grossTaxable: number,
  taxBeforeReduction: number,
  config: TaxYearConfig,
): number {
  const rule = config.irrfReduction;
  if (!rule || taxBeforeReduction <= 0) return 0;
  const grossCents = toCents(grossTaxable);
  if (grossCents <= toCents(rule.fullExemptionUpTo)) {
    return roundCurrency(Math.min(taxBeforeReduction, rule.maxExemptionReduction));
  }
  if (grossCents <= toCents(rule.gradualReductionUpTo)) {
    const grossReais = fromCents(grossCents);
    const reduction = Math.max(0, rule.fixedOffset - rule.slope * grossReais);
    return roundCurrency(Math.min(taxBeforeReduction, rule.maxExemptionReduction, reduction));
  }
  return 0;
}

export function calculateNetSalary(
  grossSalary: number,
  dependents = 0,
  otherDiscounts = 0,
  applyIr2026Exemption = true,
  yearOrDate?: number | string | Date,
): NetSalaryResult {
  const resolved = resolveTaxConfig(yearOrDate ?? DEFAULT_TAX_YEAR);
  const config = resolved.config;
  const gross = roundCurrency(Math.max(0, grossSalary));
  const { total: inss, brackets: inssBrackets } = calculateProgressiveInss(
    gross,
    yearOrDate ?? DEFAULT_TAX_YEAR,
  );

  const depCount = Math.max(0, Math.floor(dependents));
  const legalDeduction = sumCurrency(inss, mulCurrency(config.dependentDeduction, depCount));
  const useSimplified = toCents(config.simplifiedDeduction) > toCents(legalDeduction);
  const irrfDeductionMethod: 'Simplificado' | 'Legal' = useSimplified ? 'Simplificado' : 'Legal';
  const irrfDeductionAmount = useSimplified ? config.simplifiedDeduction : legalDeduction;

  const irrfBase = Math.max(0, subCurrency(gross, irrfDeductionAmount));
  const irrfBeforeReduction = calcRawIrrf(irrfBase, config);
  const irrf2026Reduction = applyIr2026Exemption
    ? calcIrrfReduction(gross, irrfBeforeReduction, config)
    : 0;
  const irrf = Math.max(0, subCurrency(irrfBeforeReduction, irrf2026Reduction));

  const extra = roundCurrency(Math.max(0, otherDiscounts));
  const totalDiscounts = sumCurrency(inss, irrf, extra);
  const netSalary = Math.max(0, subCurrency(gross, totalDiscounts));

  return {
    taxYear: config.year,
    competenceId: config.competenceId,
    effectivePeriodLabel: config.effectivePeriodLabel,
    taxConfigStatus: resolved.status,
    grossSalary: gross,
    inss,
    inssEffectiveRate: percentOf(inss, gross),
    inssBrackets,
    irrfBase,
    irrfDeductionMethod,
    irrfDeductionAmount,
    irrfBeforeReduction,
    irrf2026Reduction,
    irrf,
    irrfEffectiveRate: percentOf(irrf, gross),
    otherDiscounts: extra,
    netSalary,
    totalDiscounts,
    netPercentage: percentOf(netSalary, gross),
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
  const taxRef = input.taxYear ?? DEFAULT_TAX_YEAR;
  const resolved = resolveTaxConfig(taxRef);
  const config = resolved.config;

  // --- CLT ---
  const cltNet = calculateNetSalary(
    input.cltGross,
    input.cltDependents,
    0,
    input.applyIr2026Exemption,
    taxRef,
  );
  const monthlyFgts = mulCurrency(input.cltGross, 0.08);
  // 13º salário integral: tributação exclusiva igual à tabela mensal (inclui redutor 2026 — Art. 3º-A §3º)
  const monthlyThirteenthProportional = roundCurrency(cltNet.netSalary / 12);

  // 1/3 constitucional de férias líquido real: diferença entre férias (salário + 1/3) líquidas e salário líquido mensal
  const vacationThirdGross = roundCurrency(input.cltGross / 3);
  const vacationFullNet =
    input.cltGross > 0
      ? calculateNetSalary(
          sumCurrency(input.cltGross, vacationThirdGross),
          input.cltDependents,
          0,
          input.applyIr2026Exemption,
          taxRef,
        ).netSalary
      : 0;
  const netVacationBonus = Math.max(0, subCurrency(vacationFullNet, cltNet.netSalary));
  const monthlyVacationBonusProportional = roundCurrency(netVacationBonus / 12);

  const cltBenefits = roundCurrency(Math.max(0, input.cltBenefits));
  const annualNetSalaries = mulCurrency(cltNet.netSalary, 12);
  const annualNetThirteenth = cltNet.netSalary;
  const annualNetVacationBonus = netVacationBonus;
  const annualBenefits = mulCurrency(cltBenefits, 12);

  // FGTS (8%): incide sobre 12 salários mensais, sobre 13º salário (Lei 8.036/1990 Art. 15)
  // e sobre o 1/3 constitucional de férias gozadas (entendimento pacífico STJ/TST/eSocial).
  const annualFgtsOnSalaries = input.includeFgts ? mulCurrency(monthlyFgts, 12) : 0;
  const annualFgtsOnThirteenth = input.includeFgts ? mulCurrency(input.cltGross, 0.08) : 0;
  const annualFgtsOnVacationThird = input.includeFgts ? mulCurrency(vacationThirdGross, 0.08) : 0;
  const annualFgts = input.includeFgts
    ? sumCurrency(annualFgtsOnSalaries, annualFgtsOnThirteenth, annualFgtsOnVacationThird)
    : 0;

  const cltCashAnnual = sumCurrency(annualNetSalaries, annualNetThirteenth, annualNetVacationBonus);
  const cltWealthAnnual = annualFgts;
  const cltIndirectBenefitsAnnual = annualBenefits;
  const totalAnnualEquivalent = sumCurrency(
    cltCashAnnual,
    cltWealthAnnual,
    cltIndirectBenefitsAnnual,
  );
  const totalMonthlyEquivalent = roundCurrency(totalAnnualEquivalent / 12);

  // --- PJ ---
  const pjGross = roundCurrency(Math.max(0, input.pjGross));
  const billedMonths = Math.max(0, Math.min(12, Math.round(input.pjBilledMonthsPerYear)));
  const unbilledMonths = 12 - billedMonths;
  const annualRevenue = mulCurrency(pjGross, billedMonths);

  let taxRate = 0;
  let taxAmount = 0;
  let proLabore = config.minimumWage;
  let inssProLabore = 0;
  let cppProLabore = 0;
  let irrfProLabore = 0;
  const meiLimitExceeded = input.pjRegime === 'mei' && annualRevenue > config.meiAnnualLimit;
  const simplesLimitExceeded =
    (input.pjRegime === 'simples-anexo-3' ||
      input.pjRegime === 'simples-fator-r' ||
      input.pjRegime === 'simples-anexo-5') &&
    annualRevenue > config.simplesAnnualLimit;

  if (input.pjRegime === 'mei') {
    taxAmount = config.meiServicesDas;
    taxRate = pjGross > 0 ? taxAmount / pjGross : 0;
    proLabore = 0;
    inssProLabore = 0;
    cppProLabore = 0;
    irrfProLabore = 0;
  } else {
    if (input.pjRegime === 'simples-anexo-3') {
      taxRate = getSimplesEffectiveRate(annualRevenue, 'III');
      proLabore = config.minimumWage;
    } else if (input.pjRegime === 'simples-fator-r') {
      taxRate = getSimplesEffectiveRate(annualRevenue, 'III');
      proLabore = Math.max(config.minimumWage, mulCurrency(pjGross, 0.28));
    } else if (input.pjRegime === 'simples-anexo-5') {
      taxRate = getSimplesEffectiveRate(annualRevenue, 'V');
      proLabore = config.minimumWage;
    } else {
      // Lucro Presumido serviços (PIS 0,65% + COFINS 3% + IRPJ 4,8% + CSLL 2,88% + ISS ~3% = ~14,33%)
      taxRate = 0.1433;
      proLabore = config.minimumWage;
      // Lei nº 8.212/1991, Art. 22, III: CPP patronal de 20% sobre pró-labore (sem teto)
      cppProLabore = mulCurrency(proLabore, config.lucroPresumidoCppRate);
    }

    taxAmount = mulCurrency(pjGross, taxRate);
    // Contribuinte individual (sócio): 11% sobre pró-labore limitado ao teto do INSS da vigência
    inssProLabore = mulCurrency(Math.min(proLabore, config.inssCeiling), 0.11);
    const proLaboreIrBase = Math.max(
      0,
      subCurrency(proLabore, Math.max(inssProLabore, config.simplifiedDeduction)),
    );
    const rawIr = calcRawIrrf(proLaboreIrBase, config);
    const redIr = input.applyIr2026Exemption ? calcIrrfReduction(proLabore, rawIr, config) : 0;
    irrfProLabore = Math.max(0, subCurrency(rawIr, redIr));
  }

  const accountingCost =
    input.pjRegime === 'mei' ? 0 : roundCurrency(Math.max(0, input.pjAccountingCost));
  const healthPlanCost = roundCurrency(Math.max(0, input.pjHealthPlan ?? 0));
  const privatePensionCost = roundCurrency(Math.max(0, input.pjPrivatePension ?? 0));
  const otherCosts = roundCurrency(Math.max(0, input.pjOtherCosts));
  const fixedMonthlyCosts = sumCurrency(accountingCost, healthPlanCost, otherCosts);

  // Lucro distribuível mensal da PJ (após tributos da empresa, pró-labore bruto, CPP patronal e custos operacionais)
  const distributableProfitMonthly = Math.max(
    0,
    subCurrency(
      pjGross,
      sumCurrency(taxAmount, proLabore, cppProLabore, accountingCost, otherCosts),
    ),
  );

  // Percentual de distribuição efetiva à pessoa física no mês (padrão 100%; parcela retida fica no caixa PJ)
  const profitDistributionPercent =
    input.pjRegime === 'mei'
      ? 100
      : roundCurrency(Math.min(100, Math.max(0, input.pjProfitDistributionPercent ?? 100)));
  const distributedProfitMonthly = mulCurrency(
    distributableProfitMonthly,
    profitDistributionPercent / 100,
  );
  const retainedProfitMonthly = subCurrency(distributableProfitMonthly, distributedProfitMonthly);

  // Lei nº 15.270/2025 (Art. 6º-A da Lei nº 9.250/1995, vigente a partir de jan/2026):
  // IRRF de 10% sobre o TOTAL de lucros/dividendos EFETIVAMENTE DISTRIBUÍDOS no mês pela mesma PJ
  // a uma mesma pessoa física residente quando ultrapassar R$ 50.000,00/mês.
  // Requisitos legais verificados antes da aplicação:
  // (1) Vigência >= 2026 (`config.dividendIrrf !== null`);
  // (2) Regime não-MEI;
  // (3) Parcela efetivamente distribuída > R$ 50.000,00 no mês.
  let dividendIrrf = 0;
  let dividendIrrfApplied = false;
  let dividendIrrfPremiseNote: string | null = null;
  if (
    input.pjRegime !== 'mei' &&
    config.dividendIrrf &&
    toCents(distributedProfitMonthly) > toCents(config.dividendIrrf.monthlyThreshold)
  ) {
    dividendIrrf = mulCurrency(distributedProfitMonthly, config.dividendIrrf.rate);
    dividendIrrfApplied = true;
    dividendIrrfPremiseNote =
      'Art. 6º-A da Lei nº 9.250/1995 (Lei nº 15.270/2025): retenção de 10% pressupõe pagamento mensal > R$ 50.000,00 pela mesma PJ a um único sócio PF residente em 2026 (não se aplica a múltiplos sócios abaixo do limite individual nem a lucros apurados até 31/12/2025 com distribuição aprovada na regra de transição).';
  } else if (
    input.pjRegime !== 'mei' &&
    config.dividendIrrf &&
    toCents(distributableProfitMonthly) > toCents(config.dividendIrrf.monthlyThreshold)
  ) {
    dividendIrrfPremiseNote = `Lucro distribuível (${distributableProfitMonthly.toFixed(2)}) excede R$ 50.000/mês, mas com ${profitDistributionPercent}% de distribuição mensal efetiva (${distributedProfitMonthly.toFixed(2)} ≤ R$ 50.000) não há retenção na fonte no mês; a parcela retida permanece no caixa da PJ.`;
  }

  const monthlyNet = Math.max(
    0,
    subCurrency(
      pjGross,
      sumCurrency(
        taxAmount,
        inssProLabore,
        cppProLabore,
        irrfProLabore,
        dividendIrrf,
        fixedMonthlyCosts,
      ),
    ),
  );
  // Se fatura 11 meses (1 mês de descanso), despesas fixas continuam nos 12 meses (logo descontam também no mês sem receita)
  const annualBilledNetSubtotal = mulCurrency(monthlyNet, billedMonths);
  const annualUnbilledFixedCosts = mulCurrency(fixedMonthlyCosts, unbilledMonths);
  const annualFixedCostsTotal = mulCurrency(fixedMonthlyCosts, 12);
  const totalAnnualNet = Math.max(
    0,
    subCurrency(annualBilledNetSubtotal, annualUnbilledFixedCosts),
  );
  const monthlyEquivalentAnnualized = roundCurrency(totalAnnualNet / 12);

  // Metodologia da provisão financeira PJ para férias + 13º:
  // - 13º salário equivale a 1/12 (8,3333%) da remuneração anualizada de 12 meses;
  // - 1/3 constitucional de férias equivale a (1/3)/12 = 1/36 (2,7778%) da mesma base;
  // - Soma exata: (1 + 1/3) / 12 = 4/36 = 1/9 ≈ 11,1111% de `totalAnnualNet`.
  // Sem dupla contagem: `totalAnnualNet` (que já reflete 11 ou 12 meses faturados menos 12 meses de custos fixos)
  // NÃO é reduzido; a provisão apenas particiona o líquido anual entre caixa livre mensal e reserva patrimonial.
  const vacation13thProvisionAnnual = input.pjIncludeVacation13thProvision
    ? roundCurrency(totalAnnualNet * ((1 + 1 / 3) / 12))
    : 0;
  const pjWealthAnnual = roundCurrency(
    Math.min(
      Math.max(0, subCurrency(totalAnnualNet, vacation13thProvisionAnnual)),
      mulCurrency(privatePensionCost, 12),
    ),
  );
  const pjCashAnnual = Math.max(
    0,
    subCurrency(totalAnnualNet, sumCurrency(pjWealthAnnual, vacation13thProvisionAnnual)),
  );

  const vacation13thProvisionMonthly = roundCurrency(vacation13thProvisionAnnual / 12);
  const pjWealthMonthly = roundCurrency(pjWealthAnnual / 12);
  const pjCashMonthly = Math.max(
    0,
    subCurrency(
      monthlyEquivalentAnnualized,
      sumCurrency(pjWealthMonthly, vacation13thProvisionMonthly),
    ),
  );

  const cltCashMonthly = roundCurrency(cltCashAnnual / 12);
  const cltWealthMonthly = roundCurrency(annualFgts / 12);
  const cltIndirectBenefits = cltBenefits;

  const monthlyDiff = subCurrency(monthlyEquivalentAnnualized, totalMonthlyEquivalent);
  const annualDiff = subCurrency(totalAnnualNet, totalAnnualEquivalent);

  let winner: 'CLT' | 'PJ' | 'EMPATE' = 'EMPATE';
  if (Math.abs(monthlyDiff) >= 50) {
    winner = monthlyDiff > 0 ? 'PJ' : 'CLT';
  }

  const baseCompare = Math.min(totalMonthlyEquivalent, monthlyEquivalentAnnualized);
  const diffPercent =
    baseCompare > 0 ? roundCurrency((Math.abs(monthlyDiff) / baseCompare) * 100) : 0;

  return {
    taxYear: config.year,
    competenceId: config.competenceId,
    effectivePeriodLabel: config.effectivePeriodLabel,
    taxConfigStatus: resolved.status,
    clt: {
      monthlyNetSalary: cltNet.netSalary,
      monthlyInss: cltNet.inss,
      monthlyIrrf: cltNet.irrf,
      monthlyBenefits: cltBenefits,
      monthlyFgts,
      monthlyThirteenthProportional,
      monthlyVacationBonusProportional,
      cashMonthlyEquivalent: cltCashMonthly,
      wealthMonthlyEquivalent: cltWealthMonthly,
      indirectBenefitsMonthly: cltIndirectBenefits,
      annualNetSalaries,
      annualNetThirteenth,
      annualNetVacationBonus,
      annualBenefits,
      annualFgtsOnSalaries,
      annualFgtsOnThirteenth,
      annualFgtsOnVacationThird,
      annualFgts,
      cashAnnualEquivalent: cltCashAnnual,
      wealthAnnualEquivalent: cltWealthAnnual,
      indirectBenefitsAnnual: cltIndirectBenefitsAnnual,
      totalMonthlyEquivalent,
      totalAnnualEquivalent,
    },
    pj: {
      grossMonthly: pjGross,
      billedMonths,
      unbilledMonths,
      taxRate: roundCurrency(taxRate * 100),
      taxAmount,
      proLabore,
      inssProLabore,
      cppProLabore,
      irrfProLabore,
      distributableProfitMonthly,
      profitDistributionPercent,
      distributedProfitMonthly,
      retainedProfitMonthly,
      dividendIrrf,
      dividendIrrfApplied,
      dividendIrrfPremiseNote,
      accountingCost,
      healthPlanCost,
      privatePensionCost,
      otherCosts,
      fixedMonthlyCosts,
      vacation13thProvisionMonthly,
      vacation13thProvisionAnnual,
      monthlyNet,
      annualGrossBilled: annualRevenue,
      annualBilledNetSubtotal,
      annualUnbilledFixedCosts,
      annualFixedCostsTotal,
      cashMonthlyEquivalent: pjCashMonthly,
      wealthMonthlyEquivalent: pjWealthMonthly,
      cashAnnualEquivalent: pjCashAnnual,
      wealthAnnualEquivalent: pjWealthAnnual,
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
  'lucro-presumido': 'Lucro Presumido — Serviços (~14,33% + CPP 20% pró-labore)',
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
  while (
    compareCltVsPj({ ...input, pjGross: hi }).pj.monthlyEquivalentAnnualized < target &&
    hi < 5_000_000
  ) {
    hi *= 2;
  }

  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    const res = compareCltVsPj({ ...input, pjGross: mid });
    if (res.pj.monthlyEquivalentAnnualized < target) lo = mid;
    else hi = mid;
  }

  return Math.round((lo + hi) / 2 / 10) * 10;
}

/**
 * Calcula 3 cenários de proposta PJ ("Qual deveria ser minha proposta PJ?")
 * a partir do pacote CLT atual e dos custos/regime PJ informados.
 *
 * O cenário conservador aplica +15% diretamente sobre a proposta provável (11 meses),
 * garantindo reconciliação exata ao centavo (probable × 1,15).
 */
export function calculatePjProposalScenarios(input: CltVsPjInput): PjProposalScenarios {
  const optimisticVal = findPjBreakEvenMonthly({ ...input, pjBilledMonthsPerYear: 12 }, 1);
  const probableVal = findPjBreakEvenMonthly({ ...input, pjBilledMonthsPerYear: 11 }, 1);
  const conservativeVal = mulCurrency(probableVal, 1.15);

  return {
    optimistic: {
      pjMonthly: optimisticVal,
      description: 'Empata o pacote CLT faturando os 12 meses do ano (sem pausa não remunerada).',
    },
    probable: {
      pjMonthly: probableVal,
      description:
        'Empata o pacote CLT faturando 11 meses/ano (preserva 30 dias de férias sem emitir NF).',
    },
    conservative: {
      pjMonthly: conservativeVal,
      description:
        '+15% sobre a proposta provável (11 meses) como margem para risco contratual, aviso e imprevistos.',
    },
  };
}
