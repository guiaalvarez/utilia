import { calculateNetSalary, calculateProgressiveInss } from './calculators';

export type RescisaoReason =
  | 'sem-justa-causa'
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
  fgtsBalance: number;
  dependents: number;
  applyIr2026Exemption: boolean;
  alreadyReceivedYearThirteenth?: boolean;
}

export interface RescisaoLineItem {
  label: string;
  detail: string;
  amount: number;
  kind: 'provento' | 'desconto';
}

export interface RescisaoResult {
  datesInverted: boolean;
  tenureImplausible: boolean;
  workedDaysInMonth: number;
  fullYearsWorked: number;
  totalMonthsApprox: number;
  noticeDays: number;
  thirteenthMonths: number;
  proportionalVacationMonths: number;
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
  'pedido-demissao': 'Pedido de demissão (iniciativa do empregado)',
  'acordo-mutuo': 'Acordo mútuo (Art. 484-A da CLT)',
  'justa-causa': 'Demissão por justa causa',
  'termino-experiencia': 'Término de contrato de experiência no prazo',
};

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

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

function calcFullYears(start: Date, end: Date): number {
  let years = end.getUTCFullYear() - start.getUTCFullYear();
  const mDiff = end.getUTCMonth() - start.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && end.getUTCDate() < start.getUTCDate())) {
    years--;
  }
  return Math.max(0, years);
}

/**
 * Counts months with >= 15 worked days in a single calendar year.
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
 * Counts proportional vacation months (avos) in the current acquisitive period.
 */
function calcProportionalVacationMonths(admission: Date, projectedEnd: Date): number {
  const fullYears = calcFullYears(admission, projectedEnd);
  const periodStart = new Date(
    Date.UTC(
      admission.getUTCFullYear() + fullYears,
      admission.getUTCMonth(),
      admission.getUTCDate(),
    ),
  );
  const diffDays = Math.max(
    0,
    Math.floor((projectedEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)) + 1,
  );
  const fullMonths = Math.floor(diffDays / 30);
  const remainingDays = diffDays % 30;
  const avos = fullMonths + (remainingDays >= 15 ? 1 : 0);
  return Math.min(12, Math.max(0, avos));
}

export type UnemploymentRequestNumber = 1 | 2 | 3;

export interface SeguroDesempregoResult {
  eligible: boolean;
  reasonIfIneligible: string | null;
  installments: number;
  installmentsReason: string;
  installmentAmount: number;
  totalEstimated: number;
  bracketLabel: string;
}

// Tabela oficial do Seguro-Desemprego 2026 (MTE / CODEFAT, vigência a partir de 11/01/2026)
export const SEGURO_DESEMPREGO_2026 = {
  minWage: 1621.0,
  bracket1Max: 2222.17,
  bracket1Rate: 0.8,
  bracket2Max: 3703.99,
  bracket2Base: 1777.74,
  bracket2Rate: 0.5,
  ceiling: 2518.65,
};

export function calculateSeguroDesemprego2026(input: {
  averageSalaryLast3Months: number;
  monthsWorked: number;
  requestNumber: UnemploymentRequestNumber;
}): SeguroDesempregoResult {
  const avg = Math.max(0, input.averageSalaryLast3Months);
  const months = Math.max(0, Math.floor(input.monthsWorked));
  const req = input.requestNumber;

  let installments = 0;
  let installmentsReason = '';
  let reasonIfIneligible: string | null = null;

  if (req === 1) {
    if (months < 12) {
      reasonIfIneligible = 'Na 1ª solicitação, a lei exige no mínimo 12 meses trabalhados nos últimos 18 meses.';
    } else if (months < 24) {
      installments = 4;
      installmentsReason = `4 parcelas: 1ª solicitação com 12 a 23 meses trabalhados (${months} meses informados).`;
    } else {
      installments = 5;
      installmentsReason = `5 parcelas: 1ª solicitação com 24 meses ou mais trabalhados (${months} meses informados).`;
    }
  } else if (req === 2) {
    if (months < 9) {
      reasonIfIneligible = 'Na 2ª solicitação, a lei exige no mínimo 9 meses trabalhados nos últimos 12 meses.';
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
      reasonIfIneligible = 'A partir da 3ª solicitação, a lei exige no mínimo 6 meses trabalhados imediatamente antes da dispensa.';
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
  if (avg <= SEGURO_DESEMPREGO_2026.bracket1Max) {
    installmentAmount = Math.max(
      SEGURO_DESEMPREGO_2026.minWage,
      round2(avg * SEGURO_DESEMPREGO_2026.bracket1Rate),
    );
    bracketLabel = 'Faixa 1 (80% da média, piso de R$ 1.621,00)';
  } else if (avg <= SEGURO_DESEMPREGO_2026.bracket2Max) {
    const excess = avg - SEGURO_DESEMPREGO_2026.bracket1Max;
    installmentAmount = round2(
      SEGURO_DESEMPREGO_2026.bracket2Base + excess * SEGURO_DESEMPREGO_2026.bracket2Rate,
    );
    bracketLabel = 'Faixa 2 (R$ 1.777,74 + 50% do excedente de R$ 2.222,17)';
  } else {
    installmentAmount = SEGURO_DESEMPREGO_2026.ceiling;
    bracketLabel = 'Faixa 3 — Teto oficial 2026 (R$ 2.518,65)';
  }

  return {
    eligible: true,
    reasonIfIneligible: null,
    installments,
    installmentsReason,
    installmentAmount,
    totalEstimated: round2(installmentAmount * installments),
    bracketLabel,
  };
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

  const candidates = [
    {
      label: 'Último dia do mês',
      date: lastDayCurrentMonth,
      note: 'Fecha o mês inteiro no saldo de salário (sem abrir novo mês).',
    },
    {
      label: '1º dia do mês seguinte',
      date: firstDayNextMonth,
      note: 'Apenas 1 dia no novo mês (não alcança 15 dias para novo avo de 13º/férias).',
    },
    {
      label: 'Dia 15 do mês seguinte',
      date: fifteenthNextMonth,
      note: 'Completa 15 dias no mês seguinte: garante +1/12 avo de 13º e férias proporcionais.',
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
      diffNetVsSelected: round2(res.netRescisao - currentResult.netRescisao),
      diffTotalVsSelected: round2(res.totalWithFgts - currentResult.totalWithFgts),
      note: c.note,
    };
  });
}

export function calculateRescisaoClt(input: RescisaoInput): RescisaoResult {
  const salary = Math.max(0, input.grossSalary);
  const admission = parseIsoDateUTC(input.admissionDate) ?? new Date(Date.UTC(2024, 0, 10));
  const dismissalRaw = parseIsoDateUTC(input.dismissalDate) ?? new Date(Date.UTC(2026, 11, 22));
  const datesInverted = dismissalRaw < admission;
  const dismissal = datesInverted ? admission : dismissalRaw;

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
  const salaryBalance = round2((salary / Math.min(30, daysInDismissalMonth)) * workedDaysInMonth);

  // Lei 12.506/2011: 30 dias + 3 dias por ano completo trabalhado (máximo 90 dias)
  const legalNoticeDays = Math.min(90, 30 + fullYearsWorked * 3);
  const hasIndemnifiedNotice =
    (input.reason === 'sem-justa-causa' || input.reason === 'acordo-mutuo') &&
    input.noticeType === 'indenizado';

  const noticeDays = hasIndemnifiedNotice ? legalNoticeDays : 0;
  // Projeção do aviso prévio indenizado conta para 13º e férias proporcionais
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

  // 2. Aviso prévio indenizado (ou 50% no acordo mútuo)
  let noticeAmount = 0;
  if (hasIndemnifiedNotice) {
    const fullNoticeValue = round2((salary / 30) * legalNoticeDays);
    if (input.reason === 'acordo-mutuo') {
      noticeAmount = round2(fullNoticeValue * 0.5);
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
  const thirteenthAmount =
    thirteenthMonths > 0 ? round2((salary / 12) * thirteenthMonths) : 0;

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

  // 4. Férias vencidas + 1/3 (todos os motivos, se houver)
  if (input.expiredVacationsCount > 0) {
    const expiredBase = round2(salary * input.expiredVacationsCount);
    const expiredThird = round2(expiredBase / 3);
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

  // 5. Férias proporcionais + 1/3 (exceto justa causa)
  const proportionalVacationMonths =
    input.reason === 'justa-causa' ? 0 : calcProportionalVacationMonths(admission, projectedEnd);
  if (proportionalVacationMonths > 0) {
    const vacBase = round2((salary / 12) * proportionalVacationMonths);
    const vacThird = round2(vacBase / 3);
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

  // --- DESCONTOS ---
  // INSS & IRRF sobre Saldo de Salário
  const salaryTaxes = calculateNetSalary(
    salaryBalance,
    input.dependents,
    0,
    input.applyIr2026Exemption,
  );
  if (salaryTaxes.inss > 0) {
    items.push({
      label: 'INSS sobre saldo de salário',
      detail: `Tabela progressiva (${salaryTaxes.inssEffectiveRate.toFixed(2).replace('.', ',')}% efetiva)`,
      amount: salaryTaxes.inss,
      kind: 'desconto',
    });
  }
  if (salaryTaxes.irrf > 0) {
    items.push({
      label: 'IRRF sobre saldo de salário',
      detail: `Dedução ${salaryTaxes.irrfDeductionMethod}`,
      amount: salaryTaxes.irrf,
      kind: 'desconto',
    });
  }

  // INSS & IRRF exclusivos sobre 13º proporcional
  if (thirteenthAmount > 0) {
    const thirteenthInss = calculateProgressiveInss(thirteenthAmount).total;
    const thirteenthTaxes = calculateNetSalary(
      thirteenthAmount,
      input.dependents,
      0,
      input.applyIr2026Exemption,
    );
    if (thirteenthInss > 0) {
      items.push({
        label: 'INSS sobre 13º proporcional',
        detail: 'Tributação exclusiva separada do saldo',
        amount: thirteenthInss,
        kind: 'desconto',
      });
    }
    if (thirteenthTaxes.irrf > 0) {
      items.push({
        label: 'IRRF sobre 13º proporcional',
        detail: 'Tributação exclusiva na fonte',
        amount: thirteenthTaxes.irrf,
        kind: 'desconto',
      });
    }
  }

  // Desconto de aviso prévio não cumprido em pedido de demissão
  if (input.reason === 'pedido-demissao' && input.noticeType === 'nao-cumprido' && salary > 0) {
    items.push({
      label: 'Desconto de aviso prévio não cumprido',
      detail: '30 dias descontados pela empresa no pedido de demissão',
      amount: round2(salary),
      kind: 'desconto',
    });
  }

  const totalProventos = round2(
    items.filter((i) => i.kind === 'provento').reduce((acc, i) => acc + i.amount, 0),
  );
  const totalDescontos = round2(
    items.filter((i) => i.kind === 'desconto').reduce((acc, i) => acc + i.amount, 0),
  );
  const netRescisao = Math.max(0, round2(totalProventos - totalDescontos));

  // --- FGTS ---
  // Inclui depósito de 8% sobre saldo + 13º + aviso indenizado na base da multa
  const fgtsRescisaoDeposit = round2((salaryBalance + thirteenthAmount + noticeAmount) * 0.08);
  const estimatedExistingFgts =
    input.fgtsBalance > 0
      ? round2(input.fgtsBalance)
      : round2(salary * 0.08 * totalMonthsApprox);
  const fgtsTotalBase = round2(estimatedExistingFgts + fgtsRescisaoDeposit);

  let fgtsPenaltyRate = 0;
  let fgtsWithdrawable = 0;

  if (input.reason === 'sem-justa-causa') {
    fgtsPenaltyRate = 40;
    fgtsWithdrawable = round2(fgtsTotalBase + fgtsTotalBase * 0.4);
  } else if (input.reason === 'acordo-mutuo') {
    fgtsPenaltyRate = 20;
    // No acordo mútuo, saca 80% do saldo total + multa de 20%
    fgtsWithdrawable = round2((fgtsTotalBase + fgtsTotalBase * 0.2) * 0.8);
  } else if (input.reason === 'termino-experiencia') {
    fgtsPenaltyRate = 0;
    fgtsWithdrawable = fgtsTotalBase;
  }

  const fgtsPenaltyAmount = round2(fgtsTotalBase * (fgtsPenaltyRate / 100));
  const totalWithFgts = round2(netRescisao + fgtsWithdrawable);
  const hasUnemploymentInsurance = input.reason === 'sem-justa-causa';

  return {
    datesInverted,
    tenureImplausible,
    workedDaysInMonth,
    fullYearsWorked,
    totalMonthsApprox,
    noticeDays: legalNoticeDays,
    thirteenthMonths,
    proportionalVacationMonths,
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
