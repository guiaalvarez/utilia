import { formatBRL } from '../extrato/cleaner';
import { valorPorExtensoBRL } from './valorPorExtenso';

export interface ReceiptData {
  numero: string;
  valor: number;
  pagadorNome: string;
  pagadorDoc: string;
  referente: string;
  formaPagamento: string;
  cidade: string;
  data: string; // YYYY-MM-DD
  emitenteNome: string;
  emitenteDoc: string;
  emitenteContato: string;
  duasVias: boolean;
  /** 'recibo' = quitação de valor já pago; 'cobranca' = pedido/fatura de pagamento com Pix */
  documentMode?: 'recibo' | 'cobranca';
  pixKey?: string;
  pixQrDataUrl?: string;
}

const MONTHS_PT = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export function formatLongDatePT(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;
  const day = Number(m[3]);
  const monthIdx = Number(m[2]) - 1;
  const year = m[1];
  return `${day} de ${MONTHS_PT[monthIdx] ?? m[2]} de ${year}`;
}

/**
 * Normalizes smart punctuation and strips characters outside WinAnsiEncoding
 * so StandardFonts.Helvetica renders Portuguese accents cleanly without throwing.
 */
function sanitizeWinAnsi(text: string): string {
  return text
    .replace(/[\r\n]+/g, ' ')
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[—–]/g, '-')
    .replace(/…/g, '...')
    .replace(/•/g, '-')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  measure: (t: string, size: number) => number,
): string[] {
  const words = sanitizeWinAnsi(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (measure(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateReceiptPdf(data: ReceiptData): Promise<void> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');

  const doc = await PDFDocument.create();
  const page = doc.addPage([595.28, 841.89]); // A4
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  const measureBold = (t: string, s: number) => fontBold.widthOfTextAtSize(t, s);
  const measureReg = (t: string, s: number) => fontReg.widthOfTextAtSize(t, s);

  const isCobranca = data.documentMode === 'cobranca';
  let embeddedQr: Awaited<ReturnType<typeof doc.embedPng>> | null = null;
  if (data.pixQrDataUrl && data.pixQrDataUrl.startsWith('data:image/png;base64,')) {
    const base64 = data.pixQrDataUrl.slice('data:image/png;base64,'.length);
    const bin = atob(base64);
    const qrBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) qrBytes[i] = bin.charCodeAt(i);
    embeddedQr = await doc.embedPng(qrBytes);
  }

  const drawCopy = (topY: number, boxHeight: number, viaLabel?: string) => {
    const left = 40;
    const width = 515.28;
    const bottomY = topY - boxHeight;

    // Outer card border
    page.drawRectangle({
      x: left,
      y: bottomY,
      width,
      height: boxHeight,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.8, 0.84, 0.88),
      borderWidth: 1,
    });

    // Dark slate top header bar
    const headerH = 54;
    page.drawRectangle({
      x: left,
      y: topY - headerH,
      width,
      height: headerH,
      color: rgb(0.06, 0.09, 0.16),
    });

    const baseTitle = isCobranca ? 'COBRANÇA / RECIBO PIX' : 'RECIBO DE PAGAMENTO';
    const titulo = data.numero.trim()
      ? `${baseTitle}  Nº ${sanitizeWinAnsi(data.numero.trim())}`
      : baseTitle;

    page.drawText(titulo, {
      x: left + 18,
      y: topY - 26,
      size: 13,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    if (viaLabel) {
      page.drawText(sanitizeWinAnsi(viaLabel), {
        x: left + 18,
        y: topY - 42,
        size: 8.5,
        font: fontReg,
        color: rgb(0.64, 0.72, 0.8),
      });
    } else {
      page.drawText('Emitido com Utilia — Documento 100% privado', {
        x: left + 18,
        y: topY - 42,
        size: 8.5,
        font: fontReg,
        color: rgb(0.64, 0.72, 0.8),
      });
    }

    // Emerald amount pill on right of header
    const valorStr = sanitizeWinAnsi(formatBRL(data.valor));
    const pillW = Math.max(124, measureBold(valorStr, 13) + 28);
    page.drawRectangle({
      x: left + width - pillW - 16,
      y: topY - 41,
      width: pillW,
      height: 28,
      color: rgb(0.06, 0.72, 0.51),
    });
    const valWidth = measureBold(valorStr, 13);
    page.drawText(valorStr, {
      x: left + width - pillW - 16 + (pillW - valWidth) / 2,
      y: topY - 31.5,
      size: 13,
      font: fontBold,
      color: rgb(1, 1, 1),
    });

    // Body text
    let cursorY = topY - headerH - 22;
    const innerLeft = left + 20;
    const qrSide = embeddedQr ? 82 : 0;
    const maxTextW = embeddedQr ? width - 40 - qrSide - 16 : width - 40;

    const pagadorStr = data.pagadorDoc.trim()
      ? `${data.pagadorNome.trim() || '__________________________'} (CPF/CNPJ: ${data.pagadorDoc.trim()})`
      : data.pagadorNome.trim() || '__________________________';

    const extenso = valorPorExtensoBRL(data.valor);
    const bodyParagraph = isCobranca
      ? `Demonstrativo de cobrança para ${pagadorStr}, no valor de ${formatBRL(data.valor)} ` +
        `(${extenso}), referente a: ${data.referente.trim() || 'serviços prestados'}.`
      : `Recebi(emos) de ${pagadorStr}, a importância de ${formatBRL(data.valor)} ` +
        `(${extenso}), referente a: ${data.referente.trim() || 'serviços prestados'}.`;

    let bodySize = 10.2;
    let lines = wrapText(bodyParagraph, maxTextW, bodySize, measureReg);
    if (lines.length > 5) {
      bodySize = 8.9;
      lines = wrapText(bodyParagraph, maxTextW, bodySize, measureReg);
    }
    const lineStep = bodySize >= 10 ? 14.5 : 12.5;
    for (const line of lines.slice(0, 7)) {
      page.drawText(line, {
        x: innerLeft,
        y: cursorY,
        size: bodySize,
        font: fontReg,
        color: rgb(0.12, 0.16, 0.23),
      });
      cursorY -= lineStep;
    }

    if (embeddedQr) {
      const qrBoxX = left + width - 20 - qrSide;
      const qrBoxY = topY - headerH - 16 - qrSide;
      page.drawRectangle({
        x: qrBoxX - 4,
        y: qrBoxY - 14,
        width: qrSide + 8,
        height: qrSide + 18,
        color: rgb(0.98, 0.99, 0.99),
        borderColor: rgb(0.82, 0.92, 0.87),
        borderWidth: 0.8,
      });
      page.drawImage(embeddedQr, {
        x: qrBoxX,
        y: qrBoxY,
        width: qrSide,
        height: qrSide,
      });
      const qrLabel = isCobranca ? 'Pague via Pix' : 'QR Pix Emitente';
      const qrLabelW = measureBold(qrLabel, 7.5);
      page.drawText(qrLabel, {
        x: qrBoxX + (qrSide - qrLabelW) / 2,
        y: qrBoxY - 10,
        size: 7.5,
        font: fontBold,
        color: rgb(0.05, 0.48, 0.34),
      });
    }

    cursorY = Math.min(cursorY - 6, embeddedQr ? topY - headerH - qrSide - 38 : cursorY - 6);

    // Forma de pagamento + quitação/instrução box
    const fullInnerW = width - 40;
    page.drawRectangle({
      x: innerLeft,
      y: cursorY - 26,
      width: fullInnerW,
      height: 30,
      color: rgb(0.96, 0.97, 0.98),
      borderColor: rgb(0.89, 0.91, 0.94),
      borderWidth: 0.75,
    });

    const footerNote = isCobranca
      ? `Pagamento via ${data.formaPagamento}${data.pixKey?.trim() ? ` (Chave: ${data.pixKey.trim()})` : ''}   |   Válido como recibo mediante comprovante bancário.`
      : `Forma de pagamento: ${data.formaPagamento}   |   Para maior clareza, firmo(amos) o presente recibo dando plena quitação.`;

    page.drawText(sanitizeWinAnsi(footerNote), {
      x: innerLeft + 10,
      y: cursorY - 15,
      size: 8.4,
      font: fontReg,
      color: rgb(0.28, 0.34, 0.42),
    });

    cursorY -= 44;

    // Cidade e data
    const localData = `${data.cidade.trim() || 'Local'}, ${formatLongDatePT(data.data)}.`;
    page.drawText(sanitizeWinAnsi(localData), {
      x: innerLeft,
      y: cursorY,
      size: 9.8,
      font: fontReg,
      color: rgb(0.2, 0.25, 0.33),
    });

    // Signature block anchored near bottom of card
    const sigLineY = bottomY + 50;
    const sigWidth = 250;
    const sigX = left + (width - sigWidth) / 2;

    page.drawLine({
      start: { x: sigX, y: sigLineY },
      end: { x: sigX + sigWidth, y: sigLineY },
      thickness: 0.9,
      color: rgb(0.3, 0.36, 0.45),
    });

    const emitNome = sanitizeWinAnsi(data.emitenteNome.trim() || 'Assinatura do Emitente');
    const emitNomeW = measureBold(emitNome, 10);
    page.drawText(emitNome, {
      x: left + (width - emitNomeW) / 2,
      y: sigLineY - 14,
      size: 10,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });

    const subParts: string[] = [];
    if (data.emitenteDoc.trim()) subParts.push(`CPF/CNPJ: ${data.emitenteDoc.trim()}`);
    if (data.emitenteContato.trim()) subParts.push(data.emitenteContato.trim());
    if (subParts.length > 0) {
      const subText = sanitizeWinAnsi(subParts.join('  •  '));
      const subW = measureReg(subText, 8.5);
      page.drawText(subText, {
        x: left + (width - subW) / 2,
        y: sigLineY - 27,
        size: 8.5,
        font: fontReg,
        color: rgb(0.39, 0.45, 0.54),
      });
    }
  };

  if (data.duasVias) {
    drawCopy(806, 360, '1ª Via — Pagador');

    // Dashed cut line in the middle
    const midY = 421;
    for (let x = 40; x < 555; x += 10) {
      page.drawLine({
        start: { x, y: midY },
        end: { x: Math.min(x + 5, 555), y: midY },
        thickness: 0.8,
        color: rgb(0.65, 0.7, 0.76),
      });
    }

    drawCopy(396, 360, '2ª Via — Emitente');
  } else {
    drawCopy(790, 400);
  }

  const bytes = await doc.save();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const numSlug = data.numero.trim().replace(/[^a-zA-Z0-9_-]/g, '-') || data.data;
  a.href = url;
  a.download = `${isCobranca ? 'Cobranca_Pix' : 'Recibo'}_${numSlug}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
