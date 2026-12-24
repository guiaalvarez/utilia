import { describe, expect, it } from 'vitest';
import { analyzeNfeBatch, computeNfeSummaryStats } from '../nfeAnalyzer';
import { aggregateNfeByCfop, aggregateNfeBySupplier } from '../nfeExporter';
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

  it('excludes cancelled NF-e from totals, summaries and counters by default (matching valid invoice alone)', () => {
    const invoices = getSampleNfeInvoices();
    const validOnly = [invoices[0]]; // NF #48210 (Autorizada)

    const mixedStats = computeNfeSummaryStats(invoices);
    const validStats = computeNfeSummaryStats(validOnly);

    // Totais com 1 válida + 1 cancelada devem ser idênticos aos da nota válida sozinha
    expect(mixedStats.count).toBe(1);
    expect(mixedStats.excludedCancelledCount).toBe(1);
    expect(mixedStats.includesCancelled).toBe(false);
    expect(mixedStats.totalValue).toBe(validStats.totalValue);
    expect(mixedStats.totalTaxes).toBe(validStats.totalTaxes);
    expect(mixedStats.totalCbsIbs).toBe(validStats.totalCbsIbs);
    expect(mixedStats.totalItems).toBe(validStats.totalItems);
    expect(mixedStats.totalValue).toBe(4335);
    expect(mixedStats.totalCbsIbs).toBe(42.9);

    // Resumos por fornecedor, CFOP e mensal também excluem a cancelada por padrão
    expect(aggregateNfeBySupplier(invoices)).toHaveLength(1);
    expect(aggregateNfeBySupplier(invoices)[0].valorTotal).toBe(4335);
    expect(aggregateNfeByCfop(invoices)).toHaveLength(1);
    expect(aggregateNfeByCfop(invoices)[0].cfop).toBe('5102');

    const analysis = analyzeNfeBatch(invoices);
    expect(analysis.issues.length).toBeGreaterThanOrEqual(1);
    expect(analysis.cancelledCount).toBe(1);
    expect(analysis.issues.some((issue) => issue.category === 'Cancelada')).toBe(true);
    expect(analysis.monthlySummary[0].qtdNotas).toBe(1);
    expect(analysis.monthlySummary[0].valorTotal).toBe(4335);
    expect(analysis.monthlySummary[0].valorCbs).toBe(38.61);
    expect(analysis.monthlySummary[0].valorIbs).toBe(4.29);

    // Opção explícita includeCancelled = true inclui ambas e sinaliza includesCancelled
    const withCancelled = computeNfeSummaryStats(invoices, true);
    expect(withCancelled.count).toBe(2);
    expect(withCancelled.includesCancelled).toBe(true);
    expect(withCancelled.totalValue).toBe(5514.2);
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

  it('extracts Reforma Tributária CBS and IBS tags (NT 2025.002) at invoice and item levels', () => {
    const nfeReforma = `<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe Id="NFe35270111122233000144550010000009991000009999" versao="4.00">
    <ide>
      <natOp>PRESTACAO SERVICO / VENDA 2027</natOp>
      <mod>55</mod>
      <serie>1</serie>
      <nNF>999</nNF>
      <dhEmi>2027-01-15T10:00:00-03:00</dhEmi>
    </ide>
    <emit>
      <CNPJ>11122233000144</CNPJ>
      <xNome>EMPRESA EXEMPLO 2027 LTDA</xNome>
      <enderEmit><UF>SP</UF></enderEmit>
    </emit>
    <det nItem="1">
      <prod>
        <cProd>PROD-27</cProd>
        <xProd>Equipamento Industrial</xProd>
        <NCM>84713019</NCM>
        <CFOP>5102</CFOP>
        <uCom>UN</uCom>
        <qCom>1</qCom>
        <vUnCom>1000.00</vUnCom>
        <vProd>1000.00</vProd>
      </prod>
      <imposto>
        <IBSCBS>
          <gIBSCBS>
            <gIBSUF><vIBSUF>0.50</vIBSUF></gIBSUF>
            <gIBSMun><vIBSMun>0.50</vIBSMun></gIBSMun>
            <gCBS><vCBS>88.00</vCBS></gCBS>
          </gIBSCBS>
        </IBSCBS>
      </imposto>
    </det>
    <total>
      <ICMSTot>
        <vProd>1000.00</vProd>
        <vICMS>180.00</vICMS>
        <vIPI>0.00</vIPI>
        <vPIS>0.00</vPIS>
        <vCOFINS>0.00</vCOFINS>
        <vNF>1000.00</vNF>
      </ICMSTot>
      <IBSCBSTot>
        <gIBS><vIBS>1.00</vIBS></gIBS>
        <gCBS><vCBS>88.00</vCBS></gCBS>
      </IBSCBSTot>
    </total>
  </infNFe>
</NFe>`;

    const inv = parseNfeXml(nfeReforma, 'nfe_2027.xml');
    expect(inv.valorCbs).toBe(88);
    expect(inv.valorIbs).toBe(1);
    expect(inv.itens[0].valorCbs).toBe(88);
    expect(inv.itens[0].valorIbs).toBe(1);
    expect(inv.valorTributosTotal).toBe(269); // 180 ICMS + 88 CBS + 1 IBS
  });
});
