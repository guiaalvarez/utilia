import { calculateNetSalary } from './calculators';

export interface FeriasInput {
  grossSalary: number;
  vacationDays: number; // 10 to 30
  sellTenDays: boolean; // Abono pecuniário (10 dias)
  advanceFirstThirteenth: boolean; // Adiantamento da 1ª parcela do 13º
  averageExtras: number; // Média de horas extras / adicionais
  dependents: number;
  applyIr2026Exemption: boolean;
}

export interface FeriasResult {
  baseSalary: number;
  effectiveVacationDays: number;
  soldDays: number;
  vacationGross: number;
  vacationOneThird: number;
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

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateFeriasClt(input: FeriasInput): FeriasResult {
  const grossSalary = Math.max(0, input.grossSalary);
  const averageExtras = Math.max(0, input.averageExtras);
  const baseSalary = round2(grossSalary + averageExtras);

  const soldDays = input.sellTenDays ? 10 : 0;
  const maxDays = input.sellTenDays ? 20 : 30;
  const effectiveVacationDays = Math.min(maxDays, Math.max(5, Math.round(input.vacationDays)));

  const vacationGross = round2((baseSalary / 30) * effectiveVacationDays);
  const vacationOneThird = round2(vacationGross / 3);
  const taxableBase = round2(vacationGross + vacationOneThird);

  // Abono pecuniário (10 dias) + 1/3 sobre abono são isentos de INSS e IRRF
  const abonoPecuniario = input.sellTenDays ? round2((baseSalary / 30) * 10) : 0;
  const abonoOneThird = input.sellTenDays ? round2(abonoPecuniario / 3) : 0;

  // Adiantamento da 1ª parcela do 13º (50% do salário base, sem desconto de INSS/IRRF)
  const thirteenthAdvance = input.advanceFirstThirteenth ? round2(baseSalary / 2) : 0;

  const taxRes = calculateNetSalary(
    taxableBase,
    Math.max(0, Math.floor(input.dependents)),
    0,
    input.applyIr2026Exemption,
  );

  const totalGross = round2(
    vacationGross + vacationOneThird + abonoPecuniario + abonoOneThird + thirteenthAdvance,
  );
  const totalDiscounts = round2(taxRes.inss + taxRes.irrf);
  const netTotal = round2(Math.max(0, totalGross - totalDiscounts));

  return {
    baseSalary,
    effectiveVacationDays,
    soldDays,
    vacationGross,
    vacationOneThird,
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
