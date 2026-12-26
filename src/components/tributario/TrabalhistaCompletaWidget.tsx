import { AlertTriangle, ArrowRight, Briefcase, Calculator, FileCheck2, Gift, Sun } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatBRL } from '../../utils/extrato/cleaner';
import { calculateNetSalary } from '../../utils/tributario/calculators';
import { calculateDecimoTerceiro } from '../../utils/tributario/decimoTerceiro';
import { calculateFeriasClt } from '../../utils/tributario/ferias';
import { calculateRescisaoClt } from '../../utils/tributario/rescisao';
import { CurrencyInput, MAX_CURRENCY_VALUE, parseMoneyInput } from '../common/CurrencyInput';

export function TrabalhistaCompletaWidget() {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [salaryStr, setSalaryStr] = useState('5000,00');
  const [admissionDate, setAdmissionDate] = useState('2024-02-01');
  const [dismissalDate, setDismissalDate] = useState(todayIso);
  const [dependents, setDependents] = useState('0');
  const [applyIr2026, setApplyIr2026] = useState(true);
  const [alreadyReceived13th, setAlreadyReceived13th] = useState(false);

  const isDismissalFromDec20 = (() => {
    const m = dismissalDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return false;
    return Number(m[2]) === 12 && Number(m[3]) >= 20;
  })();

  const parsedSalary = parseMoneyInput(salaryStr);
  const salaryError = salaryStr.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedSalary === null || parsedSalary <= 0
      ? 'Informe um salário bruto maior que R$ 0,00.'
      : parsedSalary > MAX_CURRENCY_VALUE
        ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
        : null;

  const parsedDepsNum = dependents.trim() === '' ? 0 : Number(dependents);
  const depsError =
    !Number.isFinite(parsedDepsNum) ||
    !Number.isInteger(parsedDepsNum) ||
    parsedDepsNum < 0 ||
    parsedDepsNum > 15
      ? 'Informe entre 0 e 15 dependentes.'
      : null;

  const valid = !salaryError && !depsError && parsedSalary !== null;

  const integrated = useMemo(() => {
    if (!valid || parsedSalary === null) return null;
    const deps = parsedDepsNum;
    const net = calculateNetSalary(parsedSalary, deps, 0, applyIr2026);
    const ferias = calculateFeriasClt({
      grossSalary: parsedSalary,
      vacationDays: 30,
      sellTenDays: false,
      advanceFirstThirteenth: false,
      averageExtras: 0,
      dependents: deps,
      applyIr2026Exemption: applyIr2026,
    });
    const decimo = calculateDecimoTerceiro({
      grossSalary: parsedSalary,
      monthsWorked: 12,
      averageExtras: 0,
      dependents: deps,
      applyIr2026Exemption: applyIr2026,
    });
    const rescisao = calculateRescisaoClt({
      grossSalary: parsedSalary,
      admissionDate,
      dismissalDate,
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 0,
      dependents: deps,
      applyIr2026Exemption: applyIr2026,
      alreadyReceivedYearThirteenth: alreadyReceived13th,
    });
    return { net, ferias, decimo, rescisao };
  }, [valid, parsedSalary, parsedDepsNum, applyIr2026, alreadyReceived13th, admissionDate, dismissalDate]);

  return (
    <section
      aria-label="Calculadora Trabalhista Completa"
      className="rounded-2xl border border-emerald-200/80 bg-white p-6 shadow-xs sm:p-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Calculadora Trabalhista Completa (Visão Integrada 2026)
            </h2>
            <p className="text-xs text-slate-600">
              Informe seu salário uma única vez e veja Salário Líquido, Férias, 13º e Rescisão lado a lado.
            </p>
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={applyIr2026}
            onChange={(e) => setApplyIr2026(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          IRRF 2026 (isento até R$ 5.000)
        </label>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="trab-comp-sal" className="block text-xs font-semibold text-slate-700">
            Salário Bruto Mensal
          </label>
          <CurrencyInput
            id="trab-comp-sal"
            value={salaryStr}
            onChange={setSalaryStr}
            error={salaryError}
          />
        </div>
        <div>
          <label htmlFor="trab-comp-adm" className="block text-xs font-semibold text-slate-700">
            Data de Admissão
          </label>
          <input
            id="trab-comp-adm"
            type="date"
            value={admissionDate}
            aria-invalid={Boolean(integrated && !integrated.rescisao.isValidDates)}
            onChange={(e) => setAdmissionDate(e.target.value)}
            className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm text-slate-900 focus:outline-none ${
              integrated && !integrated.rescisao.isValidDates
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                : 'border-slate-200 focus:border-emerald-500'
            }`}
          />
        </div>
        <div>
          <label htmlFor="trab-comp-dem" className="block text-xs font-semibold text-slate-700">
            Data de Referência / Saída
          </label>
          <input
            id="trab-comp-dem"
            type="date"
            value={dismissalDate}
            aria-invalid={Boolean(integrated && !integrated.rescisao.isValidDates)}
            onChange={(e) => setDismissalDate(e.target.value)}
            className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm text-slate-900 focus:outline-none ${
              integrated && !integrated.rescisao.isValidDates
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                : 'border-slate-200 focus:border-emerald-500'
            }`}
          />
        </div>
        <div>
          <label htmlFor="trab-comp-deps" className="block text-xs font-semibold text-slate-700">
            Dependentes (IRRF)
          </label>
          <input
            id="trab-comp-deps"
            type="number"
            min={0}
            max={15}
            value={dependents}
            aria-invalid={Boolean(depsError)}
            onChange={(e) => setDependents(e.target.value)}
            className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm text-slate-900 focus:outline-none ${
              depsError
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                : 'border-slate-200 focus:border-emerald-500'
            }`}
          />
          {depsError && (
            <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
              {depsError}
            </p>
          )}
        </div>
      </div>

      {integrated &&
        !integrated.rescisao.isValidDates &&
        (integrated.rescisao.dateValidation.admissionError ||
          integrated.rescisao.dateValidation.dismissalError) && (
          <div
            role="alert"
            className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>
              {integrated.rescisao.dateValidation.admissionError ??
                integrated.rescisao.dateValidation.dismissalError}
            </span>
          </div>
        )}

      {integrated ? (
        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Salário Líquido</span>
                <Briefcase className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                {formatBRL(integrated.net.netSalary)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                INSS −{formatBRL(integrated.net.inss)} • IRRF −{formatBRL(integrated.net.irrf)}
              </p>
            </div>
            <Link
              to="/ferramentas/clt-vs-pj"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              Comparar com PJ <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Férias (30 dias + 1/3)</span>
                <Sun className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                {formatBRL(integrated.ferias.netTotal)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Bruto {formatBRL(integrated.ferias.totalGross)} líquido após INSS/IR
              </p>
            </div>
            <Link
              to="/ferramentas/ferias-clt"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              Simular venda de 10 dias <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>13º Salário (12/12)</span>
                <Gift className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-xl font-bold text-slate-900 tabular-nums">
                {formatBRL(integrated.decimo.totalNet)}
              </p>
              <p className="mt-1 text-xs text-slate-600">
                1ª parc. {formatBRL(integrated.decimo.firstInstallment)} • 2ª parc.{' '}
                {formatBRL(integrated.decimo.secondInstallment)}
              </p>
            </div>
            <Link
              to="/ferramentas/decimo-terceiro"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
            >
              Ver proporcional <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
                <span>Rescisão s/ Justa Causa</span>
                <FileCheck2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              </div>
              {integrated.rescisao.isValidDates ? (
                <>
                  <p className="mt-2 text-xl font-bold text-emerald-800 tabular-nums">
                    {formatBRL(integrated.rescisao.netRescisao)}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm font-bold text-rose-700">
                  Corrija as datas acima
                </p>
              )}
              <p className="mt-1 text-xs text-slate-700">
                Com saque FGTS + 40%: <strong>{formatBRL(integrated.rescisao.totalWithFgts)}</strong>
              </p>
              {isDismissalFromDec20 && integrated.rescisao.isValidDates && (
                <label
                  role={alreadyReceived13th ? undefined : 'alert'}
                  className={`mt-2 flex cursor-pointer items-start gap-2 rounded-lg border px-2 py-1.5 text-xs leading-snug transition-colors ${
                    alreadyReceived13th
                      ? 'border-emerald-200 bg-white/80 text-slate-700'
                      : 'border-amber-300 bg-amber-50 text-amber-950'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={alreadyReceived13th}
                    onChange={(e) => setAlreadyReceived13th(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-emerald-600"
                  />
                  <span>
                    {alreadyReceived13th
                      ? '13º abatido (marcado como já pago). Desmarque para incluir.'
                      : 'Saída a partir de 20/dez: o 13º pode já ter sido pago. Já recebi.'}
                  </span>
                </label>
              )}
            </div>
            <Link
              to="/ferramentas/rescisao-clt"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
            >
              Detalhar TRCT e Seguro <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      ) : (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs font-medium text-amber-950"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            {salaryError
              ? salaryError
              : depsError
                ? `${depsError} Corrija o campo Dependentes para calcular o IRRF integrado.`
                : 'Preencha os campos destacados para ver todas as estimativas trabalhistas integradas.'}
          </span>
        </div>
      )}
    </section>
  );
}
