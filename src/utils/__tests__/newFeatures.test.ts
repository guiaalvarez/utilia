import { describe, expect, it } from 'vitest';
import { Transaction } from '../../types/transaction';
import { analyzeExtratoInsights } from '../extrato/financialInsights';
import { applyUserRulesToTransactions, createUserRule, updateUserRule } from '../extrato/userRules';
import { analyzeNfeBatch } from '../nfe/nfeAnalyzer';
import { aggregateNfeByCfop, aggregateNfeBySupplier, describeCfop } from '../nfe/nfeExporter';
import { getSampleNfeInvoices } from '../nfe/sampleNfe';
import {
  buildPixPayload,
  computeCrc16Ccitt,
  incrementReceiptNumber,
  validatePixKey,
} from '../pdf/pixPayload';
import { calculatePjProposalScenarios } from '../tributario/calculators';
import { calculateVacationSchedule } from '../tributario/feriasSchedule';
import {
  calculateInverseMonthlyGoal,
  calculateJurosCompostos,
  getFixedIncomeIrRatePercent,
} from '../tributario/jurosCompostos';
import { buildMarginSensitivity, compareRegimesForReforma } from '../tributario/reformaScenarios';
import { calculateSeguroDesemprego2026, compareRescisaoDates } from '../tributario/rescisao';

describe('XML NF-e — Resumos por Fornecedor e por CFOP', () => {
  it('agrega notas válidas por fornecedor e itens por CFOP excluindo canceladas por padrão', () => {
    const samples = getSampleNfeInvoices();
    const suppliers = aggregateNfeBySupplier(samples);
    const cfops = aggregateNfeByCfop(samples);

    expect(suppliers).toHaveLength(1);
    const totalFromSuppliers = suppliers.reduce((a, s) => a + s.valorTotal, 0);
    const totalFromValidInvoices = samples
      .filter((n) => n.statusLabel !== 'Cancelada' && n.statusLabel !== 'Denegada')
      .reduce((a, n) => a + n.valorTotal, 0);
    expect(Math.round(totalFromSuppliers * 100)).toBe(Math.round(totalFromValidInvoices * 100));

    // Quando includeCancelled = true, inclui também a nota cancelada
    const suppliersAll = aggregateNfeBySupplier(samples, true);
    expect(suppliersAll).toHaveLength(2);
    const totalAll = suppliersAll.reduce((a, s) => a + s.valorTotal, 0);
    const totalAllInvoices = samples.reduce((a, n) => a + n.valorTotal, 0);
    expect(Math.round(totalAll * 100)).toBe(Math.round(totalAllInvoices * 100));

    expect(cfops.length).toBeGreaterThan(0);
    expect(describeCfop('5102')).toContain('Venda');
    expect(describeCfop('2102')).toContain('Compra');
  });
});

describe('LimpaExtrato — Regras personalizadas do usuário', () => {
  it('aplica regras sem diferenciar acentos/maiúsculas e contabiliza alterações', () => {
    const rules = createUserRule([], 'Joao Silva', 'Moradia e Contas');
    const txs: Transaction[] = [
      {
        id: '1',
        date: '10/12/2026',
        isoDate: '2026-12-10',
        description: 'Pix Enviado — João Silva',
        rawDescription: 'PIX ENVIADO JOAO SILVA',
        amount: -2200,
        type: 'Saída',
        category: 'Transferência/Pix',
        sourceFile: 'extrato.ofx',
      },
      {
        id: '2',
        date: '11/12/2026',
        isoDate: '2026-12-11',
        description: 'Supermercado Extra',
        rawDescription: 'SUPERMERCADO EXTRA',
        amount: -350,
        type: 'Saída',
        category: 'Mercado',
        sourceFile: 'extrato.ofx',
      },
    ];

    const { transactions, updatedCount } = applyUserRulesToTransactions(txs, rules);
    expect(updatedCount).toBe(1);
    expect(transactions[0].category).toBe('Moradia e Contas');
    expect(transactions[1].category).toBe('Mercado');

    const edited = updateUserRule(rules, rules[0].id, 'Joao Silva', 'Educação');
    expect(edited).toHaveLength(1);
    expect(edited[0].category).toBe('Educação');
  });
});

describe('Recibo — BR Code Pix (EMVCo) e numeração sequencial', () => {
  it('rejeita chaves Pix vazias ou inválidas e aceita os 5 formatos oficiais', () => {
    expect(validatePixKey('').valid).toBe(false);
    expect(validatePixKey('xyz').valid).toBe(false);
    expect(buildPixPayload({ pixKey: 'xyz', merchantName: 'Teste', merchantCity: 'SP' })).toBe('');

    expect(validatePixKey('financeiro@empresa.com.br').keyType).toBe('E-mail');
    expect(validatePixKey('550e8400-e29b-41d4-a716-446655440000').keyType).toBe('Aleatória (EVP)');
    expect(validatePixKey('11.222.333/0001-81').keyType).toBe('CNPJ');
    expect(validatePixKey('(11) 99999-0000').normalizedKey).toBe('+5511999990000');
  });

  it('gera payload Pix válido com GUI oficial e CRC16 válido', () => {
    const payload = buildPixPayload({
      pixKey: 'financeiro@empresa.com.br',
      merchantName: 'Utilia Soluções Digitais',
      merchantCity: 'São Paulo - SP',
      amount: 1250.5,
      txid: '042/2026',
    });

    expect(payload).toContain('000201');
    expect(payload).toContain('br.gov.bcb.pix');
    expect(payload).toContain('5303986');
    expect(payload).toContain('54071250.50');
    expect(payload).toContain('5802BR');
    const withoutCrc = payload.slice(0, -4);
    const crc = payload.slice(-4);
    expect(crc).toBe(computeCrc16Ccitt(withoutCrc));
  });

  it('incrementa número do recibo preservando zeros à esquerda e sufixo', () => {
    expect(incrementReceiptNumber('001/2026')).toBe('002/2026');
    expect(incrementReceiptNumber('099/2026')).toBe('100/2026');
    expect(incrementReceiptNumber('42')).toBe('43');
  });
});

describe('Juros Compostos — IR regressivo, inflação e meta inversa', () => {
  it('aplica corretamente as 4 faixas regressivas de IR de renda fixa', () => {
    expect(getFixedIncomeIrRatePercent(6)).toBe(22.5);
    expect(getFixedIncomeIrRatePercent(12)).toBe(20);
    expect(getFixedIncomeIrRatePercent(24)).toBe(17.5);
    expect(getFixedIncomeIrRatePercent(36)).toBe(15);

    const res = calculateJurosCompostos({
      initialAmount: 10000,
      monthlyContribution: 0,
      interestRate: 12,
      ratePeriod: 'anual',
      duration: 3,
      durationUnit: 'anos',
      applyFixedIncomeIr: true,
      annualInflationRate: 4.5,
    });
    expect(res.irRatePercent).toBe(15);
    expect(res.irAmount).toBeGreaterThan(0);
    expect(res.netFinalAmount).toBeLessThan(res.finalAmount);
    expect(res.realFinalAmount).toBeLessThan(res.netFinalAmount);
  });

  it('calcula aporte mensal exato no modo Meta Inversa', () => {
    const goal = calculateInverseMonthlyGoal({
      targetAmount: 500000,
      initialAmount: 10000,
      interestRate: 12,
      ratePeriod: 'anual',
      duration: 10,
      durationUnit: 'anos',
    });

    expect(goal.alreadyReachedByInitial).toBe(false);
    expect(goal.requiredMonthly).toBeGreaterThan(1500);
    expect(Math.abs(goal.projection.finalAmount - 500000)).toBeLessThan(5);

    const netGoal = calculateInverseMonthlyGoal({
      targetAmount: 500000,
      initialAmount: 10000,
      interestRate: 12,
      ratePeriod: 'anual',
      duration: 10,
      durationUnit: 'anos',
      applyFixedIncomeIr: true,
    });
    expect(netGoal.requiredMonthly).toBeGreaterThan(goal.requiredMonthly);
    expect(Math.abs(netGoal.projection.netFinalAmount - 500000)).toBeLessThan(5);
    expect(netGoal.projection.netInterestSharePercent).toBeLessThan(netGoal.projection.interestSharePercent);
  });
});

describe('Rescisão — Tabela Oficial Seguro-Desemprego 2026', () => {
  it('respeita piso R$ 1.621,00, faixa intermediária e teto R$ 2.518,65', () => {
    const floorCase = calculateSeguroDesemprego2026({
      averageSalaryLast3Months: 1700,
      monthsWorked: 24,
      requestNumber: 1,
    });
    expect(floorCase.eligible).toBe(true);
    expect(floorCase.installments).toBe(5);
    expect(floorCase.installmentAmount).toBe(1621);

    const midCase = calculateSeguroDesemprego2026({
      averageSalaryLast3Months: 3000,
      monthsWorked: 15,
      requestNumber: 1,
    });
    expect(midCase.eligible).toBe(true);
    expect(midCase.installments).toBe(4);
    expect(midCase.installmentAmount).toBeCloseTo(2166.66, 1);

    const ceilingCase = calculateSeguroDesemprego2026({
      averageSalaryLast3Months: 5200,
      monthsWorked: 36,
      requestNumber: 1,
    });
    expect(ceilingCase.eligible).toBe(true);
    expect(ceilingCase.installments).toBe(5);
    expect(ceilingCase.installmentAmount).toBe(2518.65);

    const ineligible = calculateSeguroDesemprego2026({
      averageSalaryLast3Months: 3000,
      monthsWorked: 8,
      requestNumber: 1,
    });
    expect(ineligible.eligible).toBe(false);
    expect(ineligible.installments).toBe(0);
  });
});

describe('Férias CLT — Calendário de período aquisitivo, concessivo e pagamento', () => {
  it('calcula datas corretas e alerta se início ultrapassa período concessivo', () => {
    const sched = calculateVacationSchedule('2025-03-10', '2026-07-15', '2026-06-01');
    expect(sched).not.toBeNull();
    expect(sched?.acquisitiveStart).toBe('10/03/2025');
    expect(sched?.acquisitiveEnd).toBe('09/03/2026');
    expect(sched?.concessiveStart).toBe('10/03/2026');
    expect(sched?.concessiveEnd).toBe('09/03/2027');
    expect(sched?.paymentDeadline).toBe('13/07/2026');
    expect(sched?.isPastConcessiveLimit).toBe(false);

    const late = calculateVacationSchedule('2025-03-10', '2027-04-01', '2026-06-01');
    expect(late?.isPastConcessiveLimit).toBe(true);
  });
});

describe('CLT vs PJ — Cenários de Proposta PJ', () => {
  it('calcula cenários otimista < provável < conservador para salário CLT', () => {
    const scenarios = calculatePjProposalScenarios({
      cltGross: 8000,
      cltBenefits: 1400,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 12500,
      pjRegime: 'simples-fator-r',
      pjAccountingCost: 250,
      pjHealthPlan: 500,
      pjOtherCosts: 100,
      pjBilledMonthsPerYear: 11,
      applyIr2026Exemption: true,
    });
    expect(scenarios.optimistic.pjMonthly).toBeGreaterThan(8000);
    expect(scenarios.probable.pjMonthly).toBeGreaterThan(scenarios.optimistic.pjMonthly);
    expect(scenarios.conservative.pjMonthly).toBeGreaterThan(scenarios.probable.pjMonthly);
  });
});

describe('Rescisão — Comparação de Datas', () => {
  it('compara último dia, 1º dia e dia 15 do mês seguinte', () => {
    const items = compareRescisaoDates({
      grossSalary: 5000,
      admissionDate: '2024-01-10',
      dismissalDate: '2026-10-20',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(items).toHaveLength(3);
    expect(items[0].dateIso).toBe('2026-10-31');
    expect(items[1].dateIso).toBe('2026-11-01');
    expect(items[2].dateIso).toBe('2026-11-15');
    expect(items[2].netRescisao).toBeGreaterThan(items[1].netRescisao);
  });
});

describe('Reforma Tributária — Comparativo de Regimes e Margem', () => {
  it('compara Lucro Presumido, Lucro Real e Simples e varia compras por margem', () => {
    const input = {
      monthlyRevenue: 50000,
      creditablePurchases: 10000,
      currentRegime: 'presumido-servicos' as const,
      currentSubnationalRate: 5,
      sectorReduction: 'padrao' as const,
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    };
    const regimes = compareRegimesForReforma(input);
    const margins = buildMarginSensitivity(input);
    expect(regimes).toHaveLength(3);
    expect(margins).toHaveLength(3);
    expect(margins[2].tax2033Monthly).toBeLessThan(margins[0].tax2033Monthly);
  });
});

describe('LimpaExtrato — Organizador Financeiro Local', () => {
  it('detecta transferências próprias entre bancos, duplicados e assinaturas', () => {
    const txs: Transaction[] = [
      {
        id: 'a1',
        date: '10/11/2026',
        isoDate: '2026-11-10',
        description: 'Pix Enviado Mesma Titularidade',
        rawDescription: 'PIX ENVIADO',
        amount: -1000,
        type: 'Saída',
        category: 'Transferência/Pix',
        sourceFile: 'itau.ofx',
        bankName: 'Itaú',
      },
      {
        id: 'a2',
        date: '10/11/2026',
        isoDate: '2026-11-10',
        description: 'Pix Recebido Mesma Titularidade',
        rawDescription: 'PIX RECEBIDO',
        amount: 1000,
        type: 'Entrada',
        category: 'Transferência/Pix',
        sourceFile: 'nubank.ofx',
        bankName: 'Nubank',
      },
      {
        id: 'b1',
        date: '15/11/2026',
        isoDate: '2026-11-15',
        description: 'Netflix Brasil',
        rawDescription: 'NETFLIX',
        amount: -55.9,
        type: 'Saída',
        category: 'Assinaturas',
        sourceFile: 'nubank.ofx',
        bankName: 'Nubank',
      },
      {
        id: 'b2',
        date: '15/11/2026',
        isoDate: '2026-11-15',
        description: 'Netflix Brasil',
        rawDescription: 'NETFLIX',
        amount: -55.9,
        type: 'Saída',
        category: 'Assinaturas',
        sourceFile: 'nubank.ofx',
        bankName: 'Nubank',
      },
    ];

    const insights = analyzeExtratoInsights(txs);
    expect(insights.internalTransferPairs).toHaveLength(1);
    expect(insights.duplicateGroups).toHaveLength(1);
    expect(insights.recurringItems.some((r) => r.isSubscription)).toBe(true);
  });
});

describe('XML NF-e — Analisador Fiscal', () => {
  it('gera consolidação mensal e detecta inconsistência de soma de itens vs vProd', () => {
    const samples = getSampleNfeInvoices();
    const tampered = { ...samples[0], valorProdutos: samples[0].valorProdutos + 100 };
    const analysis = analyzeNfeBatch([tampered, samples[1]]);

    expect(analysis.monthlySummary.length).toBeGreaterThan(0);
    expect(analysis.issues.some((i) => i.category === 'Divergência de Produtos')).toBe(true);
    expect(analysis.distinctCfops.length).toBeGreaterThan(0);
  });
});
