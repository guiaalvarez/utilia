/**
 * Validates optional Brazilian CPF (11 digits) or CNPJ (14 digits) with check-digit verification.
 * Returns null when empty or valid; returns an error message in pt-BR when invalid.
 */
export function validateOptionalCpfCnpj(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length !== 11 && digits.length !== 14) {
    return 'Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.';
  }

  // Reject repeated sequences like 111.111.111-11 or 00.000.000/0000-00
  if (/^(\d)\1+$/.test(digits)) {
    return digits.length === 11
      ? 'CPF inválido (sequência repetida).'
      : 'CNPJ inválido (sequência repetida).';
  }

  if (digits.length === 11) {
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += Number(digits[i]) * (10 - i);
    let check1 = (sum * 10) % 11;
    if (check1 === 10) check1 = 0;
    if (check1 !== Number(digits[9])) return 'CPF inválido (dígito verificador não confere).';

    sum = 0;
    for (let i = 0; i < 10; i++) sum += Number(digits[i]) * (11 - i);
    let check2 = (sum * 10) % 11;
    if (check2 === 10) check2 = 0;
    if (check2 !== Number(digits[10])) return 'CPF inválido (dígito verificador não confere).';

    return null;
  }

  // CNPJ (14 digits)
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum1 = 0;
  for (let i = 0; i < 12; i++) sum1 += Number(digits[i]) * w1[i];
  const rem1 = sum1 % 11;
  const check1 = rem1 < 2 ? 0 : 11 - rem1;
  if (check1 !== Number(digits[12])) return 'CNPJ inválido (dígito verificador não confere).';

  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum2 = 0;
  for (let i = 0; i < 13; i++) sum2 += Number(digits[i]) * w2[i];
  const rem2 = sum2 % 11;
  const check2 = rem2 < 2 ? 0 : 11 - rem2;
  if (check2 !== Number(digits[13])) return 'CNPJ inválido (dígito verificador não confere).';

  return null;
}
