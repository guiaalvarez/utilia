import { describe, expect, it } from 'vitest';
import { analyzeExtratoInsights } from '../../extrato/financialInsights';
import { analyzeNfeBatch } from '../../nfe/nfeAnalyzer';
import { getSampleNfeInvoices } from '../../nfe/sampleNfe';
import {
  calculateNetSalary,
  calculatePjProposalScenarios,
  calculateProgressiveInss,
  compareCltVsPj,
} from '../calculators';
import { calculateDecimoTerceiro } from '../decimoTerceiro';
import { calculateFeriasClt } from '../ferias';
import { buildMarginSensitivity } from '../reformaScenarios';
import { calculateReformaTransition, calculateSimplesHibrido } from '../reformaTributaria';
import { calculateRescisaoClt, compareRescisaoDates } from '../rescisao';

/**
 * Oráculo independente de INSS 2026 (Portaria Interministerial MPS/MF nº 13/2026)
 * implementado sem reutilizar funções da Utilia, usando BigInt em centavos × pontos-base.
 */
function independentOracleInss2026(grossReais: number): number {
  const grossCents = BigInt(Math.round(Math.max(0, grossReais) * 100));
  const brackets: Array<[bigint, bigint]> = [
    [162100n, 750n],
    [290284n, 900n],
    [435427n, 1200n],
    [847555n, 1400n],
  ];
  let prev = 0n;
  let scaled = 0n;
  for (const [cap, bps] of brackets) {
    if (grossCents <= prev) break;
    const slice = (grossCents < cap ? grossCents : cap) - prev;
    scaled += slice * bps;
    prev = cap;
  }
  return Number(scaled / 10000n) / 100;
}

/**
 * Oráculo independente de IRRF 2026 (Tabela progressiva + Art. 3º-A Lei 9.250/95 — Lei 15.270/2025).
 */
function independentOracleIrrf2026(grossReais: number, dependents = 0): number {
  const inss = independentOracleInss2026(grossReais);
  const legalDed = Math.round((inss + dependents * 189.59) * 100) / 100;
  const ded = Math.max(legalDed, 607.2);
  const base = Math.max(0, Math.round((grossReais - ded) * 100) / 100);

  let raw = 0;
  if (base <= 2428.8) raw = 0;
  else if (base <= 2826.65) raw = base * 0.075 - 182.16;
  else if (base <= 3751.05) raw = base * 0.15 - 394.16;
  else if (base <= 4664.68) raw = base * 0.225 - 675.49;
  else raw = base * 0.275 - 908.73;

  raw = Math.max(0, Math.round(raw * 100) / 100);

  let red = 0;
  if (grossReais <= 5000) {
    red = Math.min(raw, 312.89);
  } else if (grossReais <= 7350) {
    red = Math.min(raw, 312.89, Math.max(0, 978.62 - 0.133145 * grossReais));
  }
  red = Math.round(red * 100) / 100;
  return Math.max(0, Math.round((raw - red) * 100) / 100);
}

describe('Auditoria Matemática Independente — Trabalhista & CLT vs PJ', () => {
  it('matches independent BigInt oracle across 18 salaries and exact 2026 INSS/IRRF boundaries', () => {
    const testSalaries = [
      0, 1620.99, 1621.0, 1621.01, 2428.8, 2902.83, 2902.84, 2902.85,
      3036.0, 4354.26, 4354.27, 4354.28, 5000.0, 5000.01, 6000.0,
      7349.99, 7350.0, 7350.01, 8475.54, 8475.55, 8475.56, 15000.0,
    ];

    for (const s of testSalaries) {
      const code = calculateNetSalary(s, 0, 0, true, 2026);
      expect(code.inss).toBe(independentOracleInss2026(s));
      expect(code.irrf).toBe(independentOracleIrrf2026(s, 0));
    }

    // Também valida com 2 dependentes
    for (const s of [4500, 6200, 10000]) {
      const code = calculateNetSalary(s, 2, 0, true, 2026);
      expect(code.inss).toBe(independentOracleInss2026(s));
      expect(code.irrf).toBe(independentOracleIrrf2026(s, 2));
    }
  });

  it('FIX #1 (CRÍTICO): preserves full 12/12 vacation period completed during indemnified notice projection', () => {
    // Admissão 10/01/2025, demissão 08/01/2026 + aviso indenizado 30d (projeção até 07/02/2026).
    // Comportamento original: apagava os 12/12 completados em 09/01/2026 e pagava só 1/12 (R$ 666,67).
    // Comportamento corrigido: paga 12/12 + 1/3 (R$ 8.000,00) + 1/12 + 1/3 (R$ 666,67) = R$ 8.666,67.
    const res = calculateRescisaoClt({
      grossSalary: 6000,
      admissionDate: '2025-01-10',
      dismissalDate: '2026-01-08',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.projectedCompletedVacationPeriods).toBe(1);
    expect(res.proportionalVacationMonths).toBe(1);

    const completedVac = res.items.find((i) => i.label.includes('projeção do aviso (12/12)'));
    const completedThird = res.items.find((i) => i.label.includes('férias da projeção'));
    const propVac = res.items.find((i) => i.label === 'Férias proporcionais');

    expect(completedVac?.amount).toBe(6000);
    expect(completedThird?.amount).toBe(2000);
    expect(propVac?.amount).toBe(500);
  });

  it('FIX #2 (CRÍTICO): applies 10% IRRF over TOTAL monthly dividends > R$ 50.000 in 2026 (Lei 15.270/2025 Art. 6º-A) and 0% in 2025', () => {
    const highPj2026 = compareCltVsPj({
      cltGross: 30000,
      cltBenefits: 2000,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 80000,
      pjRegime: 'simples-anexo-3',
      pjAccountingCost: 500,
      pjOtherCosts: 500,
      pjBilledMonthsPerYear: 12,
      applyIr2026Exemption: true,
      taxYear: 2026,
    });

    // RBT12 = 960.000 (Faixa 4 Anexo III): DAS = (960000*0.16 - 35640)/12 = 9.830,00
    // Lucro distribuível = 80.000 - 9.830 - 1.621 (pró-labore) - 1.000 (custos) = 67.549,00 (> 50.000)
    // IRRF 10% sobre o TOTAL = 6.754,90
    expect(highPj2026.pj.distributableProfitMonthly).toBe(67549);
    expect(highPj2026.pj.dividendIrrfApplied).toBe(true);
    expect(highPj2026.pj.dividendIrrf).toBe(6754.9);

    // Em 2025 não existia tributação de dividendos
    const highPj2025 = compareCltVsPj({
      cltGross: 30000,
      cltBenefits: 2000,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 80000,
      pjRegime: 'simples-anexo-3',
      pjAccountingCost: 500,
      pjOtherCosts: 500,
      pjBilledMonthsPerYear: 12,
      applyIr2026Exemption: false,
      taxYear: 2025,
    });
    expect(highPj2025.pj.dividendIrrfApplied).toBe(false);
    expect(highPj2025.pj.dividendIrrf).toBe(0);

    // Abaixo de R$ 50.000/mês de lucro distribuível em 2026: isento
    const midPj2026 = compareCltVsPj({
      cltGross: 15000,
      cltBenefits: 1000,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 30000,
      pjRegime: 'simples-anexo-3',
      pjAccountingCost: 500,
      pjOtherCosts: 500,
      pjBilledMonthsPerYear: 12,
      applyIr2026Exemption: true,
      taxYear: 2026,
    });
    expect(midPj2026.pj.dividendIrrfApplied).toBe(false);
    expect(midPj2026.pj.dividendIrrf).toBe(0);
  });

  it('FIX #3 (CRÍTICO) & #8 (ALTO): includes 20% CPP patronal in Lucro Presumido and exact net 1/3 vacation in CLT vs PJ', () => {
    const res = compareCltVsPj({
      cltGross: 10000,
      cltBenefits: 1000,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 15000,
      pjRegime: 'lucro-presumido',
      pjAccountingCost: 350,
      pjOtherCosts: 200,
      pjBilledMonthsPerYear: 12,
      applyIr2026Exemption: true,
      taxYear: 2026,
    });

    // CPP patronal = 20% de R$ 1.621,00 = R$ 324,20 (Lei 8.212/91 Art. 22, III)
    expect(res.pj.cppProLabore).toBe(324.2);
    // Líquido PJ mensal = 15.000 - 2.149,50 - 178,31 - 324,20 - 550 = 11.797,99
    expect(res.pj.monthlyNet).toBe(11797.99);

    // CLT 1/3 férias líquido real (R$ 10.000 -> férias R$ 13.333,33; já no teto INSS, IRRF marginal 27,5%)
    // Ganho líquido real = 3.333,33 - 916,66 = 2.416,67 -> / 12 = 201,39 (antes dava 236,11 hardcoded)
    expect(res.clt.monthlyVacationBonusProportional).toBe(201.39);
  });

  it('FIX #7 (ALTO): counts proportional vacation months by exact calendar anniversary (leap year & 14 vs 15 days)', () => {
    // 10/01/2024 a 23/08/2024 = 7 meses completos (até 09/08) + 14 dias (10/08..23/08) -> 7/12 (Art. 146 CLT)
    const days14 = calculateRescisaoClt({
      grossSalary: 4800,
      admissionDate: '2024-01-10',
      dismissalDate: '2024-08-23',
      reason: 'pedido-demissao',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: false,
    });
    expect(days14.proportionalVacationMonths).toBe(7);

    // 10/01/2024 a 24/08/2024 = 7 meses completos + 15 dias -> 8/12
    const days15 = calculateRescisaoClt({
      grossSalary: 4800,
      admissionDate: '2024-01-10',
      dismissalDate: '2024-08-24',
      reason: 'pedido-demissao',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: false,
    });
    expect(days15.proportionalVacationMonths).toBe(8);
  });

  it('FIX #9 (ALTO): supports rescisao-indireta (Art. 483 CLT) and double vacation exempt from INSS/IRRF (Art. 137 CLT)', () => {
    const indireta = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2024-01-10',
      dismissalDate: '2026-06-15',
      reason: 'rescisao-indireta',
      noticeType: 'trabalhado', // Mesmo se vier 'trabalhado', rescisão indireta indeniza aviso
      expiredVacationsCount: 0,
      expiredVacationsDoubleCount: 1,
      fgtsBalance: 10000,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(indireta.fgtsPenaltyRate).toBe(40);
    expect(indireta.hasUnemploymentInsurance).toBe(true);
    expect(indireta.items.some((i) => i.label === 'Aviso prévio indenizado')).toBe(true);
    const doubleVac = indireta.items.find((i) => i.label.includes('Férias vencidas em dobro'));
    expect(doubleVac?.amount).toBe(10000);

    // Férias em dobro na calculadora de férias: dobra + 1/3 não aumentam INSS nem IRRF
    const simpleFerias = calculateFeriasClt({
      grossSalary: 6000,
      vacationDays: 30,
      sellTenDays: false,
      advanceFirstThirteenth: false,
      isDoubleVacation: false,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    const doubleFerias = calculateFeriasClt({
      grossSalary: 6000,
      vacationDays: 30,
      sellTenDays: false,
      advanceFirstThirteenth: false,
      isDoubleVacation: true,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(doubleFerias.inss).toBe(simpleFerias.inss);
    expect(doubleFerias.irrf).toBe(simpleFerias.irrf);
    expect(doubleFerias.doubleVacationPenalty).toBe(6000);
    expect(doubleFerias.doubleVacationOneThird).toBe(2000);
    expect(doubleFerias.netTotal).toBe(Math.round((simpleFerias.netTotal + 8000) * 100) / 100);
  });

  it('handles 13th salary edge cases, leap years and negative/invalid numeric inputs safely', () => {
    const dec = calculateDecimoTerceiro({
      grossSalary: 5000,
      monthsWorked: 12,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
      taxYear: 2026,
    });
    expect(dec.irrf).toBe(0); // Art. 3º-A §3º da Lei 9.250/95 (Lei 15.270/2025)
    expect(dec.inss).toBe(independentOracleInss2026(5000));

    expect(calculateProgressiveInss(-500).total).toBe(0);
    expect(calculateProgressiveInss(Number.NaN).total).toBe(0);
    expect(calculateNetSalary(-1000).netSalary).toBe(0);

    // Fevereiro bissexto (29/02/2024): mês inteiro = salário integral
    const leapFeb = calculateRescisaoClt({
      grossSalary: 3000,
      admissionDate: '2023-01-01',
      dismissalDate: '2024-02-29',
      reason: 'pedido-demissao',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: false,
    });
    const saldo = leapFeb.items.find((i) => i.label === 'Saldo de salário');
    expect(saldo?.amount).toBe(3000);
  });
});

describe('Auditoria Matemática Independente — Reforma Tributária (EC 132, LC 214, LC 227, ADIs 8.053/8.071)', () => {
  it('FIX #5 (CRÍTICO): reflects 01/03/2027 deferral with weighted 2027 annual total (2m legacy + 10m CBS/IBS) and explicit base por fora', () => {
    const res = calculateReformaTransition({
      monthlyRevenue: 50000,
      creditablePurchases: 10000,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });

    // Atual: 3,65% PIS/COFINS (1.825) + 5% ISS (2.500) = 4.325/mês
    expect(res.currentMonthlyTax).toBe(4325);
    // A partir de 01/03/2027: ISS 2.500 + CBS 10,4%*(50k-10k)=4.160 + IBS 0,1%*(50k-10k)=40 = 6.700/mês
    expect(res.tax2027Monthly).toBe(6700);
    // Ano 2027 real ponderado: 2 * 4.325 + 10 * 6.700 = 8.650 + 67.000 = 75.650 (e não 80.400!)
    expect(res.annualTax2027Weighted).toBe(75650);
    expect(res.diff2027AnnualWeighted).toBe(23750);
    expect(res.rateClassification.effectiveStartDate2027).toBe('01/03/2027');

    // Base líquida "por fora" (Art. 12 §2º LC 214/2025): 50.000 - 4.325 = 45.675
    // 2033 por fora = CBS 10,5%*(45.675) - 10,5%*(10.000) + IBS 16%*(45.675) - 16%*(10.000)
    // = (4.795,88 - 1.050) + (7.308,00 - 1.600) = 3.745,88 + 5.708,00 = 9.453,88
    expect(res.netRevenueExLegacyTaxes).toBe(45675);
    expect(res.tax2033PorForaMonthly).toBe(9453.88);
  });

  it('FIX #6 (ALTO): uses exact LC 123/2006 6th-bracket consumption shares when ICMS/ISS is outside DAS (ano seguinte or > R$ 4,32M)', () => {
    const anexo3F6 = calculateSimplesHibrido({
      monthlyRevenue: 350000, // RBT12 = 4.200.000 (6ª faixa -> efeito do sublimite no ano seguinte)
      anexo: 'anexo3',
      creditablePurchases: 50000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      pricingMode: 'manter-margem',
      analysisHorizon: 'ano-seguinte',
      externalSubnationalRate: 0,
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(anexo3F6.sublimitExceeded).toBe(true);
    expect(anexo3F6.externalSubnationalAppliesNow).toBe(true);
    // Anexo III Faixa 6: PIS 3,47% + COFINS 16,03% = 19,50% (ISS fora do DAS!)
    expect(anexo3F6.dasConsumptionSharePercent).toBe(19.5);
    expect(anexo3F6.porDentroClientCredit).toBe(11992.5);

    const anexo1F6 = calculateSimplesHibrido({
      monthlyRevenue: 350000,
      anexo: 'anexo1',
      creditablePurchases: 100000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      pricingMode: 'manter-margem',
      analysisHorizon: 'ano-seguinte',
      externalSubnationalRate: 0,
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    // Anexo I Faixa 6: PIS 6,13% + COFINS 28,27% = 34,40% (ICMS fora do DAS!)
    expect(anexo1F6.dasConsumptionSharePercent).toBe(34.4);

    const anexo5F6 = calculateSimplesHibrido({
      monthlyRevenue: 350000,
      anexo: 'anexo5',
      creditablePurchases: 50000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      pricingMode: 'manter-margem',
      analysisHorizon: 'ano-seguinte',
      externalSubnationalRate: 0,
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    // Anexo V Faixa 6: PIS 3,56% + COFINS 16,44% = 20,00% (ISS fora do DAS!)
    expect(anexo5F6.dasConsumptionSharePercent).toBe(20);
  });

  it('FIX #4 (CRÍTICO): preserves exact company net margin in Simples Híbrido manter-margem even with excess credit / aliquota-zero', () => {
    const res = calculateSimplesHibrido({
      monthlyRevenue: 30000,
      anexo: 'anexo1',
      creditablePurchases: 15000,
      clientType: 'b2b',
      sectorReduction: 'aliquota-zero',
      purchaseCreditProfile: 'padrao',
      pricingMode: 'manter-margem',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });

    // Comportamento original: hibridoCompanyNet caía para 24.330,00 (-3.975,00 abaixo de 28.305,00!)
    // Comportamento corrigido: preserva exatamente porDentroCompanyNet (28.305,00) com tolerância de centavos
    expect(Math.abs(res.hibridoCompanyNet - res.porDentroCompanyNet)).toBeLessThanOrEqual(0.05);
    expect(res.hibridoCreditSurplus).toBe(3975);
  });

  it('keeps margin sensitivity ordered and exact when purchases exceed 100% of revenue', () => {
    const rows = buildMarginSensitivity({
      monthlyRevenue: 50000,
      creditablePurchases: 60000, // 120%
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(rows.map((r) => r.purchaseRatioPercent)).toEqual([105, 120, 135]);
    expect(rows[1].purchasesAmount).toBe(60000);
    expect(rows[1].label).toContain('saldo credor');
  });

  it('reconciles PJ conservative (+15%) proposal exactly with probable proposal and deducts PJ health plan', () => {
    const input = {
      cltGross: 8000,
      cltBenefits: 1000,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 12000,
      pjRegime: 'simples-fator-r' as const,
      pjAccountingCost: 300,
      pjHealthPlan: 500,
      pjOtherCosts: 200,
      pjBilledMonthsPerYear: 11,
      applyIr2026Exemption: true,
      taxYear: 2026,
    };
    const withoutHealth = compareCltVsPj({ ...input, pjHealthPlan: 0 });
    const withHealth = compareCltVsPj(input);
    expect(withHealth.pj.healthPlanCost).toBe(500);
    expect(withoutHealth.pj.monthlyNet - withHealth.pj.monthlyNet).toBe(500);

    const scenarios = calculatePjProposalScenarios(input);
    expect(scenarios.conservative.pjMonthly).toBe(
      Math.round(scenarios.probable.pjMonthly * 1.15 * 100) / 100,
    );
  });

  it('requires >= 2 occurrences to confirm recurring subscriptions and demonstrates CBS/IBS + audit alert on sample NF-e', () => {
    const insights = analyzeExtratoInsights([
      {
        id: 'tx-1',
        date: '10/12/2026',
        isoDate: '2026-12-10',
        description: 'Netflix Brasil',
        rawDescription: 'NETFLIX',
        amount: -39.9,
        type: 'Saída',
        category: 'Assinaturas',
        sourceFile: 'ext.ofx',
      },
    ]);
    expect(insights.recurringItems).toHaveLength(1);
    expect(insights.recurringItems[0].isConfirmedRecurring).toBe(false);
    expect(insights.estimatedAnnualSubscriptions).toBe(0);

    const sampleNfe = getSampleNfeInvoices();
    expect(sampleNfe.reduce((a, n) => a + n.valorCbs + n.valorIbs, 0)).toBeGreaterThan(0);
    const analysis = analyzeNfeBatch(sampleNfe);
    expect(analysis.issues.length).toBeGreaterThanOrEqual(1);

    const decComparison = compareRescisaoDates({
      grossSalary: 5200,
      admissionDate: '2023-03-10',
      dismissalDate: '2026-12-22',
      reason: 'sem-justa-causa',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(decComparison[1].note).toContain('Virada de ano');
  });
});
