import { ToolId } from './tools';

/**
 * Índice leve dos Guias Práticos (sem o corpo completo das seções/FAQ de `seoGuides.json`).
 * Usado pela busca global (`siteSearch.ts`), Home, RelatedTools e índice de guias
 * para manter o bundle inicial leve — o conteúdo completo só é baixado em `GuideArticlePage`.
 */
export interface SeoGuideIndexItem {
  slug: string;
  title: string;
  category: string;
  toolId: ToolId;
  readingMinutes: number;
  publishedAt: string;
  updatedAt: string;
  summary: string;
  searchKeywords: string[];
}

export const SEO_GUIDES_INDEX: SeoGuideIndexItem[] = [
  {
    slug: 'quanto-vou-receber-se-for-demitido',
    title: 'Quanto vou receber se for demitido? Cálculo completo da rescisão CLT em 2026',
    category: 'Rescisão & Trabalhista',
    toolId: 'rescisao-clt',
    readingMinutes: 6,
    publishedAt: '2026-11-12',
    updatedAt: '2026-12-24',
    summary:
      'Na demissão sem justa causa, o trabalhador recebe saldo de salário, aviso prévio proporcional (30 a 90 dias), 13º proporcional, férias + 1/3 e saque do FGTS + multa de 40%. Exemplo completo conferido em reais.',
    searchKeywords: ['rescisao', 'demitido', 'trct', 'saldo', 'aviso', 'fgts', '13', 'ferias', 'inss', 'irrf'],
  },
  {
    slug: 'como-calcular-aviso-previo-proporcional',
    title: 'Como calcular o aviso prévio proporcional (Lei 12.506/2011) com exemplos',
    category: 'Rescisão & Trabalhista',
    toolId: 'rescisao-clt',
    readingMinutes: 4,
    publishedAt: '2026-11-15',
    updatedAt: '2026-12-23',
    summary:
      'Entenda a tabela de 30 a 90 dias do aviso prévio proporcional (3 dias por ano completo), projeção em 13º e férias, acordo mútuo (50%) e isenção de INSS/IRRF.',
    searchKeywords: ['aviso previo', 'proporcional', 'lei 12506', '90 dias', 'projecao', 'indenizado'],
  },
  {
    slug: 'diferenca-pedido-demissao-e-sem-justa-causa',
    title: 'Pedido de demissão, sem justa causa, acordo mútuo e justa causa: comparação em reais',
    category: 'Rescisão & Trabalhista',
    toolId: 'rescisao-clt',
    readingMinutes: 4,
    publishedAt: '2026-11-18',
    updatedAt: '2026-12-24',
    summary:
      'Compare em reais as 5 modalidades de desligamento CLT para o mesmo salário: sem justa causa, acordo mútuo (Art. 484-A), pedido de demissão com e sem aviso e justa causa.',
    searchKeywords: ['pedido demissao', 'sem justa causa', 'acordo mutuo', 'justa causa', '484-a'],
  },
  {
    slug: 'multa-40-fgts-e-saque-rescisao',
    title: 'Multa de 40% do FGTS na rescisão: base correta, exemplo conferido e acordo (20%)',
    category: 'Rescisão & Trabalhista',
    toolId: 'rescisao-clt',
    readingMinutes: 4,
    publishedAt: '2026-11-21',
    updatedAt: '2026-12-23',
    summary:
      'Veja por que a multa de 40% incide sobre todos os depósitos do contrato (mesmo após saques anteriores), como funciona o Saque-Aniversário e o acordo mútuo (20% / 80%).',
    searchKeywords: ['fgts', 'multa 40', 'saque aniversario', 'saque rescisao', 'fins rescisorios', 'caixa'],
  },
  {
    slug: 'como-converter-ofx-para-excel',
    title: 'Como converter arquivo OFX para Excel (.xlsx) sem erros de acento, data ou sinal',
    category: 'Extratos OFX & CSV',
    toolId: 'limpa-extrato',
    readingMinutes: 4,
    publishedAt: '2026-11-25',
    updatedAt: '2026-12-23',
    summary:
      'Converta extratos OFX/OFC (SGML/ISO-8859-1 ou XML/UTF-8) de bancos brasileiros para Excel formatado em R$ com acentos corretos, datas padronizadas e categorização.',
    searchKeywords: ['ofx', 'ofc', 'excel', 'extrato', 'itau', 'bradesco', 'bb', 'santander', 'csv'],
  },
  {
    slug: 'como-converter-extrato-nubank-para-excel',
    title: 'Como converter extrato e fatura do Nubank (OFX e CSV) para Excel categorizado',
    category: 'Extratos OFX & CSV',
    toolId: 'limpa-extrato',
    readingMinutes: 3,
    publishedAt: '2026-11-29',
    updatedAt: '2026-12-22',
    summary:
      'Passo a passo para exportar o extrato e a fatura do Nubank (OFX/CSV) e transformar em planilha Excel limpa, com limpeza de prefixos de Pix e categorias.',
    searchKeywords: ['nubank', 'extrato', 'fatura', 'cartao', 'pix', 'ofx', 'csv', 'excel'],
  },
  {
    slug: 'como-abrir-arquivo-ofx',
    title: 'O que é um arquivo OFX e como abrir no navegador, Excel ou Google Sheets',
    category: 'Extratos OFX & CSV',
    toolId: 'limpa-extrato',
    readingMinutes: 3,
    publishedAt: '2026-12-02',
    updatedAt: '2026-12-21',
    summary:
      'Entenda o que há dentro de um arquivo OFX bancário, por que o Excel direto quebra datas e acentos e como abrir e converter para .xlsx no navegador.',
    searchKeywords: ['abrir ofx', 'o que e ofx', 'google sheets', 'extrato bancario'],
  },
  {
    slug: 'como-converter-xml-nfe-para-excel',
    title: 'Como converter XML de NF-e e lotes .zip para Excel com auditoria e CBS/IBS',
    category: 'XML NF-e & Fiscal',
    toolId: 'xml-nfe-excel',
    readingMinutes: 4,
    publishedAt: '2026-12-05',
    updatedAt: '2026-12-24',
    summary:
      'Arraste até 200 XMLs de NF-e/NFC-e ou lotes .zip para gerar planilha Excel com 6 abas: tributos legados, CBS/IBS (NT 2025.002), resumo por fornecedor, CFOP e auditoria.',
    searchKeywords: ['xml', 'nfe', 'nf-e', 'nfce', 'zip', 'sefaz', 'excel', 'cbs', 'ibs', 'auditoria'],
  },
  {
    slug: 'como-extrair-produtos-itens-xml-nfe',
    title: 'Como extrair produtos, NCM, CFOP e CST/CSOSN de XML de NF-e para Excel',
    category: 'XML NF-e & Fiscal',
    toolId: 'xml-nfe-excel',
    readingMinutes: 4,
    publishedAt: '2026-12-08',
    updatedAt: '2026-12-24',
    summary:
      'Extraia cada item do bloco <det><prod> de dezenas de XMLs de NF-e em linhas prontas para auditoria com NCM, CFOP, CST/CSOSN, quantidade, valor unitário e CBS/IBS.',
    searchKeywords: ['produtos', 'itens', 'ncm', 'cst', 'csosn', 'cfop', 'xml', 'nfe'],
  },
  {
    slug: 'como-identificar-cfop-em-xml-nfe',
    title: 'Como identificar e agrupar CFOP em XML de NF-e (tabela oficial e exemplo)',
    category: 'XML NF-e & Fiscal',
    toolId: 'xml-nfe-excel',
    readingMinutes: 4,
    publishedAt: '2026-12-10',
    updatedAt: '2026-12-24',
    summary:
      'Tabela de referência dos principais CFOPs (entrada e saída, estadual e interestadual) e como consolidar totais por CFOP diretamente dos XMLs de NF-e.',
    searchKeywords: ['cfop', 'xml', 'nfe', '5102', '6102', '1102', 'entrada', 'saida', 'fiscal'],
  },
  {
    slug: 'reforma-tributaria-2027-cbs-10-4-e-ibs',
    title: 'Reforma Tributária em 2027: CBS de 10,4%, IBS de 0,1%, Simples Híbrido e cronograma até 2033',
    category: 'Reforma 2027 & PJ',
    toolId: 'reforma-tributaria',
    readingMinutes: 7,
    publishedAt: '2026-12-18',
    updatedAt: '2026-12-24',
    summary:
      'Entenda a CBS (ref. 10,5%, efetiva 10,4% a partir de mar/2027), IBS inicial de 0,1%, cronograma 2029–2033 com trava de 26,5% e Simples Nacional Híbrido com exemplo completo.',
    searchKeywords: ['reforma tributaria', 'cbs', 'ibs', '2027', '2033', 'simples hibrido', 'lc 214', 'lc 227'],
  },
  {
    slug: 'clt-ou-pj-quanto-pedir-para-compensar',
    title: 'CLT ou PJ em 2026: tabela por faixa salarial (R$ 5 mil, R$ 10 mil e R$ 20 mil)',
    category: 'Reforma 2027 & PJ',
    toolId: 'clt-vs-pj',
    readingMinutes: 6,
    publishedAt: '2026-12-14',
    updatedAt: '2026-12-24',
    summary:
      'Tabela comparativa por faixa salarial em 2026 considerando IRRF isento até R$ 5 mil, FGTS, Fator R, Anexo III vs V, pró-labore, contabilidade e 11 meses faturados.',
    searchKeywords: ['clt', 'pj', 'salario', 'fator r', 'anexo iii', 'anexo v', 'pro-labore', 'irrf 2026'],
  },
  {
    slug: 'cdb-lci-ou-lca-qual-rende-mais',
    title: 'CDB, LCI ou LCA: qual rende mais com a tabela regressiva do IR?',
    category: 'Juros Compostos & Renda Fixa',
    toolId: 'juros-compostos',
    readingMinutes: 4,
    publishedAt: '2026-12-26',
    updatedAt: '2026-12-26',
    summary:
      'Entenda a diferença prática entre CDB, LCI e LCA, a equivalência com a tabela regressiva do IR (22,5% a 15%) e compare R$ 10.000 em diferentes prazos.',
    searchKeywords: ['cdb', 'lci', 'lca', 'ir regressivo', 'isento', 'cdi', 'renda fixa', 'juros compostos'],
  },
  {
    slug: 'caixinha-cofrinho-conta-remunerada-100-cdi',
    title: 'Caixinha, cofrinho e conta remunerada (100% do CDI): como funcionam os juros e o IOF',
    category: 'Juros Compostos & Renda Fixa',
    toolId: 'juros-compostos',
    readingMinutes: 4,
    publishedAt: '2026-12-26',
    updatedAt: '2026-12-26',
    summary:
      'Como os juros compostos agem na caixinha ou conta remunerada a 100% do CDI, efeito do IOF nos primeiros 30 dias e impacto de aportes mensais.',
    searchKeywords: ['caixinha', 'cofrinho', 'conta remunerada', '100 cdi', 'iof', '30 dias', 'aportes'],
  },
  {
    slug: 'quanto-rende-1000-e-10000-reais',
    title: 'Quanto rende R$ 1.000 e R$ 10.000? Comparativo por prazo com IR regressivo',
    category: 'Juros Compostos & Renda Fixa',
    toolId: 'juros-compostos',
    readingMinutes: 3,
    publishedAt: '2026-12-26',
    updatedAt: '2026-12-26',
    summary:
      'Tabelas prontas de quanto rendem R$ 1.000 e R$ 10.000 a 12% a.a. (exemplo ilustrativo) em 1, 6, 12, 24, 60 e 120 meses com desconto de IR regressivo.',
    searchKeywords: ['quanto rende 1000', 'quanto rende 10000', '12 a.a.', 'rendimento', 'juros compostos', 'ir'],
  },
  {
    slug: 'juros-compostos-vs-inflacao-ipca-ganho-real',
    title: 'Juros compostos vs. inflação (IPCA): rendimento nominal e ganho real',
    category: 'Juros Compostos & Renda Fixa',
    toolId: 'juros-compostos',
    readingMinutes: 3,
    publishedAt: '2026-12-26',
    updatedAt: '2026-12-26',
    summary:
      'Compare rendimento nominal líquido vs. poder de compra real descontando o IPCA de 4,5% a.a. em simulações de 1 a 20 anos.',
    searchKeywords: ['ipca', 'inflacao', 'ganho real', 'nominal', 'fisher', 'juros compostos'],
  },
];

/**
 * Curadoria por relevância temática real (sem forçar guias fracos para completar 3 itens).
 */
export const TOOL_GUIDE_JOURNEYS: Record<ToolId, string[]> = {
  'reforma-tributaria': [
    'reforma-tributaria-2027-cbs-10-4-e-ibs',
    'como-converter-xml-nfe-para-excel',
    'clt-ou-pj-quanto-pedir-para-compensar',
  ],
  'xml-nfe-excel': [
    'como-converter-xml-nfe-para-excel',
    'como-extrair-produtos-itens-xml-nfe',
    'como-identificar-cfop-em-xml-nfe',
  ],
  'limpa-extrato': [
    'como-converter-ofx-para-excel',
    'como-converter-extrato-nubank-para-excel',
    'como-abrir-arquivo-ofx',
  ],
  'clt-vs-pj': [
    'clt-ou-pj-quanto-pedir-para-compensar',
    'reforma-tributaria-2027-cbs-10-4-e-ibs',
  ],
  'rescisao-clt': [
    'quanto-vou-receber-se-for-demitido',
    'como-calcular-aviso-previo-proporcional',
    'multa-40-fgts-e-saque-rescisao',
  ],
  'ferias-clt': [
    'quanto-vou-receber-se-for-demitido',
    'diferenca-pedido-demissao-e-sem-justa-causa',
  ],
  'decimo-terceiro': [
    'quanto-vou-receber-se-for-demitido',
    'multa-40-fgts-e-saque-rescisao',
  ],
  'juros-compostos': [
    'cdb-lci-ou-lca-qual-rende-mais',
    'caixinha-cofrinho-conta-remunerada-100-cdi',
    'quanto-rende-1000-e-10000-reais',
  ],
  'pdf-privado': [],
  'gerador-recibo-pdf': [],
};

export function getRelatedGuideIndexForTool(
  toolId: ToolId | string,
  count = 3,
): SeoGuideIndexItem[] {
  const mapped = TOOL_GUIDE_JOURNEYS[toolId as ToolId];
  if (!mapped || mapped.length === 0) return [];
  const picked: SeoGuideIndexItem[] = [];
  const seen = new Set<string>();
  for (const slug of mapped) {
    const g = SEO_GUIDES_INDEX.find((item) => item.slug === slug);
    if (g && !seen.has(g.slug)) {
      seen.add(g.slug);
      picked.push(g);
    }
  }
  return picked.slice(0, count);
}
