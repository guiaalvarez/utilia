import { describe, expect, it } from 'vitest';
import {
  calculateNetSalary,
  calculateProgressiveInss,
  compareCltVsPj,
} from '../calculators';
import { calculateDecimoTerceiro } from '../decimoTerceiro';
import { calculateFeriasClt } from '../ferias';
import {
  fromCents,
  mulCentsByBpsExact,
  mulCurrency,
  roundCurrency,
  subCurrency,
  sumCurrency,
  toCents,
  truncateBpsScaledToReais,
  truncateCurrency,
} from '../money';
import { calculateRescisaoClt, calculateSeguroDesemprego } from '../rescisao';
import {
  getTaxYearConfig,
  resolveTaxYearConfig,
  TAX_CONFIG_2025,
  TAX_CONFIG_2026,
} from '../taxConfigs';

describe('Precisão Monetária (money.ts) — Nível 1 Unitário', () => {
  it('eliminates IEEE-754 floating-point drift on additions, subtractions and rounding', () => {
    expect(sumCurrency(0.1, 0.2)).toBe(0.3);
    expect(subCurrency(10.0, 9.99)).toBe(0.01);
    expect(toCents(19.99)).toBe(1999);
    expect(fromCents(1999)).toBe(19.99);
    expect(roundCurrency(1.005)).toBe(1.01);
    expect(roundCurrency(2.675)).toBe(2.68);
    expect(truncateCurrency(121.575)).toBe(121.57);
    expect(truncateCurrency(113.85)).toBe(113.85);
    expect(mulCurrency(1000, 0.08)).toBe(80);
  });

  it('computes exact integer scaled INSS without premature per-bracket rounding', () => {
    // Teto 2026: soma exata das 4 faixas = 988.0914 -> truncado = R$ 988,09 (oficial eSocial)
    const scaled2026 =
      mulCentsByBpsExact(162100, 750) +
      mulCentsByBpsExact(290284 - 162100, 900) +
      mulCentsByBpsExact(435427 - 290284, 1200) +
      mulCentsByBpsExact(847555 - 435427, 1400);
    expect(scaled2026).toBe(988_091_400);
    expect(truncateBpsScaledToReais(scaled2026)).toBe(988.09);

    // Teto 2025: soma exata das 4 faixas = 951.6344 -> truncado = R$ 951,63 (oficial eSocial)
    const scaled2025 =
      mulCentsByBpsExact(151800, 750) +
      mulCentsByBpsExact(279388 - 151800, 900) +
      mulCentsByBpsExact(419083 - 279388, 1200) +
      mulCentsByBpsExact(815741 - 419083, 1400);
    expect(scaled2025).toBe(951_634_400);
    expect(truncateBpsScaledToReais(scaled2025)).toBe(951.63);
  });
});

describe('Vigências Tributárias (taxConfigs.ts) & Fronteiras de Faixas — Nível 2 Limites', () => {
  it('resolves official 2025 and 2026 configs and flags fallback on out-of-range years', () => {
    const r2025 = resolveTaxYearConfig('2025-08-20');
    expect(r2025.config.year).toBe(2025);
    expect(r2025.isFallback).toBe(false);

    const r2026 = resolveTaxYearConfig('2026-12-22');
    expect(r2026.config.year).toBe(2026);
    expect(r2026.isFallback).toBe(false);

    const r2027 = resolveTaxYearConfig('2027-02-01');
    expect(r2027.config.year).toBe(2026);
    expect(r2027.requestedYear).toBe(2027);
    expect(r2027.isFallback).toBe(true);

    const r2023 = resolveTaxYearConfig(2023);
    expect(r2023.config.year).toBe(2025);
    expect(r2023.isFallback).toBe(true);
  });

  it('is strictly monotonic across every 2026 INSS bracket boundary and hits exact official ceiling R$ 988,09', () => {
    const boundaries = [
      1620.99,
      1621.0,
      1621.01,
      2902.83,
      2902.84,
      2902.85,
      4354.26,
      4354.27,
      4354.28,
      8475.54,
      8475.55,
      8475.56,
    ];

    let prev = 0;
    for (const gross of boundaries) {
      const { total } = calculateProgressiveInss(gross, 2026);
      expect(total).toBeGreaterThanOrEqual(prev);
      prev = total;
    }

    expect(calculateProgressiveInss(1621.0, 2026).total).toBe(121.57);
    expect(calculateProgressiveInss(2902.84, 2026).total).toBe(236.94);
    expect(calculateProgressiveInss(4354.27, 2026).total).toBe(411.11);
    expect(calculateProgressiveInss(8475.55, 2026).total).toBe(TAX_CONFIG_2026.inssMaxContribution);
    expect(calculateProgressiveInss(8475.55, 2026).total).toBe(988.09);
    expect(calculateProgressiveInss(8475.56, 2026).total).toBe(988.09);
  });

  it('hits exact official 2025 INSS boundaries and ceiling R$ 951,63', () => {
    expect(calculateProgressiveInss(1518.0, 2025).total).toBe(113.85);
    expect(calculateProgressiveInss(2793.88, 2025).total).toBe(228.67);
    expect(calculateProgressiveInss(4190.83, 2025).total).toBe(396.31);
    expect(calculateProgressiveInss(8157.41, 2025).total).toBe(TAX_CONFIG_2025.inssMaxContribution);
    expect(calculateProgressiveInss(8157.41, 2025).total).toBe(951.63);
    expect(calculateProgressiveInss(15000.0, 2025).total).toBe(951.63);
  });

  it('respects exact IRRF 2026 Lei 15.270/2025 boundary at R$ 5.000,00 and R$ 7.350,00', () => {
    const at5000 = calculateNetSalary(5000.0, 0, 0, true, 2026);
    expect(at5000.irrf).toBe(0);

    const above5000 = calculateNetSalary(5000.01, 0, 0, true, 2026);
    expect(above5000.irrf2026Reduction).toBeGreaterThan(0);
    expect(above5000.irrf).toBeGreaterThanOrEqual(0);
    expect(above5000.irrf).toBeLessThan(above5000.irrfBeforeReduction);

    const at7350 = calculateNetSalary(7350.0, 0, 0, true, 2026);
    expect(at7350.irrf2026Reduction).toBeCloseTo(0, 1);

    const above7350 = calculateNetSalary(7350.01, 0, 0, true, 2026);
    expect(above7350.irrf2026Reduction).toBe(0);
    expect(above7350.irrf).toBe(above7350.irrfBeforeReduction);
  });

  it('automatically applies 2025 historical tables in Rescisão CLT when dismissalDate is in 2025', () => {
    const rescisao2025 = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2023-01-10',
      dismissalDate: '2025-10-31',
      reason: 'sem-justa-causa',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 10000,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    const rescisao2026 = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2024-01-10',
      dismissalDate: '2026-10-31',
      reason: 'sem-justa-causa',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 10000,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(rescisao2025.appliedTaxYear).toBe(2025);
    expect(rescisao2025.taxYearFallback).toBe(false);
    expect(rescisao2026.appliedTaxYear).toBe(2026);

    // Em 2025 não existia isenção de IRRF até R$ 5.000: deve haver desconto de IRRF no saldo de R$ 5.000
    const irrf2025 = rescisao2025.items.find((i) => i.label === 'IRRF sobre saldo de salário');
    const irrf2026 = rescisao2026.items.find((i) => i.label === 'IRRF sobre saldo de salário');
    expect(irrf2025?.amount).toBe(312.89);
    expect(irrf2026).toBeUndefined();
  });

  it('applies exact 2025 vs 2026 Seguro-Desemprego floors and ceilings', () => {
    const sd2025Floor = calculateSeguroDesemprego({
      averageSalaryLast3Months: 1518,
      monthsWorked: 24,
      requestNumber: 1,
      taxYear: 2025,
    });
    expect(sd2025Floor.installmentAmount).toBe(1518);

    const sd2025Ceiling = calculateSeguroDesemprego({
      averageSalaryLast3Months: 6000,
      monthsWorked: 24,
      requestNumber: 1,
      taxYear: 2025,
    });
    expect(sd2025Ceiling.installmentAmount).toBe(2424.11);

    const sd2026Ceiling = calculateSeguroDesemprego({
      averageSalaryLast3Months: 6000,
      monthsWorked: 24,
      requestNumber: 1,
      taxYear: 2026,
    });
    expect(sd2026Ceiling.installmentAmount).toBe(2518.65);
  });
});

describe('Regressão — Casos de Referência Calculados Independentemente (Golden Cases)', () => {
  it('Caso 1: CLT 2026 R$ 3.500,00 (0 dep.) — INSS exato e isenção total IRRF 2026', () => {
    // Cálculo manual:
    // INSS = 1621*7,5% (121,575) + 1281,84*9% (115,3656) + 597,16*12% (71,6592) = 308,5998 -> 308,59
    // IRRF 2026 = 0,00 (bruto <= R$ 5.000)
    // Líquido = 3500,00 - 308,59 = 3191,41
    const res = calculateNetSalary(3500, 0, 0, true, 2026);
    expect(res.inss).toBe(308.59);
    expect(res.irrf).toBe(0);
    expect(res.netSalary).toBe(3191.41);
  });

  it('Caso 2: CLT 2026 R$ 6.000,00 (0 dep.) — faixa de redução gradual Lei 15.270/2025', () => {
    // Cálculo manual:
    // INSS = 121,575 + 115,3656 + 174,1716 + 1645,73*14% (230,4022) = 641,5144 -> 641,51
    // Dedução legal (641,51) > simplificado (607,20) => Base = 5358,49
    // IR antes redutor = 5358,49 * 27,5% (1473,58) - 908,73 = 564,85
    // Redutor 2026 = 978,62 - 0,133145 * 6000 = 179,75
    // IRRF final = 564,85 - 179,75 = 385,10
    // Líquido = 6000,00 - 641,51 - 385,10 = 4973,39
    const res = calculateNetSalary(6000, 0, 0, true, 2026);
    expect(res.inss).toBe(641.51);
    expect(res.irrfDeductionMethod).toBe('Legal');
    expect(res.irrfBase).toBe(5358.49);
    expect(res.irrfBeforeReduction).toBe(564.85);
    expect(res.irrf2026Reduction).toBe(179.75);
    expect(res.irrf).toBe(385.1);
    expect(res.netSalary).toBe(4973.39);
  });

  it('Caso 3: CLT 2026 R$ 10.000,00 (1 dep.) — teto INSS e sem redutor IRRF', () => {
    // Cálculo manual:
    // INSS = teto oficial 2026 = 988,09
    // Dedução legal = 988,09 + 189,59 = 1177,68 => Base = 8822,32
    // IRRF = 8822,32 * 27,5% (2426,14) - 908,73 = 1517,41
    // Líquido = 10000,00 - 988,09 - 1517,41 = 7494,50
    const res = calculateNetSalary(10000, 1, 0, true, 2026);
    expect(res.inss).toBe(988.09);
    expect(res.irrfBase).toBe(8822.32);
    expect(res.irrf2026Reduction).toBe(0);
    expect(res.irrf).toBe(1517.41);
    expect(res.netSalary).toBe(7494.5);
  });

  it('Caso 4: CLT 2025 histórico R$ 5.000,00 (0 dep.) — sem isenção 2026, usa desconto simplificado', () => {
    // Cálculo manual:
    // INSS 2025 = 113,85 + 114,8292 + 167,634 + 809,17*14% (113,2838) = 509,597 -> 509,59
    // Simplificado (607,20) > Legal (509,59) => Base = 4392,80
    // IRRF = 4392,80 * 22,5% (988,38) - 675,49 = 312,89
    // Líquido = 5000,00 - 509,59 - 312,89 = 4177,52
    const res = calculateNetSalary(5000, 0, 0, true, 2025);
    expect(res.taxYear).toBe(2025);
    expect(res.inss).toBe(509.59);
    expect(res.irrfDeductionMethod).toBe('Simplificado');
    expect(res.irrf2026Reduction).toBe(0);
    expect(res.irrf).toBe(312.89);
    expect(res.netSalary).toBe(4177.52);
  });

  it('Caso 5: Férias 2026 R$ 6.000,00 (20d + abono 10d isento)', () => {
    const res = calculateFeriasClt({
      grossSalary: 6000,
      vacationDays: 20,
      sellTenDays: true,
      advanceFirstThirteenth: false,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
      taxYear: 2026,
    });
    expect(res.vacationGross).toBe(4000);
    expect(res.vacationOneThird).toBe(1333.33);
    expect(res.abonoPecuniario).toBe(2000);
    expect(res.abonoOneThird).toBe(666.67);
    expect(res.totalGross).toBe(8000);
    expect(res.netTotal).toBe(subCurrency(res.totalGross, sumCurrency(res.inss, res.irrf)));
  });

  it('Caso 6: 13º Salário 2026 R$ 4.800,00 (12/12, 0 dep.)', () => {
    // INSS sobre 4800 = 121,575 + 115,3656 + 174,1716 + 445,73*14% (62,4022) = 473,5144 -> 473,51
    // IRRF 2026 = 0 (<= 5000)
    // 1ª parcela = 2400,00 | 2ª parcela = 1926,49 | Líquido total = 4326,49
    const res = calculateDecimoTerceiro({
      grossSalary: 4800,
      monthsWorked: 12,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
      taxYear: 2026,
    });
    expect(res.firstInstallment).toBe(2400);
    expect(res.inss).toBe(473.51);
    expect(res.irrf).toBe(0);
    expect(res.secondInstallment).toBe(1926.49);
    expect(res.totalNet).toBe(4326.49);
  });

  it('Caso 7: CLT vs PJ respeita DAS MEI da vigência selecionada (2025 vs 2026)', () => {
    const baseInput = {
      cltGross: 4500,
      cltBenefits: 600,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 6000,
      pjRegime: 'mei' as const,
      pjAccountingCost: 0,
      pjOtherCosts: 200,
      pjBilledMonthsPerYear: 12,
      applyIr2026Exemption: true,
    };

    const res2025 = compareCltVsPj({ ...baseInput, taxYear: 2025 });
    const res2026 = compareCltVsPj({ ...baseInput, taxYear: 2026 });

    expect(res2025.pj.taxAmount).toBe(getTaxYearConfig(2025).meiServicesDas);
    expect(res2025.pj.taxAmount).toBe(80.9);
    expect(res2026.pj.taxAmount).toBe(getTaxYearConfig(2026).meiServicesDas);
    expect(res2026.pj.taxAmount).toBe(86.05);
  });
});
