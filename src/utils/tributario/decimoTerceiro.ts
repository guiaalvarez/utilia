import { calculateNetSalary } from './calculators';

export interface DecimoTerceiroInput {
  grossSalary: number;
  monthsWorked: number; // 1 to 12
  averageExtras: number;
  dependents: number;
  applyIr2026Exemption: boolean;
}

export interface DecimoTerceiroResult {
  baseSalary: number;
  monthsWorked: number;
  totalGross: number;
  firstInstallment: number; // Até 30/nov (50% bruto, sem descontos)
  inss: number;
  irrf: number;
  irrf2026Reduction: number;
  totalDiscounts: number;
  secondInstallment: number; // Até 20/dez (restante menos INSS e IRRF)
  totalNet: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function calculateDecimoTerceiro(input: DecimoTerceiroInput): DecimoTerceiroResult {
  const grossSalary = Math.max(0, input.grossSalary);
  const averageExtras = Math.max(0, input.averageExtras);
  const baseSalary = round2(grossSalary + averageExtras);
  const monthsWorked = Math.min(12, Math.max(1, Math.round(input.monthsWorked)));

  const totalGross = round2((baseSalary / 12) * monthsWorked);
  const firstInstallment = round2(totalGross / 2);

  const taxRes = calculateNetSalary(
    totalGross,
    Math.max(0, Math.floor(input.dependents)),
    0,
    input.applyIr2026Exemption,
  );

  const totalDiscounts = round2(taxRes.inss + taxRes.irrf);
  const totalNet = round2(Math.max(0, totalGross - totalDiscounts));
  const secondInstallment = round2(Math.max(0, totalNet - firstInstallment));

  return {
    baseSalary,
    monthsWorked,
    totalGross,
    firstInstallment,
    inss: taxRes.inss,
    irrf: taxRes.irrf,
    irrf2026Reduction: taxRes.irrf2026Reduction,
    totalDiscounts,
    secondInstallment,
    totalNet,
  };
}
