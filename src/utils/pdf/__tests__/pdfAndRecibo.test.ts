import { PDFDocument } from 'pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import { generateSamplePdfFiles, parsePageRanges } from '../pdfTools';
import { formatLongDatePT, generateReceiptPdf } from '../reciboPdf';
import { valorPorExtensoBRL } from '../valorPorExtenso';

describe('PDF Privado & Gerador de Recibo em PDF', () => {
  describe('parsePageRanges', () => {
    it('parses single pages, ranges, and spaces accurately', () => {
      expect(parsePageRanges('1', 5)).toEqual([0]);
      expect(parsePageRanges('1-3, 5', 5)).toEqual([0, 1, 2, 4]);
      expect(parsePageRanges(' 2 - 4 , 1 ', 5)).toEqual([1, 2, 3, 0]);
    });

    it('rejects empty, inverted, double-comma, out-of-bounds, and malformed range strings', () => {
      expect(() => parsePageRanges('', 5)).toThrow();
      expect(() => parsePageRanges('0', 5)).toThrow();
      expect(() => parsePageRanges('3-1', 5)).toThrow();
      expect(() => parsePageRanges('1,,2', 5)).toThrow();
      expect(() => parsePageRanges('1-6', 5)).toThrow();
      expect(() => parsePageRanges('abc', 5)).toThrow();
      expect(() => parsePageRanges('1--3', 5)).toThrow();
    });
  });

  describe('generateSamplePdfFiles & pdf-lib binary integrity', () => {
    it('creates 2 valid sample PDFs with 3 and 2 pages that can be reloaded by pdf-lib', async () => {
      const samples = await generateSamplePdfFiles();
      expect(samples).toHaveLength(2);
      expect(samples[0].pageCount).toBe(3);
      expect(samples[1].pageCount).toBe(2);

      const reloaded = await PDFDocument.load(await samples[0].file.arrayBuffer());
      expect(reloaded.getPageCount()).toBe(3);
    });
  });

  describe('valorPorExtensoBRL', () => {
    it('converts all standard and tricky BRL values to idiomatic Brazilian Portuguese', () => {
      expect(valorPorExtensoBRL(0)).toBe('zero reais');
      expect(valorPorExtensoBRL(-10)).toBe('zero reais');
      expect(valorPorExtensoBRL(0.01)).toBe('um centavo');
      expect(valorPorExtensoBRL(0.5)).toBe('cinquenta centavos');
      expect(valorPorExtensoBRL(1)).toBe('um real');
      expect(valorPorExtensoBRL(1.01)).toBe('um real e um centavo');
      expect(valorPorExtensoBRL(2)).toBe('dois reais');
      expect(valorPorExtensoBRL(100)).toBe('cem reais');
      expect(valorPorExtensoBRL(101)).toBe('cento e um reais');
      expect(valorPorExtensoBRL(1000)).toBe('um mil reais');
      expect(valorPorExtensoBRL(1200)).toBe('um mil e duzentos reais');
      expect(valorPorExtensoBRL(1250.5)).toBe('um mil, duzentos e cinquenta reais e cinquenta centavos');
      expect(valorPorExtensoBRL(2015.19)).toBe('dois mil e quinze reais e dezenove centavos');
      expect(valorPorExtensoBRL(1000000)).toBe('um milhão de reais');
      expect(valorPorExtensoBRL(1000500)).toBe('um milhão e quinhentos reais');
      expect(valorPorExtensoBRL(2000000)).toBe('dois milhões de reais');
      expect(valorPorExtensoBRL(1000000000)).toBe('um bilhão de reais');
    });
  });

  describe('formatLongDatePT & generateReceiptPdf', () => {
    it('formats ISO date into long Portuguese date', () => {
      expect(formatLongDatePT('2026-03-05')).toBe('5 de março de 2026');
      expect(formatLongDatePT('2026-12-22')).toBe('22 de dezembro de 2026');
    });

    it('generates valid PDF even with emojis, curly quotes, long descriptions, and 1 or 2 vias', async () => {
      const capturedBlobs: Blob[] = [];
      const origCreateObjectURL = URL.createObjectURL;
      const origRevokeObjectURL = URL.revokeObjectURL;
      URL.createObjectURL = vi.fn((blob: Blob) => {
        capturedBlobs.push(blob);
        return 'blob:mock';
      }) as unknown as typeof URL.createObjectURL;
      URL.revokeObjectURL = vi.fn();

      try {
        await generateReceiptPdf({
          numero: '999/2026',
          valor: 1234567.89,
          pagadorNome: 'Empresa “Inovação” & Cia 🎉',
          pagadorDoc: '12.345.678/0001-95',
          referente:
            'Prestação de serviços técnicos especializados com acentuação: ç, ã, õ, é, í, ó, ú, â, ê, ô, à — e texto bem longo para testar a quebra automática de linhas dentro do cartão do recibo sem estourar margens ou sobrepor a caixa de pagamento.',
          formaPagamento: 'Pix',
          cidade: 'São Paulo — SP',
          data: '2026-12-22',
          emitenteNome: 'João Pedro Consultoria 🚀',
          emitenteDoc: '123.456.789-01',
          emitenteContato: 'joao@exemplo.com.br',
          duasVias: true,
        });

        await generateReceiptPdf({
          numero: '',
          valor: 0,
          pagadorNome: '',
          pagadorDoc: '',
          referente: '',
          formaPagamento: 'Dinheiro',
          cidade: '',
          data: '2026-01-01',
          emitenteNome: '',
          emitenteDoc: '',
          emitenteContato: '',
          duasVias: false,
        });

        expect(capturedBlobs).toHaveLength(2);
        const pdf2Vias = await PDFDocument.load(await capturedBlobs[0].arrayBuffer());
        const pdf1Via = await PDFDocument.load(await capturedBlobs[1].arrayBuffer());
        expect(pdf2Vias.getPageCount()).toBe(1);
        expect(pdf1Via.getPageCount()).toBe(1);
      } finally {
        URL.createObjectURL = origCreateObjectURL;
        URL.revokeObjectURL = origRevokeObjectURL;
      }
    });
  });
});
