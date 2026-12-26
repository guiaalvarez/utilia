import { describe, expect, it } from 'vitest';
import { buildMarginSensitivity } from '../reformaScenarios';
import {
  calculateReformaTransition,
  calculateSimplesHibrido,
  describeRbt12Window,
  normalizeSimplesPeriod,
  SIMPLES_BRACKETS_BY_PERIOD,
  SIMPLES_ISS_CAP_BY_PERIOD,
  SimplesTablePeriod,
} from '../reformaTributaria';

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
      rbaaConfirmedNoExcess: true,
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
      rbaaConfirmedNoExcess: true,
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
      rbaaConfirmedNoExcess: true,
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
    rbaaConfirmedNoExcess: true,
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

describe('Quinta Rodada — RBAA (Sublimite e Limite Geral), PA Mensal, Proporcionalização, Tabelas 2026–2033 e Janela RBT12', () => {
  const basePaInput = {
    monthlyRevenue: 150_000,
    anexo: 'anexo3' as const,
    creditablePurchases: 30_000,
    clientType: 'b2b' as const,
    sectorReduction: 'padrao' as const,
    pricingMode: 'manter-margem' as const,
    simplesPeriod: '2026' as const,
    paYear: 2026,
    paMonth: 6,
    rbt12Mode: 'manual' as const,
    rbaaConfirmedNoExcess: true,
    cbsRefRate: 10.5,
    ibsRefRate: 16.0,
  };

  describe('§6.1 e §6.2 — RBAA (Sublimite e Limite Geral, ≤ 20% e > 20%) e combinações RBA × RBAA', () => {
    it('RBAA abaixo dos limites com RBA abaixo dos limites: enquadramento pleno dentro do DAS', () => {
      const res = calculateSimplesHibrido({
        ...basePaInput,
        rbt12Manual: 2_000_000,
        rbaManual: 1_000_000,
        rbaaManual: 3_600_000, // Exatamente no sublimite no ano anterior -> dentro!
      });
      expect(res.rbaa).toBe(3_600_000);
      expect(res.rbaaSublimitStatus).toBe('dentro');
      expect(res.rbaaCeilingStatus).toBe('dentro');
      expect(res.previousYearSublimitExceeded).toBe(false);
      expect(res.previousYearCeilingExceeded).toBe(false);
      expect(res.externalSubnationalAppliesNow).toBe(false);
      expect(res.simplesApplicableInPeriod).toBe(true);
      expect(res.simulationStatus).toBe('completa');
    });

    it('RBA atual baixa (R$ 1M), mas RBAA excedeu sublimite em até 20% (R$ 3.600.000,01 e R$ 4.320.000,00): ICMS/ISS fora do DAS desde 01/01', () => {
      for (const rbaaVal of [3_600_000.01, 4_320_000]) {
        const missing = calculateSimplesHibrido({
          ...basePaInput,
          rbt12Manual: 2_000_000,
          rbaManual: 1_000_000,
          rbaaManual: rbaaVal,
        });
        expect(missing.rbaaSublimitStatus).toBe('excesso-ate-20');
        expect(missing.rbaaCeilingStatus).toBe('dentro');
        expect(missing.previousYearSublimitExceeded).toBe(true);
        expect(missing.previousYearCeilingExceeded).toBe(false);
        expect(missing.sublimitEffectTiming).toBe('vigente-desde-janeiro-rbaa');
        expect(missing.sublimitEffectStartLabel).toBe('01/01/2026');
        expect(missing.externalSubnationalAppliesNow).toBe(true);
        expect(missing.requiresExternalSubnationalRate).toBe(true);
        expect(missing.simulationStatus).toBe('pendente-informacao');
        expect(missing.recommended).toBe('INDETERMINADO');

        const complete = calculateSimplesHibrido({
          ...basePaInput,
          rbt12Manual: 2_000_000,
          rbaManual: 1_000_000,
          rbaaManual: rbaaVal,
          externalSubnationalRate: 5,
        });
        expect(complete.porDentroExternalSubnationalTax).toBe(7_500); // 5% de 150k
        expect(complete.simulationStatus).toBe('completa');
        expect(complete.isConclusive).toBe(true);
        expect(['POR_DENTRO', 'HIBRIDO', 'EMPATE']).toContain(complete.recommended);
      }
    });

    it('RBA atual baixa, mas RBAA excedeu sublimite em mais de 20% (R$ 4.320.000,01 até R$ 4.800.000,00): impedimento já vinha do ano anterior e segue ativo', () => {
      for (const rbaaVal of [4_320_000.01, 4_800_000]) {
        const res = calculateSimplesHibrido({
          ...basePaInput,
          rbt12Manual: 2_500_000,
          rbaManual: 900_000,
          rbaaManual: rbaaVal,
          externalSubnationalRate: 5,
        });
        expect(res.rbaaSublimitStatus).toBe('excesso-acima-20');
        expect(res.rbaaCeilingStatus).toBe('dentro');
        expect(res.previousYearSublimitExceeded).toBe(true);
        expect(res.previousYearCeilingExceeded).toBe(false);
        expect(res.externalSubnationalAppliesNow).toBe(true);
        expect(res.simplesApplicableInPeriod).toBe(true);
        expect(res.rbaaConsequenceNote).toContain('mais de 20%');
        expect(res.simulationStatus).toBe('completa');
      }
    });

    it('RBA atual baixa (R$ 500k), mas RBAA excedeu limite geral (R$ 4.800.000,01 ≤ 20% ou R$ 5.760.000,01 > 20%): empresa JÁ EXCLUÍDA no ano corrente', () => {
      // Excesso até 20% na RBAA (R$ 4.800.000,01 e R$ 5.760.000,00) -> excluída desde 01/01/2026
      for (const rbaaVal of [4_800_000.01, 5_760_000]) {
        const res = calculateSimplesHibrido({
          ...basePaInput,
          rbt12Manual: 2_000_000,
          rbaManual: 500_000,
          rbaaManual: rbaaVal,
          externalSubnationalRate: 5,
        });
        expect(res.rbaaCeilingStatus).toBe('excesso-ate-20');
        expect(res.previousYearCeilingExceeded).toBe(true);
        expect(res.simplesCeilingExceeded).toBe(true);
        expect(res.simplesExclusionEffectTiming).toBe('vigente-desde-janeiro-rbaa');
        expect(res.simplesExclusionStartLabel).toBe('01/01/2026');
        expect(res.simplesExcludedInCurrentPa).toBe(true);
        expect(res.simplesApplicableInPeriod).toBe(false);
        expect(res.simulationStatus).toBe('simples-nao-aplicavel');
        expect(res.recommended).toBe('NAO_APLICAVEL');
        expect(res.isConclusive).toBe(false);
      }

      // Excesso acima de 20% na RBAA (R$ 5.760.000,01) -> exclusão já iniciou em 2025 e vigora em todo 2026
      const resAbove20 = calculateSimplesHibrido({
        ...basePaInput,
        rbt12Manual: 2_000_000,
        rbaManual: 500_000,
        rbaaManual: 5_760_000.01,
        externalSubnationalRate: 5,
      });
      expect(resAbove20.rbaaCeilingStatus).toBe('excesso-acima-20');
      expect(resAbove20.previousYearCeilingExceeded).toBe(true);
      expect(resAbove20.simplesApplicableInPeriod).toBe(false);
      expect(resAbove20.simplesExcludedInCurrentPa).toBe(true);
      expect(resAbove20.simulationStatus).toBe('simples-nao-aplicavel');
      expect(resAbove20.recommended).toBe('NAO_APLICAVEL');
      expect(resAbove20.rbaaConsequenceNote).toContain('mais de 20%');
    });

    it('RBAA proporcional quando empresa abriu no ano anterior (2025-07-01 -> 6 meses -> limite R$ 2,4M)', () => {
      // Abriu em jul/2025 (6 meses em 2025): teto proporcional de 2025 era R$ 2.400.000,00!
      // RBAA 2025 = R$ 2.500.000,00 -> excedeu em ≤ 20% o limite proporcional de 2025 -> excluída em 01/01/2026!
      const res = calculateSimplesHibrido({
        ...basePaInput,
        paYear: 2026,
        paMonth: 3,
        activityStartDate: '2025-07-01',
        rbt12Manual: 2_500_000,
        rbaManual: 600_000,
        rbaaManual: 2_500_000,
      });
      expect(res.isOpeningYear).toBe(false);
      expect(res.rbaaEffectiveSublimit).toBe(1_800_000);
      expect(res.rbaaEffectiveCeiling).toBe(2_400_000);
      expect(res.rbaaCeilingStatus).toBe('excesso-ate-20');
      expect(res.previousYearCeilingExceeded).toBe(true);
      expect(res.simplesApplicableInPeriod).toBe(false);
      expect(res.recommended).toBe('NAO_APLICAVEL');
    });
  });

  describe('§6.3 — Período de Apuração (PA) e mês do excesso (NUNCA aplicar efeito no próprio mês do excesso)', () => {
    it('excesso > 20% do sublimite no início do ano (PA 01/2026): NÃO aplica em janeiro; efeito começa em 01/02/2026', () => {
      const jan = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 1,
        rbt12Manual: 4_400_000,
        rbaManual: 4_400_000,
      });
      expect(jan.sublimitImmediateEffect).toBe(true);
      expect(jan.sublimitEffectTiming).toBe('mes-subsequente');
      expect(jan.sublimitEffectStartLabel).toBe('01/02/2026');
      expect(jan.externalSubnationalAppliesNow).toBe(false);
      expect(jan.subnationalRemainsInDasThisYear).toBe(true);
      expect(jan.requiresExternalSubnationalRate).toBe(false);
      expect(jan.porDentroExternalSubnationalTax).toBe(0);
      expect(jan.simulationStatus).toBe('completa');
    });

    it('excesso > 20% do sublimite no meio do ano: sem efeito no próprio mês (06/2026), ativo no mês subsequente (07/2026)', () => {
      // Próprio mês do excesso (PA 06/2026, excesso em 06/2026) -> ainda dentro do DAS!
      const sameMonth = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 6,
        sublimitExcessMonth: 6,
        rbt12Manual: 4_500_000,
        rbaManual: 4_500_000,
      });
      expect(sameMonth.sublimitEffectStartLabel).toBe('01/07/2026');
      expect(sameMonth.externalSubnationalAppliesNow).toBe(false);
      expect(sameMonth.subnationalRemainsInDasThisYear).toBe(true);
      expect(sameMonth.porDentroExternalSubnationalTax).toBe(0);
      expect(sameMonth.simulationStatus).toBe('completa');

      // Mês subsequente (PA 07/2026, excesso em 06/2026) -> efeito ATIVO em julho!
      const nextMonthMissing = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 7,
        sublimitExcessMonth: 6,
        rbt12Manual: 4_500_000,
        rbaManual: 4_500_000,
      });
      expect(nextMonthMissing.externalSubnationalAppliesNow).toBe(true);
      expect(nextMonthMissing.requiresExternalSubnationalRate).toBe(true);
      expect(nextMonthMissing.simulationStatus).toBe('pendente-informacao');
      expect(nextMonthMissing.recommended).toBe('INDETERMINADO');

      const nextMonthWithRate = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 7,
        sublimitExcessMonth: 6,
        rbt12Manual: 4_500_000,
        rbaManual: 4_500_000,
        externalSubnationalRate: 5,
      });
      expect(nextMonthWithRate.externalSubnationalAppliesNow).toBe(true);
      expect(nextMonthWithRate.porDentroExternalSubnationalTax).toBe(7_500);
      expect(nextMonthWithRate.simulationStatus).toBe('completa');
    });

    it('excesso > 20% do sublimite no último mês do ano (PA 12/2026, excesso em 12/2026): NÃO aplica em dezembro; efeito só em 01/01/2027', () => {
      const dec = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 12,
        sublimitExcessMonth: 12,
        rbt12Manual: 4_500_000,
        rbaManual: 4_500_000,
      });
      expect(dec.sublimitEffectTiming).toBe('ano-seguinte');
      expect(dec.sublimitEffectStartLabel).toBe('01/01/2027');
      expect(dec.externalSubnationalAppliesNow).toBe(false);
      expect(dec.subnationalRemainsInDasThisYear).toBe(true);
      expect(dec.simulationStatus).toBe('completa');
    });

    it('excesso > 20% do sublimite em PA >= fevereiro sem informar mês do excesso -> INDETERMINADO (pendente-informacao)', () => {
      const unknown = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 8,
        sublimitExcessMonth: null,
        rbt12Manual: 4_500_000,
        rbaManual: 4_500_000,
        externalSubnationalRate: 5,
      });
      expect(unknown.requiresSublimitExcessMonth).toBe(true);
      expect(unknown.simulationStatus).toBe('pendente-informacao');
      expect(unknown.recommended).toBe('INDETERMINADO');
      expect(unknown.isConclusive).toBe(false);
      expect(unknown.missingFields.some((f) => f.includes('Mês em que a RBA ultrapassou'))).toBe(true);
    });

    it('excesso > 20% do limite geral no próprio mês do PA vs mês anterior: distingue último DAS (06/2026) de já excluído (07/2026)', () => {
      const sameMonth = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 6,
        ceilingExcessMonth: 6,
        rbt12Manual: 4_800_000,
        rbaManual: 5_800_000,
      });
      expect(sameMonth.simplesCeilingExceeded).toBe(true);
      expect(sameMonth.simplesExcludedInCurrentPa).toBe(false);
      expect(sameMonth.simplesApplicableInPeriod).toBe(true); // Último DAS em 06/2026
      expect(sameMonth.simplesExclusionStartLabel).toBe('01/07/2026');
      expect(sameMonth.recommended).toBe('NAO_APLICAVEL');

      const nextMonth = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 7,
        ceilingExcessMonth: 6,
        rbt12Manual: 4_800_000,
        rbaManual: 5_800_000,
      });
      expect(nextMonth.simplesExcludedInCurrentPa).toBe(true);
      expect(nextMonth.simplesApplicableInPeriod).toBe(false);
      expect(nextMonth.simplesExclusionStartLabel).toBe('01/07/2026');
      expect(nextMonth.recommended).toBe('NAO_APLICAVEL');
    });
  });

  describe('§6.4 — Início de atividade: limites proporcionais, tolerância de 20% e efeitos retroativos (Art. 3º §§ 2º, 10–12 LC 123/06)', () => {
    it('calcula limites proporcionais exatos para diferentes meses de abertura (julho = 6m, outubro = 3m, dezembro = 1m)', () => {
      // Abertura em 15/07/2026 (6 meses ativos em 2026: jul..dez)
      // Sublimite proporcional = 1.800.000 (+20% = 2.160.000); Limite geral = 2.400.000 (+20% = 2.880.000)
      const jul = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 10,
        activityStartDate: '2026-07-15',
        rbt12Manual: 1_800_000,
        rbaManual: 1_800_000, // Exatamente no sublimite proporcional -> dentro!
      });
      expect(jul.isOpeningYear).toBe(true);
      expect(jul.activeMonthsInYear).toBe(6);
      expect(jul.effectiveSublimit).toBe(1_800_000);
      expect(jul.effectiveSublimitTolerance20).toBe(2_160_000);
      expect(jul.effectiveGeneralCeiling).toBe(2_400_000);
      expect(jul.effectiveGeneralCeilingTolerance20).toBe(2_880_000);
      expect(jul.sublimitExceeded).toBe(false);
      expect(jul.simplesCeilingExceeded).toBe(false);
      expect(jul.simulationStatus).toBe('completa');

      // Abertura em 01/10/2026 (3 meses ativos): sublimite = 900k (+20% = 1.080k); teto = 1.200k (+20% = 1.440k)
      const oct = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 11,
        activityStartDate: '2026-10-01',
        rbt12Manual: 900_000,
        rbaManual: 900_000,
      });
      expect(oct.activeMonthsInYear).toBe(3);
      expect(oct.effectiveSublimit).toBe(900_000);
      expect(oct.effectiveSublimitTolerance20).toBe(1_080_000);
      expect(oct.effectiveGeneralCeiling).toBe(1_200_000);
      expect(oct.effectiveGeneralCeilingTolerance20).toBe(1_440_000);

      // Abertura em 20/12/2026 (1 mês ativo — fração de mês conta como mês cheio): sublimite = 300k; teto = 400k
      const dec = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 12,
        activityStartDate: '2026-12-20',
        rbt12Manual: 300_000,
        rbaManual: 300_000,
      });
      expect(dec.activeMonthsInYear).toBe(1);
      expect(dec.effectiveSublimit).toBe(300_000);
      expect(dec.effectiveGeneralCeiling).toBe(400_000);
    });

    it('início de atividade: excesso ≤ 20% do sublimite proporcional NÃO retroage (efeito 01/01 seguinte); excesso > 20% RETROAGE ao início', () => {
      // Abertura jul/2026 (6m): sublimite = 1,8M, +20% = 2,16M
      // RBA = R$ 2.160.000,00 (exatamente +20%) -> NÃO retroage! ISS permanece no DAS em 2026, sai em 01/01/2027
      const within20 = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 11,
        activityStartDate: '2026-07-10',
        rbt12Manual: 2_160_000,
        rbaManual: 2_160_000,
        analysisHorizon: 'ano-corrente',
      });
      expect(within20.sublimitExceeded).toBe(true);
      expect(within20.sublimitImmediateEffect).toBe(false);
      expect(within20.sublimitEffectTiming).toBe('ano-seguinte');
      expect(within20.sublimitEffectStartLabel).toBe('01/01/2027');
      expect(within20.externalSubnationalAppliesNow).toBe(false);
      expect(within20.simulationStatus).toBe('completa');

      // RBA = R$ 2.160.000,01 (> 20%) -> RETROATIVO a 10/07/2026! Exige alíquota externa imediatamente
      const above20 = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 11,
        activityStartDate: '2026-07-10',
        rbt12Manual: 2_160_000.01,
        rbaManual: 2_160_000.01,
        analysisHorizon: 'ano-corrente',
      });
      expect(above20.sublimitImmediateEffect).toBe(true);
      expect(above20.sublimitEffectTiming).toBe('retroativo-inicio-atividade');
      expect(above20.sublimitEffectStartLabel).toBe('Retroativo a 10/07/2026');
      expect(above20.externalSubnationalAppliesNow).toBe(true);
      expect(above20.requiresExternalSubnationalRate).toBe(true);
      expect(above20.recommended).toBe('INDETERMINADO');
    });

    it('início de atividade: excesso ≤ 20% do limite geral proporcional exclui no ano seguinte; excesso > 20% exclui RETROATIVAMENTE', () => {
      // Abertura jul/2026 (6m): limite geral = 2,4M, +20% = 2,88M
      const within20 = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 11,
        activityStartDate: '2026-07-10',
        rbt12Manual: 2_500_000,
        rbaManual: 2_880_000, // Exatamente +20% -> sem retroatividade, exclusão 01/01/2027
      });
      expect(within20.simplesCeilingExceeded).toBe(true);
      expect(within20.simplesImmediateExclusion).toBe(false);
      expect(within20.simplesExclusionEffectTiming).toBe('ano-seguinte');
      expect(within20.simplesExclusionStartLabel).toBe('01/01/2027');
      expect(within20.simplesApplicableInPeriod).toBe(true);
      expect(within20.recommended).toBe('NAO_APLICAVEL');

      const above20 = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 11,
        activityStartDate: '2026-07-10',
        rbt12Manual: 2_880_000.01,
        rbaManual: 2_880_000.01, // > 20% -> RETROATIVO a 10/07/2026!
      });
      expect(above20.simplesCeilingExceeded).toBe(true);
      expect(above20.simplesImmediateExclusion).toBe(true);
      expect(above20.simplesExclusionEffectTiming).toBe('retroativo-inicio-atividade');
      expect(above20.simplesExclusionStartLabel).toBe('Retroativo a 10/07/2026');
      expect(above20.simplesExcludedInCurrentPa).toBe(true);
      expect(above20.simplesApplicableInPeriod).toBe(false);
      expect(above20.simulationStatus).toBe('simples-nao-aplicavel');
      expect(above20.recommended).toBe('NAO_APLICAVEL');
    });

    it('rejeita data de início de atividade inexistente (2026-02-31) ou posterior ao PA como INDETERMINADO', () => {
      const invalidDate = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 6,
        activityStartDate: '2026-02-31',
        rbt12Manual: 500_000,
        rbaManual: 500_000,
      });
      expect(invalidDate.simulationStatus).toBe('pendente-informacao');
      expect(invalidDate.recommended).toBe('INDETERMINADO');
      expect(invalidDate.missingFields[0]).toContain('inválida');

      const futureStart = calculateSimplesHibrido({
        ...basePaInput,
        paMonth: 4,
        activityStartDate: '2026-07-01',
        rbt12Manual: 500_000,
        rbaManual: 500_000,
      });
      expect(futureStart.simulationStatus).toBe('pendente-informacao');
      expect(futureStart.recommended).toBe('INDETERMINADO');
      expect(futureStart.missingFields[0]).toContain('posterior ao PA');
    });
  });

  describe('§6.5 — Tabelas próprias 2026, 2027, 2028 e 2033 + Janela RBT12', () => {
    it('usa tabelas distintas entre 2026 (LC 123/06) e 2027–2028 (LC 214/227 + CGSN 196/199) com 6ª faixa -0,10 p.p. e Anexo V corrigido', () => {
      // 2026 Anexo V faixas 3, 4 e 5 conferidas no Planalto (lcp123.htm)
      expect(SIMPLES_BRACKETS_BY_PERIOD['2026'].tables.anexo5[2].consumptionShare).toBe(0.3715);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2026'].tables.anexo5[3].consumptionShare).toBe(0.4015);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2026'].tables.anexo5[4].consumptionShare).toBe(0.4065);

      // 2027 e 2028 têm 6ª faixa distinta de 2026 em todos os anexos (I: 18,9%, III: 32,9%, V: 30,4%)
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables).not.toBe(SIMPLES_BRACKETS_BY_PERIOD['2026'].tables);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo1[5].rate).toBe(0.189);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo3[5].rate).toBe(0.329);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo5[5].rate).toBe(0.304);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo1[0].ibsShare).toBe(0.0017);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo3[1].ibsShare).toBe(0.0019);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo5[3].ibsShare).toBe(0.0021);

      // Compara alíquota efetiva da 6ª faixa (RBT12 = R$ 4.000.000,00 com ISS externo ativo) entre 2026 e 2027/2028
      const y2026 = calculateSimplesHibrido({
        ...basePaInput,
        simplesPeriod: '2026',
        paYear: 2026,
        paMonth: 7,
        sublimitExcessMonth: 6,
        rbt12Manual: 4_000_000,
        rbaManual: 4_400_000,
        externalSubnationalRate: 5,
      });
      const y2027 = calculateSimplesHibrido({
        ...basePaInput,
        simplesPeriod: '2027',
        paYear: 2027,
        paMonth: 7,
        sublimitExcessMonth: 6,
        rbt12Manual: 4_000_000,
        rbaManual: 4_400_000,
        externalSubnationalRate: 5,
      });
      const y2028 = calculateSimplesHibrido({
        ...basePaInput,
        simplesPeriod: '2028',
        paYear: 2028,
        paMonth: 7,
        sublimitExcessMonth: 6,
        rbt12Manual: 4_000_000,
        rbaManual: 4_400_000,
        externalSubnationalRate: 5,
      });

      // Anexo III 6ª faixa em 4M: 2026 = (4M*0.33 - 648k)/4M = 16,80%; 2027/2028 = (4M*0.329 - 648k)/4M = 16,70%
      expect(y2026.dasEffectiveRate).toBe(16.8);
      expect(y2027.dasEffectiveRate).toBe(16.7);
      expect(y2028.dasEffectiveRate).toBe(16.7);
      expect(y2026.dasConsumptionSharePercent).toBe(19.5);
      expect(y2027.dasConsumptionSharePercent).toBe(19.29);
      expect(y2027.simplesTableStatus).toBe('official-transition-2027');
      expect(y2028.simplesTableStatus).toBe('official-transition-2028');
      expect(y2027.simulationStatus).toBe('completa');
      expect(y2028.simulationStatus).toBe('completa');

      // Jan–fev/2027: por ambiguidade normativa entre vigência nominal das Res. CGSN 196/199 (01/01/2027)
      // e dispensa operacional até 28/02/2027 (Comunicado RFB/CGIBS 23–24/12/2026), fica INDETERMINADO
      // embora o motor calcule os valores de referência com a tabela legada de 2026.
      const feb2027 = calculateSimplesHibrido({
        ...basePaInput,
        simplesPeriod: '2027',
        paYear: 2027,
        paMonth: 2,
        rbt12Manual: 1_200_000,
        rbaManual: 200_000,
      });
      expect(feb2027.simulationStatus).toBe('depende-regulamentacao');
      expect(feb2027.recommended).toBe('INDETERMINADO');
      expect(feb2027.isConclusive).toBe(false);
      expect(feb2027.effectiveDasTableUsed).toBe('2026');
      expect(feb2027.estimatedPremises.some((p) => p.includes('01/03/2027'))).toBe(true);
    });

    it('período 2033 sinaliza explicitamente depende-regulamentacao / INDETERMINADO (sem recomendação definitiva)', () => {
      const y2033 = calculateSimplesHibrido({
        ...basePaInput,
        simplesPeriod: '2033',
        paYear: 2033,
        paMonth: 6,
        rbt12Manual: 1_200_000,
        rbaManual: 600_000,
      });
      expect(y2033.simplesTableStatus).toBe('pending-regulation-2033');
      expect(y2033.simulationStatus).toBe('depende-regulamentacao');
      expect(y2033.recommended).toBe('INDETERMINADO');
      expect(y2033.isConclusive).toBe(false);
      expect(y2033.dasConsumptionBreakdownLabel).toContain('IBS');
      expect(y2033.porDentroDasTotal).toBeGreaterThan(0);
    });

    it('calcula a janela legal exata da RBT12 em 2026 (M-12..M-1), 2027+ (defasagem 1 mês: M-13..M-2) e início de atividade', () => {
      const w2026 = describeRbt12Window(2026, 3, null);
      expect(w2026.rule).toBe('12-meses-imediatamente-anteriores');
      expect(w2026.label).toContain('mar/2025 a fev/2026');

      const w2027 = describeRbt12Window(2027, 3, null);
      expect(w2027.rule).toBe('12-meses-anteriores-ao-mes-anterior');
      expect(w2027.label).toContain('fev/2026 a jan/2027');
      expect(w2027.label).toContain('fev/2027 fica fora');

      const wOpening1 = describeRbt12Window(2026, 7, { year: 2026, month: 7, day: 10 });
      expect(wOpening1.rule).toBe('proporcional-inicio-atividade');
      expect(wOpening1.label).toContain('1º mês');

      const wOpening4 = describeRbt12Window(2026, 10, { year: 2026, month: 7, day: 10 });
      expect(wOpening4.rule).toBe('proporcional-inicio-atividade');
      expect(wOpening4.label).toContain('4º mês');
      expect(wOpening4.label).toContain('3 mês(es) anterior(es)');
    });
  });

  describe('buildMarginSensitivity — rótulos exatos e fração decimal', () => {
    it('preserva 2,5% sem arredondar para 3% e não afirma -15 p.p. quando limitado ao piso de 5%', () => {
      const rows = buildMarginSensitivity({
        monthlyRevenue: 40_000,
        creditablePurchases: 1_000, // 2,5%
        currentRegime: 'presumido-servicos',
        currentSubnationalRate: 5,
        sectorReduction: 'padrao',
        cbsRefRate: 10.5,
        ibsRefRate: 16.0,
      });

      const currentRow = rows.find((r) => r.label.includes('Cenário atual'));
      const floorRow = rows.find((r) => r.purchaseRatioPercent === 5);

      expect(currentRow?.purchaseRatioPercent).toBe(2.5);
      expect(floorRow?.label).toContain('+2,5 p.p.');
      expect(floorRow?.label).not.toContain('15 p.p.');
    });
  });

  describe('Travas permanentes de integridade normativa (Etapa 1–4)', () => {
    const ALL_PERIODS: SimplesTablePeriod[] = [
      '2026',
      '2027',
      '2028',
      '2029',
      '2030',
      '2031',
      '2032',
      '2033',
    ];

    it('soma exatamente 100% nas repartições tributárias de todas as 144 faixas (8 anos × 3 anexos × 6 faixas)', () => {
      for (const period of ALL_PERIODS) {
        const meta = SIMPLES_BRACKETS_BY_PERIOD[period];
        expect(meta).toBeDefined();
        for (const anexo of ['anexo1', 'anexo3', 'anexo5'] as const) {
          const rows = meta.tables[anexo];
          expect(rows).toHaveLength(6);
          rows.forEach((row, idx) => {
            const sum =
              period === '2033'
                ? row.federalConsumptionShare + row.ibsShare + row.nonConsumptionShare
                : row.federalConsumptionShare +
                  row.subnationalShare +
                  row.ibsShare +
                  row.nonConsumptionShare;
            expect(
              Math.abs(sum - 1),
              `${period} ${anexo} faixa ${idx + 1} soma=${sum}`,
            ).toBeLessThan(0.0002);
          });
        }
      }
    });

    it('suporta 2029–2032 individualmente sem redirecionar para 2033 e aplica teto progressivo de ISS (Res. CGSN 199/2026)', () => {
      expect(normalizeSimplesPeriod(undefined, 2029)).toBe('2029');
      expect(normalizeSimplesPeriod(undefined, 2030)).toBe('2030');
      expect(normalizeSimplesPeriod(undefined, 2031)).toBe('2031');
      expect(normalizeSimplesPeriod(undefined, 2032)).toBe('2032');
      expect(normalizeSimplesPeriod(undefined, 2033)).toBe('2033');
      expect(() => normalizeSimplesPeriod(undefined, 2025)).toThrow();
      expect(() => normalizeSimplesPeriod(undefined, 2034)).toThrow();

      expect(SIMPLES_ISS_CAP_BY_PERIOD['2029']).toBe(0.045);
      expect(SIMPLES_ISS_CAP_BY_PERIOD['2030']).toBe(0.04);
      expect(SIMPLES_ISS_CAP_BY_PERIOD['2031']).toBe(0.035);
      expect(SIMPLES_ISS_CAP_BY_PERIOD['2032']).toBe(0.03);
      expect(SIMPLES_ISS_CAP_BY_PERIOD['2033']).toBe(0);

      for (const year of ['2029', '2030', '2031', '2032'] as const) {
        const res = calculateSimplesHibrido({
          monthlyRevenue: 50_000,
          anexo: 'anexo5',
          creditablePurchases: 10_000,
          clientType: 'b2b',
          sectorReduction: 'padrao',
          simplesPeriod: year,
          paYear: Number(year),
          paMonth: 6,
          rbaaConfirmedNoExcess: true,
          cbsRefRate: 10.5,
          ibsRefRate: 16.0,
        });
        expect(res.simplesPeriod).toBe(year);
        expect(res.simplesTableStatus).toBe('pending-regulation-transition');
        expect(res.simulationStatus).toBe('depende-regulamentacao');
        expect(res.recommended).toBe('INDETERMINADO');
        expect(res.isConclusive).toBe(false);
      }

      // Garante que a parcela de IBS cresce monotonicamente de 2029 a 2032 no Anexo V 1ª faixa
      const ibs2029 = SIMPLES_BRACKETS_BY_PERIOD['2029'].tables.anexo5[0].ibsShare;
      const ibs2030 = SIMPLES_BRACKETS_BY_PERIOD['2030'].tables.anexo5[0].ibsShare;
      const ibs2031 = SIMPLES_BRACKETS_BY_PERIOD['2031'].tables.anexo5[0].ibsShare;
      const ibs2032 = SIMPLES_BRACKETS_BY_PERIOD['2032'].tables.anexo5[0].ibsShare;
      expect(ibs2029).toBeLessThan(ibs2030);
      expect(ibs2030).toBeLessThan(ibs2031);
      expect(ibs2031).toBeLessThan(ibs2032);
    });

    it('bloqueia conclusão (INDETERMINADO) para empresa já ativa sem RBAA nem confirmação explícita', () => {
      const semRbaa = calculateSimplesHibrido({
        monthlyRevenue: 30_000,
        anexo: 'anexo3',
        creditablePurchases: 5_000,
        clientType: 'b2b',
        sectorReduction: 'padrao',
        simplesPeriod: '2026',
        paYear: 2026,
        paMonth: 6,
        cbsRefRate: 10.5,
        ibsRefRate: 16.0,
      });
      expect(semRbaa.requiresRbaaConfirmation).toBe(true);
      expect(semRbaa.isConclusive).toBe(false);
      expect(semRbaa.recommended).toBe('INDETERMINADO');
      expect(semRbaa.simulationStatus).toBe('pendente-informacao');

      const comConfirmacao = calculateSimplesHibrido({
        monthlyRevenue: 30_000,
        anexo: 'anexo3',
        creditablePurchases: 5_000,
        clientType: 'b2b',
        sectorReduction: 'padrao',
        simplesPeriod: '2026',
        paYear: 2026,
        paMonth: 6,
        rbaaConfirmedNoExcess: true,
        cbsRefRate: 10.5,
        ibsRefRate: 16.0,
      });
      expect(comConfirmacao.requiresRbaaConfirmation).toBe(false);
      expect(comConfirmacao.isConclusive).toBe(true);
      expect(['POR_DENTRO', 'HIBRIDO', 'EMPATE']).toContain(comConfirmacao.recommended);
    });

    it('aplica caminho de cálculo real distinto entre fev/2027 (legado 2026) e mar/2027 (CBS+IBS 2027)', () => {
      const fev2027 = calculateSimplesHibrido({
        monthlyRevenue: 350_000,
        anexo: 'anexo3',
        creditablePurchases: 50_000,
        clientType: 'b2b',
        sectorReduction: 'padrao',
        simplesPeriod: '2027',
        paYear: 2027,
        paMonth: 2,
        rbt12Mode: 'manual',
        rbt12Manual: 4_200_000,
        rbaManual: 700_000,
        rbaaConfirmedNoExcess: true,
        cbsRefRate: 10.5,
        ibsRefRate: 16.0,
      });
      const mar2027 = calculateSimplesHibrido({
        monthlyRevenue: 350_000,
        anexo: 'anexo3',
        creditablePurchases: 50_000,
        clientType: 'b2b',
        sectorReduction: 'padrao',
        simplesPeriod: '2027',
        paYear: 2027,
        paMonth: 3,
        rbt12Mode: 'manual',
        rbt12Manual: 4_200_000,
        rbaManual: 1_050_000,
        rbaaConfirmedNoExcess: true,
        cbsRefRate: 10.5,
        ibsRefRate: 16.0,
      });

      expect(fev2027.isJanFeb2027Deferred).toBe(true);
      expect(fev2027.effectiveDasTableUsed).toBe('2026');
      expect(fev2027.dasConsumptionBreakdownLabel).toContain('PIS/COFINS');

      expect(mar2027.isJanFeb2027Deferred).toBe(false);
      expect(mar2027.effectiveDasTableUsed).toBe('2027');
      expect(mar2027.dasConsumptionBreakdownLabel).toContain('CBS');

      // Na 6ª faixa do Anexo III, 2026 (33,00%) != 2027 (32,90%), provando cálculo realmente distinto
      expect(fev2027.porDentroDasTotal).not.toBe(mar2027.porDentroDasTotal);
    });

    it('restaura a 6ª faixa para 19,00% / 33,00% / 30,50% em 2029–2032 e adota CBS 17,15% / IBS 14,00% no Anexo V 1ª faixa em 2033 (Res. CGSN 199/2026)', () => {
      // Em 2027–2028 há ajuste transitório de -0,10 p.p. (LC 227/2026 e Res. CGSN 196/199/2026)
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo1[5].rate).toBe(0.189);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo3[5].rate).toBe(0.329);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo5[5].rate).toBe(0.304);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2028'].tables.anexo1[5].rate).toBe(0.189);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2028'].tables.anexo3[5].rate).toBe(0.329);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2028'].tables.anexo5[5].rate).toBe(0.304);

      // A partir de 2029 (2029–2032 e 2033), a 6ª faixa retorna às alíquotas nominais cheias
      for (const year of ['2029', '2030', '2031', '2032', '2033'] as const) {
        expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo1[5].rate, `${year} A1`).toBe(0.19);
        expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo1[5].federalConsumptionShare).toBe(0.344);
        expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo3[5].rate, `${year} A3`).toBe(0.33);
        expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo3[5].federalConsumptionShare).toBe(0.195);
        expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo5[5].rate, `${year} A5`).toBe(0.305);
        expect(SIMPLES_BRACKETS_BY_PERIOD[year].tables.anexo5[5].federalConsumptionShare).toBe(0.2);
      }

      // Anexo V 1ª faixa: 2027–2028 (CBS 16,96% + IBS 0,19% + ISS 14,00%) vs 2033 (CBS 17,15% + IBS 14,00%)
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo5[0].federalConsumptionShare).toBe(0.1696);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo5[0].ibsShare).toBe(0.0019);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2027'].tables.anexo5[0].subnationalShare).toBe(0.14);

      expect(SIMPLES_BRACKETS_BY_PERIOD['2033'].tables.anexo5[0].federalConsumptionShare).toBe(0.1715);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2033'].tables.anexo5[0].ibsShare).toBe(0.14);
      expect(SIMPLES_BRACKETS_BY_PERIOD['2033'].tables.anexo5[0].nonConsumptionShare).toBe(0.6885);
    });

    it('trata dez/2026, jan/2027, fev/2027 e mar/2027 conforme Comunicado RFB/CGIBS e Ato Conjunto nº 15/2026', () => {
      const common = {
        monthlyRevenue: 350_000,
        anexo: 'anexo3' as const,
        creditablePurchases: 50_000,
        clientType: 'b2b' as const,
        sectorReduction: 'padrao' as const,
        rbt12Mode: 'manual' as const,
        rbt12Manual: 4_200_000,
        rbaaConfirmedNoExcess: true,
        cbsRefRate: 10.5,
        ibsRefRate: 16.0,
      };

      // dez/2026: vigência plena LC 123/2006 (conclusivo)
      const dec2026 = calculateSimplesHibrido({
        ...common,
        simplesPeriod: '2026',
        paYear: 2026,
        paMonth: 12,
        rbaManual: 3_500_000,
      });
      expect(dec2026.isJanFeb2027Deferred).toBe(false);
      expect(dec2026.janFeb2027Treatment).toBeNull();
      expect(dec2026.effectiveDasTableUsed).toBe('2026');
      expect(dec2026.simulationStatus).toBe('completa');
      expect(dec2026.isConclusive).toBe(true);
      expect(dec2026.regulatoryBreakdown.partitionTable.status).toBe('vigente');

      // jan/2027 e fev/2027: tabela legada 2026 + ambiguidade normativa -> INDETERMINADO
      for (const month of [1, 2] as const) {
        const res = calculateSimplesHibrido({
          ...common,
          simplesPeriod: '2027',
          paYear: 2027,
          paMonth: month,
          rbaManual: 350_000 * month,
        });
        expect(res.isJanFeb2027Deferred).toBe(true);
        expect(res.effectiveDasTableUsed).toBe('2026');
        expect(res.simulationStatus).toBe('depende-regulamentacao');
        expect(res.recommended).toBe('INDETERMINADO');
        expect(res.isConclusive).toBe(false);
        expect(res.janFeb2027Treatment?.simplesPuro).toContain('28/02/2027');
        expect(res.janFeb2027Treatment?.simplesHibrido).toContain('Ato Conjunto nº 4/2026');
        expect(res.janFeb2027Treatment?.regimeRegular).toContain('01/03/2027');
        expect(res.janFeb2027Treatment?.atoConjunto15Note).toContain('DAS');
        expect(res.regulatoryBreakdown.operationalRules.status).toBe('pendente-regulamentacao');
        expect(res.porDentroDasTotal).toBe(dec2026.porDentroDasTotal);
      }

      // mar/2027: início efetivo CBS/IBS -> tabela 2027 e conclusivo
      const mar2027 = calculateSimplesHibrido({
        ...common,
        simplesPeriod: '2027',
        paYear: 2027,
        paMonth: 3,
        rbaManual: 1_050_000,
      });
      expect(mar2027.isJanFeb2027Deferred).toBe(false);
      expect(mar2027.janFeb2027Treatment).toBeNull();
      expect(mar2027.effectiveDasTableUsed).toBe('2027');
      expect(mar2027.simulationStatus).toBe('completa');
      expect(mar2027.isConclusive).toBe(true);
      expect(mar2027.regulatoryBreakdown.partitionTable.status).toBe('transitoria-oficial');
      expect(mar2027.regulatoryBreakdown.thresholds.status).toBe('vigente');
    });

    it('cobre matriz completa da RBAA (abaixo sublimite, acima sublimite, acima teto, omitida, confirmada, abertura e ativa)', () => {
      const base = {
        monthlyRevenue: 100_000,
        anexo: 'anexo3' as const,
        creditablePurchases: 20_000,
        clientType: 'b2b' as const,
        sectorReduction: 'padrao' as const,
        simplesPeriod: '2026' as const,
        paYear: 2026,
        paMonth: 6,
        rbt12Mode: 'manual' as const,
        rbt12Manual: 1_200_000,
        rbaManual: 600_000,
        cbsRefRate: 10.5,
        ibsRefRate: 16.0,
      };

      // 1. Ativa sem RBAA nem confirmação -> INDETERMINADO
      const omitted = calculateSimplesHibrido(base);
      expect(omitted.requiresRbaaConfirmation).toBe(true);
      expect(omitted.simulationStatus).toBe('pendente-informacao');
      expect(omitted.recommended).toBe('INDETERMINADO');
      expect(omitted.isConclusive).toBe(false);

      // 2. Ativa com confirmação explícita -> conclusivo
      const confirmed = calculateSimplesHibrido({ ...base, rbaaConfirmedNoExcess: true });
      expect(confirmed.requiresRbaaConfirmation).toBe(false);
      expect(confirmed.simulationStatus).toBe('completa');
      expect(confirmed.isConclusive).toBe(true);

      // 3. RBAA abaixo do sublimite (R$ 3.600.000,00) -> dentro, conclusivo
      const belowSub = calculateSimplesHibrido({ ...base, rbaaManual: 3_600_000 });
      expect(belowSub.rbaaSublimitStatus).toBe('dentro');
      expect(belowSub.rbaaCeilingStatus).toBe('dentro');
      expect(belowSub.externalSubnationalAppliesNow).toBe(false);
      expect(belowSub.isConclusive).toBe(true);

      // 4. RBAA acima do sublimite (R$ 3.800.000,00) sem alíquota externa -> exige alíquota
      const aboveSubNoRate = calculateSimplesHibrido({ ...base, rbaaManual: 3_800_000 });
      expect(aboveSubNoRate.rbaaSublimitStatus).toBe('excesso-ate-20');
      expect(aboveSubNoRate.externalSubnationalAppliesNow).toBe(true);
      expect(aboveSubNoRate.requiresExternalSubnationalRate).toBe(true);
      expect(aboveSubNoRate.recommended).toBe('INDETERMINADO');

      // 5. RBAA acima do sublimite (R$ 3.800.000,00) com alíquota externa -> conclusivo
      const aboveSubWithRate = calculateSimplesHibrido({
        ...base,
        rbaaManual: 3_800_000,
        externalSubnationalRate: 5,
      });
      expect(aboveSubWithRate.externalSubnationalAppliesNow).toBe(true);
      expect(aboveSubWithRate.isConclusive).toBe(true);

      // 6. RBAA acima do limite geral (R$ 4.900.000,00) -> NAO_APLICAVEL
      const aboveCeiling = calculateSimplesHibrido({ ...base, rbaaManual: 4_900_000 });
      expect(aboveCeiling.rbaaCeilingStatus).toBe('excesso-ate-20');
      expect(aboveCeiling.simplesCeilingExceeded).toBe(true);
      expect(aboveCeiling.simulationStatus).toBe('simples-nao-aplicavel');
      expect(aboveCeiling.recommended).toBe('NAO_APLICAVEL');
      expect(aboveCeiling.isConclusive).toBe(false);

      // 7. Empresa em ano de abertura -> não exige RBAA
      const opening = calculateSimplesHibrido({
        ...base,
        activityStartDate: '2026-03-01',
      });
      expect(opening.isOpeningYear).toBe(true);
      expect(opening.requiresRbaaConfirmation).toBe(false);
      expect(opening.isConclusive).toBe(true);
    });
  });
});
