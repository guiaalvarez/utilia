import { escapeCsvTextCell } from '../csvSafe';
import { NfeInvoice } from './nfeParser';

function buildFilename(ext: 'xlsx' | 'csv'): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `Utilia_NFe_${yyyy}-${mm}-${dd}.${ext}`;
}

export async function exportNfeToExcel(invoices: NfeInvoice[]): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  // Aba 1: Notas Fiscais (Resumo)
  const notaRows = invoices.map((n) => ({
    Data: n.dataEmissao,
    Número: n.numero,
    Série: n.serie,
    Modelo: n.modelo,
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
    wsNotas['!autofilter'] = { ref: `A1:V${notaRows.length + 1}` };
    const moneyCols = ['K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T'];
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
  const allItems = invoices.flatMap((n) => n.itens);
  const itemRows = allItems.map((it) => ({
    'Data Emissão': it.dataEmissao,
    'Nº NF': it.nfeNumero,
    Emitente: it.emitenteNome,
    Item: it.itemNumero,
    Código: it.codigo,
    Descrição: it.descricao,
    NCM: it.ncm,
    CFOP: it.cfop,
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
    wsItens['!autofilter'] = { ref: `A1:P${itemRows.length + 1}` };
    for (let r = 2; r <= itemRows.length + 1; r++) {
      for (const col of ['K', 'L', 'M', 'N', 'O']) {
        const ref = `${col}${r}`;
        if (wsItens[ref]) {
          wsItens[ref].t = 'n';
          wsItens[ref].z = 'R$ #,##0.00';
        }
      }
    }
  }
  XLSX.utils.book_append_sheet(wb, wsItens, 'Itens das Notas');

  XLSX.writeFile(wb, buildFilename('xlsx'));
}

export function exportNfeToCsv(invoices: NfeInvoice[]): void {
  const header = [
    'Data',
    'Número',
    'Série',
    'Modelo',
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
  for (const n of invoices) {
    lines.push(
      [
        n.dataEmissao,
        escapeCsvTextCell(n.numero),
        escapeCsvTextCell(n.serie),
        escapeCsvTextCell(n.modelo),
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
