import { escapeCsvTextCell } from '../csvSafe';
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
) {
  const includeCancelled = options?.includeCancelled ?? false;
  const activeInvoices = filterValidNfeInvoices(invoices, includeCancelled);
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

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

  const wsNotas = XLSX.utils.json_to_sheet(notaRows);
  wsNotas['!cols'] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 7 },
    { wch: 12 },
    { wch: 12 },
    { wch: 32 },
    { wch: 19 },
    { wch: 8 },
    { wch: 28 },
    { wch: 19 },
    { wch: 24 },
    { wch: 15 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 10 },
    { wch: 46 },
  ];

  if (notaRows.length > 0) {
    wsNotas['!autofilter'] = { ref: `A1:W${notaRows.length + 1}` };
    const moneyCols = ['L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U'];
    for (let r = 2; r <= notaRows.length + 1; r++) {
      for (const col of moneyCols) {
        const ref = `${col}${r}`;
        if (wsNotas[ref]) {
          wsNotas[ref].t = 'n';
          wsNotas[ref].z = 'R$ #,##0.00';
        }
      }
    }
  }
  XLSX.utils.book_append_sheet(wb, wsNotas, 'Notas Fiscais');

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

  const wsItens = XLSX.utils.json_to_sheet(itemRows);
  wsItens['!cols'] = [
    { wch: 13 },
    { wch: 10 },
    { wch: 28 },
    { wch: 6 },
    { wch: 14 },
    { wch: 42 },
    { wch: 11 },
    { wch: 8 },
    { wch: 10 },
    { wch: 8 },
    { wch: 12 },
    { wch: 15 },
    { wch: 12 },
    { wch: 15 },
    { wch: 12 },
    { wch: 12 },
    { wch: 46 },
  ];

  if (itemRows.length > 0) {
    wsItens['!autofilter'] = { ref: `A1:Q${itemRows.length + 1}` };
    for (let r = 2; r <= itemRows.length + 1; r++) {
      for (const col of ['L', 'M', 'N', 'O', 'P']) {
        const ref = `${col}${r}`;
        if (wsItens[ref]) {
          wsItens[ref].t = 'n';
          wsItens[ref].z = 'R$ #,##0.00';
        }
      }
    }
  }
  XLSX.utils.book_append_sheet(wb, wsItens, 'Itens das Notas');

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

  const wsSuppliers = XLSX.utils.json_to_sheet(supplierRows);
  wsSuppliers['!cols'] = [
    { wch: 34 },
    { wch: 19 },
    { wch: 6 },
    { wch: 11 },
    { wch: 11 },
    { wch: 16 },
    { wch: 17 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
  ];
  if (supplierRows.length > 0) {
    wsSuppliers['!autofilter'] = { ref: `A1:J${supplierRows.length + 1}` };
    for (let r = 2; r <= supplierRows.length + 1; r++) {
      for (const col of ['F', 'G', 'H', 'I', 'J']) {
        const ref = `${col}${r}`;
        if (wsSuppliers[ref]) {
          wsSuppliers[ref].t = 'n';
          wsSuppliers[ref].z = 'R$ #,##0.00';
        }
      }
    }
  }
  XLSX.utils.book_append_sheet(wb, wsSuppliers, 'Por Fornecedor');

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

  const wsCfop = XLSX.utils.json_to_sheet(cfopRows);
  wsCfop['!cols'] = [
    { wch: 9 },
    { wch: 44 },
    { wch: 11 },
    { wch: 11 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
  ];
  if (cfopRows.length > 0) {
    wsCfop['!autofilter'] = { ref: `A1:I${cfopRows.length + 1}` };
    for (let r = 2; r <= cfopRows.length + 1; r++) {
      for (const col of ['E', 'F', 'G', 'H', 'I']) {
        const ref = `${col}${r}`;
        if (wsCfop[ref]) {
          wsCfop[ref].t = 'n';
          wsCfop[ref].z = 'R$ #,##0.00';
        }
      }
    }
  }
  XLSX.utils.book_append_sheet(wb, wsCfop, 'Por CFOP');

  // Aba 5: Consolidação Mensal + Aba 6: Auditoria Fiscal (audita o lote completo, consolida apenas válidas por padrão)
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
  const wsMonthly = XLSX.utils.json_to_sheet(monthlyRows);
  wsMonthly['!cols'] = [
    { wch: 12 },
    { wch: 11 },
    { wch: 11 },
    { wch: 16 },
    { wch: 17 },
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
  ];
  if (monthlyRows.length > 0) {
    for (let r = 2; r <= monthlyRows.length + 1; r++) {
      for (const col of ['D', 'E', 'F', 'G', 'H']) {
        const ref = `${col}${r}`;
        if (wsMonthly[ref]) {
          wsMonthly[ref].t = 'n';
          wsMonthly[ref].z = 'R$ #,##0.00';
        }
      }
    }
  }
  XLSX.utils.book_append_sheet(wb, wsMonthly, 'Resumo Mensal');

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
  const wsAudit = XLSX.utils.json_to_sheet(auditRows);
  wsAudit['!cols'] = [{ wch: 12 }, { wch: 24 }, { wch: 12 }, { wch: 30 }, { wch: 64 }];
  XLSX.utils.book_append_sheet(wb, wsAudit, 'Auditoria Fiscal');

  return { XLSX, wb };
}

export async function exportNfeToExcel(
  invoices: NfeInvoice[],
  options?: { includeCancelled?: boolean },
): Promise<void> {
  const { XLSX, wb } = await buildNfeExcelWorkbook(invoices, options);
  XLSX.writeFile(wb, buildFilename('xlsx'));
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
