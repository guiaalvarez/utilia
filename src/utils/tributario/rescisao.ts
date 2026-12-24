import { calculateNetSalary, calculateProgressiveInss } from './calculators';
import { mulCurrency, roundCurrency, subCurrency, sumCurrency } from './money';
import {
  DEFAULT_TAX_YEAR,
  getTaxYearConfig,
  resolveTaxYearConfig,
  TAX_CONFIG_2026,
} from './taxConfigs';

export type RescisaoReason =
  | 'sem-justa-causa'
  | 'rescisao-indireta'
  | 'pedido-demissao'
  | 'acordo-mutuo'
  | 'justa-causa'
  | 'termino-experiencia';

export type NoticeType = 'indenizado' | 'trabalhado' | 'nao-cumprido';

export interface RescisaoInput {
  grossSalary: number;
  admissionDate: string; // YYYY-MM-DD
  dismissalDate: string; // YYYY-MM-DD
  reason: RescisaoReason;
  noticeType: NoticeType;
  expiredVacationsCount: 0 | 1 | 2;
  /** Opcional: férias vencidas com período concessivo expirado (pagamento em dobro — Art. 137 CLT) */
  expiredVacationsDoubleCount?: 0 | 1 | 2;
  fgtsBalance: number;
  dependents: number;
  applyIr2026Exemption: boolean;
  alreadyReceivedYearThirteenth?: boolean;
  /** Opcional: força ano da tabela INSS/IRRF. Quando omitido, usa automaticamente o ano da data de desligamento. */
  taxYear?: number;
}

export interface RescisaoLineItem {
  label: string;
  detail: string;
  amount: number;
  kind: 'provento' | 'desconto';
}

export interface RescisaoResult {
  appliedTaxYear: number;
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
  fgtsEstimatedBalance: number;
  fgtsPenaltyRate: number;
  fgtsPenaltyAmount: number;
  fgtsWithdrawable: number;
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

function parseIsoDateUTC(iso: string): Date | null {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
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
  const baseDate = parseIsoDateUTC(input.dismissalDate);
  if (!baseDate || input.grossSalary <= 0) return [];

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
        : 'Apenas 1 dia no novo mês (não alcança 15 dias para novo avo de 13º/férias).',
    },
    {
      label: 'Dia 15 do mês seguinte',
      date: fifteenthNextMonth,
      note: crossesYearIntoNext
        ? `Virada de ano (${fifteenthNextMonth.getUTCFullYear()}): 13º de ${year} já pago em dez/${year}; 15 dias em janeiro garantem +1/12 de 13º e férias de ${fifteenthNextMonth.getUTCFullYear()}.`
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
  const admission = parseIsoDateUTC(input.admissionDate) ?? new Date(Date.UTC(2024, 0, 10));
  const dismissalRaw = parseIsoDateUTC(input.dismissalDate) ?? new Date(Date.UTC(2026, 11, 22));
  const datesInverted = dismissalRaw < admission;
  const dismissal = datesInverted ? admission : dismissalRaw;

  const resolvedTax = resolveTaxYearConfig(input.taxYear ?? dismissal);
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

  // --- DESCONTOS (aplicando a tabela vigente no ano da data de desligamento) ---
  const salaryTaxes = calculateNetSalary(
    salaryBalance,
    input.dependents,
    0,
    input.applyIr2026Exemption,
    taxYear,
  );
  if (salaryTaxes.inss > 0) {
    items.push({
      label: 'INSS sobre saldo de salário',
      detail: `Tabela ${taxYear} (${salaryTaxes.inssEffectiveRate.toFixed(2).replace('.', ',')}% efetiva)`,
      amount: salaryTaxes.inss,
      kind: 'desconto',
    });
  }
  if (salaryTaxes.irrf > 0) {
    items.push({
      label: 'IRRF sobre saldo de salário',
      detail: `Tabela ${taxYear} • Dedução ${salaryTaxes.irrfDeductionMethod}`,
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
        taxYear,
      );
      thirteenthInssTotal = sumCurrency(
        thirteenthInssTotal,
        calculateProgressiveInss(thirteenthDismissalYearAmount, taxYear).total,
      );
      thirteenthIrrfTotal = sumCurrency(thirteenthIrrfTotal, t1.irrf);
    }
    if (thirteenthNextYearAmount > 0) {
      const nextYearTax = resolveTaxYearConfig(projectedYear).config.year;
      const t2 = calculateNetSalary(
        thirteenthNextYearAmount,
        input.dependents,
        0,
        input.applyIr2026Exemption,
        nextYearTax,
      );
      thirteenthInssTotal = sumCurrency(
        thirteenthInssTotal,
        calculateProgressiveInss(thirteenthNextYearAmount, nextYearTax).total,
      );
      thirteenthIrrfTotal = sumCurrency(thirteenthIrrfTotal, t2.irrf);
    }

    if (thirteenthInssTotal > 0) {
      items.push({
        label: 'INSS sobre 13º proporcional',
        detail: `Tributação exclusiva (tabela ${taxYear})`,
        amount: thirteenthInssTotal,
        kind: 'desconto',
      });
    }
    if (thirteenthIrrfTotal > 0) {
      items.push({
        label: 'IRRF sobre 13º proporcional',
        detail: `Tributação exclusiva na fonte (tabela ${taxYear})`,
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

  // --- FGTS ---
  // Inclui depósito de 8% sobre saldo + 13º + aviso indenizado na base da multa (Súmula 305 TST)
  const fgtsRescisaoDeposit = mulCurrency(
    sumCurrency(salaryBalance, thirteenthAmount, noticeAmount),
    0.08,
  );
  const estimatedExistingFgts =
    input.fgtsBalance > 0
      ? roundCurrency(input.fgtsBalance)
      : mulCurrency(mulCurrency(salary, 0.08), totalMonthsApprox);
  const fgtsTotalBase = sumCurrency(estimatedExistingFgts, fgtsRescisaoDeposit);

  let fgtsPenaltyRate = 0;
  let fgtsWithdrawable = 0;

  if (isEmployerTerminationWithFullRights) {
    fgtsPenaltyRate = 40;
    fgtsWithdrawable = sumCurrency(fgtsTotalBase, mulCurrency(fgtsTotalBase, 0.4));
  } else if (input.reason === 'acordo-mutuo') {
    fgtsPenaltyRate = 20;
    // No acordo mútuo, saca 80% do saldo total + multa de 20% (Art. 484-A §1º CLT)
    fgtsWithdrawable = mulCurrency(
      sumCurrency(fgtsTotalBase, mulCurrency(fgtsTotalBase, 0.2)),
      0.8,
    );
  } else if (input.reason === 'termino-experiencia') {
    fgtsPenaltyRate = 0;
    fgtsWithdrawable = fgtsTotalBase;
  }

  const fgtsPenaltyAmount = mulCurrency(fgtsTotalBase, fgtsPenaltyRate / 100);
  const totalWithFgts = sumCurrency(netRescisao, fgtsWithdrawable);
  const hasUnemploymentInsurance = isEmployerTerminationWithFullRights;

  return {
    appliedTaxYear: taxYear,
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
    fgtsEstimatedBalance: fgtsTotalBase,
    fgtsPenaltyRate,
    fgtsPenaltyAmount,
    fgtsWithdrawable,
    totalWithFgts,
    hasUnemploymentInsurance,
  };
}
