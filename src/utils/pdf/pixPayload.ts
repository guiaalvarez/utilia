import { validateOptionalCpfCnpj } from '../documentValidator';

export interface PixKeyValidationResult {
  valid: boolean;
  normalizedKey: string;
  keyType: 'CPF' | 'CNPJ' | 'E-mail' | 'Celular' | 'Aleatória (EVP)' | null;
  error: string | null;
}

/**
 * Validates Brazilian Pix keys per BCB rules: CPF, CNPJ, E-mail, Mobile Phone (+55/DDD+9), or UUID (EVP).
 */
export function validatePixKey(raw: string): PixKeyValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedKey: '',
      keyType: null,
      error: 'Informe a chave Pix para gerar o QR Code.',
    };
  }

  // 1. E-mail
  if (trimmed.includes('@')) {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 77;
    return emailOk
      ? { valid: true, normalizedKey: trimmed.toLowerCase(), keyType: 'E-mail', error: null }
      : {
          valid: false,
          normalizedKey: '',
          keyType: null,
          error: 'E-mail inválido para chave Pix.',
        };
  }

  // 2. Chave aleatória (UUID / EVP)
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) {
    return {
      valid: true,
      normalizedKey: trimmed.toLowerCase(),
      keyType: 'Aleatória (EVP)',
      error: null,
    };
  }

  // 3. Telefone explícito com +55 ou formatação com parênteses/espaço
  const digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+')) {
    if (/^\+55[1-9]{2}9\d{8}$/.test(`+${digits}`)) {
      return { valid: true, normalizedKey: `+${digits}`, keyType: 'Celular', error: null };
    }
    return {
      valid: false,
      normalizedKey: '',
      keyType: null,
      error: 'Celular Pix inválido. Use +55 + DDD + 9 dígitos (ex.: +5511999990000).',
    };
  }

  // 4. Apenas dígitos e pontuação padrão de CPF / CNPJ / Telefone
  if (/^[\d.\-/()\s]+$/.test(trimmed)) {
    if (digits.length === 14 && validateOptionalCpfCnpj(digits) === null) {
      return { valid: true, normalizedKey: digits, keyType: 'CNPJ', error: null };
    }
    if (digits.length === 11) {
      // Se tiver formatação explícita de telefone "(11) 9..." ou "11 9...", trata como celular
      const looksLikePhone = /[()]/.test(trimmed) || /^\d{2}\s+9/.test(trimmed);
      if (looksLikePhone && /^[1-9]{2}9\d{8}$/.test(digits)) {
        return { valid: true, normalizedKey: `+55${digits}`, keyType: 'Celular', error: null };
      }
      if (validateOptionalCpfCnpj(digits) === null) {
        return { valid: true, normalizedKey: digits, keyType: 'CPF', error: null };
      }
      if (/^[1-9]{2}9\d{8}$/.test(digits)) {
        return { valid: true, normalizedKey: `+55${digits}`, keyType: 'Celular', error: null };
      }
    }
    if (digits.length === 13 && /^55[1-9]{2}9\d{8}$/.test(digits)) {
      return { valid: true, normalizedKey: `+${digits}`, keyType: 'Celular', error: null };
    }
  }

  return {
    valid: false,
    normalizedKey: '',
    keyType: null,
    error:
      'Chave Pix inválida. Informe CPF, CNPJ, e-mail, celular (+55 ou DDD + 9 dígitos) ou chave aleatória (UUID).',
  };
}

export interface PixPayloadInput {
  pixKey: string;
  merchantName: string;
  merchantCity: string;
  amount?: number;
  txid?: string;
}

export interface ReciboLocalPrefs {
  remember: boolean;
  numero: string;
  emitenteNome: string;
  emitenteDoc: string;
  emitenteContato: string;
  cidade: string;
  pixKey: string;
}

export const RECIBO_PREFS_KEY = 'utilia_recibo_prefs_v1';

function emvField(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function normalizeAsciiUpper(value: string, maxLen: number, fallback: string): string {
  const clean = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
    .slice(0, maxLen);
  return clean || fallback;
}

function normalizeTxid(raw?: string): string {
  const clean = (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 25);
  return clean || '***';
}

/**
 * CRC16-CCITT (polynomial 0x1021, initial value 0xFFFF) per EMVCo / BCB Pix spec.
 */
export function computeCrc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Generates an official BCB EMVCo static BR Code ("Pix Copia e Cola") payload 100% locally.
 */
export function buildPixPayload(input: PixPayloadInput): string {
  const validation = validatePixKey(input.pixKey);
  if (!validation.valid) return '';
  const cleanKey = validation.normalizedKey.slice(0, 77);

  const merchantAccount =
    emvField('00', 'br.gov.bcb.pix') +
    emvField('01', cleanKey);

  const cityPart = (input.merchantCity.split('-')[0] ?? input.merchantCity).trim();
  const name = normalizeAsciiUpper(input.merchantName, 25, 'RECEBEDOR');
  const city = normalizeAsciiUpper(cityPart, 15, 'BRASIL');
  const txid = normalizeTxid(input.txid);

  let payload =
    emvField('00', '01') +
    emvField('26', merchantAccount) +
    emvField('52', '0000') +
    emvField('53', '986');

  if (typeof input.amount === 'number' && Number.isFinite(input.amount) && input.amount > 0) {
    payload += emvField('54', input.amount.toFixed(2));
  }

  payload +=
    emvField('58', 'BR') +
    emvField('59', name) +
    emvField('60', city) +
    emvField('62', emvField('05', txid)) +
    '6304';

  return `${payload}${computeCrc16Ccitt(payload)}`;
}

export async function generatePixQrDataUrl(payload: string): Promise<string> {
  if (!payload) return '';
  const QRCode = await import('qrcode');
  return QRCode.toDataURL(payload, {
    width: 220,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

/**
 * Increments a receipt number preserving padding and year suffix (e.g. "001/2026" -> "002/2026", "42" -> "43").
 */
export function incrementReceiptNumber(current: string): string {
  const trimmed = current.trim();
  if (!trimmed) return '001';
  const yearSuffixMatch = trimmed.match(/^([^\d]*)(\d+)(\/\d{4}.*)$/);
  if (yearSuffixMatch) {
    const [, prefix, digits, suffix] = yearSuffixMatch;
    const nextNum = Number.parseInt(digits, 10) + 1;
    const padded = String(nextNum).padStart(digits.length, '0');
    return `${prefix}${padded}${suffix}`;
  }
  const match = trimmed.match(/^(.*?)(\d+)([^\d]*)$/);
  if (!match) return `${trimmed}-2`;
  const [, prefix, digits, suffix] = match;
  const nextNum = Number.parseInt(digits, 10) + 1;
  const padded = String(nextNum).padStart(digits.length, '0');
  return `${prefix}${padded}${suffix}`;
}

export function loadReciboPrefs(): ReciboLocalPrefs | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RECIBO_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    return {
      remember: Boolean(parsed.remember),
      numero: typeof parsed.numero === 'string' ? parsed.numero : '001/2026',
      emitenteNome: typeof parsed.emitenteNome === 'string' ? parsed.emitenteNome : '',
      emitenteDoc: typeof parsed.emitenteDoc === 'string' ? parsed.emitenteDoc : '',
      emitenteContato: typeof parsed.emitenteContato === 'string' ? parsed.emitenteContato : '',
      cidade: typeof parsed.cidade === 'string' ? parsed.cidade : 'São Paulo - SP',
      pixKey: typeof parsed.pixKey === 'string' ? parsed.pixKey : '',
    };
  } catch {
    return null;
  }
}

export function saveReciboPrefs(prefs: ReciboLocalPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    if (!prefs.remember) {
      window.localStorage.removeItem(RECIBO_PREFS_KEY);
      return;
    }
    window.localStorage.setItem(RECIBO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function clearReciboPrefs(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECIBO_PREFS_KEY);
  } catch {
    // Ignore
  }
}
