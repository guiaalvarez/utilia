import { describe, expect, it } from 'vitest';
import { calculateRescisaoClt, compareRescisaoDates } from '../rescisao';

describe('Calculadora de Rescisão CLT — Cenários Completos', () => {
  it('computes sem-justa-causa with proportional notice capped at 90 days for 25+ years', () => {
    const res = calculateRescisaoClt({
      grossSalary: 6000,
      admissionDate: '2000-01-10',
      dismissalDate: '2026-06-15',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 1,
      fgtsBalance: 100000,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(res.fullYearsWorked).toBe(26);
    expect(res.noticeDays).toBe(90); // Capped at 90 days per Lei 12.506/2011
    expect(res.fgtsPenaltyRate).toBe(40);
    expect(res.hasUnemploymentInsurance).toBe(true);
    expect(res.items.some((i) => i.label.includes('Férias vencidas'))).toBe(true);
  });

  it('computes cross-year 13th projection cleanly when dismissal is late December + indemnified notice', () => {
    const res = calculateRescisaoClt({
      grossSalary: 5200,
      admissionDate: '2023-03-10',
      dismissalDate: '2026-12-22',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    // 12/12 of 2026 + 1/12 of Jan 2027 from 39d notice projection = 13 avos
    expect(res.thirteenthMonths).toBe(13);
    expect(res.noticeDays).toBe(39);
  });

  it('pays full month salary on Feb 28 (non-leap) and 31-day month end', () => {
    const febEnd = calculateRescisaoClt({
      grossSalary: 3000,
      admissionDate: '2025-01-01',
      dismissalDate: '2026-02-28',
      reason: 'pedido-demissao',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    const saldoFeb = febEnd.items.find((i) => i.label === 'Saldo de salário');
    expect(saldoFeb?.amount).toBe(3000);

    const julEnd = calculateRescisaoClt({
      grossSalary: 3000,
      admissionDate: '2025-01-01',
      dismissalDate: '2026-07-31',
      reason: 'pedido-demissao',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    const saldoJul = julEnd.items.find((i) => i.label === 'Saldo de salário');
    expect(saldoJul?.amount).toBe(3000);
  });

  it('strips 13th, proportional vacations, and FGTS withdrawal on justa-causa, keeping expired vacations', () => {
    const res = calculateRescisaoClt({
      grossSalary: 4000,
      admissionDate: '2024-01-05',
      dismissalDate: '2026-08-15',
      reason: 'justa-causa',
      noticeType: 'trabalhado',
      expiredVacationsCount: 1,
      fgtsBalance: 10000,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(res.thirteenthMonths).toBe(0);
    expect(res.proportionalVacationMonths).toBe(0);
    expect(res.fgtsWithdrawable).toBe(0);
    expect(res.fgtsPenaltyAmount).toBe(0);
    expect(res.hasUnemploymentInsurance).toBe(false);
    expect(res.items.some((i) => i.label.includes('Férias vencidas'))).toBe(true);
  });

  it('deducts 30 days notice on pedido-demissao with nao-cumprido and clamps netRescisao >= 0', () => {
    const res = calculateRescisaoClt({
      grossSalary: 4000,
      admissionDate: '2026-08-01',
      dismissalDate: '2026-08-05',
      reason: 'pedido-demissao',
      noticeType: 'nao-cumprido',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(res.items.some((i) => i.label.includes('Desconto de aviso prévio'))).toBe(true);
    expect(res.netRescisao).toBe(0);
  });

  it('applies 50% notice, 20% FGTS penalty, and 80% FGTS withdrawal on acordo-mutuo', () => {
    const res = calculateRescisaoClt({
      grossSalary: 6000,
      admissionDate: '2024-01-10',
      dismissalDate: '2026-06-15',
      reason: 'acordo-mutuo',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 10000,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(res.fgtsPenaltyRate).toBe(20);
    expect(res.hasUnemploymentInsurance).toBe(false);
    const noticeItem = res.items.find((i) => i.label.includes('Aviso prévio'));
    // 2 full years = 36 days -> 50% of (6000/30 * 36 = 7200) = 3600
    expect(noticeItem?.amount).toBe(3600);
  });

  it('handles termino-experiencia with FGTS withdrawal and 0% penalty', () => {
    const res = calculateRescisaoClt({
      grossSalary: 3000,
      admissionDate: '2026-07-01',
      dismissalDate: '2026-09-28',
      reason: 'termino-experiencia',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 720,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(res.fgtsPenaltyRate).toBe(0);
    expect(res.fgtsWithdrawable).toBeGreaterThan(720);
    expect(res.hasUnemploymentInsurance).toBe(false);
  });

  it('handles inverted dates (dismissal before admission) safely without crashing', () => {
    const res = calculateRescisaoClt({
      grossSalary: 3500,
      admissionDate: '2026-10-10',
      dismissalDate: '2026-05-01',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(res.fullYearsWorked).toBe(0);
    expect(res.datesInverted).toBe(true);
    expect(res.netRescisao).toBeGreaterThanOrEqual(0);
  });

  it('respects alreadyReceivedYearThirteenth flag on late-December dismissal with cross-year notice', () => {
    const res = calculateRescisaoClt({
      grossSalary: 5200,
      admissionDate: '2023-03-10',
      dismissalDate: '2026-12-22',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
      alreadyReceivedYearThirteenth: true,
    });
    // 2026 already paid -> only 1/12 projected for Jan 2027
    expect(res.thirteenthMonths).toBe(1);
    expect(res.datesInverted).toBe(false);
  });

  it('keeps an explicit R$ 0,00 13th row and updates date comparisons when 13th was already received', () => {
    const base = {
      grossSalary: 4000,
      admissionDate: '2024-03-10',
      dismissalDate: '2026-06-10',
      reason: 'sem-justa-causa' as const,
      noticeType: 'trabalhado' as const,
      expiredVacationsCount: 0,
      fgtsBalance: 8000,
      dependents: 0,
      applyIr2026Exemption: true,
    };

    const with13th = calculateRescisaoClt({ ...base, alreadyReceivedYearThirteenth: false });
    const rowWith = with13th.items.find((i) => i.label.includes('13º'));
    expect(rowWith?.amount).toBeGreaterThan(0);

    const alreadyPaid = calculateRescisaoClt({ ...base, alreadyReceivedYearThirteenth: true });
    const rowPaid = alreadyPaid.items.find((i) => i.label.includes('13º'));
    expect(rowPaid).toBeDefined();
    expect(rowPaid?.label).toBe('13º salário — já recebido');
    expect(rowPaid?.amount).toBe(0);

    const cmpWith = compareRescisaoDates({ ...base, alreadyReceivedYearThirteenth: false });
    expect(cmpWith[2].note).toContain('avo de 13º');

    const cmpPaid = compareRescisaoDates({ ...base, alreadyReceivedYearThirteenth: true });
    expect(cmpPaid[2].note).toContain('13º deste ano já recebido');
    expect(cmpPaid[2].note).not.toContain('avo de 13º');
  });
});
