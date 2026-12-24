import { AlertTriangle, ArrowLeftRight, CalendarRange, Repeat, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { formatBRL, formatPercentBR } from '../../utils/extrato/cleaner';
import { FinancialInsights } from '../../utils/extrato/financialInsights';

interface FinancialInsightsPanelProps {
  insights: FinancialInsights;
  excludeInternalTransfers: boolean;
  onToggleExcludeTransfers: (exclude: boolean) => void;
  onRemoveTransactionIds: (ids: string[]) => void;
}

export function FinancialInsightsPanel({
  insights,
  excludeInternalTransfers,
  onToggleExcludeTransfers,
  onRemoveTransactionIds,
}: FinancialInsightsPanelProps) {
  const [tab, setTab] = useState<'recorrencias' | 'alertas' | 'mensal'>('recorrencias');
  const alertCount = insights.internalTransferPairs.length + insights.duplicateGroups.length;
  const confirmedRecurring = insights.recurringItems.filter((item) => item.isConfirmedRecurring);
  const possibleSingleSubscriptions = insights.recurringItems.filter(
    (item) => !item.isConfirmedRecurring,
  );

  return (
    <section
      aria-label="Organizador financeiro local"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Organizador Financeiro — Inteligência do Extrato
          </h2>
          <p className="text-xs text-slate-600">
            Detecção heurística de recorrências confirmadas (≥ 2x), possíveis assinaturas isoladas, transferências próprias, duplicados e comparativo mensal.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setTab('recorrencias')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              tab === 'recorrencias'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
            {confirmedRecurring.length > 0
              ? `Recorrências (${confirmedRecurring.length})${possibleSingleSubscriptions.length > 0 ? ` + ${possibleSingleSubscriptions.length} possível(is)` : ''}`
              : `Possíveis assinaturas (${possibleSingleSubscriptions.length})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('alertas')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              tab === 'alertas'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Alertas ({alertCount})
          </button>
          <button
            type="button"
            onClick={() => setTab('mensal')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              tab === 'mensal'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
            Relatório Mensal ({insights.monthlyComparison.length})
          </button>
        </div>
      </div>

      {tab === 'recorrencias' && (
        <div className="mt-4 space-y-4">
          {insights.estimatedAnnualSubscriptions > 0 && (
            <div className="rounded-xl border border-violet-200 bg-violet-50/60 px-4 py-2.5 text-xs text-violet-950">
              Assinaturas recorrentes confirmadas (≥ 2 ocorrências) somam cerca de{' '}
              <strong>{formatBRL(insights.estimatedAnnualSubscriptions / 12)}/mês</strong> (
              <strong>{formatBRL(insights.estimatedAnnualSubscriptions)}/ano</strong>).
            </div>
          )}

          {confirmedRecurring.length === 0 && possibleSingleSubscriptions.length === 0 ? (
            <p className="py-4 text-xs text-slate-600">
              Nenhuma recorrência ou assinatura identificada neste lote. Importe 2 ou mais meses para detectar padrões recorrentes automaticamente.
            </p>
          ) : (
            <>
              {confirmedRecurring.length > 0 && (
                <div className="overflow-x-auto">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Recorrências confirmadas ({confirmedRecurring.length})
                  </p>
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Descrição / Estabelecimento</th>
                        <th className="px-3 py-2 font-semibold">Categoria</th>
                        <th className="px-3 py-2 text-right font-semibold">Ocorrências</th>
                        <th className="px-3 py-2 text-right font-semibold">Média/ocorrência</th>
                        <th className="px-3 py-2 text-right font-semibold">Impacto anual est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {confirmedRecurring.slice(0, 12).map((item) => (
                        <tr key={item.key} className="hover:bg-slate-50/60">
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {item.merchant}
                            {item.isSubscription && (
                              <span className="ml-1.5 rounded bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-800">
                                Assinatura confirmada
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-600">{item.category}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                            {item.occurrences}x
                          </td>
                          <td
                            className={`whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums ${
                              item.type === 'Entrada' ? 'text-emerald-700' : 'text-slate-900'
                            }`}
                          >
                            {item.type === 'Entrada' ? '+' : '-'}
                            {formatBRL(item.avgAmount)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-600">
                            {formatBRL(item.estimatedAnnual)}/ano
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {possibleSingleSubscriptions.length > 0 && (
                <div className="overflow-x-auto">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Possíveis assinaturas — ocorrência única no período ({possibleSingleSubscriptions.length})
                  </p>
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="border-b border-slate-100 bg-amber-50/50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Descrição / Estabelecimento</th>
                        <th className="px-3 py-2 font-semibold">Categoria</th>
                        <th className="px-3 py-2 text-right font-semibold">Ocorrências</th>
                        <th className="px-3 py-2 text-right font-semibold">Valor observado (1x)</th>
                        <th className="px-3 py-2 text-right font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {possibleSingleSubscriptions.slice(0, 12).map((item) => (
                        <tr key={item.key} className="hover:bg-slate-50/60">
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {item.merchant}
                            <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                              Possível assinatura (1x)
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-600">{item.category}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                            1x
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums text-slate-900">
                            -{formatBRL(item.avgAmount)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right text-slate-600">
                            Importe 2+ meses p/ confirmar recorrência
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'alertas' && (
        <div className="mt-4 space-y-4">
          {/* Transferências entre contas próprias */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <ArrowLeftRight className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>
                  Transferências entre contas próprias ({insights.internalTransferPairs.length})
                </span>
              </div>
              {insights.internalTransferPairs.length > 0 && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={excludeInternalTransfers}
                    onChange={(e) => onToggleExcludeTransfers(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  Desconsiderar nos totais de Entradas/Saídas
                </label>
              )}
            </div>
            {insights.internalTransferPairs.length === 0 ? (
              <p className="mt-2 text-xs text-slate-600">
                Nenhuma transferência espelhada entre contas próprias detectada. Ao consolidar extratos de 2+ bancos, pares de saída e entrada de mesmo valor aparecem aqui.
              </p>
            ) : (
              <ul className="mt-2.5 divide-y divide-slate-200/70 text-xs">
                {insights.internalTransferPairs.map((pair) => (
                  <li key={`${pair.outflowId}-${pair.inflowId}`} className="flex items-center justify-between gap-2 py-2">
                    <span className="text-slate-700">
                      <strong>{pair.date}</strong> • {pair.fromSource} → {pair.toSource} ({pair.description})
                    </span>
                    <span className="font-bold tabular-nums text-slate-900">
                      {formatBRL(pair.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Possíveis duplicados */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>Possíveis lançamentos duplicados ({insights.duplicateGroups.length})</span>
            </div>
            {insights.duplicateGroups.length === 0 ? (
              <p className="mt-2 text-xs text-slate-600">
                Nenhum lançamento duplicado detectado (mesma data, valor e descrição).
              </p>
            ) : (
              <ul className="mt-2.5 divide-y divide-slate-200/70 text-xs">
                {insights.duplicateGroups.map((dup) => (
                  <li key={dup.key} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="text-slate-700">
                      <strong>{dup.date}</strong> • {dup.description} ({dup.transactionIds.length}x de{' '}
                      <strong>{formatBRL(Math.abs(dup.amount))}</strong>)
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveTransactionIds(dup.transactionIds.slice(1))}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Remover excedente(s)
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'mensal' && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3 py-2 font-semibold">Mês</th>
                <th className="px-3 py-2 text-right font-semibold">Lançamentos</th>
                <th className="px-3 py-2 text-right font-semibold">Entradas</th>
                <th className="px-3 py-2 text-right font-semibold">Saídas</th>
                <th className="px-3 py-2 text-right font-semibold">Saldo do Mês</th>
                <th className="px-3 py-2 text-right font-semibold">Saídas vs Mês Ant.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {insights.monthlyComparison.map((row) => (
                <tr key={row.ym} className="hover:bg-slate-50/60">
                  <td className="px-3 py-2 font-bold text-slate-900">{row.label}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-slate-600">{row.count}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums text-emerald-700">
                    +{formatBRL(row.income)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-800">
                    -{formatBRL(row.expense)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-3 py-2 text-right font-bold tabular-nums ${
                      row.balance >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {row.balance >= 0 ? '+' : ''}
                    {formatBRL(row.balance)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-600">
                    {row.expenseDeltaPercent === null ? (
                      '—'
                    ) : (
                      <span
                        className={
                          row.expenseDeltaPercent > 0
                            ? 'font-semibold text-rose-600'
                            : 'font-semibold text-emerald-700'
                        }
                      >
                        {row.expenseDeltaPercent > 0 ? '+' : ''}
                        {formatPercentBR(row.expenseDeltaPercent, 1)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
