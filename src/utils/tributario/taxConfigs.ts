/**
 * Configurações tributárias e trabalhistas versionadas por ano de vigência.
 *
 * Permite:
 * 1. Atualizar a virada de ano (ex.: 2027) adicionando apenas um novo objeto em `TAX_CONFIGS`.
 * 2. Calcular rescisões e salários históricos usando automaticamente a tabela vigente na data.
 * 3. Sinalizar claramente quando uma data futura ainda não possui portaria oficial publicada.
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

export const TAX_CONFIG_2025: TaxYearConfig = {
  year: 2025,
  status: 'official',
  inssLegalReference: 'Portaria Interministerial MPS/MF nº 6, de 10/01/2025',
  irrfLegalReference: 'MP nº 1.294/2025 (tabela mensal vigente a partir de maio/2025)',
  minimumWage: 1518.0,
  inssCeiling: 8157.41,
  inssMaxContribution: 951.63,
  inssBrackets: [
    { upTo: 1518.0, rate: 0.075, rateBps: 750, label: 'Até R$ 1.518,00' },
    { upTo: 2793.88, rate: 0.09, rateBps: 900, label: 'De R$ 1.518,01 a R$ 2.793,88' },
    { upTo: 4190.83, rate: 0.12, rateBps: 1200, label: 'De R$ 2.793,89 a R$ 4.190,83' },
    { upTo: 8157.41, rate: 0.14, rateBps: 1400, label: 'De R$ 4.190,84 a R$ 8.157,41' },
  ],
  irrfBrackets: [
    { upTo: 2428.8, rate: 0, rateBps: 0, deduction: 0 },
    { upTo: 2826.65, rate: 0.075, rateBps: 750, deduction: 182.16 },
    { upTo: 3751.05, rate: 0.15, rateBps: 1500, deduction: 394.16 },
    { upTo: 4664.68, rate: 0.225, rateBps: 2250, deduction: 675.49 },
    { upTo: Infinity, rate: 0.275, rateBps: 2750, deduction: 908.73 },
  ],
  dependentDeduction: 189.59,
  simplifiedDeduction: 607.2,
  irrfReduction: null,
  dividendIrrf: null,
  lucroPresumidoCppRate: 0.2,
  meiServicesDas: 80.9, // 5% de R$ 1.518,00 (R$ 75,90) + R$ 5,00 ISS
  meiAnnualLimit: 81_000,
  simplesAnnualLimit: 4_800_000,
  seguroDesemprego: {
    minWage: 1518.0,
    bracket1Max: 2138.76,
    bracket1Rate: 0.8,
    bracket2Max: 3564.96,
    bracket2Base: 1711.01,
    bracket2Rate: 0.5,
    ceiling: 2424.11,
    effectiveFrom: '11/01/2025',
  },
};

export const TAX_CONFIG_2026: TaxYearConfig = {
  year: 2026,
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

export const TAX_CONFIGS: Record<SupportedTaxYear, TaxYearConfig> = {
  2025: TAX_CONFIG_2025,
  2026: TAX_CONFIG_2026,
};

export const AVAILABLE_TAX_YEARS: SupportedTaxYear[] = [2025, 2026];

export interface ResolvedTaxYear {
  config: TaxYearConfig;
  requestedYear: number;
  isFallback: boolean;
}

function extractYear(yearOrDate?: number | string | Date): number {
  if (typeof yearOrDate === 'number' && Number.isFinite(yearOrDate)) {
    return Math.trunc(yearOrDate);
  }
  if (yearOrDate instanceof Date && !Number.isNaN(yearOrDate.getTime())) {
    return yearOrDate.getUTCFullYear();
  }
  if (typeof yearOrDate === 'string') {
    const match = yearOrDate.match(/^(\d{4})/);
    if (match) return Number(match[1]);
  }
  return DEFAULT_TAX_YEAR;
}

/**
 * Seleciona a tabela tributária correspondente ao ano ou data de referência (YYYY-MM-DD / Date).
 * Se o ano pedido ainda não estiver cadastrado (ex.: 2024 ou 2027), faz fallback seguro para a
 * tabela mais próxima disponível e sinaliza `isFallback: true`.
 */
export function resolveTaxYearConfig(yearOrDate?: number | string | Date): ResolvedTaxYear {
  const requestedYear = extractYear(yearOrDate);

  if (requestedYear in TAX_CONFIGS) {
    return {
      config: TAX_CONFIGS[requestedYear as SupportedTaxYear],
      requestedYear,
      isFallback: false,
    };
  }

  const minYear = AVAILABLE_TAX_YEARS[0];
  const maxYear = AVAILABLE_TAX_YEARS[AVAILABLE_TAX_YEARS.length - 1];

  if (requestedYear < minYear) {
    return {
      config: TAX_CONFIGS[minYear],
      requestedYear,
      isFallback: true,
    };
  }

  return {
    config: TAX_CONFIGS[maxYear],
    requestedYear,
    isFallback: true,
  };
}

export function getTaxYearConfig(yearOrDate?: number | string | Date): TaxYearConfig {
  return resolveTaxYearConfig(yearOrDate).config;
}
