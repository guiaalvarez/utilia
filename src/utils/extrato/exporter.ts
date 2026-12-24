import { CategoryName, Transaction } from '../../types/transaction';
import { escapeCsvTextCell } from '../csvSafe';
import {
  buildXlsxBuffer,
  downloadXlsxBuffer,
  objectsToXlsxSheet,
  XlsxSheetSpec,
} from '../xlsxWriter';

function buildExportFilename(ext: 'xlsx' | 'csv'): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `LimpaExtrato_${yyyy}-${mm}-${dd}.${ext}`;
}

/**
 * Exports transactions into a formatted Excel (.xlsx) workbook with:
 * - Sheet 1 ("Extrato Limpo"): standardized columns, currency number formatting, autofilter and column widths.
 * - Sheet 2 ("Resumo"): financial totals and category breakdown.
 */
export async function exportToExcel(transactions: Transaction[]): Promise<void> {
  const rows = transactions.map((t) => ({
    Data: t.date,
    Descrição: t.description,
    Valor: t.amount,
    Tipo: t.type,
    Categoria: t.category,
    Origem: t.bankName ? `${t.bankName} (${t.sourceFile})` : t.sourceFile,
  }));

  const extratoSheet = objectsToXlsxSheet('Extrato Limpo', rows, {
    columns: [13, 46, 16, 11, 22, 28],
    columnFormats: { Valor: 'currency' },
    autoFilter: rows.length > 0,
  });

  const totalEntradas = transactions
    .filter((t) => t.type === 'Entrada')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalSaidas = transactions
    .filter((t) => t.type === 'Saída')
    .reduce((acc, t) => acc + t.amount, 0);
  const saldo = totalEntradas + totalSaidas;

  const byCategory = new Map<CategoryName, { count: number; total: number }>();
  for (const t of transactions) {
    const prev = byCategory.get(t.category) ?? { count: 0, total: 0 };
    byCategory.set(t.category, {
      count: prev.count + 1,
      total: Math.round((prev.total + t.amount) * 100) / 100,
    });
  }

  const summarySheet: XlsxSheetSpec = {
    name: 'Resumo',
    columns: [26, 18, 18],
    rows: [
      [
        { value: 'Resumo Financeiro', bold: true },
        { value: 'Valor', bold: true },
      ],
      ['Total de Entradas', { value: Math.round(totalEntradas * 100) / 100, format: 'currency' }],
      ['Total de Saídas', { value: Math.round(totalSaidas * 100) / 100, format: 'currency' }],
      ['Saldo do Período', { value: Math.round(saldo * 100) / 100, format: 'currency' }],
      ['Total de Lançamentos', transactions.length],
      [],
      [
        { value: 'Categoria', bold: true },
        { value: 'Qtd. Lançamentos', bold: true },
        { value: 'Total', bold: true },
      ],
      ...Array.from(byCategory.entries())
        .sort((a, b) => a[1].total - b[1].total)
        .map(([cat, stats]) => [
          cat,
          stats.count,
          { value: stats.total, format: 'currency' as const },
        ]),
    ],
  };

  const buffer = buildXlsxBuffer([extratoSheet, summarySheet]);
  downloadXlsxBuffer(buffer, buildExportFilename('xlsx'));
}

/**
 * Exports transactions as UTF-8 with BOM CSV using semicolon (;) separator
 * and Brazilian decimal comma so it opens natively in Excel in Brazil.
 */
export function exportToCsv(transactions: Transaction[]): void {
  const header = ['Data', 'Descrição', 'Valor', 'Tipo', 'Categoria', 'Origem'];
  const lines = [header.join(';')];

  for (const t of transactions) {
    const formattedValue = t.amount.toFixed(2).replace('.', ',');
    const origin = t.bankName ? `${t.bankName} (${t.sourceFile})` : t.sourceFile;
    const row = [
      t.date,
      escapeCsvTextCell(t.description),
      formattedValue,
      t.type,
      escapeCsvTextCell(t.category),
      escapeCsvTextCell(origin),
    ];
    lines.push(row.join(';'));
  }

  // UTF-8 BOM (\uFEFF) ensures Brazilian Excel preserves accents (ç, ã, é, í, ó)
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = buildExportFilename('csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
