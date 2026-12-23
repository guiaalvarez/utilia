import { describe, expect, it } from 'vitest';
import { suggestCategory } from '../categorizer';
import { cleanDescription, parseAnyDate, parseBrazilianAmount } from '../cleaner';
import { parseCsvContent } from '../csvParser';
import { decodeFileBuffer } from '../encoding';
import { parseOfxContent } from '../ofxParser';

describe('LimpaExtrato — Encoding, Cleaner, Parsers e Categorizer', () => {
  describe('decodeFileBuffer', () => {
    it('detects UTF-8 with BOM and strips BOM', () => {
      const content = new TextEncoder().encode('Descrição;Valor\nAçaí;-25,00');
      const withBom = new Uint8Array(3 + content.length);
      withBom.set([0xef, 0xbb, 0xbf], 0);
      withBom.set(content, 3);
      const res = decodeFileBuffer(withBom.buffer);
      expect(res.encoding).toBe('UTF-8');
      expect(res.text.startsWith('Descrição')).toBe(true);
    });

    it('detects ISO-8859-1 / Windows-1252 bytes for Brazilian accents', () => {
      // "Farmácia Pão de Açúcar" in Latin-1 bytes
      const latin1Str = 'Farm\u00e1cia P\u00e3o de A\u00e7\u00facar';
      const bytes = new Uint8Array(latin1Str.length);
      for (let i = 0; i < latin1Str.length; i++) bytes[i] = latin1Str.charCodeAt(i);
      const res = decodeFileBuffer(bytes.buffer);
      expect(res.encoding).toBe('ISO-8859-1');
      expect(res.text).toBe('Farmácia Pão de Açúcar');
    });
  });

  describe('parseBrazilianAmount', () => {
    it('parses Brazilian, US, accounting parentheses, R$, and D/C markers', () => {
      expect(parseBrazilianAmount('1.234,56')).toBe(1234.56);
      expect(parseBrazilianAmount('-1.234,56')).toBe(-1234.56);
      expect(parseBrazilianAmount('R$ 2.500,00')).toBe(2500);
      expect(parseBrazilianAmount('R$ -89,90')).toBe(-89.9);
      expect(parseBrazilianAmount('(150,25)')).toBe(-150.25);
      expect(parseBrazilianAmount('320,00 D')).toBe(-320);
      expect(parseBrazilianAmount('320,00 C')).toBe(320);
      expect(parseBrazilianAmount('1,234.56')).toBe(1234.56);
      expect(parseBrazilianAmount('-45.90')).toBe(-45.9);
      expect(parseBrazilianAmount('abc')).toBeNull();
      expect(parseBrazilianAmount('')).toBeNull();
    });
  });

  describe('parseAnyDate', () => {
    it('parses OFX, ISO, and Brazilian dates and rejects invalid calendar dates', () => {
      expect(parseAnyDate('20261205120000[-3:BRT]')).toEqual({ display: '05/12/2026', iso: '2026-12-05' });
      expect(parseAnyDate('20260228')).toEqual({ display: '28/02/2026', iso: '2026-02-28' });
      expect(parseAnyDate('2026-07-15')).toEqual({ display: '15/07/2026', iso: '2026-07-15' });
      expect(parseAnyDate('05/01/2026')).toEqual({ display: '05/01/2026', iso: '2026-01-05' });
      expect(parseAnyDate('05/01/26')).toEqual({ display: '05/01/2026', iso: '2026-01-05' });
      expect(parseAnyDate('31/02/2026')).toBeNull();
      expect(parseAnyDate('99/99/2026')).toBeNull();
      expect(parseAnyDate('Texto qualquer')).toBeNull();
    });
  });

  describe('cleanDescription', () => {
    it('strips noisy bank prefixes, NSU/DOC/EndToEnd IDs and applies smart title case', () => {
      expect(cleanDescription('COMPRA NO DEBITO PAO DE ACUCAR LOJA 42 NSU 994821')).toBe('Pao de Acucar Loja 42');
      expect(cleanDescription('PIX ENVIADO - JOAO SILVA E34100000202612121010ABCD998877')).toBe('PIX Enviado - Joao Silva');
      expect(cleanDescription('PG *IFOOD *RESTAURANTE &amp; BAR')).toBe('iFood Restaurante & Bar');
      expect(cleanDescription('RSHOP-UBER *TRIP AUT 883211')).toBe('Uber Trip');
    });
  });

  describe('suggestCategory', () => {
    it('prioritizes specific merchants over generic Pix and distinguishes Mercado Livre/Pago/Bitcoin from Supermercado', () => {
      expect(suggestCategory('PIX Enviado - Padaria Central', 'Saída')).toBe('Alimentação');
      expect(suggestCategory('PIX Enviado - Joao Silva', 'Saída')).toBe('Transferência/Pix');
      expect(suggestCategory('Pagto Salario Empresa Tech', 'Entrada')).toBe('Salário e Renda');
      expect(suggestCategory('Mercado Livre Compra Notebook', 'Saída')).toBe('Compras');
      expect(suggestCategory('Mercado Pago *Loja X', 'Saída')).toBe('Compras');
      expect(suggestCategory('Mercado Bitcoin Deposito', 'Saída')).toBe('Investimentos');
      expect(suggestCategory('Supermercado Carrefour', 'Saída')).toBe('Mercado');
      expect(suggestCategory('Pão de Açúcar Loja 12', 'Saída')).toBe('Mercado');
      expect(suggestCategory('Drogaria São Paulo', 'Saída')).toBe('Saúde');
      expect(suggestCategory('Auto Posto Ipiranga', 'Saída')).toBe('Transporte');
      expect(suggestCategory('Uber Eats Delivery', 'Saída')).toBe('Alimentação');
      expect(suggestCategory('Amazon Prime Video', 'Saída')).toBe('Assinaturas');
      expect(suggestCategory('Amazon.com.br Marketplace', 'Saída')).toBe('Compras');
      expect(suggestCategory('Netflix.com Assinatura', 'Saída')).toBe('Assinaturas');
    });
  });

  describe('parseOfxContent', () => {
    it('parses legacy SGML OFX without closing </STMTTRN> tags and detects bank', () => {
      const sgmlNoClose = `OFXHEADER:100
DATA:OFXSGML
<OFX>
<SIGNONMSGSRSV1><SONRS><FI><ORG>BANCO BRADESCO S.A.<FID>237</FI></SONRS></SIGNONMSGSRSV1>
<BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKACCTFROM><BANKID>237</BANKACCTFROM>
<BANKTRANLIST>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261110120000[-3:BRT]
<TRNAMT>-85.50
<FITID>BRAD1
<MEMO>COMPRA CARTAO DEB DROGA RAIA
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261112120000[-3:BRT]
<TRNAMT>1500.00
<FITID>BRAD2
<NAME>PIX RECEBIDO
<MEMO>PIX RECEBIDO - CLIENTE ACME
</BANKTRANLIST>
</STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

      const res = parseOfxContent(sgmlNoClose, 'bradesco.ofx', 'ISO-8859-1', 'f1');
      expect(res.fileSummary.bankName).toBe('Bradesco');
      expect(res.transactions).toHaveLength(2);
      expect(res.transactions[0].amount).toBe(-85.5);
      expect(res.transactions[0].category).toBe('Saúde');
      expect(res.transactions[1].amount).toBe(1500);
      expect(res.transactions[1].description).toBe('PIX Recebido - Cliente Acme');
    });

    it('handles unsigned positive TRNAMT when TRNTYPE is DEBIT and no negative amounts exist in file', () => {
      const unsignedOfx = `<OFX><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261001</DTPOSTED><TRNAMT>120.00</TRNAMT><MEMO>UBER TRIP</MEMO></STMTTRN>
<STMTTRN><TRNTYPE>CREDIT</TRNTYPE><DTPOSTED>20261002</DTPOSTED><TRNAMT>500.00</TRNAMT><MEMO>DEPOSITO</MEMO></STMTTRN>
</BANKTRANLIST></OFX>`;
      const res = parseOfxContent(unsignedOfx, 'caixa.ofx', 'UTF-8', 'f2');
      expect(res.transactions[0].amount).toBe(-120);
      expect(res.transactions[0].type).toBe('Saída');
      expect(res.transactions[1].amount).toBe(500);
      expect(res.transactions[1].type).toBe('Entrada');
    });
  });

  describe('parseCsvContent', () => {
    it('parses semicolon CSV with metadata preamble, skips Saldo lines, and handles split Credit/Debit columns', () => {
      const csv = `Banco Bradesco S.A.
Agência: 0123;Conta: 45678-9

Data;Histórico;Crédito (R$);Débito (R$)
01/12/2026;Saldo Anterior;1.000,00;
02/12/2026;PIX RECEBIDO FREELANCE;2.350,00;
03/12/2026;COMPRA DEB CARREFOUR;;415,80
04/12/2026;S A L D O;2.934,20;`;

      const res = parseCsvContent(csv, 'bradesco.csv', 'ISO-8859-1', 'c1');
      expect(res.fileSummary.separator).toBe(';');
      expect(res.fileSummary.bankName).toBe('Bradesco');
      expect(res.transactions).toHaveLength(2);
      expect(res.transactions[0].amount).toBe(2350);
      expect(res.transactions[0].type).toBe('Entrada');
      expect(res.transactions[1].amount).toBe(-415.8);
      expect(res.transactions[1].category).toBe('Mercado');
    });

    it('parses comma-delimited Nubank CSV with quoted descriptions containing commas', () => {
      const csv = `date,title,amount
2026-12-01,"Restaurante Sabor, Grill e Bar",-89.90
2026-12-02,"Estorno Mercado Livre",120.00`;

      const res = parseCsvContent(csv, 'nubank_fatura.csv', 'UTF-8', 'c2');
      expect(res.fileSummary.separator).toBe(',');
      expect(res.fileSummary.bankName).toBe('Nubank');
      expect(res.transactions).toHaveLength(2);
      expect(res.transactions[0].description).toBe('Restaurante Sabor, Grill e Bar');
      expect(res.transactions[0].amount).toBe(-89.9);
      expect(res.transactions[1].category).toBe('Compras');
    });

    it('handles explicit D/C Tipo column on unsigned values', () => {
      const csv = `Data;Descrição;Tipo;Valor
10/12/2026;ENEL ENERGIA;D;198,40
11/12/2026;TED RECEBIDA;C;900,00`;

      const res = parseCsvContent(csv, 'extrato.csv', 'UTF-8', 'c3');
      expect(res.transactions[0].amount).toBe(-198.4);
      expect(res.transactions[0].category).toBe('Moradia e Contas');
      expect(res.transactions[1].amount).toBe(900);
      expect(res.transactions[1].type).toBe('Entrada');
    });

    it('interpreta arquivo .ofc legado (Banco do Brasil / Caixa)', async () => {
      const ofc = `<OFC>
<ACCTSTMT>
<STMTRS>
<STMTTRN>
<TRNTYPE>0
<DTPOSTED>20261215
<TRNAMT>-145.90
<FITID>BB-OFC-001
<MEMO>PAGAMENTO BOLETO COPASA
</STMTTRN>
<STMTTRN>
<TRNTYPE>1
<DTPOSTED>20261216
<TRNAMT>3200.00
<FITID>BB-OFC-002
<MEMO>CREDITO SALARIO
</STMTTRN>
</STMTRS>
</ACCTSTMT>
</OFC>`;
      const file = new File([ofc], 'extrato_bb.ofc', { type: 'text/plain' });
      const { processBankFile } = await import('../fileProcessor');
      const res = await processBankFile(file);
      expect(res.transactions).toHaveLength(2);
      expect(res.transactions[0].amount).toBe(-145.9);
      expect(res.transactions[1].amount).toBe(3200);
      expect(res.transactions[1].type).toBe('Entrada');
    });
  });
});
