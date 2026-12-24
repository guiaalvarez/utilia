import { calculateNetSalary } from './calculators';
import { roundCurrency, subCurrency, sumCurrency } from './money';
import { DEFAULT_TAX_YEAR } from './taxConfigs';

export interface DecimoTerceiroInput {
  grossSalary: number;
  monthsWorked: number; // 1 to 12
  averageExtras: number;
  dependents: number;
  applyIr2026Exemption: boolean;
  taxYear?: number | string | Date;
}

export interface DecimoTerceiroResult {
  taxYear: number;
  competenceId: string;
  effectivePeriodLabel: string;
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

export function calculateDecimoTerceiro(input: DecimoTerceiroInput): DecimoTerceiroResult {
  const grossSalary = roundCurrency(Math.max(0, input.grossSalary));
  const averageExtras = roundCurrency(Math.max(0, input.averageExtras));
  const baseSalary = sumCurrency(grossSalary, averageExtras);
  const monthsWorked = Math.min(12, Math.max(1, Math.round(input.monthsWorked)));

  const totalGross = roundCurrency((baseSalary / 12) * monthsWorked);
  const firstInstallment = roundCurrency(totalGross / 2);

  const taxRes = calculateNetSalary(
    totalGross,
    Math.max(0, Math.floor(input.dependents)),
    0,
    input.applyIr2026Exemption,
    input.taxYear ?? DEFAULT_TAX_YEAR,
  );

  const totalDiscounts = sumCurrency(taxRes.inss, taxRes.irrf);
  const totalNet = Math.max(0, subCurrency(totalGross, totalDiscounts));
  const secondInstallment = Math.max(0, subCurrency(totalNet, firstInstallment));

  return {
    taxYear: taxRes.taxYear,
    competenceId: taxRes.competenceId,
    effectivePeriodLabel: taxRes.effectivePeriodLabel,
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
