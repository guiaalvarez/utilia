/**
 * Motor de aritmética monetária em centavos inteiros.
 *
 * Motivação: em JavaScript, `number` usa ponto flutuante binário IEEE-754
 * (ex.: `0.1 + 0.2 === 0.30000000000000004` e `121.575 * 100 === 12157.499999999998`).
 * Centralizar conversões para centavos inteiros e definir explicitamente onde
 * ocorre arredondamento vs. truncamento elimina deriva silenciosa entre faixas.
 *
 * Regras adotadas nos cálculos fiscais brasileiros:
 * - Valores monetários finais e parcelas: arredondamento comercial meio-para-fora (`roundCurrency`).
 * - Contribuição progressiva de INSS (eSocial / IN RFB nº 2.110/2022): cálculo
 *   exato por faixa em escala inteira (centavos × pontos-base) somado antes do
 *   truncamento final em 2 casas decimais (`truncateScaledCents`).
 */

/**
 * Converte um valor em reais para centavos inteiros com tolerância para ruído IEEE-754.
 */
export function toCents(reais: number): number {
  if (!Number.isFinite(reais) || reais === 0) return 0;
  const sign = reais < 0 ? -1 : 1;
  return sign * Math.round((Math.abs(reais) + Number.EPSILON * 100) * 100);
}

/**
 * Converte centavos inteiros para reais com exatamente 2 casas decimais.
 */
export function fromCents(cents: number): number {
  if (!Number.isFinite(cents) || cents === 0) return 0;
  return Math.trunc(cents) / 100;
}

/**
 * Arredonda um valor em reais para 2 casas decimais (arredondamento meio-para-fora
 * seguro contra imprecisão de ponto flutuante como `1.005`).
 */
export function roundCurrency(value: number): number {
  return fromCents(toCents(value));
}

/**
 * Trunca um valor em reais para 2 casas decimais (descarta milésimos de real),
 * seguindo o critério oficial do eSocial/INSS para contribuição previdenciária.
 */
export function truncateCurrency(value: number): number {
  if (!Number.isFinite(value) || value === 0) return 0;
  const sign = value < 0 ? -1 : 1;
  // Tolerância mínima (1e-9) evita que representações como 113.84999999999999 sejam truncadas para 113.84
  const absScaled = Math.abs(value) * 100 + 1e-9;
  return (sign * Math.floor(absScaled)) / 100;
}

/**
 * Soma múltiplos valores monetários em centavos inteiros sem erro de ponto flutuante.
 */
export function sumCurrency(...values: number[]): number {
  let totalCents = 0;
  for (const v of values) {
    totalCents += toCents(v);
  }
  return fromCents(totalCents);
}

/**
 * Subtrai valores monetários em centavos inteiros: `a - b`.
 */
export function subCurrency(a: number, b: number): number {
  return fromCents(toCents(a) - toCents(b));
}

/**
 * Multiplica um valor monetário por uma taxa decimal (ex.: 0.08 para 8%)
 * e arredonda para 2 casas decimais.
 */
export function mulCurrency(value: number, factor: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(factor)) return 0;
  return roundCurrency((toCents(value) * factor) / 100);
}

/**
 * Calcula produto exato em inteiros `cents * rateBps` onde `rateBps` está em
 * pontos-base de 1/10.000 (ex.: 7,5% = 750, 9% = 900, 12% = 1200, 14% = 1400).
 * Retorna o valor em 1/10.000 de centavo, permitindo somar todas as faixas sem
 * arredondamento intermediário.
 */
export function mulCentsByBpsExact(baseCents: number, rateBps: number): number {
  return Math.trunc(baseCents) * Math.trunc(rateBps);
}

/**
 * Converte soma exata de `mulCentsByBpsExact` para reais com truncamento em 2 casas
 * decimais (padrão oficial eSocial / INSS).
 */
export function truncateBpsScaledToReais(scaledValue: number): number {
  if (!Number.isFinite(scaledValue) || scaledValue === 0) return 0;
  return fromCents(Math.trunc(scaledValue / 10_000));
}

/**
 * Converte soma exata de `mulCentsByBpsExact` para reais com arredondamento em 2 casas.
 */
export function roundBpsScaledToReais(scaledValue: number): number {
  if (!Number.isFinite(scaledValue) || scaledValue === 0) return 0;
  return fromCents(Math.round(scaledValue / 10_000));
}

/**
 * Calcula razão percentual (0–100) com 2 casas decimais.
 */
export function percentOf(part: number, total: number): number {
  const totalCents = toCents(total);
  if (totalCents <= 0) return 0;
  return roundCurrency((toCents(part) / totalCents) * 100);
}
