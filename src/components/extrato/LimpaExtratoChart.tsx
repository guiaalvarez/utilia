import { BarChart3, PieChart } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CategoryName, Transaction } from '../../types/transaction';
import { formatBRL } from '../../utils/extrato/cleaner';

interface LimpaExtratoChartProps {
  transactions: Transaction[];
}

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function formatMonthLabel(ym: string): string {
  const [year, month] = ym.split('-');
  const idx = Number(month) - 1;
  if (!year || idx < 0 || idx > 11) return ym;
  return `${MONTH_NAMES[idx]}/${year.slice(2)}`;
}

export function LimpaExtratoChart({ transactions }: LimpaExtratoChartProps) {
  const [view, setView] = useState<'categorias' | 'mensal'>('categorias');

  const categoryData = useMemo(() => {
    const totals = new Map<CategoryName, { total: number; count: number }>();
    let grandTotal = 0;

    for (const tx of transactions) {
      if (tx.type !== 'Saída') continue;
      const absVal = Math.abs(tx.amount);
      grandTotal += absVal;
      const prev = totals.get(tx.category);
      if (prev) {
        prev.total += absVal;
        prev.count += 1;
      } else {
        totals.set(tx.category, { total: absVal, count: 1 });
      }
    }

    const sorted = Array.from(totals.entries())
      .map(([category, info]) => ({
        category,
        total: Math.round(info.total * 100) / 100,
        count: info.count,
        share: grandTotal > 0 ? (info.total / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return { items: sorted, grandTotal: Math.round(grandTotal * 100) / 100 };
  }, [transactions]);

  const monthlyData = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();

    for (const tx of transactions) {
      const ym = tx.isoDate ? tx.isoDate.slice(0, 7) : 'Sem data';
      const entry = map.get(ym) ?? { income: 0, expense: 0 };
      if (tx.type === 'Entrada') entry.income += tx.amount;
      else entry.expense += Math.abs(tx.amount);
      map.set(ym, entry);
    }

    const items = Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([ym, vals]) => ({
        ym,
        label: ym === 'Sem data' ? 'Sem data' : formatMonthLabel(ym),
        income: Math.round(vals.income * 100) / 100,
        expense: Math.round(vals.expense * 100) / 100,
        balance: Math.round((vals.income - vals.expense) * 100) / 100,
      }));

    const maxVal = items.reduce((m, it) => Math.max(m, it.income, it.expense), 1);
    return { items, maxVal };
  }, [transactions]);

  if (transactions.length === 0) return null;

  return (
    <section
      aria-label="Análise visual do extrato"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Visão gráfica do extrato</h2>
          <p className="text-xs text-slate-600">
            {view === 'categorias'
              ? 'Distribuição das saídas por categoria conforme os filtros atuais.'
              : 'Comparativo mensal de entradas e saídas no período carregado.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setView('categorias')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              view === 'categorias'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PieChart className="h-3.5 w-3.5" aria-hidden="true" />
            Por categoria
          </button>
          <button
            type="button"
            onClick={() => setView('mensal')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              view === 'mensal'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Por mês
          </button>
        </div>
      </div>

      {view === 'categorias' ? (
        categoryData.items.length === 0 ? (
          <p className="mt-5 text-sm text-slate-600">
            Não há lançamentos de saída nos filtros atuais para montar o gráfico por categoria.
          </p>
        ) : (
          <div className="mt-5 space-y-3">
            {categoryData.items.slice(0, 8).map((row) => (
              <div key={row.category} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="truncate font-semibold text-slate-800">{row.category}</span>
                    <span className="shrink-0 text-slate-500">
                      ({row.count} {row.count === 1 ? 'lanç.' : 'lançs.'})
                    </span>
                  </div>
                  <div className="shrink-0 font-semibold tabular-nums text-slate-900">
                    {formatBRL(row.total)}{' '}
                    <span className="font-normal text-slate-500">
                      ({row.share.toFixed(1).replace('.', ',')}%)
                    </span>
                  </div>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${Math.max(2, Math.min(100, row.share))}%` }}
                  />
                </div>
              </div>
            ))}
            {categoryData.items.length > 8 && (
              <p className="pt-1 text-xs text-slate-500">
                Exibindo as 8 maiores categorias de saída (total geral de saídas:{' '}
                <strong className="text-slate-700">{formatBRL(categoryData.grandTotal)}</strong>).
              </p>
            )}
          </div>
        )
      ) : (
        <div className="mt-5">
          <div className="mb-3 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Entradas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-700" />
              Saídas
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="flex min-w-[360px] items-end gap-3 pt-4" style={{ minHeight: 190 }}>
              {monthlyData.items.map((m) => {
                const incPct = Math.round((m.income / monthlyData.maxVal) * 100);
                const expPct = Math.round((m.expense / monthlyData.maxVal) * 100);
                return (
                  <div key={m.ym} className="flex flex-1 flex-col items-center gap-1.5">
                    <div
                      className="flex h-36 w-full max-w-[72px] items-end justify-center gap-1.5"
                      title={`${m.label} — Entradas: ${formatBRL(m.income)} | Saídas: ${formatBRL(m.expense)} | Saldo: ${formatBRL(m.balance)}`}
                    >
                      <div className="flex h-full w-1/2 flex-col justify-end">
                        <div
                          className="w-full rounded-t-md bg-emerald-500 transition-all duration-300"
                          style={{ height: `${m.income > 0 ? Math.max(4, incPct) : 0}%` }}
                        />
                      </div>
                      <div className="flex h-full w-1/2 flex-col justify-end">
                        <div
                          className="w-full rounded-t-md bg-slate-700 transition-all duration-300"
                          style={{ height: `${m.expense > 0 ? Math.max(4, expPct) : 0}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">{m.label}</span>
                    <span
                      className={`text-[11px] font-semibold tabular-nums ${
                        m.balance >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {m.balance >= 0 ? '+' : ''}
                      {formatBRL(m.balance)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
