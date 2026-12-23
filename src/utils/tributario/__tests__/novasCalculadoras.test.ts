import { describe, expect, it } from 'vitest';
import { calculateDecimoTerceiro } from '../decimoTerceiro';
import { calculateFeriasClt } from '../ferias';
import { calculateJurosCompostos } from '../jurosCompostos';

describe('Calculadora de Férias CLT', () => {
  it('calcula férias de 30 dias com 1/3 constitucional e descontos', () => {
    const res = calculateFeriasClt({
      grossSalary: 4500,
      vacationDays: 30,
      sellTenDays: false,
      advanceFirstThirteenth: false,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.vacationGross).toBe(4500);
    expect(res.vacationOneThird).toBe(1500);
    expect(res.taxableBase).toBe(6000);
    expect(res.inss).toBeGreaterThan(0);
    expect(res.netTotal).toBe(Math.round((res.totalGross - res.totalDiscounts) * 100) / 100);
  });

  it('calcula venda de 10 dias (abono pecuniário) isento de INSS/IRRF', () => {
    const res = calculateFeriasClt({
      grossSalary: 6000,
      vacationDays: 30, // deve limitar para 20 dias ao vender 10
      sellTenDays: true,
      advanceFirstThirteenth: false,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.effectiveVacationDays).toBe(20);
    expect(res.soldDays).toBe(10);
    expect(res.vacationGross).toBe(4000);
    expect(res.abonoPecuniario).toBe(2000);
    expect(res.abonoOneThird).toBeCloseTo(666.67, 2);
    // Base tributável não inclui abono nem 1/3 do abono
    expect(res.taxableBase).toBeCloseTo(5333.33, 2);
  });

  it('inclui adiantamento da 1ª parcela do 13º sem tributar junto das férias', () => {
    const sem13 = calculateFeriasClt({
      grossSalary: 4000,
      vacationDays: 30,
      sellTenDays: false,
      advanceFirstThirteenth: false,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    const com13 = calculateFeriasClt({
      grossSalary: 4000,
      vacationDays: 30,
      sellTenDays: false,
      advanceFirstThirteenth: true,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(com13.thirteenthAdvance).toBe(2000);
    expect(com13.inss).toBe(sem13.inss);
    expect(com13.irrf).toBe(sem13.irrf);
    expect(com13.netTotal).toBeCloseTo(sem13.netTotal + 2000, 2);
  });
});

describe('Calculadora de 13º Salário', () => {
  it('calcula 12/12 com 1ª parcela integral (50%) e descontos concentrados na 2ª parcela', () => {
    const res = calculateDecimoTerceiro({
      grossSalary: 5000,
      monthsWorked: 12,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.totalGross).toBe(5000);
    expect(res.firstInstallment).toBe(2500);
    expect(res.irrf).toBe(0); // isento até R$ 5.000 em 2026
    expect(res.inss).toBeGreaterThan(0);
    expect(res.firstInstallment + res.secondInstallment).toBeCloseTo(res.totalNet, 2);
  });

  it('calcula 13º proporcional (6/12)', () => {
    const res = calculateDecimoTerceiro({
      grossSalary: 6000,
      monthsWorked: 6,
      averageExtras: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.totalGross).toBe(3000);
    expect(res.firstInstallment).toBe(1500);
    expect(res.totalNet).toBeLessThan(3000);
  });
});

describe('Simulador de Juros Compostos', () => {
  it('converte taxa anual em taxa mensal equivalente composta corretamente', () => {
    const res = calculateJurosCompostos({
      initialAmount: 10000,
      monthlyContribution: 0,
      interestRate: 12,
      ratePeriod: 'anual',
      duration: 1,
      durationUnit: 'anos',
    });

    // R$ 10.000 a 12% a.a. por 1 ano = exatamente R$ 11.200,00
    expect(res.finalAmount).toBeCloseTo(11200, 2);
    expect(res.totalInterest).toBeCloseTo(1200, 2);
    expect(res.totalInvested).toBe(10000);
  });

  it('acumula aportes mensais e gera evolução anual consistente', () => {
    const res = calculateJurosCompostos({
      initialAmount: 5000,
      monthlyContribution: 1000,
      interestRate: 1,
      ratePeriod: 'mensal',
      duration: 10,
      durationUnit: 'anos',
    });

    expect(res.totalMonths).toBe(120);
    expect(res.totalInvested).toBe(125000);
    expect(res.finalAmount).toBeGreaterThan(240000);
    expect(res.evolution).toHaveLength(10);
    expect(res.evolution[9].total).toBe(res.finalAmount);
    expect(res.estimatedMonthlyPassiveIncome).toBeCloseTo(res.finalAmount * 0.01, 2);
  });

  it('lida com prazo 0 ou taxa 0 sem NaN', () => {
    const res = calculateJurosCompostos({
      initialAmount: 1000,
      monthlyContribution: 200,
      interestRate: 0,
      ratePeriod: 'anual',
      duration: 12,
      durationUnit: 'meses',
    });

    expect(res.finalAmount).toBe(3400);
    expect(res.totalInterest).toBe(0);
    expect(res.interestSharePercent).toBe(0);
  });
});
