export interface ParsedDate {
  /** DD/MM/AAAA */
  display: string;
  /** YYYY-MM-DD */
  iso: string;
}

const UPPERCASE_KEEP = new Set([
  'PIX',
  'TED',
  'DOC',
  'IOF',
  'IPVA',
  'IPTU',
  'DARF',
  'FGTS',
  'INSS',
  'SUS',
  'CPF',
  'CNPJ',
  'LTDA',
  'SA',
  'S/A',
  'MEI',
  'ATM',
  'BR',
  'SP',
  'RJ',
  'MG',
  'RS',
  'PR',
  'SC',
  'BA',
  'PE',
  'CE',
  'DF',
  'GO',
  'TIM',
  'HBO',
  'AWS',
  'CDB',
  'LCI',
  'LCA',
  'RDB',
  'B3',
  'XP',
  'BTG',
  'BB',
  'C&A',
  'KFC',
  'UCI',
  'CVC',
  'USP',
  'PUC',
  'FGV',
  'FIAP',
  'OXXO',
  'TV',
  'QR',
]);

const LOWERCASE_WORDS = new Set([
  'de',
  'da',
  'do',
  'das',
  'dos',
  'e',
  'em',
  'na',
  'no',
  'nas',
  'nos',
  'a',
  'o',
  'as',
  'os',
  'para',
  'por',
  'com',
  'sem',
  'ao',
  'aos',
]);

export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)));
}

function smartTitleCase(text: string): string {
  // Only re-case if mostly uppercase (common in Brazilian banks like Itaú, Bradesco, BB, Santander)
  const letters = text.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  if (letters.length === 0) return text;

  const upperCount = (letters.match(/[A-ZÀ-Ý]/g) ?? []).length;
  const isMostlyUpper = upperCount / letters.length > 0.72;
  if (!isMostlyUpper) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  return text
    .split(' ')
    .map((word, index) => {
      if (!word) return word;
      const cleanUpper = word.replace(/^[^A-Z0-9À-Ý&/]+|[^A-Z0-9À-Ý&/]+$/gi, '').toUpperCase();
      if (UPPERCASE_KEEP.has(cleanUpper)) {
        return word.toUpperCase();
      }
      const lower = word.toLowerCase();
      if (index > 0 && LOWERCASE_WORDS.has(lower)) {
        return lower;
      }
      // Preserve words like "99Pop", "iFood"
      if (lower === 'ifood') return 'iFood';
      if (lower === 'youtube') return 'YouTube';
      if (lower === 'icloud') return 'iCloud';
      if (lower === 'openai') return 'OpenAI';
      if (lower === 'chatgpt') return 'ChatGPT';
      if (lower === 'mcdonalds') return 'McDonalds';
      if (lower === 'whatsapp') return 'WhatsApp';

      return lower.replace(/(^|[-/])([a-zà-ÿ])/g, (_, sep: string, ch: string) => sep + ch.toUpperCase());
    })
    .join(' ');
}

/**
 * Cleans messy Brazilian bank statement descriptions while keeping meaningful merchant/context info.
 */
export function cleanDescription(raw: string): string {
  if (!raw) return 'Sem descrição';

  let text = decodeHtmlEntities(raw)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[_]{2,}/g, ' ')
    .replace(/\u00a0/g, ' ');

  // Remove Pix EndToEnd IDs (e.g. E12345678202601151234ABCDEF12345)
  text = text.replace(/\bE\d{8}\d{12}[A-Z0-9]{6,}\b/gi, ' ');

  // Remove noisy card/gateway prefixes while preserving meaningful words
  text = text
    .replace(/^(?:COMPRA\s+(?:NO\s+)?(?:CARTAO\s+)?(?:DEBITO|CREDITO|DEB|CRED)\s*[-:/]*\s*)/i, '')
    .replace(/^(?:RSHOP|PAGTO\s+ELETRON(?:\s+COBRANCA)?|PAG\*|PG\s*\*|MP\s*\*|EBN\*|IFD\*|MERCPAGO\*|SUMUP\s*\*|STONE\*)\s*/i, '')
    .replace(/^(?:PAGAMENTO\s+EFETUADO\s*[-:]\s*)/i, 'Pagamento - ')
    .replace(/\b(?:NSU|AUT|AUTH|DOC|CTR|REF|COD|PROT|PROTOCOLO)\s*[:#-]?\s*[A-Z0-9]{4,}\b/gi, ' ')
    // Remove standalone long numeric sequences (10+ digits, like transaction hashes or raw CPFs/account codes)
    .replace(/\b\d{10,}\b/g, ' ')
    // Remove redundant card masked endings like "****1234" or "CARTAO 1234"
    .replace(/\*{2,}\d{4}/g, ' ')
    // Normalize repeated separators
    .replace(/\s*\*\s*/g, ' ')
    .replace(/\s*-\s*-\s*/g, ' - ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[\s\-–—:/.,*]+|[\s\-–—:/.,*]+$/g, '')
    .trim();

  if (!text) {
    text = raw.replace(/\s+/g, ' ').trim();
  }

  return smartTitleCase(text);
}

/**
 * Parses Brazilian or international currency numbers into a standard JS number.
 */
export function parseBrazilianAmount(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Math.round(raw * 100) / 100 : null;
  }
  if (!raw) return null;

  let str = String(raw).trim();
  if (!str) return null;

  let isNegative = false;

  // Accounting parentheses: (123,45) -> -123.45
  if (str.startsWith('(') && str.endsWith(')')) {
    isNegative = true;
    str = str.slice(1, -1).trim();
  }

  // Trailing D / C markers common in Banco do Brasil / Caixa exports (e.g. "250,00 D")
  const trailingDC = str.match(/\s*([DC])$/i);
  if (trailingDC) {
    if (trailingDC[1].toUpperCase() === 'D') isNegative = true;
    str = str.slice(0, -trailingDC[0].length).trim();
  }

  // Strip currency symbols and spaces
  str = str.replace(/R\$/gi, '').replace(/\s+/g, '');

  if (str.startsWith('-')) {
    isNegative = true;
    str = str.slice(1);
  } else if (str.startsWith('+')) {
    str = str.slice(1);
  }

  // Keep only digits, commas and dots
  str = str.replace(/[^0-9.,]/g, '');
  if (!str) return null;

  const hasComma = str.includes(',');
  const hasDot = str.includes('.');

  let normalized = str;
  if (hasComma && hasDot) {
    const lastComma = str.lastIndexOf(',');
    const lastDot = str.lastIndexOf('.');
    if (lastComma > lastDot) {
      // Brazilian format: 1.234,56
      normalized = str.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 1,234.56
      normalized = str.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Check if comma is decimal separator (1 or 2 digits after last comma)
    const parts = str.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = `${parts[0]}.${parts[1]}`;
    } else if (parts.length > 2) {
      normalized = str.replace(/,/g, '');
    } else {
      normalized = str.replace(',', '.');
    }
  } else if (hasDot) {
    const parts = str.split('.');
    if (parts.length > 2) {
      // Thousands separators without decimals: 1.234.567
      normalized = str.replace(/\./g, '');
    }
  }

  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed)) return null;

  const signed = isNegative ? -Math.abs(parsed) : parsed;
  return Math.round(signed * 100) / 100;
}

function buildValidDate(year: number, month: number, day: number): ParsedDate | null {
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return null;
  }
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const yyyy = String(year);
  return {
    display: `${dd}/${mm}/${yyyy}`,
    iso: `${yyyy}-${mm}-${dd}`,
  };
}

/**
 * Parses OFX dates (YYYYMMDDHHMMSS[-3:BRT]), Brazilian dates (DD/MM/YYYY, DD/MM/YY),
 * and ISO dates (YYYY-MM-DD).
 */
export function parseAnyDate(raw: string | null | undefined): ParsedDate | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  // OFX timestamp: 20260115120000[-3:BRT] or 20260115
  const ofxMatch = trimmed.match(/^(\d{4})(\d{2})(\d{2})(?:\d{2,6})?(?:\.\d+)?(?:\[.*\])?$/);
  if (ofxMatch) {
    return buildValidDate(
      Number(ofxMatch[1]),
      Number(ofxMatch[2]),
      Number(ofxMatch[3]),
    );
  }

  // ISO format: YYYY-MM-DD or YYYY/MM/DD (optionally with time)
  const isoMatch = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    return buildValidDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3]),
    );
  }

  // Brazilian format: DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY or DD/MM/YY
  const brMatch = trimmed.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})(?:\s.*)?$/);
  if (brMatch) {
    const day = Number(brMatch[1]);
    const month = Number(brMatch[2]);
    let year = Number(brMatch[3]);
    if (year < 100) {
      year += year >= 70 ? 1900 : 2000;
    }
    return buildValidDate(year, month, day);
  }

  return null;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatPercentBR(value: number, decimals = 2): string {
  return `${value.toFixed(decimals).replace('.', ',')}%`;
}
