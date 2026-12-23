import { useState } from 'react';

interface CurrencyInputProps {
  value: string;
  onChange: (rawNumericString: string) => void;
  id?: string;
  disabled?: boolean;
  placeholder?: string;
  error?: string | null;
  size?: 'md' | 'lg';
  ariaLabel?: string;
}

/**
 * Parses Brazilian/international numeric strings (e.g. "8.000,50", "8000.5", "1250,00")
 * into a non-negative number, or null when empty/invalid.
 */
export function parseMoneyInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Remove R$, spaces, and any non-digit/separator characters
  const cleaned = trimmed.replace(/[^\d.,]/g, '');
  if (!cleaned) return null;

  let normalized = cleaned;
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    // Whichever appears last is the decimal separator
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = cleaned.split(',');
    normalized =
      parts.length === 2
        ? `${parts[0]}.${parts[1]}`
        : cleaned.replace(/,/g, '');
  } else if (hasDot) {
    const parts = cleaned.split('.');
    // Treat "8.000" or "1.000.000" as thousand separators when trailing group has 3 digits
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const num = Number.parseFloat(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function formatMoneyInputDisplay(raw: string): string {
  const num = parseMoneyInput(raw);
  if (num === null) return '';
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

function formatLiveTyping(raw: string): string {
  const cleaned = raw.replace(/[^\d,]/g, '');
  if (!cleaned) return '';
  const commaIdx = cleaned.indexOf(',');
  if (commaIdx === -1) {
    const intPart = cleaned.replace(/^0+(?=\d)/, '');
    return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  const intRaw = cleaned.slice(0, commaIdx).replace(/^0+(?=\d)/, '') || '0';
  const decRaw = cleaned.slice(commaIdx + 1).replace(/,/g, '').slice(0, 2);
  const intFormatted = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${intFormatted},${decRaw}`;
}

export function CurrencyInput({
  value,
  onChange,
  id,
  disabled = false,
  placeholder = '0,00',
  error,
  size = 'md',
  ariaLabel,
}: CurrencyInputProps) {
  const [focused, setFocused] = useState(false);

  const displayValue = focused
    ? formatLiveTyping(value)
    : value.trim() === ''
      ? ''
      : formatMoneyInputDisplay(value);

  const sizeClass =
    size === 'lg' ? 'py-2.5 text-base font-bold' : 'py-2 text-sm font-medium';

  return (
    <div>
      <div className="relative mt-1.5">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-xs font-semibold ${
            error ? 'text-rose-600' : 'text-slate-500'
          }`}
        >
          R$
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={Boolean(error)}
          value={displayValue}
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            const parsed = parseMoneyInput(value);
            if (parsed !== null) {
              onChange(parsed.toFixed(2).replace('.', ','));
            }
          }}
          onChange={(e) => {
            const raw = e.target.value.replace(/\./g, '').replace(/[^\d,]/g, '');
            const commaIdx = raw.indexOf(',');
            const normalized =
              commaIdx === -1
                ? raw
                : `${raw.slice(0, commaIdx)},${raw.slice(commaIdx + 1).replace(/,/g, '').slice(0, 2)}`;
            onChange(normalized);
          }}
          className={`w-full rounded-xl border pr-3.5 pl-9 text-slate-900 tabular-nums transition-colors focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 ${sizeClass} ${
            error
              ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
              : 'border-slate-200 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15'
          }`}
        />
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
