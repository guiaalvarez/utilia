export type CurrentTaxRegime =
  | 'presumido-servicos'
  | 'presumido-comercio'
  | 'lucro-real-servicos'
  | 'lucro-real-comercio';

export type SectorReduction = 'padrao' | 'reducao-30' | 'reducao-60' | 'aliquota-zero';

export type PurchaseCreditProfile = 'padrao' | 'mesma-aliquota';

export type SimplesAnexoReforma = 'anexo1' | 'anexo3' | 'anexo5';

export type SimplesPricingMode = 'manter-margem' | 'mesmo-preco';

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

export interface ReformaTransitionInput {
  monthlyRevenue: number;
  creditablePurchases: number;
  currentRegime: CurrentTaxRegime;
  currentSubnationalRate: number; // ISS (2-5%) ou ICMS (7-22%)
  sectorReduction: SectorReduction;
  purchaseCreditProfile?: PurchaseCreditProfile;
  cbsRefRate: number; // Referência Senado / Cartilha RFB dez/2026: 10.5% (10.4% efetiva em 2027-2028)
  ibsRefRate: number; // Estimativa editável para 2033: 16.0% (soma 26.5% com CBS 10.5%)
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
  reductionPercent: number;
  purchaseCreditProfile: PurchaseCreditProfile;
  cbs2027Rate: number; // 10.4% * multiplier (desconto oficial de 0,1 p.p. em 2027-2028)
  ibs2027Rate: number; // 0.1% * multiplier
  cbs2033Rate: number; // 10.5% * multiplier
  ibs2033Rate: number; // 16.0% * multiplier (editável)
  combinedIva2033Rate: number;
  currentPisCofinsMonthly: number;
  currentSubnationalMonthly: number;
  currentMonthlyTax: number;
  currentEffectiveRate: number;
  tax2027Monthly: number;
  cbs2027Monthly: number;
  ibs2027Monthly: number;
  subnational2027Monthly: number;
  creditSurplus2027: number;
  effectiveRate2027: number;
  diff2027Monthly: number;
  tax2033Monthly: number;
  cbs2033Monthly: number;
  ibs2033Monthly: number;
  creditSurplus2033: number;
  effectiveRate2033: number;
  diff2033Monthly: number;
  diff2033Annual: number;
  splitPayment2027: number;
  splitPayment2033: number;
  creditsUsed2033: number;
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
  cbsRefRate: number;
  ibsRefRate: number;
}

export interface SimplesHibridoResult {
  monthlyRevenue: number;
  dasEffectiveRate: number;
  pricingMode: SimplesPricingMode;
  // Cenário 1: Por Dentro (DAS tradicional)
  porDentroDasTotal: number;
  porDentroClientCredit: number;
  porDentroNetPriceForB2B: number;
  porDentroCompanyNet: number;
  // Cenário 2: Híbrido (CBS/IBS por fora — visão plena CBS+IBS)
  hibridoInvoicePrice: number;
  hibridoDasResidual: number;
  hibridoIvaDebit: number;
  hibridoIvaCredit: number;
  hibridoIvaPayable: number;
  hibridoCreditSurplus: number;
  hibridoTotalCompanyTax: number;
  hibridoClientCredit: number;
  hibridoNetPriceForB2B: number;
  hibridoCompanyNet: number;
  // Comparação
  recommended: 'POR_DENTRO' | 'HIBRIDO' | 'EMPATE';
  b2bClientSavingsWithHibrido: number;
  companyNetDiffWithHibrido: number;
  summaryReason: string;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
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
  const revenue = Math.max(0, input.monthlyRevenue);
  const purchases = Math.max(0, input.creditablePurchases);
  const subRate = Math.max(0, Math.min(100, input.currentSubnationalRate)) / 100;
  const cbsRef = Math.max(0, Math.min(100, input.cbsRefRate)) / 100;
  const ibsRef = Math.max(0, Math.min(100, input.ibsRefRate)) / 100;
  const purchaseProfile: PurchaseCreditProfile = input.purchaseCreditProfile ?? 'padrao';

  const { multiplier, percent: reductionPercent } = getReductionMultiplier(input.sectorReduction);
  const creditMultiplier = purchaseProfile === 'mesma-aliquota' ? multiplier : 1;

  // Regra oficial da Cartilha RFB (18/12/2026):
  // Em 2027-2028, a CBS padrão fica 0,1 p.p. menor (10,4%) para acomodar o IBS de 0,1% (soma 10,5%).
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

  // Tributos atuais (mensal)
  const isLucroReal = input.currentRegime.startsWith('lucro-real');
  const isComercio = input.currentRegime.endsWith('comercio');

  const currentPisCofins = round2(
    isLucroReal ? Math.max(0, revenue - purchases) * 0.0925 : revenue * 0.0365,
  );
  const currentSubnational = round2(
    isComercio ? Math.max(0, revenue - purchases) * subRate : revenue * subRate,
  );

  const currentMonthlyTax = round2(currentPisCofins + currentSubnational);
  const currentEffectiveRate = revenue > 0 ? round2((currentMonthlyTax / revenue) * 100) : 0;

  // Cronograma oficial LC 214/2025 + ADCT Art. 128 (2026 a 2033)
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
      phase: 'Teste operacional (CBS 0,9% / IBS 0,1% dispensados)',
      pisCofinsShare: 1,
      subnationalShare: 1,
      cbsMode: 'none',
      ibsMode: 'none',
      ibsFraction: 0,
    },
    {
      year: 2027,
      phase: 'CBS efetiva (-0,1 p.p.) + IBS 0,1% + fim PIS/COFINS',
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
      phase: 'Sistema pleno: 100% CBS + 100% IBS (fim ICMS/ISS)',
      pisCofinsShare: 0,
      subnationalShare: 0,
      cbsMode: 'full',
      ibsMode: 'fraction',
      ibsFraction: 1,
    },
  ];

  const timeline: TransitionYearPoint[] = scheduleSpecs.map((spec) => {
    const pisCofinsTax = round2(currentPisCofins * spec.pisCofinsShare);
    const subnationalTax = round2(currentSubnational * spec.subnationalShare);
    const legacyTax = round2(pisCofinsTax + subnationalTax);

    let cbsDebit = 0;
    let cbsCredit = 0;
    if (spec.cbsMode === 'transition2027') {
      cbsDebit = revenue * cbs2027Eff;
      cbsCredit = purchases * cbs2027CreditRate;
    } else if (spec.cbsMode === 'full') {
      cbsDebit = revenue * cbs2033Eff;
      cbsCredit = purchases * cbs2033CreditRate;
    }

    let ibsDebit = 0;
    let ibsCredit = 0;
    if (spec.ibsMode === 'test01') {
      ibsDebit = revenue * ibs2027Eff;
      ibsCredit = purchases * ibs2027CreditRate;
    } else if (spec.ibsMode === 'fraction') {
      ibsDebit = revenue * ibs2033Eff * spec.ibsFraction;
      ibsCredit = purchases * ibs2033CreditRate * spec.ibsFraction;
    }

    const cbsTax = round2(Math.max(0, cbsDebit - cbsCredit));
    const ibsTax = round2(Math.max(0, ibsDebit - ibsCredit));
    const cbsSurplus = Math.max(0, cbsCredit - cbsDebit);
    const ibsSurplus = Math.max(0, ibsCredit - ibsDebit);
    const creditSurplus = round2(cbsSurplus + ibsSurplus);

    const totalTax = round2(legacyTax + cbsTax + ibsTax);
    const effectiveRate = revenue > 0 ? round2((totalTax / revenue) * 100) : 0;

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
      diffVsCurrent: round2(totalTax - currentMonthlyTax),
    };
  });

  const y2027 = timeline.find((t) => t.year === 2027)!;
  const y2033 = timeline.find((t) => t.year === 2033)!;
  const fullDebit2033 = revenue * (cbs2033Eff + ibs2033Eff);
  const fullCredit2033 = purchases * (cbs2033CreditRate + ibs2033CreditRate);

  return {
    monthlyRevenue: round2(revenue),
    creditablePurchases: round2(purchases),
    reductionPercent,
    purchaseCreditProfile: purchaseProfile,
    cbs2027Rate: round2(cbs2027Eff * 100),
    ibs2027Rate: round2(ibs2027Eff * 100),
    cbs2033Rate: round2(cbs2033Eff * 100),
    ibs2033Rate: round2(ibs2033Eff * 100),
    combinedIva2033Rate: round2((cbs2033Eff + ibs2033Eff) * 100),
    currentPisCofinsMonthly: currentPisCofins,
    currentSubnationalMonthly: currentSubnational,
    currentMonthlyTax,
    currentEffectiveRate,
    tax2027Monthly: y2027.totalTax,
    cbs2027Monthly: y2027.cbsTax,
    ibs2027Monthly: y2027.ibsTax,
    subnational2027Monthly: y2027.subnationalTax,
    creditSurplus2027: y2027.creditSurplus,
    effectiveRate2027: y2027.effectiveRate,
    diff2027Monthly: y2027.diffVsCurrent,
    tax2033Monthly: y2033.totalTax,
    cbs2033Monthly: y2033.cbsTax,
    ibs2033Monthly: y2033.ibsTax,
    creditSurplus2033: y2033.creditSurplus,
    effectiveRate2033: y2033.effectiveRate,
    diff2033Monthly: y2033.diffVsCurrent,
    diff2033Annual: round2(y2033.diffVsCurrent * 12),
    splitPayment2027: round2(y2027.cbsTax + y2027.ibsTax),
    splitPayment2033: round2(y2033.cbsTax + y2033.ibsTax),
    creditsUsed2033: round2(Math.min(fullDebit2033, fullCredit2033)),
    timeline,
  };
}

// Tabelas Simples Nacional (LC 123/2006) para cálculo da alíquota efetiva do DAS
const SIMPLES_BRACKETS: Record<
  SimplesAnexoReforma,
  Array<{ limit: number; rate: number; deduction: number; consumptionShare: number }>
> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.5 },
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.5 },
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.5 },
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.5 },
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.5 },
    { limit: 4_800_000, rate: 0.19, deduction: 378_000, consumptionShare: 0.5 },
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.49 },
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.48 },
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.48 },
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.47 },
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.47 },
    { limit: 4_800_000, rate: 0.33, deduction: 648_000, consumptionShare: 0.45 },
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.32 },
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.35 },
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.37 },
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.4 },
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.42 },
    { limit: 4_800_000, rate: 0.305, deduction: 540_000, consumptionShare: 0.42 },
  ],
};

function calcDasEffective(rbt12: number, anexo: SimplesAnexoReforma): { rate: number; consumptionShare: number } {
  if (rbt12 <= 0) return { rate: 0, consumptionShare: 0.45 };
  const table = SIMPLES_BRACKETS[anexo];
  const bracket = table.find((b) => rbt12 <= b.limit) ?? table[table.length - 1];
  const eff = (rbt12 * bracket.rate - bracket.deduction) / rbt12;
  return { rate: Math.max(0, eff), consumptionShare: bracket.consumptionShare };
}

export function calculateSimplesHibrido(input: SimplesHibridoInput): SimplesHibridoResult {
  const revenue = Math.max(0, input.monthlyRevenue);
  const purchases = Math.max(0, input.creditablePurchases);
  const pricingMode: SimplesPricingMode = input.pricingMode ?? 'manter-margem';
  const purchaseProfile: PurchaseCreditProfile = input.purchaseCreditProfile ?? 'padrao';
  const rbt12 = revenue * 12;

  const { rate: dasRate, consumptionShare } = calcDasEffective(rbt12, input.anexo);
  const { multiplier } = getReductionMultiplier(input.sectorReduction);
  const creditMultiplier = purchaseProfile === 'mesma-aliquota' ? multiplier : 1;

  const cbsRef = Math.max(0, Math.min(100, input.cbsRefRate)) / 100;
  const ibsRef = Math.max(0, Math.min(100, input.ibsRefRate)) / 100;
  const combinedRef = cbsRef + ibsRef;
  const combinedEff = combinedRef * multiplier;
  const combinedCreditRate = combinedRef * creditMultiplier;

  // Cenário 1: Simples Tradicional (Por Dentro do DAS)
  const porDentroDasTotal = round2(revenue * dasRate);
  const porDentroClientCredit = round2(porDentroDasTotal * consumptionShare);
  const porDentroNetPriceForB2B = round2(revenue - porDentroClientCredit);
  const porDentroCompanyNet = round2(revenue - porDentroDasTotal);

  // Cenário 2: Simples Híbrido (CBS/IBS por fora no regime regular)
  const residualDasRate = dasRate * (1 - consumptionShare);
  const hibridoIvaCredit = round2(purchases * combinedCreditRate);

  let hibridoInvoicePrice = revenue;
  let hibridoDasResidual = 0;
  let hibridoIvaDebit = 0;
  let hibridoIvaPayable = 0;
  let hibridoCreditSurplus = 0;

  if (pricingMode === 'manter-margem') {
    // Repassa o IVA por fora para preservar o mesmo líquido da empresa (porDentroCompanyNet):
    // Preço base sem IVA = P_base. DAS residual incide sobre P_base; IVA incide por fora sobre P_base.
    // Queremos: P_base - P_base * residualDasRate + min(ivaCredit, P_base * combinedEff) = porDentroCompanyNet (simplificado: se empresa repassa IVA integral por fora,
    // o cliente paga P_base + P_base * combinedEff e recupera P_base * combinedEff; o líquido da empresa fica P_base * (1 - residualDasRate) + crédito sobre compras).
    // Para manter exatamente porDentroCompanyNet: P_base = max(0, (porDentroCompanyNet - hibridoIvaCredit) / (1 - residualDasRate))
    const denom = Math.max(0.1, 1 - residualDasRate);
    const baseWithoutIva = Math.max(0, (porDentroCompanyNet - hibridoIvaCredit) / denom);
    hibridoDasResidual = round2(baseWithoutIva * residualDasRate);
    hibridoIvaDebit = round2(baseWithoutIva * combinedEff);
    hibridoInvoicePrice = round2(baseWithoutIva + hibridoIvaDebit);
    hibridoIvaPayable = round2(Math.max(0, hibridoIvaDebit - hibridoIvaCredit));
    hibridoCreditSurplus = round2(Math.max(0, hibridoIvaCredit - hibridoIvaDebit));
  } else {
    // Mesmo preço bruto na nota (empresa absorve a diferença de carga)
    hibridoInvoicePrice = round2(revenue);
    hibridoDasResidual = round2(revenue * residualDasRate);
    hibridoIvaDebit = round2(revenue * combinedEff);
    hibridoIvaPayable = round2(Math.max(0, hibridoIvaDebit - hibridoIvaCredit));
    hibridoCreditSurplus = round2(Math.max(0, hibridoIvaCredit - hibridoIvaDebit));
  }

  const hibridoTotalCompanyTax = round2(hibridoDasResidual + hibridoIvaPayable);
  const hibridoClientCredit = hibridoIvaDebit; // Cliente B2B recupera 100% do CBS/IBS destacado
  const hibridoNetPriceForB2B = round2(hibridoInvoicePrice - hibridoClientCredit);
  const hibridoCompanyNet = round2(hibridoInvoicePrice - hibridoTotalCompanyTax);

  const b2bClientSavingsWithHibrido = round2(porDentroNetPriceForB2B - hibridoNetPriceForB2B);
  const companyNetDiffWithHibrido = round2(hibridoCompanyNet - porDentroCompanyNet);

  let recommended: 'POR_DENTRO' | 'HIBRIDO' | 'EMPATE' = 'POR_DENTRO';
  let summaryReason = '';

  if (input.clientType === 'b2c') {
    if (hibridoInvoicePrice < revenue - 50 || companyNetDiffWithHibrido > 50) {
      recommended = 'HIBRIDO';
      summaryReason =
        'Mesmo vendendo para consumidor final (B2C), seu volume de compras com crédito reduz o custo tributário total no Simples Híbrido.';
    } else {
      recommended = 'POR_DENTRO';
      summaryReason =
        'Como seus clientes são pessoas físicas (B2C) e não aproveitam crédito de CBS/IBS, manter o Simples tradicional (por dentro do DAS) resulta em menor preço final e menor carga.';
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
        summaryReason =
          'Os dois regimes entregam resultados muito próximos neste cenário.';
      }
    }
  }

  return {
    monthlyRevenue: round2(revenue),
    dasEffectiveRate: round2(dasRate * 100),
    pricingMode,
    porDentroDasTotal,
    porDentroClientCredit,
    porDentroNetPriceForB2B,
    porDentroCompanyNet,
    hibridoInvoicePrice,
    hibridoDasResidual,
    hibridoIvaDebit,
    hibridoIvaCredit,
    hibridoIvaPayable,
    hibridoCreditSurplus,
    hibridoTotalCompanyTax,
    hibridoClientCredit,
    hibridoNetPriceForB2B,
    hibridoCompanyNet,
    recommended,
    b2bClientSavingsWithHibrido,
    companyNetDiffWithHibrido,
    summaryReason,
  };
}
