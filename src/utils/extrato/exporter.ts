import { CategoryName, Transaction } from '../../types/transaction';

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
 * - Sheet 2 ("Resumo por Categoria"): financial totals and category breakdown.
 */
export async function exportToExcel(transactions: Transaction[]): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  // Sheet 1: Extrato Limpo
  const rows = transactions.map((t) => ({
    Data: t.date,
    Descrição: t.description,
    Valor: t.amount,
    Tipo: t.type,
    Categoria: t.category,
    Origem: t.bankName ? `${t.bankName} (${t.sourceFile})` : t.sourceFile,
  }));

  const ws = XLSX.utils.json_to_sheet(rows);

  // Set column widths for clean readability in Excel
  ws['!cols'] = [
    { wch: 13 }, // Data
    { wch: 46 }, // Descrição
    { wch: 16 }, // Valor
    { wch: 11 }, // Tipo
    { wch: 22 }, // Categoria
    { wch: 28 }, // Origem
  ];

  // Enable Excel AutoFilter over the full range
  if (rows.length > 0) {
    ws['!autofilter'] = { ref: `A1:F${rows.length + 1}` };
  }

  // Apply BRL currency number format to column C (Valor)
  for (let i = 0; i < rows.length; i++) {
    const cellRef = `C${i + 2}`;
    if (ws[cellRef]) {
      ws[cellRef].t = 'n';
      ws[cellRef].z = 'R$ #,##0.00;[Red]-R$ #,##0.00';
    }
  }

  XLSX.utils.book_append_sheet(wb, ws, 'Extrato Limpo');

  // Sheet 2: Resumo Financeiro e Categorias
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

  const summaryRows: Array<(string | number)[]> = [
    ['Resumo Financeiro', 'Valor'],
    ['Total de Entradas', Math.round(totalEntradas * 100) / 100],
    ['Total de Saídas', Math.round(totalSaidas * 100) / 100],
    ['Saldo do Período', Math.round(saldo * 100) / 100],
    ['Total de Lançamentos', transactions.length],
    [],
    ['Categoria', 'Qtd. Lançamentos', 'Total'],
    ...Array.from(byCategory.entries())
      .sort((a, b) => a[1].total - b[1].total)
      .map(([cat, stats]) => [cat, stats.count, stats.total]),
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 26 }, { wch: 18 }, { wch: 18 }];

  // Format currency cells on summary sheet
  ['B2', 'B3', 'B4'].forEach((ref) => {
    if (wsSummary[ref]) {
      wsSummary[ref].t = 'n';
      wsSummary[ref].z = 'R$ #,##0.00;[Red]-R$ #,##0.00';
    }
  });
  for (let r = 8; r <= summaryRows.length; r++) {
    const ref = `C${r}`;
    if (wsSummary[ref]) {
      wsSummary[ref].t = 'n';
      wsSummary[ref].z = 'R$ #,##0.00;[Red]-R$ #,##0.00';
    }
  }

  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo');

  XLSX.writeFile(wb, buildExportFilename('xlsx'));
}

function escapeCsvCell(value: string): string {
  if (/[;"\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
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
      escapeCsvCell(t.description),
      formattedValue,
      t.type,
      escapeCsvCell(t.category),
      escapeCsvCell(origin),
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
