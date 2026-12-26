import { describe, expect, it } from 'vitest';
import { parseBrazilianAmount } from '../../extrato/cleaner';
import { valorPorExtensoBRL } from '../../pdf/valorPorExtenso';
import { calculateDecimoTerceiro } from '../decimoTerceiro';
import { calculateFeriasClt } from '../ferias';
import { calculateVacationSchedule } from '../feriasSchedule';
import { calculateInverseMonthlyGoal, calculateJurosCompostos } from '../jurosCompostos';
import { sumCurrency } from '../money';
import {
  calculateReformaTransition,
  calculateSimplesHibrido,
  SIMPLES_LEGAL_REFERENCES,
} from '../reformaTributaria';
import { calculateRescisaoClt } from '../rescisao';

describe('Auditoria de casos extremos — cálculos, arredondamento e referências', () => {
  it('reconcilia exatamente crédito potencial = aproveitável + saldo credor na Reforma Tributária (CBS/IBS separados)', () => {
    const res = calculateReformaTransition({
      monthlyRevenue: 33_333.33,
      creditablePurchases: 12_345.67,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'reducao-30',
      purchaseCreditProfile: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });

    expect(res.creditPotential2027).toBe(sumCurrency(res.creditUsable2027, res.creditSurplus2027));
    expect(res.creditPotential2033).toBe(sumCurrency(res.creditUsable2033, res.creditSurplus2033));
    expect(res.creditUsable2033).toBe(res.creditsUsed2033);

    const zero = calculateReformaTransition({
      monthlyRevenue: -100,
      creditablePurchases: -50,
      currentRegime: 'presumido-comercio',
      currentSubnationalRate: 18,
      sectorReduction: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(zero.monthlyRevenue).toBe(0);
    expect(zero.creditablePurchases).toBe(0);
    expect(zero.currentMonthlyTax).toBe(0);
    expect(zero.tax2027Monthly).toBe(0);
    expect(zero.tax2033Monthly).toBe(0);
  });

  it('valida EC nº 132/2023 e demais fontes oficiais em SIMPLES_LEGAL_REFERENCES', () => {
    const urls = SIMPLES_LEGAL_REFERENCES.map((r) => r.url);
    expect(urls).toContain('https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm');
    expect(urls).toContain('https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm');
    expect(urls).toContain('https://www.planalto.gov.br/ccivil_03/leis/LCP/Lcp227.htm');
    expect(urls).toContain('https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm');
    expect(
      SIMPLES_LEGAL_REFERENCES.some((r) =>
        r.norm.includes('Comunicado Conjunto RFB e CGIBS'),
      ),
    ).toBe(true);
    expect(
      SIMPLES_LEGAL_REFERENCES.some((r) => r.norm.includes('ADIs 8.053 e 8.071')),
    ).toBe(true);
  });

  it('exige RBAA para empresa ativa em 2033 (pendente-informacao) e marca depende-regulamentacao com dados completos', () => {
    const missingRbaa = calculateSimplesHibrido({
      monthlyRevenue: 50_000,
      anexo: 'anexo3',
      creditablePurchases: 10_000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      simplesPeriod: '2033',
      paYear: 2033,
      paMonth: 3,
      rbt12Mode: 'manual',
      rbt12Manual: 600_000,
      rbaManual: 150_000,
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(missingRbaa.requiresRbaaConfirmation).toBe(true);
    expect(missingRbaa.simulationStatus).toBe('pendente-informacao');
    expect(missingRbaa.recommended).toBe('INDETERMINADO');
    expect(missingRbaa.isConclusive).toBe(false);

    const complete2033 = calculateSimplesHibrido({
      monthlyRevenue: 50_000,
      anexo: 'anexo3',
      creditablePurchases: 10_000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      simplesPeriod: '2033',
      paYear: 2033,
      paMonth: 3,
      rbt12Mode: 'manual',
      rbt12Manual: 600_000,
      rbaManual: 150_000,
      rbaaConfirmedNoExcess: true,
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(complete2033.requiresRbaaConfirmation).toBe(false);
    expect(complete2033.simulationStatus).toBe('depende-regulamentacao');
    expect(complete2033.recommended).toBe('INDETERMINADO');
    expect(complete2033.isConclusive).toBe(false);
  });

  it('calculateVacationSchedule rejeita datas inexistentes e trata ano bissexto (29/02)', () => {
    expect(calculateVacationSchedule('2026-02-31')).toBeNull();
    expect(calculateVacationSchedule('2025-02-29')).toBeNull();

    const leap = calculateVacationSchedule('2024-02-29', '2025-03-10', '2025-03-01');
    expect(leap).not.toBeNull();
    expect(leap!.acquisitiveStart).toBe('29/02/2024');
    expect(leap!.acquisitiveEnd).toBe('27/02/2025');
    expect(leap!.concessiveStart).toBe('28/02/2025');
    expect(leap!.concessiveEnd).toBe('27/02/2026');
    expect(leap!.paymentDeadline).toBe('08/03/2025');
    expect(leap!.isPastConcessiveLimit).toBe(false);
  });

  it('jurosCompostos protege contra NaN, Infinity e valores negativos sem gerar NaN', () => {
    const res = calculateJurosCompostos({
      initialAmount: Number.NaN,
      monthlyContribution: -500,
      interestRate: Number.POSITIVE_INFINITY,
      ratePeriod: 'anual',
      duration: Number.NaN,
      durationUnit: 'anos',
      applyFixedIncomeIr: true,
      annualInflationRate: Number.NaN,
    });
    expect(Number.isFinite(res.finalAmount)).toBe(true);
    expect(res.finalAmount).toBe(0);
    expect(res.realFinalAmount).toBe(0);

    const inv = calculateInverseMonthlyGoal({
      targetAmount: Number.NaN,
      initialAmount: -100,
      interestRate: Number.NaN,
      ratePeriod: 'anual',
      duration: 0,
      durationUnit: 'meses',
    });
    expect(inv.requiredMonthly).toBe(0);
    expect(inv.alreadyReachedByInitial).toBe(true);
  });

  it('confirma casos extremos de Férias, 13º, Rescisão, parseBrazilianAmount e valorPorExtensoBRL', () => {
    const feriasZero = calculateFeriasClt({
      grossSalary: 0,
      vacationDays: 30,
      sellTenDays: false,
      advanceFirstThirteenth: false,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(feriasZero.netTotal).toBe(0);

    const decimoZero = calculateDecimoTerceiro({
      grossSalary: 0,
      monthsWorked: 12,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(decimoZero.totalNet).toBe(0);

    const rescInvalida = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2026-02-31',
      dismissalDate: '2026-05-01',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(rescInvalida.isValidDates).toBe(false);

    expect(parseBrazilianAmount('1.234,56')).toBe(1234.56);
    expect(parseBrazilianAmount('1,234.56')).toBe(1234.56);
    expect(parseBrazilianAmount('(250,00)')).toBe(-250);
    expect(parseBrazilianAmount('250,00 D')).toBe(-250);
    expect(parseBrazilianAmount('0,00')).toBe(0);
    expect(parseBrazilianAmount('')).toBeNull();

    expect(valorPorExtensoBRL(0)).toBe('zero reais');
    expect(valorPorExtensoBRL(-10)).toBe('zero reais');
    expect(valorPorExtensoBRL(1_000_000)).toBe('um milhão de reais');
    expect(valorPorExtensoBRL(1.01)).toBe('um real e um centavo');
  });
});
