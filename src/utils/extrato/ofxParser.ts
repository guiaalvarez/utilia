import { ParseResult, Transaction, TransactionType } from '../../types/transaction';
import { suggestCategory } from './categorizer';
import { cleanDescription, decodeHtmlEntities, parseAnyDate, parseBrazilianAmount } from './cleaner';

const BRAZILIAN_BANK_CODES: Record<string, string> = {
  '001': 'Banco do Brasil',
  '033': 'Santander',
  '077': 'Banco Inter',
  '104': 'Caixa Econômica',
  '208': 'BTG Pactual',
  '212': 'Banco Original',
  '237': 'Bradesco',
  '260': 'Nubank',
  '290': 'PagBank',
  '323': 'Mercado Pago',
  '336': 'C6 Bank',
  '341': 'Itaú',
  '380': 'PicPay',
  '422': 'Banco Safra',
  '655': 'Banco Votorantim',
  '748': 'Sicredi',
  '756': 'Sicoob',
};

/**
 * Extracts a tag value from SGML OFX (no closing tag) or XML OFX (with closing tag).
 */
function extractTagValue(block: string, tag: string): string | undefined {
  // Match <TAG>value until next tag '<' or newline (works for both SGML and XML OFX)
  const regex = new RegExp(`<${tag}>\\s*([^<\\r\\n]+)`, 'i');
  const match = block.match(regex);
  if (!match) return undefined;
  return decodeHtmlEntities(match[1].trim());
}

function detectBankName(content: string): string | undefined {
  const bankIdRaw = extractTagValue(content, 'BANKID');
  if (bankIdRaw) {
    const padded = bankIdRaw.replace(/\D/g, '').padStart(3, '0').slice(-3);
    if (BRAZILIAN_BANK_CODES[padded]) {
      return BRAZILIAN_BANK_CODES[padded];
    }
  }

  const org = extractTagValue(content, 'ORG');
  if (org) {
    const upper = org.toUpperCase();
    if (upper.includes('ITAU')) return 'Itaú';
    if (upper.includes('BRADESCO')) return 'Bradesco';
    if (upper.includes('BRASIL') || upper === 'BB') return 'Banco do Brasil';
    if (upper.includes('SANTANDER')) return 'Santander';
    if (upper.includes('NU PAGAMENTOS') || upper.includes('NUBANK')) return 'Nubank';
    if (upper.includes('CAIXA')) return 'Caixa Econômica';
    if (upper.includes('INTER')) return 'Banco Inter';
    if (upper.includes('BTG')) return 'BTG Pactual';
    if (upper.includes('C6')) return 'C6 Bank';
    return org.slice(0, 32);
  }

  return undefined;
}

const DEBIT_TRNTYPES = new Set([
  'DEBIT',
  'PAYMENT',
  'FEE',
  'SRVCHG',
  'ATM',
  'POS',
  'CHECK',
  'CASH',
  'REPEATPMT',
]);

/**
 * Parses OFX files (both legacy SGML ISO-8859-1 from Itaú/Bradesco/BB/Santander and XML v2 from Nubank/Inter).
 */
export function parseOfxContent(
  content: string,
  fileName: string,
  encoding: 'UTF-8' | 'ISO-8859-1',
  fileId: string,
): ParseResult {
  const warnings: string[] = [];
  const bankName = detectBankName(content);

  // Locate <STMTTRN> blocks robustly, even if closing </STMTTRN> tags are omitted in old SGML files
  const blockMatches: string[] = [];
  const closedRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
  let match: RegExpExecArray | null;
  while ((match = closedRegex.exec(content)) !== null) {
    blockMatches.push(match[1]);
  }

  if (blockMatches.length === 0 && /<STMTTRN>/i.test(content)) {
    const parts = content.split(/<STMTTRN>/i).slice(1);
    for (const part of parts) {
      const endIdx = part.search(/<\/BANKTRANLIST>|<\/CCSTMTTRNRS>|<LEDGERBAL>/i);
      blockMatches.push(endIdx >= 0 ? part.slice(0, endIdx) : part);
    }
  }

  const transactions: Transaction[] = [];

  blockMatches.forEach((block, idx) => {
    const dtPosted = extractTagValue(block, 'DTPOSTED') ?? extractTagValue(block, 'DTUSER');
    const trnAmtRaw = extractTagValue(block, 'TRNAMT');
    const trnType = (extractTagValue(block, 'TRNTYPE') ?? '').toUpperCase();
    const fitId = extractTagValue(block, 'FITID');
    const name = extractTagValue(block, 'NAME') ?? '';
    const memo = extractTagValue(block, 'MEMO') ?? '';

    const parsedDate = parseAnyDate(dtPosted);
    let amount = parseBrazilianAmount(trnAmtRaw);

    if (!parsedDate || amount === null) {
      return;
    }

    // Some old bank OFX generators omit the minus sign even when TRNTYPE is DEBIT
    if (amount > 0 && DEBIT_TRNTYPES.has(trnType) && trnAmtRaw && !trnAmtRaw.trim().startsWith('+')) {
      // Only flip when the entire file has no negative amounts — checked below; for single row keep explicit sign
      // unless TRNTYPE is explicitly DEBIT and amount came unsigned without '+'
      const hasAnyNegativeInFile = /<TRNAMT>\s*-/i.test(content);
      if (!hasAnyNegativeInFile) {
        amount = -Math.abs(amount);
      }
    }

    // Build raw description avoiding duplicate text when NAME and MEMO overlap
    let rawDescription = '';
    if (name && memo) {
      const nameLower = name.toLowerCase();
      const memoLower = memo.toLowerCase();
      if (memoLower.includes(nameLower)) {
        rawDescription = memo;
      } else if (nameLower.includes(memoLower)) {
        rawDescription = name;
      } else {
        rawDescription = `${name} - ${memo}`;
      }
    } else {
      rawDescription = memo || name || trnType || 'Lançamento bancário';
    }

    const description = cleanDescription(rawDescription);
    const type: TransactionType = amount >= 0 ? 'Entrada' : 'Saída';
    const category = suggestCategory(`${description} ${rawDescription}`, type);

    transactions.push({
      id: `${fileId}-ofx-${idx}-${fitId ?? parsedDate.iso}`,
      date: parsedDate.display,
      isoDate: parsedDate.iso,
      description,
      rawDescription,
      amount,
      type,
      category,
      sourceFile: fileName,
      bankName,
      fitId,
    });
  });

  if (transactions.length === 0) {
    warnings.push('Nenhuma transação <STMTTRN> válida foi encontrada neste arquivo OFX.');
  }

  return {
    transactions,
    fileSummary: {
      id: fileId,
      fileName,
      format: 'OFX',
      encoding,
      bankName,
      transactionCount: transactions.length,
      warnings,
    },
  };
}
