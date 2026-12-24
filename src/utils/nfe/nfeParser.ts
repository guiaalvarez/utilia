export interface NfeItem {
  id: string;
  nfeNumero: string;
  nfeChave: string;
  dataEmissao: string;
  emitenteNome: string;
  itemNumero: number;
  codigo: string;
  descricao: string;
  ncm: string;
  cfop: string;
  cst: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  valorTotal: number;
  valorDesconto: number;
  valorCbs: number;
  valorIbs: number;
}

export interface NfeInvoice {
  id: string;
  fileName: string;
  chaveAcesso: string;
  statusCodigo: string;
  statusLabel: 'Autorizada' | 'Cancelada' | 'Denegada' | 'Sem protocolo';
  numero: string;
  serie: string;
  modelo: 'NF-e (55)' | 'NFC-e (65)' | string;
  naturezaOperacao: string;
  dataEmissao: string;
  isoDate: string;
  emitenteNome: string;
  emitenteCnpj: string;
  emitenteUf: string;
  destinatarioNome: string;
  destinatarioDoc: string;
  destinatarioUf: string;
  valorProdutos: number;
  valorDesconto: number;
  valorFrete: number;
  valorOutros: number;
  valorIcms: number;
  valorIcmsSt: number;
  valorIpi: number;
  valorPis: number;
  valorCofins: number;
  valorCbs: number;
  valorIbs: number;
  valorTributosTotal: number;
  valorTotal: number;
  itens: NfeItem[];
}

function getFirstByLocalName(parent: ParentNode | null | undefined, localName: string): Element | null {
  if (!parent) return null;
  const target = localName.toLowerCase();
  const all = parent.querySelectorAll('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName.toLowerCase() === target) {
      return all[i];
    }
  }
  return null;
}

function getAllByLocalName(parent: ParentNode | null | undefined, localName: string): Element[] {
  if (!parent) return [];
  const target = localName.toLowerCase();
  const all = parent.querySelectorAll('*');
  const results: Element[] = [];
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName.toLowerCase() === target) {
      results.push(all[i]);
    }
  }
  return results;
}

function getText(parent: ParentNode | null | undefined, localName: string): string {
  return getFirstByLocalName(parent, localName)?.textContent?.trim() ?? '';
}

function getNum(parent: ParentNode | null | undefined, localName: string): number {
  const raw = getText(parent, localName);
  if (!raw) return 0;
  const parsed = Number.parseFloat(raw.replace(',', '.'));
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
}

export function formatDocumentId(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 14) {
    return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  }
  if (digits.length === 11) {
    return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
  }
  return raw;
}

function parseNfeDate(raw: string): { display: string; iso: string } {
  if (!raw) return { display: '—', iso: '' };
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return { display: raw.slice(0, 10), iso: '' };
  return {
    display: `${match[3]}/${match[2]}/${match[1]}`,
    iso: `${match[1]}-${match[2]}-${match[3]}`,
  };
}

export function parseNfeXml(xmlText: string, fileName: string): NfeInvoice {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');

  if (doc.querySelector('parsererror')) {
    throw new Error(`XML inválido em "${fileName}".`);
  }

  const infNFe = getFirstByLocalName(doc, 'infNFe');
  if (!infNFe) {
    throw new Error(`Tag <infNFe> não encontrada em "${fileName}". Verifique se é um XML de NF-e/NFC-e.`);
  }

  const ide = getFirstByLocalName(infNFe, 'ide');
  const emit = getFirstByLocalName(infNFe, 'emit');
  const dest = getFirstByLocalName(infNFe, 'dest');
  const icmsTot = getFirstByLocalName(infNFe, 'ICMSTot');
  const ibsCbsTot = getFirstByLocalName(infNFe, 'IBSCBSTot');
  const infProt = getFirstByLocalName(doc, 'infProt');

  const statusCodigo = getText(infProt, 'cStat') || '';
  const tpEvento = getText(doc, 'tpEvento') || '';
  const statusLabel: NfeInvoice['statusLabel'] =
    tpEvento === '110111' || statusCodigo === '101' || statusCodigo === '135' || statusCodigo === '151'
      ? 'Cancelada'
      : statusCodigo === '110' || statusCodigo === '301' || statusCodigo === '302'
        ? 'Denegada'
        : statusCodigo === '100' || statusCodigo === '150'
          ? 'Autorizada'
          : 'Sem protocolo';

  const rawChave =
    getText(doc, 'chNFe') ||
    (infNFe.getAttribute('Id') ?? '').replace(/^NFe/i, '');
  const chaveAcesso = rawChave.replace(/\D/g, '') || 'Não informada';

  const numero = getText(ide, 'nNF') || '—';
  const serie = getText(ide, 'serie') || '—';
  const modRaw = getText(ide, 'mod');
  const modelo =
    modRaw === '55' ? 'NF-e (55)' : modRaw === '65' ? 'NFC-e (65)' : modRaw || 'NF-e';
  const naturezaOperacao = getText(ide, 'natOp') || 'Não informada';

  const { display: dataEmissao, iso: isoDate } = parseNfeDate(
    getText(ide, 'dhEmi') || getText(ide, 'dEmi'),
  );

  const emitenteNome = getText(emit, 'xNome') || getText(emit, 'xFant') || 'Emitente não informado';
  const emitenteCnpj = formatDocumentId(getText(emit, 'CNPJ') || getText(emit, 'CPF'));
  const emitenteUf = getText(getFirstByLocalName(emit, 'enderEmit'), 'UF') || '—';

  const destinatarioNome = getText(dest, 'xNome') || 'Consumidor Final';
  const destinatarioDoc = formatDocumentId(getText(dest, 'CNPJ') || getText(dest, 'CPF') || '—');
  const destinatarioUf = getText(getFirstByLocalName(dest, 'enderDest'), 'UF') || '—';

  const valorProdutos = getNum(icmsTot, 'vProd');
  const valorDesconto = getNum(icmsTot, 'vDesc');
  const valorFrete = getNum(icmsTot, 'vFrete');
  const valorOutros = getNum(icmsTot, 'vOutro');
  const valorIcms = getNum(icmsTot, 'vICMS');
  const valorIcmsSt = getNum(icmsTot, 'vST');
  const valorIpi = getNum(icmsTot, 'vIPI');
  const valorPis = getNum(icmsTot, 'vPIS');
  const valorCofins = getNum(icmsTot, 'vCOFINS');
  const valorCbs = getNum(ibsCbsTot, 'vCBS');
  const rawIbsTot = getNum(ibsCbsTot, 'vIBS');
  const valorIbs =
    rawIbsTot > 0
      ? rawIbsTot
      : Math.round((getNum(ibsCbsTot, 'vIBSUF') + getNum(ibsCbsTot, 'vIBSMun')) * 100) / 100;
  const valorTotal = getNum(icmsTot, 'vNF');
  const vTotTrib = getNum(icmsTot, 'vTotTrib');
  const valorTributosTotal =
    vTotTrib > 0
      ? vTotTrib
      : Math.round(
          (valorIcms + valorIcmsSt + valorIpi + valorPis + valorCofins + valorCbs + valorIbs) * 100,
        ) / 100;

  const detNodes = getAllByLocalName(infNFe, 'det');
  const invoiceId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const itens: NfeItem[] = detNodes.map((det, idx) => {
    const prod = getFirstByLocalName(det, 'prod');
    const icmsGroup = getFirstByLocalName(det, 'ICMS');
    const cst = getText(icmsGroup, 'CST') || getText(icmsGroup, 'CSOSN') || '—';
    const ibsCbsItem = getFirstByLocalName(det, 'IBSCBS');
    const itemCbs = getNum(ibsCbsItem, 'vCBS');
    const rawItemIbs = getNum(ibsCbsItem, 'vIBS');
    const itemIbs =
      rawItemIbs > 0
        ? rawItemIbs
        : Math.round((getNum(ibsCbsItem, 'vIBSUF') + getNum(ibsCbsItem, 'vIBSMun')) * 100) / 100;
    const nItemAttr = Number(det.getAttribute('nItem') ?? idx + 1);
    return {
      id: `${invoiceId}-item-${idx}`,
      nfeNumero: numero,
      nfeChave: chaveAcesso,
      dataEmissao,
      emitenteNome,
      itemNumero: Number.isFinite(nItemAttr) ? nItemAttr : idx + 1,
      codigo: getText(prod, 'cProd') || '—',
      descricao: getText(prod, 'xProd') || 'Produto sem descrição',
      ncm: getText(prod, 'NCM') || '—',
      cfop: getText(prod, 'CFOP') || '—',
      cst,
      unidade: getText(prod, 'uCom') || 'UN',
      quantidade: getNum(prod, 'qCom') || 1,
      valorUnitario: getNum(prod, 'vUnCom'),
      valorTotal: getNum(prod, 'vProd'),
      valorDesconto: getNum(prod, 'vDesc'),
      valorCbs: itemCbs,
      valorIbs: itemIbs,
    };
  });

  return {
    id: invoiceId,
    fileName,
    chaveAcesso,
    statusCodigo,
    statusLabel,
    numero,
    serie,
    modelo,
    naturezaOperacao,
    dataEmissao,
    isoDate,
    emitenteNome,
    emitenteCnpj,
    emitenteUf,
    destinatarioNome,
    destinatarioDoc,
    destinatarioUf,
    valorProdutos,
    valorDesconto,
    valorFrete,
    valorOutros,
    valorIcms,
    valorIcmsSt,
    valorIpi,
    valorPis,
    valorCofins,
    valorCbs,
    valorIbs,
    valorTributosTotal,
    valorTotal,
    itens,
  };
}
