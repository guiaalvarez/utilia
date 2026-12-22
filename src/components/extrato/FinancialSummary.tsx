import { ArrowDownRight, ArrowUpRight, ReceiptText, Wallet } from 'lucide-react';
import { formatBRL } from '../../utils/extrato/cleaner';

interface FinancialSummaryProps {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  totalCount: number;
  filteredCount: number;
  isFiltered: boolean;
}

export function FinancialSummary({
  totalIncome,
  totalExpenses,
  balance,
  totalCount,
  filteredCount,
  isFiltered,
}: FinancialSummaryProps) {
  const isPositiveBalance = balance >= 0;

  return (
    <section aria-label="Resumo financeiro" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total de Entradas
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-600">
          {formatBRL(totalIncome)}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          {isFiltered ? 'Nos itens filtrados' : 'Créditos e depósitos'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total de Saídas
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          {formatBRL(Math.abs(totalExpenses))}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          {isFiltered ? 'Nos itens filtrados' : 'Débitos, compras e Pix'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Saldo do Período
          </span>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isPositiveBalance
                ? 'bg-emerald-50 text-emerald-600'
                : 'bg-rose-50 text-rose-600'
            }`}
          >
            <Wallet className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p
          className={`mt-3 text-2xl font-bold tracking-tight ${
            isPositiveBalance ? 'text-emerald-600' : 'text-rose-600'
          }`}
        >
          {formatBRL(balance)}
        </p>
        <p className="mt-1 text-xs text-slate-400">Entradas menos saídas</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Lançamentos
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
            <ReceiptText className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          {isFiltered ? (
            <>
              {filteredCount}{' '}
              <span className="text-sm font-medium text-slate-400">/ {totalCount}</span>
            </>
          ) : (
            totalCount
          )}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          {isFiltered ? 'Exibidos com filtro ativo' : 'Limpos e categorizados'}
        </p>
      </div>
    </section>
  );
}
