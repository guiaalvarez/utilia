import { AlertTriangle, ArrowRight, Building2, FileCode2, FileSpreadsheet, Info, Scale } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatBRL, formatPercentBR } from '../../utils/extrato/cleaner';
import {
  calculateReformaTransition,
  calculateSimplesHibrido,
  CurrentTaxRegime,
} from '../../utils/tributario/reformaTributaria';
import { CurrencyInput, MAX_CURRENCY_VALUE, parseMoneyInput } from '../common/CurrencyInput';

export function EmpresasDiagnosticoWidget() {
  const [revenueStr, setRevenueStr] = useState('50000,00');
  const [purchasesStr, setPurchasesStr] = useState('10000,00');
  const [regime, setRegime] = useState<CurrentTaxRegime>('presumido-servicos');

  const parsedRevenue = parseMoneyInput(revenueStr);
  const parsedPurchasesRaw = parseMoneyInput(purchasesStr);
  const purchases = parsedPurchasesRaw ?? 0;

  const revenueError = revenueStr.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedRevenue === null || parsedRevenue <= 0
      ? 'Informe um faturamento mensal maior que R$ 0,00.'
      : parsedRevenue > MAX_CURRENCY_VALUE
        ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
        : null;

  const purchasesError = purchasesStr.includes('-')
    ? 'Valores negativos não são permitidos.'
    : purchases > MAX_CURRENCY_VALUE
      ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
      : null;

  const isValid = !revenueError && !purchasesError && parsedRevenue !== null;

  const transition = useMemo(() => {
    if (!isValid || parsedRevenue === null) return null;
    return calculateReformaTransition({
      monthlyRevenue: parsedRevenue,
      creditablePurchases: purchases,
      currentRegime: regime,
      currentSubnationalRate: regime.endsWith('comercio') ? 18 : 5,
      sectorReduction: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
  }, [isValid, parsedRevenue, purchases, regime]);

  const simples = useMemo(() => {
    if (!isValid || parsedRevenue === null) return null;
    return calculateSimplesHibrido({
      monthlyRevenue: parsedRevenue,
      anexo: regime.endsWith('comercio') ? 'anexo1' : 'anexo3',
      creditablePurchases: purchases,
      clientType: 'b2b',
      sectorReduction: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
  }, [isValid, parsedRevenue, purchases, regime]);

  return (
    <section
      aria-label="Raio-X Fiscal 2027 para Empresas"
      className="rounded-3xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Raio-X Fiscal 2027 — Diagnóstico Rápido
            </h2>
            <p className="text-xs text-slate-600">
              Simule o faturamento da empresa e compare Carga Atual, Virada 01/03/2027, 2033 e Simples Nacional.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          CBS 10,4% + IBS 0,1% (mar/2027)
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="hub-emp-rev" className="block text-xs font-semibold text-slate-700">
            Faturamento mensal
          </label>
          <CurrencyInput
            id="hub-emp-rev"
            value={revenueStr}
            onChange={setRevenueStr}
            error={revenueError}
          />
        </div>
        <div>
          <label htmlFor="hub-emp-purch" className="block text-xs font-semibold text-slate-700">
            Compras c/ crédito / mês
          </label>
          <CurrencyInput
            id="hub-emp-purch"
            value={purchasesStr}
            onChange={setPurchasesStr}
            error={purchasesError}
          />
        </div>
        <div>
          <label htmlFor="hub-emp-regime" className="block text-xs font-semibold text-slate-700">
            Regime atual
          </label>
          <select
            id="hub-emp-regime"
            value={regime}
            onChange={(e) => setRegime(e.target.value as CurrentTaxRegime)}
            className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
          >
            <option value="presumido-servicos">Lucro Presumido — Serviços (ISS 5%)</option>
            <option value="presumido-comercio">Lucro Presumido — Comércio (ICMS 18%)</option>
            <option value="lucro-real-servicos">Lucro Real — Serviços (ISS 5%)</option>
            <option value="lucro-real-comercio">Lucro Real — Comércio (ICMS 18%)</option>
          </select>
        </div>
      </div>

      {!transition || !simples ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-bold">Diagnóstico suspenso — informe um faturamento válido</p>
            <p className="mt-0.5 text-amber-900">
              {purchases > 0 && (!parsedRevenue || parsedRevenue <= 0)
                ? 'Com faturamento zerado e compras com crédito, não há débito de CBS/IBS no mês — os créditos gerariam saldo credor ressarcível/compensável na apuração da Reforma.'
                : 'Informe um faturamento mensal maior que R$ 0,00 e valores não negativos para comparar 2026, 2027, 2033 e Simples Nacional.'}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="text-[11px] font-bold uppercase text-slate-600">Atual (2026)</span>
              <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                {formatBRL(transition.currentMonthlyTax)}/mês
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {formatPercentBR(transition.currentEffectiveRate, 2)} efetiva s/ consumo
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <span className="text-[11px] font-bold uppercase text-amber-900">A partir de 01/03/2027</span>
              <p className="mt-1 text-lg font-bold text-amber-950 tabular-nums">
                {formatBRL(transition.tax2027Monthly)}/mês
              </p>
              <p className="mt-0.5 text-xs text-amber-900">
                {transition.diff2027Monthly >= 0 ? '+' : ''}
                {formatBRL(transition.diff2027Monthly)}/mês vs atual
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
              <span className="text-[11px] font-bold uppercase text-emerald-900">Pleno 2033 (est.)</span>
              <p className="mt-1 text-lg font-bold text-emerald-950 tabular-nums">
                {formatBRL(transition.tax2033Monthly)}/mês
              </p>
              <p className="mt-0.5 text-xs text-emerald-900">
                Base por fora: {formatBRL(transition.tax2033PorForaMonthly)}/mês
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <span className="text-[11px] font-bold uppercase text-slate-600">Simples Nacional (DAS)</span>
              {simples.simplesCeilingExceeded ? (
                <>
                  <p className="mt-1 text-base font-bold text-rose-700">Não aplicável (&gt; R$ 4,8M)</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {simples.simplesImmediateExclusion
                      ? 'Exclusão no mês subsequente (> R$ 5,76M)'
                      : 'Exclusão em 1º/jan seguinte (LC 123/2006)'}
                  </p>
                </>
              ) : simples.requiresExternalSubnationalRate ? (
                <>
                  <p className="mt-1 text-base font-bold text-amber-800">Requer alíquota externa</p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Sublimite &gt; R$ 4,32M: informe {regime.endsWith('comercio') ? 'ICMS' : 'ISS'} no simulador completo
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">
                    {formatBRL(simples.porDentroTotalTax)}/mês
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Alíquota efetiva {formatPercentBR(simples.dasEffectiveRate, 2)}
                    {simples.subnationalRemainsInDasThisYear ? ' (sublimite: efeito ano seg.)' : ''}
                  </p>
                </>
              )}
            </div>
          </div>

          {(transition.creditSurplus2027 > 0 || transition.creditSurplus2033 > 0) && (
            <div
              role="status"
              className="mt-3 flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-950"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" aria-hidden="true" />
              <span>
                <strong>Saldo credor detectado:</strong> como as compras tributadas superam o
                faturamento, o débito de CBS/IBS zera e sobra crédito acumulado de{' '}
                <strong>{formatBRL(transition.creditSurplus2027)}/mês</strong> em 2027 e{' '}
                <strong>{formatBRL(transition.creditSurplus2033)}/mês</strong> em 2033 (compensável
                ou ressarcível conforme LC nº 214/2025).
              </span>
            </div>
          )}
        </>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <Link
          to="/ferramentas/reforma-tributaria"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
        >
          <Scale className="h-3.5 w-3.5" aria-hidden="true" />
          Abrir simulador completo (CNAE + PDF)
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        <Link
          to="/ferramentas/xml-nfe-excel"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
        >
          <FileCode2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Auditar lote XML NF-e (.zip)
        </Link>
        <Link
          to="/ferramentas/limpa-extrato"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
        >
          <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          Consolidar extratos OFX/CSV
        </Link>
      </div>
    </section>
  );
}
