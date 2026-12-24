/**
 * Configurações tributárias e trabalhistas versionadas por competência de vigência.
 *
 * Permite:
 * 1. Selecionar automaticamente a tabela vigente na data/competência exata
 *    (ex.: Jan–Abr/2025 sob Lei nº 14.848/2024 vs Mai–Dez/2025 sob MP nº 1.294/2025 / Lei nº 15.191/2025
 *    vs Jan–Dez/2026 sob Lei nº 15.270/2025).
 * 2. Atualizar novas viradas (ex.: 2027) adicionando apenas um novo período oficial em `TAX_COMPETENCE_CONFIGS`.
 * 3. Sinalizar explicitamente indisponibilidade / modo estimativo quando uma competência não possuir
 *    legislação oficial cadastrada — sem fallback silencioso.
 */

export interface InssBracketConfig {
  upTo: number;
  rate: number;
  /** Alíquota em pontos-base (1/10.000): 7,5% = 750, 9% = 900, 12% = 1200, 14% = 1400 */
  rateBps: number;
  label: string;
}

export interface IrrfBracketConfig {
  upTo: number;
  rate: number;
  /** Alíquota em pontos-base (1/10.000): 7,5% = 750, 15% = 1500, 22,5% = 2250, 27,5% = 2750 */
  rateBps: number;
  deduction: number;
}

export interface IrrfReductionConfig {
  fullExemptionUpTo: number;
  /** Teto legal do redutor na faixa de isenção total (Art. 3º-A da Lei nº 9.250/95: R$ 312,89) */
  maxExemptionReduction: number;
  gradualReductionUpTo: number;
  fixedOffset: number;
  slope: number;
  legalReference: string;
}

export interface DividendIrrfConfig {
  /** Limite mensal pago pela mesma PJ a PF residente (Art. 6º-A da Lei nº 9.250/95: R$ 50.000,00) */
  monthlyThreshold: number;
  /** Alíquota fixa de 10% sobre o TOTAL distribuído no mês quando ultrapassar o limite */
  rate: number;
  legalReference: string;
}

export interface SeguroDesempregoConfig {
  minWage: number;
  bracket1Max: number;
  bracket1Rate: number;
  bracket2Max: number;
  bracket2Base: number;
  bracket2Rate: number;
  ceiling: number;
  effectiveFrom: string;
}

export interface TaxYearConfig {
  year: number;
  /** Identificador único do período de competência (ex.: '2025-01..2025-04') */
  competenceId: string;
  /** Rótulo legível da vigência (ex.: 'Jan–Abr/2025', 'Mai–Dez/2025', 'Jan–Dez/2026') */
  effectivePeriodLabel: string;
  /** Data inicial de vigência (YYYY-MM-DD, inclusiva) */
  effectiveFrom: string;
  /** Data final de vigência (YYYY-MM-DD, inclusiva) */
  effectiveTo: string;
  status: 'official' | 'provisional';
  inssLegalReference: string;
  irrfLegalReference: string;
  minimumWage: number;
  inssCeiling: number;
  /** Teto oficial de contribuição mensal (empregado CLT) com truncamento eSocial */
  inssMaxContribution: number;
  inssBrackets: InssBracketConfig[];
  irrfBrackets: IrrfBracketConfig[];
  dependentDeduction: number;
  simplifiedDeduction: number;
  irrfReduction: IrrfReductionConfig | null;
  dividendIrrf: DividendIrrfConfig | null;
  /** CPP patronal sobre pró-labore no Lucro Presumido (Lei nº 8.212/1991, Art. 22, III) */
  lucroPresumidoCppRate: number;
  meiServicesDas: number;
  meiAnnualLimit: number;
  simplesAnnualLimit: number;
  seguroDesemprego: SeguroDesempregoConfig;
}

export type SupportedTaxYear = 2025 | 2026;

export const DEFAULT_TAX_YEAR: SupportedTaxYear = 2026;

const INSS_BRACKETS_2025: InssBracketConfig[] = [
  { upTo: 1518.0, rate: 0.075, rateBps: 750, label: 'Até R$ 1.518,00' },
  { upTo: 2793.88, rate: 0.09, rateBps: 900, label: 'De R$ 1.518,01 a R$ 2.793,88' },
  { upTo: 4190.83, rate: 0.12, rateBps: 1200, label: 'De R$ 2.793,89 a R$ 4.190,83' },
  { upTo: 8157.41, rate: 0.14, rateBps: 1400, label: 'De R$ 4.190,84 a R$ 8.157,41' },
];

const SEGURO_DESEMPREGO_2025: SeguroDesempregoConfig = {
  minWage: 1518.0,
  bracket1Max: 2138.76,
  bracket1Rate: 0.8,
  bracket2Max: 3564.96,
  bracket2Base: 1711.01,
  bracket2Rate: 0.5,
  ceiling: 2424.11,
  effectiveFrom: '11/01/2025',
};

/**
 * Competência Janeiro a Abril de 2025:
 * - INSS: Portaria Interministerial MPS/MF nº 6, de 10/01/2025.
 * - IRRF: Lei nº 14.848/2024 (faixa isenta até R$ 2.259,20; desconto simplificado R$ 564,80).
 */
export const TAX_CONFIG_2025_JAN_ABR: TaxYearConfig = {
  year: 2025,
  competenceId: '2025-01..2025-04',
  effectivePeriodLabel: 'Jan–Abr/2025',
  effectiveFrom: '2025-01-01',
  effectiveTo: '2025-04-30',
  status: 'official',
  inssLegalReference: 'Portaria Interministerial MPS/MF nº 6, de 10/01/2025',
  irrfLegalReference: 'Lei nº 14.848/2024 (tabela mensal vigente de jan/2025 a abr/2025)',
  minimumWage: 1518.0,
  inssCeiling: 8157.41,
  inssMaxContribution: 951.63,
  inssBrackets: INSS_BRACKETS_2025,
  irrfBrackets: [
    { upTo: 2259.2, rate: 0, rateBps: 0, deduction: 0 },
    { upTo: 2826.65, rate: 0.075, rateBps: 750, deduction: 169.44 },
    { upTo: 3751.05, rate: 0.15, rateBps: 1500, deduction: 381.44 },
    { upTo: 4664.68, rate: 0.225, rateBps: 2250, deduction: 662.77 },
    { upTo: Infinity, rate: 0.275, rateBps: 2750, deduction: 896.0 },
  ],
  dependentDeduction: 189.59,
  simplifiedDeduction: 564.8, // 25% de R$ 2.259,20
  irrfReduction: null,
  dividendIrrf: null,
  lucroPresumidoCppRate: 0.2,
  meiServicesDas: 80.9, // 5% de R$ 1.518,00 (R$ 75,90) + R$ 5,00 ISS
  meiAnnualLimit: 81_000,
  simplesAnnualLimit: 4_800_000,
  seguroDesemprego: SEGURO_DESEMPREGO_2025,
};

/**
 * Competência Maio a Dezembro de 2025:
 * - INSS: Portaria Interministerial MPS/MF nº 6, de 10/01/2025.
 * - IRRF: MP nº 1.294/2025 convertida na Lei nº 15.191/2025 (faixa isenta até R$ 2.428,80; simplificado R$ 607,20).
 */
export const TAX_CONFIG_2025_MAI_DEZ: TaxYearConfig = {
  year: 2025,
  competenceId: '2025-05..2025-12',
  effectivePeriodLabel: 'Mai–Dez/2025',
  effectiveFrom: '2025-05-01',
  effectiveTo: '2025-12-31',
  status: 'official',
  inssLegalReference: 'Portaria Interministerial MPS/MF nº 6, de 10/01/2025',
  irrfLegalReference: 'MP nº 1.294/2025 / Lei nº 15.191/2025 (tabela mensal vigente de mai/2025 a dez/2025)',
  minimumWage: 1518.0,
  inssCeiling: 8157.41,
  inssMaxContribution: 951.63,
  inssBrackets: INSS_BRACKETS_2025,
  irrfBrackets: [
    { upTo: 2428.8, rate: 0, rateBps: 0, deduction: 0 },
    { upTo: 2826.65, rate: 0.075, rateBps: 750, deduction: 182.16 },
    { upTo: 3751.05, rate: 0.15, rateBps: 1500, deduction: 394.16 },
    { upTo: 4664.68, rate: 0.225, rateBps: 2250, deduction: 675.49 },
    { upTo: Infinity, rate: 0.275, rateBps: 2750, deduction: 908.73 },
  ],
  dependentDeduction: 189.59,
  simplifiedDeduction: 607.2, // 25% de R$ 2.428,80
  irrfReduction: null,
  dividendIrrf: null,
  lucroPresumidoCppRate: 0.2,
  meiServicesDas: 80.9,
  meiAnnualLimit: 81_000,
  simplesAnnualLimit: 4_800_000,
  seguroDesemprego: SEGURO_DESEMPREGO_2025,
};

/** Alias para a última tabela vigente de 2025 (Mai–Dez/2025) */
export const TAX_CONFIG_2025: TaxYearConfig = TAX_CONFIG_2025_MAI_DEZ;

export const TAX_CONFIG_2026: TaxYearConfig = {
  year: 2026,
  competenceId: '2026-01..2026-12',
  effectivePeriodLabel: 'Jan–Dez/2026',
  effectiveFrom: '2026-01-01',
  effectiveTo: '2026-12-31',
  status: 'official',
  inssLegalReference: 'Portaria Interministerial MPS/MF nº 13, de 09/01/2026',
  irrfLegalReference: 'Lei nº 15.270, de 26/11/2025 (isenção até R$ 5.000 e redutor até R$ 7.350)',
  minimumWage: 1621.0,
  inssCeiling: 8475.55,
  inssMaxContribution: 988.09,
  inssBrackets: [
    { upTo: 1621.0, rate: 0.075, rateBps: 750, label: 'Até R$ 1.621,00' },
    { upTo: 2902.84, rate: 0.09, rateBps: 900, label: 'De R$ 1.621,01 a R$ 2.902,84' },
    { upTo: 4354.27, rate: 0.12, rateBps: 1200, label: 'De R$ 2.902,85 a R$ 4.354,27' },
    { upTo: 8475.55, rate: 0.14, rateBps: 1400, label: 'De R$ 4.354,28 a R$ 8.475,55' },
  ],
  irrfBrackets: [
    { upTo: 2428.8, rate: 0, rateBps: 0, deduction: 0 },
    { upTo: 2826.65, rate: 0.075, rateBps: 750, deduction: 182.16 },
    { upTo: 3751.05, rate: 0.15, rateBps: 1500, deduction: 394.16 },
    { upTo: 4664.68, rate: 0.225, rateBps: 2250, deduction: 675.49 },
    { upTo: Infinity, rate: 0.275, rateBps: 2750, deduction: 908.73 },
  ],
  dependentDeduction: 189.59,
  simplifiedDeduction: 607.2, // 25% da faixa isenta base (R$ 2.428,80)
  irrfReduction: {
    fullExemptionUpTo: 5000.0,
    maxExemptionReduction: 312.89,
    gradualReductionUpTo: 7350.0,
    fixedOffset: 978.62,
    slope: 0.133145,
    legalReference: 'Lei nº 15.270/2025 (Art. 3º-A da Lei nº 9.250/1995)',
  },
  dividendIrrf: {
    monthlyThreshold: 50_000.0,
    rate: 0.1,
    legalReference: 'Lei nº 15.270/2025 (Art. 6º-A da Lei nº 9.250/1995)',
  },
  lucroPresumidoCppRate: 0.2,
  meiServicesDas: 86.05, // 5% de R$ 1.621,00 (R$ 81,05) + R$ 5,00 ISS
  meiAnnualLimit: 81_000,
  simplesAnnualLimit: 4_800_000,
  seguroDesemprego: {
    minWage: 1621.0,
    bracket1Max: 2222.17,
    bracket1Rate: 0.8,
    bracket2Max: 3703.99,
    bracket2Base: 1777.74,
    bracket2Rate: 0.5,
    ceiling: 2518.65,
    effectiveFrom: '11/01/2026',
  },
};

/** Lista ordenada cronologicamente de todas as vigências oficiais cadastradas */
export const TAX_COMPETENCE_CONFIGS: TaxYearConfig[] = [
  TAX_CONFIG_2025_JAN_ABR,
  TAX_CONFIG_2025_MAI_DEZ,
  TAX_CONFIG_2026,
];

export const TAX_CONFIGS: Record<SupportedTaxYear, TaxYearConfig> = {
  2025: TAX_CONFIG_2025,
  2026: TAX_CONFIG_2026,
};

export const AVAILABLE_TAX_YEARS: SupportedTaxYear[] = [2025, 2026];

export type TaxConfigResolutionStatus = 'official' | 'unavailable-estimate';

export interface ResolvedTaxConfig {
  config: TaxYearConfig;
  competenceId: string;
  effectivePeriodLabel: string;
  requestedYear: number;
  requestedCompetence: string;
  /** 'official' quando a competência está coberta por tabela oficial cadastrada; 'unavailable-estimate' caso contrário */
  status: TaxConfigResolutionStatus;
  isFallback: boolean;
  unavailableReason: string | null;
}

/** Alias retrocompatível */
export type ResolvedTaxYear = ResolvedTaxConfig;

interface ParsedCompetence {
  year: number;
  month: number | null;
  day: number | null;
  isoDate: string;
  competenceLabel: string;
}

function parseReferenceCompetence(yearOrDate?: number | string | Date): ParsedCompetence {
  if (typeof yearOrDate === 'number' && Number.isFinite(yearOrDate)) {
    const year = Math.trunc(yearOrDate);
    return {
      year,
      month: null,
      day: null,
      isoDate: `${String(year).padStart(4, '0')}-12-31`,
      competenceLabel: String(year),
    };
  }
  if (yearOrDate instanceof Date && !Number.isNaN(yearOrDate.getTime())) {
    const year = yearOrDate.getUTCFullYear();
    const month = yearOrDate.getUTCMonth() + 1;
    const day = yearOrDate.getUTCDate();
    const mm = String(month).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return {
      year,
      month,
      day,
      isoDate: `${String(year).padStart(4, '0')}-${mm}-${dd}`,
      competenceLabel: `${mm}/${year}`,
    };
  }
  if (typeof yearOrDate === 'string') {
    const trimmed = yearOrDate.trim();
    const fullMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (fullMatch) {
      const year = Number(fullMatch[1]);
      const month = Number(fullMatch[2]);
      const day = Number(fullMatch[3]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        const mm = String(month).padStart(2, '0');
        const dd = String(day).padStart(2, '0');
        return {
          year,
          month,
          day,
          isoDate: `${String(year).padStart(4, '0')}-${mm}-${dd}`,
          competenceLabel: `${mm}/${year}`,
        };
      }
    }
    const ymMatch = trimmed.match(/^(\d{4})-(\d{2})$/);
    if (ymMatch) {
      const year = Number(ymMatch[1]);
      const month = Number(ymMatch[2]);
      if (month >= 1 && month <= 12) {
        const mm = String(month).padStart(2, '0');
        return {
          year,
          month,
          day: 1,
          isoDate: `${String(year).padStart(4, '0')}-${mm}-01`,
          competenceLabel: `${mm}/${year}`,
        };
      }
    }
    const yMatch = trimmed.match(/^(\d{4})/);
    if (yMatch) {
      const year = Number(yMatch[1]);
      return {
        year,
        month: null,
        day: null,
        isoDate: `${String(year).padStart(4, '0')}-12-31`,
        competenceLabel: String(year),
      };
    }
  }
  return {
    year: DEFAULT_TAX_YEAR,
    month: null,
    day: null,
    isoDate: `${DEFAULT_TAX_YEAR}-12-31`,
    competenceLabel: String(DEFAULT_TAX_YEAR),
  };
}

/**
 * Resolve a tabela tributária exata por competência/data de referência
 * (ex.: `resolveTaxConfig('2025-02-01')` -> Jan–Abr/2025; `resolveTaxConfig('2025-06-01')` -> Mai–Dez/2025).
 *
 * Nunca faz fallback silencioso: quando a competência está fora das tabelas oficiais cadastradas,
 * retorna `status: 'unavailable-estimate'`, `isFallback: true` e `unavailableReason` descritivo
 * para que a interface e os consumidores exibam explicitamente o aviso de estimativa/indisponibilidade.
 */
export function resolveTaxConfig(yearOrDate?: number | string | Date): ResolvedTaxConfig {
  const parsed = parseReferenceCompetence(yearOrDate);

  // Busca correspondência exata de intervalo [effectiveFrom, effectiveTo]
  const exactMatch = TAX_COMPETENCE_CONFIGS.find(
    (cfg) => parsed.isoDate >= cfg.effectiveFrom && parsed.isoDate <= cfg.effectiveTo,
  );
  if (exactMatch) {
    return {
      config: exactMatch,
      competenceId: exactMatch.competenceId,
      effectivePeriodLabel: exactMatch.effectivePeriodLabel,
      requestedYear: parsed.year,
      requestedCompetence: parsed.competenceLabel,
      status: 'official',
      isFallback: false,
      unavailableReason: null,
    };
  }

  // Competência fora das vigências oficiais cadastradas: retornar status explícito de indisponibilidade/estimativa
  const earliest = TAX_COMPETENCE_CONFIGS[0];
  const latest = TAX_COMPETENCE_CONFIGS[TAX_COMPETENCE_CONFIGS.length - 1];
  const isBefore = parsed.isoDate < earliest.effectiveFrom;
  const fallbackConfig = isBefore ? earliest : latest;

  return {
    config: fallbackConfig,
    competenceId: fallbackConfig.competenceId,
    effectivePeriodLabel: fallbackConfig.effectivePeriodLabel,
    requestedYear: parsed.year,
    requestedCompetence: parsed.competenceLabel,
    status: 'unavailable-estimate',
    isFallback: true,
    unavailableReason: isBefore
      ? `Tabela histórica oficial para ${parsed.competenceLabel} não cadastrada. Resultado exibido como estimativa usando a vigência mais próxima (${fallbackConfig.effectivePeriodLabel}).`
      : `Tabela oficial para ${parsed.competenceLabel} ainda não publicada/cadastrada. Resultado exibido como estimativa usando a última vigência oficial (${fallbackConfig.effectivePeriodLabel}).`,
  };
}

/** Alias retrocompatível — delega integralmente a `resolveTaxConfig`. */
export function resolveTaxYearConfig(yearOrDate?: number | string | Date): ResolvedTaxConfig {
  return resolveTaxConfig(yearOrDate);
}

export function getTaxYearConfig(yearOrDate?: number | string | Date): TaxYearConfig {
  return resolveTaxConfig(yearOrDate).config;
}
