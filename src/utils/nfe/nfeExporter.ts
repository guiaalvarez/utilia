import { escapeCsvTextCell } from '../csvSafe';
import {
  buildXlsxBuffer,
  downloadXlsxBuffer,
  objectsToXlsxSheet,
  XlsxSheetSpec,
} from '../xlsxWriter';
import { analyzeNfeBatch, filterValidNfeInvoices } from './nfeAnalyzer';
import { NfeInvoice } from './nfeParser';

export interface SupplierSummaryRow {
  emitenteNome: string;
  emitenteCnpj: string;
  emitenteUf: string;
  qtdNotas: number;
  qtdItens: number;
  valorProdutos: number;
  valorTributosLegados: number;
  valorCbs: number;
  valorIbs: number;
  valorTotal: number;
}

export interface CfopSummaryRow {
  cfop: string;
  descricaoCfop: string;
  qtdItens: number;
  qtdNotas: number;
  valorProdutos: number;
  valorDesconto: number;
  valorLiquido: number;
  valorCbs: number;
  valorIbs: number;
}

const KNOWN_CFOP_DESCRIPTIONS: Record<string, string> = {
  '1101': 'Compra p/ industrialização (estadual)',
  '1102': 'Compra p/ comercialização (estadual)',
  '1202': 'Devolução de venda de mercadoria (estadual)',
  '1403': 'Compra p/ comercialização com ST (estadual)',
  '1556': 'Compra de material p/ uso ou consumo (estadual)',
  '2101': 'Compra p/ industrialização (interestadual)',
  '2102': 'Compra p/ comercialização (interestadual)',
  '2403': 'Compra p/ comercialização com ST (interestadual)',
  '2556': 'Compra de material p/ uso ou consumo (interestadual)',
  '5101': 'Venda de produção do estabelecimento (estadual)',
  '5102': 'Venda de mercadoria adquirida (estadual)',
  '5117': 'Venda de mercadoria em entrega futura (estadual)',
  '5202': 'Devolução de compra p/ comercialização (estadual)',
  '5401': 'Venda de produção com ST (estadual)',
  '5403': 'Venda de mercadoria com ST (estadual)',
  '5405': 'Venda de mercadoria c/ ICMS cobrado por ST (estadual)',
  '5910': 'Remessa em bonificação, doação ou brinde (estadual)',
  '5929': 'Lançamento efetuado em decorrência de cupom/NFC-e',
  '5949': 'Outra saída de mercadoria não especificada (estadual)',
  '6101': 'Venda de produção do estabelecimento (interestadual)',
  '6102': 'Venda de mercadoria adquirida (interestadual)',
  '6108': 'Venda de mercadoria a não contribuinte (interestadual)',
  '6202': 'Devolução de compra p/ comercialização (interestadual)',
  '6403': 'Venda de mercadoria com ST (interestadual)',
  '6404': 'Venda de mercadoria sujeita a ST (interestadual)',
  '6910': 'Remessa em bonificação, doação ou brinde (interestadual)',
  '6949': 'Outra saída de mercadoria não especificada (interestadual)',
};

export function describeCfop(cfop: string): string {
  const clean = cfop.replace(/\D/g, '');
  if (KNOWN_CFOP_DESCRIPTIONS[clean]) return KNOWN_CFOP_DESCRIPTIONS[clean];
  if (!clean) return 'CFOP não informado';
  const first = clean[0];
  if (first === '1') return 'Entrada estadual';
  if (first === '2') return 'Entrada interestadual';
  if (first === '3') return 'Entrada do exterior (importação)';
  if (first === '5') return 'Saída estadual';
  if (first === '6') return 'Saída interestadual';
  if (first === '7') return 'Saída para o exterior (exportação)';
  return `Operação CFOP ${clean}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function aggregateNfeBySupplier(
  invoices: NfeInvoice[],
  includeCancelled = false,
): SupplierSummaryRow[] {
  const activeInvoices = filterValidNfeInvoices(invoices, includeCancelled);
  const map = new Map<string, SupplierSummaryRow>();

  for (const inv of activeInvoices) {
    const key = inv.emitenteCnpj || inv.emitenteNome;
    const existing = map.get(key);
    const legados = inv.valorIcms + inv.valorIcmsSt + inv.valorIpi + inv.valorPis + inv.valorCofins;

    if (existing) {
      existing.qtdNotas += 1;
      existing.qtdItens += inv.itens.length;
      existing.valorProdutos = round2(existing.valorProdutos + inv.valorProdutos);
      existing.valorTributosLegados = round2(existing.valorTributosLegados + legados);
      existing.valorCbs = round2(existing.valorCbs + inv.valorCbs);
      existing.valorIbs = round2(existing.valorIbs + inv.valorIbs);
      existing.valorTotal = round2(existing.valorTotal + inv.valorTotal);
    } else {
      map.set(key, {
        emitenteNome: inv.emitenteNome,
        emitenteCnpj: inv.emitenteCnpj || '—',
        emitenteUf: inv.emitenteUf || '—',
        qtdNotas: 1,
        qtdItens: inv.itens.length,
        valorProdutos: round2(inv.valorProdutos),
        valorTributosLegados: round2(legados),
        valorCbs: round2(inv.valorCbs),
        valorIbs: round2(inv.valorIbs),
        valorTotal: round2(inv.valorTotal),
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.valorTotal - a.valorTotal);
}

export function aggregateNfeByCfop(
  invoices: NfeInvoice[],
  includeCancelled = false,
): CfopSummaryRow[] {
  const activeInvoices = filterValidNfeInvoices(invoices, includeCancelled);
  const map = new Map<string, CfopSummaryRow & { _noteKeys: Set<string> }>();

  for (const inv of activeInvoices) {
    const noteId = inv.chaveAcesso !== 'Não informada' ? inv.chaveAcesso : inv.id;
    for (const item of inv.itens) {
      const cfop = item.cfop.trim() || '—';
      const existing = map.get(cfop);
      const liquido = item.valorTotal - item.valorDesconto;

      if (existing) {
        existing.qtdItens += 1;
        existing._noteKeys.add(noteId);
        existing.qtdNotas = existing._noteKeys.size;
        existing.valorProdutos = round2(existing.valorProdutos + item.valorTotal);
        existing.valorDesconto = round2(existing.valorDesconto + item.valorDesconto);
        existing.valorLiquido = round2(existing.valorLiquido + liquido);
        existing.valorCbs = round2(existing.valorCbs + item.valorCbs);
        existing.valorIbs = round2(existing.valorIbs + item.valorIbs);
      } else {
        map.set(cfop, {
          cfop,
          descricaoCfop: describeCfop(cfop),
          qtdItens: 1,
          qtdNotas: 1,
          valorProdutos: round2(item.valorTotal),
          valorDesconto: round2(item.valorDesconto),
          valorLiquido: round2(liquido),
          valorCbs: round2(item.valorCbs),
          valorIbs: round2(item.valorIbs),
          _noteKeys: new Set([noteId]),
        });
      }
    }
  }

  return Array.from(map.values())
    .map(({ _noteKeys: _, ...row }) => row)
    .sort((a, b) => b.valorLiquido - a.valorLiquido);
}

function buildFilename(ext: 'xlsx' | 'csv'): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `Utilia_NFe_${yyyy}-${mm}-${dd}.${ext}`;
}

export async function buildNfeExcelWorkbook(
  invoices: NfeInvoice[],
  options?: { includeCancelled?: boolean },
): Promise<{ buffer: Uint8Array; sheetNames: string[] }> {
  const includeCancelled = options?.includeCancelled ?? false;
  const activeInvoices = filterValidNfeInvoices(invoices, includeCancelled);

  // Aba 1: Notas Fiscais (exclui canceladas/denegadas por padrão)
  const notaRows = activeInvoices.map((n) => ({
    Data: n.dataEmissao,
    Número: n.numero,
    Série: n.serie,
    Modelo: n.modelo,
    Status: n.statusLabel,
    Emitente: n.emitenteNome,
    'CNPJ Emitente': n.emitenteCnpj,
    'UF Emit.': n.emitenteUf,
    Destinatário: n.destinatarioNome,
    'CNPJ/CPF Dest.': n.destinatarioDoc,
    'Natureza Operação': n.naturezaOperacao,
    'Valor Produtos': n.valorProdutos,
    Desconto: n.valorDesconto,
    Frete: n.valorFrete,
    ICMS: n.valorIcms,
    IPI: n.valorIpi,
    PIS: n.valorPis,
    COFINS: n.valorCofins,
    'CBS (Reforma)': n.valorCbs,
    'IBS (Reforma)': n.valorIbs,
    'Valor Total NF': n.valorTotal,
    'Qtd. Itens': n.itens.length,
    'Chave de Acesso': n.chaveAcesso,
  }));

  const sheetNotas = objectsToXlsxSheet('Notas Fiscais', notaRows, {
    columns: [12, 10, 7, 12, 12, 32, 19, 8, 28, 19, 24, 15, 12, 12, 12, 12, 12, 12, 14, 14, 16, 10, 46],
    columnFormats: {
      'Valor Produtos': 'currency_positive',
      Desconto: 'currency_positive',
      Frete: 'currency_positive',
      ICMS: 'currency_positive',
      IPI: 'currency_positive',
      PIS: 'currency_positive',
      COFINS: 'currency_positive',
      'CBS (Reforma)': 'currency_positive',
      'IBS (Reforma)': 'currency_positive',
      'Valor Total NF': 'currency_positive',
    },
  });

  // Aba 2: Itens Detalhados
  const allItems = activeInvoices.flatMap((n) => n.itens);
  const itemRows = allItems.map((it) => ({
    'Data Emissão': it.dataEmissao,
    'Nº NF': it.nfeNumero,
    Emitente: it.emitenteNome,
    Item: it.itemNumero,
    Código: it.codigo,
    Descrição: it.descricao,
    NCM: it.ncm,
    CFOP: it.cfop,
    'CST/CSOSN': it.cst,
    Unidade: it.unidade,
    Quantidade: it.quantidade,
    'Valor Unitário': it.valorUnitario,
    Desconto: it.valorDesconto,
    'Valor Total': it.valorTotal,
    'CBS Item': it.valorCbs,
    'IBS Item': it.valorIbs,
    'Chave de Acesso': it.nfeChave,
  }));

  const sheetItens = objectsToXlsxSheet('Itens das Notas', itemRows, {
    columns: [13, 10, 28, 6, 14, 42, 11, 8, 10, 8, 12, 15, 12, 15, 12, 12, 46],
    columnFormats: {
      'Valor Unitário': 'currency_positive',
      Desconto: 'currency_positive',
      'Valor Total': 'currency_positive',
      'CBS Item': 'currency_positive',
      'IBS Item': 'currency_positive',
    },
  });

  // Aba 3: Resumo por Fornecedor / Emitente
  const supplierSummary = aggregateNfeBySupplier(activeInvoices, includeCancelled);
  const supplierRows = supplierSummary.map((s) => ({
    Emitente: s.emitenteNome,
    CNPJ: s.emitenteCnpj,
    UF: s.emitenteUf,
    'Qtd. Notas': s.qtdNotas,
    'Qtd. Itens': s.qtdItens,
    'Valor Produtos': s.valorProdutos,
    'Tributos Legados': s.valorTributosLegados,
    'CBS (Reforma)': s.valorCbs,
    'IBS (Reforma)': s.valorIbs,
    'Total NF': s.valorTotal,
  }));

  const sheetSuppliers = objectsToXlsxSheet('Por Fornecedor', supplierRows, {
    columns: [34, 19, 6, 11, 11, 16, 17, 14, 14, 16],
    columnFormats: {
      'Valor Produtos': 'currency_positive',
      'Tributos Legados': 'currency_positive',
      'CBS (Reforma)': 'currency_positive',
      'IBS (Reforma)': 'currency_positive',
      'Total NF': 'currency_positive',
    },
  });

  // Aba 4: Resumo por CFOP
  const cfopSummary = aggregateNfeByCfop(activeInvoices, includeCancelled);
  const cfopRows = cfopSummary.map((c) => ({
    CFOP: c.cfop,
    'Descrição / Natureza': c.descricaoCfop,
    'Qtd. Notas': c.qtdNotas,
    'Qtd. Itens': c.qtdItens,
    'Valor Bruto': c.valorProdutos,
    Descontos: c.valorDesconto,
    'Valor Líquido': c.valorLiquido,
    'CBS (Reforma)': c.valorCbs,
    'IBS (Reforma)': c.valorIbs,
  }));

  const sheetCfop = objectsToXlsxSheet('Por CFOP', cfopRows, {
    columns: [9, 44, 11, 11, 16, 14, 16, 14, 14],
    columnFormats: {
      'Valor Bruto': 'currency_positive',
      Descontos: 'currency_positive',
      'Valor Líquido': 'currency_positive',
      'CBS (Reforma)': 'currency_positive',
      'IBS (Reforma)': 'currency_positive',
    },
  });

  // Aba 5: Consolidação Mensal + Aba 6: Auditoria Fiscal
  const analysis = analyzeNfeBatch(invoices, { includeCancelledInSummary: includeCancelled });
  const monthlyRows = analysis.monthlySummary.map((m) => ({
    Mês: m.label,
    'Qtd. Notas': m.qtdNotas,
    'Qtd. Itens': m.qtdItens,
    'Valor Produtos': m.valorProdutos,
    'Tributos Legados': m.valorTributosLegados,
    'CBS (Reforma)': m.valorCbs,
    'IBS (Reforma)': m.valorIbs,
    'Total NF': m.valorTotal,
  }));
  const sheetMonthly = objectsToXlsxSheet('Resumo Mensal', monthlyRows, {
    columns: [12, 11, 11, 16, 17, 14, 14, 16],
    columnFormats: {
      'Valor Produtos': 'currency_positive',
      'Tributos Legados': 'currency_positive',
      'CBS (Reforma)': 'currency_positive',
      'IBS (Reforma)': 'currency_positive',
      'Total NF': 'currency_positive',
    },
    autoFilter: false,
  });

  const auditRows =
    analysis.issues.length > 0
      ? analysis.issues.map((a) => ({
          Severidade: a.severity.toUpperCase(),
          Categoria: a.category,
          'Nº NF': a.nfeNumero,
          Emitente: a.emitenteNome,
          Detalhe: a.message,
        }))
      : [
          {
            Severidade: 'OK',
            Categoria: 'Auditoria Fiscal',
            'Nº NF': '—',
            Emitente: '—',
            Detalhe: 'Nenhuma inconsistência detectada nas notas analisadas.',
          },
        ];
  const sheetAudit = objectsToXlsxSheet('Auditoria Fiscal', auditRows, {
    columns: [12, 24, 12, 30, 64],
    autoFilter: false,
  });

  const sheets: XlsxSheetSpec[] = [
    sheetNotas,
    sheetItens,
    sheetSuppliers,
    sheetCfop,
    sheetMonthly,
    sheetAudit,
  ];
  const buffer = buildXlsxBuffer(sheets);
  return { buffer, sheetNames: sheets.map((s) => s.name) };
}

export async function exportNfeToExcel(
  invoices: NfeInvoice[],
  options?: { includeCancelled?: boolean },
): Promise<void> {
  const { buffer } = await buildNfeExcelWorkbook(invoices, options);
  downloadXlsxBuffer(buffer, buildFilename('xlsx'));
}

export function exportNfeToCsv(
  invoices: NfeInvoice[],
  options?: { includeCancelled?: boolean },
): void {
  const activeInvoices = filterValidNfeInvoices(invoices, options?.includeCancelled ?? false);
  const header = [
    'Data',
    'Número',
    'Série',
    'Modelo',
    'Status',
    'Emitente',
    'CNPJ Emitente',
    'Destinatário',
    'Valor Produtos',
    'ICMS',
    'IPI',
    'PIS',
    'COFINS',
    'CBS',
    'IBS',
    'Valor Total',
    'Chave de Acesso',
  ];
  const lines = [header.join(';')];
  for (const n of activeInvoices) {
    lines.push(
      [
        n.dataEmissao,
        escapeCsvTextCell(n.numero),
        escapeCsvTextCell(n.serie),
        escapeCsvTextCell(n.modelo),
        escapeCsvTextCell(n.statusLabel),
        escapeCsvTextCell(n.emitenteNome),
        escapeCsvTextCell(n.emitenteCnpj),
        escapeCsvTextCell(n.destinatarioNome),
        n.valorProdutos.toFixed(2).replace('.', ','),
        n.valorIcms.toFixed(2).replace('.', ','),
        n.valorIpi.toFixed(2).replace('.', ','),
        n.valorPis.toFixed(2).replace('.', ','),
        n.valorCofins.toFixed(2).replace('.', ','),
        n.valorCbs.toFixed(2).replace('.', ','),
        n.valorIbs.toFixed(2).replace('.', ','),
        n.valorTotal.toFixed(2).replace('.', ','),
        `="${n.chaveAcesso.replace(/\D/g, '')}"`,
      ].join(';'),
    );
  }
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = buildFilename('csv');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
