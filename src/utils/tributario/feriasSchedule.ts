export interface VacationSchedule {
  acquisitiveStart: string; // DD/MM/AAAA
  acquisitiveEnd: string;
  concessiveStart: string;
  concessiveEnd: string;
  paymentDeadline: string | null;
  plannedStartFormatted: string | null;
  isPastConcessiveLimit: boolean;
  isAcquisitiveComplete: boolean;
}

function parseIsoUTC(iso: string): Date | null {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateBR(date: Date): string {
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = date.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function addYearsUTC(date: Date, years: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear() + years, date.getUTCMonth(), date.getUTCDate()));
}

function addDaysUTC(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

/**
 * Calcula o período aquisitivo (12 meses), período concessivo (+12 meses, CLT art. 134/137)
 * e data-limite de pagamento das férias (até 2 dias antes do início, CLT art. 145).
 */
export function calculateVacationSchedule(
  admissionIso: string,
  plannedStartIso?: string,
  referenceIso?: string,
): VacationSchedule | null {
  const admission = parseIsoUTC(admissionIso);
  if (!admission) return null;

  const refDate =
    (referenceIso ? parseIsoUTC(referenceIso) : null) ??
    new Date(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));

  // Encontra o ciclo aquisitivo mais recente completo (ou o primeiro ciclo, se ainda não completou 1 ano)
  let completedYears = refDate.getUTCFullYear() - admission.getUTCFullYear();
  const mDiff = refDate.getUTCMonth() - admission.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && refDate.getUTCDate() < admission.getUTCDate())) {
    completedYears--;
  }

  const cycleIndex = Math.max(0, completedYears - 1);
  const isAcquisitiveComplete = completedYears >= 1;

  const acqStart = addYearsUTC(admission, cycleIndex);
  const acqEnd = addDaysUTC(addYearsUTC(admission, cycleIndex + 1), -1);
  const concStart = addYearsUTC(admission, cycleIndex + 1);
  const concEnd = addDaysUTC(addYearsUTC(admission, cycleIndex + 2), -1);

  let paymentDeadline: string | null = null;
  let plannedStartFormatted: string | null = null;
  let isPastConcessiveLimit = false;

  const planned = plannedStartIso ? parseIsoUTC(plannedStartIso) : null;
  if (planned) {
    plannedStartFormatted = formatDateBR(planned);
    paymentDeadline = formatDateBR(addDaysUTC(planned, -2));
    isPastConcessiveLimit = planned > concEnd;
  }

  return {
    acquisitiveStart: formatDateBR(acqStart),
    acquisitiveEnd: formatDateBR(acqEnd),
    concessiveStart: formatDateBR(concStart),
    concessiveEnd: formatDateBR(concEnd),
    paymentDeadline,
    plannedStartFormatted,
    isPastConcessiveLimit,
    isAcquisitiveComplete,
  };
}
