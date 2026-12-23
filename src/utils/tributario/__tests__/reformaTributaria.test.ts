import { describe, expect, it } from 'vitest';
import { calculateReformaTransition, calculateSimplesHibrido } from '../reformaTributaria';

describe('Simulador Reforma Tributária 2027-2033 (Cartilha RFB dez/2026 + LC 214/2025)', () => {
  it('aplica CBS 10,4% em 2027 (-0,1 p.p. da referência 10,5%) + IBS 0,1% e 26,5% em 2033', () => {
    const res = calculateReformaTransition({
      monthlyRevenue: 50_000,
      creditablePurchases: 10_000,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });

    // Atual: 3,65% PIS/COFINS (1825) + 5% ISS (2500) = 4325
    expect(res.currentPisCofinsMonthly).toBe(1825);
    expect(res.currentSubnationalMonthly).toBe(2500);
    expect(res.currentMonthlyTax).toBe(4325);
    expect(res.timeline).toHaveLength(8);

    // 2027: CBS 10,4% s/ (50k - 10k) = 4160; IBS 0,1% s/ 40k = 40; ISS 100% = 2500 -> Total 6700
    expect(res.cbs2027Rate).toBe(10.4);
    expect(res.ibs2027Rate).toBe(0.1);
    expect(res.cbs2027Monthly).toBe(4160);
    expect(res.ibs2027Monthly).toBe(40);
    expect(res.tax2027Monthly).toBe(6700);

    // 2033: CBS 10,5% s/ 40k (4200) + IBS 16,0% s/ 40k (6400) = 10600
    expect(res.combinedIva2033Rate).toBe(26.5);
    expect(res.cbs2033Monthly).toBe(4200);
    expect(res.ibs2033Monthly).toBe(6400);
    expect(res.tax2033Monthly).toBe(10600);
    expect(res.creditSurplus2033).toBe(0);
  });

  it('aplica redução de 30% e 60% e reporta saldo credor quando créditos superam débitos', () => {
    const profReg = calculateReformaTransition({
      monthlyRevenue: 20_000,
      creditablePurchases: 0,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'reducao-30',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(profReg.reductionPercent).toBe(30);
    expect(profReg.combinedIva2033Rate).toBe(18.55); // 26.5 * 0.7

    // Cesta básica (alíquota zero) com R$ 60k em insumos tributados na alíquota padrão -> gera saldo credor explícito
    const cesta = calculateReformaTransition({
      monthlyRevenue: 100_000,
      creditablePurchases: 60_000,
      currentRegime: 'lucro-real-comercio',
      currentSubnationalRate: 18,
      sectorReduction: 'aliquota-zero',
      purchaseCreditProfile: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(cesta.tax2033Monthly).toBe(0);
    expect(cesta.creditSurplus2033).toBe(15_900); // 26.5% de 60k em saldo credor ressarcível
    expect(cesta.creditSurplus2027).toBe(6_300); // (10.4% + 0.1%) de 60k
  });

  it('permite escolher perfil de crédito igual à alíquota do setor', () => {
    const saude = calculateReformaTransition({
      monthlyRevenue: 50_000,
      creditablePurchases: 20_000,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'reducao-60',
      purchaseCreditProfile: 'mesma-aliquota',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    // 26.5% * 0.4 = 10.6% sobre (50k - 20k = 30k) = 3180
    expect(saude.tax2033Monthly).toBe(3180);
    expect(saude.creditSurplus2033).toBe(0);
  });

  it('compara Simples Híbrido preservando margem da empresa (repasse B2B) e no modo mesmo preço', () => {
    const b2c = calculateSimplesHibrido({
      monthlyRevenue: 15_000,
      anexo: 'anexo3',
      creditablePurchases: 1_000,
      clientType: 'b2c',
      sectorReduction: 'padrao',
      pricingMode: 'manter-margem',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(b2c.recommended).toBe('POR_DENTRO');
    expect(b2c.porDentroDasTotal).toBe(900);

    // B2B preservando margem da empresa: empresa mantém mesmo líquido, cliente B2B economiza com créditos
    const b2bRepasse = calculateSimplesHibrido({
      monthlyRevenue: 30_000,
      anexo: 'anexo3',
      creditablePurchases: 10_000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      pricingMode: 'manter-margem',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(Math.abs(b2bRepasse.hibridoCompanyNet - b2bRepasse.porDentroCompanyNet)).toBeLessThan(2);
    expect(b2bRepasse.hibridoNetPriceForB2B).toBeLessThan(b2bRepasse.porDentroNetPriceForB2B);
    expect(b2bRepasse.recommended).toBe('HIBRIDO');

    // B2B sem repasse (mesmo preço): empresa absorve o imposto e perde margem -> alerta recomenda Por Dentro
    const b2bSemRepasse = calculateSimplesHibrido({
      monthlyRevenue: 30_000,
      anexo: 'anexo3',
      creditablePurchases: 2_000,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      pricingMode: 'mesmo-preco',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    expect(b2bSemRepasse.companyNetDiffWithHibrido).toBeLessThan(0);
    expect(b2bSemRepasse.recommended).toBe('POR_DENTRO');
  });

  it('valida os cenários dos presets Comércio Varejista e Saúde/Educação (-60%)', () => {
    const comercio = calculateReformaTransition({
      monthlyRevenue: 120_000,
      creditablePurchases: 75_000,
      currentRegime: 'presumido-comercio',
      currentSubnationalRate: 18,
      sectorReduction: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    // Comércio com alto crédito (75k/120k): margem de 45k -> 2033 = 26.5% de 45k = 11.925 (menor que 2026: 4380 + 8100 = 12.480!)
    expect(comercio.currentMonthlyTax).toBe(12480);
    expect(comercio.tax2033Monthly).toBe(11925);
    expect(comercio.diff2033Monthly).toBeLessThan(0);

    const saude = calculateReformaTransition({
      monthlyRevenue: 60_000,
      creditablePurchases: 12_000,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'reducao-60',
      purchaseCreditProfile: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    // 2033: débito 10.6% de 60k = 6360; crédito padrão 26.5% de 12k = 3180 -> 3180
    expect(saude.tax2033Monthly).toBe(3180);
  });
});
