import { useState } from 'react';

export const MAX_CURRENCY_VALUE = 1_000_000_000; // R$ 1 bilhão

interface CurrencyInputProps {
  value: string;
  onChange: (rawNumericString: string) => void;
  id?: string;
  disabled?: boolean;
  placeholder?: string;
  error?: string | null;
  size?: 'md' | 'lg';
  ariaLabel?: string;
  maxValue?: number;
}

/**
 * Parses Brazilian/international numeric strings (e.g. "8.000,50", "8000.5", "1250,00")
 * into a non-negative number, or null when empty, negative, or invalid.
 */
export function parseMoneyInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.includes('-')) return null;

  const cleaned = trimmed.replace(/[^\d.,]/g, '');
  if (!cleaned) return null;

  let normalized = cleaned;
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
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
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const num = Number.parseFloat(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function formatMoneyInputDisplay(raw: string): string {
  if (raw.includes('-')) return raw;
  const num = parseMoneyInput(raw);
  if (num === null) return '';
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

function formatLiveTyping(raw: string): string {
  const isNeg = raw.trimStart().startsWith('-');
  const cleaned = raw.replace(/[^\d,]/g, '');
  if (!cleaned) return isNeg ? '-' : '';
  const commaIdx = cleaned.indexOf(',');
  if (commaIdx === -1) {
    const intPart = cleaned.replace(/^0+(?=\d)/, '');
    const formatted = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return isNeg ? `-${formatted}` : formatted;
  }
  const intRaw = cleaned.slice(0, commaIdx).replace(/^0+(?=\d)/, '') || '0';
  const decRaw = cleaned.slice(commaIdx + 1).replace(/,/g, '').slice(0, 2);
  const intFormatted = intRaw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${isNeg ? '-' : ''}${intFormatted},${decRaw}`;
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
  maxValue = MAX_CURRENCY_VALUE,
}: CurrencyInputProps) {
  const [focused, setFocused] = useState(false);

  const isNegative = value.includes('-');
  const parsed = parseMoneyInput(value);
  const exceedsMax = parsed !== null && parsed > maxValue;

  const effectiveError = isNegative
    ? 'Valores negativos não são permitidos.'
    : exceedsMax
      ? `Valor máximo suportado: R$ ${new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(maxValue)}.`
      : error;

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
            effectiveError ? 'text-rose-600' : 'text-slate-500'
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
          aria-invalid={Boolean(effectiveError)}
          value={displayValue}
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            if (!value.includes('-')) {
              const p = parseMoneyInput(value);
              if (p !== null && p <= maxValue) {
                onChange(p.toFixed(2).replace('.', ','));
              }
            }
          }}
          onChange={(e) => {
            const rawText = e.target.value;
            const hasLeadingMinus = rawText.trimStart().startsWith('-');
            const stripped = rawText.replace(/\./g, '').replace(/[^\d,]/g, '');
            const commaIdx = stripped.indexOf(',');
            const normalized =
              commaIdx === -1
                ? stripped
                : `${stripped.slice(0, commaIdx)},${stripped.slice(commaIdx + 1).replace(/,/g, '').slice(0, 2)}`;
            onChange(hasLeadingMinus ? `-${normalized}` : normalized);
          }}
          className={`w-full rounded-xl border pr-3.5 pl-9 text-slate-900 tabular-nums transition-colors focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 ${sizeClass} ${
            effectiveError
              ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
              : 'border-slate-200 bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15'
          }`}
        />
      </div>
      {effectiveError && (
        <p role="alert" className="mt-1 text-xs font-medium text-rose-600">
          {effectiveError}
        </p>
      )}
    </div>
  );
}
