import { CategoryName, Transaction, TransactionType } from '../../types/transaction';

export interface InternalTransferPair {
  outflowId: string;
  inflowId: string;
  amount: number;
  date: string;
  fromSource: string;
  toSource: string;
  description: string;
}

export interface DuplicateGroup {
  key: string;
  date: string;
  amount: number;
  description: string;
  transactionIds: string[];
}

export interface RecurringItem {
  key: string;
  merchant: string;
  type: TransactionType;
  category: CategoryName;
  occurrences: number;
  distinctMonths: number;
  avgAmount: number;
  estimatedAnnual: number;
  isSubscription: boolean;
  /** True somente quando há >= 2 ocorrências no extrato (1 ocorrência isolada é apenas "possível assinatura") */
  isConfirmedRecurring: boolean;
}

export interface MonthlyComparisonRow {
  ym: string;
  label: string;
  income: number;
  expense: number;
  balance: number;
  count: number;
  expenseDeltaPercent: number | null;
}

export interface FinancialInsights {
  internalTransferPairs: InternalTransferPair[];
  internalTransferIds: Set<string>;
  duplicateGroups: DuplicateGroup[];
  recurringItems: RecurringItem[];
  monthlyComparison: MonthlyComparisonRow[];
  estimatedAnnualSubscriptions: number;
}

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizeMerchantKey(desc: string): string {
  return desc
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(pix|ted|doc|enviado|recebido|compra|debito|credito|cartao|pagto|pagamento|parcela)\b/g, ' ')
    .replace(/\d+/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 28);
}

function daysBetweenIso(a: string, b: string): number {
  if (!a || !b) return 999;
  const da = Date.parse(`${a}T00:00:00Z`);
  const db = Date.parse(`${b}T00:00:00Z`);
  if (Number.isNaN(da) || Number.isNaN(db)) return 999;
  return Math.abs(Math.round((da - db) / (1000 * 60 * 60 * 24)));
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (!y || idx < 0 || idx > 11) return ym;
  return `${MONTH_NAMES[idx]}/${y}`;
}

export function analyzeExtratoInsights(transactions: Transaction[]): FinancialInsights {
  // 1. Transferências entre contas próprias (saída -X e entrada +X no mesmo dia ou ±1 dia)
  const outflows = transactions.filter((t) => t.amount < 0);
  const inflows = transactions.filter((t) => t.amount > 0);
  const usedInflowIds = new Set<string>();
  const internalTransferPairs: InternalTransferPair[] = [];
  const internalTransferIds = new Set<string>();

  for (const out of outflows) {
    const absOut = Math.abs(out.amount);
    const outNorm = out.description.toLowerCase();
    const looksLikeTransfer =
      out.category === 'Transferência/Pix' ||
      out.category === 'Investimentos' ||
      /transf|pix|ted|doc|resgate|aplicac|mesma titularidade|conta propria/i.test(outNorm);

    if (!looksLikeTransfer) continue;

    const match = inflows.find((inc) => {
      if (usedInflowIds.has(inc.id)) return false;
      if (Math.abs(inc.amount - absOut) > 0.01) return false;
      if (daysBetweenIso(out.isoDate, inc.isoDate) > 1) return false;
      const differentAccount =
        out.sourceFile !== inc.sourceFile ||
        (out.bankName && inc.bankName && out.bankName !== inc.bankName);
      const explicitOwn = /mesma titularidade|conta propria|transf.*propria|resgate|aplicac/i.test(
        `${out.description} ${inc.description}`,
      );
      return Boolean(differentAccount || explicitOwn);
    });

    if (match) {
      usedInflowIds.add(match.id);
      internalTransferIds.add(out.id);
      internalTransferIds.add(match.id);
      internalTransferPairs.push({
        outflowId: out.id,
        inflowId: match.id,
        amount: round2(absOut),
        date: out.date,
        fromSource: out.bankName ?? out.sourceFile,
        toSource: match.bankName ?? match.sourceFile,
        description: out.description,
      });
    }
  }

  // 2. Detecção de possíveis duplicados (mesma data + mesmo valor + descrição semelhante)
  const dupBuckets = new Map<string, Transaction[]>();
  for (const tx of transactions) {
    const normDesc = tx.description
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 24);
    const key = `${tx.isoDate}|${tx.amount.toFixed(2)}|${normDesc}`;
    const list = dupBuckets.get(key) ?? [];
    list.push(tx);
    dupBuckets.set(key, list);
  }
  const duplicateGroups: DuplicateGroup[] = [];
  for (const [key, list] of dupBuckets.entries()) {
    if (list.length >= 2) {
      duplicateGroups.push({
        key,
        date: list[0].date,
        amount: list[0].amount,
        description: list[0].description,
        transactionIds: list.map((t) => t.id),
      });
    }
  }

  // 3. Recorrências e Assinaturas
  const recBuckets = new Map<
    string,
    {
      merchant: string;
      type: TransactionType;
      category: CategoryName;
      amounts: number[];
      months: Set<string>;
      isSubscription: boolean;
    }
  >();

  for (const tx of transactions) {
    if (internalTransferIds.has(tx.id)) continue;
    const keyPart = normalizeMerchantKey(tx.description);
    if (keyPart.length < 3) continue;
    const key = `${tx.type}|${keyPart}`;
    const ym = tx.isoDate ? tx.isoDate.slice(0, 7) : 'sem-data';
    const isSub = tx.category === 'Assinaturas';
    const prev = recBuckets.get(key);
    if (prev) {
      prev.amounts.push(Math.abs(tx.amount));
      prev.months.add(ym);
      if (isSub) prev.isSubscription = true;
    } else {
      recBuckets.set(key, {
        merchant: tx.description,
        type: tx.type,
        category: tx.category,
        amounts: [Math.abs(tx.amount)],
        months: new Set([ym]),
        isSubscription: isSub,
      });
    }
  }

  const recurringItems: RecurringItem[] = [];
  for (const [key, bucket] of recBuckets.entries()) {
    const isConfirmedRecurring = bucket.months.size >= 2 || bucket.amounts.length >= 2;
    if (isConfirmedRecurring || bucket.isSubscription) {
      const avg = bucket.amounts.reduce((a, b) => a + b, 0) / bucket.amounts.length;
      recurringItems.push({
        key,
        merchant: bucket.merchant,
        type: bucket.type,
        category: bucket.category,
        occurrences: bucket.amounts.length,
        distinctMonths: bucket.months.size,
        avgAmount: round2(avg),
        estimatedAnnual: isConfirmedRecurring ? round2(avg * 12) : 0,
        isSubscription: bucket.isSubscription,
        isConfirmedRecurring,
      });
    }
  }
  recurringItems.sort(
    (a, b) =>
      Number(b.isConfirmedRecurring) - Number(a.isConfirmedRecurring) ||
      Number(b.isSubscription) - Number(a.isSubscription) ||
      b.avgAmount - a.avgAmount,
  );

  const estimatedAnnualSubscriptions = round2(
    recurringItems
      .filter((r) => r.type === 'Saída' && r.isSubscription && r.isConfirmedRecurring)
      .reduce((acc, r) => acc + r.estimatedAnnual, 0),
  );

  // 4. Comparativo Mensal Consolidado
  const monthMap = new Map<string, { income: number; expense: number; count: number }>();
  for (const tx of transactions) {
    const ym = tx.isoDate ? tx.isoDate.slice(0, 7) : 'Sem data';
    const curr = monthMap.get(ym) ?? { income: 0, expense: 0, count: 0 };
    if (tx.type === 'Entrada') curr.income += tx.amount;
    else curr.expense += Math.abs(tx.amount);
    curr.count += 1;
    monthMap.set(ym, curr);
  }

  const sortedMonths = Array.from(monthMap.entries()).sort(([a], [b]) => a.localeCompare(b));
  const monthlyComparison: MonthlyComparisonRow[] = sortedMonths.map(([ym, vals], idx) => {
    const prevExp = idx > 0 ? sortedMonths[idx - 1][1].expense : 0;
    const expenseDeltaPercent =
      idx > 0 && prevExp > 0 ? round2(((vals.expense - prevExp) / prevExp) * 100) : null;
    return {
      ym,
      label: ym === 'Sem data' ? 'Sem data' : formatMonthLabel(ym),
      income: round2(vals.income),
      expense: round2(vals.expense),
      balance: round2(vals.income - vals.expense),
      count: vals.count,
      expenseDeltaPercent,
    };
  });

  return {
    internalTransferPairs,
    internalTransferIds,
    duplicateGroups,
    recurringItems,
    monthlyComparison,
    estimatedAnnualSubscriptions,
  };
}
