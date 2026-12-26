import { formatBRL } from './extrato/cleaner';

/**
 * Fallback de formatação compacta (`mi`, `bi`, `tri`) usado pelo componente
 * `<OverflowSafeBRL />` **somente quando o valor completo sofre overflow real**
 * no container. Não deve ser usado diretamente para abreviar valores que cabem na tela.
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
