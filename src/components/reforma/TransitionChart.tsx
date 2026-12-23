import { formatBRL, formatPercentBR } from '../../utils/extrato/cleaner';
import { TransitionYearPoint } from '../../utils/tributario/reformaTributaria';

interface TransitionChartProps {
  timeline: TransitionYearPoint[];
}

function formatCompactMoney(val: number): string {
  if (val >= 1_000_000) return `R$ ${(val / 1_000_000).toFixed(1).replace('.', ',')}M`;
  if (val >= 1_000) return `R$ ${(val / 1_000).toFixed(1).replace('.', ',')}k`;
  return `R$ ${Math.round(val)}`;
}

export function TransitionChart({ timeline }: TransitionChartProps) {
  const maxVal = Math.max(1, ...timeline.map((t) => t.totalTax));

  return (
    <section
      aria-label="Gráfico comparativo da transição tributária 2026 a 2033"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Curva da Transição: Custo Tributário Mensal (2026 → 2033)
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            Compare a saída gradual de PIS/COFINS/ICMS/ISS e a entrada da CBS e do IBS
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-800" aria-hidden="true" />
            Legado
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" aria-hidden="true" />
            CBS
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" aria-hidden="true" />
            IBS
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="flex h-52 min-w-[340px] items-end gap-2 pt-6 sm:gap-3">
          {timeline.map((row) => {
            const totalHeightPct = row.totalTax > 0 ? Math.max(6, (row.totalTax / maxVal) * 100) : 2;
            const legacyPct = row.totalTax > 0 ? (row.legacyTax / row.totalTax) * 100 : 0;
            const cbsPct = row.totalTax > 0 ? (row.cbsTax / row.totalTax) * 100 : 0;
            const ibsPct = row.totalTax > 0 ? (row.ibsTax / row.totalTax) * 100 : 0;
            const highlightYear = row.year === 2027 || row.year === 2033;

            return (
              <div
                key={row.year}
                className="group flex h-full flex-1 flex-col items-center justify-end"
                title={`${row.year}: Total ${formatBRL(row.totalTax)} (${formatPercentBR(row.effectiveRate, 2)}) — Legado ${formatBRL(row.legacyTax)} | CBS ${formatBRL(row.cbsTax)} | IBS ${formatBRL(row.ibsTax)}`}
              >
                <span
                  className={`mb-1 text-[10px] font-bold tabular-nums whitespace-nowrap ${
                    highlightYear ? 'text-slate-900' : 'text-slate-600'
                  }`}
                >
                  {formatCompactMoney(row.totalTax)}
                </span>

                <div
                  className={`flex w-full max-w-[44px] flex-col overflow-hidden rounded-t-lg transition-all ${
                    row.year === 2027
                      ? 'ring-2 ring-amber-400/70 ring-offset-1'
                      : row.year === 2033
                        ? 'ring-2 ring-emerald-500/70 ring-offset-1'
                        : ''
                  }`}
                  style={{ height: `${totalHeightPct}%` }}
                >
                  {ibsPct > 0 && (
                    <div
                      className="w-full bg-emerald-500 transition-opacity group-hover:opacity-90"
                      style={{ height: `${ibsPct}%` }}
                    />
                  )}
                  {cbsPct > 0 && (
                    <div
                      className="w-full bg-amber-500 transition-opacity group-hover:opacity-90"
                      style={{ height: `${cbsPct}%` }}
                    />
                  )}
                  {legacyPct > 0 && (
                    <div
                      className="w-full bg-slate-800 transition-opacity group-hover:opacity-90"
                      style={{ height: `${legacyPct}%` }}
                    />
                  )}
                  {row.totalTax === 0 && <div className="h-full w-full bg-emerald-200" />}
                </div>

                <span
                  className={`mt-2 text-xs tabular-nums ${
                    highlightYear ? 'font-bold text-slate-900' : 'font-medium text-slate-600'
                  }`}
                >
                  {row.year}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-600">
        Passe o mouse ou toque sobre cada barra para ver a composição exata. Os destaques marcam a{' '}
        <strong>virada da CBS (2027)</strong> e a <strong>migração final do IBS (2033)</strong>.
      </p>
    </section>
  );
}
