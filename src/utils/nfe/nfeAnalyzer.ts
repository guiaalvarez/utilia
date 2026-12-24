import { formatBRL } from '../extrato/cleaner';
import { NfeInvoice } from './nfeParser';

export interface NfeAuditIssue {
  id: string;
  severity: 'alta' | 'media' | 'info';
  category: string;
  nfeNumero: string;
  emitenteNome: string;
  message: string;
}

export interface NfeMonthlySummaryRow {
  ym: string;
  label: string;
  qtdNotas: number;
  qtdItens: number;
  valorProdutos: number;
  valorTributosLegados: number;
  valorCbs: number;
  valorIbs: number;
  valorTotal: number;
  deltaPercentVsPrev: number | null;
}

export interface NfeBatchAnalysis {
  issues: NfeAuditIssue[];
  monthlySummary: NfeMonthlySummaryRow[];
  cancelledCount: number;
  distinctCfops: string[];
  distinctNcms: string[];
  distinctCsts: string[];
}

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (!y || idx < 0 || idx > 11) return ym;
  return `${MONTH_NAMES[idx]}/${y}`;
}

/**
 * Analisador Fiscal de XML NF-e/NFC-e:
 * - Identifica notas canceladas/denegadas, duplicidade de número/série, divergências entre soma de itens e vProd/vNF,
 *   e itens sem NCM (8 dígitos) ou CFOP.
 * - Consolida totais por mês com variação percentual entre períodos.
 */
export function analyzeNfeBatch(invoices: NfeInvoice[]): NfeBatchAnalysis {
  const issues: NfeAuditIssue[] = [];
  let cancelledCount = 0;

  const seenNumberByIssuer = new Map<string, string>();
  const cfopSet = new Set<string>();
  const ncmSet = new Set<string>();
  const cstSet = new Set<string>();

  const monthMap = new Map<
    string,
    {
      qtdNotas: number;
      qtdItens: number;
      valorProdutos: number;
      valorTributosLegados: number;
      valorCbs: number;
      valorIbs: number;
      valorTotal: number;
    }
  >();

  for (const inv of invoices) {
    // 1. Status cancelada/denegada
    if (inv.statusLabel === 'Cancelada' || inv.statusLabel === 'Denegada') {
      cancelledCount++;
      issues.push({
        id: `status-${inv.id}`,
        severity: 'alta',
        category: inv.statusLabel,
        nfeNumero: inv.numero,
        emitenteNome: inv.emitenteNome,
        message: `Nota marcada como ${inv.statusLabel.toUpperCase()} no protocolo SEFAZ (cStat ${inv.statusCodigo || 'evento'}). Desconsidere nos créditos fiscais.`,
      });
    }

    // 2. Duplicidade de número/série pelo mesmo emitente
    const issuerNumKey = `${inv.emitenteCnpj}|${inv.serie}|${inv.numero}`;
    if (inv.numero !== '—') {
      if (seenNumberByIssuer.has(issuerNumKey)) {
        issues.push({
          id: `dup-${inv.id}`,
          severity: 'alta',
          category: 'Duplicidade',
          nfeNumero: inv.numero,
          emitenteNome: inv.emitenteNome,
          message: `Número ${inv.numero} (Série ${inv.serie}) aparece duplicado para o mesmo CNPJ (${inv.emitenteCnpj}).`,
        });
      } else {
        seenNumberByIssuer.set(issuerNumKey, inv.id);
      }
    }

    // 3. Soma dos itens vs vProd
    const itemsSum = round2(inv.itens.reduce((acc, it) => acc + it.valorTotal, 0));
    if (inv.itens.length > 0 && Math.abs(itemsSum - inv.valorProdutos) > 0.05) {
      issues.push({
        id: `vprod-${inv.id}`,
        severity: 'media',
        category: 'Divergência de Produtos',
        nfeNumero: inv.numero,
        emitenteNome: inv.emitenteNome,
        message: `Soma dos itens (${formatBRL(itemsSum)}) difere do total vProd da nota (${formatBRL(inv.valorProdutos)}).`,
      });
    }

    // 4. Conferência aproximada do valor total da NF
    const expectedVnf = round2(
      inv.valorProdutos - inv.valorDesconto + inv.valorFrete + inv.valorOutros + inv.valorIpi + inv.valorIcmsSt,
    );
    if (inv.valorTotal > 0 && Math.abs(expectedVnf - inv.valorTotal) > 0.5) {
      issues.push({
        id: `vnf-${inv.id}`,
        severity: 'info',
        category: 'Conferência vNF',
        nfeNumero: inv.numero,
        emitenteNome: inv.emitenteNome,
        message: `Total da nota (${formatBRL(inv.valorTotal)}) difere da soma básica de produtos/frete/desconto/IPI/ST (${formatBRL(expectedVnf)}); verifique despesas acessórias ou II/FCP.`,
      });
    }

    // 5. Itens: coletar CFOP, NCM, CST e checar cadastro fiscal
    let missingNcmCount = 0;
    let missingCfopCount = 0;
    for (const it of inv.itens) {
      if (it.cfop && it.cfop !== '—') cfopSet.add(it.cfop);
      else missingCfopCount++;

      if (it.ncm && it.ncm !== '—') {
        ncmSet.add(it.ncm);
        if (it.ncm.replace(/\D/g, '').length < 8 && it.ncm !== '00') {
          missingNcmCount++;
        }
      } else {
        missingNcmCount++;
      }

      if (it.cst && it.cst !== '—') cstSet.add(it.cst);
    }

    if (missingNcmCount > 0 || missingCfopCount > 0) {
      issues.push({
        id: `cad-${inv.id}`,
        severity: 'media',
        category: 'Cadastro NCM/CFOP',
        nfeNumero: inv.numero,
        emitenteNome: inv.emitenteNome,
        message: `${missingNcmCount > 0 ? `${missingNcmCount} item(ns) com NCM incompleto` : ''}${
          missingNcmCount > 0 && missingCfopCount > 0 ? ' e ' : ''
        }${missingCfopCount > 0 ? `${missingCfopCount} item(ns) sem CFOP` : ''}.`,
      });
    }

    // 6. Consolidação mensal
    const ym = inv.isoDate ? inv.isoDate.slice(0, 7) : 'Sem data';
    const legados = inv.valorIcms + inv.valorIcmsSt + inv.valorIpi + inv.valorPis + inv.valorCofins;
    const prev = monthMap.get(ym) ?? {
      qtdNotas: 0,
      qtdItens: 0,
      valorProdutos: 0,
      valorTributosLegados: 0,
      valorCbs: 0,
      valorIbs: 0,
      valorTotal: 0,
    };
    prev.qtdNotas += 1;
    prev.qtdItens += inv.itens.length;
    prev.valorProdutos = round2(prev.valorProdutos + inv.valorProdutos);
    prev.valorTributosLegados = round2(prev.valorTributosLegados + legados);
    prev.valorCbs = round2(prev.valorCbs + inv.valorCbs);
    prev.valorIbs = round2(prev.valorIbs + inv.valorIbs);
    prev.valorTotal = round2(prev.valorTotal + inv.valorTotal);
    monthMap.set(ym, prev);
  }

  const sortedMonths = Array.from(monthMap.entries()).sort(([a], [b]) => a.localeCompare(b));
  const monthlySummary: NfeMonthlySummaryRow[] = sortedMonths.map(([ym, vals], idx) => {
    const prevTotal = idx > 0 ? sortedMonths[idx - 1][1].valorTotal : 0;
    const deltaPercentVsPrev =
      idx > 0 && prevTotal > 0 ? round2(((vals.valorTotal - prevTotal) / prevTotal) * 100) : null;
    return {
      ym,
      label: ym === 'Sem data' ? 'Sem data' : formatMonthLabel(ym),
      ...vals,
      deltaPercentVsPrev,
    };
  });

  return {
    issues,
    monthlySummary,
    cancelledCount,
    distinctCfops: Array.from(cfopSet).sort(),
    distinctNcms: Array.from(ncmSet).sort(),
    distinctCsts: Array.from(cstSet).sort(),
  };
}
