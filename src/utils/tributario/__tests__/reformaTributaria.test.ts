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

describe('Terceira Rodada — Sublimite (R$ 3,6M/4,32M), Limite Geral (R$ 4,8M/5,76M), RBT12 Manual e Estados (LC 123/2006)', () => {
  const baseInput = {
    monthlyRevenue: 300_000,
    anexo: 'anexo3' as const,
    creditablePurchases: 60_000,
    clientType: 'b2b' as const,
    sectorReduction: 'padrao' as const,
    pricingMode: 'manter-margem' as const,
    simplesPeriod: '2026' as const,
    cbsRefRate: 10.5,
    ibsRefRate: 16.0,
  };

  it('R$ 3.600.000,00 (exatamente no sublimite): permanece na 5ª faixa com ICMS/ISS dentro do DAS em ambos os horizontes', () => {
    const resCurrent = calculateSimplesHibrido({
      ...baseInput,
      rbt12Mode: 'manual',
      rbt12Manual: 3_600_000,
      rbaManual: 3_600_000,
      analysisHorizon: 'ano-corrente',
    });
    expect(resCurrent.rbt12).toBe(3_600_000);
    expect(resCurrent.rba).toBe(3_600_000);
    expect(resCurrent.rbaIsEstimated).toBe(false);
    expect(resCurrent.sublimitExceeded).toBe(false);
    expect(resCurrent.sublimitImmediateEffect).toBe(false);
    expect(resCurrent.sublimitEffectTiming).toBe('nenhum');
    expect(resCurrent.externalSubnationalAppliesNow).toBe(false);
    expect(resCurrent.requiresExternalSubnationalRate).toBe(false);
    expect(resCurrent.porDentroExternalSubnationalTax).toBe(0);
    expect(resCurrent.simulationStatus).toBe('completa');
    expect(resCurrent.isConclusive).toBe(true);
    expect(['POR_DENTRO', 'HIBRIDO', 'EMPATE']).toContain(resCurrent.recommended);

    const resNext = calculateSimplesHibrido({
      ...baseInput,
      rbt12Mode: 'manual',
      rbt12Manual: 3_600_000,
      rbaManual: 3_600_000,
      analysisHorizon: 'ano-seguinte',
    });
    expect(resNext.sublimitExceeded).toBe(false);
    expect(resNext.externalSubnationalAppliesNow).toBe(false);
    expect(resNext.simulationStatus).toBe('completa');
  });

  it('R$ 3.600.000,01 e R$ 3.600.001,00 (excesso ≤ 20%): mantém ICMS/ISS no DAS no ano corrente (Art. 20 §1º-A I + Art. 24 CGSN 140) e cobra por fora apenas no ano seguinte', () => {
    for (const rbt12Val of [3_600_000.01, 3_600_001]) {
      // Ano corrente: ICMS/ISS NÃO sai do DAS ainda (Art. 20, §1º-A, I LC 123/2006)
      const current = calculateSimplesHibrido({
        ...baseInput,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-corrente',
      });
      expect(current.sublimitExceeded).toBe(true);
      expect(current.sublimitImmediateEffect).toBe(false);
      expect(current.sublimitEffectTiming).toBe('ano-seguinte');
      expect(current.externalSubnationalAppliesNow).toBe(false);
      expect(current.subnationalRemainsInDasThisYear).toBe(true);
      expect(current.porDentroExternalSubnationalTax).toBe(0);
      expect(current.requiresExternalSubnationalRate).toBe(false);
      expect(current.simulationStatus).toBe('completa');
      expect(current.isConclusive).toBe(true);
      expect(current.recommended).not.toBe('INDETERMINADO');
      // Anexo III 6ª faixa federal (~15%) + teto ISS 5ª faixa (5%) = ~20% dentro do DAS
      expect(current.dasEffectiveRate).toBeGreaterThanOrEqual(19.9);

      // Ano seguinte sem alíquota externa: BLOQUEIA recomendação e exige informação adicional
      const nextMissing = calculateSimplesHibrido({
        ...baseInput,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-seguinte',
      });
      expect(nextMissing.externalSubnationalAppliesNow).toBe(true);
      expect(nextMissing.requiresExternalSubnationalRate).toBe(true);
      expect(nextMissing.externalSubnationalRateApplied).toBeNull();
      expect(nextMissing.simulationStatus).toBe('pendente-informacao');
      expect(nextMissing.isConclusive).toBe(false);
      expect(nextMissing.recommended).toBe('INDETERMINADO');
      expect(nextMissing.missingFields.length).toBeGreaterThan(0);

      // Ano seguinte com alíquota externa de 5% ISS: calcula fora do DAS e libera recomendação
      const nextComplete = calculateSimplesHibrido({
        ...baseInput,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-seguinte',
        externalSubnationalRate: 5,
      });
      expect(nextComplete.externalSubnationalAppliesNow).toBe(true);
      expect(nextComplete.requiresExternalSubnationalRate).toBe(false);
      expect(nextComplete.externalSubnationalRateApplied).toBe(5);
      expect(nextComplete.porDentroExternalSubnationalTax).toBe(15_000); // 5% de 300k
      expect(nextComplete.simulationStatus).toBe('completa');
      expect(nextComplete.isConclusive).toBe(true);
      expect(['POR_DENTRO', 'HIBRIDO', 'EMPATE']).toContain(nextComplete.recommended);
    }
  });

  it('R$ 4.320.000,00 (exatamente 20% acima do sublimite): efeito ainda no ano seguinte; R$ 4.320.000,01 e R$ 4.320.001,00: efeito imediato no mês subsequente', () => {
    // Exatamente R$ 4.320.000,00 (+20%): ainda dentro da tolerância -> ano seguinte
    const at432 = calculateSimplesHibrido({
      ...baseInput,
      rbt12Mode: 'manual',
      rbt12Manual: 4_320_000,
      rbaManual: 4_320_000,
      analysisHorizon: 'ano-corrente',
    });
    expect(at432.sublimitExceeded).toBe(true);
    expect(at432.sublimitImmediateEffect).toBe(false);
    expect(at432.sublimitEffectTiming).toBe('ano-seguinte');
    expect(at432.externalSubnationalAppliesNow).toBe(false);
    expect(at432.porDentroExternalSubnationalTax).toBe(0);
    expect(at432.isConclusive).toBe(true);

    // 1 centavo e 1 real acima de R$ 4.320.000,00: excesso > 20% -> efeito JÁ no mês subsequente
    for (const rbt12Val of [4_320_000.01, 4_320_001]) {
      const aboveMissing = calculateSimplesHibrido({
        ...baseInput,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-corrente',
      });
      expect(aboveMissing.sublimitImmediateEffect).toBe(true);
      expect(aboveMissing.sublimitEffectTiming).toBe('mes-subsequente');
      expect(aboveMissing.externalSubnationalAppliesNow).toBe(true);
      expect(aboveMissing.requiresExternalSubnationalRate).toBe(true);
      expect(aboveMissing.externalSubnationalRateApplied).toBeNull();
      expect(aboveMissing.simulationStatus).toBe('pendente-informacao');
      expect(aboveMissing.recommended).toBe('INDETERMINADO');
      expect(aboveMissing.isConclusive).toBe(false);

      // Com alíquota externa explicitamente informada (inclusive 0% isento/imune) -> conclusivo
      const aboveWithZero = calculateSimplesHibrido({
        ...baseInput,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-corrente',
        externalSubnationalRate: 0,
      });
      expect(aboveWithZero.requiresExternalSubnationalRate).toBe(false);
      expect(aboveWithZero.externalSubnationalRateApplied).toBe(0);
      expect(aboveWithZero.porDentroExternalSubnationalTax).toBe(0);
      expect(aboveWithZero.simulationStatus).toBe('completa');
      expect(aboveWithZero.isConclusive).toBe(true);

      const aboveWith5 = calculateSimplesHibrido({
        ...baseInput,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-corrente',
        externalSubnationalRate: 5,
      });
      expect(aboveWith5.porDentroExternalSubnationalTax).toBe(15_000);
      expect(aboveWith5.porDentroTotalTax).toBeCloseTo(aboveWith5.porDentroDasTotal + 15_000, 2);
      expect(aboveWith5.simulationStatus).toBe('completa');
      expect(['POR_DENTRO', 'HIBRIDO', 'EMPATE']).toContain(aboveWith5.recommended);
    }
  });

  it('R$ 4.800.000,00 (exatamente no teto geral): ainda enquadrado no Simples; R$ 4.800.000,01 e R$ 4.800.001,00: exclusão no ano seguinte e bloqueio de recomendação', () => {
    const at480 = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 400_000,
      rbt12Mode: 'manual',
      rbt12Manual: 4_800_000,
      rbaManual: 4_800_000,
      analysisHorizon: 'ano-corrente',
      externalSubnationalRate: 5,
    });
    expect(at480.simplesCeilingExceeded).toBe(false);
    expect(at480.simplesExclusionEffectTiming).toBe('nenhum');
    expect(at480.simplesApplicableInPeriod).toBe(true);
    expect(at480.simulationStatus).toBe('completa');
    expect(at480.isConclusive).toBe(true);
    expect(['POR_DENTRO', 'HIBRIDO', 'EMPATE']).toContain(at480.recommended);

    for (const rbt12Val of [4_800_000.01, 4_800_001]) {
      const aboveCurrent = calculateSimplesHibrido({
        ...baseInput,
        monthlyRevenue: 400_000,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-corrente',
        externalSubnationalRate: 5,
      });
      expect(aboveCurrent.simplesCeilingExceeded).toBe(true);
      expect(aboveCurrent.simplesImmediateExclusion).toBe(false);
      expect(aboveCurrent.simplesExclusionEffectTiming).toBe('ano-seguinte');
      expect(aboveCurrent.simplesApplicableInPeriod).toBe(true); // permanece apenas até 31/12
      expect(aboveCurrent.simulationStatus).toBe('simples-nao-aplicavel');
      expect(aboveCurrent.recommended).toBe('NAO_APLICAVEL');
      expect(aboveCurrent.isConclusive).toBe(false);
      expect(aboveCurrent.simplesCeilingWarning).toContain('Art. 3º, §9º-A');

      const aboveNext = calculateSimplesHibrido({
        ...baseInput,
        monthlyRevenue: 400_000,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-seguinte',
        externalSubnationalRate: 5,
      });
      expect(aboveNext.simplesApplicableInPeriod).toBe(false);
      expect(aboveNext.simulationStatus).toBe('simples-nao-aplicavel');
      expect(aboveNext.recommended).toBe('NAO_APLICAVEL');
    }
  });

  it('R$ 5.760.000,00 (exatamente +20% do teto): exclusão ano seguinte; R$ 5.760.000,01 e R$ 5.760.001,00: exclusão imediata no mês subsequente', () => {
    const at576 = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 480_000,
      rbt12Mode: 'manual',
      rbt12Manual: 5_760_000,
      rbaManual: 5_760_000,
      analysisHorizon: 'ano-corrente',
      externalSubnationalRate: 5,
    });
    expect(at576.simplesCeilingExceeded).toBe(true);
    expect(at576.simplesImmediateExclusion).toBe(false);
    expect(at576.simplesExclusionEffectTiming).toBe('ano-seguinte');
    expect(at576.recommended).toBe('NAO_APLICAVEL');
    expect(at576.simulationStatus).toBe('simples-nao-aplicavel');

    for (const rbt12Val of [5_760_000.01, 5_760_001]) {
      const above576 = calculateSimplesHibrido({
        ...baseInput,
        monthlyRevenue: 480_000,
        rbt12Mode: 'manual',
        rbt12Manual: rbt12Val,
        rbaManual: rbt12Val,
        analysisHorizon: 'ano-corrente',
        externalSubnationalRate: 5,
      });
      expect(above576.simplesCeilingExceeded).toBe(true);
      expect(above576.simplesImmediateExclusion).toBe(true);
      expect(above576.simplesExclusionEffectTiming).toBe('mes-subsequente');
      expect(above576.simplesApplicableInPeriod).toBe(false);
      expect(above576.simulationStatus).toBe('simples-nao-aplicavel');
      expect(above576.recommended).toBe('NAO_APLICAVEL');
      expect(above576.simplesCeilingWarning).toContain('Art. 3º, §9º');
    }
  });

  it('diferencia faturamento constante (estimado 12×) de faturamento variável (RBT12 + RBA manuais) e funciona em B2B e B2C', () => {
    // Caso 1: Mês de pico (R$ 400k), mas RBT12 e RBA efetivos são R$ 2.400.000 (dentro da 5ª faixa e do sublimite!)
    const seasonalLowRbt12 = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 400_000,
      rbt12Mode: 'manual',
      rbt12Manual: 2_400_000,
      rbaManual: 2_400_000,
      clientType: 'b2c',
    });
    expect(seasonalLowRbt12.rbt12Mode).toBe('manual');
    expect(seasonalLowRbt12.rbt12).toBe(2_400_000);
    expect(seasonalLowRbt12.rba).toBe(2_400_000);
    expect(seasonalLowRbt12.sublimitExceeded).toBe(false);
    expect(seasonalLowRbt12.simplesCeilingExceeded).toBe(false);
    expect(seasonalLowRbt12.simulationStatus).toBe('completa');
    expect(seasonalLowRbt12.porDentroClientCredit).toBe(0);
    expect(seasonalLowRbt12.hibridoClientCredit).toBe(0);
    expect(seasonalLowRbt12.recommended).toBe('POR_DENTRO');

    // Caso 2: Mês fraco (R$ 100k), mas RBT12 e RBA efetivos são R$ 4.500.000 (> R$ 4,32M -> sublimite imediato!)
    const seasonalHighRbt12 = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 100_000,
      rbt12Mode: 'manual',
      rbt12Manual: 4_500_000,
      rbaManual: 4_500_000,
      clientType: 'b2c',
      analysisHorizon: 'ano-corrente',
    });
    expect(seasonalHighRbt12.rbt12).toBe(4_500_000);
    expect(seasonalHighRbt12.sublimitImmediateEffect).toBe(true);
    expect(seasonalHighRbt12.requiresExternalSubnationalRate).toBe(true);
    expect(seasonalHighRbt12.simulationStatus).toBe('pendente-informacao');
    expect(seasonalHighRbt12.recommended).toBe('INDETERMINADO');

    // Mesmo caso 2 agora com ISS externo 5% informado (B2C)
    const seasonalHighRbt12Filled = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 100_000,
      rbt12Mode: 'manual',
      rbt12Manual: 4_500_000,
      rbaManual: 4_500_000,
      clientType: 'b2c',
      analysisHorizon: 'ano-corrente',
      externalSubnationalRate: 5,
    });
    expect(seasonalHighRbt12Filled.porDentroExternalSubnationalTax).toBe(5_000);
    expect(seasonalHighRbt12Filled.simulationStatus).toBe('completa');
    expect(seasonalHighRbt12Filled.porDentroClientCredit).toBe(0);
    expect(['POR_DENTRO', 'HIBRIDO']).toContain(seasonalHighRbt12Filled.recommended);

    // Caso 3: Modo estimado (12× mensal) sinaliza explicitamente `simulationStatus: 'estimada'`
    const estimated = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 50_000,
      rbt12Mode: 'estimado-mensal',
    });
    expect(estimated.rbt12).toBe(600_000);
    expect(estimated.rba).toBe(600_000);
    expect(estimated.rbaIsEstimated).toBe(true);
    expect(estimated.simulationStatus).toBe('estimada');
    expect(estimated.estimatedPremises.length).toBeGreaterThan(0);
  });

  it('separa estritamente RBT12 (faixa DAS) de RBA/RBAA (sublimite e exclusão) em cenários cruzados reais', () => {
    // Cenário cruzado 1: RBT12 = R$ 4,5M (6ª faixa do DAS), mas RBA = R$ 2,8M (NÃO ultrapassou sublimite no ano!)
    const highRbt12LowRba = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 200_000,
      rbt12Mode: 'manual',
      rbt12Manual: 4_500_000,
      rbaManual: 2_800_000,
      previousYearSublimitExceeded: false,
      analysisHorizon: 'ano-corrente',
    });
    expect(highRbt12LowRba.rbt12).toBe(4_500_000);
    expect(highRbt12LowRba.rba).toBe(2_800_000);
    expect(highRbt12LowRba.sublimitExceeded).toBe(false);
    expect(highRbt12LowRba.externalSubnationalAppliesNow).toBe(false);
    expect(highRbt12LowRba.requiresExternalSubnationalRate).toBe(false);
    expect(highRbt12LowRba.porDentroExternalSubnationalTax).toBe(0);
    expect(highRbt12LowRba.simulationStatus).toBe('completa');
    // 6ª faixa federal em R$ 4,5M (18,6%) + teto ISS 5ª faixa (5%) = 23,6% dentro do DAS (Art. 24 Res. CGSN 140/2018)
    expect(highRbt12LowRba.dasEffectiveRate).toBe(23.6);

    // Cenário cruzado 2: RBT12 = R$ 3,0M (5ª faixa), mas RBA = R$ 4,5M (> R$ 4,32M -> sublimite imediato no mês subsequente!)
    const lowRbt12HighRbaMissing = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 200_000,
      rbt12Mode: 'manual',
      rbt12Manual: 3_000_000,
      rbaManual: 4_500_000,
      analysisHorizon: 'ano-corrente',
    });
    expect(lowRbt12HighRbaMissing.sublimitExceeded).toBe(true);
    expect(lowRbt12HighRbaMissing.sublimitImmediateEffect).toBe(true);
    expect(lowRbt12HighRbaMissing.externalSubnationalAppliesNow).toBe(true);
    expect(lowRbt12HighRbaMissing.requiresExternalSubnationalRate).toBe(true);
    expect(lowRbt12HighRbaMissing.recommended).toBe('INDETERMINADO');

    // Mesmo cenário 2 com ISS externo de 5%: o DAS da 5ª faixa EXCLUI o percentual interno de ISS (33,5%) para evitar bitributação!
    const lowRbt12HighRbaFilled = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 200_000,
      rbt12Mode: 'manual',
      rbt12Manual: 3_000_000,
      rbaManual: 4_500_000,
      analysisHorizon: 'ano-corrente',
      externalSubnationalRate: 5,
    });
    // 5ª faixa Anexo III em 3M: eff = (3M*0.21 - 125.640)/3M = 16,812%; sem ISS (33,5%) -> federal = 16,812% * 66,5% = 11,18%
    expect(lowRbt12HighRbaFilled.dasEffectiveRate).toBe(11.18);
    expect(lowRbt12HighRbaFilled.porDentroExternalSubnationalTax).toBe(10_000); // 5% de 200k
    expect(lowRbt12HighRbaFilled.simulationStatus).toBe('completa');

    // Cenário cruzado 3: RBT12 = R$ 2,0M e RBA = R$ 1,2M, mas empresa já excedeu R$ 3,6M no ano anterior (RBAA)
    const prevYearSublimit = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 150_000,
      rbt12Mode: 'manual',
      rbt12Manual: 2_000_000,
      rbaManual: 1_200_000,
      previousYearSublimitExceeded: true,
      analysisHorizon: 'ano-corrente',
    });
    expect(prevYearSublimit.sublimitExceeded).toBe(true);
    expect(prevYearSublimit.externalSubnationalAppliesNow).toBe(true);
    expect(prevYearSublimit.requiresExternalSubnationalRate).toBe(true);
    expect(prevYearSublimit.recommended).toBe('INDETERMINADO');

    // Cenário cruzado 4: RBT12 = R$ 3,2M, mas RBA = R$ 4,9M -> exclusão disparada pela RBA (> R$ 4,8M)!
    const lowRbt12CeilingRba = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 400_000,
      rbt12Mode: 'manual',
      rbt12Manual: 3_200_000,
      rbaManual: 4_900_000,
      externalSubnationalRate: 5,
    });
    expect(lowRbt12CeilingRba.simplesCeilingExceeded).toBe(true);
    expect(lowRbt12CeilingRba.recommended).toBe('NAO_APLICAVEL');
    expect(lowRbt12CeilingRba.simulationStatus).toBe('simples-nao-aplicavel');

    // Cenário cruzado 5: RBT12 = R$ 4,9M, mas RBA = R$ 2,0M -> não disparou limite geral no ano corrente!
    const highRbt12SafeRba = calculateSimplesHibrido({
      ...baseInput,
      monthlyRevenue: 200_000,
      rbt12Mode: 'manual',
      rbt12Manual: 4_900_000,
      rbaManual: 2_000_000,
    });
    expect(highRbt12SafeRba.simplesCeilingExceeded).toBe(false);
    expect(highRbt12SafeRba.sublimitExceeded).toBe(false);
    expect(highRbt12SafeRba.simulationStatus).toBe('completa');
  });
});
