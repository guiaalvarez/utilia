export type ToolCategory =
  | 'Reforma 2027'
  | 'Planilhas & Notas'
  | 'Tributário & Renda'
  | 'Documentos PDF';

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
    id: 'reforma-tributaria',
    slug: 'reforma-tributaria',
    path: '/ferramentas/reforma-tributaria',
    name: 'Simulador Reforma Tributária 2027',
    shortName: 'Reforma Tributária',
    tagline: 'Transição CBS/IBS (2027–2033) e Simples Híbrido',
    description:
      'Simule o impacto da extinção de PIS/COFINS e entrada de CBS e IBS (LC 214/2025), compare Simples Nacional Por Dentro × Híbrido (B2B) e veja o efeito do Split Payment no caixa.',
    category: 'Reforma 2027',
    badge: 'Novo • 2027',
    keywords: ['Reforma Tributária', 'CBS', 'IBS', 'Simples Híbrido', 'Split Payment', 'LC 214/2025', '2027'],
    seoTitle: 'Simulador Reforma Tributária 2027 (CBS, IBS e Simples Híbrido) | Utilia',
    seoDescription:
      'Simule o impacto da Reforma Tributária (LC 214/2025) de 2027 a 2033: compare PIS/COFINS/ICMS/ISS vs CBS e IBS, avalie o Simples Nacional Híbrido (B2B) e veja o impacto no fluxo de caixa.',
  },
  {
    id: 'limpa-extrato',
    slug: 'limpa-extrato',
    path: '/ferramentas/limpa-extrato',
    name: 'LimpaExtrato — OFX e CSV para Excel',
    shortName: 'LimpaExtrato',
    tagline: 'Converta, limpe e categorize extratos bancários',
    description:
      'Transforme extratos OFX (SGML/ISO-8859-1 e XML) e CSV em planilhas Excel (.xlsx) limpas, com gráficos na tela e regras próprias salvas no navegador.',
    category: 'Planilhas & Notas',
    keywords: ['OFX', 'OFC', 'CSV', 'Excel', 'Itaú', 'Bradesco', 'Nubank', 'BB', 'Santander'],
    seoTitle: 'LimpaExtrato — Converter OFX e CSV para Excel Grátis | Utilia',
    seoDescription:
      'Converta e limpe extratos bancários OFX e CSV (Itaú, Bradesco, BB, Santander, Nubank e Caixa) em planilhas Excel (.xlsx) e CSV categorizadas. 100% no navegador.',
  },
  {
    id: 'xml-nfe-excel',
    slug: 'xml-nfe-excel',
    path: '/ferramentas/xml-nfe-excel',
    name: 'XML de NF-e para Excel',
    shortName: 'XML de NF-e',
    tagline: 'Extraia notas fiscais e itens em lote para .xlsx',
    description:
      'Selecione XMLs ou lotes .zip de NF-e/NFC-e e gere Excel com 4 abas: notas, itens (NCM/CFOP), resumo por fornecedor, resumo por CFOP e tributos (ICMS, PIS, COFINS, CBS e IBS).',
    category: 'Planilhas & Notas',
    badge: 'Lê CBS/IBS',
    keywords: ['XML', 'NF-e', 'NFC-e', 'Excel', 'NCM', 'CFOP', 'ICMS', 'CBS', 'IBS', 'Contabilidade'],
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
    badge: 'Tabelas 2026',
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
      'Calcule sua rescisão trabalhista completa com INSS, IRRF 2026, aviso proporcional, saque FGTS e estimativa de Seguro-Desemprego pela tabela oficial 2026.',
    category: 'Tributário & Renda',
    badge: 'Tabelas 2026',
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
    badge: 'Tabelas 2026',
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
    badge: 'Tabelas 2026',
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
      'Simule investimentos com juros compostos, IR regressivo de renda fixa, ganho real (IPCA), modo Meta Inversa (quanto aportar por mês) e renda mensal passiva.',
    category: 'Tributário & Renda',
    keywords: ['Juros Compostos', 'Investimentos', 'CDI', 'Selic', 'Aportes Mensais', 'Renda Passiva'],
    seoTitle: 'Simulador de Juros Compostos Online Grátis com Aportes Mensais | Utilia',
    seoDescription:
      'Simule investimentos com juros compostos, valor inicial, aportes mensais, taxa anual ou mensal, gráfico de evolução ano a ano e estimativa de renda passiva mensal.',
  },
  {
    id: 'pdf-privado',
    slug: 'pdf-privado',
    path: '/ferramentas/pdf-privado',
    name: 'PDF Privado — Juntar, Dividir e Girar',
    shortName: 'PDF Privado',
    tagline: 'Junte, divida, rotacione e converta fotos em PDF localmente',
    description:
      'Una vários PDFs, extraia páginas específicas, rotacione documentos ou transforme imagens (JPG/PNG/WebP) em PDF 100% no seu navegador com privacidade total.',
    category: 'Documentos PDF',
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
      'Crie recibos ou cobranças com QR Code Pix oficial, valor por extenso automático, CPF/CNPJ, numeração sequencial local e 2 vias prontas para imprimir em A4.',
    category: 'Documentos PDF',
    keywords: ['Recibo PDF', 'Recibo de Pagamento', 'Recibo Aluguel', 'Valor por Extenso', '2 Vias'],
    seoTitle: 'Gerador de Recibo em PDF Grátis (1 ou 2 Vias c/ Valor por Extenso) | Utilia',
    seoDescription:
      'Crie e baixe recibos profissionais de pagamento em PDF grátis, com valor por extenso automático, CPF/CNPJ, Pix e opção de 2 vias na mesma folha A4. 100% privado no navegador.',
  },
];

export const TOOL_CATEGORIES: Array<'Todas' | ToolCategory> = [
  'Todas',
  'Reforma 2027',
  'Planilhas & Notas',
  'Tributário & Renda',
  'Documentos PDF',
];
