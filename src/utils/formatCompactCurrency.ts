import { formatBRL } from './extrato/cleaner';

/**
 * Formata valores monetários grandes de forma compacta para KPI cards
 * (ex.: R$ 50,0 mi, R$ 1,2 bi) a partir de R$ 1.000.000, evitando overflow
 * horizontal em cards estreitos e telas mobile. O valor completo deve ser
 * preservado em `title` e/ou texto `sr-only`.
 */
export function formatCompactBRL(value: number, threshold = 1_000_000): string {
  if (!Number.isFinite(value)) return 'R$ 0,00';
  const abs = Math.abs(value);
  if (abs < threshold) {
    return formatBRL(value);
  }
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000_000) {
    return `${sign}R$ ${(abs / 1_000_000_000_000).toFixed(1).replace('.', ',')} tri`;
  }
  if (abs >= 1_000_000_000) {
    return `${sign}R$ ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')} bi`;
  }
  return `${sign}R$ ${(abs / 1_000_000).toFixed(1).replace('.', ',')} mi`;
}
