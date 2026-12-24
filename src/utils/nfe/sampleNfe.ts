import { NfeInvoice, parseNfeXml } from './nfeParser';

const SAMPLE_NFE_1 = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe>
    <infNFe Id="NFe35261212345678000195550010000482101000482109" versao="4.00">
      <ide>
        <natOp>VENDA DE MERCADORIA</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>48210</nNF>
        <dhEmi>2026-12-10T14:22:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>12345678000195</CNPJ>
        <xNome>TECH SUPPLY DISTRIBUIDORA DE INFORMATICA LTDA</xNome>
        <enderEmit><UF>SP</UF></enderEmit>
      </emit>
      <dest>
        <CNPJ>98765432000110</CNPJ>
        <xNome>ESCRITORIO HORIZONTE CONSULTORIA LTDA</xNome>
        <enderDest><UF>SP</UF></enderDest>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>MON-27-4K</cProd>
          <xProd>Monitor Profissional 27 Polegadas 4K IPS USB-C</xProd>
          <NCM>85285200</NCM>
          <CFOP>5102</CFOP>
          <uCom>UN</uCom>
          <qCom>2.0000</qCom>
          <vUnCom>1890.00</vUnCom>
          <vProd>3780.00</vProd>
          <vDesc>180.00</vDesc>
        </prod>
        <imposto>
          <ICMS><ICMS00><CST>00</CST></ICMS00></ICMS>
          <IBSCBS>
            <gIBSCBS>
              <gIBSUF><vIBSUF>2.20</vIBSUF></gIBSUF>
              <gIBSMun><vIBSMun>1.40</vIBSMun></gIBSMun>
              <gCBS><vCBS>32.40</vCBS></gCBS>
            </gIBSCBS>
          </IBSCBS>
        </imposto>
      </det>
      <det nItem="2">
        <prod>
          <cProd>TEC-MEC-BR</cProd>
          <xProd>Teclado Mecanico Sem Fio ABNT2</xProd>
          <NCM>84716052</NCM>
          <CFOP>5102</CFOP>
          <uCom>UN</uCom>
          <qCom>2.0000</qCom>
          <vUnCom>345.00</vUnCom>
          <vProd>690.00</vProd>
        </prod>
        <imposto>
          <ICMS><ICMS00><CST>00</CST></ICMS00></ICMS>
          <IBSCBS>
            <gIBSCBS>
              <gIBSUF><vIBSUF>0.40</vIBSUF></gIBSUF>
              <gIBSMun><vIBSMun>0.29</vIBSMun></gIBSMun>
              <gCBS><vCBS>6.21</vCBS></gCBS>
            </gIBSCBS>
          </IBSCBS>
        </imposto>
      </det>
      <total>
        <ICMSTot>
          <vProd>4470.00</vProd>
          <vFrete>45.00</vFrete>
          <vDesc>180.00</vDesc>
          <vICMS>772.20</vICMS>
          <vIPI>0.00</vIPI>
          <vPIS>70.79</vPIS>
          <vCOFINS>326.04</vCOFINS>
          <vNF>4335.00</vNF>
          <vTotTrib>1169.03</vTotTrib>
        </ICMSTot>
        <IBSCBSTot>
          <gIBS><vIBS>4.29</vIBS></gIBS>
          <gCBS><vCBS>38.61</vCBS></gCBS>
        </IBSCBSTot>
      </total>
    </infNFe>
  </NFe>
  <protNFe versao="4.00"><infProt><cStat>100</cStat></infProt></protNFe>
</nfeProc>`;

const SAMPLE_NFE_2 = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe>
    <infNFe Id="NFe35261245678912000188550020000129041000129043" versao="4.00">
      <ide>
        <natOp>VENDA DE MATERIAL DE ESCRITORIO</natOp>
        <mod>55</mod>
        <serie>2</serie>
        <nNF>12904</nNF>
        <dhEmi>2026-12-15T09:15:00-03:00</dhEmi>
      </ide>
      <emit>
        <CNPJ>45678912000188</CNPJ>
        <xNome>PAPELARIA CENTRAL COMERCIAL S/A</xNome>
        <enderEmit><UF>MG</UF></enderEmit>
      </emit>
      <dest>
        <CNPJ>98765432000110</CNPJ>
        <xNome>ESCRITORIO HORIZONTE CONSULTORIA LTDA</xNome>
        <enderDest><UF>SP</UF></enderDest>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>PAP-A4-CX</cProd>
          <xProd>Caixa Papel Sulfite A4 75g 10 Resmas</xProd>
          <NCM>48025610</NCM>
          <CFOP>6102</CFOP>
          <uCom>CX</uCom>
          <qCom>3.0000</qCom>
          <vUnCom>249.90</vUnCom>
          <vProd>749.70</vProd>
        </prod>
        <imposto>
          <ICMS><ICMSSN102><CSOSN>102</CSOSN></ICMSSN102></ICMS>
          <IBSCBS>
            <gIBSCBS>
              <gIBSUF><vIBSUF>0.45</vIBSUF></gIBSUF>
              <gIBSMun><vIBSMun>0.30</vIBSMun></gIBSMun>
              <gCBS><vCBS>6.75</vCBS></gCBS>
            </gIBSCBS>
          </IBSCBS>
        </imposto>
      </det>
      <det nItem="2">
        <prod>
          <cProd>TON-LASER-85</cProd>
          <xProd>Cartucho Toner Laser Preto Alto Rendimento</xProd>
          <NCM>84439933</NCM>
          <CFOP>6102</CFOP>
          <uCom>UN</uCom>
          <qCom>2.0000</qCom>
          <vUnCom>189.50</vUnCom>
          <vProd>379.00</vProd>
        </prod>
        <imposto>
          <ICMS><ICMSSN102><CSOSN>102</CSOSN></ICMSSN102></ICMS>
          <IBSCBS>
            <gIBSCBS>
              <gIBSUF><vIBSUF>0.23</vIBSUF></gIBSUF>
              <gIBSMun><vIBSMun>0.15</vIBSMun></gIBSMun>
              <gCBS><vCBS>3.41</vCBS></gCBS>
            </gIBSCBS>
          </IBSCBS>
        </imposto>
      </det>
      <total>
        <ICMSTot>
          <vProd>1128.70</vProd>
          <vFrete>28.00</vFrete>
          <vDesc>0.00</vDesc>
          <vICMS>135.44</vICMS>
          <vIPI>22.50</vIPI>
          <vPIS>18.62</vPIS>
          <vCOFINS>85.78</vCOFINS>
          <vNF>1179.20</vNF>
          <vTotTrib>262.34</vTotTrib>
        </ICMSTot>
        <IBSCBSTot>
          <gIBS><vIBS>1.13</vIBS></gIBS>
          <gCBS><vCBS>10.16</vCBS></gCBS>
        </IBSCBSTot>
      </total>
    </infNFe>
  </NFe>
  <protNFe versao="4.00"><infProt><cStat>101</cStat></infProt></protNFe>
</nfeProc>`;

export const SAMPLE_NFE_XML_1 = SAMPLE_NFE_1;
export const SAMPLE_NFE_XML_2 = SAMPLE_NFE_2;

export function getSampleNfeInvoices(): NfeInvoice[] {
  return [
    parseNfeXml(SAMPLE_NFE_1, 'NFe_48210_TechSupply.xml'),
    parseNfeXml(SAMPLE_NFE_2, 'NFe_12904_PapelariaCentral.xml'),
  ];
}
