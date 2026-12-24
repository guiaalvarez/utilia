import { describe, expect, it } from 'vitest';
import {
  calculateNetSalary,
  calculateProgressiveInss,
  compareCltVsPj,
  findPjBreakEvenMonthly,
} from '../calculators';

describe('CLT vs PJ & Salário Líquido — Cenários Tributários 2026', () => {
  describe('calculateProgressiveInss', () => {
    it('handles zero, minimum wage, mid-range, and strictly caps at INSS ceiling', () => {
      expect(calculateProgressiveInss(0).total).toBe(0);
      expect(calculateProgressiveInss(1621).total).toBe(121.57);
      const atCeiling = calculateProgressiveInss(8475.55).total;
      const aboveCeiling = calculateProgressiveInss(25000).total;
      expect(atCeiling).toBeCloseTo(988.1, 1);
      expect(aboveCeiling).toBe(atCeiling);
    });
  });

  describe('calculateNetSalary', () => {
    it('applies full IRRF exemption up to R$ 5.000 under 2026 rule, and taxes without it', () => {
      const with2026 = calculateNetSalary(5000, 0, 0, true);
      expect(with2026.irrf).toBe(0);
      expect(with2026.irrf2026Reduction).toBeGreaterThan(0);

      const without2026 = calculateNetSalary(5000, 0, 0, false);
      expect(without2026.irrf).toBeGreaterThan(0);
      expect(without2026.irrf2026Reduction).toBe(0);
    });

    it('applies gradual IRRF 2026 reduction between R$ 5.000,01 and R$ 7.350,00 and none above R$ 7.350', () => {
      const mid = calculateNetSalary(6000, 0, 0, true);
      expect(mid.irrf2026Reduction).toBeGreaterThan(0);
      expect(mid.irrf).toBeGreaterThanOrEqual(0);
      expect(mid.irrf).toBeLessThan(mid.irrfBeforeReduction);

      const high = calculateNetSalary(7400, 0, 0, true);
      expect(high.irrf2026Reduction).toBe(0);
      expect(high.irrf).toBe(high.irrfBeforeReduction);
    });

    it('chooses Legal deduction over Simplificado when INSS + dependents exceed R$ 607,20', () => {
      const lowSalary = calculateNetSalary(3000, 0, 0, false);
      expect(lowSalary.irrfDeductionMethod).toBe('Simplificado');

      const withDeps = calculateNetSalary(8000, 2, 0, false);
      expect(withDeps.irrfDeductionMethod).toBe('Legal');
      expect(withDeps.irrfDeductionAmount).toBeGreaterThan(607.2);
    });

    it('never produces negative netSalary even if otherDiscounts exceed gross', () => {
      const res = calculateNetSalary(2000, 0, 5000, true);
      expect(res.netSalary).toBe(0);
    });
  });

  describe('compareCltVsPj', () => {
    it('flags MEI limit exceeded when annual revenue > R$ 81.000 and waives accounting cost', () => {
      const res = compareCltVsPj({
        cltGross: 5000,
        cltBenefits: 800,
        cltDependents: 0,
        includeFgts: true,
        pjGross: 8000,
        pjRegime: 'mei',
        pjAccountingCost: 300,
        pjOtherCosts: 400,
        pjBilledMonthsPerYear: 12,
        applyIr2026Exemption: true,
      });
      expect(res.pj.meiLimitExceeded).toBe(true);
      expect(res.pj.accountingCost).toBe(0);
      expect(res.pj.taxAmount).toBe(86.05);
    });

    it('computes Fator R with 28% pro-labore and caps pro-labore INSS at ceiling for high PJ revenue', () => {
      const res = compareCltVsPj({
        cltGross: 20000,
        cltBenefits: 2000,
        cltDependents: 0,
        includeFgts: true,
        pjGross: 40000,
        pjRegime: 'simples-fator-r',
        pjAccountingCost: 450,
        pjOtherCosts: 1200,
        pjBilledMonthsPerYear: 11,
        applyIr2026Exemption: true,
      });
      expect(res.pj.proLabore).toBe(11200);
      // 11% of INSS ceiling 2026 (8475.55) = 932.31
      expect(res.pj.inssProLabore).toBe(932.31);
      expect(res.pj.totalAnnualNet).toBeGreaterThan(0);
    });

    it('handles zero or very low PJ revenue safely without NaN or negative values', () => {
      const res = compareCltVsPj({
        cltGross: 0,
        cltBenefits: 0,
        cltDependents: 0,
        includeFgts: false,
        pjGross: 200,
        pjRegime: 'simples-anexo-3',
        pjAccountingCost: 350,
        pjOtherCosts: 500,
        pjBilledMonthsPerYear: 11,
        applyIr2026Exemption: true,
      });
      expect(Number.isNaN(res.pj.monthlyNet)).toBe(false);
      expect(res.pj.monthlyNet).toBe(0);
      expect(res.pj.totalAnnualNet).toBe(0);
    });

    it('finds accurate PJ break-even monthly billing matching CLT equivalent', () => {
      const input = {
        cltGross: 8000,
        cltBenefits: 1400,
        cltDependents: 0,
        includeFgts: true,
        pjGross: 10000,
        pjRegime: 'simples-fator-r' as const,
        pjAccountingCost: 250,
        pjOtherCosts: 600,
        pjBilledMonthsPerYear: 11,
        applyIr2026Exemption: true,
      };
      const breakEven = findPjBreakEvenMonthly(input);
      expect(breakEven).toBeGreaterThan(8000);
      const check = compareCltVsPj({ ...input, pjGross: breakEven });
      expect(Math.abs(check.monthlyDiff)).toBeLessThan(60);
    });

    it('reconciles default PJ annual net to the exact cent across 11 billed months + 12 months of fixed costs', () => {
      // Cenário padrão da página CLT vs PJ:
      // PJ R$ 12.500 (11 meses = R$ 137.500), Simples Fator R (6% = R$ 750/mês),
      // pró-labore 28% (R$ 3.500 -> INSS 11% = R$ 385/mês, IRRF R$ 0 em 2026),
      // custos fixos nos 12 meses: contabilidade R$ 250 + saúde R$ 500 + outros R$ 100 = R$ 850/mês (R$ 10.200/ano)
      const res = compareCltVsPj({
        cltGross: 8000,
        cltBenefits: 1400,
        cltDependents: 0,
        includeFgts: true,
        pjGross: 12500,
        pjRegime: 'simples-fator-r',
        pjAccountingCost: 250,
        pjHealthPlan: 500,
        pjPrivatePension: 300,
        pjOtherCosts: 100,
        pjIncludeVacation13thProvision: true,
        pjBilledMonthsPerYear: 11,
        applyIr2026Exemption: true,
      });

      expect(res.pj.fixedMonthlyCosts).toBe(850);
      expect(res.pj.monthlyNet).toBe(10515);
      expect(res.pj.annualGrossBilled).toBe(137500);
      expect(res.pj.annualBilledNetSubtotal).toBe(115665); // 11 × 10.515
      expect(res.pj.annualUnbilledFixedCosts).toBe(850); // 1 mês de férias sem receita
      expect(res.pj.annualFixedCostsTotal).toBe(10200); // 12 × 850
      // Reconciliação dupla: (11 × 10.515) - 850 === 137.500 - 11*(750+385) - 12*850 === 114.815,00
      expect(res.pj.totalAnnualNet).toBe(114815);
      expect(res.pj.monthlyEquivalentAnnualized).toBe(9567.92);

      // Soma exata da decomposição anual PJ e CLT (zero diferença de centavos)
      expect(
        Math.round(
          (res.pj.cashAnnualEquivalent +
            res.pj.wealthAnnualEquivalent +
            res.pj.vacation13thProvisionAnnual) *
            100,
        ) / 100,
      ).toBe(res.pj.totalAnnualNet);

      expect(
        Math.round(
          (res.clt.cashAnnualEquivalent +
            res.clt.wealthAnnualEquivalent +
            res.clt.indirectBenefitsAnnual) *
            100,
        ) / 100,
      ).toBe(res.clt.totalAnnualEquivalent);
    });
  });
});
