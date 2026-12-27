import { mulCurrency, percentOf, roundCurrency, subCurrency, sumCurrency } from './money';

export type CurrentTaxRegime =
  | 'presumido-servicos'
  | 'presumido-comercio'
  | 'lucro-real-servicos'
  | 'lucro-real-comercio';

export type SectorReduction = 'padrao' | 'reducao-30' | 'reducao-60' | 'aliquota-zero';

export type PurchaseCreditProfile = 'padrao' | 'mesma-aliquota';

export type SimplesAnexoReforma = 'anexo1' | 'anexo3' | 'anexo5';

export type SimplesTablePeriod =
  | '2026'
  | '2027'
  | '2028'
  | '2029'
  | '2030'
  | '2031'
  | '2032'
  | '2033';

/** Aceita o alias legado '2027-2028' (normalizado explicitamente para '2027') sem quebrar integrações existentes. */
export type SimplesTablePeriodInput = SimplesTablePeriod | '2027-2028';

export type SimplesTableStatus =
  | 'official-2026'
  | 'official-transition-2027'
  | 'official-transition-2028'
  | 'pending-regulation-transition'
  | 'pending-regulation-2033';

export type RegulatoryItemStatus =
  | 'vigente'
  | 'transitoria-oficial'
  | 'projecao-estimada'
  | 'pendente-regulamentacao';

export interface SimplesRegulatoryDimension {
  status: RegulatoryItemStatus;
  label: string;
  detail: string;
}

export interface SimplesRegulatoryBreakdown {
  /** Tabelas e repartições internas do DAS (LC 123/06, Res. CGSN 196 e 199/2026) */
  partitionTable: SimplesRegulatoryDimension;
  /** Alíquotas de referência CBS/IBS (Cartilha RFB dez/2026, LC 214/25) */
  referenceRates: SimplesRegulatoryDimension;
  /** Sublimite, limite geral, tolerância de 20% e proporcionalização (LC 123/06) */
  thresholds: SimplesRegulatoryDimension;
  /** Premissas econômicas informadas ou estimadas (RBT12, RBA, RBAA, crédito) */
  economicPremises: SimplesRegulatoryDimension;
  /** Regras de creditamento B2B/B2C e perfil de fornecedores (LC 214/25) */
  creditRules: SimplesRegulatoryDimension;
  /** Regras operacionais de vigência e recolhimento (jan–fev/2027, Ato Conjunto 15/2026) */
  operationalRules: SimplesRegulatoryDimension;
}

export interface JanFeb2027TreatmentNote {
  applies: boolean;
  simplesPuro: string;
  simplesHibrido: string;
  regimeRegular: string;
  atoConjunto15Note: string;
  normativeAmbiguityNote: string;
}

export type SimplesPricingMode = 'manter-margem' | 'mesmo-preco';

export type SimplesRbt12Mode = 'estimado-mensal' | 'manual';

export type SimplesAnalysisHorizon = 'ano-corrente' | 'ano-seguinte';

export type SimplesEffectTiming =
  | 'nenhum'
  | 'ano-seguinte'
  | 'mes-subsequente'
  | 'vigente-desde-janeiro-rbaa'
  | 'retroativo-inicio-atividade';

export type SimplesRbaaLimitStatus =
  | 'nao-informado'
  | 'dentro'
  | 'excesso-ate-20'
  | 'excesso-acima-20';

export type SimplesRbt12WindowRule =
  | '12-meses-imediatamente-anteriores'
  | '12-meses-anteriores-ao-mes-anterior'
  | 'proporcional-inicio-atividade';

export type SimplesRecommendation =
  | 'POR_DENTRO'
  | 'HIBRIDO'
  | 'EMPATE'
  | 'INDETERMINADO'
  | 'NAO_APLICAVEL';

export type SimplesSimulationStatus =
  | 'completa'
  | 'estimada'
  | 'pendente-informacao'
  | 'depende-regulamentacao'
  | 'simples-nao-aplicavel';

export type TaxBaseMode = 'receita-informada' | 'base-liquida-por-fora';

/**
 * Limites legais oficiais do Simples Nacional (Lei Complementar nº 123/2006 e Resolução CGSN nº 140/2018).
 */
export const SIMPLES_LEGAL_THRESHOLDS = {
  /** Sublimite nacional obrigatório para recolhimento de ICMS/ISS no DAS (Art. 13-A e Art. 19 LC 123/2006). */
  sublimit: 3_600_000,
  /** Sublimite mensal proporcional para empresas em início de atividade (1/12 de R$ 3,6M — Art. 13-A e Art. 20 §1º-B). */
  sublimitMonthlyProportional: 300_000,
  /** Faixa de tolerância de 20% sobre o sublimite (Art. 20, §1º-A LC 123/2006; Art. 12 Res. CGSN 140/2018). */
  sublimitTolerance20: 4_320_000,
  /** Limite geral de receita bruta anual de EPP no Simples Nacional (Art. 3º, II LC 123/2006). */
  generalCeiling: 4_800_000,
  /** Limite geral mensal proporcional para empresas em início de atividade (1/12 de R$ 4,8M — Art. 3º §2º LC 123/2006). */
  generalCeilingMonthlyProportional: 400_000,
  /** Faixa de tolerância de 20% sobre o limite geral (Art. 3º, §§ 9º e 9º-A e Art. 31, IV LC 123/2006; Art. 81 Res. CGSN 140/2018). */
  generalCeilingTolerance20: 5_760_000,
} as const;

export interface LegalReferenceEntry {
  norm: string;
  device: string;
  effectivePeriod: string;
  summary: string;
  limitations?: string;
  url: string;
}

export const SIMPLES_LEGAL_REFERENCES: LegalReferenceEntry[] = [
  {
    norm: 'Emenda Constitucional nº 132/2023',
    device: 'ADCT Arts. 124 a 133; CF/88 Arts. 156-A e 195, V',
    effectivePeriod: 'Regra vigente (base constitucional da transição 2026–2032 e sistema pleno 2033)',
    summary:
      'Institui a Reforma Tributária sobre o consumo (CBS federal, IBS estadual/municipal e Imposto Seletivo), cria a transição escalonada de 2026 a 2032 e determina a extinção definitiva de ICMS e ISS a partir de 2033 (Art. 128 do ADCT).',
    url: 'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm',
  },
  {
    norm: 'Lei Complementar nº 123/2006',
    device: 'Art. 3º, II, §§ 2º, 9º, 9º-A, 10, 11 e 12; Art. 30, IV; Art. 31, IV',
    effectivePeriod: 'Regra vigente (2026 e períodos subsequentes)',
    summary:
      'Limite geral de R$ 4.800.000,00 (ou R$ 400.000,00 × meses no ano de início de atividade). Empresa já ativa: excesso ≤ 20% (até R$ 5,76M) exclui em 1º/jan do ano seguinte; excesso > 20% exclui no mês subsequente ao excesso (nunca no próprio mês). Início de atividade: excesso ≤ 20% exclui no ano seguinte; excesso > 20% retroage ao início das atividades. RBAA acima do limite no ano anterior impede permanência no ano corrente.',
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm',
  },
  {
    norm: 'Lei Complementar nº 123/2006',
    device: 'Art. 13-A, Art. 19 e Art. 20, §§ 1º, 1º-A e 1º-B',
    effectivePeriod: 'Regra vigente (2026–2028; transição IBS 2029–2033)',
    summary:
      'Sublimite de R$ 3.600.000,00 (ou R$ 300.000,00 × meses no ano de início de atividade) para recolhimento de ICMS e ISS no DAS. Empresa já ativa: excesso ≤ 20% (até R$ 4,32M) produz efeitos em 1º/jan do ano seguinte; excesso > 20% produz efeitos no mês subsequente. Início de atividade: excesso > 20% retroage ao início das atividades.',
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm',
  },
  {
    norm: 'Lei Complementar nº 123/2006',
    device: 'Art. 18, §§ 1º, 2º, 5º-G e 16-A; Anexos I, III e V',
    effectivePeriod: 'Regra vigente em 2026 e alterações transitórias para 2027+ (LC 214/2025 e LC 227/2026)',
    summary:
      'Alíquota efetiva apurada pela RBT12 (proporcionalizada nos primeiros 12 meses de atividade — §2º), teto legal de 5% para o ISS dentro do DAS em 2026–2028 (§5º-G) e acréscimo de 20% sobre a parcela excedente a R$ 4,8M enquanto durar a permanência residual no ano (§16-A).',
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm',
  },
  {
    norm: 'Resolução CGSN nº 140/2018 (alterada pelas Res. CGSN nº 190, 196 e 199/2026)',
    device: 'Arts. 3º, 12, 21, 24, 45-B, 81, 144-H e 144-I',
    effectivePeriod: 'Regra vigente 2026 e adequações transitórias a partir de 01/01/2027',
    summary:
      'Regulamenta a proporcionalização de início de atividade (Art. 3º, Art. 12 §2º, Art. 21, Art. 81), a permanência de ICMS/ISS no DAS pelo teto da 5ª faixa na 6ª faixa quando o sublimite não produz efeitos no período (Art. 24) e a nova janela da RBT12 a partir de 2027 (12 meses anteriores ao mês anterior ao PA — defasagem de 1 mês).',
    limitations:
      'Para jan–fev/2027, há necessidade de harmonização operacional entre a vigência nominal de 01/01/2027 das Resoluções CGSN nº 196/199 e o adiamento da cobrança de CBS/IBS para 01/03/2027 (Comunicado Conjunto RFB/CGIBS de 23/12/2026).',
    url: 'https://www8.receita.fazenda.gov.br/SimplesNacional/Documentos/Pagina.aspx?id=3',
  },
  {
    norm: 'Lei Complementar nº 214/2025',
    device: 'Art. 12 §2º (base por fora), Art. 14 (trava 26,5%), Art. 41 (Simples Híbrido) e Art. 346 (teste 2026)',
    effectivePeriod: 'Regra vigente/transitória (2026–2032) e projeção dependente de regulamentação (2033)',
    summary:
      'Regulamenta CBS, IBS e IS; faculta o recolhimento de CBS e IBS no regime regular (por fora do DAS) com transferência integral de créditos ao cliente B2B; e define o modelo de transição 2026–2032.',
    limitations:
      'Para 2033 (extinção definitiva de ICMS/ISS — Art. 128 ADCT), as alíquotas definitivas do IBS e a consolidação final dos anexos do Simples dependem de resoluções futuras do Senado Federal, leis estaduais/municipais e regulamentação complementar do CGSN.',
    url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
  },
  {
    norm: 'Lei Complementar nº 227/2026 (CGIBS e alterações na LC nº 123/2006)',
    device: 'Instituição do CGIBS e atualização dos Anexos do Simples Nacional 2027–2033',
    effectivePeriod: 'Regra transitória (2027–2028) e projeção dependente de regulamentação (2033)',
    summary:
      'Institui o Comitê Gestor do IBS (CGIBS) e ajusta a 6ª faixa do Simples Nacional para 2027–2028 (Anexo I: 18,90%; Anexo III: 32,90%; Anexo V: 30,40%), substituindo PIS/COFINS por CBS + fração inicial de IBS na repartição interna do DAS.',
    url: 'https://www.planalto.gov.br/ccivil_03/leis/LCP/Lcp227.htm',
  },
  {
    norm: 'Comunicado Conjunto RFB e CGIBS (23–24/12/2026) — Adiamento p/ 01/03/2027',
    device: 'Comunicado RFB/CGIBS + Ato Conjunto RFB/CGIBS nº 27/2026 (conformidade até 28/02/2027)',
    effectivePeriod: 'Regra transitória (jan–fev/2027 legados; CBS/IBS efetivos em 01/03/2027)',
    summary:
      'Distingue expressamente: (a) Simples Nacional puro (dispensado de alterar procedimentos ou destacar CBS/IBS até 28/02/2027); (b) Simples com opção pelo regime regular/Híbrido (segue cronograma de testes do Ato Conjunto nº 4/2026 sem cobrança efetiva até 28/02/2027); (c) regime regular (PIS/COFINS/IPI até 28/02/2027; CBS/IBS/IS a partir de 01/03/2027).',
    limitations:
      'Há ambiguidade normativa entre a vigência nominal de 01/01/2027 nas Resoluções CGSN nº 196/199 e a dispensa operacional até 28/02/2027; por isso o simulador marca jan–fev/2027 como INDETERMINADO para recomendação definitiva.',
    url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/dezembro/comunicado-conjunto-receita-federal-do-brasil-2013-rfb-e-comite-gestor-do-ibs-2013-cgibs',
  },
  {
    norm: 'Ato Conjunto RFB/CGIBS nº 15/2026 (DOU Extra 15/12/2026)',
    device: 'Recolhimento transitório (saldo estimado + definitivo) — jan a out/2027 (Arts. 1º a 8º; Decreto nº 12.955/2026 e Res. CGIBS nº 6/2026)',
    effectivePeriod: 'Regra transitória (aplicável somente ao regime regular de CBS/IBS)',
    summary:
      'Disciplina prazos estendidos e pagamento de saldo estimado + definitivo da CBS e do IBS para o regime regular (Lucro Presumido/Real). Não altera o vencimento nem a apuração unificada do DAS no Simples Nacional.',
    limitations:
      'Publicado em 14/12/2026 (antes do acordo STF), o texto ainda cita "janeiro a outubro de 2027"; o item 5 do Comunicado RFB/CGIBS de 24/12/2026 sinaliza ajustes normativos subsequentes.',
    url: 'https://www.in.gov.br/web/dou/-/ato-conjunto-rfb/cgibs-n-15-de-14-de-dezembro-de-2026-750092860',
  },
  {
    norm: 'Acordo STF — ADIs 8.053 e 8.071 (Nota Oficial AGU)',
    device: 'Decisão homologatória de 21/12/2026 (Min. Dias Toffoli)',
    effectivePeriod: 'Regra transitória (efeitos imediatos na virada de 2027)',
    summary:
      'Homologa o acordo judicial que adia o início efetivo da cobrança de CBS e IBS para 01/03/2027, fundamentando a ponderação de 2027 (2 meses legados + 10 meses CBS/IBS).',
    url: 'https://www.gov.br/agu/pt-br/comunicacao/noticias/ministro-toffoli-homologa-acordo-e-adia-inicio-da-reforma-tributaria-1',
  },
  {
    norm: 'Resoluções CGSN nº 196/2026 (DOU 24/11/2026) e nº 199/2026 (DOU Extra 22/12/2026)',
    device: 'Art. 2º (Anexo I 2029+), Art. 3º (Anexo V 2027–2033 e redistribuição da 5ª faixa > 21,28%), Art. 4º (revogações da Res. 196) e Art. 144-H',
    effectivePeriod: 'Regra transitória oficial (2027–2028) e tabelas legais expressas de transição/sistema pleno (2029–2033)',
    summary:
      'Conferem literalmente os percentuais de repartição do Anexo I (em conjunto com LC nº 214/2025 Anexo XVIII) e do Anexo V (2027–2033), restauram as alíquotas nominais da 6ª faixa em 2029 (19,00% / 33,00% / 30,50%), definem a redução do teto de ISS de 2029 (4,5%) até 2032 (3,0%) e extinção em 2033, e fixam a fórmula proporcional de redistribuição na 5ª faixa acima do teto.',
    limitations:
      'As tabelas de 2029–2033 foram conferidas literalmente no texto legal vigente em dez/2026, mas permanecem sujeitas a futuras atualizações do Senado, leis estaduais/municipais e novas resoluções do CGSN antes da vigência efetiva de cada ano.',
    url: 'https://www.in.gov.br/web/dou/-/resolucao-cgsn-n-199-de-18-de-dezembro-de-2026-752249777',
  },
];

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
  /**
   * Período de vigência da tabela do Simples Nacional:
   * - '2026': LC nº 123/2006 (PIS/COFINS + ICMS/ISS)
   * - '2027': LC nº 214/2025 + LC nº 227/2026 + Res. CGSN nº 196 e nº 199/2026 (CBS + IBS inicial + 6ª faixa ajustada)
   * - '2028': LC nº 214/2025 + LC nº 227/2026 + Res. CGSN nº 196 e nº 199/2026 (ano cheio de transição)
   * - '2033': Sistema pleno (ICMS/ISS extintos — Art. 128 ADCT; projeção indicativa sujeita a regulamentação futura)
   * Aceita também o alias legado '2027-2028' (normalizado para '2027').
   */
  simplesPeriod?: SimplesTablePeriodInput;
  /** Ano do Período de Apuração (PA). Quando informado, alinha o período da tabela e a janela da RBT12. */
  paYear?: number;
  /**
   * Mês do Período de Apuração (PA: 1 = janeiro ... 12 = dezembro).
   * Quando informado, os efeitos temporais de excesso > 20% respeitam estritamente o mês do excesso
   * (nunca aplicam o efeito no próprio mês em que ocorreu o excesso para empresas já ativas).
   */
  paMonth?: number;
  /**
   * Mês do ano-calendário em que a RBA ultrapassou a tolerância de 20% do sublimite (1..12).
   * - Igual a `paMonth`: excesso ocorreu neste próprio mês -> ICMS/ISS permanece no DAS neste PA e sai apenas no mês seguinte.
   * - Menor que `paMonth`: excesso ocorreu em mês anterior -> impedimento já está ativo neste PA.
   * - `null` (não informado) com `paMonth >= 2` e RBA > 4,32M: resultado fica `INDETERMINADO` exigindo o mês do excesso.
   */
  sublimitExcessMonth?: number | null;
  /**
   * Mês do ano-calendário em que a RBA ultrapassou a tolerância de 20% do limite geral (1..12).
   * - Igual a `paMonth`: empresa ainda recolhe o último DAS neste PA (exclusão no mês seguinte — Art. 3º §9º LC 123/2006).
   * - Menor que `paMonth`: empresa já está excluída do Simples neste PA.
   */
  ceilingExcessMonth?: number | null;
  /**
   * Data de início de atividade da empresa (formato ISO `YYYY-MM-DD`).
   * Quando o ano de início coincide com `paYear`, aplica proporcionalização de limites e sublimites
   * (R$ 400 mil × meses e R$ 300 mil × meses) e efeito retroativo se excesso > 20% (Art. 3º §§ 2º, 10–12 LC 123/2006).
   * Quando o ano de início coincide com `paYear - 1`, proporcionaliza também os limites usados na checagem da RBAA.
   */
  activityStartDate?: string | null;
  /**
   * Define como RBT12 e RBA são informados:
   * - 'estimado-mensal': estima RBT12 = RBA = faturamento mensal × 12 (ou proporcional no início de atividade).
   * - 'manual': utiliza o RBT12 efetivo (`rbt12Manual`) para faixa/alíquota do DAS (Art. 18 §1º LC 123/2006)
   *   e a RBA efetiva (`rbaManual`) para sublimite e limite geral (Art. 3º e Art. 20 LC 123/2006).
   */
  rbt12Mode?: SimplesRbt12Mode;
  /** RBT12 efetivo da janela legal aplicável ao PA (define faixa e alíquota do DAS). */
  rbt12Manual?: number;
  /**
   * RBA efetiva acumulada no ano-calendário em curso (de janeiro — ou do início de atividade — até o PA).
   * Define ultrapassagem do sublimite e do limite geral no ano corrente.
   */
  rbaManual?: number;
  /**
   * RBAA efetiva — Receita Bruta Acumulada no Ano-calendário Anterior (em R$).
   * Verifica separadamente se no ano anterior houve excesso do sublimite (R$ 3,6M ou proporcional)
   * ou do limite geral (R$ 4,8M ou proporcional), dentro ou acima da tolerância de 20%, determinando
   * os efeitos já vigentes desde 1º de janeiro do ano corrente.
   */
  rbaaManual?: number | null;
  /**
   * Atalho booleano retrocompatível indicando excesso do sublimite no ano-calendário anterior (RBAA > R$ 3,6M)
   * quando o valor exato da RBAA não é informado.
   */
  previousYearSublimitExceeded?: boolean;
  /**
   * Atalho booleano indicando excesso do limite geral no ano-calendário anterior (RBAA > R$ 4,8M)
   * quando o valor exato da RBAA não é informado.
   */
  previousYearCeilingExceeded?: boolean;
  /**
   * Confirmação explícita do usuário de que a RBAA do ano anterior não ultrapassou sublimite nem limite geral,
   * liberando resultado conclusivo quando o valor exato da RBAA não é digitado.
   * Sem `rbaaManual`, sem os booleanos de excesso e sem esta confirmação, empresas já ativas retornam `INDETERMINADO`.
   */
  rbaaConfirmedNoExcess?: boolean;
  /**
   * Horizonte temporal avaliado para efeitos de sublimite e exclusão:
   * - 'ano-corrente': período atual (`paYear` / `paMonth`).
   * - 'ano-seguinte': a partir de 1º de janeiro do ano-calendário subsequente (`paYear + 1`).
   */
  analysisHorizon?: SimplesAnalysisHorizon;
  /** Alíquota externa de ICMS/ISS (%) recolhida fora do DAS quando o impedimento do sublimite está ativo no período */
  externalSubnationalRate?: number;
  cbsRefRate: number;
  ibsRefRate: number;
}

export interface SimplesHibridoResult {
  monthlyRevenue: number;
  /** Ano do Período de Apuração (PA) considerado na simulação */
  paYear: number;
  /** Mês do Período de Apuração (PA: 1..12) quando informado; null em modo resumido sem PA mensal */
  paMonth: number | null;
  /** Rótulo legível do PA (ex.: '03/2027' ou 'Ano-calendário 2026') */
  paLabel: string;
  /** Receita Bruta da janela legal RBT12 — determina faixa e alíquota efetiva do DAS (Art. 18 §1º LC 123/2006) */
  rbt12: number;
  /** Regra da janela de apuração da RBT12 aplicável ao PA */
  rbt12WindowRule: SimplesRbt12WindowRule;
  /** Descrição objetiva da janela de meses que compõe a RBT12 neste PA */
  rbt12WindowLabel: string;
  /** Receita Bruta Acumulada no ano-calendário (jan — ou abertura — até o PA) — verifica sublimite e limite geral */
  rba: number;
  /** True quando a RBA não foi informada explicitamente e foi estimada */
  rbaIsEstimated: boolean;
  /** RBAA (Receita Bruta Acumulada no Ano-calendário Anterior) informada, ou null se não informada */
  rbaa: number | null;
  /** Classificação da RBAA frente ao sublimite do ano anterior */
  rbaaSublimitStatus: SimplesRbaaLimitStatus;
  /** Classificação da RBAA frente ao limite geral do ano anterior */
  rbaaCeilingStatus: SimplesRbaaLimitStatus;
  /** Limite do sublimite usado para aferir a RBAA (integral ou proporcional se abriu no ano anterior) */
  rbaaEffectiveSublimit: number;
  /** Limite geral usado para aferir a RBAA (integral ou proporcional se abriu no ano anterior) */
  rbaaEffectiveCeiling: number;
  /** Explicação objetiva das consequências da RBAA no ano corrente */
  rbaaConsequenceNote: string | null;
  /** True quando houve ultrapassagem do sublimite no ano anterior (RBAA > sublimite) */
  previousYearSublimitExceeded: boolean;
  /** True quando houve ultrapassagem do limite geral no ano anterior (RBAA > limite geral) -> excluído em 1º/jan */
  previousYearCeilingExceeded: boolean;
  /** Informações de início de atividade e proporcionalização (Art. 3º §§ 2º, 10–12 e Art. 20 §1º-B LC 123/2006) */
  activityStartDate: string | null;
  isOpeningYear: boolean;
  activeMonthsInYear: number;
  effectiveSublimit: number;
  effectiveSublimitTolerance20: number;
  effectiveGeneralCeiling: number;
  effectiveGeneralCeilingTolerance20: number;
  proportionalizationNote: string | null;
  rbt12Mode: SimplesRbt12Mode;
  rbt12MethodNote: string;
  analysisHorizon: SimplesAnalysisHorizon;
  clientType: 'b2b' | 'b2c';
  simplesPeriod: SimplesTablePeriod;
  simplesTableStatus: SimplesTableStatus;
  simplesTableLegalNote: string;
  /** Decomposição granular do status normativo por dimensão (evita selo único simplificado) */
  regulatoryBreakdown: SimplesRegulatoryBreakdown;
  /** Tratamento normativo específico de jan–fev/2027 (Simples puro × Híbrido × Regime Regular × Ato Conjunto 15/2026) */
  janFeb2027Treatment: JanFeb2027TreatmentNote | null;
  /** Estado consolidado da simulação para distinção clara na interface (5 estados explícitos) */
  simulationStatus: SimplesSimulationStatus;
  simulationStatusLabel: string;
  /** Lista de informações obrigatórias ausentes ou inconsistências quando `simulationStatus === 'pendente-informacao'` */
  missingFields: string[];
  /** Lista de premissas estimadas ativas */
  estimatedPremises: string[];
  /** True quando a simulação possui dados completos, base normativa vigente e enquadramento válido para gerar recomendação */
  isConclusive: boolean;
  dasEffectiveRate: number;
  /** Percentual de tributos de consumo dentro do DAS na faixa/regra aplicada ao período */
  dasConsumptionSharePercent: number;
  /** Detalhamento dos tributos sobre consumo na repartição interna do DAS na faixa aplicada */
  dasConsumptionBreakdownLabel: string;
  /** Indica se o sublimite aplicável (integral ou proporcional) foi ultrapassado pela RBA ou pela RBAA */
  sublimitExceeded: boolean;
  /** Indica excesso > 20% sobre o sublimite aplicável na RBA corrente */
  sublimitImmediateEffect: boolean;
  /** Momento legal de início do impedimento de ICMS/ISS no DAS */
  sublimitEffectTiming: SimplesEffectTiming;
  /** Rótulo de início dos efeitos do sublimite (ex.: '01/07/2026', '01/01/2027', 'Retroativo a 15/07/2026') */
  sublimitEffectStartLabel: string | null;
  /** True quando o excesso > 20% do sublimite exige informar o mês do excesso para definir se já vigora neste PA */
  requiresSublimitExcessMonth: boolean;
  /** True quando empresa já ativa não informou RBAA nem confirmou ausência de excesso no ano anterior */
  requiresRbaaConfirmation: boolean;
  /** Tabela efetivamente aplicada no cálculo do DAS (ex.: '2026' em jan–fev/2027 devido ao adiamento RFB/CGIBS) */
  effectiveDasTableUsed: SimplesTablePeriod;
  /** True quando PA é jan/2027 ou fev/2027 e o motor aplica o regime legado (PIS/COFINS + ICMS/ISS) */
  isJanFeb2027Deferred: boolean;
  /** True somente quando o impedimento de ICMS/ISS no DAS está EFETIVAMENTE ativo no PA/horizonte analisado */
  externalSubnationalAppliesNow: boolean;
  /** True quando o sublimite foi ultrapassado mas ICMS/ISS ainda permanece no DAS neste PA (excesso ≤ 20% no ano ou excesso > 20% no próprio mês) */
  subnationalRemainsInDasThisYear: boolean;
  /** Indica se o limite geral aplicável (integral ou proporcional) foi ultrapassado pela RBA ou pela RBAA */
  simplesCeilingExceeded: boolean;
  /** Indica excesso > 20% sobre o limite geral aplicável na RBA corrente */
  simplesImmediateExclusion: boolean;
  /** Momento legal de início da exclusão do Simples Nacional */
  simplesExclusionEffectTiming: SimplesEffectTiming;
  /** Rótulo de início dos efeitos da exclusão (ex.: '01/01/2027', '01/07/2026', 'Retroativo a 15/07/2026') */
  simplesExclusionStartLabel: string | null;
  /** True = já excluído neste PA; false = ainda no Simples neste PA (exclusão futura); null = depende do mês do excesso */
  simplesExcludedInCurrentPa: boolean | null;
  /** True quando o enquadramento no Simples Nacional ainda vigora no PA/horizonte analisado */
  simplesApplicableInPeriod: boolean;
  simplesCeilingWarning: string | null;
  /** True quando o recolhimento externo de ICMS/ISS (ou IBS em 2033) está ativo no período e a alíquota externa não foi informada */
  requiresExternalSubnationalRate: boolean;
  /** Alíquota externa efetivamente aplicada (null quando obrigatória e ausente — nunca substituída silenciosamente por 0) */
  externalSubnationalRateApplied: number | null;
  sublimitWarning: string | null;
  pricingMode: SimplesPricingMode;
  // Cenário 1: Por Dentro (DAS tradicional)
  porDentroDasTotal: number;
  /** ICMS/ISS recolhido FORA do DAS quando `externalSubnationalAppliesNow` é true e a alíquota externa foi informada */
  porDentroExternalSubnationalTax: number;
  /** Carga tributária total no Simples Por Dentro (DAS + ICMS/ISS externo quando aplicável e informado) */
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
  recommended: SimplesRecommendation;
  /** Economia líquida para cliente B2B (estritamente 0 no modo B2C ou quando inconclusivo/não aplicável) */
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

  // Créditos potenciais e aproveitáveis apurados separadamente por tributo (CBS federal × IBS subnacional),
  // garantindo reconciliação exata ao centavo com `timeline` (sem compensação cruzada CBS <-> IBS).
  const cbsDebit2027 = mulCurrency(ivaBaseRevenue, cbs2027Eff);
  const cbsCredit2027 = mulCurrency(purchases, cbs2027CreditRate);
  const ibsDebit2027 = mulCurrency(ivaBaseRevenue, ibs2027Eff);
  const ibsCredit2027 = mulCurrency(purchases, ibs2027CreditRate);
  const fullCredit2027 = sumCurrency(cbsCredit2027, ibsCredit2027);
  const creditUsable2027 = sumCurrency(
    Math.min(cbsDebit2027, cbsCredit2027),
    Math.min(ibsDebit2027, ibsCredit2027),
  );

  const cbsDebit2033 = mulCurrency(ivaBaseRevenue, cbs2033Eff);
  const cbsCredit2033 = mulCurrency(purchases, cbs2033CreditRate);
  const ibsDebit2033 = mulCurrency(ivaBaseRevenue, ibs2033Eff);
  const ibsCredit2033 = mulCurrency(purchases, ibs2033CreditRate);
  const fullCredit2033 = sumCurrency(cbsCredit2033, ibsCredit2033);
  const creditUsable2033 = sumCurrency(
    Math.min(cbsDebit2033, cbsCredit2033),
    Math.min(ibsDebit2033, ibsCredit2033),
  );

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

export interface SimplesBracketRow {
  limit: number;
  rate: number;
  deduction: number;
  /** Participação total de tributos sobre consumo dentro da alíquota da faixa */
  consumptionShare: number;
  /** Participação específica de ICMS (Anexo I) ou ISS (Anexos III/V) dentro do DAS (0 na 6ª faixa e em 2033) */
  subnationalShare: number;
  /** Participação de PIS+COFINS (2026) ou CBS (2027+) na repartição interna do DAS */
  federalConsumptionShare: number;
  /** Participação específica do IBS na repartição interna do DAS (0 em 2026; 0,17%–0,21% em 2027–2028; integral em 2033) */
  ibsShare: number;
  /**
   * Participação dos tributos não-consumo (IRPJ + CSLL + CPP) na repartição interna do DAS.
   * Deve somar exatamente 1,00 (100%) com os tributos sobre consumo em toda faixa/anexo/ano.
   */
  nonConsumptionShare: number;
}

/**
 * Tabelas explícitas de transição (2029–2032) e sistema pleno (2033), conferidas
 * integralmente nos textos oficiais primários em 27/12/2026 — SEM proporcionalização
 * nem clonagem a partir de 2027–2028:
 * - Anexo I (Comércio): LC nº 214/2025, Anexo XVIII (Planalto — lcp214.htm) e Res. CGSN nº 199/2026, Art. 2º.
 * - Anexo III (Serviços): LC nº 214/2025, Anexo XX, redação dada pela LC nº 227/2026 (Senado Federal).
 * - Anexo V (Serviços, fator "r" < 28%): Res. CGSN nº 199/2026, Art. 3º (DOU Extra 22/12/2026) e LC nº 214/2025, Anexo XXII.
 * Em 2033, ICMS e ISS estão extintos (`subnationalShare: 0`) e substituídos integralmente pelo IBS (Art. 128 ADCT).
 * Todas as 90 combinações (5 anos × 3 anexos × 6 faixas) fecham em exatamente 100,00%.
 */

/**
 * Coeficientes legais de redistribuição proporcional na 5ª faixa quando a alíquota efetiva
 * excede o ponto de saturação do teto de ISS:
 * - Anexo III (LC nº 227/2026, Anexo XX): `AE > 14,92537%` em 2027–2032.
 *   Nota normativa: em 2030, a soma dos coeficientes literais da LC nº 227/2026 é 99,99%
 *   (5,46 + 4,78 + 21,31 + 59,29 + 9,15) por arredondamento legislativo de centésimo.
 * - Anexo V (Res. CGSN nº 199/2026, Art. 3º): `AE > 21,28%` em 2027–2032.
 */
export interface FifthBracketIssRedistributionRule {
  anexo: 'anexo3' | 'anexo5';
  period: Exclude<SimplesTablePeriod, '2026' | '2033'>;
  thresholdEffectiveRate: number;
  issCap: number;
  irpjShare: number;
  csllShare: number;
  cbsShare: number;
  cppShare: number;
  ibsShare: number;
  sourceNorm: string;
}

export const SIMPLES_FIFTH_BRACKET_ISS_REDISTRIBUTION: Record<
  'anexo3' | 'anexo5',
  Record<Exclude<SimplesTablePeriod, '2026' | '2033'>, FifthBracketIssRedistributionRule>
> = {
  anexo3: {
    '2027': {
      anexo: 'anexo3',
      period: '2027',
      thresholdEffectiveRate: 0.1492537,
      issCap: 0.05,
      irpjShare: 0.0602,
      csllShare: 0.0526,
      cbsShare: 0.232,
      cppShare: 0.6526,
      ibsShare: 0.0026,
      sourceNorm: 'LC nº 227/2026 (Anexo XX — Anexo III, 2027–2028)',
    },
    '2028': {
      anexo: 'anexo3',
      period: '2028',
      thresholdEffectiveRate: 0.1492537,
      issCap: 0.05,
      irpjShare: 0.0602,
      csllShare: 0.0526,
      cbsShare: 0.232,
      cppShare: 0.6526,
      ibsShare: 0.0026,
      sourceNorm: 'LC nº 227/2026 (Anexo XX — Anexo III, 2027–2028)',
    },
    '2029': {
      anexo: 'anexo3',
      period: '2029',
      thresholdEffectiveRate: 0.1492537,
      issCap: 0.045,
      irpjShare: 0.0573,
      csllShare: 0.0501,
      cbsShare: 0.2233,
      cppShare: 0.6213,
      ibsShare: 0.048,
      sourceNorm: 'LC nº 227/2026 (Anexo XX — Anexo III, 2029)',
    },
    '2030': {
      anexo: 'anexo3',
      period: '2030',
      thresholdEffectiveRate: 0.1492537,
      issCap: 0.04,
      irpjShare: 0.0546,
      csllShare: 0.0478,
      cbsShare: 0.2131,
      cppShare: 0.5929,
      ibsShare: 0.0915,
      sourceNorm: 'LC nº 227/2026 (Anexo XX — Anexo III, 2030; soma literal 99,99%)',
    },
    '2031': {
      anexo: 'anexo3',
      period: '2031',
      thresholdEffectiveRate: 0.1492537,
      issCap: 0.035,
      irpjShare: 0.0523,
      csllShare: 0.0457,
      cbsShare: 0.2038,
      cppShare: 0.5669,
      ibsShare: 0.1313,
      sourceNorm: 'LC nº 227/2026 (Anexo XX — Anexo III, 2031)',
    },
    '2032': {
      anexo: 'anexo3',
      period: '2032',
      thresholdEffectiveRate: 0.1492537,
      issCap: 0.03,
      irpjShare: 0.0501,
      csllShare: 0.0438,
      cbsShare: 0.1952,
      cppShare: 0.5432,
      ibsShare: 0.1677,
      sourceNorm: 'LC nº 227/2026 (Anexo XX — Anexo III, 2032)',
    },
  },
  anexo5: {
    '2027': {
      anexo: 'anexo5',
      period: '2027',
      thresholdEffectiveRate: 0.2128,
      issCap: 0.05,
      irpjShare: 0.3007,
      csllShare: 0.1634,
      cbsShare: 0.2217,
      cppShare: 0.3117,
      ibsShare: 0.0025,
      sourceNorm: 'Res. CGSN nº 199/2026 (Art. 3º — Anexo V, 2027–2028)',
    },
    '2028': {
      anexo: 'anexo5',
      period: '2028',
      thresholdEffectiveRate: 0.2128,
      issCap: 0.05,
      irpjShare: 0.3007,
      csllShare: 0.1634,
      cbsShare: 0.2217,
      cppShare: 0.3117,
      ibsShare: 0.0025,
      sourceNorm: 'Res. CGSN nº 199/2026 (Art. 3º — Anexo V, 2027–2028)',
    },
    '2029': {
      anexo: 'anexo5',
      period: '2029',
      thresholdEffectiveRate: 0.2128,
      issCap: 0.045,
      irpjShare: 0.2917,
      csllShare: 0.1585,
      cbsShare: 0.2175,
      cppShare: 0.3025,
      ibsShare: 0.0298,
      sourceNorm: 'Res. CGSN nº 199/2026 (Art. 3º — Anexo V, 2029)',
    },
    '2030': {
      anexo: 'anexo5',
      period: '2030',
      thresholdEffectiveRate: 0.2128,
      issCap: 0.04,
      irpjShare: 0.2833,
      csllShare: 0.1539,
      cbsShare: 0.2112,
      cppShare: 0.2937,
      ibsShare: 0.0579,
      sourceNorm: 'Res. CGSN nº 199/2026 (Art. 3º — Anexo V, 2030)',
    },
    '2031': {
      anexo: 'anexo5',
      period: '2031',
      thresholdEffectiveRate: 0.2128,
      issCap: 0.035,
      irpjShare: 0.2753,
      csllShare: 0.1496,
      cbsShare: 0.2053,
      cppShare: 0.2854,
      ibsShare: 0.0844,
      sourceNorm: 'Res. CGSN nº 199/2026 (Art. 3º — Anexo V, 2031)',
    },
    '2032': {
      anexo: 'anexo5',
      period: '2032',
      thresholdEffectiveRate: 0.2128,
      issCap: 0.03,
      irpjShare: 0.2678,
      csllShare: 0.1455,
      cbsShare: 0.1997,
      cppShare: 0.2776,
      ibsShare: 0.1094,
      sourceNorm: 'Res. CGSN nº 199/2026 (Art. 3º — Anexo V, 2032)',
    },
  },
};

export interface FifthBracketDistributionResult {
  applied: boolean;
  effectiveRate: number;
  issCap: number | null;
  issRate: number;
  cbsRate: number;
  ibsRate: number;
  nonConsumptionRate: number;
  irpjRate: number | null;
  csllRate: number | null;
  cppRate: number | null;
  consumptionRate: number;
  consumptionShare: number;
  federalOnlyRate: number;
  federalConsumptionShare: number;
  sourceNorm: string | null;
}

/**
 * Calcula a distribuição efetiva da 5ª faixa aplicando exatamente a fórmula legal
 * de redistribuição proporcional quando a alíquota efetiva ultrapassa o teto de ISS
 * (LC nº 227/2026 Anexo XX p/ Anexo III; Res. CGSN nº 199/2026 Art. 3º p/ Anexo V).
 */
export function calculateDasFifthBracketDistribution(
  effectiveRate: number,
  anexo: SimplesAnexoReforma,
  period: SimplesTablePeriod,
): FifthBracketDistributionResult {
  const row5 = SIMPLES_BRACKETS_BY_PERIOD[period].tables[anexo][4];
  const ae = Math.max(0, effectiveRate);

  if ((anexo === 'anexo3' || anexo === 'anexo5') && period !== '2026' && period !== '2033') {
    const rule = SIMPLES_FIFTH_BRACKET_ISS_REDISTRIBUTION[anexo][period];
    if (ae > rule.thresholdEffectiveRate && ae > rule.issCap) {
      const excess = ae - rule.issCap;
      const irpjRate = excess * rule.irpjShare;
      const csllRate = excess * rule.csllShare;
      const cbsRate = excess * rule.cbsShare;
      const cppRate = excess * rule.cppShare;
      const ibsRate = excess * rule.ibsShare;
      const issRate = rule.issCap;
      const nonConsumptionRate = irpjRate + csllRate + cppRate;
      const consumptionRate = cbsRate + ibsRate + issRate;
      const federalOnlyRate = excess;
      const federalConsumptionRate = cbsRate + ibsRate;
      const totalDistributed = nonConsumptionRate + consumptionRate;
      return {
        applied: true,
        effectiveRate: ae,
        issCap: rule.issCap,
        issRate,
        cbsRate,
        ibsRate,
        nonConsumptionRate,
        irpjRate,
        csllRate,
        cppRate,
        consumptionRate,
        consumptionShare: totalDistributed > 0 ? consumptionRate / totalDistributed : row5.consumptionShare,
        federalOnlyRate,
        federalConsumptionShare: federalOnlyRate > 0 ? federalConsumptionRate / federalOnlyRate : 0,
        sourceNorm: rule.sourceNorm,
      };
    }
  }

  const issRate = ae * row5.subnationalShare;
  const cbsRate = ae * row5.federalConsumptionShare;
  const ibsRate = ae * row5.ibsShare;
  const nonConsumptionRate = ae * row5.nonConsumptionShare;
  const consumptionRate = cbsRate + ibsRate + issRate;
  const federalOnlyRate = ae * Math.max(0, 1 - row5.subnationalShare);
  const federalConsumptionRate = cbsRate + ibsRate;
  return {
    applied: false,
    effectiveRate: ae,
    issCap: null,
    issRate,
    cbsRate,
    ibsRate,
    nonConsumptionRate,
    irpjRate: null,
    csllRate: null,
    cppRate: null,
    consumptionRate,
    consumptionShare: row5.consumptionShare,
    federalOnlyRate,
    federalConsumptionShare: federalOnlyRate > 0 ? federalConsumptionRate / federalOnlyRate : 0,
    sourceNorm: null,
  };
}

/**
 * Teto progressivo do ISS dentro do DAS nos anexos de serviços (III e V) conforme
 * LC nº 123/2006 (Art. 18 §5º-G) e Resolução CGSN nº 199/2026 (DOU Extra 22/12/2026):
 * 2026–2028: 5,0% | 2029: 4,5% | 2030: 4,0% | 2031: 3,5% | 2032: 3,0% | 2033: 0% (ISS extinto).
 */
export const SIMPLES_ISS_CAP_BY_PERIOD: Record<SimplesTablePeriod, number> = {
  '2026': 0.05,
  '2027': 0.05,
  '2028': 0.05,
  '2029': 0.045,
  '2030': 0.04,
  '2031': 0.035,
  '2032': 0.03,
  '2033': 0,
};

function assertNever(value: never): never {
  throw new Error(`Período do Simples Nacional não suportado: ${String(value)}`);
}

/**
 * Tabela oficial 2026 — Lei Complementar nº 123/2006 (redação consolidada vigente até 31/12/2026).
 * Conferida integralmente no Portal da Legislação (Planalto — lcp123.htm), incluindo correção das faixas 3, 4 e 5 do Anexo V.
 */
const SIMPLES_BRACKETS_2026: Record<SimplesAnexoReforma, SimplesBracketRow[]> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.495, subnationalShare: 0.34, federalConsumptionShare: 0.155, ibsShare: 0, nonConsumptionShare: 0.505 }, // PIS 2,76 + COFINS 12,74 + ICMS 34,00
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.495, subnationalShare: 0.34, federalConsumptionShare: 0.155, ibsShare: 0, nonConsumptionShare: 0.505 },
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.49, subnationalShare: 0.335, federalConsumptionShare: 0.155, ibsShare: 0, nonConsumptionShare: 0.51 },
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.49, subnationalShare: 0.335, federalConsumptionShare: 0.155, ibsShare: 0, nonConsumptionShare: 0.51 },
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.49, subnationalShare: 0.335, federalConsumptionShare: 0.155, ibsShare: 0, nonConsumptionShare: 0.51 },
    { limit: 4_800_000, rate: 0.19, deduction: 378_000, consumptionShare: 0.344, subnationalShare: 0, federalConsumptionShare: 0.344, ibsShare: 0, nonConsumptionShare: 0.656 }, // PIS 6,13 + COFINS 28,27 (ICMS fora)
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.491, subnationalShare: 0.335, federalConsumptionShare: 0.156, ibsShare: 0, nonConsumptionShare: 0.509 }, // PIS 2,78 + COFINS 12,82 + ISS 33,50
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.491, subnationalShare: 0.32, federalConsumptionShare: 0.171, ibsShare: 0, nonConsumptionShare: 0.509 }, // PIS 3,05 + COFINS 14,05 + ISS 32,00
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.491, subnationalShare: 0.325, federalConsumptionShare: 0.166, ibsShare: 0, nonConsumptionShare: 0.509 }, // PIS 2,96 + COFINS 13,64 + ISS 32,50
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.491, subnationalShare: 0.325, federalConsumptionShare: 0.166, ibsShare: 0, nonConsumptionShare: 0.509 },
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.491, subnationalShare: 0.335, federalConsumptionShare: 0.156, ibsShare: 0, nonConsumptionShare: 0.509 },
    { limit: 4_800_000, rate: 0.33, deduction: 648_000, consumptionShare: 0.195, subnationalShare: 0, federalConsumptionShare: 0.195, ibsShare: 0, nonConsumptionShare: 0.805 }, // PIS 3,47 + COFINS 16,03 (ISS fora)
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.3115, subnationalShare: 0.14, federalConsumptionShare: 0.1715, ibsShare: 0, nonConsumptionShare: 0.6885 }, // PIS 3,05 + COFINS 14,10 + ISS 14,00
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.3415, subnationalShare: 0.17, federalConsumptionShare: 0.1715, ibsShare: 0, nonConsumptionShare: 0.6585 }, // PIS 3,05 + COFINS 14,10 + ISS 17,00
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.3715, subnationalShare: 0.19, federalConsumptionShare: 0.1815, ibsShare: 0, nonConsumptionShare: 0.6285 }, // PIS 3,23 + COFINS 14,92 + ISS 19,00 (Planalto LC 123/06)
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.4015, subnationalShare: 0.21, federalConsumptionShare: 0.1915, ibsShare: 0, nonConsumptionShare: 0.5985 }, // PIS 3,41 + COFINS 15,74 + ISS 21,00 (Planalto LC 123/06)
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.4065, subnationalShare: 0.235, federalConsumptionShare: 0.1715, ibsShare: 0, nonConsumptionShare: 0.5935 }, // PIS 3,05 + COFINS 14,10 + ISS 23,50 (Planalto LC 123/06)
    { limit: 4_800_000, rate: 0.305, deduction: 540_000, consumptionShare: 0.2, subnationalShare: 0, federalConsumptionShare: 0.2, ibsShare: 0, nonConsumptionShare: 0.8 }, // PIS 3,56 + COFINS 16,44 (ISS fora)
  ],
};

/**
 * Tabelas oficiais 2027 e 2028 — LC nº 123/2006 alterada pela LC nº 214/2025 e LC nº 227/2026,
 * regulamentadas pelas Resoluções CGSN nº 196/2026 (DOU 24/11/2026) e nº 199/2026 (DOU Extra 22/12/2026):
 * - PIS e COFINS substituídos integralmente por CBS + parcela inicial de IBS (0,17% a 0,21%) nas faixas 1 a 5;
 * - Anexo V 1ª faixa (Res. CGSN 199/2026 revogou a tabela anterior da Res. 196): CBS 16,96% + IBS 0,19% + ISS 14,00%
 *   + IRPJ 25,00% + CSLL 15,00% + CPP 28,85% = 100,00%;
 * - ICMS e ISS permanecem no DAS em 2027–2028 (teto legal do ISS mantido em 5% pela Res. CGSN 199/2026);
 * - 6ª faixa ajustada em -0,10 p.p. na alíquota nominal (Anexo I: 18,90%; Anexo III: 32,90%; Anexo V: 30,40%).
 */
const SIMPLES_BRACKETS_2027_2028: Record<SimplesAnexoReforma, SimplesBracketRow[]> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.495, subnationalShare: 0.34, federalConsumptionShare: 0.1533, ibsShare: 0.0017, nonConsumptionShare: 0.505 },
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.495, subnationalShare: 0.34, federalConsumptionShare: 0.1533, ibsShare: 0.0017, nonConsumptionShare: 0.505 },
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.49, subnationalShare: 0.335, federalConsumptionShare: 0.1533, ibsShare: 0.0017, nonConsumptionShare: 0.51 },
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.49, subnationalShare: 0.335, federalConsumptionShare: 0.1533, ibsShare: 0.0017, nonConsumptionShare: 0.51 },
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.49, subnationalShare: 0.335, federalConsumptionShare: 0.1533, ibsShare: 0.0017, nonConsumptionShare: 0.51 },
    { limit: 4_800_000, rate: 0.189, deduction: 378_000, consumptionShare: 0.3402, subnationalShare: 0, federalConsumptionShare: 0.3402, ibsShare: 0, nonConsumptionShare: 0.6598 }, // IRPJ 13,58 + CSLL 10,06 + CBS 34,02 + CPP 42,34
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.491, subnationalShare: 0.335, federalConsumptionShare: 0.1543, ibsShare: 0.0017, nonConsumptionShare: 0.509 },
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.491, subnationalShare: 0.32, federalConsumptionShare: 0.1691, ibsShare: 0.0019, nonConsumptionShare: 0.509 },
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.491, subnationalShare: 0.325, federalConsumptionShare: 0.1641, ibsShare: 0.0019, nonConsumptionShare: 0.509 },
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.491, subnationalShare: 0.325, federalConsumptionShare: 0.1641, ibsShare: 0.0019, nonConsumptionShare: 0.509 },
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.491, subnationalShare: 0.335, federalConsumptionShare: 0.1543, ibsShare: 0.0017, nonConsumptionShare: 0.509 },
    { limit: 4_800_000, rate: 0.329, deduction: 648_000, consumptionShare: 0.1929, subnationalShare: 0, federalConsumptionShare: 0.1929, ibsShare: 0, nonConsumptionShare: 0.8071 }, // IRPJ 35,09 + CSLL 15,04 + CBS 19,29 + CPP 30,58
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.3115, subnationalShare: 0.14, federalConsumptionShare: 0.1696, ibsShare: 0.0019, nonConsumptionShare: 0.6885 }, // IRPJ 25 + CSLL 15 + CBS 16,96 + CPP 28,85 + ISS 14 + IBS 0,19
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.3415, subnationalShare: 0.17, federalConsumptionShare: 0.1696, ibsShare: 0.0019, nonConsumptionShare: 0.6585 },
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.3715, subnationalShare: 0.19, federalConsumptionShare: 0.1795, ibsShare: 0.002, nonConsumptionShare: 0.6285 },
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.4015, subnationalShare: 0.21, federalConsumptionShare: 0.1894, ibsShare: 0.0021, nonConsumptionShare: 0.5985 },
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.4065, subnationalShare: 0.235, federalConsumptionShare: 0.1696, ibsShare: 0.0019, nonConsumptionShare: 0.5935 },
    { limit: 4_800_000, rate: 0.304, deduction: 540_000, consumptionShare: 0.1978, subnationalShare: 0, federalConsumptionShare: 0.1978, ibsShare: 0, nonConsumptionShare: 0.8022 }, // IRPJ 35,10 + CSLL 15,54 + CBS 19,78 + CPP 29,58
  ],
};

/** Tabela oficial explícita — Ano-calendário 2029 (LC 214/2025 Anexo XVIII, LC 227/2026 Anexo XX e Res. CGSN 199/2026 Art. 3º). */
const SIMPLES_BRACKETS_2029: Record<SimplesAnexoReforma, SimplesBracketRow[]> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.495, subnationalShare: 0.306, federalConsumptionShare: 0.155, ibsShare: 0.034, nonConsumptionShare: 0.505 },
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.495, subnationalShare: 0.306, federalConsumptionShare: 0.155, ibsShare: 0.034, nonConsumptionShare: 0.505 },
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.49, subnationalShare: 0.3015, federalConsumptionShare: 0.155, ibsShare: 0.0335, nonConsumptionShare: 0.51 },
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.49, subnationalShare: 0.3015, federalConsumptionShare: 0.155, ibsShare: 0.0335, nonConsumptionShare: 0.51 },
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.49, subnationalShare: 0.3015, federalConsumptionShare: 0.155, ibsShare: 0.0335, nonConsumptionShare: 0.51 },
    { limit: 4_800_000, rate: 0.19, deduction: 378_000, consumptionShare: 0.344, subnationalShare: 0, federalConsumptionShare: 0.344, ibsShare: 0, nonConsumptionShare: 0.656 },
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.491, subnationalShare: 0.3015, federalConsumptionShare: 0.156, ibsShare: 0.0335, nonConsumptionShare: 0.509 },
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.491, subnationalShare: 0.288, federalConsumptionShare: 0.171, ibsShare: 0.032, nonConsumptionShare: 0.509 },
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.491, subnationalShare: 0.2925, federalConsumptionShare: 0.166, ibsShare: 0.0325, nonConsumptionShare: 0.509 },
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.491, subnationalShare: 0.2925, federalConsumptionShare: 0.166, ibsShare: 0.0325, nonConsumptionShare: 0.509 },
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.491, subnationalShare: 0.3015, federalConsumptionShare: 0.156, ibsShare: 0.0335, nonConsumptionShare: 0.509 },
    { limit: 4_800_000, rate: 0.33, deduction: 648_000, consumptionShare: 0.195, subnationalShare: 0, federalConsumptionShare: 0.195, ibsShare: 0, nonConsumptionShare: 0.805 },
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.3115, subnationalShare: 0.126, federalConsumptionShare: 0.1715, ibsShare: 0.014, nonConsumptionShare: 0.6885 },
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.3415, subnationalShare: 0.153, federalConsumptionShare: 0.1715, ibsShare: 0.017, nonConsumptionShare: 0.6585 },
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.3715, subnationalShare: 0.171, federalConsumptionShare: 0.1815, ibsShare: 0.019, nonConsumptionShare: 0.6285 },
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.4015, subnationalShare: 0.189, federalConsumptionShare: 0.1915, ibsShare: 0.021, nonConsumptionShare: 0.5985 },
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.4065, subnationalShare: 0.2115, federalConsumptionShare: 0.1715, ibsShare: 0.0235, nonConsumptionShare: 0.5935 },
    { limit: 4_800_000, rate: 0.305, deduction: 540_000, consumptionShare: 0.2, subnationalShare: 0, federalConsumptionShare: 0.2, ibsShare: 0, nonConsumptionShare: 0.8 },
  ],
};

/** Tabela oficial explícita — Ano-calendário 2030 (LC 214/2025 Anexo XVIII, LC 227/2026 Anexo XX e Res. CGSN 199/2026 Art. 3º). */
const SIMPLES_BRACKETS_2030: Record<SimplesAnexoReforma, SimplesBracketRow[]> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.495, subnationalShare: 0.272, federalConsumptionShare: 0.155, ibsShare: 0.068, nonConsumptionShare: 0.505 },
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.495, subnationalShare: 0.272, federalConsumptionShare: 0.155, ibsShare: 0.068, nonConsumptionShare: 0.505 },
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.49, subnationalShare: 0.268, federalConsumptionShare: 0.155, ibsShare: 0.067, nonConsumptionShare: 0.51 },
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.49, subnationalShare: 0.268, federalConsumptionShare: 0.155, ibsShare: 0.067, nonConsumptionShare: 0.51 },
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.49, subnationalShare: 0.268, federalConsumptionShare: 0.155, ibsShare: 0.067, nonConsumptionShare: 0.51 },
    { limit: 4_800_000, rate: 0.19, deduction: 378_000, consumptionShare: 0.344, subnationalShare: 0, federalConsumptionShare: 0.344, ibsShare: 0, nonConsumptionShare: 0.656 },
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.491, subnationalShare: 0.268, federalConsumptionShare: 0.156, ibsShare: 0.067, nonConsumptionShare: 0.509 },
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.491, subnationalShare: 0.256, federalConsumptionShare: 0.171, ibsShare: 0.064, nonConsumptionShare: 0.509 },
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.491, subnationalShare: 0.26, federalConsumptionShare: 0.166, ibsShare: 0.065, nonConsumptionShare: 0.509 },
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.491, subnationalShare: 0.26, federalConsumptionShare: 0.166, ibsShare: 0.065, nonConsumptionShare: 0.509 },
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.491, subnationalShare: 0.268, federalConsumptionShare: 0.156, ibsShare: 0.067, nonConsumptionShare: 0.509 },
    { limit: 4_800_000, rate: 0.33, deduction: 648_000, consumptionShare: 0.195, subnationalShare: 0, federalConsumptionShare: 0.195, ibsShare: 0, nonConsumptionShare: 0.805 },
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.3115, subnationalShare: 0.112, federalConsumptionShare: 0.1715, ibsShare: 0.028, nonConsumptionShare: 0.6885 },
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.3415, subnationalShare: 0.136, federalConsumptionShare: 0.1715, ibsShare: 0.034, nonConsumptionShare: 0.6585 },
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.3715, subnationalShare: 0.152, federalConsumptionShare: 0.1815, ibsShare: 0.038, nonConsumptionShare: 0.6285 },
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.4015, subnationalShare: 0.168, federalConsumptionShare: 0.1915, ibsShare: 0.042, nonConsumptionShare: 0.5985 },
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.4065, subnationalShare: 0.188, federalConsumptionShare: 0.1715, ibsShare: 0.047, nonConsumptionShare: 0.5935 },
    { limit: 4_800_000, rate: 0.305, deduction: 540_000, consumptionShare: 0.2, subnationalShare: 0, federalConsumptionShare: 0.2, ibsShare: 0, nonConsumptionShare: 0.8 },
  ],
};

/** Tabela oficial explícita — Ano-calendário 2031 (LC 214/2025 Anexo XVIII, LC 227/2026 Anexo XX e Res. CGSN 199/2026 Art. 3º). */
const SIMPLES_BRACKETS_2031: Record<SimplesAnexoReforma, SimplesBracketRow[]> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.495, subnationalShare: 0.238, federalConsumptionShare: 0.155, ibsShare: 0.102, nonConsumptionShare: 0.505 },
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.495, subnationalShare: 0.238, federalConsumptionShare: 0.155, ibsShare: 0.102, nonConsumptionShare: 0.505 },
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.49, subnationalShare: 0.2345, federalConsumptionShare: 0.155, ibsShare: 0.1005, nonConsumptionShare: 0.51 },
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.49, subnationalShare: 0.2345, federalConsumptionShare: 0.155, ibsShare: 0.1005, nonConsumptionShare: 0.51 },
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.49, subnationalShare: 0.2345, federalConsumptionShare: 0.155, ibsShare: 0.1005, nonConsumptionShare: 0.51 },
    { limit: 4_800_000, rate: 0.19, deduction: 378_000, consumptionShare: 0.344, subnationalShare: 0, federalConsumptionShare: 0.344, ibsShare: 0, nonConsumptionShare: 0.656 },
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.491, subnationalShare: 0.2345, federalConsumptionShare: 0.156, ibsShare: 0.1005, nonConsumptionShare: 0.509 },
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.491, subnationalShare: 0.224, federalConsumptionShare: 0.171, ibsShare: 0.096, nonConsumptionShare: 0.509 },
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.491, subnationalShare: 0.2275, federalConsumptionShare: 0.166, ibsShare: 0.0975, nonConsumptionShare: 0.509 },
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.491, subnationalShare: 0.2275, federalConsumptionShare: 0.166, ibsShare: 0.0975, nonConsumptionShare: 0.509 },
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.491, subnationalShare: 0.2345, federalConsumptionShare: 0.156, ibsShare: 0.1005, nonConsumptionShare: 0.509 },
    { limit: 4_800_000, rate: 0.33, deduction: 648_000, consumptionShare: 0.195, subnationalShare: 0, federalConsumptionShare: 0.195, ibsShare: 0, nonConsumptionShare: 0.805 },
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.3115, subnationalShare: 0.098, federalConsumptionShare: 0.1715, ibsShare: 0.042, nonConsumptionShare: 0.6885 },
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.3415, subnationalShare: 0.119, federalConsumptionShare: 0.1715, ibsShare: 0.051, nonConsumptionShare: 0.6585 },
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.3715, subnationalShare: 0.133, federalConsumptionShare: 0.1815, ibsShare: 0.057, nonConsumptionShare: 0.6285 },
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.4015, subnationalShare: 0.147, federalConsumptionShare: 0.1915, ibsShare: 0.063, nonConsumptionShare: 0.5985 },
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.4065, subnationalShare: 0.1645, federalConsumptionShare: 0.1715, ibsShare: 0.0705, nonConsumptionShare: 0.5935 },
    { limit: 4_800_000, rate: 0.305, deduction: 540_000, consumptionShare: 0.2, subnationalShare: 0, federalConsumptionShare: 0.2, ibsShare: 0, nonConsumptionShare: 0.8 },
  ],
};

/** Tabela oficial explícita — Ano-calendário 2032 (LC 214/2025 Anexo XVIII, LC 227/2026 Anexo XX e Res. CGSN 199/2026 Art. 3º). */
const SIMPLES_BRACKETS_2032: Record<SimplesAnexoReforma, SimplesBracketRow[]> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.495, subnationalShare: 0.204, federalConsumptionShare: 0.155, ibsShare: 0.136, nonConsumptionShare: 0.505 },
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.495, subnationalShare: 0.204, federalConsumptionShare: 0.155, ibsShare: 0.136, nonConsumptionShare: 0.505 },
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.49, subnationalShare: 0.201, federalConsumptionShare: 0.155, ibsShare: 0.134, nonConsumptionShare: 0.51 },
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.49, subnationalShare: 0.201, federalConsumptionShare: 0.155, ibsShare: 0.134, nonConsumptionShare: 0.51 },
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.49, subnationalShare: 0.201, federalConsumptionShare: 0.155, ibsShare: 0.134, nonConsumptionShare: 0.51 },
    { limit: 4_800_000, rate: 0.19, deduction: 378_000, consumptionShare: 0.344, subnationalShare: 0, federalConsumptionShare: 0.344, ibsShare: 0, nonConsumptionShare: 0.656 },
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.491, subnationalShare: 0.201, federalConsumptionShare: 0.156, ibsShare: 0.134, nonConsumptionShare: 0.509 },
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.491, subnationalShare: 0.192, federalConsumptionShare: 0.171, ibsShare: 0.128, nonConsumptionShare: 0.509 },
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.491, subnationalShare: 0.195, federalConsumptionShare: 0.166, ibsShare: 0.13, nonConsumptionShare: 0.509 },
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.491, subnationalShare: 0.195, federalConsumptionShare: 0.166, ibsShare: 0.13, nonConsumptionShare: 0.509 },
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.491, subnationalShare: 0.201, federalConsumptionShare: 0.156, ibsShare: 0.134, nonConsumptionShare: 0.509 },
    { limit: 4_800_000, rate: 0.33, deduction: 648_000, consumptionShare: 0.195, subnationalShare: 0, federalConsumptionShare: 0.195, ibsShare: 0, nonConsumptionShare: 0.805 },
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.3115, subnationalShare: 0.084, federalConsumptionShare: 0.1715, ibsShare: 0.056, nonConsumptionShare: 0.6885 },
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.3415, subnationalShare: 0.102, federalConsumptionShare: 0.1715, ibsShare: 0.068, nonConsumptionShare: 0.6585 },
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.3715, subnationalShare: 0.114, federalConsumptionShare: 0.1815, ibsShare: 0.076, nonConsumptionShare: 0.6285 },
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.4015, subnationalShare: 0.126, federalConsumptionShare: 0.1915, ibsShare: 0.084, nonConsumptionShare: 0.5985 },
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.4065, subnationalShare: 0.141, federalConsumptionShare: 0.1715, ibsShare: 0.094, nonConsumptionShare: 0.5935 },
    { limit: 4_800_000, rate: 0.305, deduction: 540_000, consumptionShare: 0.2, subnationalShare: 0, federalConsumptionShare: 0.2, ibsShare: 0, nonConsumptionShare: 0.8 },
  ],
};

/**
 * Tabela oficial explícita — A partir do ano-calendário 2033 (sistema pleno — Art. 128 ADCT):
 * - Anexo I: LC nº 214/2025, Anexo XVIII (Planalto — lcp214.htm)
 * - Anexo III: LC nº 214/2025, Anexo XX (Planalto — lcp214.htm)
 * - Anexo V: Res. CGSN nº 199/2026, Art. 3º (DOU Extra 22/12/2026)
 * ICMS e ISS são extintos (`subnationalShare: 0`) e substituídos integralmente pelo IBS (`ibsShare`).
 * ATENÇÃO: alíquotas de referência definitivas do IBS no regime regular e eventuais revisões futuras
 * dos anexos ainda dependem de atos futuros do Senado Federal, entes subnacionais e CGSN.
 */
const SIMPLES_BRACKETS_2033: Record<SimplesAnexoReforma, SimplesBracketRow[]> = {
  anexo1: [
    { limit: 180_000, rate: 0.04, deduction: 0, consumptionShare: 0.495, subnationalShare: 0, federalConsumptionShare: 0.155, ibsShare: 0.34, nonConsumptionShare: 0.505 },
    { limit: 360_000, rate: 0.073, deduction: 5_940, consumptionShare: 0.495, subnationalShare: 0, federalConsumptionShare: 0.155, ibsShare: 0.34, nonConsumptionShare: 0.505 },
    { limit: 720_000, rate: 0.095, deduction: 13_860, consumptionShare: 0.49, subnationalShare: 0, federalConsumptionShare: 0.155, ibsShare: 0.335, nonConsumptionShare: 0.51 },
    { limit: 1_800_000, rate: 0.107, deduction: 22_500, consumptionShare: 0.49, subnationalShare: 0, federalConsumptionShare: 0.155, ibsShare: 0.335, nonConsumptionShare: 0.51 },
    { limit: 3_600_000, rate: 0.143, deduction: 87_300, consumptionShare: 0.49, subnationalShare: 0, federalConsumptionShare: 0.155, ibsShare: 0.335, nonConsumptionShare: 0.51 },
    { limit: 4_800_000, rate: 0.19, deduction: 378_000, consumptionShare: 0.344, subnationalShare: 0, federalConsumptionShare: 0.344, ibsShare: 0, nonConsumptionShare: 0.656 },
  ],
  anexo3: [
    { limit: 180_000, rate: 0.06, deduction: 0, consumptionShare: 0.491, subnationalShare: 0, federalConsumptionShare: 0.156, ibsShare: 0.335, nonConsumptionShare: 0.509 },
    { limit: 360_000, rate: 0.112, deduction: 9_360, consumptionShare: 0.491, subnationalShare: 0, federalConsumptionShare: 0.171, ibsShare: 0.32, nonConsumptionShare: 0.509 },
    { limit: 720_000, rate: 0.135, deduction: 17_640, consumptionShare: 0.491, subnationalShare: 0, federalConsumptionShare: 0.166, ibsShare: 0.325, nonConsumptionShare: 0.509 },
    { limit: 1_800_000, rate: 0.16, deduction: 35_640, consumptionShare: 0.491, subnationalShare: 0, federalConsumptionShare: 0.166, ibsShare: 0.325, nonConsumptionShare: 0.509 },
    { limit: 3_600_000, rate: 0.21, deduction: 125_640, consumptionShare: 0.491, subnationalShare: 0, federalConsumptionShare: 0.156, ibsShare: 0.335, nonConsumptionShare: 0.509 },
    { limit: 4_800_000, rate: 0.33, deduction: 648_000, consumptionShare: 0.195, subnationalShare: 0, federalConsumptionShare: 0.195, ibsShare: 0, nonConsumptionShare: 0.805 },
  ],
  anexo5: [
    { limit: 180_000, rate: 0.155, deduction: 0, consumptionShare: 0.3115, subnationalShare: 0, federalConsumptionShare: 0.1715, ibsShare: 0.14, nonConsumptionShare: 0.6885 },
    { limit: 360_000, rate: 0.18, deduction: 4_500, consumptionShare: 0.3415, subnationalShare: 0, federalConsumptionShare: 0.1715, ibsShare: 0.17, nonConsumptionShare: 0.6585 },
    { limit: 720_000, rate: 0.195, deduction: 9_900, consumptionShare: 0.3715, subnationalShare: 0, federalConsumptionShare: 0.1815, ibsShare: 0.19, nonConsumptionShare: 0.6285 },
    { limit: 1_800_000, rate: 0.205, deduction: 17_100, consumptionShare: 0.4015, subnationalShare: 0, federalConsumptionShare: 0.1915, ibsShare: 0.21, nonConsumptionShare: 0.5985 },
    { limit: 3_600_000, rate: 0.23, deduction: 62_100, consumptionShare: 0.4065, subnationalShare: 0, federalConsumptionShare: 0.1715, ibsShare: 0.235, nonConsumptionShare: 0.5935 },
    { limit: 4_800_000, rate: 0.305, deduction: 540_000, consumptionShare: 0.2, subnationalShare: 0, federalConsumptionShare: 0.2, ibsShare: 0, nonConsumptionShare: 0.8 },
  ],
};

export const SIMPLES_BRACKETS_BY_PERIOD: Record<
  SimplesTablePeriod,
  {
    status: SimplesTableStatus;
    effectiveRange: string;
    legalNote: string;
    tables: Record<SimplesAnexoReforma, SimplesBracketRow[]>;
  }
> = {
  '2026': {
    status: 'official-2026',
    effectiveRange: '01/01/2026 a 31/12/2026',
    legalNote:
      'Vigência oficial 2026 (LC nº 123/2006 e Res. CGSN nº 140/2018): PIS + COFINS + ICMS/ISS dentro do DAS; 6ª faixa (Anexo I: 19,00%; Anexo III: 33,00%; Anexo V: 30,50%) recolhe apenas tributos federais quando o sublimite impede ICMS/ISS no DAS.',
    tables: SIMPLES_BRACKETS_2026,
  },
  '2027': {
    status: 'official-transition-2027',
    effectiveRange: '01/01/2027 a 31/12/2027 (cobrança CBS/IBS adiada p/ 01/03/2027 — RFB/CGIBS)',
    legalNote:
      'Vigência 2027 (LC nº 214/2025, LC nº 227/2026, Res. CGSN nº 196/2026 e nº 199/2026): PIS/COFINS substituídos por CBS + IBS inicial (0,17%–0,21%) nas faixas 1–5; ICMS/ISS mantidos no DAS (teto ISS 5%); 6ª faixa ajustada em -0,10 p.p. (Anexo I: 18,90%; Anexo III: 32,90%; Anexo V: 30,40%). Atenção: jan–fev/2027 dependem de harmonização operacional com o Comunicado RFB/CGIBS de 23/12/2026 (adiamento p/ 01/03/2027).',
    tables: SIMPLES_BRACKETS_2027_2028,
  },
  '2028': {
    status: 'official-transition-2028',
    effectiveRange: '01/01/2028 a 31/12/2028',
    legalNote:
      'Vigência 2028 (LC nº 214/2025, LC nº 227/2026, Res. CGSN nº 196/2026 e nº 199/2026): segundo ano da transição com CBS + IBS inicial (0,17%–0,21%) + ICMS/ISS no DAS (teto ISS 5% mantido até 31/12/2028; redução gradual do ISS inicia em 2029) e 6ª faixa ajustada (18,90% / 32,90% / 30,40%).',
    tables: SIMPLES_BRACKETS_2027_2028,
  },
  '2029': {
    status: 'pending-regulation-transition',
    effectiveRange: '01/01/2029 a 31/12/2029 (tabela legal expressa — sujeita a futuras atualizações)',
    legalNote:
      'Transição 2029 (LC nº 214/2025 Anexo XVIII, LC nº 227/2026 Anexo XX e Res. CGSN nº 199/2026 Art. 3º): tabelas literais com CBS cheia, 6ª faixa em 19,00% / 33,00% / 30,50%, teto de ISS de 4,5% e redistribuição proporcional na 5ª faixa. Mantido como INDETERMINADO para recomendação definitiva por anteceder vigência e aguardar alíquotas finais do IBS.',
    tables: SIMPLES_BRACKETS_2029,
  },
  '2030': {
    status: 'pending-regulation-transition',
    effectiveRange: '01/01/2030 a 31/12/2030 (tabela legal expressa — sujeita a futuras atualizações)',
    legalNote:
      'Transição 2030 (LC nº 214/2025 Anexo XVIII, LC nº 227/2026 Anexo XX e Res. CGSN nº 199/2026 Art. 3º): tabelas literais com CBS cheia, 6ª faixa em 19,00% / 33,00% / 30,50%, teto de ISS de 4,0% e redistribuição proporcional na 5ª faixa (no Anexo III, soma literal dos coeficientes legais = 99,99% por arredondamento de centésimo). Mantido como INDETERMINADO.',
    tables: SIMPLES_BRACKETS_2030,
  },
  '2031': {
    status: 'pending-regulation-transition',
    effectiveRange: '01/01/2031 a 31/12/2031 (tabela legal expressa — sujeita a futuras atualizações)',
    legalNote:
      'Transição 2031 (LC nº 214/2025 Anexo XVIII, LC nº 227/2026 Anexo XX e Res. CGSN nº 199/2026 Art. 3º): tabelas literais com CBS cheia, 6ª faixa em 19,00% / 33,00% / 30,50%, teto de ISS de 3,5% e redistribuição proporcional na 5ª faixa. Mantido como INDETERMINADO.',
    tables: SIMPLES_BRACKETS_2031,
  },
  '2032': {
    status: 'pending-regulation-transition',
    effectiveRange: '01/01/2032 a 31/12/2032 (tabela legal expressa — sujeita a futuras atualizações)',
    legalNote:
      'Transição 2032 (LC nº 214/2025 Anexo XVIII, LC nº 227/2026 Anexo XX e Res. CGSN nº 199/2026 Art. 3º): tabelas literais com CBS cheia, 6ª faixa em 19,00% / 33,00% / 30,50%, teto de ISS de 3,0% e redistribuição proporcional na 5ª faixa. Mantido como INDETERMINADO.',
    tables: SIMPLES_BRACKETS_2032,
  },
  '2033': {
    status: 'pending-regulation-2033',
    effectiveRange: 'A partir de 01/01/2033 (tabela legal expressa — alíquotas finais do IBS pendentes)',
    legalNote:
      'Sistema pleno 2033 (Art. 128 ADCT, LC nº 214/2025 Anexos XVIII e XX, Res. CGSN nº 199/2026 Art. 3º): ICMS e ISS extintos (`0%`) e substituídos integralmente pelo IBS nas tabelas literais. Mantido como INDETERMINADO porque as alíquotas definitivas do IBS no regime regular e eventuais revisões futuras dependem de atos posteriores.',
    tables: SIMPLES_BRACKETS_2033,
  },
};

/**
 * Resolução estrita e exaustiva do período da tabela do Simples Nacional.
 * Nunca redireciona silenciosamente 2029–2032 para 2033 nem aceita anos fora de 2026–2033 sem erro explícito.
 */
export function normalizeSimplesPeriod(
  period?: SimplesTablePeriodInput,
  paYear?: number,
): SimplesTablePeriod {
  if (typeof paYear === 'number' && Number.isFinite(paYear)) {
    const yearInt = Math.trunc(paYear);
    switch (yearInt) {
      case 2026:
        return '2026';
      case 2027:
        return '2027';
      case 2028:
        return '2028';
      case 2029:
        return '2029';
      case 2030:
        return '2030';
      case 2031:
        return '2031';
      case 2032:
        return '2032';
      case 2033:
        return '2033';
      default:
        throw new Error(
          `Ano-calendário ${yearInt} sem tabela do Simples Nacional suportada (anos suportados: 2026 a 2033).`,
        );
    }
  }
  if (!period) return '2026';
  if (period === '2027-2028') return '2027';
  switch (period) {
    case '2026':
    case '2027':
    case '2028':
    case '2029':
    case '2030':
    case '2031':
    case '2032':
    case '2033':
      return period;
    default:
      return assertNever(period);
  }
}

const MONTH_SHORT_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const;

function shiftYearMonth(year: number, month: number, deltaMonths: number): { year: number; month: number } {
  const zeroBased = year * 12 + (month - 1) + deltaMonths;
  const nextYear = Math.floor(zeroBased / 12);
  const nextMonth = ((zeroBased % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

function formatMonthYearShort(year: number, month: number): string {
  return `${MONTH_SHORT_PT[Math.max(0, Math.min(11, month - 1))]}/${year}`;
}

function formatMonthYearNumeric(year: number, month: number): string {
  return `${String(month).padStart(2, '0')}/${year}`;
}

export function parseStrictIsoDateParts(
  iso?: string | null,
): { year: number; month: number; day: number } | null {
  if (!iso || typeof iso !== 'string') return null;
  const trimmed = iso.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() + 1 !== month ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function describeRbt12Window(
  paYear: number,
  paMonth: number | null,
  startDateParts: { year: number; month: number; day: number } | null,
): { rule: SimplesRbt12WindowRule; label: string } {
  // Verifica se está nos primeiros 12 meses de atividade (proporcionalização da RBT12 — Art. 18 §2º LC 123/2006; Art. 21 Res. CGSN 140/2018)
  if (startDateParts) {
    const refMonth = paMonth ?? 12;
    const monthsElapsed = (paYear - startDateParts.year) * 12 + (refMonth - startDateParts.month) + 1;
    if (monthsElapsed >= 1 && monthsElapsed <= 12) {
      if (monthsElapsed === 1) {
        const extra2027 =
          paYear >= 2027
            ? ' (Em 2027, observar regra transitória da Res. CGSN nº 199/2026 Art. 144-H para desenquadramento MEI/ingresso retroativo sem histórico consolidado).'
            : '';
        return {
          rule: 'proporcional-inicio-atividade',
          label: `Início de atividade (1º mês — ${formatMonthYearShort(startDateParts.year, startDateParts.month)}): RBT12 proporcional = receita do próprio mês × 12 (Art. 18, §2º LC nº 123/2006; Art. 21 Res. CGSN nº 140/2018).${extra2027}`,
        };
      }
      const priorMonths = monthsElapsed - 1;
      const lagNote2027 =
        paYear >= 2027
          ? ' A partir de 2027, observar a exclusão do mês imediatamente anterior na janela padrão do PGDAS-D (Res. CGSN nº 190/196/199 de 2026).'
          : '';
      return {
        rule: 'proporcional-inicio-atividade',
        label: `Início de atividade (${monthsElapsed}º mês desde ${formatMonthYearShort(startDateParts.year, startDateParts.month)}): RBT12 proporcional = média aritmética das receitas dos ${priorMonths} mês(es) anterior(es) × 12 (Art. 18, §2º LC nº 123/2006; Art. 21 Res. CGSN nº 140/2018).${lagNote2027}`,
      };
    }
  }

  // Regra geral a partir de 01/01/2027: 12 meses anteriores ao mês anterior ao PA (defasagem de 1 mês)
  if (paYear >= 2027) {
    if (paMonth !== null) {
      const start = shiftYearMonth(paYear, paMonth, -13);
      const end = shiftYearMonth(paYear, paMonth, -2);
      const excluded = shiftYearMonth(paYear, paMonth, -1);
      return {
        rule: '12-meses-anteriores-ao-mes-anterior',
        label: `Janela 2027+ (defasagem de 1 mês — LC nº 214/2025 e Res. CGSN nº 190/196/199): soma de ${formatMonthYearShort(start.year, start.month)} a ${formatMonthYearShort(end.year, end.month)} (${formatMonthYearShort(excluded.year, excluded.month)} fica fora da conta do PA ${formatMonthYearNumeric(paYear, paMonth)}).`,
      };
    }
    return {
      rule: '12-meses-anteriores-ao-mes-anterior',
      label: `Janela 2027+ (defasagem de 1 mês — LC nº 214/2025 e Res. CGSN nº 190/196/199): 12 meses anteriores ao mês imediatamente anterior ao PA (o mês anterior ao PA fica de fora da conta).`,
    };
  }

  // Regra geral até 31/12/2026: 12 meses imediatamente anteriores ao PA (Art. 18, §1º LC 123/2006)
  if (paMonth !== null) {
    const start = shiftYearMonth(paYear, paMonth, -12);
    const end = shiftYearMonth(paYear, paMonth, -1);
    return {
      rule: '12-meses-imediatamente-anteriores',
      label: `Janela 2026 (LC nº 123/2006, Art. 18, §1º): 12 meses imediatamente anteriores ao PA ${formatMonthYearNumeric(paYear, paMonth)} — soma de ${formatMonthYearShort(start.year, start.month)} a ${formatMonthYearShort(end.year, end.month)}.`,
    };
  }
  return {
    rule: '12-meses-imediatamente-anteriores',
    label: 'Janela 2026 (LC nº 123/2006, Art. 18, §1º): receita bruta acumulada nos 12 meses imediatamente anteriores ao período de apuração (PA).',
  };
}

/**
 * Alíquota efetiva máxima de ICMS/ISS dentro do DAS no teto da 5ª faixa (R$ 3.600.000,00),
 * aplicada na 6ª faixa quando o sublimite não produz efeitos no período (Art. 24 da Resolução CGSN nº 140/2018
 * e teto legal de 5% do ISS — Art. 18, §5º-G da LC nº 123/2006; mantido em 5% em 2027–2028 pela Res. CGSN nº 199/2026).
 */
function getFifthBracketSubnationalCeilingRate(
  anexo: SimplesAnexoReforma,
  period: SimplesTablePeriod,
): number {
  const row5 = SIMPLES_BRACKETS_BY_PERIOD[period].tables[anexo][4];
  const eff5 = (3_600_000 * row5.rate - row5.deduction) / 3_600_000;
  // Em 2033, ICMS e ISS estão extintos (`subnationalShare = 0`) e o teto da 5ª faixa passa a ser o IBS.
  const ceilingShare = period === '2033' ? row5.ibsShare : row5.subnationalShare;
  const rawSubnational = eff5 * ceilingShare;
  // Nos anexos de serviços (III e V), aplica teto progressivo oficial do ISS (LC nº 227/2026 e Res. CGSN nº 199/2026):
  // 2026–2028: 5,0% | 2029: 4,5% | 2030: 4,0% | 2031: 3,5% | 2032: 3,0% | 2033: IBS integral (sem teto ISS).
  if ((anexo === 'anexo3' || anexo === 'anexo5') && period !== '2033') {
    const issCap = SIMPLES_ISS_CAP_BY_PERIOD[period];
    return Math.min(issCap, rawSubnational);
  }
  return rawSubnational;
}

export function calcDasEffective(
  rbt12: number,
  anexo: SimplesAnexoReforma,
  period: SimplesTablePeriod = '2026',
  externalSubnationalAppliesNow = false,
): {
  rate: number;
  consumptionShare: number;
  federalOnlyRate: number;
  federalConsumptionShare: number;
  breakdownLabel: string;
} {
  if (rbt12 <= 0) {
    return {
      rate: 0,
      consumptionShare: 0.45,
      federalOnlyRate: 0,
      federalConsumptionShare: 0.45,
      breakdownLabel: 'Sem faturamento acumulado (RBT12 = R$ 0,00).',
    };
  }
  const table = SIMPLES_BRACKETS_BY_PERIOD[period].tables[anexo];
  const cappedRbt12 = Math.min(rbt12, SIMPLES_LEGAL_THRESHOLDS.generalCeiling);
  const bracketIndex = table.findIndex((b) => cappedRbt12 <= b.limit);
  const resolvedIndex = bracketIndex === -1 ? table.length - 1 : bracketIndex;
  const bracket = table[resolvedIndex];
  const baseEff = Math.max(0, (cappedRbt12 * bracket.rate - bracket.deduction) / cappedRbt12);

  const subTaxName = period === '2033' ? 'IBS' : anexo === 'anexo1' ? 'ICMS' : 'ISS';
  const fedTaxName = period === '2026' ? 'PIS/COFINS' : 'CBS';

  // Caso A (Art. 24 da Resolução CGSN nº 140/2018):
  // RBT12 > R$ 3,6M (6ª faixa federal), mas a empresa NÃO está impedida de recolher ICMS/ISS no DAS neste PA:
  // os tributos federais seguem a 6ª faixa e ICMS/ISS (ou IBS em 2033) permanece no DAS pelo teto da 5ª faixa.
  if (!externalSubnationalAppliesNow && rbt12 > SIMPLES_LEGAL_THRESHOLDS.sublimit) {
    const internalSubnationalRate = getFifthBracketSubnationalCeilingRate(anexo, period);
    const totalRate = baseEff + internalSubnationalRate;
    const totalConsumptionRate = baseEff * bracket.consumptionShare + internalSubnationalRate;
    return {
      rate: totalRate,
      consumptionShare: totalRate > 0 ? totalConsumptionRate / totalRate : bracket.consumptionShare,
      federalOnlyRate: baseEff,
      federalConsumptionShare: bracket.consumptionShare,
      breakdownLabel: `6ª faixa federal (${fedTaxName} ${(bracket.federalConsumptionShare * 100).toFixed(2).replace('.', ',')}%) + ${subTaxName} no DAS pelo teto da 5ª faixa (${(internalSubnationalRate * 100).toFixed(2).replace('.', ',')}% — Art. 24 Res. CGSN 140/2018).`,
    };
  }

  // Caso A2 (5ª faixa dos Anexos III e V em 2027–2032 acima do teto legal do ISS):
  // aplica a fórmula expressa de redistribuição proporcional (LC nº 227/2026 Anexo XX / Res. CGSN nº 199/2026 Art. 3º).
  if (
    resolvedIndex === 4 &&
    (anexo === 'anexo3' || anexo === 'anexo5') &&
    period !== '2026' &&
    period !== '2033'
  ) {
    const fifthDist = calculateDasFifthBracketDistribution(baseEff, anexo, period);
    if (fifthDist.applied && fifthDist.issCap !== null) {
      const capStr = (fifthDist.issCap * 100).toFixed(1).replace('.', ',');
      const cbsPct = (fifthDist.cbsRate * 100).toFixed(2).replace('.', ',');
      const ibsPct = (fifthDist.ibsRate * 100).toFixed(2).replace('.', ',');
      if (externalSubnationalAppliesNow) {
        return {
          rate: fifthDist.federalOnlyRate,
          consumptionShare: fifthDist.federalConsumptionShare,
          federalOnlyRate: fifthDist.federalOnlyRate,
          federalConsumptionShare: fifthDist.federalConsumptionShare,
          breakdownLabel: `5ª faixa (${period}) com redistribuição legal (teto ISS ${capStr}% excluído por impedimento de sublimite): CBS ${cbsPct}% + IBS ${ibsPct}% no DAS (${fifthDist.sourceNorm}).`,
        };
      }
      return {
        rate: baseEff,
        consumptionShare: fifthDist.consumptionShare,
        federalOnlyRate: fifthDist.federalOnlyRate,
        federalConsumptionShare: fifthDist.federalConsumptionShare,
        breakdownLabel: `5ª faixa (${period}) com redistribuição legal do excesso do ISS (fixo em ${capStr}%): CBS ${cbsPct}% + IBS ${ibsPct}% + ISS ${capStr}% (${fifthDist.sourceNorm}).`,
      };
    }
  }

  // Caso B (RBT12 ≤ R$ 3,6M — faixas 1 a 5 — MAS o impedimento de ICMS/ISS está ATIVO pela RBA ou RBAA):
  // exclui-se a parcela percentual de ICMS/ISS do DAS para não haver dupla cobrança com o tributo pago por fora!
  if (externalSubnationalAppliesNow && rbt12 <= SIMPLES_LEGAL_THRESHOLDS.sublimit && bracket.subnationalShare > 0) {
    const federalShareOfBracket = Math.max(0, 1 - bracket.subnationalShare);
    const federalOnlyRate = baseEff * federalShareOfBracket;
    const remainingConsumptionShareOfTotal = Math.max(0, bracket.consumptionShare - bracket.subnationalShare);
    const federalConsumptionRate = baseEff * remainingConsumptionShareOfTotal;
    const federalConsumptionShare =
      federalOnlyRate > 0 ? federalConsumptionRate / federalOnlyRate : 0;
    return {
      rate: federalOnlyRate,
      consumptionShare: federalConsumptionShare,
      federalOnlyRate,
      federalConsumptionShare,
      breakdownLabel: `${resolvedIndex + 1}ª faixa sem ${subTaxName} no DAS (excluído por impedimento de sublimite — ${fedTaxName}${bracket.ibsShare > 0 && period !== '2033' ? ' + IBS inicial' : ''} no DAS).`,
    };
  }

  const parts: string[] = [
    `${fedTaxName} ${(bracket.federalConsumptionShare * 100).toFixed(2).replace('.', ',')}%`,
  ];
  if (period === '2033') {
    if (bracket.ibsShare > 0) {
      parts.push(`IBS ${(bracket.ibsShare * 100).toFixed(2).replace('.', ',')}% (ICMS/ISS extintos)`);
    } else {
      parts.push('IBS fora do DAS (6ª faixa)');
    }
  } else {
    if (bracket.ibsShare > 0) {
      parts.push(`IBS inicial ${(bracket.ibsShare * 100).toFixed(2).replace('.', ',')}%`);
    }
    if (bracket.subnationalShare > 0) {
      parts.push(`${subTaxName} ${(bracket.subnationalShare * 100).toFixed(2).replace('.', ',')}%`);
    } else {
      parts.push(`${subTaxName} fora do DAS (6ª faixa)`);
    }
  }

  return {
    rate: baseEff,
    consumptionShare: bracket.consumptionShare,
    federalOnlyRate: baseEff,
    federalConsumptionShare: bracket.consumptionShare,
    breakdownLabel: `${resolvedIndex + 1}ª faixa (${period}): ${parts.join(' + ')}.`,
  };
}

function formatMoneyBRInline(value: number): string {
  return `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function classifyAgainstLimit(
  value: number | null,
  limit: number,
  tolerance20: number,
): SimplesRbaaLimitStatus {
  if (value === null) return 'nao-informado';
  if (value <= limit) return 'dentro';
  if (value <= tolerance20) return 'excesso-ate-20';
  return 'excesso-acima-20';
}

export function calculateSimplesHibrido(input: SimplesHibridoInput): SimplesHibridoResult {
  const revenue = roundCurrency(Math.max(0, input.monthlyRevenue));
  const purchases = roundCurrency(Math.max(0, input.creditablePurchases));
  const pricingMode: SimplesPricingMode = input.pricingMode ?? 'manter-margem';
  const purchaseProfile: PurchaseCreditProfile = input.purchaseCreditProfile ?? 'padrao';
  const simplesPeriod: SimplesTablePeriod = normalizeSimplesPeriod(input.simplesPeriod, input.paYear);
  const paYear =
    typeof input.paYear === 'number' && Number.isFinite(input.paYear)
      ? Math.trunc(input.paYear)
      : Number(simplesPeriod);
  const hasPaMonth =
    typeof input.paMonth === 'number' &&
    Number.isInteger(input.paMonth) &&
    input.paMonth >= 1 &&
    input.paMonth <= 12;
  const paMonth: number | null = hasPaMonth ? input.paMonth! : null;
  const paLabel =
    paMonth !== null ? `PA ${formatMonthYearNumeric(paYear, paMonth)}` : `Ano-calendário ${paYear}`;
  const analysisHorizon: SimplesAnalysisHorizon = input.analysisHorizon ?? 'ano-corrente';
  const periodMeta = SIMPLES_BRACKETS_BY_PERIOD[simplesPeriod];

  // Validação rigorosa da data de início de atividade (sem fallback ou normalização silenciosa do JS)
  const rawActivityStart = input.activityStartDate?.trim() || null;
  const startDateParts = parseStrictIsoDateParts(rawActivityStart);
  const invalidActivityStartDate = Boolean(rawActivityStart && !startDateParts);
  const activityStartDate = startDateParts ? rawActivityStart : null;

  // Verifica cronologia: início de atividade não pode ser posterior ao PA analisado
  const startAfterPa =
    startDateParts !== null &&
    (startDateParts.year > paYear ||
      (startDateParts.year === paYear && paMonth !== null && startDateParts.month > paMonth));

  // Proporcionalização no ano de início de atividade (Art. 3º §§ 2º, 10–12 e Art. 20 §1º-B LC 123/2006; Arts. 3º, 12 §2º e 81 Res. CGSN 140/2018)
  const isOpeningYear = Boolean(startDateParts && startDateParts.year === paYear && !startAfterPa);
  const activeMonthsInYear = isOpeningYear && startDateParts ? 13 - startDateParts.month : 12;
  const effectiveSublimit = isOpeningYear
    ? roundCurrency(SIMPLES_LEGAL_THRESHOLDS.sublimitMonthlyProportional * activeMonthsInYear)
    : SIMPLES_LEGAL_THRESHOLDS.sublimit;
  const effectiveSublimitTolerance20 = roundCurrency(effectiveSublimit * 1.2);
  const effectiveGeneralCeiling = isOpeningYear
    ? roundCurrency(SIMPLES_LEGAL_THRESHOLDS.generalCeilingMonthlyProportional * activeMonthsInYear)
    : SIMPLES_LEGAL_THRESHOLDS.generalCeiling;
  const effectiveGeneralCeilingTolerance20 = roundCurrency(effectiveGeneralCeiling * 1.2);

  const proportionalizationNote = isOpeningYear && startDateParts
    ? `Empresa em início de atividade (${String(startDateParts.day).padStart(2, '0')}/${String(startDateParts.month).padStart(2, '0')}/${startDateParts.year} — ${activeMonthsInYear} ${activeMonthsInYear === 1 ? 'mês' : 'meses'} de atividade em ${paYear}): sublimite proporcional de ${formatMoneyBRInline(effectiveSublimit)} (+20%: ${formatMoneyBRInline(effectiveSublimitTolerance20)}) e limite geral proporcional de ${formatMoneyBRInline(effectiveGeneralCeiling)} (+20%: ${formatMoneyBRInline(effectiveGeneralCeilingTolerance20)}) — Art. 3º, §2º e §§ 10–12 da LC nº 123/2006.`
    : null;

  // Proporcionalização da RBAA se a empresa iniciou atividades no ano-calendário ANTERIOR (`paYear - 1`)
  const openedInPreviousYear = Boolean(startDateParts && startDateParts.year === paYear - 1);
  const prevYearActiveMonths = openedInPreviousYear && startDateParts ? 13 - startDateParts.month : 12;
  const rbaaEffectiveSublimit = openedInPreviousYear
    ? roundCurrency(SIMPLES_LEGAL_THRESHOLDS.sublimitMonthlyProportional * prevYearActiveMonths)
    : SIMPLES_LEGAL_THRESHOLDS.sublimit;
  const rbaaEffectiveSublimitTol20 = roundCurrency(rbaaEffectiveSublimit * 1.2);
  const rbaaEffectiveCeiling = openedInPreviousYear
    ? roundCurrency(SIMPLES_LEGAL_THRESHOLDS.generalCeilingMonthlyProportional * prevYearActiveMonths)
    : SIMPLES_LEGAL_THRESHOLDS.generalCeiling;
  const rbaaEffectiveCeilingTol20 = roundCurrency(rbaaEffectiveCeiling * 1.2);

  // Separação legal entre RBT12 (faixa DAS), RBA (limites ano corrente) e RBAA (limites ano anterior)
  const hasManualRbt12 =
    typeof input.rbt12Manual === 'number' &&
    Number.isFinite(input.rbt12Manual) &&
    input.rbt12Manual >= 0;
  const hasManualRba =
    typeof input.rbaManual === 'number' &&
    Number.isFinite(input.rbaManual) &&
    input.rbaManual >= 0;
  const hasManualRbaa =
    typeof input.rbaaManual === 'number' &&
    Number.isFinite(input.rbaaManual) &&
    input.rbaaManual >= 0;
  const rbt12Mode: SimplesRbt12Mode =
    input.rbt12Mode ?? (hasManualRbt12 || hasManualRba ? 'manual' : 'estimado-mensal');

  const rbt12 =
    rbt12Mode === 'manual' && hasManualRbt12
      ? roundCurrency(input.rbt12Manual!)
      : mulCurrency(revenue, 12);

  // RBA estimada: para empresa em início de atividade no modo estimado, estima pelos meses decorridos até o PA (ou meses ativos no ano)
  const openingElapsedMonths =
    isOpeningYear && startDateParts
      ? paMonth !== null
        ? Math.max(1, paMonth - startDateParts.month + 1)
        : activeMonthsInYear
      : 12;
  const rba =
    rbt12Mode === 'manual'
      ? hasManualRba
        ? roundCurrency(input.rbaManual!)
        : rbt12
      : mulCurrency(revenue, openingElapsedMonths);
  const rbaIsEstimated = !(rbt12Mode === 'manual' && hasManualRba);

  const rbaa: number | null = hasManualRbaa ? roundCurrency(input.rbaaManual!) : null;
  const { rule: rbt12WindowRule, label: rbt12WindowLabel } = describeRbt12Window(
    paYear,
    paMonth,
    startDateParts,
  );

  const rbt12MethodNote =
    rbt12Mode === 'manual' && !rbaIsEstimated
      ? `RBT12 efetivo (${formatMoneyBRInline(rbt12)}) define a faixa/alíquota do DAS (${rbt12WindowLabel}) e RBA efetiva (${formatMoneyBRInline(rba)}, acumulado em ${paYear}) verifica sublimite e limite geral.${rbaa !== null ? ` RBAA de ${paYear - 1} informada: ${formatMoneyBRInline(rbaa)}.` : ''}`
      : rbt12Mode === 'manual'
        ? `RBT12 efetivo informado (${formatMoneyBRInline(rbt12)}); RBA de ${paYear} não informada separadamente e assumida igual ao RBT12 como estimativa.`
        : isOpeningYear
          ? `RBT12 anualizada (12× mensal = ${formatMoneyBRInline(rbt12)}) e RBA estimada em ${openingElapsedMonths} mês(es) de atividade (${formatMoneyBRInline(rba)}). Para receita variável, informe RBT12 e RBA efetivos.`
          : `RBT12 e RBA estimados como 12× o faturamento mensal (${formatMoneyBRInline(rbt12)}), assumindo receita constante. Para faturamento variável, informe RBT12, RBA e RBAA efetivos.`;

  // 0. Avaliação completa da RBAA (Ano-calendário Anterior — sublimite E limite geral, ≤ 20% e > 20%)
  // Se a empresa abriu no ano corrente (`isOpeningYear`), não existe RBAA do ano anterior!
  const rbaaSublimitStatus: SimplesRbaaLimitStatus = isOpeningYear
    ? 'nao-informado'
    : hasManualRbaa
      ? classifyAgainstLimit(rbaa, rbaaEffectiveSublimit, rbaaEffectiveSublimitTol20)
      : input.previousYearSublimitExceeded
        ? 'excesso-ate-20'
        : 'nao-informado';

  const rbaaCeilingStatus: SimplesRbaaLimitStatus = isOpeningYear
    ? 'nao-informado'
    : hasManualRbaa
      ? classifyAgainstLimit(rbaa, rbaaEffectiveCeiling, rbaaEffectiveCeilingTol20)
      : input.previousYearCeilingExceeded
        ? 'excesso-ate-20'
        : 'nao-informado';

  const previousYearCeilingExceeded =
    !isOpeningYear &&
    (rbaaCeilingStatus === 'excesso-ate-20' ||
      rbaaCeilingStatus === 'excesso-acima-20' ||
      Boolean(input.previousYearCeilingExceeded));

  const previousYearSublimitExceeded =
    !isOpeningYear &&
    (rbaaSublimitStatus === 'excesso-ate-20' ||
      rbaaSublimitStatus === 'excesso-acima-20' ||
      Boolean(input.previousYearSublimitExceeded));

  const subnationalTaxName =
    simplesPeriod === '2033' ? 'IBS' : input.anexo === 'anexo1' ? 'ICMS' : 'ISS';

  let rbaaConsequenceNote: string | null = null;
  if (previousYearCeilingExceeded) {
    const rbaaStr = rbaa !== null ? `${formatMoneyBRInline(rbaa)} ` : '';
    const prevPropNote = openedInPreviousYear
      ? ` (limite proporcional de ${paYear - 1}: ${formatMoneyBRInline(rbaaEffectiveCeiling)} para ${prevYearActiveMonths} meses)`
      : '';
    rbaaConsequenceNote =
      rbaaCeilingStatus === 'excesso-acima-20'
        ? `RBAA de ${paYear - 1} ${rbaaStr}ultrapassou o limite geral em mais de 20% (> ${formatMoneyBRInline(rbaaEffectiveCeilingTol20)})${prevPropNote}: a exclusão do Simples Nacional já produziu efeitos em ${paYear - 1} e impede o enquadramento em todo o ano de ${paYear}, mesmo que a RBA atual esteja baixa (Art. 3º, §9º e Art. 31, IV da LC nº 123/2006).`
        : `RBAA de ${paYear - 1} ${rbaaStr}ultrapassou o limite geral (${formatMoneyBRInline(rbaaEffectiveCeiling)}) dentro da tolerância de 20%${prevPropNote}: a exclusão obrigatória produz efeitos desde 01/01/${paYear}, impedindo permanência no Simples Nacional em ${paYear} independentemente da RBA atual (Art. 3º, §9º-A e Art. 31, IV da LC nº 123/2006).`;
  } else if (previousYearSublimitExceeded) {
    const rbaaStr = rbaa !== null ? `${formatMoneyBRInline(rbaa)} ` : '';
    const prevPropNote = openedInPreviousYear
      ? ` (sublimite proporcional de ${paYear - 1}: ${formatMoneyBRInline(rbaaEffectiveSublimit)} para ${prevYearActiveMonths} meses)`
      : '';
    rbaaConsequenceNote =
      rbaaSublimitStatus === 'excesso-acima-20'
        ? `RBAA de ${paYear - 1} ${rbaaStr}ultrapassou o sublimite em mais de 20% (> ${formatMoneyBRInline(rbaaEffectiveSublimitTol20)})${prevPropNote}: o impedimento de recolher ${subnationalTaxName} no DAS já vigorava em ${paYear - 1} e permanece ativo desde 01/01/${paYear}, mesmo com RBA atual abaixo de ${formatMoneyBRInline(effectiveSublimit)} (Art. 20, §1º-A, II da LC nº 123/2006).`
        : `RBAA de ${paYear - 1} ${rbaaStr}ultrapassou o sublimite (${formatMoneyBRInline(rbaaEffectiveSublimit)}) em até 20%${prevPropNote}: o impedimento de recolher ${subnationalTaxName} no DAS passou a vigorar em 01/01/${paYear}, mesmo que a RBA atual esteja abaixo do sublimite (Art. 20, §1º-A, I da LC nº 123/2006).`;
  }

  // Validação cronológica dos meses de excesso quando informados
  const sublimitExcessMonth =
    typeof input.sublimitExcessMonth === 'number' &&
    Number.isInteger(input.sublimitExcessMonth) &&
    input.sublimitExcessMonth >= 1 &&
    input.sublimitExcessMonth <= 12
      ? input.sublimitExcessMonth
      : null;
  const ceilingExcessMonth =
    typeof input.ceilingExcessMonth === 'number' &&
    Number.isInteger(input.ceilingExcessMonth) &&
    input.ceilingExcessMonth >= 1 &&
    input.ceilingExcessMonth <= 12
      ? input.ceilingExcessMonth
      : null;

  const sublimitExcessMonthAfterPa =
    paMonth !== null && sublimitExcessMonth !== null && sublimitExcessMonth > paMonth;
  const ceilingExcessMonthAfterPa =
    paMonth !== null && ceilingExcessMonth !== null && ceilingExcessMonth > paMonth;

  // 1. Limite Geral (R$ 4,8M ou proporcional no início de atividade) — aferido pela RBAA e pela RBA
  const rbaExceededCeiling = rba > effectiveGeneralCeiling;
  const rbaExceededCeilingTol20 = rba > effectiveGeneralCeilingTolerance20;
  const simplesCeilingExceeded = previousYearCeilingExceeded || rbaExceededCeiling;
  const simplesImmediateExclusion = rbaExceededCeilingTol20;

  let simplesExclusionEffectTiming: SimplesEffectTiming = 'nenhum';
  let simplesExclusionStartLabel: string | null = null;
  let simplesExcludedInCurrentPa: boolean | null = false;
  let simplesApplicableInPeriod = true;
  let requiresCeilingExcessMonth = false;

  if (previousYearCeilingExceeded) {
    simplesExclusionEffectTiming = 'vigente-desde-janeiro-rbaa';
    simplesExclusionStartLabel =
      rbaaCeilingStatus === 'excesso-acima-20'
        ? `Exclusão iniciada em ${paYear - 1} (vigente em todo ${paYear})`
        : `01/01/${paYear}`;
    simplesExcludedInCurrentPa = true;
    simplesApplicableInPeriod = false;
  } else if (rbaExceededCeiling) {
    if (isOpeningYear && startDateParts) {
      if (rbaExceededCeilingTol20) {
        // Art. 3º, §§ 10 e 12 LC 123/2006; Art. 81, II, "c", 2 Res. CGSN 140/2018 -> RETROATIVO ao início de atividade!
        simplesExclusionEffectTiming = 'retroativo-inicio-atividade';
        simplesExclusionStartLabel = `Retroativo a ${String(startDateParts.day).padStart(2, '0')}/${String(startDateParts.month).padStart(2, '0')}/${startDateParts.year}`;
        simplesExcludedInCurrentPa = true;
        simplesApplicableInPeriod = false;
      } else {
        // Art. 3º, §12 LC 123/2006 -> excesso ≤ 20% NÃO retroage; efeitos em 1º/jan do ano seguinte!
        simplesExclusionEffectTiming = 'ano-seguinte';
        simplesExclusionStartLabel = `01/01/${paYear + 1}`;
        simplesExcludedInCurrentPa = analysisHorizon === 'ano-seguinte';
        simplesApplicableInPeriod = analysisHorizon === 'ano-corrente';
      }
    } else if (rbaExceededCeilingTol20) {
      // Empresa já ativa com excesso > 20% do limite geral (RBA > R$ 5,76M): exclusão no mês subsequente ao excesso!
      if (paMonth !== null) {
        if (analysisHorizon === 'ano-seguinte') {
          simplesExclusionEffectTiming = 'mes-subsequente';
          simplesExclusionStartLabel =
            ceilingExcessMonth !== null && ceilingExcessMonth < 12
              ? `01/${formatMonthYearNumeric(paYear, ceilingExcessMonth + 1)}`
              : `01/01/${paYear + 1}`;
          simplesExcludedInCurrentPa = true;
          simplesApplicableInPeriod = false;
        } else if (ceilingExcessMonth === paMonth || (paMonth === 1 && ceilingExcessMonth === null)) {
          // Excesso no próprio mês do PA: NÃO exclui neste mês! Exclusão começa no 1º dia do mês seguinte (ou 01/01 do ano seguinte se dez)
          const effectiveExcessM = ceilingExcessMonth ?? 1;
          simplesExclusionEffectTiming = effectiveExcessM === 12 ? 'ano-seguinte' : 'mes-subsequente';
          simplesExclusionStartLabel =
            effectiveExcessM === 12
              ? `01/01/${paYear + 1}`
              : `01/${formatMonthYearNumeric(paYear, effectiveExcessM + 1)}`;
          simplesExcludedInCurrentPa = false;
          simplesApplicableInPeriod = true; // Ainda recolhe o último DAS no mês do excesso!
        } else if (ceilingExcessMonth !== null && ceilingExcessMonth < paMonth) {
          // Mês subsequente ao excesso: já está excluído neste PA!
          simplesExclusionEffectTiming = 'mes-subsequente';
          simplesExclusionStartLabel = `01/${formatMonthYearNumeric(paYear, ceilingExcessMonth + 1)}`;
          simplesExcludedInCurrentPa = true;
          simplesApplicableInPeriod = false;
        } else {
          // paMonth >= 2 e mês do excesso não informado: não dá para cravar se já excluiu neste PA ou só no próximo
          simplesExclusionEffectTiming = 'mes-subsequente';
          simplesExclusionStartLabel = `Mês subsequente ao excesso (informe o mês em que a RBA superou ${formatMoneyBRInline(effectiveGeneralCeilingTolerance20)})`;
          simplesExcludedInCurrentPa = null;
          simplesApplicableInPeriod = false;
          requiresCeilingExcessMonth = true;
        }
      } else {
        // Modo resumido sem paMonth (retrocompatível)
        simplesExclusionEffectTiming = 'mes-subsequente';
        simplesExclusionStartLabel = 'Mês subsequente ao excesso';
        simplesExcludedInCurrentPa = true;
        simplesApplicableInPeriod = false;
      }
    } else {
      // Empresa já ativa com excesso ≤ 20% (R$ 4,8M < RBA ≤ R$ 5,76M): exclusão em 1º/jan do ano seguinte!
      simplesExclusionEffectTiming = 'ano-seguinte';
      simplesExclusionStartLabel = `01/01/${paYear + 1}`;
      simplesExcludedInCurrentPa = analysisHorizon === 'ano-seguinte';
      simplesApplicableInPeriod = analysisHorizon === 'ano-corrente';
    }
  }

  // 2. Sublimite (R$ 3,6M ou proporcional no início de atividade) — aferido pela RBAA e pela RBA
  const rbaExceededSublimit = rba > effectiveSublimit;
  const rbaExceededSublimitTol20 = rba > effectiveSublimitTolerance20;
  const sublimitExceeded = previousYearSublimitExceeded || rbaExceededSublimit;
  const sublimitImmediateEffect = rbaExceededSublimitTol20;

  let sublimitEffectTiming: SimplesEffectTiming = 'nenhum';
  let sublimitEffectStartLabel: string | null = null;
  let externalSubnationalAppliesNow = false;
  let requiresSublimitExcessMonth = false;

  if (previousYearSublimitExceeded) {
    sublimitEffectTiming = 'vigente-desde-janeiro-rbaa';
    sublimitEffectStartLabel =
      rbaaSublimitStatus === 'excesso-acima-20'
        ? `Ativo desde ${paYear - 1} (vigente em todo ${paYear})`
        : `01/01/${paYear}`;
    externalSubnationalAppliesNow = true;
  } else if (rbaExceededSublimit) {
    if (isOpeningYear && startDateParts) {
      if (rbaExceededSublimitTol20) {
        // Art. 3º, §§ 11 e 12 & Art. 20, §1º-B LC 123/2006; Art. 12, §2º, II Res. CGSN 140/2018 -> RETROATIVO ao início!
        sublimitEffectTiming = 'retroativo-inicio-atividade';
        sublimitEffectStartLabel = `Retroativo a ${String(startDateParts.day).padStart(2, '0')}/${String(startDateParts.month).padStart(2, '0')}/${startDateParts.year}`;
        externalSubnationalAppliesNow = true;
      } else {
        // Art. 3º, §12 & Art. 20, §1º-B LC 123/2006; Art. 12, §2º, I Res. CGSN 140/2018 -> 1º/jan do ano seguinte!
        sublimitEffectTiming = 'ano-seguinte';
        sublimitEffectStartLabel = `01/01/${paYear + 1}`;
        externalSubnationalAppliesNow = analysisHorizon === 'ano-seguinte';
      }
    } else if (rbaExceededSublimitTol20) {
      // Empresa já ativa com RBA > R$ 4,32M (> 20% do sublimite): efeito no MÊS SUBSEQUENTE ao excesso!
      if (paMonth !== null) {
        if (analysisHorizon === 'ano-seguinte') {
          sublimitEffectTiming = 'mes-subsequente';
          sublimitEffectStartLabel =
            sublimitExcessMonth !== null && sublimitExcessMonth < 12
              ? `01/${formatMonthYearNumeric(paYear, sublimitExcessMonth + 1)}`
              : `01/01/${paYear + 1}`;
          externalSubnationalAppliesNow = true;
        } else if (sublimitExcessMonth === paMonth || (paMonth === 1 && sublimitExcessMonth === null)) {
          // Excesso no PRÓPRIO mês do PA: ICMS/ISS AINDA permanece no DAS neste mês!
          const effectiveExcessM = sublimitExcessMonth ?? 1;
          sublimitEffectTiming = effectiveExcessM === 12 ? 'ano-seguinte' : 'mes-subsequente';
          sublimitEffectStartLabel =
            effectiveExcessM === 12
              ? `01/01/${paYear + 1}`
              : `01/${formatMonthYearNumeric(paYear, effectiveExcessM + 1)}`;
          externalSubnationalAppliesNow = false;
        } else if (sublimitExcessMonth !== null && sublimitExcessMonth < paMonth) {
          // Mês subsequente ao excesso: ICMS/ISS já sai do DAS neste PA!
          sublimitEffectTiming = 'mes-subsequente';
          sublimitEffectStartLabel = `01/${formatMonthYearNumeric(paYear, sublimitExcessMonth + 1)}`;
          externalSubnationalAppliesNow = true;
        } else {
          // paMonth >= 2 e mês do excesso não informado -> não podemos adivinhar se já vale neste PA!
          sublimitEffectTiming = 'mes-subsequente';
          sublimitEffectStartLabel = `Mês subsequente ao excesso (mês não informado)`;
          externalSubnationalAppliesNow = false;
          requiresSublimitExcessMonth = !simplesCeilingExceeded;
        }
      } else {
        // Modo resumido sem paMonth (retrocompatível)
        sublimitEffectTiming = 'mes-subsequente';
        sublimitEffectStartLabel = 'Mês subsequente ao excesso';
        externalSubnationalAppliesNow = true;
      }
    } else {
      // Empresa já ativa com R$ 3,6M < RBA ≤ R$ 4,32M (excesso ≤ 20%): efeito em 1º/jan do ano seguinte!
      sublimitEffectTiming = 'ano-seguinte';
      sublimitEffectStartLabel = `01/01/${paYear + 1}`;
      externalSubnationalAppliesNow = analysisHorizon === 'ano-seguinte';
    }
  }

  const subnationalRemainsInDasThisYear =
    rbaExceededSublimit && !externalSubnationalAppliesNow && !requiresSublimitExcessMonth;

  // Mensagens jurídicas detalhadas de limite geral e sublimite
  const simplesCeilingWarning = !simplesCeilingExceeded
    ? null
    : previousYearCeilingExceeded
      ? rbaaConsequenceNote
      : isOpeningYear && rbaExceededCeilingTol20
        ? `Limite geral proporcional ultrapassado em mais de 20% no ano de início de atividade (${formatMoneyBRInline(rba)} > ${formatMoneyBRInline(effectiveGeneralCeilingTolerance20)} para ${activeMonthsInYear} meses — Art. 3º, §§ 2º, 10 e 12 da LC nº 123/2006; Art. 81, II, "c", 2 da Res. CGSN nº 140/2018). A exclusão do Simples Nacional produz efeitos RETROATIVOS a ${simplesExclusionStartLabel?.replace('Retroativo a ', '')}: todas as apurações desde a abertura devem migrar para Lucro Presumido ou Lucro Real.`
        : isOpeningYear
          ? `Limite geral proporcional ultrapassado em até 20% no ano de início de atividade (${formatMoneyBRInline(rba)} entre ${formatMoneyBRInline(effectiveGeneralCeiling)} e ${formatMoneyBRInline(effectiveGeneralCeilingTolerance20)} para ${activeMonthsInYear} meses — Art. 3º, §§ 10 e 12 da LC nº 123/2006; Art. 81, II, "c", 1 da Res. CGSN nº 140/2018). Não há retroatividade: a exclusão produz efeitos a partir de 01/01/${paYear + 1}. Não recomendamos comparar alternativas do Simples; planeje Lucro Presumido ou Lucro Real.`
          : rbaExceededCeilingTol20
            ? simplesExcludedInCurrentPa === false
              ? `Limite geral ultrapassado em mais de 20% pela RBA (${formatMoneyBRInline(rba)} > ${formatMoneyBRInline(effectiveGeneralCeilingTolerance20)} — Art. 3º, §9º e Art. 31, IV da LC nº 123/2006) no próprio ${paLabel}: neste mês a empresa ainda recolhe o último DAS (com acréscimo de 20% sobre a parcela excedente — Art. 18, §16-A) e a exclusão obrigatória produz efeitos no mês subsequente (a partir de ${simplesExclusionStartLabel}). Por isso, não recomendamos escolher entre alternativas do Simples Nacional.`
              : `Limite geral do Simples Nacional ultrapassado em mais de 20% pela RBA (${formatMoneyBRInline(rba)} > ${formatMoneyBRInline(effectiveGeneralCeilingTolerance20)} — Art. 3º, §9º e Art. 31, IV da LC nº 123/2006; Art. 81 da Res. CGSN nº 140/2018). A exclusão obrigatória produz efeitos no mês subsequente ao excesso (${simplesExclusionStartLabel}): as alternativas do Simples Nacional deixam de ser aplicáveis. Simule Lucro Presumido ou Lucro Real na aba Transição.`
            : `Limite geral do Simples Nacional ultrapassado em até 20% pela RBA (${formatMoneyBRInline(rba)} entre ${formatMoneyBRInline(effectiveGeneralCeiling)} e ${formatMoneyBRInline(effectiveGeneralCeilingTolerance20)} — Art. 3º, §9º-A e Art. 31, IV da LC nº 123/2006; Art. 81 da Res. CGSN nº 140/2018). A exclusão obrigatória produz efeitos a partir de 01/01/${paYear + 1} (ano-calendário subsequente), enquanto no restante de ${paYear} incide acréscimo de 20% sobre a parcela excedente (Art. 18, §16-A). Por isso, não recomendamos escolher entre alternativas do Simples Nacional — planeje Lucro Presumido ou Lucro Real na aba Transição.`;

  // Alíquota externa de ICMS/ISS (ou IBS): exigida SOMENTE quando o recolhimento externo está ativo no período (e dentro do limite geral)
  const hasExternalRate =
    typeof input.externalSubnationalRate === 'number' &&
    Number.isFinite(input.externalSubnationalRate) &&
    input.externalSubnationalRate >= 0;
  const externalSubnationalRateApplied: number | null =
    externalSubnationalAppliesNow && hasExternalRate
      ? Math.min(100, Math.max(0, input.externalSubnationalRate!))
      : null;
  const requiresExternalSubnationalRate =
    !simplesCeilingExceeded && externalSubnationalAppliesNow && !hasExternalRate;

  const sublimitWarning = !sublimitExceeded
    ? rbt12 > SIMPLES_LEGAL_THRESHOLDS.sublimit
      ? `Atenção RBT12 × RBA: seu RBT12 (${formatMoneyBRInline(rbt12)}) enquadra os tributos federais na 6ª faixa do DAS, mas como a RBA de ${paYear} (${formatMoneyBRInline(rba)}) não ultrapassou ${formatMoneyBRInline(effectiveSublimit)} (nem houve estouro na RBAA), o ${subnationalTaxName} continua sendo recolhido DENTRO do DAS pelo teto da 5ª faixa (Art. 24 da Res. CGSN nº 140/2018).`
      : null
    : requiresSublimitExcessMonth
      ? `RBA (${formatMoneyBRInline(rba)}) acima da tolerância de 20% do sublimite (${formatMoneyBRInline(effectiveSublimitTolerance20)}) no ${paLabel}: informe em qual mês ocorreu o excesso para determinar se o ${subnationalTaxName} já sai do DAS neste PA (mês subsequente) ou ainda fica no DAS (se o excesso ocorreu no próprio ${paLabel} — Art. 20, §1º-A, II da LC nº 123/2006).`
      : subnationalRemainsInDasThisYear
        ? rbaExceededSublimitTol20
          ? `Sublimite ultrapassado em mais de 20% pela RBA (${formatMoneyBRInline(rba)} > ${formatMoneyBRInline(effectiveSublimitTolerance20)}) no próprio ${paLabel}: pela LC nº 123/2006 (Art. 20, §1º-A, II), o impedimento NÃO se aplica no próprio mês do excesso — o ${subnationalTaxName} permanece no DAS neste PA e passa a ser recolhido fora do DAS a partir de ${sublimitEffectStartLabel}.`
          : `Sublimite${isOpeningYear ? ' proporcional' : ''} ultrapassado em até 20% pela RBA (${formatMoneyBRInline(rba)} entre ${formatMoneyBRInline(effectiveSublimit)} e ${formatMoneyBRInline(effectiveSublimitTolerance20)} — Art. 20, §1º-A, I${isOpeningYear ? ' e §1º-B' : ''} da LC nº 123/2006): em ${paYear}, o ${subnationalTaxName} CONTINUA no DAS${
              rbt12 > SIMPLES_LEGAL_THRESHOLDS.sublimit ? ' (pelo teto da 5ª faixa — Art. 24 da Res. CGSN nº 140/2018)' : ''
            }. O recolhimento por fora do DAS só começará em ${sublimitEffectStartLabel}.`
        : requiresExternalSubnationalRate
          ? `Impedimento do sublimite ativo no período analisado (${sublimitEffectStartLabel}): ${
              previousYearSublimitExceeded && !rbaExceededSublimitTol20
                ? rbaaConsequenceNote ?? `a RBAA de ${paYear - 1} superou o sublimite, mantendo ${subnationalTaxName} fora do DAS desde 01/01/${paYear}.`
                : isOpeningYear && rbaExceededSublimitTol20
                  ? `excesso > 20% sobre o sublimite proporcional (${formatMoneyBRInline(effectiveSublimitTolerance20)}) no início de atividade gera impedimento RETROATIVO a ${sublimitEffectStartLabel?.replace('Retroativo a ', '')} (Art. 3º, §§ 11–12 e Art. 20, §1º-B da LC nº 123/2006; Art. 12, §2º, II da Res. CGSN nº 140/2018).`
                  : rbaExceededSublimitTol20
                    ? `como a RBA (${formatMoneyBRInline(rba)}) excedeu ${formatMoneyBRInline(effectiveSublimitTolerance20)} (> 20%) em mês anterior, o ${subnationalTaxName} já é recolhido fora do DAS neste PA (Art. 20, §1º-A, II LC nº 123/2006).`
                    : `em 01/01/${paYear + 1} (ano-calendário seguinte ao excesso ≤ 20% na RBA), o ${subnationalTaxName} passa a ser recolhido fora do DAS (Art. 20, §1º-A, I LC nº 123/2006).`
            } Informe a alíquota externa de ${subnationalTaxName} para liberar comparação e recomendação conclusivas.`
          : `Impedimento do sublimite ativo (${sublimitEffectStartLabel}): ${subnationalTaxName} externo (${(externalSubnationalRateApplied ?? 0)
              .toFixed(1)
              .replace('.', ',')}%) computado fora do DAS.${
              isOpeningYear && rbaExceededSublimitTol20
                ? ' Efeito retroativo ao início das atividades (Art. 3º, §§ 11–12 e Art. 20, §1º-B da LC nº 123/2006).'
                : previousYearSublimitExceeded
                  ? ` Decorrente da RBAA de ${paYear - 1} (Art. 20, §1º-A da LC nº 123/2006).`
                  : rbaExceededSublimitTol20
                    ? ' Excesso > 20%: efeito a partir do mês subsequente ao excesso (Art. 20, §1º-A, II LC nº 123/2006).'
                    : ` Efeito a partir de 01/01/${paYear + 1} (Art. 20, §1º-A, I LC nº 123/2006).`
            }`;

  // Validação de RBAA obrigatória para empresas já ativas no ano anterior
  const hasExplicitRbaaInfo =
    rbaa !== null ||
    Boolean(input.previousYearSublimitExceeded) ||
    Boolean(input.previousYearCeilingExceeded) ||
    Boolean(input.rbaaConfirmedNoExcess);
  const requiresRbaaConfirmation = !isOpeningYear && !hasExplicitRbaaInfo;

  // Caminho de cálculo explícito para jan–fev/2027 (adiamento RFB/CGIBS de 23/12/2026 / ADIs 8.053 e 8.071 STF):
  // mantém tabela legada de 2026 (PIS/COFINS + ICMS/ISS) em jan–fev/2027 e aplica tabela 2027 (CBS + IBS inicial) de mar–dez/2027.
  const isJanFeb2027Deferred =
    simplesPeriod === '2027' && paMonth !== null && (paMonth === 1 || paMonth === 2);
  const effectiveDasTableUsed: SimplesTablePeriod = isJanFeb2027Deferred ? '2026' : simplesPeriod;

  const {
    rate: dasRate,
    consumptionShare,
    federalOnlyRate,
    federalConsumptionShare,
    breakdownLabel: dasConsumptionBreakdownLabel,
  } = calcDasEffective(rbt12, input.anexo, effectiveDasTableUsed, externalSubnationalAppliesNow);

  const { multiplier } = getReductionMultiplier(input.sectorReduction);
  const creditMultiplier = purchaseProfile === 'mesma-aliquota' ? multiplier : 1;

  const cbsRef = Math.max(0, Math.min(100, input.cbsRefRate)) / 100;
  const ibsRef = Math.max(0, Math.min(100, input.ibsRefRate)) / 100;
  const combinedRef = cbsRef + ibsRef;
  const combinedEff = combinedRef * multiplier;
  const combinedCreditRate = combinedRef * creditMultiplier;

  // Cenário 1: Simples Tradicional (Por Dentro do DAS + ICMS/ISS externo SOMENTE quando ativo no período E informado)
  const porDentroDasTotal = mulCurrency(revenue, dasRate);
  const porDentroExternalSubnationalTax =
    externalSubnationalAppliesNow && externalSubnationalRateApplied !== null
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
  const residualDasRate =
    !externalSubnationalAppliesNow && rbt12 > SIMPLES_LEGAL_THRESHOLDS.sublimit
      ? federalOnlyRate * (1 - federalConsumptionShare)
      : dasRate * (1 - consumptionShare);
  const hibridoCreditPotential = mulCurrency(purchases, combinedCreditRate);

  let hibridoInvoicePrice = revenue;
  let hibridoDasResidual = 0;
  let hibridoIvaDebit = 0;
  let hibridoCreditUsable = 0;
  let hibridoIvaPayable = 0;
  let hibridoCreditSurplus = 0;

  if (pricingMode === 'manter-margem') {
    const denom = Math.max(0.1, 1 - residualDasRate);
    let baseWithoutIva = Math.max(0, (porDentroCompanyNet - hibridoCreditPotential) / denom);
    const tentativeDebit = baseWithoutIva * combinedEff;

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
    hibridoInvoicePrice = revenue;
    hibridoDasResidual = mulCurrency(revenue, residualDasRate);
    hibridoIvaDebit = mulCurrency(revenue, combinedEff);
    hibridoCreditUsable = roundCurrency(Math.min(hibridoIvaDebit, hibridoCreditPotential));
    hibridoIvaPayable = Math.max(0, subCurrency(hibridoIvaDebit, hibridoCreditUsable));
    hibridoCreditSurplus = Math.max(0, subCurrency(hibridoCreditPotential, hibridoIvaDebit));
  }

  const hibridoTotalCompanyTax = sumCurrency(hibridoDasResidual, hibridoIvaPayable);
  const hibridoClientCredit = input.clientType === 'b2b' ? hibridoIvaDebit : 0;
  const hibridoNetPriceForB2B = subCurrency(hibridoInvoicePrice, hibridoClientCredit);
  const hibridoCompanyNet = Math.max(0, subCurrency(hibridoInvoicePrice, hibridoTotalCompanyTax));

  // Classificação explícita do estado da simulação (5 estados claros para a UI)
  const missingFields: string[] = [];
  if (invalidActivityStartDate) {
    missingFields.push(
      `Data de início de atividade inválida ("${rawActivityStart}"): informe uma data real no formato AAAA-MM-DD.`,
    );
  }
  if (startAfterPa) {
    missingFields.push(
      `Data de início de atividade (${activityStartDate}) posterior ao ${paLabel}: corrija a data de abertura ou o PA.`,
    );
  }
  if (sublimitExcessMonthAfterPa) {
    missingFields.push(
      `Mês do excesso do sublimite (${formatMonthYearNumeric(paYear, sublimitExcessMonth!)}) não pode ser posterior ao ${paLabel}.`,
    );
  }
  if (ceilingExcessMonthAfterPa) {
    missingFields.push(
      `Mês do excesso do limite geral (${formatMonthYearNumeric(paYear, ceilingExcessMonth!)}) não pode ser posterior ao ${paLabel}.`,
    );
  }
  if (requiresSublimitExcessMonth) {
    missingFields.push(
      `Mês em que a RBA ultrapassou ${formatMoneyBRInline(effectiveSublimitTolerance20)} (> 20% do sublimite) — obrigatório para saber se o ${subnationalTaxName} já sai do DAS neste ${paLabel} ou apenas no mês seguinte (Art. 20, §1º-A, II LC nº 123/2006).`,
    );
  }
  if (requiresCeilingExcessMonth) {
    missingFields.push(
      `Mês em que a RBA ultrapassou ${formatMoneyBRInline(effectiveGeneralCeilingTolerance20)} (> 20% do limite geral) — necessário para determinar se este ${paLabel} ainda recolhe o último DAS ou já está excluído do Simples.`,
    );
  }
  if (requiresRbaaConfirmation) {
    missingFields.push(
      `RBAA de ${paYear - 1} não informada — informe a Receita Bruta Acumulada no Ano-calendário Anterior (${paYear - 1}) ou confirme que não houve excesso de sublimite/limite geral para liberar recomendação conclusiva.`,
    );
  }
  if (requiresExternalSubnationalRate) {
    missingFields.push(
      `Alíquota externa de ${subnationalTaxName} (%) recolhida fora do DAS — obrigatória com impedimento do sublimite ativo neste período (${sublimitEffectStartLabel}).`,
    );
  }

  const estimatedPremises: string[] = [];
  if (rbt12Mode === 'estimado-mensal') {
    estimatedPremises.push(
      isOpeningYear
        ? `RBT12 anualizada (12× mensal = ${formatMoneyBRInline(rbt12)}) e RBA estimada em ${openingElapsedMonths} mês(es) de atividade (${formatMoneyBRInline(rba)}).`
        : `RBT12 e RBA estimados como 12× o faturamento mensal (${formatMoneyBRInline(rbt12)}), assumindo receita constante.`,
    );
  } else if (rbaIsEstimated) {
    estimatedPremises.push(
      `RBA de ${paYear} não informada separadamente — assumida igual ao RBT12 (${formatMoneyBRInline(rba)}).`,
    );
  }
  if (isJanFeb2027Deferred) {
    estimatedPremises.push(
      `PA ${formatMonthYearNumeric(2027, paMonth!)} (jan–fev/2027): motor aplicou a tabela legada de 2026 (PIS/COFINS + ${subnationalTaxName}) devido ao adiamento operacional da cobrança de CBS/IBS para 01/03/2027 (Comunicado Conjunto RFB/CGIBS de 23–24/12/2026 / ADIs 8.053 e 8.071 STF).`,
    );
  }

  const janFeb2027Treatment: JanFeb2027TreatmentNote | null = isJanFeb2027Deferred
    ? {
        applies: true,
        simplesPuro:
          'Simples Nacional puro: dispensado de alterar procedimentos ou destacar CBS/IBS nos documentos fiscais até 28/02/2027 (Comunicado Conjunto RFB/CGIBS de dez/2026). Adequação obrigatória a partir de 01/03/2027.',
        simplesHibrido:
          'Simples com opção pelo regime regular (Híbrido): segue o cronograma geral de testes do Ato Conjunto nº 4/2026, com destaque meramente informativo e sem cobrança efetiva de CBS/IBS até 28/02/2027.',
        regimeRegular:
          'Regime regular (Lucro Presumido/Real): PIS, COFINS e IPI vigentes até 28/02/2027; cobrança efetiva de CBS, IBS e IS inicia em 01/03/2027.',
        atoConjunto15Note:
          'Ato Conjunto RFB/CGIBS nº 15/2026 (Decreto nº 12.955/2026 e Res. CGIBS nº 6/2026): aplica-se exclusivamente ao regime regular de CBS/IBS — não altera o vencimento nem a apuração unificada do DAS no Simples Nacional. Publicado antes do acordo STF (ainda cita "janeiro a outubro de 2027"), aguarda ajuste formal previsto no item 5 do Comunicado de 24/12/2026.',
        normativeAmbiguityNote:
          'Há divergência operacional entre a vigência nominal de 01/01/2027 nas Resoluções CGSN nº 196/199 e o período estendido de conformidade sem cobrança até 28/02/2027 (Comunicado RFB/CGIBS). Por prudência normativa, jan–fev/2027 fica marcado como INDETERMINADO para recomendação definitiva.',
      }
    : null;

  const regulatoryBreakdown: SimplesRegulatoryBreakdown = {
    partitionTable:
      simplesPeriod === '2026' || isJanFeb2027Deferred
        ? {
            status: isJanFeb2027Deferred ? 'pendente-regulamentacao' : 'vigente',
            label: isJanFeb2027Deferred ? 'Legada 2026 (transição jan–fev/2027)' : 'Vigente (LC 123/2006)',
            detail: isJanFeb2027Deferred
              ? 'Tabela 2026 aplicada por cautela operacional; harmonização formal entre Res. CGSN 196/199 (01/01/2027) e Comunicado RFB/CGIBS (01/03/2027) pendente.'
              : 'Anexos e repartições conferidos na Lei Complementar nº 123/2006.',
          }
        : simplesPeriod === '2027' || simplesPeriod === '2028'
          ? {
              status: 'transitoria-oficial',
              label: `Transitória oficial (${simplesPeriod})`,
              detail:
                'LC nº 227/2026 e Res. CGSN nº 196/199/2026 (6ª faixa ajustada em −0,10 p.p. e Anexo V 1ª faixa CBS 16,96% + IBS 0,19% + ISS 14,00%).',
            }
          : {
              status: 'pendente-regulamentacao',
              label: `Tabela legal expressa (${simplesPeriod}) — pré-vigência`,
              detail:
                simplesPeriod === '2033'
                  ? 'Percentuais conferidos literalmente (LC 214/2025 Anexos XVIII/XX e Res. CGSN 199/2026 Art. 3º; ICMS/ISS extintos). Mantido pendente pelas alíquotas finais futuras do IBS.'
                  : 'Percentuais conferidos literalmente (LC 214/2025 Anexo XVIII, LC 227/2026 Anexo XX e Res. CGSN 199/2026 Art. 3º), incluindo redistribuição legal da 5ª faixa. Sujeito a revisões antes da vigência.',
            },
    referenceRates: {
      status: simplesPeriod === '2033' ? 'projecao-estimada' : 'transitoria-oficial',
      label: simplesPeriod === '2033' ? 'IBS 2033 estimado (editável)' : 'CBS 10,5% ref. (10,4% em 2027–2028)',
      detail:
        'CBS de referência fixada em 10,5% (10,4% efetiva + 0,1% IBS em mar/2027–dez/2028). IBS pleno de 2033 (16,0% padrão) é estimativa editável dentro do teto legal de 26,5%.',
    },
    thresholds: {
      status: 'vigente',
      label: 'Vigente (LC 123/2006)',
      detail:
        'Sublimite R$ 3,6M (+20%: R$ 4,32M), limite geral R$ 4,8M (+20%: R$ 5,76M) e proporcionalização mensal no início de atividade seguem regras vigentes.',
    },
    economicPremises:
      rbt12Mode === 'manual' && !rbaIsEstimated && !requiresRbaaConfirmation
        ? {
            status: 'vigente',
            label: 'Dados efetivos informados',
            detail: 'RBT12, RBA e RBAA (ou confirmação explícita) informados manualmente pelo usuário.',
          }
        : {
            status: 'projecao-estimada',
            label: 'Premissas estimadas/pendentes',
            detail:
              requiresRbaaConfirmation
                ? `RBAA de ${paYear - 1} pendente de informação ou confirmação explícita.`
                : 'Parte da receita anual (RBT12/RBA) foi estimada pela projeção mensal.',
          },
    creditRules: {
      status: 'transitoria-oficial',
      label: 'LC 214/2025 (não cumulatividade)',
      detail:
        'Crédito B2B integral no regime regular (Híbrido) e crédito zero para consumidor final B2C; perfil de alíquota das compras conforme escolha do usuário.',
    },
    operationalRules: isJanFeb2027Deferred
      ? {
          status: 'pendente-regulamentacao',
          label: 'Jan–fev/2027 — ambiguidade normativa',
          detail:
            'Dispensa operacional de destaque/cobrança para Simples puro até 28/02/2027 (Comunicado RFB/CGIBS); Ato Conjunto nº 15/2026 não se aplica ao DAS.',
        }
      : {
          status: simplesPeriod === '2026' ? 'vigente' : 'transitoria-oficial',
          label:
            simplesPeriod === '2026'
              ? 'Vigente (PGDAS-D atual)'
              : 'Defasagem RBT12 (Res. CGSN 196/199)',
          detail:
            simplesPeriod === '2026'
              ? 'Janela RBT12 de 12 meses imediatamente anteriores ao PA e vencimento padrão do DAS.'
              : 'A partir de 2027, RBT12 utiliza os 12 meses anteriores ao mês anterior ao PA; Ato Conjunto nº 15/2026 aplica-se apenas ao regime regular, não ao DAS.',
        },
  };

  const hasChronologyOrDateError =
    invalidActivityStartDate ||
    startAfterPa ||
    sublimitExcessMonthAfterPa ||
    ceilingExcessMonthAfterPa;

  let simulationStatus: SimplesSimulationStatus;
  let simulationStatusLabel: string;
  if (hasChronologyOrDateError) {
    simulationStatus = 'pendente-informacao';
    simulationStatusLabel = 'Dados inconsistentes — não é possível calcular com segurança';
  } else if (simplesCeilingExceeded) {
    simulationStatus = 'simples-nao-aplicavel';
    simulationStatusLabel = previousYearCeilingExceeded
      ? `Simples Nacional não aplicável em ${paYear} (RBAA de ${paYear - 1} excedeu o limite geral)`
      : isOpeningYear && rbaExceededCeilingTol20
        ? 'Simples Nacional não aplicável (exclusão retroativa ao início de atividade)'
        : 'Simples Nacional não aplicável (limite geral ultrapassado)';
  } else if (requiresRbaaConfirmation || requiresSublimitExcessMonth || requiresExternalSubnationalRate) {
    simulationStatus = 'pendente-informacao';
    simulationStatusLabel = 'Simulação incompleta — depende de informação adicional';
  } else if (isJanFeb2027Deferred) {
    simulationStatus = 'depende-regulamentacao';
    simulationStatusLabel = `PA ${formatMonthYearNumeric(2027, paMonth!)} (jan–fev/2027) — aguardando harmonização operacional`;
  } else if (simplesPeriod === '2033') {
    simulationStatus = 'depende-regulamentacao';
    simulationStatusLabel = 'Projeção indicativa 2033 — depende de regulamentação futura';
  } else if (periodMeta.status === 'pending-regulation-transition') {
    simulationStatus = 'depende-regulamentacao';
    simulationStatusLabel = `Transição projetada ${simplesPeriod} — depende de resolução futura do CGSN`;
  } else if (estimatedPremises.length > 0) {
    simulationStatus = 'estimada';
    simulationStatusLabel = 'Simulação válida com premissas estimadas';
  } else {
    simulationStatus = 'completa';
    simulationStatusLabel = 'Simulação definitiva com dados completos';
  }

  const isConclusive = simulationStatus === 'completa' || simulationStatus === 'estimada';

  const b2bClientSavingsWithHibrido =
    isConclusive && input.clientType === 'b2b'
      ? subCurrency(porDentroNetPriceForB2B, hibridoNetPriceForB2B)
      : 0;
  const b2cFinalPriceDiffWithHibrido = isConclusive
    ? subCurrency(hibridoInvoicePrice, revenue)
    : 0;
  const companyNetDiffWithHibrido = isConclusive
    ? subCurrency(hibridoCompanyNet, porDentroCompanyNet)
    : 0;

  let recommended: SimplesRecommendation = 'POR_DENTRO';
  let summaryReason = '';

  if (hasChronologyOrDateError) {
    recommended = 'INDETERMINADO';
    summaryReason = `Não é possível determinar o enquadramento com segurança enquanto houver inconsistência nas datas ou meses informados: ${missingFields.join(' ')}`;
  } else if (simplesCeilingExceeded) {
    recommended = 'NAO_APLICAVEL';
    summaryReason = simplesCeilingWarning!;
  } else if (requiresRbaaConfirmation) {
    recommended = 'INDETERMINADO';
    summaryReason = `Resultado ainda não conclusivo: como a empresa já estava ativa em ${paYear - 1}, informe a RBAA de ${paYear - 1} ou confirme explicitamente que não houve excesso de sublimite/limite geral no ano anterior.`;
  } else if (requiresSublimitExcessMonth) {
    recommended = 'INDETERMINADO';
    summaryReason = `Resultado ainda não conclusivo no ${paLabel}: como a RBA (${formatMoneyBRInline(rba)}) ultrapassou ${formatMoneyBRInline(effectiveSublimitTolerance20)} (> 20% do sublimite), precisamos saber em qual mês ocorreu o excesso para determinar se o ${subnationalTaxName} já sai do DAS neste PA (mês subsequente) ou ainda permanece no DAS (se o excesso ocorreu neste próprio mês — Art. 20, §1º-A, II da LC nº 123/2006).`;
  } else if (requiresExternalSubnationalRate) {
    recommended = 'INDETERMINADO';
    summaryReason = `Resultado ainda não conclusivo: como o ${subnationalTaxName} passa a ser recolhido fora do DAS neste período (${sublimitEffectStartLabel}), não substituímos a alíquota ausente por zero nem emitimos recomendação definitiva. Informe a alíquota externa de ${subnationalTaxName} (%) ao lado para recalcular e comparar corretamente Por Dentro × Híbrido.`;
  } else if (isJanFeb2027Deferred) {
    recommended = 'INDETERMINADO';
    summaryReason = `Em ${formatMonthYearNumeric(2027, paMonth!)} (jan–fev/2027), o motor calcula os valores usando a tabela legada de 2026 (PIS/COFINS + ${subnationalTaxName}), mas NÃO emite recomendação definitiva por causa da ambiguidade normativa entre a vigência nominal das Resoluções CGSN nº 196/199 (01/01/2027) e o adiamento operacional da cobrança de CBS/IBS para 01/03/2027 (Comunicado Conjunto RFB/CGIBS).`;
  } else if (periodMeta.status === 'pending-regulation-transition') {
    recommended = 'INDETERMINADO';
    summaryReason = `Projeção de transição para ${simplesPeriod} sem recomendação definitiva: o cronograma gradual ICMS/ISS → IBS (e redução progressiva do teto de ISS no Anexo V para ${(SIMPLES_ISS_CAP_BY_PERIOD[simplesPeriod] * 100).toFixed(1).replace('.', ',')}% — Res. CGSN nº 199/2026) está modelado indicativamente, mas os anexos oficiais de ${simplesPeriod} ainda dependem de resolução futura do CGSN.`;
  } else if (simplesPeriod === '2033') {
    recommended = 'INDETERMINADO';
    summaryReason = `Projeção indicativa para 2033 sem recomendação definitiva: embora ICMS e ISS sejam extintos em 2033 (Art. 128 ADCT) e substituídos integralmente pelo IBS na partilha do DAS, as alíquotas definitivas do IBS e os anexos finais do Simples Nacional para 2033 ainda dependem de resoluções futuras do Senado Federal, leis estaduais/municipais e regulamentação complementar do CGSN.`;
  } else if (input.clientType === 'b2c') {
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
    paYear,
    paMonth,
    paLabel,
    rbt12,
    rbt12WindowRule,
    rbt12WindowLabel,
    rba,
    rbaIsEstimated,
    rbaa,
    rbaaSublimitStatus,
    rbaaCeilingStatus,
    rbaaEffectiveSublimit,
    rbaaEffectiveCeiling,
    rbaaConsequenceNote,
    previousYearSublimitExceeded,
    previousYearCeilingExceeded,
    activityStartDate,
    isOpeningYear,
    activeMonthsInYear,
    effectiveSublimit,
    effectiveSublimitTolerance20,
    effectiveGeneralCeiling,
    effectiveGeneralCeilingTolerance20,
    proportionalizationNote,
    rbt12Mode,
    rbt12MethodNote,
    analysisHorizon,
    clientType: input.clientType,
    simplesPeriod,
    simplesTableStatus: periodMeta.status,
    simplesTableLegalNote: periodMeta.legalNote,
    regulatoryBreakdown,
    janFeb2027Treatment,
    simulationStatus,
    simulationStatusLabel,
    missingFields,
    estimatedPremises,
    isConclusive,
    dasEffectiveRate: roundCurrency(dasRate * 100),
    dasConsumptionSharePercent: roundCurrency(consumptionShare * 100),
    dasConsumptionBreakdownLabel,
    sublimitExceeded,
    sublimitImmediateEffect,
    sublimitEffectTiming,
    sublimitEffectStartLabel,
    requiresSublimitExcessMonth,
    requiresRbaaConfirmation,
    effectiveDasTableUsed,
    isJanFeb2027Deferred,
    externalSubnationalAppliesNow,
    subnationalRemainsInDasThisYear,
    simplesCeilingExceeded,
    simplesImmediateExclusion,
    simplesExclusionEffectTiming,
    simplesExclusionStartLabel,
    simplesExcludedInCurrentPa,
    simplesApplicableInPeriod,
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
