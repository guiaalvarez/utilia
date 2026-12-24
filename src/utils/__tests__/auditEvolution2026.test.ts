import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { SEO_GUIDES } from '../../data/seoGuides';
import { SEO_GUIDES_INDEX } from '../../data/seoGuidesIndex';
import { sanitizeAnalyticsPayload } from '../analytics';
import { calculateNetSalary, calculateProgressiveInss, compareCltVsPj } from '../tributario/calculators';
import { sumCurrency } from '../tributario/money';
import {
  calculateReformaTransition,
  calculateSimplesHibrido,
  SIMPLES_BRACKETS_BY_PERIOD,
} from '../tributario/reformaTributaria';
import {
  calculateRescisaoClt,
  parseStrictIsoDateUTC,
  validateRescisaoDates,
} from '../tributario/rescisao';
import { resolveTaxConfig } from '../tributario/taxConfigs';
import { buildXlsxBuffer, objectsToXlsxSheet, readGeneratedXlsx } from '../xlsxWriter';

describe('§2 Rescisão CLT — FGTS separado, Saque-Aniversário e validação estrita de datas', () => {
  it('separates available FGTS balance from historical fine base when prior withdrawals occurred', () => {
    // Trabalhador teve depósitos históricos de R$ 20.000, mas sacou R$ 15.000 (saldo atual R$ 5.000)
    const res = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2023-01-10',
      dismissalDate: '2026-06-15',
      reason: 'sem-justa-causa',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 5000,
      fgtsAvailableBalance: 5000,
      fgtsFineBaseBalance: 20000,
      hadPriorFgtsWithdrawals: true,
      fgtsModality: 'saque-rescisao',
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.isValidDates).toBe(true);
    // Saldo disponível + depósito rescisório < base histórica + depósito rescisório
    expect(res.fgtsAvailableBalance).toBe(sumCurrency(5000, res.fgtsRescisaoDeposit));
    expect(res.fgtsFineBaseBalance).toBe(sumCurrency(20000, res.fgtsRescisaoDeposit));
    // Multa de 40% incide sobre a base histórica (20.000 + rescisório), jamais sobre os 5.000 reduzidos!
    expect(res.fgtsPenaltyAmount).toBe(
      Math.round(res.fgtsFineBaseBalance * 0.4 * 100) / 100,
    );
    // Valor sacável = saldo disponível atual + multa sobre base histórica
    expect(res.fgtsWithdrawable).toBe(
      sumCurrency(res.fgtsAvailableBalance, res.fgtsPenaltyAmount),
    );
    expect(res.fgtsRetainedBalance).toBe(0);
  });

  it('never silently uses reduced available balance as fine base when hadPriorFgtsWithdrawals is true without explicit fine base', () => {
    const res = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2023-01-10',
      dismissalDate: '2026-06-15',
      reason: 'sem-justa-causa',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 1000,
      fgtsAvailableBalance: 1000,
      hadPriorFgtsWithdrawals: true,
      fgtsModality: 'saque-rescisao',
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.isFgtsFineBaseEstimated).toBe(true);
    expect(res.fgtsFineBaseBalance).toBeGreaterThan(res.fgtsAvailableBalance);
    expect(res.fgtsFineBaseWarning).toContain('saques anteriores');
  });

  it('applies Saque-Aniversário rules correctly: releases ONLY 40% fine and retains principal balance', () => {
    const res = calculateRescisaoClt({
      grossSalary: 6000,
      admissionDate: '2024-01-10',
      dismissalDate: '2026-06-15',
      reason: 'sem-justa-causa',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 8000,
      fgtsAvailableBalance: 8000,
      fgtsFineBaseBalance: 14000,
      fgtsModality: 'saque-aniversario',
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.fgtsModality).toBe('saque-aniversario');
    expect(res.fgtsWithdrawable).toBe(res.fgtsPenaltyAmount);
    expect(res.fgtsRetainedBalance).toBe(res.fgtsAvailableBalance);
    expect(res.totalWithFgts).toBe(sumCurrency(res.netRescisao, res.fgtsPenaltyAmount));
  });

  it('rejects empty, malformed, nonexistent rollover dates (31/02/2026) and inverted dates without silent fallbacks', () => {
    expect(parseStrictIsoDateUTC('2026-02-31')).toBeNull();
    expect(parseStrictIsoDateUTC('2025-02-29')).toBeNull();
    expect(parseStrictIsoDateUTC('2024-02-29')).not.toBeNull();
    expect(parseStrictIsoDateUTC('2026-04-31')).toBeNull();

    const emptyCheck = validateRescisaoDates('', '2026-06-15');
    expect(emptyCheck.valid).toBe(false);
    expect(emptyCheck.admissionError).toBeTruthy();

    const rolloverRes = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2024-01-10',
      dismissalDate: '2026-02-31',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    expect(rolloverRes.isValidDates).toBe(false);
    expect(rolloverRes.items).toHaveLength(0);
    expect(rolloverRes.netRescisao).toBe(0);
    expect(rolloverRes.dateValidation.dismissalError).toContain('inexistente');

    const futureCheck = validateRescisaoDates('2024-01-10', '2027-06-15', '2026-12-24');
    expect(futureCheck.valid).toBe(true);
    expect(futureCheck.isDismissalFuture).toBe(true);
    expect(futureCheck.futureWarning).toContain('futura');
  });

  it('includes monthly 8% + prior 13th 8% in automatic FGTS estimate breakdown', () => {
    const res = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2024-01-01',
      dismissalDate: '2026-01-31',
      reason: 'sem-justa-causa',
      noticeType: 'trabalhado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: 0,
      applyIr2026Exemption: true,
    });

    expect(res.isFgtsAvailableEstimated).toBe(true);
    expect(res.fgtsEstimateBreakdown.priorMonthsCounted).toBe(24);
    expect(res.fgtsEstimateBreakdown.monthlyDeposits).toBe(9600); // 24 × 400
    expect(res.fgtsEstimateBreakdown.priorThirteenthAvos).toBe(24); // 12/12 de 2024 + 12/12 de 2025
    expect(res.fgtsEstimateBreakdown.thirteenthDeposits).toBe(800); // 2 × 400
  });
});

describe('§3 Motor Tributário — Competências (Jan–Abr vs Mai–Dez/2025 vs 2026) e Reconciliação INSS', () => {
  it('resolves Jan–Apr 2025 (Lei 14.848/24) vs May–Dec 2025 (MP 1.294/25) vs 2026 vs unavailable periods explicitly', () => {
    const feb2025 = resolveTaxConfig('2025-02-01');
    expect(feb2025.status).toBe('official');
    expect(feb2025.competenceId).toBe('2025-01..2025-04');
    expect(feb2025.config.simplifiedDeduction).toBe(564.8);
    expect(feb2025.config.irrfBrackets[0].upTo).toBe(2259.2);

    const jun2025 = resolveTaxConfig('2025-06-01');
    expect(jun2025.status).toBe('official');
    expect(jun2025.competenceId).toBe('2025-05..2025-12');
    expect(jun2025.config.simplifiedDeduction).toBe(607.2);
    expect(jun2025.config.irrfBrackets[0].upTo).toBe(2428.8);

    // Mesmo salário R$ 3.000: IRRF em fev/2025 > IRRF em jun/2025
    const salFeb = calculateNetSalary(3000, 0, 0, false, '2025-02-01');
    const salJun = calculateNetSalary(3000, 0, 0, false, '2025-06-01');
    expect(salFeb.competenceId).toBe('2025-01..2025-04');
    expect(salJun.competenceId).toBe('2025-05..2025-12');
    expect(salFeb.irrf).toBeGreaterThan(salJun.irrf);

    // Período sem tabela oficial cadastrada retorna status explícito (sem fallback silencioso)
    const future2027 = resolveTaxConfig('2027-03-01');
    expect(future2027.status).toBe('unavailable-estimate');
    expect(future2027.isFallback).toBe(true);
    expect(future2027.unavailableReason).toContain('03/2027');
  });

  it('reconciles progressive INSS bracket breakdown to the exact cent across all 2025 & 2026 boundaries', () => {
    const salaries2026 = [
      1620.99, 1621.0, 1621.01, 2500, 2902.83, 2902.84, 2902.85,
      3500, 4354.26, 4354.27, 4354.28, 5000, 6000, 7350,
      8475.54, 8475.55, 8475.56, 15000,
    ];
    for (const gross of salaries2026) {
      const { total, brackets } = calculateProgressiveInss(gross, '2026-06-01');
      const sumBrackets = sumCurrency(...brackets.map((b) => b.valor));
      expect(sumBrackets, `INSS 2026 reconciliation failed at ${gross}`).toBe(total);
    }

    const salaries2025 = [
      1517.99, 1518.0, 1518.01, 2793.88, 4190.83, 5000, 8157.4, 8157.41, 10000,
    ];
    for (const gross of salaries2025) {
      const { total, brackets } = calculateProgressiveInss(gross, '2025-03-01');
      const sumBrackets = sumCurrency(...brackets.map((b) => b.valor));
      expect(sumBrackets, `INSS 2025 reconciliation failed at ${gross}`).toBe(total);
    }
  });
});

describe('§4 CLT vs PJ — Provisão 11,1111%, FGTS sobre 13º/férias e % de distribuição de lucros', () => {
  it('uses exact (1 + 1/3)/12 provision (~11,1111%), includes FGTS on 13th + 1/3 vacation, and reconciles cleanly', () => {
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

    // FGTS CLT: 12 meses (7680) + 13º (640) + 1/3 férias (213,33) = 8533,33
    expect(res.clt.annualFgtsOnSalaries).toBe(7680);
    expect(res.clt.annualFgtsOnThirteenth).toBe(640);
    expect(res.clt.annualFgtsOnVacationThird).toBe(213.33);
    expect(res.clt.annualFgts).toBe(8533.33);

    // Provisão PJ = (1 + 1/3) / 12 = 1/9 exato do total anual PJ (114.815 * 1/9 = 12.757,22)
    expect(res.pj.vacation13thProvisionAnnual).toBe(12757.22);
    // Sem desconto duplo: totalAnnualNet continua íntegro e a decomposição soma ao centavo
    expect(res.pj.totalAnnualNet).toBe(114815);
    expect(
      sumCurrency(
        res.pj.cashAnnualEquivalent,
        res.pj.wealthAnnualEquivalent,
        res.pj.vacation13thProvisionAnnual,
      ),
    ).toBe(res.pj.totalAnnualNet);
  });

  it('applies Lei 15.270/2025 10% dividend IRRF strictly over distributed profit percentage (> R$ 50k/month)', () => {
    const base = {
      cltGross: 30000,
      cltBenefits: 2000,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 80000,
      pjRegime: 'simples-anexo-3' as const,
      pjAccountingCost: 500,
      pjOtherCosts: 500,
      pjBilledMonthsPerYear: 12,
      applyIr2026Exemption: true,
      taxYear: 2026,
    };

    // 100% distribuído (67.549 > 50.000) -> 10% IRRF = 6.754,90
    const dist100 = compareCltVsPj({ ...base, pjProfitDistributionPercent: 100 });
    expect(dist100.pj.dividendIrrfApplied).toBe(true);
    expect(dist100.pj.dividendIrrf).toBe(6754.9);
    expect(dist100.pj.retainedProfitMonthly).toBe(0);

    // 60% distribuído (40.529,40 <= 50.000) -> isento de IRRF de dividendos; 40% retido no caixa PJ
    const dist60 = compareCltVsPj({ ...base, pjProfitDistributionPercent: 60 });
    expect(dist60.pj.distributedProfitMonthly).toBe(40529.4);
    expect(dist60.pj.retainedProfitMonthly).toBe(27019.6);
    expect(dist60.pj.dividendIrrfApplied).toBe(false);
    expect(dist60.pj.dividendIrrf).toBe(0);
  });
});

describe('§5 Reforma Tributária — Simples versionado, Sublimite, B2C estrito e Créditos', () => {
  it('versions Simples tables (2026 vs 2027-2028) and handles sublimit (> R$ 3,6M) with external ICMS/ISS', () => {
    expect(SIMPLES_BRACKETS_BY_PERIOD['2026'].status).toBe('official-2026');
    expect(SIMPLES_BRACKETS_BY_PERIOD['2027-2028'].status).toBe('provisional-transition-2027-2028');

    const withoutExtRate = calculateSimplesHibrido({
      monthlyRevenue: 350000, // RBT12 = 4.200.000 (> 3,6M, <= 4,32M)
      anexo: 'anexo3',
      creditablePurchases: 50000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      simplesPeriod: '2027-2028',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(withoutExtRate.sublimitExceeded).toBe(true);
    expect(withoutExtRate.sublimitImmediateEffect).toBe(false);
    expect(withoutExtRate.requiresExternalSubnationalRate).toBe(true);
    expect(withoutExtRate.simplesTableStatus).toBe('provisional-transition-2027-2028');
    expect(withoutExtRate.sublimitWarning).toContain('ISS');

    const withExtRate = calculateSimplesHibrido({
      monthlyRevenue: 380000, // RBT12 = 4.560.000 (> 4,32M -> efeito mês seguinte)
      anexo: 'anexo3',
      creditablePurchases: 50000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      externalSubnationalRate: 5,
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(withExtRate.sublimitImmediateEffect).toBe(true);
    expect(withExtRate.requiresExternalSubnationalRate).toBe(false);
    expect(withExtRate.porDentroExternalSubnationalTax).toBe(19000); // 5% de 380k fora do DAS
    expect(withExtRate.porDentroTotalTax).toBe(
      sumCurrency(withExtRate.porDentroDasTotal, 19000),
    );
  });

  it('zeroes B2B client credit metrics strictly when clientType === b2c and exposes B2C indicators', () => {
    const b2c = calculateSimplesHibrido({
      monthlyRevenue: 25000,
      anexo: 'anexo3',
      creditablePurchases: 5000,
      clientType: 'b2c',
      sectorReduction: 'padrao',
      pricingMode: 'manter-margem',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });

    expect(b2c.clientType).toBe('b2c');
    expect(b2c.porDentroClientCredit).toBe(0);
    expect(b2c.hibridoClientCredit).toBe(0);
    expect(b2c.b2bClientSavingsWithHibrido).toBe(0);
    expect(b2c.porDentroFinalPriceForCustomer).toBe(25000);
    expect(b2c.hibridoFinalPriceForCustomer).toBe(b2c.hibridoInvoicePrice);
    expect(b2c.b2cFinalPriceDiffWithHibrido).toBeGreaterThan(0);
    expect(b2c.porDentroEffectiveBurdenPercent).toBeGreaterThan(0);
    expect(b2c.hibridoCompanyMarginPercent).toBeGreaterThan(0);
  });

  it('distinguishes potential credit, usable credit and unrefunded credit surplus in transition', () => {
    const res = calculateReformaTransition({
      monthlyRevenue: 50000,
      creditablePurchases: 80000, // Compras > faturamento -> saldo credor
      currentRegime: 'lucro-real-comercio',
      currentSubnationalRate: 18,
      sectorReduction: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });

    expect(res.creditPotential2033).toBe(21200); // 26.5% de 80k
    expect(res.creditUsable2033).toBe(13250); // limitado ao débito (26.5% de 50k)
    expect(res.creditSurplus2033).toBe(7950); // excedente não é caixa imediato
    expect(res.tax2033Monthly).toBe(0);
  });
});

describe('§6 & §7 Segurança (Analytics enum, XLSX nativo sem CVEs) e Índice Leve de Guias', () => {
  it('strictly drops arbitrary/free mode strings in sanitizeAnalyticsPayload', () => {
    const valid = sanitizeAnalyticsPayload('calculation_complete', {
      tool: 'clt-vs-pj',
      mode: 'proposta-pj',
    });
    expect(valid).toEqual({ tool: 'clt-vs-pj', mode: 'proposta-pj' });

    const invalidMode = sanitizeAnalyticsPayload('calculation_complete', {
      tool: 'clt-vs-pj',
      mode: 'salario_12500_cpf_12345678900',
    });
    expect(invalidMode).toEqual({ tool: 'clt-vs-pj' });
    expect(invalidMode.mode).toBeUndefined();

    const invalidTool = sanitizeAnalyticsPayload('tool_open', {
      tool: 'unknown-injected-tool',
    });
    expect(invalidTool).toEqual({});
  });

  it('generates formula-safe ECMA-376 .xlsx workbooks via fflate with zero xlsx@0.18.5 dependency', () => {
    const sheet = objectsToXlsxSheet(
      'Teste & Segurança',
      [
        { Descrição: '=HYPERLINK("http://evil.test","clique")', Valor: 1234.56 },
        { Descrição: 'Ação & Çedilha <tag>', Valor: -99.9 },
      ],
      { columns: [30, 15], columnFormats: { Valor: 'currency' } },
    );

    const buf = buildXlsxBuffer([sheet]);
    const files = unzipSync(buf);
    const sheetXml = strFromU8(files['xl/worksheets/sheet1.xml']);

    // Strings potencialmente maliciosas são gravadas como inlineStr (nunca como fórmula <f>)
    expect(sheetXml).not.toContain('<f>');
    expect(sheetXml).toContain('t="inlineStr"');
    expect(sheetXml).toContain('<autoFilter ref="A1:B3"/>');

    const parsed = readGeneratedXlsx(buf);
    expect(parsed.sheetNames).toEqual(['Teste & Segurança']);
    expect(parsed.sheets['Teste & Segurança']).toHaveLength(2);
    expect(parsed.sheets['Teste & Segurança'][0].Valor).toBe(1234.56);
    expect(parsed.sheets['Teste & Segurança'][1].Descrição).toBe('Ação & Çedilha <tag>');
  });

  it('keeps lightweight SEO_GUIDES_INDEX 100% synchronized with full SEO_GUIDES', () => {
    expect(SEO_GUIDES_INDEX.map((g) => g.slug)).toEqual(SEO_GUIDES.map((g) => g.slug));
    for (const idxItem of SEO_GUIDES_INDEX) {
      const full = SEO_GUIDES.find((g) => g.slug === idxItem.slug);
      expect(full).toBeDefined();
      expect(idxItem.title).toBe(full!.title);
      expect(idxItem.category).toBe(full!.category);
      expect(idxItem.toolId).toBe(full!.toolId);
      expect(idxItem.readingMinutes, `${idxItem.slug}`).toBe(full!.readingMinutes);
    }
  });
});
