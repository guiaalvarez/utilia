import { calculateNetSalary, calculateProgressiveInss } from './calculators';
import { mulCurrency, roundCurrency, subCurrency, sumCurrency } from './money';
import {
  DEFAULT_TAX_YEAR,
  getTaxYearConfig,
  resolveTaxConfig,
  TAX_CONFIG_2026,
  TaxConfigResolutionStatus,
} from './taxConfigs';

export type RescisaoReason =
  | 'sem-justa-causa'
  | 'rescisao-indireta'
  | 'pedido-demissao'
  | 'acordo-mutuo'
  | 'justa-causa'
  | 'termino-experiencia';

export type NoticeType = 'indenizado' | 'trabalhado' | 'nao-cumprido';

export type FgtsModality = 'saque-rescisao' | 'saque-aniversario';

export type FgtsFineBaseSource =
  | 'informed'
  | 'estimated-historical'
  | 'estimated-due-to-withdrawals'
  | 'assumed-from-available-unconfirmed';

export interface RescisaoDateValidation {
  valid: boolean;
  admissionError: string | null;
  dismissalError: string | null;
  datesInverted: boolean;
  isDismissalFuture: boolean;
  futureWarning: string | null;
  admission: Date | null;
  dismissal: Date | null;
}

export interface RescisaoInput {
  grossSalary: number;
  admissionDate: string; // YYYY-MM-DD
  dismissalDate: string; // YYYY-MM-DD
  reason: RescisaoReason;
  noticeType: NoticeType;
  expiredVacationsCount: 0 | 1 | 2;
  /** Opcional: férias vencidas com período concessivo expirado (pagamento em dobro — Art. 137 CLT) */
  expiredVacationsDoubleCount?: 0 | 1 | 2;
  /** Campo legado/compatibilidade: quando `fgtsAvailableBalance` não é informado, atua como saldo atual */
  fgtsBalance: number;
  /** Saldo atualmente disponível na conta vinculada do FGTS (pode ser menor que a base da multa se houve saques) */
  fgtsAvailableBalance?: number;
  /** Base histórica de depósitos para fins rescisórios ("Saldo para Fins Rescisórios" do extrato Caixa) */
  fgtsFineBaseBalance?: number;
  /** Indica se o trabalhador já realizou saques anteriores (Saque-Aniversário, moradia etc.) */
  hadPriorFgtsWithdrawals?: boolean;
  /** Modalidade de saque do FGTS (padrão: 'saque-rescisao') */
  fgtsModality?: FgtsModality;
  dependents: number;
  applyIr2026Exemption: boolean;
  alreadyReceivedYearThirteenth?: boolean;
  /** Opcional: força ano/competência da tabela INSS/IRRF. Quando omitido, usa a data de desligamento. */
  taxYear?: number | string | Date;
  /** Opcional (útil em testes determinísticos): data atual de referência (YYYY-MM-DD) para detectar datas futuras */
  referenceTodayIso?: string;
}

export interface RescisaoLineItem {
  label: string;
  detail: string;
  amount: number;
  kind: 'provento' | 'desconto';
}

export interface FgtsEstimateBreakdown {
  monthlyDeposits: number;
  thirteenthDeposits: number;
  rescisoryDeposit: number;
  priorMonthsCounted: number;
  priorThirteenthAvos: number;
}

export interface RescisaoResult {
  isValidDates: boolean;
  dateValidation: RescisaoDateValidation;
  appliedTaxYear: number;
  appliedCompetenceId: string;
  appliedPeriodLabel: string;
  taxConfigStatus: TaxConfigResolutionStatus;
  taxUnavailableReason: string | null;
  requestedTaxYear: number;
  taxYearFallback: boolean;
  datesInverted: boolean;
  tenureImplausible: boolean;
  workedDaysInMonth: number;
  fullYearsWorked: number;
  totalMonthsApprox: number;
  noticeDays: number;
  thirteenthMonths: number;
  proportionalVacationMonths: number;
  /** Períodos aquisitivos completos atingidos especificamente pela projeção do aviso prévio indenizado */
  projectedCompletedVacationPeriods: number;
  items: RescisaoLineItem[];
  totalProventos: number;
  totalDescontos: number;
  netRescisao: number;
  fgtsModality: FgtsModality;
  /** Saldo disponível na conta vinculada + depósito rescisório de 8% */
  fgtsAvailableBalance: number;
  /** Base histórica de cálculo da multa rescisória ("fins rescisórios") + depósito rescisório de 8% */
  fgtsFineBaseBalance: number;
  /** Depósito de 8% sobre saldo de salário, 13º proporcional e aviso prévio indenizado (Súmula 305 TST) */
  fgtsRescisaoDeposit: number;
  /** Alias retrocompatível para `fgtsFineBaseBalance` */
  fgtsEstimatedBalance: number;
  fgtsFineBaseSource: FgtsFineBaseSource;
  isFgtsAvailableEstimated: boolean;
  isFgtsFineBaseEstimated: boolean;
  fgtsFineBaseWarning: string | null;
  fgtsEstimateBreakdown: FgtsEstimateBreakdown;
  fgtsPenaltyRate: number;
  fgtsPenaltyAmount: number;
  /** Valor efetivamente liberado para saque observando motivo e modalidade (Saque-Rescisão vs Saque-Aniversário) */
  fgtsWithdrawable: number;
  /** Valor do FGTS que permanece retido na conta vinculada (ex.: saldo principal no Saque-Aniversário ou 20% no acordo) */
  fgtsRetainedBalance: number;
  totalWithFgts: number;
  hasUnemploymentInsurance: boolean;
}

export const RESCISAO_REASON_LABELS: Record<RescisaoReason, string> = {
  'sem-justa-causa': 'Demissão sem justa causa (iniciativa da empresa)',
  'rescisao-indireta': 'Rescisão indireta (falta grave da empresa — Art. 483 CLT)',
  'pedido-demissao': 'Pedido de demissão (iniciativa do empregado)',
  'acordo-mutuo': 'Acordo mútuo (Art. 484-A da CLT)',
  'justa-causa': 'Demissão por justa causa',
  'termino-experiencia': 'Término de contrato de experiência no prazo',
};

/**
 * Faz parsing estrito de uma data ISO (YYYY-MM-DD) em UTC.
 * Rejeita strings vazias, formatos inválidos e datas inexistentes que o Date do JS
 * normalizaria silenciosamente (como 2026-02-31 ou 2025-02-29).
 */
export function parseStrictIsoDateUTC(iso: string): Date | null {
  if (typeof iso !== 'string') return null;
  const trimmed = iso.trim();
  const m = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(d.getTime()) ||
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  return d;
}

/**
 * Valida rigorosamente admissão e desligamento, sem jamais recorrer a datas padrão silenciosas.
 */
export function validateRescisaoDates(
  admissionDate: string,
  dismissalDate: string,
  referenceTodayIso?: string,
): RescisaoDateValidation {
  let admissionError: string | null = null;
  let dismissalError: string | null = null;

  const trimmedAdm = typeof admissionDate === 'string' ? admissionDate.trim() : '';
  const trimmedDis = typeof dismissalDate === 'string' ? dismissalDate.trim() : '';

  const admission = trimmedAdm ? parseStrictIsoDateUTC(trimmedAdm) : null;
  const dismissal = trimmedDis ? parseStrictIsoDateUTC(trimmedDis) : null;

  if (!trimmedAdm) {
    admissionError = 'Informe a data de admissão.';
  } else if (!admission) {
    admissionError = 'Data de admissão inválida ou inexistente no calendário.';
  }

  if (!trimmedDis) {
    dismissalError = 'Informe a data de demissão.';
  } else if (!dismissal) {
    dismissalError = 'Data de demissão inválida ou inexistente no calendário.';
  }

  let datesInverted = false;
  if (admission && dismissal && dismissal < admission) {
    datesInverted = true;
    dismissalError = 'A data de demissão deve ser igual ou posterior à data de admissão.';
  }

  const todayDate = referenceTodayIso
    ? parseStrictIsoDateUTC(referenceTodayIso)
    : (() => {
        const now = new Date();
        return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      })();

  const isDismissalFuture = Boolean(dismissal && todayDate && dismissal > todayDate);
  const futureWarning = isDismissalFuture
    ? 'A data de demissão é futura: o resultado tem caráter projetivo e pode mudar caso haja alteração de salário ou atualização das tabelas oficiais.'
    : null;

  const valid = Boolean(admission && dismissal && !admissionError && !dismissalError && !datesInverted);

  return {
    valid,
    admissionError,
    dismissalError,
    datesInverted,
    isDismissalFuture,
    futureWarning,
    admission,
    dismissal,
  };
}

function addDaysUTC(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

/**
 * Soma meses civis preservando o dia de aniversário (ajustando para o último dia do mês
 * quando necessário, ex.: 31/jan + 1 mês → 28 ou 29/fev).
 */
function addCalendarMonthsUTC(base: Date, monthsToAdd: number): Date {
  const year = base.getUTCFullYear();
  const month = base.getUTCMonth() + monthsToAdd;
  const targetYear = year + Math.floor(month / 12);
  const targetMonth = ((month % 12) + 12) % 12;
  const lastDayOfTarget = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const day = Math.min(base.getUTCDate(), lastDayOfTarget);
  return new Date(Date.UTC(targetYear, targetMonth, day));
}

function calcFullYears(start: Date, end: Date): number {
  let years = end.getUTCFullYear() - start.getUTCFullYear();
  const mDiff = end.getUTCMonth() - start.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && end.getUTCDate() < start.getUTCDate())) {
    years--;
  }
  return Math.max(0, years);
}

/**
 * Counts months with >= 15 worked days in a single calendar year (Lei nº 4.090/1962, Art. 1º §2º).
 */
function calcAvosInYear(year: number, start: Date, end: Date): number {
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31));
  const effStart = start > yearStart ? start : yearStart;
  const effEnd = end < yearEnd ? end : yearEnd;
  if (effEnd < effStart) return 0;

  let count = 0;
  for (let m = effStart.getUTCMonth(); m <= effEnd.getUTCMonth(); m++) {
    const daysInMonth = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    const firstDay = m === effStart.getUTCMonth() ? effStart.getUTCDate() : 1;
    const lastDay = m === effEnd.getUTCMonth() ? effEnd.getUTCDate() : daysInMonth;
    if (lastDay - firstDay + 1 >= 15) count++;
  }
  return Math.min(12, count);
}

/**
 * Conta avos de férias proporcionais no período aquisitivo corrente mês a mês de calendário
 * (CLT Art. 146, parágrafo único: fração igual ou superior a 15 dias = 1/12 avo),
 * eliminando o desvio de meses de 31 dias e anos bissextos presente na divisão simples por 30.
 */
function calcProportionalVacationMonths(admission: Date, end: Date): number {
  if (end < admission) return 0;
  const fullYears = calcFullYears(admission, end);
  const periodStart = addCalendarMonthsUTC(admission, fullYears * 12);

  let fullMonths = 0;
  while (fullMonths < 12) {
    // Um mês aquisitivo completo vai do dia-aniversário até a véspera do próximo aniversário
    const nextMonthStart = addCalendarMonthsUTC(periodStart, fullMonths + 1);
    const monthCompleteEnd = addDaysUTC(nextMonthStart, -1);
    if (end >= monthCompleteEnd) {
      fullMonths++;
    } else {
      break;
    }
  }

  if (fullMonths >= 12) return 12;

  const partialStart = addCalendarMonthsUTC(periodStart, fullMonths);
  const remainingDays =
    Math.floor((end.getTime() - partialStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  const avos = fullMonths + (remainingDays >= 15 ? 1 : 0);
  return Math.min(12, Math.max(0, avos));
}

export type UnemploymentRequestNumber = 1 | 2 | 3;

export interface SeguroDesempregoResult {
  taxYear: number;
  eligible: boolean;
  reasonIfIneligible: string | null;
  installments: number;
  installmentsReason: string;
  installmentAmount: number;
  totalEstimated: number;
  bracketLabel: string;
}

export const SEGURO_DESEMPREGO_2026 = TAX_CONFIG_2026.seguroDesemprego;

function formatPtCurrency(v: number): string {
  return v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function calculateSeguroDesemprego(input: {
  averageSalaryLast3Months: number;
  monthsWorked: number;
  requestNumber: UnemploymentRequestNumber;
  taxYear?: number | string | Date;
}): SeguroDesempregoResult {
  const config = getTaxYearConfig(input.taxYear ?? DEFAULT_TAX_YEAR);
  const sd = config.seguroDesemprego;
  const avg = roundCurrency(Math.max(0, input.averageSalaryLast3Months));
  const months = Math.max(0, Math.floor(input.monthsWorked));
  const req = input.requestNumber;

  let installments = 0;
  let installmentsReason = '';
  let reasonIfIneligible: string | null = null;

  if (req === 1) {
    if (months < 12) {
      reasonIfIneligible =
        'Na 1ª solicitação, a lei exige no mínimo 12 meses trabalhados nos últimos 18 meses.';
    } else if (months < 24) {
      installments = 4;
      installmentsReason = `4 parcelas: 1ª solicitação com 12 a 23 meses trabalhados (${months} meses informados).`;
    } else {
      installments = 5;
      installmentsReason = `5 parcelas: 1ª solicitação com 24 meses ou mais trabalhados (${months} meses informados).`;
    }
  } else if (req === 2) {
    if (months < 9) {
      reasonIfIneligible =
        'Na 2ª solicitação, a lei exige no mínimo 9 meses trabalhados nos últimos 12 meses.';
    } else if (months < 12) {
      installments = 3;
      installmentsReason = `3 parcelas: 2ª solicitação com 9 a 11 meses trabalhados (${months} meses informados).`;
    } else if (months < 24) {
      installments = 4;
      installmentsReason = `4 parcelas: 2ª solicitação com 12 a 23 meses trabalhados (${months} meses informados).`;
    } else {
      installments = 5;
      installmentsReason = `5 parcelas: 2ª solicitação com 24 meses ou mais trabalhados (${months} meses informados).`;
    }
  } else {
    if (months < 6) {
      reasonIfIneligible =
        'A partir da 3ª solicitação, a lei exige no mínimo 6 meses trabalhados imediatamente antes da dispensa.';
    } else if (months < 12) {
      installments = 3;
      installmentsReason = `3 parcelas: 3ª+ solicitação com 6 a 11 meses trabalhados (${months} meses informados).`;
    } else if (months < 24) {
      installments = 4;
      installmentsReason = `4 parcelas: 3ª+ solicitação com 12 a 23 meses trabalhados (${months} meses informados).`;
    } else {
      installments = 5;
      installmentsReason = `5 parcelas: 3ª+ solicitação com 24 meses ou mais trabalhados (${months} meses informados).`;
    }
  }

  if (installments === 0 || avg <= 0) {
    return {
      taxYear: config.year,
      eligible: false,
      reasonIfIneligible: reasonIfIneligible ?? 'Informe um salário maior que zero.',
      installments: 0,
      installmentsReason: '',
      installmentAmount: 0,
      totalEstimated: 0,
      bracketLabel: '—',
    };
  }

  let installmentAmount = 0;
  let bracketLabel = '';
  if (avg <= sd.bracket1Max) {
    installmentAmount = Math.max(sd.minWage, mulCurrency(avg, sd.bracket1Rate));
    bracketLabel = `Faixa 1 (80% da média, piso de R$ ${formatPtCurrency(sd.minWage)})`;
  } else if (avg <= sd.bracket2Max) {
    const excess = subCurrency(avg, sd.bracket1Max);
    installmentAmount = sumCurrency(sd.bracket2Base, mulCurrency(excess, sd.bracket2Rate));
    bracketLabel = `Faixa 2 (R$ ${formatPtCurrency(sd.bracket2Base)} + 50% do excedente de R$ ${formatPtCurrency(sd.bracket1Max)})`;
  } else {
    installmentAmount = sd.ceiling;
    bracketLabel = `Faixa 3 — Teto oficial ${config.year} (R$ ${formatPtCurrency(sd.ceiling)})`;
  }

  return {
    taxYear: config.year,
    eligible: true,
    reasonIfIneligible: null,
    installments,
    installmentsReason,
    installmentAmount,
    totalEstimated: mulCurrency(installmentAmount, installments),
    bracketLabel,
  };
}

/** Alias retrocompatível para chamadas existentes. */
export function calculateSeguroDesemprego2026(input: {
  averageSalaryLast3Months: number;
  monthsWorked: number;
  requestNumber: UnemploymentRequestNumber;
  taxYear?: number | string | Date;
}): SeguroDesempregoResult {
  return calculateSeguroDesemprego(input);
}

export interface RescisaoDateComparisonItem {
  label: string;
  dateIso: string;
  dateBR: string;
  netRescisao: number;
  totalWithFgts: number;
  diffNetVsSelected: number;
  diffTotalVsSelected: number;
  note: string;
}

function formatIsoUTC(d: Date): string {
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatBrUTC(d: Date): string {
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy}`;
}

/**
 * Compara o impacto financeiro da data de desligamento:
 * último dia do mês atual vs 1º dia do mês seguinte vs dia 15 do mês seguinte (regra dos 15 dias da CLT).
 */
export function compareRescisaoDates(input: RescisaoInput): RescisaoDateComparisonItem[] {
  const validation = validateRescisaoDates(
    input.admissionDate,
    input.dismissalDate,
    input.referenceTodayIso,
  );
  if (!validation.valid || !validation.dismissal || input.grossSalary <= 0) return [];
  const baseDate = validation.dismissal;

  const currentResult = calculateRescisaoClt(input);
  const year = baseDate.getUTCFullYear();
  const month = baseDate.getUTCMonth();

  const lastDayCurrentMonth = new Date(Date.UTC(year, month + 1, 0));
  const firstDayNextMonth = new Date(Date.UTC(year, month + 1, 1));
  const fifteenthNextMonth = new Date(Date.UTC(year, month + 1, 15));

  const crossesYearIntoNext = firstDayNextMonth.getUTCFullYear() > year;

  const candidates = [
    {
      label: 'Último dia do mês',
      date: lastDayCurrentMonth,
      note: crossesYearIntoNext
        ? `Fecha o mês inteiro em ${year} (inclui 13º proporcional de ${year} se ainda não recebido).`
        : 'Fecha o mês inteiro no saldo de salário (sem abrir novo mês).',
    },
    {
      label: '1º dia do mês seguinte',
      date: firstDayNextMonth,
      note: crossesYearIntoNext
        ? `Virada de ano (${firstDayNextMonth.getUTCFullYear()}): o 13º de ${year} já teria sido pago até 20/12 (por isso não entra novamente nesta rescisão de janeiro) e 1 dia não gera avo do novo ano.`
        : input.alreadyReceivedYearThirteenth
          ? 'Apenas 1 dia no novo mês (não alcança 15 dias para novo avo de férias; 13º deste ano já recebido).'
          : 'Apenas 1 dia no novo mês (não alcança 15 dias para novo avo de 13º/férias).',
    },
    {
      label: 'Dia 15 do mês seguinte',
      date: fifteenthNextMonth,
      note: crossesYearIntoNext
        ? `Virada de ano (${fifteenthNextMonth.getUTCFullYear()}): 13º de ${year} já pago em dez/${year}; 15 dias em janeiro garantem +1/12 de 13º e férias de ${fifteenthNextMonth.getUTCFullYear()}.`
        : input.alreadyReceivedYearThirteenth
          ? 'Completa 15 dias no mês seguinte: garante +1/12 avo de férias proporcionais (13º deste ano já recebido).'
          : 'Completa 15 dias no mês seguinte: garante +1/12 avo de 13º e férias proporcionais.',
    },
  ];

  return candidates.map((c) => {
    const iso = formatIsoUTC(c.date);
    const res = calculateRescisaoClt({ ...input, dismissalDate: iso });
    return {
      label: c.label,
      dateIso: iso,
      dateBR: formatBrUTC(c.date),
      netRescisao: res.netRescisao,
      totalWithFgts: res.totalWithFgts,
      diffNetVsSelected: subCurrency(res.netRescisao, currentResult.netRescisao),
      diffTotalVsSelected: subCurrency(res.totalWithFgts, currentResult.totalWithFgts),
      note: c.note,
    };
  });
}

export function calculateRescisaoClt(input: RescisaoInput): RescisaoResult {
  const salary = roundCurrency(Math.max(0, input.grossSalary));
  const fgtsModality: FgtsModality = input.fgtsModality ?? 'saque-rescisao';
  const dateValidation = validateRescisaoDates(
    input.admissionDate,
    input.dismissalDate,
    input.referenceTodayIso,
  );

  // Jamais usa datas padrão silenciosas quando admissão ou demissão estiverem vazias, inexistentes ou invertidas
  if (!dateValidation.valid || !dateValidation.admission || !dateValidation.dismissal) {
    const fallbackTax = resolveTaxConfig(input.taxYear ?? DEFAULT_TAX_YEAR);
    return {
      isValidDates: false,
      dateValidation,
      appliedTaxYear: fallbackTax.config.year,
      appliedCompetenceId: fallbackTax.competenceId,
      appliedPeriodLabel: fallbackTax.effectivePeriodLabel,
      taxConfigStatus: fallbackTax.status,
      taxUnavailableReason: fallbackTax.unavailableReason,
      requestedTaxYear: fallbackTax.requestedYear,
      taxYearFallback: fallbackTax.isFallback,
      datesInverted: dateValidation.datesInverted,
      tenureImplausible: false,
      workedDaysInMonth: 0,
      fullYearsWorked: 0,
      totalMonthsApprox: 0,
      noticeDays: 0,
      thirteenthMonths: 0,
      proportionalVacationMonths: 0,
      projectedCompletedVacationPeriods: 0,
      items: [],
      totalProventos: 0,
      totalDescontos: 0,
      netRescisao: 0,
      fgtsModality,
      fgtsAvailableBalance: 0,
      fgtsFineBaseBalance: 0,
      fgtsRescisaoDeposit: 0,
      fgtsEstimatedBalance: 0,
      fgtsFineBaseSource: 'estimated-historical',
      isFgtsAvailableEstimated: false,
      isFgtsFineBaseEstimated: false,
      fgtsFineBaseWarning: null,
      fgtsEstimateBreakdown: {
        monthlyDeposits: 0,
        thirteenthDeposits: 0,
        rescisoryDeposit: 0,
        priorMonthsCounted: 0,
        priorThirteenthAvos: 0,
      },
      fgtsPenaltyRate: 0,
      fgtsPenaltyAmount: 0,
      fgtsWithdrawable: 0,
      fgtsRetainedBalance: 0,
      totalWithFgts: 0,
      hasUnemploymentInsurance: false,
    };
  }

  const admission = dateValidation.admission;
  const dismissal = dateValidation.dismissal;
  const datesInverted = false;

  const taxReference = input.taxYear ?? dismissal;
  const resolvedTax = resolveTaxConfig(taxReference);
  const taxYear = resolvedTax.config.year;

  const fullYearsWorked = calcFullYears(admission, dismissal);
  const tenureImplausible = fullYearsWorked > 50 || admission.getUTCFullYear() < 1950;
  const totalDaysWorked = Math.max(
    1,
    Math.floor((dismissal.getTime() - admission.getTime()) / (1000 * 60 * 60 * 24)) + 1,
  );
  const totalMonthsApprox = Math.max(1, Math.round(totalDaysWorked / 30.4375));

  const daysInDismissalMonth = new Date(
    Date.UTC(dismissal.getUTCFullYear(), dismissal.getUTCMonth() + 1, 0),
  ).getUTCDate();
  const workedDaysInMonth = Math.min(30, dismissal.getUTCDate());
  const salaryBalance = roundCurrency(
    (salary / Math.min(30, daysInDismissalMonth)) * workedDaysInMonth,
  );

  // Lei 12.506/2011: 30 dias + 3 dias por ano completo trabalhado (máximo 90 dias)
  const legalNoticeDays = Math.min(90, 30 + fullYearsWorked * 3);
  const isEmployerTerminationWithFullRights =
    input.reason === 'sem-justa-causa' || input.reason === 'rescisao-indireta';

  const hasIndemnifiedNotice =
    (isEmployerTerminationWithFullRights &&
      (input.reason === 'rescisao-indireta' || input.noticeType === 'indenizado')) ||
    (input.reason === 'acordo-mutuo' && input.noticeType === 'indenizado');

  const noticeDays = hasIndemnifiedNotice ? legalNoticeDays : 0;
  // Projeção do aviso prévio indenizado conta para 13º e férias proporcionais (Art. 487 §1º CLT)
  const projectedEnd = hasIndemnifiedNotice ? addDaysUTC(dismissal, noticeDays) : dismissal;

  const items: RescisaoLineItem[] = [];

  // 1. Saldo de salário (todos os motivos)
  if (salaryBalance > 0) {
    items.push({
      label: 'Saldo de salário',
      detail: `${workedDaysInMonth} ${workedDaysInMonth === 1 ? 'dia trabalhado' : 'dias trabalhados'} no mês`,
      amount: salaryBalance,
      kind: 'provento',
    });
  }

  // 2. Aviso prévio indenizado (integral na sem justa causa/rescisão indireta, ou 50% no acordo mútuo)
  let noticeAmount = 0;
  if (hasIndemnifiedNotice) {
    const fullNoticeValue = roundCurrency((salary / 30) * legalNoticeDays);
    if (input.reason === 'acordo-mutuo') {
      noticeAmount = mulCurrency(fullNoticeValue, 0.5);
      items.push({
        label: 'Aviso prévio indenizado (50%)',
        detail: `Metade de ${legalNoticeDays} dias (Art. 484-A CLT — isento de INSS/IRRF)`,
        amount: noticeAmount,
        kind: 'provento',
      });
    } else {
      const extraNoticeDays = Math.min(60, fullYearsWorked * 3);
      noticeAmount = fullNoticeValue;
      items.push({
        label: 'Aviso prévio indenizado',
        detail: `${legalNoticeDays} dias (30 + ${extraNoticeDays} dias proporcionais — isento de INSS/IRRF)`,
        amount: noticeAmount,
        kind: 'provento',
      });
    }
  }

  // 3. 13º salário proporcional (exceto justa causa)
  const dismissalYear = dismissal.getUTCFullYear();
  const projectedYear = projectedEnd.getUTCFullYear();
  let avosDismissalYear = 0;
  let avosNextYear = 0;
  if (input.reason !== 'justa-causa') {
    avosDismissalYear = input.alreadyReceivedYearThirteenth
      ? 0
      : calcAvosInYear(dismissalYear, admission, projectedEnd);
    if (projectedYear > dismissalYear) {
      avosNextYear = calcAvosInYear(projectedYear, admission, projectedEnd);
    }
  }
  const thirteenthMonths = avosDismissalYear + avosNextYear;
  const thirteenthDismissalYearAmount =
    avosDismissalYear > 0 ? roundCurrency((salary / 12) * avosDismissalYear) : 0;
  const thirteenthNextYearAmount =
    avosNextYear > 0 ? roundCurrency((salary / 12) * avosNextYear) : 0;
  const thirteenthAmount = sumCurrency(thirteenthDismissalYearAmount, thirteenthNextYearAmount);

  if (thirteenthAmount > 0) {
    const thirteenthDetail =
      avosDismissalYear > 0 && avosNextYear > 0
        ? `${avosDismissalYear}/12 de ${dismissalYear} + ${avosNextYear}/12 de ${projectedYear} (projeção do aviso)`
        : avosNextYear > 0 && avosDismissalYear === 0
          ? `${avosNextYear}/12 de ${projectedYear} (projeção do aviso — ${dismissalYear} já pago)`
          : `${thirteenthMonths}/12 avos em ${dismissalYear}${hasIndemnifiedNotice ? ' (com projeção do aviso)' : ''}`;
    items.push({
      label: '13º salário proporcional',
      detail: thirteenthDetail,
      amount: thirteenthAmount,
      kind: 'provento',
    });
  } else if (input.reason !== 'justa-causa' && input.alreadyReceivedYearThirteenth) {
    items.push({
      label: '13º salário — já recebido',
      detail: `Parcela de ${dismissalYear} marcada como já recebida (abatida desta rescisão)`,
      amount: 0,
      kind: 'provento',
    });
  }

  // 4. Férias vencidas simples + 1/3 (todos os motivos, se houver)
  if (input.expiredVacationsCount > 0) {
    const expiredBase = mulCurrency(salary, input.expiredVacationsCount);
    const expiredThird = roundCurrency(expiredBase / 3);
    items.push({
      label: `Férias vencidas (${input.expiredVacationsCount} ${input.expiredVacationsCount === 1 ? 'período' : 'períodos'})`,
      detail: 'Indenizadas na rescisão (isento de INSS/IRRF)',
      amount: expiredBase,
      kind: 'provento',
    });
    items.push({
      label: '1/3 constitucional sobre férias vencidas',
      detail: 'Adicional de 1/3 sobre férias vencidas',
      amount: expiredThird,
      kind: 'provento',
    });
  }

  // 4b. Férias vencidas em dobro — Art. 137 CLT (período concessivo expirado)
  const doubleCount = input.expiredVacationsDoubleCount ?? 0;
  if (doubleCount > 0) {
    const doubleBase = mulCurrency(salary, doubleCount * 2);
    const doubleThird = roundCurrency(doubleBase / 3);
    items.push({
      label: `Férias vencidas em dobro (${doubleCount} ${doubleCount === 1 ? 'período' : 'períodos'})`,
      detail: 'Art. 137 CLT — período concessivo expirado (isento de INSS/IRRF)',
      amount: doubleBase,
      kind: 'provento',
    });
    items.push({
      label: '1/3 constitucional sobre férias em dobro',
      detail: 'Adicional de 1/3 sobre férias vencidas em dobro (isento de INSS/IRRF)',
      amount: doubleThird,
      kind: 'provento',
    });
  }

  // 5. Férias proporcionais + 1/3 (exceto justa causa)
  // Se a projeção do aviso prévio completar um novo período aquisitivo (12/12),
  // esse período completo é preservado explicitamente (não é apagado ao virar o aniversário).
  const projectedFullYears = calcFullYears(admission, projectedEnd);
  const projectedCompletedVacationPeriods =
    input.reason === 'justa-causa'
      ? 0
      : Math.max(0, projectedFullYears - fullYearsWorked);

  if (projectedCompletedVacationPeriods > 0) {
    const completedBase = mulCurrency(salary, projectedCompletedVacationPeriods);
    const completedThird = roundCurrency(completedBase / 3);
    items.push({
      label: `Férias adquiridas na projeção do aviso (${projectedCompletedVacationPeriods * 12}/12)`,
      detail: 'Período aquisitivo completado pela projeção do aviso prévio indenizado (Art. 487 §1º CLT)',
      amount: completedBase,
      kind: 'provento',
    });
    items.push({
      label: '1/3 constitucional sobre férias da projeção',
      detail: 'Adicional de 1/3 sobre férias completadas na projeção do aviso',
      amount: completedThird,
      kind: 'provento',
    });
  }

  const proportionalVacationMonths =
    input.reason === 'justa-causa' ? 0 : calcProportionalVacationMonths(admission, projectedEnd);
  if (proportionalVacationMonths > 0) {
    const vacBase = roundCurrency((salary / 12) * proportionalVacationMonths);
    const vacThird = roundCurrency(vacBase / 3);
    items.push({
      label: 'Férias proporcionais',
      detail: `${proportionalVacationMonths}/12 avos${hasIndemnifiedNotice ? ' (com projeção do aviso)' : ''}`,
      amount: vacBase,
      kind: 'provento',
    });
    items.push({
      label: '1/3 constitucional sobre férias proporcionais',
      detail: 'Adicional de 1/3 sobre férias proporcionais',
      amount: vacThird,
      kind: 'provento',
    });
  }

  // --- DESCONTOS (aplicando a tabela vigente na competência exata da data de desligamento) ---
  const salaryTaxes = calculateNetSalary(
    salaryBalance,
    input.dependents,
    0,
    input.applyIr2026Exemption,
    taxReference,
  );
  if (salaryTaxes.inss > 0) {
    items.push({
      label: 'INSS sobre saldo de salário',
      detail: `Tabela ${resolvedTax.effectivePeriodLabel} (${salaryTaxes.inssEffectiveRate.toFixed(2).replace('.', ',')}% efetiva)`,
      amount: salaryTaxes.inss,
      kind: 'desconto',
    });
  }
  if (salaryTaxes.irrf > 0) {
    items.push({
      label: 'IRRF sobre saldo de salário',
      detail: `Tabela ${resolvedTax.effectivePeriodLabel} • Dedução ${salaryTaxes.irrfDeductionMethod}`,
      amount: salaryTaxes.irrf,
      kind: 'desconto',
    });
  }

  // INSS & IRRF exclusivos sobre 13º proporcional (calculados por competência anual quando há projeção)
  if (thirteenthAmount > 0) {
    let thirteenthInssTotal = 0;
    let thirteenthIrrfTotal = 0;

    if (thirteenthDismissalYearAmount > 0) {
      const t1 = calculateNetSalary(
        thirteenthDismissalYearAmount,
        input.dependents,
        0,
        input.applyIr2026Exemption,
        taxReference,
      );
      thirteenthInssTotal = sumCurrency(
        thirteenthInssTotal,
        calculateProgressiveInss(thirteenthDismissalYearAmount, taxReference).total,
      );
      thirteenthIrrfTotal = sumCurrency(thirteenthIrrfTotal, t1.irrf);
    }
    if (thirteenthNextYearAmount > 0) {
      const nextYearTaxRef = input.taxYear ?? projectedEnd;
      const t2 = calculateNetSalary(
        thirteenthNextYearAmount,
        input.dependents,
        0,
        input.applyIr2026Exemption,
        nextYearTaxRef,
      );
      thirteenthInssTotal = sumCurrency(
        thirteenthInssTotal,
        calculateProgressiveInss(thirteenthNextYearAmount, nextYearTaxRef).total,
      );
      thirteenthIrrfTotal = sumCurrency(thirteenthIrrfTotal, t2.irrf);
    }

    if (thirteenthInssTotal > 0) {
      items.push({
        label: 'INSS sobre 13º proporcional',
        detail: `Tributação exclusiva (${resolvedTax.effectivePeriodLabel})`,
        amount: thirteenthInssTotal,
        kind: 'desconto',
      });
    }
    if (thirteenthIrrfTotal > 0) {
      items.push({
        label: 'IRRF sobre 13º proporcional',
        detail: `Tributação exclusiva na fonte (${resolvedTax.effectivePeriodLabel})`,
        amount: thirteenthIrrfTotal,
        kind: 'desconto',
      });
    }
  }

  // Desconto de aviso prévio não cumprido em pedido de demissão (máx. 30 dias — jurisprudência TST)
  if (input.reason === 'pedido-demissao' && input.noticeType === 'nao-cumprido' && salary > 0) {
    items.push({
      label: 'Desconto de aviso prévio não cumprido',
      detail: '30 dias descontados pela empresa no pedido de demissão',
      amount: salary,
      kind: 'desconto',
    });
  }

  const totalProventos = sumCurrency(
    ...items.filter((i) => i.kind === 'provento').map((i) => i.amount),
  );
  const totalDescontos = sumCurrency(
    ...items.filter((i) => i.kind === 'desconto').map((i) => i.amount),
  );
  const netRescisao = Math.max(0, subCurrency(totalProventos, totalDescontos));

  // --- FGTS: Separação rigorosa entre saldo disponível, base histórica para multa e valor sacável ---
  // Depósito rescisório de 8% sobre saldo de salário + 13º proporcional + aviso indenizado (Súmula 305 TST)
  const fgtsRescisaoDeposit = mulCurrency(
    sumCurrency(salaryBalance, thirteenthAmount, noticeAmount),
    0.08,
  );

  // Estimativa histórica de FGTS acumulado antes do mês da rescisão (para quando não há extrato real da Caixa):
  // - Depósitos mensais de 8% sobre meses anteriores (considerando fração proporcional do mês de admissão)
  // - Depósitos de 8% sobre 13º salário dos anos anteriores (+ ano da demissão se já recebido fora da rescisão)
  // Premissa explícita: salário constante (não reconstrói aumentos, horas extras, TR nem saques anteriores).
  let priorMonthsCounted = 0;
  const admYear = admission.getUTCFullYear();
  const admMonth = admission.getUTCMonth();
  const disYear = dismissal.getUTCFullYear();
  const disMonth = dismissal.getUTCMonth();
  const calendarMonthDiff = (disYear - admYear) * 12 + (disMonth - admMonth);

  if (calendarMonthDiff > 0) {
    const daysInAdmMonth = new Date(Date.UTC(admYear, admMonth + 1, 0)).getUTCDate();
    const admMonthFraction = (daysInAdmMonth - admission.getUTCDate() + 1) / daysInAdmMonth;
    priorMonthsCounted = roundCurrency(Math.max(0, calendarMonthDiff - 1 + admMonthFraction));
  }

  let priorThirteenthAvos = 0;
  for (let y = admYear; y < disYear; y++) {
    priorThirteenthAvos += calcAvosInYear(y, admission, dismissal);
  }
  if (input.alreadyReceivedYearThirteenth) {
    priorThirteenthAvos += calcAvosInYear(disYear, admission, dismissal);
  }

  const estimatedMonthlyDeposits = mulCurrency(mulCurrency(salary, 0.08), priorMonthsCounted);
  const estimatedThirteenthDeposits =
    priorThirteenthAvos > 0
      ? mulCurrency(roundCurrency((salary / 12) * priorThirteenthAvos), 0.08)
      : 0;
  const estimatedHistoricalExisting = sumCurrency(
    estimatedMonthlyDeposits,
    estimatedThirteenthDeposits,
  );

  const hasExplicitAvailable =
    input.fgtsAvailableBalance !== undefined && input.fgtsAvailableBalance !== null;
  const hasExplicitFineBase =
    input.fgtsFineBaseBalance !== undefined &&
    input.fgtsFineBaseBalance !== null &&
    input.fgtsFineBaseBalance > 0;
  const legacyBalance = roundCurrency(Math.max(0, input.fgtsBalance ?? 0));

  const isFgtsAvailableEstimated = hasExplicitAvailable ? false : legacyBalance <= 0;
  const availableExisting = isFgtsAvailableEstimated
    ? estimatedHistoricalExisting
    : hasExplicitAvailable
      ? roundCurrency(Math.max(0, input.fgtsAvailableBalance!))
      : legacyBalance;

  let fineBaseExisting = 0;
  let fgtsFineBaseSource: FgtsFineBaseSource = 'estimated-historical';
  let isFgtsFineBaseEstimated = false;
  let fgtsFineBaseWarning: string | null = null;

  if (hasExplicitFineBase) {
    fineBaseExisting = roundCurrency(input.fgtsFineBaseBalance!);
    fgtsFineBaseSource = 'informed';
    isFgtsFineBaseEstimated = false;
  } else if (input.hadPriorFgtsWithdrawals) {
    // Regra crítica: havendo saques anteriores, jamais assumir o saldo disponível como base da multa!
    fineBaseExisting = Math.max(availableExisting, estimatedHistoricalExisting);
    fgtsFineBaseSource = 'estimated-due-to-withdrawals';
    isFgtsFineBaseEstimated = true;
    fgtsFineBaseWarning =
      'Como houve saques anteriores do FGTS, o saldo disponível atual não representa a base legal da multa de 40%. Informe o "Saldo para Fins Rescisórios" do extrato da Caixa; enquanto não informado, aplicamos a estimativa histórica de depósitos.';
  } else if (!isFgtsAvailableEstimated && availableExisting === 0) {
    // Usuário informou saldo disponível R$ 0,00 sem informar base histórica
    fineBaseExisting = estimatedHistoricalExisting;
    fgtsFineBaseSource = 'estimated-historical';
    isFgtsFineBaseEstimated = true;
    fgtsFineBaseWarning =
      'Saldo disponível informado como R$ 0,00. Para a multa rescisória, a Caixa considera todos os depósitos realizados no contrato (mesmo já sacados). Informe o "Saldo para Fins Rescisórios" para maior precisão.';
  } else if (!isFgtsAvailableEstimated) {
    // Jamais tratar saldo atual como substituto confirmado da base histórica da multa sem declaração explícita
    fineBaseExisting = availableExisting;
    fgtsFineBaseSource = 'assumed-from-available-unconfirmed';
    isFgtsFineBaseEstimated = true;
    fgtsFineBaseWarning =
      fgtsModality === 'saque-aniversario'
        ? 'No Saque-Aniversário, retiradas anuais reduzem o saldo disponível mas não reduzem a base da multa rescisória. Como a base histórica ("Saldo para Fins Rescisórios") não foi informada separadamente, o valor da multa é provisório.'
        : 'Base histórica da multa ("Saldo para Fins Rescisórios") não informada separadamente: usamos o saldo atual apenas como referência provisória. Caso tenha ocorrido qualquer saque anterior, consulte o extrato FGTS da Caixa.';
  } else {
    fineBaseExisting = estimatedHistoricalExisting;
    fgtsFineBaseSource = 'estimated-historical';
    isFgtsFineBaseEstimated = true;
  }

  const fgtsAvailableBalance = sumCurrency(availableExisting, fgtsRescisaoDeposit);
  const fgtsFineBaseBalance = sumCurrency(fineBaseExisting, fgtsRescisaoDeposit);

  let fgtsPenaltyRate = 0;
  if (isEmployerTerminationWithFullRights) {
    fgtsPenaltyRate = 40;
  } else if (input.reason === 'acordo-mutuo') {
    fgtsPenaltyRate = 20;
  }

  // Multa calculada EXCLUSIVAMENTE sobre a base histórica para fins rescisórios (Lei nº 8.036/1990, Art. 18 §1º)
  const fgtsPenaltyAmount = mulCurrency(fgtsFineBaseBalance, fgtsPenaltyRate / 100);

  let fgtsWithdrawable = 0;
  let fgtsRetainedBalance = 0;

  if (fgtsModality === 'saque-rescisao') {
    if (isEmployerTerminationWithFullRights) {
      fgtsWithdrawable = sumCurrency(fgtsAvailableBalance, fgtsPenaltyAmount);
      fgtsRetainedBalance = 0;
    } else if (input.reason === 'acordo-mutuo') {
      // Art. 484-A §1º CLT: saca até 80% do valor disponível + multa de 20%
      const totalAccountWithPenalty = sumCurrency(fgtsAvailableBalance, fgtsPenaltyAmount);
      fgtsWithdrawable = mulCurrency(totalAccountWithPenalty, 0.8);
      fgtsRetainedBalance = subCurrency(totalAccountWithPenalty, fgtsWithdrawable);
    } else if (input.reason === 'termino-experiencia') {
      fgtsWithdrawable = fgtsAvailableBalance;
      fgtsRetainedBalance = 0;
    } else {
      fgtsWithdrawable = 0;
      fgtsRetainedBalance = fgtsAvailableBalance;
    }
  } else {
    // Modalidade Saque-Aniversário (Lei nº 13.932/2019, Art. 20-A §1º da Lei nº 8.036/1990):
    // O saldo principal NÃO é liberado automaticamente na rescisão; apenas a multa rescisória é liberada.
    if (isEmployerTerminationWithFullRights) {
      fgtsWithdrawable = fgtsPenaltyAmount;
      fgtsRetainedBalance = fgtsAvailableBalance;
    } else if (input.reason === 'acordo-mutuo') {
      fgtsWithdrawable = mulCurrency(fgtsPenaltyAmount, 0.8);
      fgtsRetainedBalance = sumCurrency(
        fgtsAvailableBalance,
        subCurrency(fgtsPenaltyAmount, fgtsWithdrawable),
      );
    } else {
      fgtsWithdrawable = 0;
      fgtsRetainedBalance = fgtsAvailableBalance;
    }
  }

  const totalWithFgts = sumCurrency(netRescisao, fgtsWithdrawable);
  const hasUnemploymentInsurance = isEmployerTerminationWithFullRights;

  return {
    isValidDates: true,
    dateValidation,
    appliedTaxYear: taxYear,
    appliedCompetenceId: resolvedTax.competenceId,
    appliedPeriodLabel: resolvedTax.effectivePeriodLabel,
    taxConfigStatus: resolvedTax.status,
    taxUnavailableReason: resolvedTax.unavailableReason,
    requestedTaxYear: resolvedTax.requestedYear,
    taxYearFallback: resolvedTax.isFallback,
    datesInverted,
    tenureImplausible,
    workedDaysInMonth,
    fullYearsWorked,
    totalMonthsApprox,
    noticeDays: legalNoticeDays,
    thirteenthMonths,
    proportionalVacationMonths,
    projectedCompletedVacationPeriods,
    items,
    totalProventos,
    totalDescontos,
    netRescisao,
    fgtsModality,
    fgtsAvailableBalance,
    fgtsFineBaseBalance,
    fgtsRescisaoDeposit,
    fgtsEstimatedBalance: fgtsFineBaseBalance,
    fgtsFineBaseSource,
    isFgtsAvailableEstimated,
    isFgtsFineBaseEstimated,
    fgtsFineBaseWarning,
    fgtsEstimateBreakdown: {
      monthlyDeposits: estimatedMonthlyDeposits,
      thirteenthDeposits: estimatedThirteenthDeposits,
      rescisoryDeposit: fgtsRescisaoDeposit,
      priorMonthsCounted,
      priorThirteenthAvos,
    },
    fgtsPenaltyRate,
    fgtsPenaltyAmount,
    fgtsWithdrawable,
    fgtsRetainedBalance,
    totalWithFgts,
    hasUnemploymentInsurance,
  };
}
