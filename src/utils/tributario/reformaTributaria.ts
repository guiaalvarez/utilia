export type CurrentTaxRegime =
  | 'presumido-servicos'
  | 'presumido-comercio'
  | 'lucro-real-servicos'
  | 'lucro-real-comercio';

export type SectorReduction = 'padrao' | 'reducao-30' | 'reducao-60' | 'aliquota-zero';

export type SimplesAnexoReforma = 'anexo1' | 'anexo3' | 'anexo5';

export const CURRENT_REGIME_LABELS: Record<CurrentTaxRegime, string> = {
  'presumido-servicos': 'Lucro Presumido — Serviços (PIS/COFINS 3,65% + ISS)',
  'presumido-comercio': 'Lucro Presumido — Comércio (PIS/COFINS 3,65% + ICMS)',
  'lucro-real-servicos': 'Lucro Real — Serviços (PIS/COFINS 9,25% não cum. + ISS)',
  'lucro-real-comercio': 'Lucro Real — Comércio (PIS/COFINS 9,25% não cum. + ICMS)',
};

export const SECTOR_REDUCTION_LABELS: Record<SectorReduction, string> = {
  padrao: 'Alíquota Padrão (0% redução — Comércio, TI, Consultoria, Indústria)',
  'reducao-30': 'Redução de 30% (Profissões regulamentadas: Contadores, Advogados, Engenheiros)',
  'reducao-60': 'Redução de 60% (Saúde, Educação, Transporte coletivo, Cultura)',
  'aliquota-zero': 'Alíquota Zero (Cesta Básica Nacional de Alimentos)',
};

export const SIMPLES_ANEXO_LABELS: Record<SimplesAnexoReforma, string> = {
  anexo3: 'Anexo III — Serviços (a partir de 6%)',
  anexo5: 'Anexo V — Serviços Intelectuais s/ Fator R (a partir de 15,5%)',
  anexo1: 'Anexo I — Comércio (a partir de 4%)',
};

export interface ReformaTransitionInput {
  monthlyRevenue: number;
  creditablePurchases: number;
  currentRegime: CurrentTaxRegime;
  currentSubnationalRate: number; // ISS (2-5%) ou ICMS (7-22%)
  sectorReduction: SectorReduction;
  cbsRefRate: number; // ex.: 8.8 (%)
  ibsRefRate: number; // ex.: 17.7 (%)
}

export interface TransitionYearPoint {
  year: number;
  label: string;
  phase: string;
  legacyTax: number;
  cbsTax: number;
  ibsTax: number;
  totalTax: number;
  effectiveRate: number;
  diffVsCurrent: number;
}

export interface ReformaTransitionResult {
  monthlyRevenue: number;
  creditablePurchases: number;
  reductionPercent: number;
  cbsEffectiveRate: number;
  ibsEffectiveRate: number;
  combinedIvaRate: number;
  currentMonthlyTax: number;
  currentEffectiveRate: number;
  tax2027Monthly: number;
  effectiveRate2027: number;
  diff2027Monthly: number;
  tax2033Monthly: number;
  effectiveRate2033: number;
  diff2033Monthly: number;
  diff2033Annual: number;
  splitPayment2027: number;
  splitPayment2033: number;
  creditsGenerated2033: number;
  timeline: TransitionYearPoint[];
}

export interface SimplesHibridoInput {
  monthlyRevenue: number;
  anexo: SimplesAnexoReforma;
  creditablePurchases: number;
  clientType: 'b2b' | 'b2c';
  sectorReduction: SectorReduction;
  cbsRefRate: number;
  ibsRefRate: number;
}

export interface SimplesHibridoResult {
  monthlyRevenue: number;
  dasEffectiveRate: number;
  // Cenário 1: Por Dentro (DAS tradicional)
  porDentroDasTotal: number;
  porDentroClientCredit: number;
  porDentroNetPriceForB2B: number;
  porDentroCompanyNet: number;
  // Cenário 2: Híbrido (CBS/IBS por fora)
  hibridoDasResidual: number;
  hibridoIvaDebit: number;
  hibridoIvaCredit: number;
  hibridoIvaPayable: number;
  hibridoTotalCompanyTax: number;
  hibridoClientCredit: number;
  hibridoNetPriceForB2B: number;
  hibridoCompanyNet: number;
  // Comparação
  recommended: 'POR_DENTRO' | 'HIBRIDO' | 'EMPATE';
  b2bClientSavingsWithHibrido: number;
  companyTaxDiffWithHibrido: number;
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
  const subRate = Math.max(0, Math.min(35, input.currentSubnationalRate)) / 100;
  const cbsRef = Math.max(0, Math.min(30, input.cbsRefRate)) / 100;
  const ibsRef = Math.max(0, Math.min(35, input.ibsRefRate)) / 100;

  const { multiplier, percent: reductionPercent } = getReductionMultiplier(input.sectorReduction);
  const cbsEff = cbsRef * multiplier;
  const ibsEff = ibsRef * multiplier;

  // Tributos atuais (mensal)
  const isLucroReal = input.currentRegime.startsWith('lucro-real');
  const isComercio = input.currentRegime.endsWith('comercio');

  const currentPisCofins = isLucroReal
    ? Math.max(0, revenue - purchases) * 0.0925
    : revenue * 0.0365;

  const currentSubnational = isComercio
    ? Math.max(0, revenue - purchases) * subRate
    : revenue * subRate;

  const currentMonthlyTax = round2(currentPisCofins + currentSubnational);
  const currentEffectiveRate = revenue > 0 ? round2((currentMonthlyTax / revenue) * 100) : 0;

  // CBS e IBS plenos (não cumulativos: débito na venda menos crédito nas compras)
  const fullCbsDebit = revenue * cbsEff;
  const fullCbsCredit = purchases * cbsRef;
  const fullCbsNet = round2(Math.max(0, fullCbsDebit - fullCbsCredit));

  const fullIbsDebit = revenue * ibsEff;
  const fullIbsCredit = purchases * ibsRef;
  const fullIbsNet = round2(Math.max(0, fullIbsDebit - fullIbsCredit));

  // IBS de teste (0,1% em 2027-2028)
  const ibsTestRate = 0.001 * multiplier;
  const ibsTest2027 = round2(Math.max(0, revenue * ibsTestRate - purchases * 0.001));

  // Cronograma oficial LC 214/2025 (2026 a 2033)
  const scheduleSpecs: Array<{
    year: number;
    phase: string;
    pisCofinsShare: number;
    subnationalShare: number;
    cbsMode: 'none' | 'full';
    ibsMode: 'none' | 'test01' | 'fraction';
    ibsFraction: number;
  }> = [
    {
      year: 2026,
      phase: 'Teste operacional (alíquotas compensáveis)',
      pisCofinsShare: 1,
      subnationalShare: 1,
      cbsMode: 'none',
      ibsMode: 'none',
      ibsFraction: 0,
    },
    {
      year: 2027,
      phase: 'CBS plena + extinção PIS/COFINS + IBS 0,1%',
      pisCofinsShare: 0,
      subnationalShare: 1,
      cbsMode: 'full',
      ibsMode: 'test01',
      ibsFraction: 0,
    },
    {
      year: 2028,
      phase: 'CBS plena + IBS 0,1% + ICMS/ISS 100%',
      pisCofinsShare: 0,
      subnationalShare: 1,
      cbsMode: 'full',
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
      phase: 'Sistema pleno: 100% CBS + IBS (fim ICMS/ISS)',
      pisCofinsShare: 0,
      subnationalShare: 0,
      cbsMode: 'full',
      ibsMode: 'fraction',
      ibsFraction: 1,
    },
  ];

  const timeline: TransitionYearPoint[] = scheduleSpecs.map((spec) => {
    const legacyTax = round2(
      currentPisCofins * spec.pisCofinsShare + currentSubnational * spec.subnationalShare,
    );
    const cbsTax = spec.cbsMode === 'full' ? fullCbsNet : 0;
    const ibsTax =
      spec.ibsMode === 'test01'
        ? ibsTest2027
        : spec.ibsMode === 'fraction'
          ? round2(fullIbsNet * spec.ibsFraction)
          : 0;
    const totalTax = round2(legacyTax + cbsTax + ibsTax);
    const effectiveRate = revenue > 0 ? round2((totalTax / revenue) * 100) : 0;
    return {
      year: spec.year,
      label: String(spec.year),
      phase: spec.phase,
      legacyTax,
      cbsTax,
      ibsTax,
      totalTax,
      effectiveRate,
      diffVsCurrent: round2(totalTax - currentMonthlyTax),
    };
  });

  const y2027 = timeline.find((t) => t.year === 2027)!;
  const y2033 = timeline.find((t) => t.year === 2033)!;

  return {
    monthlyRevenue: round2(revenue),
    creditablePurchases: round2(purchases),
    reductionPercent,
    cbsEffectiveRate: round2(cbsEff * 100),
    ibsEffectiveRate: round2(ibsEff * 100),
    combinedIvaRate: round2((cbsEff + ibsEff) * 100),
    currentMonthlyTax,
    currentEffectiveRate,
    tax2027Monthly: y2027.totalTax,
    effectiveRate2027: y2027.effectiveRate,
    diff2027Monthly: y2027.diffVsCurrent,
    tax2033Monthly: y2033.totalTax,
    effectiveRate2033: y2033.effectiveRate,
    diff2033Monthly: y2033.diffVsCurrent,
    diff2033Annual: round2(y2033.diffVsCurrent * 12),
    splitPayment2027: round2(y2027.cbsTax + y2027.ibsTax),
    splitPayment2033: round2(y2033.cbsTax + y2033.ibsTax),
    creditsGenerated2033: round2(Math.min(fullCbsDebit, fullCbsCredit) + Math.min(fullIbsDebit, fullIbsCredit)),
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
  const rbt12 = revenue * 12;

  const { rate: dasRate, consumptionShare } = calcDasEffective(rbt12, input.anexo);
  const { multiplier } = getReductionMultiplier(input.sectorReduction);
  const cbsRef = Math.max(0, Math.min(30, input.cbsRefRate)) / 100;
  const ibsRef = Math.max(0, Math.min(35, input.ibsRefRate)) / 100;
  const combinedRef = cbsRef + ibsRef;
  const combinedEff = combinedRef * multiplier;

  // Cenário 1: Simples Tradicional (Por Dentro do DAS)
  const porDentroDasTotal = round2(revenue * dasRate);
  const porDentroClientCredit = round2(porDentroDasTotal * consumptionShare);
  const porDentroNetPriceForB2B = round2(revenue - porDentroClientCredit);
  const porDentroCompanyNet = round2(revenue - porDentroDasTotal);

  // Cenário 2: Simples Híbrido (CBS/IBS recolhidos por fora no regime regular)
  const hibridoDasResidual = round2(porDentroDasTotal * (1 - consumptionShare));
  const hibridoIvaDebit = round2(revenue * combinedEff);
  const hibridoIvaCredit = round2(purchases * combinedRef);
  const hibridoIvaPayable = round2(Math.max(0, hibridoIvaDebit - hibridoIvaCredit));
  const hibridoTotalCompanyTax = round2(hibridoDasResidual + hibridoIvaPayable);
  const hibridoClientCredit = hibridoIvaDebit; // Cliente B2B recupera 100% do CBS/IBS destacado
  const hibridoNetPriceForB2B = round2(revenue - hibridoClientCredit);
  const hibridoCompanyNet = round2(revenue - hibridoTotalCompanyTax);

  const b2bClientSavingsWithHibrido = round2(porDentroNetPriceForB2B - hibridoNetPriceForB2B);
  const companyTaxDiffWithHibrido = round2(hibridoTotalCompanyTax - porDentroDasTotal);

  let recommended: 'POR_DENTRO' | 'HIBRIDO' | 'EMPATE' = 'POR_DENTRO';
  let summaryReason = '';

  if (input.clientType === 'b2c') {
    if (companyTaxDiffWithHibrido < -50) {
      recommended = 'HIBRIDO';
      summaryReason =
        'Mesmo vendendo para consumidor final, seu alto volume de compras com crédito reduz o imposto total no Simples Híbrido.';
    } else {
      recommended = 'POR_DENTRO';
      summaryReason =
        'Como seus clientes são pessoas físicas (B2C) e não aproveitam crédito de CBS/IBS, manter o Simples tradicional (por dentro do DAS) gera menor carga tributária.';
    }
  } else {
    // B2B: cliente empresa compara o custo líquido após créditos
    if (b2bClientSavingsWithHibrido > 100 && companyTaxDiffWithHibrido <= b2bClientSavingsWithHibrido * 1.15) {
      recommended = 'HIBRIDO';
      summaryReason =
        'No mercado B2B, o Simples Híbrido transfere crédito integral de CBS/IBS ao cliente empresa, reduzindo o custo líquido da sua nota e aumentando sua competitividade.';
    } else if (Math.abs(companyTaxDiffWithHibrido) <= 50) {
      recommended = 'EMPATE';
      summaryReason =
        'A diferença de carga é muito pequena; avalie se seus clientes B2B exigem crédito integral na negociação.';
    } else {
      recommended = 'POR_DENTRO';
      summaryReason =
        'Mesmo vendendo B2B, o salto de carga no regime regular supera o ganho de crédito para o cliente. Avalie negociar preço ou aumentar aproveitamento de créditos.';
    }
  }

  return {
    monthlyRevenue: round2(revenue),
    dasEffectiveRate: round2(dasRate * 100),
    porDentroDasTotal,
    porDentroClientCredit,
    porDentroNetPriceForB2B,
    porDentroCompanyNet,
    hibridoDasResidual,
    hibridoIvaDebit,
    hibridoIvaCredit,
    hibridoIvaPayable,
    hibridoTotalCompanyTax,
    hibridoClientCredit,
    hibridoNetPriceForB2B,
    hibridoCompanyNet,
    recommended,
    b2bClientSavingsWithHibrido,
    companyTaxDiffWithHibrido,
    summaryReason,
  };
}
