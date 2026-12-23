import { describe, expect, it } from 'vitest';
import { calculateReformaTransition, calculateSimplesHibrido } from '../reformaTributaria';

describe('Simulador Reforma Tributária 2027-2033 (CBS/IBS)', () => {
  it('calcula corretamente transição de serviços no Lucro Presumido (padrão) de 2026 a 2033', () => {
    const res = calculateReformaTransition({
      monthlyRevenue: 50_000,
      creditablePurchases: 10_000,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'padrao',
      cbsRefRate: 8.8,
      ibsRefRate: 17.7,
    });

    // Atual: 3,65% PIS/COFINS (1825) + 5% ISS (2500) = 4325
    expect(res.currentMonthlyTax).toBe(4325);
    expect(res.timeline).toHaveLength(8); // 2026..2033

    // 2027: sem PIS/COFINS + ISS 100% (2500) + CBS líquida (4400 - 880 = 3520) + IBS 0,1% (50 - 10 = 40) = 6060
    expect(res.tax2027Monthly).toBe(6060);

    // 2033: CBS líquida (3520) + IBS líquido (8850 - 1770 = 7080) = 10600
    expect(res.tax2033Monthly).toBe(10600);
    expect(res.splitPayment2033).toBe(10600);
  });

  it('aplica redução de 30% para profissões regulamentadas e 60% para saúde/educação', () => {
    const profReg = calculateReformaTransition({
      monthlyRevenue: 20_000,
      creditablePurchases: 0,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'reducao-30',
      cbsRefRate: 8.8,
      ibsRefRate: 17.7,
    });
    expect(profReg.reductionPercent).toBe(30);
    expect(profReg.combinedIvaRate).toBe(18.55); // 26.5 * 0.7

    const saude = calculateReformaTransition({
      monthlyRevenue: 20_000,
      creditablePurchases: 0,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'reducao-60',
      cbsRefRate: 8.8,
      ibsRefRate: 17.7,
    });
    expect(saude.reductionPercent).toBe(60);
    expect(saude.combinedIvaRate).toBe(10.6); // 26.5 * 0.4
  });

  it('zera CBS e IBS na Cesta Básica (alíquota zero)', () => {
    const cesta = calculateReformaTransition({
      monthlyRevenue: 100_000,
      creditablePurchases: 60_000,
      currentRegime: 'lucro-real-comercio',
      currentSubnationalRate: 18,
      sectorReduction: 'aliquota-zero',
      cbsRefRate: 8.8,
      ibsRefRate: 17.7,
    });
    expect(cesta.tax2033Monthly).toBe(0);
    expect(cesta.splitPayment2033).toBe(0);
  });

  it('compara Simples Por Dentro vs Simples Híbrido corretamente para B2C e B2B', () => {
    const b2c = calculateSimplesHibrido({
      monthlyRevenue: 15_000,
      anexo: 'anexo3',
      creditablePurchases: 1_000,
      clientType: 'b2c',
      sectorReduction: 'padrao',
      cbsRefRate: 8.8,
      ibsRefRate: 17.7,
    });
    expect(b2c.recommended).toBe('POR_DENTRO');
    expect(b2c.porDentroDasTotal).toBe(900); // 6% de 15k (RBT12 = 180k)

    const b2b = calculateSimplesHibrido({
      monthlyRevenue: 30_000,
      anexo: 'anexo3',
      creditablePurchases: 10_000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      cbsRefRate: 8.8,
      ibsRefRate: 17.7,
    });
    expect(b2b.hibridoClientCredit).toBeGreaterThan(b2b.porDentroClientCredit);
    expect(b2b.b2bClientSavingsWithHibrido).toBeGreaterThan(0);
    expect(b2b.recommended).toBe('HIBRIDO');
  });
});
