export type ToolCategory = 'Planilhas & Notas' | 'Tributário & Renda' | 'Documentos PDF';

export interface HubTool {
  id: string;
  slug: string;
  path: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  badge?: string;
  keywords: string[];
  seoTitle: string;
  seoDescription: string;
}

export const HUB_TOOLS: HubTool[] = [
  {
    id: 'limpa-extrato',
    slug: 'limpa-extrato',
    path: '/ferramentas/limpa-extrato',
    name: 'LimpaExtrato — OFX e CSV para Excel',
    shortName: 'OFX / CSV',
    tagline: 'Converta, limpe e categorize extratos bancários',
    description:
      'Transforme extratos OFX (SGML/ISO-8859-1 e XML) e CSV de bancos brasileiros em planilhas Excel (.xlsx) e CSV BR limpas, sem códigos sujos e categorizadas.',
    category: 'Planilhas & Notas',
    badge: 'Popular',
    keywords: ['OFX', 'CSV', 'Excel', 'Itaú', 'Bradesco', 'Nubank', 'BB', 'Santander'],
    seoTitle: 'LimpaExtrato — Converter OFX e CSV para Excel Grátis | Utilia',
    seoDescription:
      'Converta e limpe extratos bancários OFX e CSV (Itaú, Bradesco, BB, Santander, Nubank e Caixa) em planilhas Excel (.xlsx) e CSV categorizadas. 100% no navegador.',
  },
  {
    id: 'xml-nfe-excel',
    slug: 'xml-nfe-excel',
    path: '/ferramentas/xml-nfe-excel',
    name: 'XML de NF-e para Excel',
    shortName: 'XML NF-e',
    tagline: 'Extraia notas fiscais e itens em lote para .xlsx',
    description:
      'Suba dezenas de arquivos XML de NF-e ou NFC-e de uma vez e gere uma planilha Excel com resumo de notas, tributos (ICMS, IPI, PIS, COFINS) e todos os itens (NCM e CFOP).',
    category: 'Planilhas & Notas',
    badge: 'Para Empresas e MEI',
    keywords: ['XML', 'NF-e', 'NFC-e', 'Excel', 'NCM', 'CFOP', 'ICMS', 'Contabilidade'],
    seoTitle: 'Converter XML de NF-e para Excel (.xlsx) Grátis em Lote | Utilia',
    seoDescription:
      'Extraia notas fiscais eletrônicas (XML NF-e e NFC-e) em lote para Excel com aba de notas, tributos (ICMS, PIS, COFINS, IPI) e itens detalhados (NCM e CFOP). Zero upload.',
  },
  {
    id: 'clt-vs-pj',
    slug: 'clt-vs-pj',
    path: '/ferramentas/clt-vs-pj',
    name: 'CLT vs PJ & Salário Líquido',
    shortName: 'CLT vs PJ',
    tagline: 'Compare regimes e calcule INSS + IRRF em segundos',
    description:
      'Descubra qual proposta compensa mais considerando FGTS, 13º, férias, benefícios, Simples Nacional (Anexo III, V, Fator R) e MEI, mais calculadora detalhada de salário líquido.',
    category: 'Tributário & Renda',
    badge: 'Atualizado 2026',
    keywords: ['CLT', 'PJ', 'Simples Nacional', 'Fator R', 'MEI', 'INSS', 'IRRF', 'Salário Líquido'],
    seoTitle: 'Calculadora CLT vs PJ e Salário Líquido (INSS e IRRF) | Utilia',
    seoDescription:
      'Compare CLT vs PJ com Simples Nacional (Anexo III, V e Fator R), MEI, FGTS, 13º e férias. Inclui calculadora completa de salário líquido com INSS e IRRF.',
  },
  {
    id: 'rescisao-clt',
    slug: 'rescisao-clt',
    path: '/ferramentas/rescisao-clt',
    name: 'Calculadora de Rescisão CLT',
    shortName: 'Rescisão CLT',
    tagline: 'Simule aviso prévio, férias + 1/3, 13º e multa FGTS',
    description:
      'Calcule sua rescisão trabalhista completa (sem justa causa, pedido de demissão, acordo mútuo ou justa causa) com INSS, IRRF 2026, aviso proporcional e saque FGTS.',
    category: 'Tributário & Renda',
    badge: 'Atualizado 2026',
    keywords: ['Rescisão CLT', 'FGTS 40%', 'Aviso Prévio', 'Férias', '13º Proporcional', 'TRCT'],
    seoTitle: 'Calculadora de Rescisão CLT 2026 — FGTS, 40%, Férias e 13º | Utilia',
    seoDescription:
      'Calcule sua rescisão trabalhista CLT grátis: demissão sem justa causa, pedido de demissão, acordo mútuo ou justa causa, com saldo de salário, aviso prévio proporcional, férias + 1/3, 13º, INSS, IRRF e multa FGTS.',
  },
  {
    id: 'ferias-clt',
    slug: 'ferias-clt',
    path: '/ferramentas/ferias-clt',
    name: 'Calculadora de Férias CLT',
    shortName: 'Férias CLT',
    tagline: 'Simule 1/3 constitucional, venda de 10 dias e 13º',
    description:
      'Calcule o líquido das suas férias CLT com 1/3 constitucional, abono pecuniário (venda de 10 dias isento de IR/INSS), adiantamento do 13º e tabelas INSS/IRRF 2026.',
    category: 'Tributário & Renda',
    badge: 'Novo',
    keywords: ['Férias CLT', 'Abono Pecuniário', 'Vender 10 dias', '1/3 Férias', 'INSS', 'IRRF 2026'],
    seoTitle: 'Calculadora de Férias CLT 2026 — 1/3, Abono Pecuniário, INSS e IRRF | Utilia',
    seoDescription:
      'Calcule suas férias CLT grátis em segundos: 30 ou 20 dias, venda de 10 dias (abono pecuniário isento), adiantamento da 1ª parcela do 13º, INSS e IRRF 2026.',
  },
  {
    id: 'decimo-terceiro',
    slug: 'decimo-terceiro',
    path: '/ferramentas/decimo-terceiro',
    name: 'Calculadora de 13º Salário',
    shortName: '13º Salário',
    tagline: 'Veja o valor exato da 1ª e 2ª parcela líquidas',
    description:
      'Simule seu 13º salário integral ou proporcional (1/12 a 12/12) e descubra quanto cai na 1ª parcela em novembro e na 2ª parcela em dezembro já com INSS e IRRF 2026.',
    category: 'Tributário & Renda',
    badge: 'Novo',
    keywords: ['13º Salário', 'Décimo Terceiro', '1ª Parcela', '2ª Parcela', 'INSS', 'IRRF 2026'],
    seoTitle: 'Calculadora de 13º Salário 2026 — 1ª e 2ª Parcela, INSS e IRRF | Utilia',
    seoDescription:
      'Calcule seu 13º salário líquido grátis (integral ou proporcional): veja exatamente quanto cai na 1ª parcela (novembro) e na 2ª parcela (dezembro) com INSS e IRRF 2026.',
  },
  {
    id: 'juros-compostos',
    slug: 'juros-compostos',
    path: '/ferramentas/juros-compostos',
    name: 'Simulador de Juros Compostos',
    shortName: 'Juros Compostos',
    tagline: 'Projete patrimônio, aportes mensais e renda passiva',
    description:
      'Simule investimentos com juros compostos (Selic, CDI, LCI/LCA, IPCA+), aportes mensais, gráfico de evolução ano a ano e estimativa de renda mensal passiva.',
    category: 'Tributário & Renda',
    badge: 'Novo',
    keywords: ['Juros Compostos', 'Investimentos', 'CDI', 'Selic', 'Aportes Mensais', 'Renda Passiva'],
    seoTitle: 'Simulador de Juros Compostos Online Grátis com Aportes Mensais | Utilia',
    seoDescription:
      'Simule investimentos com juros compostos, valor inicial, aportes mensais, taxa anual ou mensal, gráfico de evolução ano a ano e estimativa de renda passiva mensal.',
  },
  {
    id: 'pdf-privado',
    slug: 'pdf-privado',
    path: '/ferramentas/pdf-privado',
    name: 'PDF Privado — Juntar e Dividir',
    shortName: 'PDF Privado',
    tagline: 'Manipule contratos e boletos sem enviar para servidores',
    description:
      'Una vários arquivos PDF na ordem que quiser ou extraia páginas específicas (ex.: 1-3, 5) localmente no seu navegador com privacidade total.',
    category: 'Documentos PDF',
    badge: 'Zero Upload',
    keywords: ['PDF', 'Juntar PDF', 'Dividir PDF', 'Extrair páginas', 'Contratos', 'Boletos'],
    seoTitle: 'Juntar e Dividir PDF Grátis e Seguro Sem Upload | Utilia',
    seoDescription:
      'Una vários arquivos PDF ou extraia páginas específicas 100% no seu navegador. Ideal para contratos, boletos e documentos financeiros com privacidade absoluta.',
  },
  {
    id: 'gerador-recibo-pdf',
    slug: 'gerador-recibo-pdf',
    path: '/ferramentas/gerador-recibo-pdf',
    name: 'Gerador de Recibo em PDF',
    shortName: 'Recibo PDF',
    tagline: 'Recibos de pagamento e aluguel em 1 ou 2 vias A4',
    description:
      'Crie recibos profissionais em PDF com valor por extenso automático, CPF/CNPJ, forma de pagamento (Pix, dinheiro, transferência) e 2 vias prontas para imprimir.',
    category: 'Documentos PDF',
    badge: 'Novo',
    keywords: ['Recibo PDF', 'Recibo de Pagamento', 'Recibo Aluguel', 'Valor por Extenso', '2 Vias'],
    seoTitle: 'Gerador de Recibo em PDF Grátis (1 ou 2 Vias c/ Valor por Extenso) | Utilia',
    seoDescription:
      'Crie e baixe recibos profissionais de pagamento em PDF grátis, com valor por extenso automático, CPF/CNPJ, Pix e opção de 2 vias na mesma folha A4. 100% privado no navegador.',
  },
];

export const TOOL_CATEGORIES: Array<'Todas' | ToolCategory> = [
  'Todas',
  'Planilhas & Notas',
  'Tributário & Renda',
  'Documentos PDF',
];
