import { calculateNetSalary } from './calculators';
import { roundCurrency, subCurrency, sumCurrency } from './money';
import { DEFAULT_TAX_YEAR } from './taxConfigs';

export interface FeriasInput {
  grossSalary: number;
  vacationDays: number; // 10 to 30
  sellTenDays: boolean; // Abono pecuniário (10 dias)
  advanceFirstThirteenth: boolean; // Adiantamento da 1ª parcela do 13º
  /** Férias concedidas fora do período concessivo — pagamento em dobro (Art. 137 CLT) */
  isDoubleVacation?: boolean;
  averageExtras: number; // Média de horas extras / adicionais
  dependents: number;
  applyIr2026Exemption: boolean;
  taxYear?: number | string | Date;
}

export interface FeriasResult {
  taxYear: number;
  competenceId: string;
  effectivePeriodLabel: string;
  baseSalary: number;
  effectiveVacationDays: number;
  soldDays: number;
  vacationGross: number;
  vacationOneThird: number;
  /** Parcela indenizatória da dobra (Art. 137 CLT): isenta de INSS e IRRF (Lei 8.212/91 Art. 28 §9º "d" + ADI SRF 14/2005) */
  doubleVacationPenalty: number;
  /** 1/3 constitucional sobre a dobra (isento de INSS e IRRF) */
  doubleVacationOneThird: number;
  taxableBase: number;
  abonoPecuniario: number;
  abonoOneThird: number;
  thirteenthAdvance: number;
  inss: number;
  irrf: number;
  irrf2026Reduction: number;
  totalGross: number;
  totalDiscounts: number;
  netTotal: number;
}

export function calculateFeriasClt(input: FeriasInput): FeriasResult {
  const grossSalary = roundCurrency(Math.max(0, input.grossSalary));
  const averageExtras = roundCurrency(Math.max(0, input.averageExtras));
  const baseSalary = sumCurrency(grossSalary, averageExtras);

  const soldDays = input.sellTenDays ? 10 : 0;
  const maxDays = input.sellTenDays ? 20 : 30;
  const effectiveVacationDays = Math.min(maxDays, Math.max(5, Math.round(input.vacationDays)));

  const vacationGross = roundCurrency((baseSalary / 30) * effectiveVacationDays);
  const vacationOneThird = roundCurrency(vacationGross / 3);
  const taxableBase = sumCurrency(vacationGross, vacationOneThird);

  // Dobra do Art. 137 da CLT + 1/3 sobre a dobra: natureza indenizatória (isentos de INSS, FGTS e IRRF)
  const doubleVacationPenalty = input.isDoubleVacation ? vacationGross : 0;
  const doubleVacationOneThird = input.isDoubleVacation ? vacationOneThird : 0;

  // Abono pecuniário (10 dias) + 1/3 sobre abono são isentos de INSS e IRRF (Art. 143 CLT + Súmula 386 STJ)
  const abonoPecuniario = input.sellTenDays ? roundCurrency((baseSalary / 30) * 10) : 0;
  const abonoOneThird = input.sellTenDays ? roundCurrency(abonoPecuniario / 3) : 0;

  // Adiantamento da 1ª parcela do 13º (50% do salário base, sem desconto de INSS/IRRF)
  const thirteenthAdvance = input.advanceFirstThirteenth ? roundCurrency(baseSalary / 2) : 0;

  const taxRes = calculateNetSalary(
    taxableBase,
    Math.max(0, Math.floor(input.dependents)),
    0,
    input.applyIr2026Exemption,
    input.taxYear ?? DEFAULT_TAX_YEAR,
  );

  const totalGross = sumCurrency(
    vacationGross,
    vacationOneThird,
    doubleVacationPenalty,
    doubleVacationOneThird,
    abonoPecuniario,
    abonoOneThird,
    thirteenthAdvance,
  );
  const totalDiscounts = sumCurrency(taxRes.inss, taxRes.irrf);
  const netTotal = Math.max(0, subCurrency(totalGross, totalDiscounts));

  return {
    taxYear: taxRes.taxYear,
    competenceId: taxRes.competenceId,
    effectivePeriodLabel: taxRes.effectivePeriodLabel,
    baseSalary,
    effectiveVacationDays,
    soldDays,
    vacationGross,
    vacationOneThird,
    doubleVacationPenalty,
    doubleVacationOneThird,
    taxableBase,
    abonoPecuniario,
    abonoOneThird,
    thirteenthAdvance,
    inss: taxRes.inss,
    irrf: taxRes.irrf,
    irrf2026Reduction: taxRes.irrf2026Reduction,
    totalGross,
    totalDiscounts,
    netTotal,
  };
}
