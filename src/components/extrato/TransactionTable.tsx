import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ALL_CATEGORIES, CategoryName, Transaction, TransactionType } from '../../types/transaction';
import { CATEGORY_BADGE_STYLES } from '../../utils/extrato/categorizer';
import { formatBRL } from '../../utils/extrato/cleaner';

export type SortField = 'isoDate' | 'amount' | 'description' | 'category';
export type SortDirection = 'asc' | 'desc';

interface TransactionTableProps {
  transactions: Transaction[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  typeFilter: 'Todos' | TransactionType;
  onTypeFilterChange: (value: 'Todos' | TransactionType) => void;
  categoryFilter: 'Todas' | CategoryName;
  onCategoryFilterChange: (value: 'Todas' | CategoryName) => void;
  availableCategories: CategoryName[];
  sortField: SortField;
  sortDir: SortDirection;
  onSortChange: (field: SortField) => void;
  onCategoryUpdate: (transactionId: string, newCategory: CategoryName) => void;
  showSourceColumn: boolean;
}

const PAGE_SIZE = 50;

export function TransactionTable({
  transactions,
  searchQuery,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  availableCategories,
  sortField,
  sortDir,
  onSortChange,
  onCategoryUpdate,
  showSourceColumn,
}: TransactionTableProps) {
  const [page, setPage] = useState(1);
  const [showRawDescriptions, setShowRawDescriptions] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, typeFilter, categoryFilter, transactions.length]);

  const totalPages = Math.max(1, Math.ceil(transactions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = transactions.slice(startIdx, startIdx + PAGE_SIZE);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
    );
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' || typeFilter !== 'Todos' || categoryFilter !== 'Todas';

  return (
    <section
      aria-label="Tabela de transações"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      {/* Barra de busca e filtros */}
      <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="extrato-search" className="sr-only">
            Buscar lançamentos por descrição, data ou categoria
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="extrato-search"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por descrição, data ou categoria..."
            aria-label="Buscar lançamentos"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Filtro por Tipo */}
          <div
            role="group"
            aria-label="Filtrar por tipo de lançamento"
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1"
          >
            {(['Todos', 'Entrada', 'Saída'] as const).map((option) => {
              const active = typeFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onTypeFilterChange(option)}
                  className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                    active
                      ? option === 'Entrada'
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : option === 'Saída'
                          ? 'bg-slate-900 text-white shadow-2xs'
                          : 'bg-slate-800 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {option === 'Entrada' ? 'Entradas' : option === 'Saída' ? 'Saídas' : 'Todos'}
                </button>
              );
            })}
          </div>

          {/* Filtro por Categoria */}
          <div className="relative inline-flex items-center">
            <Filter
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <select
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value as 'Todas' | CategoryName)}
              aria-label="Filtrar por categoria"
              className="cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white py-2 pr-8 pl-8 text-xs font-semibold text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="Todas">Todas as categorias</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onTypeFilterChange('Todos');
                onCategoryFilterChange('Todas');
              }}
              className="cursor-pointer text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Dica de edição rápida + toggle de texto original */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-2 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Tag className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Clique na categoria de qualquer linha para ajustar antes de exportar.
        </span>
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-600">
            <input
              type="checkbox"
              checked={showRawDescriptions}
              onChange={(e) => setShowRawDescriptions(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            Mostrar texto original (IDs do banco)
          </label>
          <span className="hidden font-medium text-slate-400 sm:inline">
            {transactions.length} {transactions.length === 1 ? 'lançamento' : 'lançamentos'}
          </span>
        </div>
      </div>

      {/* Tabela responsiva */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSortChange('isoDate')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                >
                  Data {renderSortIcon('isoDate')}
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSortChange('description')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                >
                  Descrição {renderSortIcon('description')}
                </button>
              </th>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSortChange('category')}
                  className="inline-flex cursor-pointer items-center gap-1 hover:text-slate-900"
                >
                  Categoria {renderSortIcon('category')}
                </button>
              </th>
              <th className="px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onSortChange('amount')}
                  className="inline-flex cursor-pointer items-center justify-end gap-1 hover:text-slate-900"
                >
                  Valor {renderSortIcon('amount')}
                </button>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {pageItems.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-sm text-slate-500">
                  Nenhum lançamento corresponde aos filtros selecionados.
                </td>
              </tr>
            ) : (
              pageItems.map((tx) => {
                const isIncome = tx.type === 'Entrada';
                const badgeClass = CATEGORY_BADGE_STYLES[tx.category];

                return (
                  <tr
                    key={tx.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-slate-600">
                      {tx.date}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span
                          className="font-medium text-slate-900"
                          title={
                            showRawDescriptions && tx.rawDescription !== tx.description
                              ? `Original: ${tx.rawDescription}`
                              : undefined
                          }
                        >
                          {tx.description}
                        </span>
                        {(showSourceColumn || (showRawDescriptions && tx.rawDescription !== tx.description)) && (
                          <span className="mt-0.5 truncate text-[11px] text-slate-400 max-w-md">
                            {showSourceColumn && (
                              <span className="mr-1.5 font-medium text-slate-500">
                                {tx.bankName ?? tx.sourceFile}
                                {showRawDescriptions && tx.rawDescription !== tx.description ? ' •' : ''}
                              </span>
                            )}
                            {showRawDescriptions && tx.rawDescription !== tx.description && (
                              <span>Original: {tx.rawDescription}</span>
                            )}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isIncome
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <select
                        value={tx.category}
                        onChange={(e) =>
                          onCategoryUpdate(tx.id, e.target.value as CategoryName)
                        }
                        aria-label={`Alterar categoria de ${tx.description}`}
                        className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500/30 ${badgeClass}`}
                      >
                        {ALL_CATEGORIES.map((cat) => (
                          <option
                            key={cat}
                            value={cat}
                            className="bg-white text-slate-900 font-normal"
                          >
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td
                      className={`whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums ${
                        isIncome ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {isIncome ? '+' : ''}
                      {formatBRL(tx.amount)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
          <span>
            Mostrando {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, transactions.length)} de{' '}
            {transactions.length} lançamentos
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </button>
            <span className="px-2 font-semibold text-slate-700">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Próxima
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
