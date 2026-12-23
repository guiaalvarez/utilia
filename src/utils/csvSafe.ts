const FORMULA_PREFIX_REGEX = /^[\s]*[=+\-@\t\r]/;

/**
 * Safely escapes a text cell for Brazilian semicolon-delimited CSV files.
 * Neutralizes spreadsheet formula injection (OWASP CSV Injection) by prefixing
 * values starting with =, +, -, @, tab or CR with a single quote (').
 */
export function escapeCsvTextCell(value: string): string {
  const safe = FORMULA_PREFIX_REGEX.test(value) ? `'${value}` : value;
  if (/[;"\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
