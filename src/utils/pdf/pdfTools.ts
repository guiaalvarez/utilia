export interface InspectedPdf {
  id: string;
  file: File;
  fileName: string;
  sizeBytes: number;
  pageCount: number;
}

export async function inspectPdfFile(file: File): Promise<InspectedPdf> {
  const { PDFDocument } = await import('pdf-lib');
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    file,
    fileName: file.name,
    sizeBytes: file.size,
    pageCount: doc.getPageCount(),
  };
}

function triggerPdfDownload(bytes: Uint8Array, fileName: string) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function mergePdfFiles(items: InspectedPdf[], outputName = 'Utilia_Unificado.pdf'): Promise<number> {
  const { PDFDocument } = await import('pdf-lib');
  const merged = await PDFDocument.create();

  for (const item of items) {
    const srcBytes = await item.file.arrayBuffer();
    const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
    const indices = srcDoc.getPageIndices();
    const copiedPages = await merged.copyPages(srcDoc, indices);
    copiedPages.forEach((p) => merged.addPage(p));
  }

  const finalBytes = await merged.save();
  triggerPdfDownload(finalBytes, outputName);
  return merged.getPageCount();
}

/**
 * Parses page ranges like "1-3, 5, 8-10" into 0-based page indices.
 */
export function parsePageRanges(spec: string, maxPages: number): number[] {
  const trimmed = spec.trim();
  if (!trimmed) {
    throw new Error('Informe ao menos uma página ou intervalo (ex.: 1-3, 5).');
  }

  const indices: number[] = [];
  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);

  for (const part of parts) {
    const rangeMatch = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
        throw new Error(`Intervalo "${part}" fora do total de ${maxPages} páginas.`);
      }
      if (start <= end) {
        for (let p = start; p <= end; p++) indices.push(p - 1);
      } else {
        for (let p = start; p >= end; p--) indices.push(p - 1);
      }
      continue;
    }

    const singleMatch = part.match(/^(\d+)$/);
    if (singleMatch) {
      const page = Number(singleMatch[1]);
      if (page < 1 || page > maxPages) {
        throw new Error(`Página ${page} fora do total de ${maxPages} páginas.`);
      }
      indices.push(page - 1);
      continue;
    }

    throw new Error(`Trecho inválido "${part}". Use números e hífens, como "1-3, 5".`);
  }

  return indices;
}

export async function extractPdfPages(
  item: InspectedPdf,
  rangeSpec: string,
): Promise<number> {
  const indices = parsePageRanges(rangeSpec, item.pageCount);
  const { PDFDocument } = await import('pdf-lib');

  const srcBytes = await item.file.arrayBuffer();
  const srcDoc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, indices);
  copied.forEach((p) => outDoc.addPage(p));

  const outBytes = await outDoc.save();
  const baseName = item.fileName.replace(/\.pdf$/i, '');
  triggerPdfDownload(outBytes, `${baseName}_paginas.pdf`);
  return copied.length;
}

/**
 * Generates 2 realistic sample PDFs locally in memory so users can test Merge & Split in 1 click.
 */
export async function generateSamplePdfFiles(): Promise<InspectedPdf[]> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');

  async function buildPdf(fileName: string, title: string, pages: string[]): Promise<InspectedPdf> {
    const doc = await PDFDocument.create();
    const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await doc.embedFont(StandardFonts.Helvetica);

    pages.forEach((body, idx) => {
      const page = doc.addPage([595, 842]);
      page.drawRectangle({ x: 40, y: 745, width: 515, height: 55, color: rgb(0.06, 0.09, 0.16) });
      page.drawText('Utilia — Documento de Exemplo', {
        x: 56,
        y: 774,
        size: 14,
        font: fontBold,
        color: rgb(0.2, 0.83, 0.6),
      });
      page.drawText(`${title} (Pagina ${idx + 1} de ${pages.length})`, {
        x: 56,
        y: 756,
        size: 10,
        font: fontReg,
        color: rgb(0.9, 0.94, 0.97),
      });
      page.drawText(body, {
        x: 56,
        y: 690,
        size: 12,
        font: fontReg,
        color: rgb(0.15, 0.2, 0.28),
        maxWidth: 480,
        lineHeight: 18,
      });
    });

    const bytes = await doc.save();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const file = new File([copy.buffer], fileName, { type: 'application/pdf' });
    return {
      id: `sample-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      fileName,
      sizeBytes: file.size,
      pageCount: pages.length,
    };
  }

  const pdf1 = await buildPdf('Contrato_Prestacao_Exemplo.pdf', 'Contrato de Prestacao de Servicos', [
    'Clausula 1 - Objeto: Prestacao de servicos de consultoria financeira e tecnologica.',
    'Clausula 2 - Honorarios e Condicoes de Pagamento: Faturamento mensal mediante NF-e.',
    'Clausula 3 - Confidencialidade e Vigencia: Assinatura das partes envolvidas.',
  ]);
  const pdf2 = await buildPdf('Recibo_Comprovante_Exemplo.pdf', 'Comprovante de Pagamento', [
    'Recibo #2026-12: Valor recebido R$ 4.335,00 referente a NF-e 48210.',
    'Anexo: Demonstrativo de retencoes e dados bancarios para conferencia.',
  ]);

  return [pdf1, pdf2];
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}
