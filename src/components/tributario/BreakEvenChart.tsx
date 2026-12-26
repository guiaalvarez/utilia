import { useMemo } from 'react';
import { formatBRL } from '../../utils/extrato/cleaner';
import {
  CltVsPjInput,
  CltVsPjResult,
  compareCltVsPj,
} from '../../utils/tributario/calculators';

interface BreakEvenChartProps {
  input: CltVsPjInput;
  comparison: CltVsPjResult;
  breakEven: number;
}

function formatShortK(value: number): string {
  if (value >= 1000) {
    const k = value / 1000;
    return `R$ ${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1).replace('.', ',')}k`;
  }
  return `R$ ${Math.round(value)}`;
}

export function BreakEvenChart({ input, comparison, breakEven }: BreakEvenChartProps) {
  const series = useMemo(() => {
    const cltEq = comparison.clt.totalMonthlyEquivalent;
    const anchorMax = Math.max(breakEven * 1.45, input.pjGross * 1.35, cltEq * 1.6, 4000);
    const anchorMin = Math.max(0, Math.min(breakEven * 0.45, input.pjGross * 0.5));
    const minX = Math.floor(anchorMin / 500) * 500;
    const maxX = Math.ceil(anchorMax / 500) * 500;
    const steps = 10;

    const points: { pjGross: number; pjNetEq: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = minX + ((maxX - minX) * i) / steps;
      const res = compareCltVsPj({ ...input, pjGross: x });
      points.push({ pjGross: x, pjNetEq: res.pj.monthlyEquivalentAnnualized });
    }

    const maxY = Math.max(
      cltEq * 1.15,
      ...points.map((p) => p.pjNetEq),
      1000,
    );

    return { points, minX, maxX, maxY, cltEq };
  }, [input, comparison.clt.totalMonthlyEquivalent, breakEven]);

  const W = 640;
  const H = 240;
  const padL = 62;
  const padR = 24;
  const padT = 22;
  const padB = 38;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const toX = (val: number) =>
    padL + ((val - series.minX) / Math.max(1, series.maxX - series.minX)) * plotW;
  const toY = (val: number) =>
    padT + plotH - (Math.max(0, val) / Math.max(1, series.maxY)) * plotH;

  const pathD = series.points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(p.pjGross).toFixed(1)} ${toY(p.pjNetEq).toFixed(1)}`)
    .join(' ');

  const cltY = toY(series.cltEq);
  const breakEvenX = toX(breakEven);
  const currentPjX = toX(input.pjGross);
  const currentPjY = toY(comparison.pj.monthlyEquivalentAnnualized);

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => series.maxY * t);
  const xTicks = [0, 0.25, 0.5, 0.75, 1].map(
    (t) => series.minX + (series.maxX - series.minX) * t,
  );

  return (
    <section
      aria-label="Gráfico do ponto de equilíbrio CLT vs PJ"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Curva do Ponto de Equilíbrio (CLT × PJ)
          </h3>
          <p className="text-xs text-slate-600">
            A partir de <strong className="text-emerald-700">{formatBRL(breakEven)}/mês</strong>{' '}
            faturados no PJ, o líquido anualizado supera o pacote CLT de{' '}
            <strong>{formatBRL(series.cltEq)}/mês</strong>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-emerald-600" />
            Líquido PJ
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-slate-500" />
            Equivalente CLT
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-900" />
            Sua proposta PJ
          </span>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full min-w-[460px]"
          role="img"
          aria-label={`Gráfico comparando líquido equivalente CLT (${formatBRL(series.cltEq)}) e curva PJ com ponto de equilíbrio em ${formatBRL(breakEven)} mensais`}
        >
          {/* Horizontal grid lines */}
          {yTicks.map((val, idx) => {
            const y = toY(val);
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={W - padR}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                >
                  {formatShortK(val)}
                </text>
              </g>
            );
          })}

          {/* X-axis labels */}
          {xTicks.map((val, idx) => {
            const x = toX(val);
            return (
              <text
                key={idx}
                x={x}
                y={H - 12}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
              >
                {formatShortK(val)}
              </text>
            );
          })}

          <text
            x={padL + plotW / 2}
            y={H - 1}
            textAnchor="middle"
            fontSize="9.5"
            fill="#475569"
            fontWeight="600"
          >
            Faturamento Bruto Mensal PJ
          </text>

          {/* CLT dashed reference line */}
          <line
            x1={padL}
            y1={cltY}
            x2={W - padR}
            y2={cltY}
            stroke="#475569"
            strokeWidth="1.75"
            strokeDasharray="6 4"
          />

          {/* PJ curve */}
          <path
            d={pathD}
            fill="none"
            stroke="#059669"
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Current PJ proposal point (drawn before badge so it never overlaps label text) */}
          {input.pjGross >= series.minX && input.pjGross <= series.maxX && (
            <g>
              <circle
                cx={currentPjX}
                cy={currentPjY}
                r="5.5"
                fill="#0f172a"
                stroke="#ffffff"
                strokeWidth="2"
              />
            </g>
          )}

          {/* Break-even vertical guide + dot + label badge */}
          {breakEven >= series.minX && breakEven <= series.maxX && (() => {
            const closeRight =
              input.pjGross >= series.minX &&
              input.pjGross <= series.maxX &&
              currentPjX > breakEvenX &&
              currentPjX - breakEvenX < 84;
            const badgeX = Math.min(
              Math.max(closeRight ? breakEvenX - 118 : breakEvenX - 64, padL + 4),
              W - padR - 128,
            );
            const badgeY = Math.max(padT + 2, cltY - 34);
            return (
              <g>
                <line
                  x1={breakEvenX}
                  y1={cltY}
                  x2={breakEvenX}
                  y2={padT + plotH}
                  stroke="#10b981"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                />
                <circle
                  cx={breakEvenX}
                  cy={cltY}
                  r="5.5"
                  fill="#10b981"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <rect
                  x={badgeX}
                  y={badgeY}
                  width="128"
                  height="20"
                  rx="6"
                  fill="#065f46"
                />
                <text
                  x={badgeX + 64}
                  y={badgeY + 13}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#ffffff"
                >
                  Equilíbrio: {formatShortK(breakEven)}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </section>
  );
}
