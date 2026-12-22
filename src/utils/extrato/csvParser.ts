import Papa from 'papaparse';
import { ParseResult, Transaction, TransactionType } from '../../types/transaction';
import { suggestCategory } from './categorizer';
import { cleanDescription, parseAnyDate, parseBrazilianAmount } from './cleaner';

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectDelimiter(content: string): string {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .slice(0, 25);

  const candidates = [';', ',', '\t'];
  let best = ';';
  let bestScore = -1;

  for (const sep of candidates) {
    const counts = lines
      .map((line) => {
        // Count separators outside quotes
        let count = 0;
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') inQuotes = !inQuotes;
          else if (ch === sep && !inQuotes) count++;
        }
        return count;
      })
      .filter((c) => c > 0);

    if (counts.length === 0) continue;

    // Favor the delimiter that appears consistently across multiple rows with >= 2 columns
    const freqMap = new Map<number, number>();
    for (const c of counts) {
      freqMap.set(c, (freqMap.get(c) ?? 0) + 1);
    }
    let maxConsistency = 0;
    let modalCols = 0;
    for (const [cols, freq] of freqMap.entries()) {
      if (freq > maxConsistency || (freq === maxConsistency && cols > modalCols)) {
        maxConsistency = freq;
        modalCols = cols;
      }
    }

    // Bonus for semicolon in Brazilian CSVs when tie
    const score = maxConsistency * 10 + Math.min(modalCols, 8) + (sep === ';' ? 0.5 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = sep;
    }
  }

  return best;
}

interface ColumnMap {
  dateIdx: number;
  descIdx: number;
  extraDescIdx: number;
  amountIdx: number;
  creditIdx: number;
  debitIdx: number;
  typeIdx: number;
  headerRowIdx: number;
}

const DATE_HEADERS = ['data', 'dt', 'date', 'data lancamento', 'data movimento', 'data da transacao', 'data mov'];
const DESC_HEADERS = [
  'descricao',
  'historico',
  'lancamento',
  'titulo',
  'title',
  'estabelecimento',
  'merchant',
  'payee',
  'memo',
  'description',
  'detalhes',
  'favorecido',
  'narrativa',
  'nome',
  'identificacao',
];
const EXTRA_DESC_HEADERS = ['detalhamento', 'complemento', 'identificador', 'observacao', 'detalhe', 'documento'];
const AMOUNT_HEADERS = ['valor', 'valor r', 'amount', 'quantia', 'vlr', 'valor liquido', 'valor lancamento'];
const CREDIT_HEADERS = ['credito', 'entrada', 'entradas', 'credit', 'credito r'];
const DEBIT_HEADERS = ['debito', 'saida', 'saidas', 'debit', 'debito r'];
const TYPE_HEADERS = ['tipo', 'natureza', 'operacao', 'd/c', 'dc', 'type', 'sinal'];

function matchesAny(header: string, list: string[]): boolean {
  return list.some((k) => header === k || header.startsWith(`${k} `) || header.includes(k));
}

function findColumns(rows: string[][]): ColumnMap | null {
  const maxScan = Math.min(rows.length, 20);

  for (let r = 0; r < maxScan; r++) {
    const row = rows[r];
    if (!row || row.length < 2) continue;

    const normalized = row.map((cell) => normalizeHeader(cell ?? ''));
    let dateIdx = -1;
    let descIdx = -1;
    let extraDescIdx = -1;
    let amountIdx = -1;
    let creditIdx = -1;
    let debitIdx = -1;
    let typeIdx = -1;

    normalized.forEach((h, i) => {
      if (!h) return;
      if (dateIdx === -1 && matchesAny(h, DATE_HEADERS)) dateIdx = i;
      else if (descIdx === -1 && matchesAny(h, DESC_HEADERS)) descIdx = i;
      else if (extraDescIdx === -1 && matchesAny(h, EXTRA_DESC_HEADERS)) extraDescIdx = i;
      else if (creditIdx === -1 && matchesAny(h, CREDIT_HEADERS)) creditIdx = i;
      else if (debitIdx === -1 && matchesAny(h, DEBIT_HEADERS)) debitIdx = i;
      else if (amountIdx === -1 && matchesAny(h, AMOUNT_HEADERS)) amountIdx = i;
      else if (typeIdx === -1 && matchesAny(h, TYPE_HEADERS)) typeIdx = i;
    });

    const hasAmountSource = amountIdx !== -1 || creditIdx !== -1 || debitIdx !== -1;
    if (dateIdx !== -1 && hasAmountSource) {
      return {
        dateIdx,
        descIdx,
        extraDescIdx,
        amountIdx,
        creditIdx,
        debitIdx,
        typeIdx,
        headerRowIdx: r,
      };
    }
  }

  // Fallback for headerless CSVs: infer columns from the first row that looks like a transaction
  for (let r = 0; r < maxScan; r++) {
    const row = rows[r];
    if (!row || row.length < 3) continue;
    let dateIdx = -1;
    let amountIdx = -1;
    let descIdx = -1;

    row.forEach((cell, i) => {
      if (dateIdx === -1 && parseAnyDate(cell)) dateIdx = i;
      else if (amountIdx === -1 && /[\d]/.test(cell) && parseBrazilianAmount(cell) !== null && /[.,]/.test(cell)) {
        amountIdx = i;
      } else if (descIdx === -1 && cell.trim().length > 2) {
        descIdx = i;
      }
    });

    if (dateIdx !== -1 && amountIdx !== -1) {
      return {
        dateIdx,
        descIdx: descIdx === -1 ? (dateIdx === 0 ? 1 : 0) : descIdx,
        extraDescIdx: -1,
        amountIdx,
        creditIdx: -1,
        debitIdx: -1,
        typeIdx: -1,
        headerRowIdx: r - 1,
      };
    }
  }

  return null;
}

const SKIP_SUMMARY_PATTERNS = [
  /^s\s*a\s*l\s*d\s*o\b/i,
  /^saldo\s+(anterior|atual|final|do\s+dia|total|bloqueado|disponivel)/i,
  /^total\s+(geral|de\s+entradas|de\s+saidas|entradas|saidas|do\s+periodo)/i,
  /^limite\s+da\s+conta/i,
];

function isSummaryLine(desc: string): boolean {
  const clean = desc
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return SKIP_SUMMARY_PATTERNS.some((re) => re.test(clean));
}

function detectBankHintFromCsv(content: string, fileName: string): string | undefined {
  const sample = `${fileName} ${content.slice(0, 600)}`.toLowerCase();
  if (sample.includes('nubank') || sample.includes('nu_')) return 'Nubank';
  if (sample.includes('itau') || sample.includes('itaú')) return 'Itaú';
  if (sample.includes('bradesco')) return 'Bradesco';
  if (sample.includes('banco do brasil') || sample.includes('bb_')) return 'Banco do Brasil';
  if (sample.includes('santander')) return 'Santander';
  if (sample.includes('inter')) return 'Banco Inter';
  if (sample.includes('caixa')) return 'Caixa Econômica';
  if (sample.includes('btg')) return 'BTG Pactual';
  if (sample.includes('c6')) return 'C6 Bank';
  return undefined;
}

export function parseCsvContent(
  content: string,
  fileName: string,
  encoding: 'UTF-8' | 'ISO-8859-1',
  fileId: string,
): ParseResult {
  const warnings: string[] = [];
  const delimiter = detectDelimiter(content);
  const bankName = detectBankHintFromCsv(content, fileName);

  const parsed = Papa.parse<string[]>(content, {
    delimiter,
    skipEmptyLines: 'greedy',
  });

  const rows = parsed.data;
  const colMap = findColumns(rows);

  if (!colMap) {
    warnings.push(
      'Não foi possível identificar automaticamente as colunas de Data e Valor neste CSV. Verifique se o arquivo é um extrato bancário válido.',
    );
    return {
      transactions: [],
      fileSummary: {
        id: fileId,
        fileName,
        format: 'CSV',
        encoding,
        separator: delimiter === '\t' ? 'TAB' : delimiter,
        bankName,
        transactionCount: 0,
        warnings,
      },
    };
  }

  const transactions: Transaction[] = [];

  for (let r = colMap.headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.length < 2) continue;

    const rawDate = row[colMap.dateIdx] ?? '';
    const parsedDate = parseAnyDate(rawDate);
    if (!parsedDate) continue;

    const mainDesc = colMap.descIdx >= 0 ? (row[colMap.descIdx] ?? '').trim() : '';
    const extraDesc =
      colMap.extraDescIdx >= 0 && colMap.extraDescIdx !== colMap.descIdx
        ? (row[colMap.extraDescIdx] ?? '').trim()
        : '';

    let rawDescription = mainDesc;
    if (extraDesc && !mainDesc.toLowerCase().includes(extraDesc.toLowerCase())) {
      rawDescription = mainDesc ? `${mainDesc} - ${extraDesc}` : extraDesc;
    }
    if (!rawDescription) rawDescription = 'Lançamento bancário';

    if (isSummaryLine(rawDescription)) continue;

    let amount: number | null = null;

    if (colMap.amountIdx >= 0 && row[colMap.amountIdx]?.trim()) {
      amount = parseBrazilianAmount(row[colMap.amountIdx]);
    } else {
      const creditVal = colMap.creditIdx >= 0 ? parseBrazilianAmount(row[colMap.creditIdx]) : null;
      const debitVal = colMap.debitIdx >= 0 ? parseBrazilianAmount(row[colMap.debitIdx]) : null;
      if (creditVal !== null && creditVal !== 0) {
        amount = Math.abs(creditVal);
      } else if (debitVal !== null && debitVal !== 0) {
        amount = -Math.abs(debitVal);
      }
    }

    if (amount === null) continue;

    // Respect explicit Type / D-C column if amount was provided unsigned
    if (colMap.typeIdx >= 0 && row[colMap.typeIdx]) {
      const typeCell = normalizeHeader(row[colMap.typeIdx]);
      if (typeCell === 'd' || typeCell === 'debito' || typeCell === 'saida') {
        amount = -Math.abs(amount);
      } else if (typeCell === 'c' || typeCell === 'credito' || typeCell === 'entrada') {
        amount = Math.abs(amount);
      }
    }

    const description = cleanDescription(rawDescription);
    const type: TransactionType = amount >= 0 ? 'Entrada' : 'Saída';
    const category = suggestCategory(`${description} ${rawDescription}`, type);

    transactions.push({
      id: `${fileId}-csv-${r}`,
      date: parsedDate.display,
      isoDate: parsedDate.iso,
      description,
      rawDescription,
      amount,
      type,
      category,
      sourceFile: fileName,
      bankName,
    });
  }

  if (transactions.length === 0) {
    warnings.push('Nenhuma transação válida foi encontrada neste arquivo CSV.');
  }

  return {
    transactions,
    fileSummary: {
      id: fileId,
      fileName,
      format: 'CSV',
      encoding,
      separator: delimiter === '\t' ? 'TAB' : delimiter,
      bankName,
      transactionCount: transactions.length,
      warnings,
    },
  };
}
