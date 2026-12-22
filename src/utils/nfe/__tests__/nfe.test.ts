import { describe, expect, it } from 'vitest';
import { formatDocumentId, parseNfeXml } from '../nfeParser';
import { getSampleNfeInvoices } from '../sampleNfe';

describe('XML NF-e para Excel — Parser e Edge Cases', () => {
  it('parses the 2 sample NF-e XML invoices accurately', () => {
    const invoices = getSampleNfeInvoices();
    expect(invoices).toHaveLength(2);
    expect(invoices[0].numero).toBe('48210');
    expect(invoices[0].valorTotal).toBe(4335);
    expect(invoices[0].itens).toHaveLength(2);
    expect(invoices[1].numero).toBe('12904');
    expect(invoices[1].valorTotal).toBe(1179.2);
    expect(invoices[1].emitenteCnpj).toBe('45.678.912/0001-88');
  });

  it('parses raw NFC-e (modelo 65) without <nfeProc>, without <dest>, and without <vTotTrib>', () => {
    const nfce = `<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe Id="NFe35261211122233000144650010000001231000001234" versao="4.00">
    <ide>
      <natOp>VENDA CONSUMIDOR</natOp>
      <mod>65</mod>
      <serie>1</serie>
      <nNF>123</nNF>
      <dEmi>2026-11-05</dEmi>
    </ide>
    <emit>
      <CPF>12345678901</CPF>
      <xNome>PADARIA DO BAIRRO &amp; CAFE</xNome>
      <enderEmit><UF>RJ</UF></enderEmit>
    </emit>
    <det nItem="1">
      <prod>
        <cProd>PAO-01</cProd>
        <xProd>Pão Francês</xProd>
        <NCM>19059090</NCM>
        <CFOP>5102</CFOP>
        <uCom>KG</uCom>
        <qCom>1.5000</qCom>
        <vUnCom>16.00</vUnCom>
        <vProd>24.00</vProd>
      </prod>
    </det>
    <total>
      <ICMSTot>
        <vProd>24.00</vProd>
        <vICMS>4.32</vICMS>
        <vIPI>0.00</vIPI>
        <vPIS>0.40</vPIS>
        <vCOFINS>1.82</vCOFINS>
        <vNF>24.00</vNF>
      </ICMSTot>
    </total>
  </infNFe>
</NFe>`;

    const inv = parseNfeXml(nfce, 'nfce_123.xml');
    expect(inv.modelo).toBe('NFC-e (65)');
    expect(inv.dataEmissao).toBe('05/11/2026');
    expect(inv.emitenteCnpj).toBe('123.456.789-01');
    expect(inv.emitenteNome).toBe('PADARIA DO BAIRRO & CAFE');
    expect(inv.destinatarioNome).toBe('Consumidor Final');
    expect(inv.valorTributosTotal).toBe(6.54); // fallback ICMS + IPI + PIS + COFINS
    expect(inv.itens[0].quantidade).toBe(1.5);
  });

  it('rejects malformed XML or non-NF-e XML with clear error messages', () => {
    expect(() => parseNfeXml('<not-closed>', 'broken.xml')).toThrow(/XML inválido/);
    expect(() => parseNfeXml('<root><item>1</item></root>', 'other.xml')).toThrow(/infNFe/);
  });

  it('formats CPF and CNPJ properly', () => {
    expect(formatDocumentId('12345678000195')).toBe('12.345.678/0001-95');
    expect(formatDocumentId('12345678901')).toBe('123.456.789-01');
    expect(formatDocumentId('abc')).toBe('abc');
  });
});
