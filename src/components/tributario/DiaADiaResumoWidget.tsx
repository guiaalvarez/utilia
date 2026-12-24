import { AlertTriangle, ArrowRight, FileText, Receipt, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatBRL, formatPercentBR } from '../../utils/extrato/cleaner';
import { calculateJurosCompostos } from '../../utils/tributario/jurosCompostos';
import { CurrencyInput, MAX_CURRENCY_VALUE, parseMoneyInput } from '../common/CurrencyInput';

function sanitizeSignedDecimal(raw: string): string {
  const trimmed = raw.trimStart();
  const hasLeadingMinus = trimmed.startsWith('-');
  const cleaned = raw.replace(/[^\d.,]/g, '');
  return hasLeadingMinus ? `-${cleaned}` : cleaned;
}

export function DiaADiaResumoWidget() {
  const [monthlyStr, setMonthlyStr] = useState('1000,00');
  const [rateStr, setRateStr] = useState('11');
  const [yearsStr, setYearsStr] = useState('10');
  const [applyIr, setApplyIr] = useState(true);

  const parsedMonthly = parseMoneyInput(monthlyStr);
  const monthlyError = monthlyStr.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedMonthly === null || parsedMonthly <= 0
      ? 'Informe um aporte mensal maior que R$ 0,00.'
      : parsedMonthly > MAX_CURRENCY_VALUE
        ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
        : null;

  const parsedRateRaw = rateStr.trim().replace(',', '.');
  const parsedRate = parsedRateRaw === '' ? null : Number.parseFloat(parsedRateRaw);
  const rateError =
    parsedRate === null || !Number.isFinite(parsedRate)
      ? 'Informe uma taxa anual válida.'
      : parsedRate < 0
        ? 'Taxa negativa não é permitida (use de 0% a 50% a.a.).'
        : parsedRate > 50
          ? 'Informe uma taxa anual até 50% a.a.'
          : null;

  const parsedYearsRaw = yearsStr.trim();
  const parsedYears = parsedYearsRaw === '' ? null : Number(parsedYearsRaw);
  const yearsError =
    parsedYears === null || !Number.isFinite(parsedYears) || !Number.isInteger(parsedYears)
      ? 'Informe um prazo inteiro em anos.'
      : parsedYears < 1 || parsedYears > 50
        ? 'Informe um prazo entre 1 e 50 anos.'
        : null;

  const isValid = !monthlyError && !rateError && !yearsError;

  const projection = useMemo(() => {
    if (!isValid || parsedMonthly === null || parsedRate === null || parsedYears === null) {
      return null;
    }
    return calculateJurosCompostos({
      initialAmount: 0,
      monthlyContribution: parsedMonthly,
      interestRate: parsedRate,
      ratePeriod: 'anual',
      duration: parsedYears,
      durationUnit: 'anos',
      applyFixedIncomeIr: applyIr,
      annualInflationRate: 0,
    });
  }, [isValid, parsedMonthly, parsedRate, parsedYears, applyIr]);

  return (
    <section
      aria-label="Simulador Rápido de Reserva e Patrimônio"
      className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Simulador Rápido de Reserva &amp; Juros Compostos
            </h2>
            <p className="text-xs text-slate-600">
              Veja quanto seu aporte mensal acumula já descontando o IR regressivo da renda fixa.
            </p>
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={applyIr}
            onChange={(e) => setApplyIr(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
          />
          Descontar IR{projection ? ` (${formatPercentBR(projection.irRatePercent, 1)})` : ''}
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="hub-dia-monthly" className="block text-xs font-semibold text-slate-700">
            Aporte mensal
          </label>
          <CurrencyInput
            id="hub-dia-monthly"
            value={monthlyStr}
            onChange={setMonthlyStr}
            error={monthlyError}
          />
        </div>
        <div>
          <label htmlFor="hub-dia-rate" className="block text-xs font-semibold text-slate-700">
            Taxa anual (% a.a.)
          </label>
          <input
            id="hub-dia-rate"
            type="text"
            inputMode="decimal"
            value={rateStr}
            aria-invalid={Boolean(rateError)}
            onChange={(e) => setRateStr(sanitizeSignedDecimal(e.target.value))}
            className={`mt-1.5 w-full rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
              rateError
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                : 'border-slate-200 focus:border-emerald-500'
            }`}
          />
          {rateError && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
              {rateError}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="hub-dia-years" className="block text-xs font-semibold text-slate-700">
            Prazo (anos)
          </label>
          <input
            id="hub-dia-years"
            type="number"
            min="1"
            max="50"
            value={yearsStr}
            aria-invalid={Boolean(yearsError)}
            onChange={(e) => setYearsStr(e.target.value)}
            className={`mt-1.5 w-full rounded-xl border bg-white px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
              yearsError
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                : 'border-slate-200 focus:border-emerald-500'
            }`}
          />
          {yearsError && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
              {yearsError}
            </p>
          )}
        </div>
      </div>

      {!projection ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-bold">Resultado suspenso — corrija os campos destacados</p>
            <p className="mt-0.5 text-amber-900">
              Informe um aporte maior que R$ 0,00, taxa anual entre 0% e 50% e prazo entre 1 e 50 anos para calcular a projeção atualizada.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
            <span className="text-[11px] font-bold uppercase text-emerald-900">
              {applyIr ? 'Patrimônio Líquido (após IR)' : 'Patrimônio Bruto'}
            </span>
            <p className="mt-1 text-xl font-bold text-emerald-950 tabular-nums">
              {formatBRL(applyIr ? projection.netFinalAmount : projection.finalAmount)}
            </p>
            <p className="mt-0.5 text-xs text-emerald-900">
              Total aportado: {formatBRL(projection.totalInvested)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <span className="text-[11px] font-bold uppercase text-slate-600">
              {applyIr ? 'Juros Líquidos' : 'Juros Brutos'}
            </span>
            <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              +{formatBRL(applyIr ? projection.netTotalInterest : projection.totalInterest)}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              {applyIr ? `IR retido no resgate: ${formatBRL(projection.irAmount)}` : 'Sem desconto de IR'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <span className="text-[11px] font-bold uppercase text-slate-600">Renda Mensal Estimada</span>
            <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
              {formatBRL(projection.estimatedMonthlyPassiveIncome)}/mês
            </p>
            <p className="mt-0.5 text-xs text-slate-600">Mantendo a mesma taxa ao final</p>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <Link
          to="/ferramentas/juros-compostos"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
          Simulador completo (Meta Inversa + IPCA)
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          to="/ferramentas/pdf-privado"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
        >
          <FileText className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Juntar ou dividir PDFs
        </Link>
        <Link
          to="/ferramentas/gerador-recibo-pdf"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
        >
          <Receipt className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Emitir Recibo com QR Pix
        </Link>
      </div>
    </section>
  );
}
