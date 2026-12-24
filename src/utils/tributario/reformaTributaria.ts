import { mulCurrency, percentOf, roundCurrency, subCurrency, sumCurrency } from './money';

export type CurrentTaxRegime =
  | 'presumido-servicos'
  | 'presumido-comercio'
  | 'lucro-real-servicos'
  | 'lucro-real-comercio';

export type SectorReduction = 'padrao' | 'reducao-30' | 'reducao-60' | 'aliquota-zero';

export type PurchaseCreditProfile = 'padrao' | 'mesma-aliquota';

export type SimplesAnexoReforma = 'anexo1' | 'anexo3' | 'anexo5';

export type SimplesTablePeriod = '2026' | '2027-2028';

export type SimplesPricingMode = 'manter-margem' | 'mesmo-preco';

export type TaxBaseMode = 'receita-informada' | 'base-liquida-por-fora';

export const CURRENT_REGIME_LABELS: Record<CurrentTaxRegime, string> = {
  'presumido-servicos': 'Lucro Presumido — Serviços (PIS/COFINS 3,65% + ISS)',
  'presumido-comercio': 'Lucro Presumido — Comércio (PIS/COFINS 3,65% + ICMS)',
  'lucro-real-servicos': 'Lucro Real — Serviços (PIS/COFINS 9,25% + ISS)',
  'lucro-real-comercio': 'Lucro Real — Comércio (PIS/COFINS 9,25% + ICMS)',
};

export const CURRENT_REGIME_SHORT: Record<CurrentTaxRegime, string> = {
  'presumido-servicos': 'Lucro Presumido — Serviços',
  'presumido-comercio': 'Lucro Presumido — Comércio',
  'lucro-real-servicos': 'Lucro Real — Serviços',
  'lucro-real-comercio': 'Lucro Real — Comércio',
};

export const SECTOR_REDUCTION_SHORT: Record<SectorReduction, string> = {
  padrao: 'Alíquota padrão (0% redução)',
  'reducao-30': 'Redução de 30% — Profissões regulamentadas',
  'reducao-60': 'Redução de 60% — Saúde, educação, transporte',
  'aliquota-zero': 'Alíquota zero — Cesta Básica Nacional',
};

export const SECTOR_REDUCTION_HELP: Record<SectorReduction, string> = {
  padrao: 'Comércio geral, indústria, tecnologia, consultoria empresarial e serviços sem benefício específico.',
  'reducao-30': 'Profissões intelectuais regulamentadas: contadores, advogados, engenheiros, arquitetos, administradores, médicos, etc.',
  'reducao-60': 'Serviços de saúde, educação, transporte coletivo, cultura, produções artísticas e alimentos da cesta estendida.',
  'aliquota-zero': 'Itens da Cesta Básica Nacional de Alimentos e medicamentos específicos previstos na LC nº 214/2025.',
};

export const SIMPLES_ANEXO_LABELS: Record<SimplesAnexoReforma, string> = {
  anexo3: 'Anexo III — Serviços (a partir de 6%)',
  anexo5: 'Anexo V — Serviços s/ Fator R (a partir de 15,5%)',
  anexo1: 'Anexo I — Comércio (a partir de 4%)',
};

/**
 * Classificação jurídica explícita das alíquotas usadas na simulação,
 * distinguindo norma legal, alíquota de referência, alíquota efetiva e estimativa editável.
 */
export interface ReformaRateClassification {
  legalTest2026: string;
  effectiveStartDate2027: string;
  legalDeferralReference: string;
  cbsReferenceRate: string;
  cbsEffective2027_2028: string;
  ibsInitial2027_2028: string;
  ibsFull2033Estimated: string;
  impostoSeletivoNote: string;
}

export interface ReformaTransitionInput {
  monthlyRevenue: number;
  creditablePurchases: number;
  currentRegime: CurrentTaxRegime;
  currentSubnationalRate: number; // ISS (2-5%) ou ICMS (7-22%)
  sectorReduction: SectorReduction;
  purchaseCreditProfile?: PurchaseCreditProfile;
  /**
   * Define se CBS/IBS incidem sobre a receita bruta informada (padrão conservador)
   * ou sobre a base líquida sem os tributos legados por dentro (Art. 12 §2º da LC nº 214/2025).
   */
  taxBaseMode?: TaxBaseMode;
  cbsRefRate: number; // Referência Senado / Cartilha RFB dez/2026: 10.5% (10.4% efetiva em mar/2027-dez/2028)
  ibsRefRate: number; // Estimativa editável para 2033: 16.0% (ilustra teto legal de 26.5% com CBS 10.5%)
}

export interface TransitionYearPoint {
  year: number;
  label: string;
  phase: string;
  pisCofinsTax: number;
  subnationalTax: number;
  legacyTax: number;
  cbsTax: number;
  ibsTax: number;
  totalTax: number;
  creditSurplus: number;
  effectiveRate: number;
  diffVsCurrent: number;
}

export interface ReformaTransitionResult {
  monthlyRevenue: number;
  creditablePurchases: number;
  taxBaseMode: TaxBaseMode;
  /** Receita líquida estimada excluindo PIS/COFINS + ICMS/ISS atuais (base "por fora" — Art. 12 §2º LC 214/2025) */
  netRevenueExLegacyTaxes: number;
  reductionPercent: number;
  purchaseCreditProfile: PurchaseCreditProfile;
  cbs2027Rate: number; // 10.4% * multiplier (desconto oficial de 0,1 p.p. em mar/2027-dez/2028)
  ibs2027Rate: number; // 0.1% * multiplier
  cbs2033Rate: number; // 10.5% * multiplier
  ibs2033Rate: number; // 16.0% * multiplier (estimativa editável)
  combinedIva2033Rate: number;
  currentPisCofinsMonthly: number;
  currentSubnationalMonthly: number;
  currentMonthlyTax: number;
  currentEffectiveRate: number;
  /** Custo mensal a partir de 01/03/2027 (ADIs 8.053 e 8.071 STF / Comunicado RFB & CGIBS 23/12/2026) */
  tax2027Monthly: number;
  /** Total anual real de 2027 considerando jan–fev/2027 no sistema legado (2 meses) + mar–dez/2027 com CBS/IBS (10 meses) */
  annualTax2027Weighted: number;
  diff2027AnnualWeighted: number;
  cbs2027Monthly: number;
  ibs2027Monthly: number;
  subnational2027Monthly: number;
  creditSurplus2027: number;
  /** Crédito potencial total das compras em 2027 (antes do limite de débitos) */
  creditPotential2027: number;
  /** Crédito efetivamente aproveitável em 2027 (abatido dos débitos de CBS/IBS) */
  creditUsable2027: number;
  effectiveRate2027: number;
  diff2027Monthly: number;
  tax2033Monthly: number;
  /** Referência mensal em 2033 calculada estritamente sobre a base líquida "por fora" (Art. 12 §2º LC 214/2025) */
  tax2033PorForaMonthly: number;
  cbs2033Monthly: number;
  ibs2033Monthly: number;
  /** Crédito potencial total das compras em 2033 (antes do limite de débitos) */
  creditPotential2033: number;
  /** Crédito efetivamente aproveitável em 2033 (abatido dos débitos de CBS/IBS — igual a `creditsUsed2033`) */
  creditUsable2033: number;
  /** Saldo credor excedente não ressarcido automaticamente no mês (NÃO deve ser tratado como caixa imediato) */
  creditSurplus2033: number;
  effectiveRate2033: number;
  diff2033Monthly: number;
  diff2033Annual: number;
  splitPayment2027: number;
  splitPayment2033: number;
  creditsUsed2033: number;
  rateClassification: ReformaRateClassification;
  timeline: TransitionYearPoint[];
}

export interface SimplesHibridoInput {
  monthlyRevenue: number;
  anexo: SimplesAnexoReforma;
  creditablePurchases: number;
  clientType: 'b2b' | 'b2c';
  sectorReduction: SectorReduction;
  purchaseCreditProfile?: PurchaseCreditProfile;
  pricingMode?: SimplesPricingMode;
  /** Período de vigência da repartição interna do DAS ('2026' LC 123/06 vs '2027-2028' transição CGSN nº 196/2026) */
  simplesPeriod?: SimplesTablePeriod;
  /** Alíquota externa de ICMS/ISS (%) recolhida fora do DAS quando RBT12 > R$ 3.600.000,00 (sublimite) */
  externalSubnationalRate?: number;
  cbsRefRate: number;
  ibsRefRate: number;
}

export interface SimplesHibridoResult {
  monthlyRevenue: number;
  rbt12: number;
  clientType: 'b2b' | 'b2c';
  simplesPeriod: SimplesTablePeriod;
  simplesTableStatus: 'official-2026' | 'provisional-transition-2027-2028';
  simplesTableLegalNote: string;
  dasEffectiveRate: number;
  /** Percentual de tributos de consumo dentro do DAS na faixa de RBT12 */
  dasConsumptionSharePercent: number;
  /** Indica se RBT12 > R$ 3,6M (6ª faixa: ICMS/ISS e IBS recolhidos fora do DAS pelo sublimite estadual/municipal) */
  sublimitExceeded: boolean;
  /** Indica se RBT12 > R$ 4,32M (excesso > 20% do sublimite: efeito já no mês seguinte — Art. 20 §1º-A LC 123/2006) */
  sublimitImmediateEffect: boolean;
  /** Indica se RBT12 > R$ 4,8M (limite geral de permanência no Simples Nacional — Art. 3º II e §9º LC 123/2006) */
  simplesCeilingExceeded: boolean;
  /** Indica se RBT12 > R$ 5,76M (excesso > 20% do limite de R$ 4,8M: exclusão no mês seguinte — Art. 3º §9º-A LC 123/2006) */
  simplesImmediateExclusion: boolean;
  simplesCeilingWarning: string | null;
  /** True quando sublimite foi ultrapassado e o usuário não informou alíquota externa de ICMS/ISS */
  requiresExternalSubnationalRate: boolean;
  externalSubnationalRateApplied: number;
  sublimitWarning: string | null;
  pricingMode: SimplesPricingMode;
  // Cenário 1: Por Dentro (DAS tradicional)
  porDentroDasTotal: number;
  /** ICMS/ISS (ou IBS) recolhido FORA do DAS quando RBT12 ultrapassa o sublimite de R$ 3,6M */
  porDentroExternalSubnationalTax: number;
  /** Carga tributária total no Simples Por Dentro (DAS + ICMS/ISS externo quando houver sublimite) */
  porDentroTotalTax: number;
  /** Crédito transferido ao cliente B2B (estritamente 0 quando clientType === 'b2c') */
  porDentroClientCredit: number;
  /** Custo líquido efetivo para cliente B2B (no B2C, igual ao preço final pago pelo consumidor) */
  porDentroNetPriceForB2B: number;
  porDentroFinalPriceForCustomer: number;
  porDentroEffectiveBurdenPercent: number;
  porDentroCompanyMarginPercent: number;
  porDentroCompanyNet: number;
  // Cenário 2: Híbrido (CBS/IBS por fora — visão plena CBS+IBS)
  hibridoInvoicePrice: number;
  hibridoFinalPriceForCustomer: number;
  hibridoDasResidual: number;
  hibridoIvaDebit: number;
  /** Crédito potencial total sobre compras no Híbrido */
  hibridoCreditPotential: number;
  /** Crédito efetivamente aproveitado no mês contra débitos de CBS/IBS */
  hibridoCreditUsable: number;
  /** Alias retrocompatível para `hibridoCreditPotential` */
  hibridoIvaCredit: number;
  hibridoIvaPayable: number;
  /** Saldo credor excedente não ressarcido imediatamente no caixa mensal */
  hibridoCreditSurplus: number;
  hibridoTotalCompanyTax: number;
  hibridoEffectiveBurdenPercent: number;
  hibridoCompanyMarginPercent: number;
  /** Crédito integral transferido ao cliente B2B (estritamente 0 quando clientType === 'b2c') */
  hibridoClientCredit: number;
  hibridoNetPriceForB2B: number;
  hibridoCompanyNet: number;
  // Comparação
  recommended: 'POR_DENTRO' | 'HIBRIDO' | 'EMPATE';
  /** Economia líquida para cliente B2B (estritamente 0 no modo B2C) */
  b2bClientSavingsWithHibrido: number;
  /** Diferença no preço final pago pelo consumidor B2C (positivo = mais caro no Híbrido; negativo = mais barato) */
  b2cFinalPriceDiffWithHibrido: number;
  companyNetDiffWithHibrido: number;
  summaryReason: string;
}

function getReductionMultiplier(reduction: SectorReduction): { multiplier: number; percent: number } {
  switch (reduction) {
    case 'reducao-30':
      return { multiplier: 0.7, percent: 30 };
    case 'reducao-60':
      return { multiplier: 0.4, percent: 60 };
    case 'aliquota-zero':
      return { multiplier: 0, percent: 100 };
    case 'padrao':
    default:
      return { multiplier: 1, percent: 0 };
  }
}

export function calculateReformaTransition(input: ReformaTransitionInput): ReformaTransitionResult {
  const revenue = roundCurrency(Math.max(0, input.monthlyRevenue));
  const purchases = roundCurrency(Math.max(0, input.creditablePurchases));
  const subRate = Math.max(0, Math.min(100, input.currentSubnationalRate)) / 100;
  const cbsRef = Math.max(0, Math.min(100, input.cbsRefRate)) / 100;
  const ibsRef = Math.max(0, Math.min(100, input.ibsRefRate)) / 100;
  const purchaseProfile: PurchaseCreditProfile = input.purchaseCreditProfile ?? 'padrao';
  const taxBaseMode: TaxBaseMode = input.taxBaseMode ?? 'receita-informada';

  const { multiplier, percent: reductionPercent } = getReductionMultiplier(input.sectorReduction);
  const creditMultiplier = purchaseProfile === 'mesma-aliquota' ? multiplier : 1;

  // Regra oficial da Cartilha RFB (18/12/2026) + adiamento para 01/03/2027 (ADIs 8.053/8.071 STF):
  // De mar/2027 a dez/2028, a CBS padrão fica 0,1 p.p. menor (10,4%) para acomodar o IBS de 0,1%.
  const cbs2027Ref = Math.max(0, cbsRef - 0.001);
  const cbs2027Eff = cbs2027Ref * multiplier;
  const cbs2027CreditRate = cbs2027Ref * creditMultiplier;

  const ibs2027Ref = 0.001;
  const ibs2027Eff = ibs2027Ref * multiplier;
  const ibs2027CreditRate = ibs2027Ref * creditMultiplier;

  const cbs2033Eff = cbsRef * multiplier;
  const cbs2033CreditRate = cbsRef * creditMultiplier;
  const ibs2033Eff = ibsRef * multiplier;
  const ibs2033CreditRate = ibsRef * creditMultiplier;

  // Tributos atuais (mensal — incidência "por dentro")
  const isLucroReal = input.currentRegime.startsWith('lucro-real');
  const isComercio = input.currentRegime.endsWith('comercio');

  const currentPisCofins = mulCurrency(
    isLucroReal ? Math.max(0, subCurrency(revenue, purchases)) : revenue,
    isLucroReal ? 0.0925 : 0.0365,
  );
  const currentSubnational = mulCurrency(
    isComercio ? Math.max(0, subCurrency(revenue, purchases)) : revenue,
    subRate,
  );

  const currentMonthlyTax = sumCurrency(currentPisCofins, currentSubnational);
  const currentEffectiveRate = percentOf(currentMonthlyTax, revenue);

  // Receita líquida excluindo tributos sobre o consumo atuais (Art. 12 §2º da LC nº 214/2025: cálculo "por fora")
  const netRevenueExLegacyTaxes = Math.max(0, subCurrency(revenue, currentMonthlyTax));
  const ivaBaseRevenue =
    taxBaseMode === 'base-liquida-por-fora' ? netRevenueExLegacyTaxes : revenue;

  // Cronograma oficial LC 214/2025 + LC 227/2026 + ADCT Art. 128 + ADIs 8.053/8.071 STF (2026 a 2033)
  const scheduleSpecs: Array<{
    year: number;
    phase: string;
    pisCofinsShare: number;
    subnationalShare: number;
    cbsMode: 'none' | 'transition2027' | 'full';
    ibsMode: 'none' | 'test01' | 'fraction';
    ibsFraction: number;
  }> = [
    {
      year: 2026,
      phase: 'Teste operacional (CBS 0,9% / IBS 0,1% dispensados — Art. 346 LC 214/2025)',
      pisCofinsShare: 1,
      subnationalShare: 1,
      cbsMode: 'none',
      ibsMode: 'none',
      ibsFraction: 0,
    },
    {
      year: 2027,
      phase:
        'A partir de 01/03/2027 (ADIs 8.053/8.071): CBS 10,4% + IBS 0,1% (jan–fev/2027 mantêm PIS/COFINS)',
      pisCofinsShare: 0,
      subnationalShare: 1,
      cbsMode: 'transition2027',
      ibsMode: 'test01',
      ibsFraction: 0,
    },
    {
      year: 2028,
      phase: 'CBS efetiva (-0,1 p.p.) + IBS 0,1% + ICMS/ISS 100%',
      pisCofinsShare: 0,
      subnationalShare: 1,
      cbsMode: 'transition2027',
      ibsMode: 'test01',
      ibsFraction: 0,
    },
    {
      year: 2029,
      phase: 'Transição: 90% ICMS/ISS + 10% IBS',
      pisCofinsShare: 0,
      subnationalShare: 0.9,
      cbsMode: 'full',
      ibsMode: 'fraction',
      ibsFraction: 0.1,
    },
    {
      year: 2030,
      phase: 'Transição: 80% ICMS/ISS + 20% IBS',
      pisCofinsShare: 0,
      subnationalShare: 0.8,
      cbsMode: 'full',
      ibsMode: 'fraction',
      ibsFraction: 0.2,
    },
    {
      year: 2031,
      phase: 'Transição: 70% ICMS/ISS + 30% IBS',
      pisCofinsShare: 0,
      subnationalShare: 0.7,
      cbsMode: 'full',
      ibsMode: 'fraction',
      ibsFraction: 0.3,
    },
    {
      year: 2032,
      phase: 'Transição: 60% ICMS/ISS + 40% IBS',
      pisCofinsShare: 0,
      subnationalShare: 0.6,
      cbsMode: 'full',
      ibsMode: 'fraction',
      ibsFraction: 0.4,
    },
    {
      year: 2033,
      phase: 'Sistema pleno: 100% CBS + 100% IBS (fim ICMS/ISS — ADCT Art. 128)',
      pisCofinsShare: 0,
      subnationalShare: 0,
      cbsMode: 'full',
      ibsMode: 'fraction',
      ibsFraction: 1,
    },
  ];

  const timeline: TransitionYearPoint[] = scheduleSpecs.map((spec) => {
    const pisCofinsTax = mulCurrency(currentPisCofins, spec.pisCofinsShare);
    const subnationalTax = mulCurrency(currentSubnational, spec.subnationalShare);
    const legacyTax = sumCurrency(pisCofinsTax, subnationalTax);

    let cbsDebit = 0;
    let cbsCredit = 0;
    if (spec.cbsMode === 'transition2027') {
      cbsDebit = mulCurrency(ivaBaseRevenue, cbs2027Eff);
      cbsCredit = mulCurrency(purchases, cbs2027CreditRate);
    } else if (spec.cbsMode === 'full') {
      cbsDebit = mulCurrency(ivaBaseRevenue, cbs2033Eff);
      cbsCredit = mulCurrency(purchases, cbs2033CreditRate);
    }

    let ibsDebit = 0;
    let ibsCredit = 0;
    if (spec.ibsMode === 'test01') {
      ibsDebit = mulCurrency(ivaBaseRevenue, ibs2027Eff);
      ibsCredit = mulCurrency(purchases, ibs2027CreditRate);
    } else if (spec.ibsMode === 'fraction') {
      ibsDebit = mulCurrency(ivaBaseRevenue, ibs2033Eff * spec.ibsFraction);
      ibsCredit = mulCurrency(purchases, ibs2033CreditRate * spec.ibsFraction);
    }

    const cbsTax = Math.max(0, subCurrency(cbsDebit, cbsCredit));
    const ibsTax = Math.max(0, subCurrency(ibsDebit, ibsCredit));
    const cbsSurplus = Math.max(0, subCurrency(cbsCredit, cbsDebit));
    const ibsSurplus = Math.max(0, subCurrency(ibsCredit, ibsDebit));
    const creditSurplus = sumCurrency(cbsSurplus, ibsSurplus);

    const totalTax = sumCurrency(legacyTax, cbsTax, ibsTax);
    const effectiveRate = percentOf(totalTax, revenue);

    return {
      year: spec.year,
      label: String(spec.year),
      phase: spec.phase,
      pisCofinsTax,
      subnationalTax,
      legacyTax,
      cbsTax,
      ibsTax,
      totalTax,
      creditSurplus,
      effectiveRate,
      diffVsCurrent: subCurrency(totalTax, currentMonthlyTax),
    };
  });

  const y2027 = timeline.find((t) => t.year === 2027)!;
  const y2033 = timeline.find((t) => t.year === 2033)!;

  // Impacto anual real de 2027 considerando o adiamento para 01/03/2027 (2m legado + 10m CBS/IBS)
  const annualTax2027Weighted = sumCurrency(
    mulCurrency(currentMonthlyTax, 2),
    mulCurrency(y2027.totalTax, 10),
  );
  const diff2027AnnualWeighted = subCurrency(
    annualTax2027Weighted,
    mulCurrency(currentMonthlyTax, 12),
  );

  // Referência 2033 calculada sobre a base líquida "por fora" (Art. 12 §2º LC 214/2025)
  const porForaCbs2033 = Math.max(
    0,
    subCurrency(mulCurrency(netRevenueExLegacyTaxes, cbs2033Eff), mulCurrency(purchases, cbs2033CreditRate)),
  );
  const porForaIbs2033 = Math.max(
    0,
    subCurrency(mulCurrency(netRevenueExLegacyTaxes, ibs2033Eff), mulCurrency(purchases, ibs2033CreditRate)),
  );
  const tax2033PorForaMonthly = sumCurrency(porForaCbs2033, porForaIbs2033);

  const fullDebit2027 = mulCurrency(ivaBaseRevenue, cbs2027Eff + ibs2027Eff);
  const fullCredit2027 = mulCurrency(purchases, cbs2027CreditRate + ibs2027CreditRate);
  const creditUsable2027 = roundCurrency(Math.min(fullDebit2027, fullCredit2027));

  const fullDebit2033 = mulCurrency(ivaBaseRevenue, cbs2033Eff + ibs2033Eff);
  const fullCredit2033 = mulCurrency(purchases, cbs2033CreditRate + ibs2033CreditRate);
  const creditUsable2033 = roundCurrency(Math.min(fullDebit2033, fullCredit2033));

  const rateClassification: ReformaRateClassification = {
    legalTest2026: '0,9% CBS + 0,1% IBS (alíquotas legais de teste dispensadas — Art. 346 LC nº 214/2025)',
    effectiveStartDate2027: '01/03/2027',
    legalDeferralReference:
      'Acordo homologado no STF (ADIs 8.053 e 8.071 / Comunicado RFB e CGIBS de 23/12/2026): jan–fev/2027 permanecem nas regras legadas.',
    cbsReferenceRate: `${(cbsRef * 100).toFixed(1).replace('.', ',')}% (alíquota de referência — Cartilha RFB dez/2026)`,
    cbsEffective2027_2028: `${(cbs2027Ref * 100).toFixed(1).replace('.', ',')}% (efetiva de mar/2027 a dez/2028 após redução de 0,1 p.p.)`,
    ibsInitial2027_2028: '0,1% (alíquota legal inicial em 2027–2028)',
    ibsFull2033Estimated: `${(ibsRef * 100).toFixed(1).replace('.', ',')}% (estimativa editável; alíquotas estaduais/municipais definitivas ainda serão fixadas por leis próprias, com trava de 26,5% na soma CBS+IBS — Art. 14 LC nº 214/2025)`,
    impostoSeletivoNote:
      'Imposto Seletivo (IS) não está incluído nesta projeção base; incide a partir de 01/03/2027 apenas sobre bens e serviços específicos prejudiciais à saúde ou ao meio ambiente.',
  };

  return {
    monthlyRevenue: revenue,
    creditablePurchases: purchases,
    taxBaseMode,
    netRevenueExLegacyTaxes,
    reductionPercent,
    purchaseCreditProfile: purchaseProfile,
    cbs2027Rate: roundCurrency(cbs2027Eff * 100),
    ibs2027Rate: roundCurrency(ibs2027Eff * 100),
    cbs2033Rate: roundCurrency(cbs2033Eff * 100),
    ibs2033Rate: roundCurrency(ibs2033Eff * 100),
    combinedIva2033Rate: roundCurrency((cbs2033Eff + ibs2033Eff) * 100),
    currentPisCofinsMonthly: currentPisCofins,
    currentSubnationalMonthly: currentSubnational,
    currentMonthlyTax,
    currentEffectiveRate,
    tax2027Monthly: y2027.totalTax,
    annualTax2027Weighted,
    diff2027AnnualWeighted,
    cbs2027Monthly: y2027.cbsTax,
    ibs2027Monthly: y2027.ibsTax,
    subnational2027Monthly: y2027.subnationalTax,
    creditPotential2027: fullCredit2027,
    creditUsable2027,
    creditSurplus2027: y2027.creditSurplus,
    effectiveRate2027: y2027.effectiveRate,
    diff2027Monthly: y2027.diffVsCurrent,
    tax2033Monthly: y2033.totalTax,
    tax2033PorForaMonthly,
    cbs2033Monthly: y2033.cbsTax,
    ibs2033Monthly: y2033.ibsTax,
    creditPotential2033: fullCredit2033,
    creditUsable2033,
    creditSurplus2033: y2033.creditSurplus,
    effectiveRate2033: y2033.effectiveRate,
    diff2033Monthly: y2033.diffVsCurrent,
    diff2033Annual: mulCurrency(y2033.diffVsCurrent, 12),
    splitPayment2027: sumCurrency(y2027.cbsTax, y2027.ibsTax),
    splitPayment2033: sumCurrency(y2033.cbsTax, y2033.ibsTax),
    creditsUsed2033: creditUsable2033,
    rateClassification,
    timeline,
  };
}

interface SimplesBracketRow {
  limit: number;
  rate: number;
  deduction: number;
  consumptionShare: number;
}

/**
 * Tabelas versionadas temporalmente do Simples Nacional:
 * - '2026': LC nº 123/2006 (PIS + COFINS + ICMS/ISS dentro do DAS; 6ª faixa apenas PIS + COFINS).
 * - '2027-2028': Transição sob LC nº 214/2025, LC nº 227/2026 e Resolução CGSN nº 196/2026
 *   (PIS/COFINS substituídos por CBS + parcela inicial de IBS na repartição interna do DAS;
 *   alíquotas nominais e faixas preservadas enquanto regulamentação operacional detalhada se consolida).
 */
const SIMPLES_BRACKETS_2026: Record<SimplesAnexoReforma, SimplesBracketRow[]> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.495 }, // 2,76 + 12,74 + 34,00
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.495 }, // 2,76 + 12,74 + 34,00
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.49 }, // 2,76 + 12,74 + 33,50
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.49 }, // 2,76 + 12,74 + 33,50
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.49 }, // 2,76 + 12,74 + 33,50
    { limit: 4_800_000, rate: 0.19, deduction: 378_000, consumptionShare: 0.344 }, // 6,13 + 28,27 (ICMS fora)
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.491 }, // 2,78 + 12,82 + 33,50
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.491 }, // 3,05 + 14,05 + 32,00
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.491 }, // 2,96 + 13,64 + 32,50
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.491 }, // 2,96 + 13,64 + 32,50
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.491 }, // 2,78 + 12,82 + 33,50
    { limit: 4_800_000, rate: 0.33, deduction: 648_000, consumptionShare: 0.195 }, // 3,47 + 16,03 (ISS fora)
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.3115 }, // 3,05 + 14,10 + 14,00
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.3415 }, // 3,05 + 14,10 + 17,00
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.365 }, // 3,13 + 14,37 + 19,00
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.391 }, // 3,22 + 14,88 + 21,00
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.42 }, // 3,30 + 15,20 + 23,50
    { limit: 4_800_000, rate: 0.305, deduction: 540_000, consumptionShare: 0.2 }, // 3,56 + 16,44 (ISS fora)
  ],
};

export const SIMPLES_BRACKETS_BY_PERIOD: Record<
  SimplesTablePeriod,
  {
    status: 'official-2026' | 'provisional-transition-2027-2028';
    legalNote: string;
    tables: Record<SimplesAnexoReforma, SimplesBracketRow[]>;
  }
> = {
  '2026': {
    status: 'official-2026',
    legalNote:
      'Repartição oficial vigente em 2026 (LC nº 123/2006: PIS + COFINS + ICMS/ISS dentro do DAS; 6ª faixa recolhe ICMS/ISS fora do DAS).',
    tables: SIMPLES_BRACKETS_2026,
  },
  '2027-2028': {
    status: 'provisional-transition-2027-2028',
    legalNote:
      'Vigência de transição 2027–2028 (LC nº 214/2025, LC nº 227/2026 e Resolução CGSN nº 196/2026): PIS e COFINS cedem lugar à CBS + parcela inicial de IBS na repartição interna do DAS; percentuais detalhados por faixa exibidos como base estimada de transição sujeita à consolidação operacional do CGSN.',
    tables: SIMPLES_BRACKETS_2026,
  },
};

function calcDasEffective(
  rbt12: number,
  anexo: SimplesAnexoReforma,
  period: SimplesTablePeriod = '2026',
): { rate: number; consumptionShare: number } {
  if (rbt12 <= 0) return { rate: 0, consumptionShare: 0.45 };
  const table = SIMPLES_BRACKETS_BY_PERIOD[period].tables[anexo];
  const bracket = table.find((b) => rbt12 <= b.limit) ?? table[table.length - 1];
  const eff = (rbt12 * bracket.rate - bracket.deduction) / rbt12;
  return { rate: Math.max(0, eff), consumptionShare: bracket.consumptionShare };
}

export function calculateSimplesHibrido(input: SimplesHibridoInput): SimplesHibridoResult {
  const revenue = roundCurrency(Math.max(0, input.monthlyRevenue));
  const purchases = roundCurrency(Math.max(0, input.creditablePurchases));
  const pricingMode: SimplesPricingMode = input.pricingMode ?? 'manter-margem';
  const purchaseProfile: PurchaseCreditProfile = input.purchaseCreditProfile ?? 'padrao';
  const simplesPeriod: SimplesTablePeriod = input.simplesPeriod ?? '2026';
  const periodMeta = SIMPLES_BRACKETS_BY_PERIOD[simplesPeriod];

  const rbt12 = mulCurrency(revenue, 12);
  const sublimitExceeded = rbt12 > 3_600_000;
  const sublimitImmediateEffect = rbt12 > 4_320_000;
  const simplesCeilingExceeded = rbt12 > 4_800_000;
  const simplesImmediateExclusion = rbt12 > 5_760_000;
  const simplesCeilingWarning = simplesCeilingExceeded
    ? `Limite geral do Simples Nacional ultrapassado (RBT12 de R$ ${rbt12.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} > R$ 4.800.000,00 — Art. 3º, II da LC nº 123/2006). ${
        simplesImmediateExclusion
          ? 'Como o excesso supera 20% (> R$ 5.760.000,00), a exclusão produz efeito já no mês subsequente (Art. 3º, §9º-A).'
          : 'Com excesso até 20% (entre R$ 4,8M e R$ 5,76M), a exclusão produz efeito a partir do ano-calendário seguinte (Art. 3º, §9º).'
      } Simule no Lucro Presumido ou Lucro Real na aba Transição.`
    : null;

  const { rate: dasRate, consumptionShare } = calcDasEffective(rbt12, input.anexo, simplesPeriod);
  const { multiplier } = getReductionMultiplier(input.sectorReduction);
  const creditMultiplier = purchaseProfile === 'mesma-aliquota' ? multiplier : 1;

  const cbsRef = Math.max(0, Math.min(100, input.cbsRefRate)) / 100;
  const ibsRef = Math.max(0, Math.min(100, input.ibsRefRate)) / 100;
  const combinedRef = cbsRef + ibsRef;
  const combinedEff = combinedRef * multiplier;
  const combinedCreditRate = combinedRef * creditMultiplier;

  // Sublimite (RBT12 > R$ 3.600.000,00 — Art. 19 e Art. 20 §1º-A da LC nº 123/2006):
  // ICMS/ISS (e IBS na transição) passam a ser recolhidos FORA do DAS pelo regime regular.
  const hasExternalRate =
    typeof input.externalSubnationalRate === 'number' &&
    Number.isFinite(input.externalSubnationalRate) &&
    input.externalSubnationalRate >= 0;
  const externalSubnationalRateApplied =
    sublimitExceeded && hasExternalRate
      ? Math.min(100, Math.max(0, input.externalSubnationalRate!))
      : 0;
  const requiresExternalSubnationalRate = sublimitExceeded && !hasExternalRate;

  const subnationalTaxName = input.anexo === 'anexo1' ? 'ICMS' : 'ISS';
  const sublimitWarning = sublimitExceeded
    ? requiresExternalSubnationalRate
      ? `Sublimite ultrapassado (RBT12 de R$ ${rbt12.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} > R$ 3.600.000,00): ${subnationalTaxName} (e IBS na transição) saem do DAS e são recolhidos por fora.${
          sublimitImmediateEffect
            ? ' Como excede R$ 4,32 milhões (> 20%), o efeito começa já no mês seguinte.'
            : ' Efeito a partir do ano-calendário seguinte (excesso ≤ 20%).'
        } Informe a alíquota externa de ${subnationalTaxName} para tornar a comparação conclusiva.`
      : `Sublimite ultrapassado (RBT12 > R$ 3,6 milhões): ${subnationalTaxName} externo (${externalSubnationalRateApplied
          .toFixed(1)
          .replace('.', ',')}%) computado fora do DAS.${
          sublimitImmediateEffect
            ? ' Excesso > 20% (> R$ 4,32M): recolhimento externo no mês seguinte.'
            : ' Excesso ≤ 20%: recolhimento externo no ano seguinte.'
        }`
    : null;

  // Cenário 1: Simples Tradicional (Por Dentro do DAS + ICMS/ISS externo se sublimite ultrapassado)
  const porDentroDasTotal = mulCurrency(revenue, dasRate);
  const porDentroExternalSubnationalTax = sublimitExceeded
    ? mulCurrency(revenue, externalSubnationalRateApplied / 100)
    : 0;
  const porDentroTotalTax = sumCurrency(porDentroDasTotal, porDentroExternalSubnationalTax);

  // Cliente B2C (consumidor final PF) NÃO aproveita crédito tributário em nenhum regime
  const porDentroClientCredit =
    input.clientType === 'b2b'
      ? sumCurrency(
          mulCurrency(porDentroDasTotal, consumptionShare),
          porDentroExternalSubnationalTax,
        )
      : 0;
  const porDentroNetPriceForB2B = subCurrency(revenue, porDentroClientCredit);
  const porDentroCompanyNet = Math.max(0, subCurrency(revenue, porDentroTotalTax));

  // Cenário 2: Simples Híbrido (CBS/IBS por fora no regime regular)
  const residualDasRate = dasRate * (1 - consumptionShare);
  const hibridoCreditPotential = mulCurrency(purchases, combinedCreditRate);

  let hibridoInvoicePrice = revenue;
  let hibridoDasResidual = 0;
  let hibridoIvaDebit = 0;
  let hibridoCreditUsable = 0;
  let hibridoIvaPayable = 0;
  let hibridoCreditSurplus = 0;

  if (pricingMode === 'manter-margem') {
    // Caso 1 (débito >= crédito): P_base * (1 - residualDasRate) + hibridoCreditPotential = porDentroCompanyNet
    const denom = Math.max(0.1, 1 - residualDasRate);
    let baseWithoutIva = Math.max(0, (porDentroCompanyNet - hibridoCreditPotential) / denom);
    const tentativeDebit = baseWithoutIva * combinedEff;

    // Caso 2 (crédito excedente / alíquota zero): saldo credor NÃO é tratado como caixa imediato no mês;
    // preserva exatamente porDentroCompanyNet sem assumir ressarcimento instantâneo:
    if (hibridoCreditPotential > tentativeDebit) {
      const surplusDenom = Math.max(0.1, 1 - residualDasRate + combinedEff);
      baseWithoutIva = Math.max(0, porDentroCompanyNet / surplusDenom);
    }

    hibridoDasResidual = mulCurrency(baseWithoutIva, residualDasRate);
    hibridoIvaDebit = mulCurrency(baseWithoutIva, combinedEff);
    hibridoInvoicePrice = sumCurrency(roundCurrency(baseWithoutIva), hibridoIvaDebit);
    hibridoCreditUsable = roundCurrency(Math.min(hibridoIvaDebit, hibridoCreditPotential));
    hibridoIvaPayable = Math.max(0, subCurrency(hibridoIvaDebit, hibridoCreditUsable));
    hibridoCreditSurplus = Math.max(0, subCurrency(hibridoCreditPotential, hibridoIvaDebit));
  } else {
    // Mesmo preço bruto na nota (empresa absorve a diferença de carga)
    hibridoInvoicePrice = revenue;
    hibridoDasResidual = mulCurrency(revenue, residualDasRate);
    hibridoIvaDebit = mulCurrency(revenue, combinedEff);
    hibridoCreditUsable = roundCurrency(Math.min(hibridoIvaDebit, hibridoCreditPotential));
    hibridoIvaPayable = Math.max(0, subCurrency(hibridoIvaDebit, hibridoCreditUsable));
    hibridoCreditSurplus = Math.max(0, subCurrency(hibridoCreditPotential, hibridoIvaDebit));
  }

  const hibridoTotalCompanyTax = sumCurrency(hibridoDasResidual, hibridoIvaPayable);
  // Estritamente 0 para B2C (consumidor final não gera/usa crédito de CBS/IBS)
  const hibridoClientCredit = input.clientType === 'b2b' ? hibridoIvaDebit : 0;
  const hibridoNetPriceForB2B = subCurrency(hibridoInvoicePrice, hibridoClientCredit);
  const hibridoCompanyNet = Math.max(0, subCurrency(hibridoInvoicePrice, hibridoTotalCompanyTax));

  const b2bClientSavingsWithHibrido =
    input.clientType === 'b2b' ? subCurrency(porDentroNetPriceForB2B, hibridoNetPriceForB2B) : 0;
  const b2cFinalPriceDiffWithHibrido = subCurrency(hibridoInvoicePrice, revenue);
  const companyNetDiffWithHibrido = subCurrency(hibridoCompanyNet, porDentroCompanyNet);

  let recommended: 'POR_DENTRO' | 'HIBRIDO' | 'EMPATE' = 'POR_DENTRO';
  let summaryReason = '';

  if (input.clientType === 'b2c') {
    if (hibridoInvoicePrice < revenue - 50 || companyNetDiffWithHibrido > 50) {
      recommended = 'HIBRIDO';
      summaryReason =
        'Mesmo vendendo para consumidor final (B2C), seu volume de compras com crédito reduz o preço final ou aumenta a margem líquida da empresa no Simples Híbrido.';
    } else {
      recommended = 'POR_DENTRO';
      summaryReason =
        'Como seus clientes são pessoas físicas (B2C) e não aproveitam crédito de CBS/IBS, manter o Simples tradicional (por dentro do DAS) entrega menor preço final ao consumidor e menor carga tributária.';
    }
  } else {
    // B2B: compara custo líquido para o cliente e preservação de margem da empresa
    if (pricingMode === 'manter-margem') {
      if (b2bClientSavingsWithHibrido > 50) {
        recommended = 'HIBRIDO';
        summaryReason =
          'Preservando a mesma margem líquida da sua empresa, o Simples Híbrido reduz o custo líquido real para o cliente B2B graças ao aproveitamento integral de créditos de CBS/IBS.';
      } else if (Math.abs(b2bClientSavingsWithHibrido) <= 50) {
        recommended = 'EMPATE';
        summaryReason =
          'O custo líquido para o cliente B2B fica praticamente empatado; avalie a complexidade contábil adicional do regime híbrido.';
      } else {
        recommended = 'POR_DENTRO';
        summaryReason =
          'Mantendo sua margem líquida, o Simples Por Dentro ainda gera menor custo efetivo para o cliente B2B neste patamar de faturamento e compras.';
      }
    } else {
      if (companyNetDiffWithHibrido < -50) {
        recommended = 'POR_DENTRO';
        summaryReason =
          'Sem repassar o IVA por fora no preço, sua empresa absorve a diferença e perde margem líquida. Para usar o Híbrido no B2B, o ideal é recalibrar o preço preservando sua margem.';
      } else if (b2bClientSavingsWithHibrido > 50) {
        recommended = 'HIBRIDO';
        summaryReason =
          'Mesmo mantendo o preço bruto, seus créditos compensam o IVA e seu cliente B2B ganha crédito integral na nota.';
      } else {
        recommended = 'EMPATE';
        summaryReason = 'Os dois regimes entregam resultados muito próximos neste cenário.';
      }
    }
  }

  return {
    monthlyRevenue: revenue,
    rbt12,
    clientType: input.clientType,
    simplesPeriod,
    simplesTableStatus: periodMeta.status,
    simplesTableLegalNote: periodMeta.legalNote,
    dasEffectiveRate: roundCurrency(dasRate * 100),
    dasConsumptionSharePercent: roundCurrency(consumptionShare * 100),
    sublimitExceeded,
    sublimitImmediateEffect,
    simplesCeilingExceeded,
    simplesImmediateExclusion,
    simplesCeilingWarning,
    requiresExternalSubnationalRate,
    externalSubnationalRateApplied,
    sublimitWarning,
    pricingMode,
    porDentroDasTotal,
    porDentroExternalSubnationalTax,
    porDentroTotalTax,
    porDentroClientCredit,
    porDentroNetPriceForB2B,
    porDentroFinalPriceForCustomer: revenue,
    porDentroEffectiveBurdenPercent: percentOf(porDentroTotalTax, revenue),
    porDentroCompanyMarginPercent: percentOf(porDentroCompanyNet, revenue),
    porDentroCompanyNet,
    hibridoInvoicePrice,
    hibridoFinalPriceForCustomer: hibridoInvoicePrice,
    hibridoDasResidual,
    hibridoIvaDebit,
    hibridoCreditPotential,
    hibridoCreditUsable,
    hibridoIvaCredit: hibridoCreditPotential,
    hibridoIvaPayable,
    hibridoCreditSurplus,
    hibridoTotalCompanyTax,
    hibridoEffectiveBurdenPercent: percentOf(hibridoTotalCompanyTax, hibridoInvoicePrice),
    hibridoCompanyMarginPercent: percentOf(hibridoCompanyNet, hibridoInvoicePrice),
    hibridoClientCredit,
    hibridoNetPriceForB2B,
    hibridoCompanyNet,
    recommended,
    b2bClientSavingsWithHibrido,
    b2cFinalPriceDiffWithHibrido,
    companyNetDiffWithHibrido,
    summaryReason,
  };
}
