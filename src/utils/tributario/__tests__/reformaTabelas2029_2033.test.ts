import { describe, expect, it } from 'vitest';
import {
  calcDasEffective,
  calculateDasFifthBracketDistribution,
  calculateSimplesHibrido,
  SIMPLES_BRACKETS_BY_PERIOD,
  SIMPLES_FIFTH_BRACKET_ISS_REDISTRIBUTION,
  type SimplesAnexoReforma,
} from '../reformaTributaria';

/**
 * Valores LITERAIS independentes extraídos diretamente dos textos oficiais em 27/12/2026:
 * - Anexo I (Comércio): LC nº 214/2025, Anexo XVIII (Planalto — lcp214.htm)
 * - Anexo III (Serviços): LC nº 214/2025, Anexo XX, redação da LC nº 227/2026 (Senado)
 * - Anexo V (Serviços fator "r" < 28%): Res. CGSN nº 199/2026, Art. 3º (DOU Extra 22/12/2026)
 *
 * Nenhum valor abaixo é calculado por função geradora: cada tupla `[CBS, IBS, subnacional, nãoConsumo]`
 * é verificada individualmente contra o motor para detectar desvios mesmo quando a soma fechar em 100%.
 */
type ExpectedRow = readonly [cbs: number, ibs: number, subnational: number, nonConsumption: number];
type ExpectedYearTable = Record<SimplesAnexoReforma, readonly ExpectedRow[]>;

const OFFICIAL_LITERAL_2029_2033: Record<'2029' | '2030' | '2031' | '2032' | '2033', ExpectedYearTable> = {
  '2029': {
    anexo1: [
      [0.155, 0.034, 0.306, 0.505],
      [0.155, 0.034, 0.306, 0.505],
      [0.155, 0.0335, 0.3015, 0.51],
      [0.155, 0.0335, 0.3015, 0.51],
      [0.155, 0.0335, 0.3015, 0.51],
      [0.344, 0, 0, 0.656],
    ],
    anexo3: [
      [0.156, 0.0335, 0.3015, 0.509],
      [0.171, 0.032, 0.288, 0.509],
      [0.166, 0.0325, 0.2925, 0.509],
      [0.166, 0.0325, 0.2925, 0.509],
      [0.156, 0.0335, 0.3015, 0.509],
      [0.195, 0, 0, 0.805],
    ],
    anexo5: [
      [0.1715, 0.014, 0.126, 0.6885],
      [0.1715, 0.017, 0.153, 0.6585],
      [0.1815, 0.019, 0.171, 0.6285],
      [0.1915, 0.021, 0.189, 0.5985],
      [0.1715, 0.0235, 0.2115, 0.5935],
      [0.2, 0, 0, 0.8],
    ],
  },
  '2030': {
    anexo1: [
      [0.155, 0.068, 0.272, 0.505],
      [0.155, 0.068, 0.272, 0.505],
      [0.155, 0.067, 0.268, 0.51],
      [0.155, 0.067, 0.268, 0.51],
      [0.155, 0.067, 0.268, 0.51],
      [0.344, 0, 0, 0.656],
    ],
    anexo3: [
      [0.156, 0.067, 0.268, 0.509],
      [0.171, 0.064, 0.256, 0.509],
      [0.166, 0.065, 0.26, 0.509],
      [0.166, 0.065, 0.26, 0.509],
      [0.156, 0.067, 0.268, 0.509],
      [0.195, 0, 0, 0.805],
    ],
    anexo5: [
      [0.1715, 0.028, 0.112, 0.6885],
      [0.1715, 0.034, 0.136, 0.6585],
      [0.1815, 0.038, 0.152, 0.6285],
      [0.1915, 0.042, 0.168, 0.5985],
      [0.1715, 0.047, 0.188, 0.5935],
      [0.2, 0, 0, 0.8],
    ],
  },
  '2031': {
    anexo1: [
      [0.155, 0.102, 0.238, 0.505],
      [0.155, 0.102, 0.238, 0.505],
      [0.155, 0.1005, 0.2345, 0.51],
      [0.155, 0.1005, 0.2345, 0.51],
      [0.155, 0.1005, 0.2345, 0.51],
      [0.344, 0, 0, 0.656],
    ],
    anexo3: [
      [0.156, 0.1005, 0.2345, 0.509],
      [0.171, 0.096, 0.224, 0.509],
      [0.166, 0.0975, 0.2275, 0.509],
      [0.166, 0.0975, 0.2275, 0.509],
      [0.156, 0.1005, 0.2345, 0.509],
      [0.195, 0, 0, 0.805],
    ],
    anexo5: [
      [0.1715, 0.042, 0.098, 0.6885],
      [0.1715, 0.051, 0.119, 0.6585],
      [0.1815, 0.057, 0.133, 0.6285],
      [0.1915, 0.063, 0.147, 0.5985],
      [0.1715, 0.0705, 0.1645, 0.5935],
      [0.2, 0, 0, 0.8],
    ],
  },
  '2032': {
    anexo1: [
      [0.155, 0.136, 0.204, 0.505],
      [0.155, 0.136, 0.204, 0.505],
      [0.155, 0.134, 0.201, 0.51],
      [0.155, 0.134, 0.201, 0.51],
      [0.155, 0.134, 0.201, 0.51],
      [0.344, 0, 0, 0.656],
    ],
    anexo3: [
      [0.156, 0.134, 0.201, 0.509],
      [0.171, 0.128, 0.192, 0.509],
      [0.166, 0.13, 0.195, 0.509],
      [0.166, 0.13, 0.195, 0.509],
      [0.156, 0.134, 0.201, 0.509],
      [0.195, 0, 0, 0.805],
    ],
    anexo5: [
      [0.1715, 0.056, 0.084, 0.6885],
      [0.1715, 0.068, 0.102, 0.6585],
      [0.1815, 0.076, 0.114, 0.6285],
      [0.1915, 0.084, 0.126, 0.5985],
      [0.1715, 0.094, 0.141, 0.5935],
      [0.2, 0, 0, 0.8],
    ],
  },
  '2033': {
    anexo1: [
      [0.155, 0.34, 0, 0.505],
      [0.155, 0.34, 0, 0.505],
      [0.155, 0.335, 0, 0.51],
      [0.155, 0.335, 0, 0.51],
      [0.155, 0.335, 0, 0.51],
      [0.344, 0, 0, 0.656],
    ],
    anexo3: [
      [0.156, 0.335, 0, 0.509],
      [0.171, 0.32, 0, 0.509],
      [0.166, 0.325, 0, 0.509],
      [0.166, 0.325, 0, 0.509],
      [0.156, 0.335, 0, 0.509],
      [0.195, 0, 0, 0.805],
    ],
    anexo5: [
      [0.1715, 0.14, 0, 0.6885],
      [0.1715, 0.17, 0, 0.6585],
      [0.1815, 0.19, 0, 0.6285],
      [0.1915, 0.21, 0, 0.5985],
      [0.1715, 0.235, 0, 0.5935],
      [0.2, 0, 0, 0.8],
    ],
  },
};

describe('Auditoria Normativa Literal 2029–2033 (90 combinações × 4 componentes = 360 células)', () => {
  it('confere individualmente cada uma das 360 células contra LC 214/2025, LC 227/2026 e Res. CGSN 199/2026', () => {
    let checkedCells = 0;
    for (const year of ['2029', '2030', '2031', '2032', '2033'] as const) {
      for (const anexo of ['anexo1', 'anexo3', 'anexo5'] as const) {
        const actualRows = SIMPLES_BRACKETS_BY_PERIOD[year].tables[anexo];
        const expectedRows = OFFICIAL_LITERAL_2029_2033[year][anexo];
        expect(actualRows).toHaveLength(6);

        for (let i = 0; i < 6; i++) {
          const [expCbs, expIbs, expSub, expNon] = expectedRows[i];
          const row = actualRows[i];

          expect(row.federalConsumptionShare, `${year} ${anexo} F${i + 1} CBS`).toBe(expCbs);
          expect(row.ibsShare, `${year} ${anexo} F${i + 1} IBS`).toBe(expIbs);
          expect(row.subnationalShare, `${year} ${anexo} F${i + 1} subnacional`).toBe(expSub);
          expect(row.nonConsumptionShare, `${year} ${anexo} F${i + 1} não-consumo`).toBe(expNon);
          expect(row.consumptionShare, `${year} ${anexo} F${i + 1} consumptionShare`).toBeCloseTo(
            expCbs + expIbs + expSub,
            6,
          );
          expect(row.federalConsumptionShare + row.ibsShare + row.subnationalShare + row.nonConsumptionShare).toBeCloseTo(
            1,
            6,
          );
          checkedCells += 4;
        }
      }
    }
    expect(checkedCells).toBe(360);
  });

  it('mantém subnationalShare = 0 em todas as 18 linhas de 2033 (extinção ICMS/ISS) e preserva teto IBS na 6ª faixa (Caso A)', () => {
    for (const anexo of ['anexo1', 'anexo3', 'anexo5'] as const) {
      const rows = SIMPLES_BRACKETS_BY_PERIOD['2033'].tables[anexo];
      for (const row of rows) {
        expect(row.subnationalShare).toBe(0);
      }

      // 6ª faixa em 2033 sem impedimento de sublimite deve somar teto IBS da 5ª faixa (não 0!)
      const row5 = rows[4];
      const eff5 = (3_600_000 * row5.rate - row5.deduction) / 3_600_000;
      const expectedIbsCeiling = eff5 * row5.ibsShare;
      const row6 = rows[5];
      const eff6 = (4_000_000 * row6.rate - row6.deduction) / 4_000_000;

      const das = calcDasEffective(4_000_000, anexo, '2033', false);
      expect(das.rate).toBeCloseTo(eff6 + expectedIbsCeiling, 6);
      expect(das.breakdownLabel).toContain('IBS');
    }
  });

  it('preserva explicitamente as 6ªs faixas (2029–2033) e a 1ª faixa do Anexo V de 2033', () => {
    for (const year of ['2029', '2030', '2031', '2032', '2033'] as const) {
      expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo1[5].rate).toBe(0.19);
      expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo3[5].rate).toBe(0.33);
      expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo5[5].rate).toBe(0.305);
    }
    const a5f1 = SIMPLES_BRACKETS_BY_PERIOD['2033'].tables.anexo5[0];
    expect(a5f1.federalConsumptionShare).toBe(0.1715);
    expect(a5f1.ibsShare).toBe(0.14);
    expect(a5f1.subnationalShare).toBe(0);
    expect(a5f1.nonConsumptionShare).toBe(0.6885);
  });
});

describe('Redistribuição Legal da 5ª Faixa acima do Teto de ISS (LC 227/2026 & Res. CGSN 199/2026)', () => {
  it('conferência literal dos coeficientes da LC 227/2026 (Anexo III) e Res. CGSN 199/2026 (Anexo V)', () => {
    // Anexo III 2029 (teto ISS 4,5%)
    const a3_2029 = SIMPLES_FIFTH_BRACKET_ISS_REDISTRIBUTION.anexo3['2029'];
    expect(a3_2029.thresholdEffectiveRate).toBe(0.1492537);
    expect(a3_2029.issCap).toBe(0.045);
    expect([a3_2029.irpjShare, a3_2029.csllShare, a3_2029.cbsShare, a3_2029.cppShare, a3_2029.ibsShare]).toEqual([
      0.0573, 0.0501, 0.2233, 0.6213, 0.048,
    ]);

    // Anexo III 2030 (teto ISS 4,0%) — soma literal na LC 227/2026 = 99,99%
    const a3_2030 = SIMPLES_FIFTH_BRACKET_ISS_REDISTRIBUTION.anexo3['2030'];
    expect(
      a3_2030.irpjShare + a3_2030.csllShare + a3_2030.cbsShare + a3_2030.cppShare + a3_2030.ibsShare,
    ).toBeCloseTo(0.9999, 6);

    // Anexo V 2032 (teto ISS 3,0%)
    const a5_2032 = SIMPLES_FIFTH_BRACKET_ISS_REDISTRIBUTION.anexo5['2032'];
    expect(a5_2032.thresholdEffectiveRate).toBe(0.2128);
    expect(a5_2032.issCap).toBe(0.03);
    expect([a5_2032.irpjShare, a5_2032.csllShare, a5_2032.cbsShare, a5_2032.cppShare, a5_2032.ibsShare]).toEqual([
      0.2678, 0.1455, 0.1997, 0.2776, 0.1094,
    ]);
  });

  it('Anexo III 5ª faixa: respeita o limite exato AE = 14,92537% (abaixo não redistribui; acima redistribui)', () => {
    // Ponto exato: 125.640 / (0,21 - 0,1492537) = R$ 2.068.274,31
    // R$ 2.068.274,00 -> AE = 0,14925369 <= 0,1492537
    const rbtBelow = 2_068_274;
    const effBelow = (rbtBelow * 0.21 - 125_640) / rbtBelow;
    expect(effBelow).toBeLessThanOrEqual(0.1492537);
    const distBelow = calculateDasFifthBracketDistribution(effBelow, 'anexo3', '2029');
    expect(distBelow.applied).toBe(false);
    const dasBelow = calcDasEffective(rbtBelow, 'anexo3', '2029', false);
    expect(dasBelow.consumptionShare).toBe(0.491);
    expect(dasBelow.breakdownLabel).not.toContain('redistribuição');

    // R$ 2.068.275,00 -> AE = 0,14925372 > 0,1492537
    const rbtAbove = 2_068_275;
    const effAbove = (rbtAbove * 0.21 - 125_640) / rbtAbove;
    expect(effAbove).toBeGreaterThan(0.1492537);
    const distAbove = calculateDasFifthBracketDistribution(effAbove, 'anexo3', '2029');
    expect(distAbove.applied).toBe(true);
    expect(distAbove.issRate).toBe(0.045);
    expect(distAbove.cbsRate).toBeCloseTo((effAbove - 0.045) * 0.2233, 8);
    expect(distAbove.ibsRate).toBeCloseTo((effAbove - 0.045) * 0.048, 8);

    const dasAbove = calcDasEffective(rbtAbove, 'anexo3', '2029', false);
    expect(dasAbove.rate).toBeCloseTo(effAbove, 8);
    expect(dasAbove.breakdownLabel).toContain('redistribuição legal');
    expect(dasAbove.consumptionShare).toBeCloseTo(distAbove.consumptionShare, 8);
  });

  it('Anexo III 5ª faixa com RBT12 = R$ 3.600.000,00 (AE = 17,51%): aplica teto ISS e altera DAS real (com e sem sublimite)', () => {
    const rbt12 = 3_600_000;
    const ae = 0.1751; // (3.600.000 * 0,21 - 125.640) / 3.600.000

    const expectedByYear: Record<'2027' | '2028' | '2029' | '2030' | '2031' | '2032', { iss: number; cbsCoeff: number; ibsCoeff: number }> = {
      '2027': { iss: 0.05, cbsCoeff: 0.232, ibsCoeff: 0.0026 },
      '2028': { iss: 0.05, cbsCoeff: 0.232, ibsCoeff: 0.0026 },
      '2029': { iss: 0.045, cbsCoeff: 0.2233, ibsCoeff: 0.048 },
      '2030': { iss: 0.04, cbsCoeff: 0.2131, ibsCoeff: 0.0915 },
      '2031': { iss: 0.035, cbsCoeff: 0.2038, ibsCoeff: 0.1313 },
      '2032': { iss: 0.03, cbsCoeff: 0.1952, ibsCoeff: 0.1677 },
    };

    for (const [year, exp] of Object.entries(expectedByYear) as Array<
      ['2027' | '2028' | '2029' | '2030' | '2031' | '2032', { iss: number; cbsCoeff: number; ibsCoeff: number }]
    >) {
      const excess = ae - exp.iss;
      const expCbs = excess * exp.cbsCoeff;
      const expIbs = excess * exp.ibsCoeff;

      // Com ISS dentro do DAS
      const inside = calcDasEffective(rbt12, 'anexo3', year, false);
      expect(inside.rate, `${year} inside rate`).toBeCloseTo(ae, 8);
      // Para 2030, a soma literal dos coeficientes da LC 227/2026 é 99,99% (totalDistributed = iss + excess * 0.9999)
      const totalDistributed = year === '2030' ? exp.iss + excess * 0.9999 : ae;
      expect(inside.consumptionShare, `${year} inside consumptionShare`).toBeCloseTo(
        (exp.iss + expCbs + expIbs) / totalDistributed,
        6,
      );

      // Com ISS excluído por impedimento de sublimite (Caso B): DAS restante = AE - issCap exato!
      const outside = calcDasEffective(rbt12, 'anexo3', year, true);
      expect(outside.rate, `${year} outside rate`).toBeCloseTo(excess, 8);
      expect(outside.federalConsumptionShare, `${year} outside consumptionShare`).toBeCloseTo(
        (expCbs + expIbs) / excess,
        6,
      );
    }

    // Teste integrado real em calculateSimplesHibrido (2029, RBT12 = R$ 3,6M, faturamento mensal R$ 200.000)
    const sim = calculateSimplesHibrido({
      monthlyRevenue: 200_000,
      anexo: 'anexo3',
      creditablePurchases: 20_000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      simplesPeriod: '2029',
      paYear: 2029,
      paMonth: 6,
      rbt12Mode: 'manual',
      rbt12Manual: 3_600_000,
      rbaManual: 1_200_000,
      rbaaConfirmedNoExcess: true,
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(sim.dasEffectiveRate).toBe(17.51);
    expect(sim.porDentroDasTotal).toBe(35_020);
    // Participação de consumo cai de 49,10% (sem teto) para ~45,86% (com teto ISS 4,5% redistribuído)
    expect(sim.dasConsumptionSharePercent).toBe(45.86);
    expect(sim.dasConsumptionBreakdownLabel).toContain('fixo em 4,5%');
  });

  it('Anexo V 5ª faixa: verifica teto em R$ 3.600.000,00 (AE = 21,275% <= 21,28%) e redistribuição acima de 21,28%', () => {
    // Em RBT12 = R$ 3.600.000,00, AE = (3.600.000 * 0,23 - 62.100) / 3.600.000 = 0,21275 <= 0,2128
    const aeMax5 = (3_600_000 * 0.23 - 62_100) / 3_600_000;
    expect(aeMax5).toBeCloseTo(0.21275, 8);
    expect(calculateDasFifthBracketDistribution(aeMax5, 'anexo5', '2029').applied).toBe(false);
    expect(calculateDasFifthBracketDistribution(0.2128, 'anexo5', '2029').applied).toBe(false);

    // Acima de 21,28%: aplica fórmula exata da Res. CGSN nº 199/2026 em todos os anos 2027–2032
    const aeAbove = 0.22;
    const d2027 = calculateDasFifthBracketDistribution(aeAbove, 'anexo5', '2027');
    expect(d2027.applied).toBe(true);
    expect(d2027.issRate).toBe(0.05);
    expect(d2027.irpjRate).toBeCloseTo((aeAbove - 0.05) * 0.3007, 8);
    expect(d2027.csllRate).toBeCloseTo((aeAbove - 0.05) * 0.1634, 8);
    expect(d2027.cbsRate).toBeCloseTo((aeAbove - 0.05) * 0.2217, 8);
    expect(d2027.cppRate).toBeCloseTo((aeAbove - 0.05) * 0.3117, 8);
    expect(d2027.ibsRate).toBeCloseTo((aeAbove - 0.05) * 0.0025, 8);

    const d2032 = calculateDasFifthBracketDistribution(aeAbove, 'anexo5', '2032');
    expect(d2032.applied).toBe(true);
    expect(d2032.issRate).toBe(0.03);
    expect(d2032.irpjRate).toBeCloseTo((aeAbove - 0.03) * 0.2678, 8);
    expect(d2032.cbsRate).toBeCloseTo((aeAbove - 0.03) * 0.1997, 8);
    expect(d2032.ibsRate).toBeCloseTo((aeAbove - 0.03) * 0.1094, 8);
  });
});
