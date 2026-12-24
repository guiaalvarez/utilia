import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function getGitLastMod(relPath, fallback) {
  try {
    const out = execSync(`git log -1 --format=%cs -- "${relPath}"`, {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // Fallback when git history is unavailable
  }
  return fallback;
}

const SITE_URL = (process.env.SITE_URL || 'https://useutilia.com.br').replace(/\/+$/, '');
const SITE_NAME = 'Utilia';
const DIST_DIR = path.resolve('dist');
const BASE_HTML = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');

const HOME_FAQ = [
  {
    q: 'A Utilia realmente não envia meus arquivos para nenhum servidor?',
    a: 'Sim. Todas as ferramentas da Utilia — extratos OFX/CSV, notas fiscais XML (NF-e), cálculos trabalhistas, recibos e manipulação de PDFs — executam 100% em JavaScript na memória do seu navegador. Nenhum dado sai do seu computador.',
  },
  {
    q: 'As ferramentas são gratuitas e sem limite de uso?',
    a: 'Totalmente gratuitas e sem necessidade de criar conta ou cadastrar cartão. O projeto é mantido por espaços discretos de publicidade que não atrapalham o uso.',
  },
  {
    q: 'Qual a vantagem das planilhas geradas pela Utilia?',
    a: 'Você economiza o trabalho braçal de limpar e formatar arquivos no Excel. Tanto o .xlsx quanto o CSV já saem no padrão brasileiro — com acentos corretos, datas e valores em R$ prontos para fórmulas, filtros ativos e abas de resumo para análise financeira ou contábil.',
  },
];

const TOOL_ROUTES = [
  {
    path: '/ferramentas/reforma-tributaria',
    name: 'Simulador Reforma Tributária 2027 (CBS 10,4%, IBS e Simples Híbrido)',
    title: 'Simulador Reforma Tributária 2027 — CBS 10,4%, IBS e Simples Híbrido | Utilia',
    description:
      'Simule o impacto da Reforma Tributária (Cartilha RFB dez/2026 e LC 214/2025) de 2027 a 2033: CBS 10,4% + IBS 0,1%, decomposição por imposto, saldo credor e Simples Nacional Híbrido (B2B).',
    category: 'FinanceApplication',
    faq: [
      {
        q: 'Qual é a alíquota oficial da CBS em 2027 segundo a Receita Federal?',
        a: 'Pela cartilha da Receita Federal (18/12/2026), a CBS de referência fixada pelo Senado é 10,5%, mas em 2027 e 2028 ela fica em 10,4% para abrir espaço ao IBS inicial de 0,1% (soma de 10,5%).',
      },
      {
        q: 'O MEI muda com a Reforma Tributária em 2027?',
        a: 'Não. O MEI continua pagando a guia fixa mensal (DAS-MEI) e não recolhe CBS/IBS por fora, salvo se ultrapassar o limite e se desenquadrar para Microempresa (ME).',
      },
      {
        q: 'O que é o Simples Nacional Híbrido (CBS/IBS por fora)?',
        a: 'Pela LC nº 214/2025, empresas do Simples podem optar por recolher CBS e IBS por fora do DAS no regime regular para repassar crédito integral aos clientes empresas (B2B).',
      },
    ],
  },
  {
    path: '/ferramentas/limpa-extrato',
    name: 'LimpaExtrato — Converter OFX e CSV para Excel',
    title: 'Converter OFX e CSV para Excel Grátis (Itaú, BB, Nubank) | Utilia',
    description:
      'Converta e limpe extratos bancários OFX e CSV (Itaú, Bradesco, BB, Santander, Nubank e Caixa) em planilhas Excel (.xlsx) e CSV categorizadas. 100% no navegador.',
    category: 'FinanceApplication',
    faq: [
      {
        q: 'Quais bancos brasileiros funcionam no LimpaExtrato?',
        a: 'Compatível com OFX (SGML/ISO-8859-1 e XML) e CSV de Itaú, Bradesco, Banco do Brasil, Santander, Nubank, Caixa Econômica, Banco Inter, BTG Pactual, C6 Bank, Sicredi e Sicoob.',
      },
      {
        q: 'Os acentos e valores ficam corretos no Excel brasileiro?',
        a: 'Sim! Detectamos automaticamente UTF-8 vs ISO-8859-1 e separador "," vs ";". O Excel (.xlsx) sai formatado em R$ com aba de resumo, e o CSV sai em UTF-8 com BOM e ponto e vírgula.',
      },
      {
        q: 'Posso juntar extratos de vários meses ou contas diferentes?',
        a: 'Sim, basta arrastar vários arquivos .ofx e .csv ao mesmo tempo. Tudo é unificado, limpo e categorizado em uma única tabela editável.',
      },
    ],
  },
  {
    path: '/ferramentas/xml-nfe-excel',
    name: 'Conversor de XML de NF-e para Excel',
    title: 'Converter XML de NF-e para Excel (.xlsx) Grátis em Lote | Utilia',
    description:
      'Extraia notas fiscais eletrônicas (XML NF-e e NFC-e) em lote para Excel com aba de notas, tributos (ICMS, PIS, COFINS, IPI) e itens detalhados (NCM e CFOP). Zero upload.',
    category: 'BusinessApplication',
    faq: [
      {
        q: 'Quais modelos de nota fiscal XML são suportados?',
        a: 'Suporta XML padrão SEFAZ (versões 3.10 e 4.00) de NF-e (modelo 55) e NFC-e (modelo 65), tanto arquivos autorizados quanto XMLs puros.',
      },
      {
        q: 'O Excel gerado traz os produtos/itens com NCM e CFOP?',
        a: 'Sim! A planilha .xlsx é gerada com duas abas: Notas Fiscais (emitente, destinatário, chave, tributos e valor total) e Itens das Notas (produtos com código, NCM, CFOP, quantidade e valores).',
      },
      {
        q: 'Posso subir dezenas ou centenas de XMLs de uma vez?',
        a: 'Sim! Todo o processamento ocorre localmente no seu navegador, permitindo arrastar vários XMLs do mês sem enviar dados fiscais para servidores.',
      },
    ],
  },
  {
    path: '/ferramentas/clt-vs-pj',
    name: 'Calculadora CLT vs PJ e Salário Líquido 2026',
    title: 'Calculadora CLT vs PJ e Salário Líquido (INSS e IRRF) | Utilia',
    description:
      'Compare CLT vs PJ com Simples Nacional (Anexo III, V e Fator R), MEI, FGTS, 13º e férias. Inclui calculadora completa de salário líquido com INSS e IRRF.',
    category: 'FinanceApplication',
    faq: [
      {
        q: 'Como funciona o Fator R no Simples Nacional para PJ?',
        a: 'Atividades intelectuais normalmente pagam Anexo V (a partir de 15,5%). Porém, se o pró-labore for igual ou superior a 28% do faturamento bruto, a empresa pode tributar pelo Anexo III (a partir de 6%).',
      },
      {
        q: 'A calculadora considera a isenção de IRRF até R$ 5.000 em 2026?',
        a: 'Sim! Por padrão ativamos o redutor adicional de IRRF vigente em 2026 (isenção total para salários até R$ 5.000/mês e redução gradual até R$ 7.350/mês).',
      },
      {
        q: 'Por que o comparador pergunta se o PJ fatura 11 ou 12 meses no ano?',
        a: 'Na CLT há férias remuneradas + 1/3 e 13º salário. No PJ, ao tirar 30 dias de descanso sem emitir nota, fatura-se 11 meses enquanto custos fixos continuam nos 12 meses.',
      },
    ],
  },
  {
    path: '/ferramentas/rescisao-clt',
    name: 'Calculadora de Rescisão CLT 2026',
    title: 'Quanto Recebo de Rescisão CLT 2026? Calculadora (FGTS, 40%, 13º) | Utilia',
    description:
      'Calcule sua rescisão trabalhista CLT grátis: demissão sem justa causa, pedido de demissão, acordo mútuo ou justa causa, com saldo de salário, aviso prévio proporcional, férias + 1/3, 13º, INSS, IRRF e multa FGTS.',
    category: 'FinanceApplication',
    faq: [
      {
        q: 'Quais verbas rescisórias têm desconto de INSS e IRRF?',
        a: 'Incide INSS e IRRF sobre o Saldo de Salário e, de forma separada, sobre o 13º salário proporcional. Aviso Prévio Indenizado, Férias indenizadas + 1/3 e Multa do FGTS são isentos.',
      },
      {
        q: 'Como funciona o aviso prévio proporcional (Lei 12.506/2011)?',
        a: 'Na demissão sem justa causa, o trabalhador tem direito a 30 dias de aviso prévio acrescidos de 3 dias por ano completo trabalhado na empresa, até o limite máximo de 90 dias.',
      },
      {
        q: 'Qual a diferença entre demissão sem justa causa e acordo mútuo (Art. 484-A)?',
        a: 'No acordo mútuo, o empregado recebe 50% do aviso prévio indenizado, multa de 20% sobre o FGTS, saque de até 80% do FGTS e não tem direito ao seguro-desemprego.',
      },
    ],
  },
  {
    path: '/ferramentas/ferias-clt',
    name: 'Calculadora de Férias CLT 2026',
    title: 'Quanto Recebo de Férias CLT 2026? Calculadora com 1/3 e Abono | Utilia',
    description:
      'Calcule suas férias CLT grátis em segundos: 30 ou 20 dias, venda de 10 dias (abono pecuniário isento), adiantamento da 1ª parcela do 13º, INSS e IRRF 2026.',
    category: 'FinanceApplication',
    faq: [
      {
        q: 'Vender 10 dias de férias (abono pecuniário) tem desconto de INSS ou IRRF?',
        a: 'Não! Tanto os 10 dias vendidos quanto o 1/3 constitucional sobre o abono pecuniário são totalmente isentos de INSS e IRRF.',
      },
      {
        q: 'Quando a empresa deve depositar o pagamento das férias?',
        a: 'Pelo Art. 145 da CLT, o pagamento das férias deve ser feito até 2 dias antes do início do período de descanso.',
      },
    ],
  },
  {
    path: '/ferramentas/decimo-terceiro',
    name: 'Calculadora de 13º Salário 2026',
    title: 'Quanto Vou Receber de 13º Salário 2026? 1ª e 2ª Parcela | Utilia',
    description:
      'Calcule seu 13º salário líquido grátis (integral ou proporcional): veja exatamente quanto cai na 1ª parcela (novembro) e na 2ª parcela (dezembro) com INSS e IRRF 2026.',
    category: 'FinanceApplication',
    faq: [
      {
        q: 'Por que a 2ª parcela do 13º salário é menor do que a 1ª?',
        a: 'A 1ª parcela (até 30/nov) equivale a 50% do valor bruto sem descontos; na 2ª parcela (até 20/dez) incidem integralmente o INSS e o IRRF sobre o total do 13º.',
      },
      {
        q: 'Como saber quantos meses (avos) trabalhei no ano?',
        a: 'Cada mês com 15 dias ou mais trabalhados conta como 1/12 avo de 13º salário.',
      },
    ],
  },
  {
    path: '/ferramentas/juros-compostos',
    name: 'Simulador de Juros Compostos Online',
    title: 'Simulador de Juros Compostos Online Grátis com Aportes Mensais | Utilia',
    description:
      'Simule investimentos com juros compostos, valor inicial, aportes mensais, taxa anual ou mensal, gráfico de evolução ano a ano e estimativa de renda passiva mensal.',
    category: 'FinanceApplication',
    faq: [
      {
        q: 'Como a taxa anual é convertida para mensal nos juros compostos?',
        a: 'Utilizamos a fórmula exata de taxa equivalente composta: (1 + taxa anual)^(1/12) − 1.',
      },
      {
        q: 'A simulação já desconta Imposto de Renda sobre investimentos?',
        a: 'Exibe o rendimento bruto (ou líquido caso informe uma taxa já líquida, como LCI/LCA isentas de IR).',
      },
    ],
  },
  {
    path: '/ferramentas/pdf-privado',
    name: 'PDF Privado — Juntar e Dividir PDF',
    title: 'Juntar e Dividir PDF Grátis e Seguro Sem Upload | Utilia',
    description:
      'Una vários arquivos PDF ou extraia páginas específicas 100% no seu navegador. Ideal para contratos, boletos e documentos financeiros com privacidade absoluta.',
    category: 'UtilitiesApplication',
    faq: [
      {
        q: 'Posso juntar contratos, boletos ou documentos sigilosos com segurança?',
        a: 'Sim! O PDF Privado da Utilia processa tudo na memória do seu próprio navegador. Nenhum arquivo é enviado pela internet.',
      },
      {
        q: 'Como informar quais páginas quero extrair ao dividir um PDF?',
        a: 'Use números separados por vírgula e intervalos com hífen, como "1-3, 5" para gerar um novo PDF contendo as páginas 1, 2, 3 e 5.',
      },
      {
        q: 'Existe limite de quantidade de arquivos ou marca d’água?',
        a: 'Não colocamos nenhuma marca d’água. Para evitar travamentos no navegador, o limite de segurança é de até 30 arquivos PDF por operação (máximo de 50 MB por arquivo e 100 MB no total).',
      },
    ],
  },
  {
    path: '/ferramentas/gerador-recibo-pdf',
    name: 'Gerador de Recibo em PDF Grátis',
    title: 'Gerador de Recibo em PDF Grátis (1 ou 2 Vias c/ Valor por Extenso) | Utilia',
    description:
      'Crie e baixe recibos profissionais de pagamento em PDF grátis, com valor por extenso automático, CPF/CNPJ, Pix e opção de 2 vias na mesma folha A4. 100% privado no navegador.',
    category: 'BusinessApplication',
    faq: [
      {
        q: 'O recibo gerado em PDF tem validade para aluguel e prestação de serviços?',
        a: 'Sim! O recibo de pagamento com identificação de pagador, emitente (CPF/CNPJ), valor numérico e por extenso, referência, data e assinatura serve como comprovante formal de quitação.',
      },
      {
        q: 'Os dados preenchidos no recibo ficam salvos em algum servidor?',
        a: 'Não. O PDF é montado 100% dentro do seu navegador e nenhum dado é enviado pela internet.',
      },
      {
        q: 'Posso gerar 2 vias na mesma folha A4 para imprimir e cortar?',
        a: 'Sim! Basta manter marcada a opção de 2 vias na mesma folha A4 — o PDF sai pronto com 1ª Via (Pagador), linha pontilhada de corte e 2ª Via (Emitente).',
      },
    ],
  },
];

const LEGAL_ROUTES = [
  {
    path: '/para-empresas',
    name: 'Utilia para Empresas e Contadores',
    title: 'Utilia para Empresas e Contadores — Reforma 2027, XML NF-e e Extratos',
    description:
      'Ferramentas fiscais e financeiras gratuitas para contadores, PJs e MEIs: Simulador Reforma Tributária 2027, Analisador de XML NF-e (.zip), LimpaExtrato e Recibo com QR Pix.',
  },
  {
    path: '/para-trabalhadores',
    name: 'Utilia para Trabalhadores',
    title: 'Utilia para Trabalhadores — Calculadora Trabalhista Completa, CLT vs PJ e Rescisão',
    description:
      'Simulador trabalhista integrado com tabelas 2026: compare CLT vs PJ, calcule rescisão com Seguro-Desemprego, férias com 1/3 e 13º salário líquido.',
  },
  {
    path: '/dia-a-dia',
    name: 'Utilia para o Dia a Dia',
    title: 'Utilia para o Dia a Dia — Juros Compostos, PDF Privado, Recibos e Extratos',
    description:
      'Ferramentas práticas e gratuitas para o cotidiano: Simulador de Juros Compostos com IR e IPCA, PDF Privado (juntar, dividir, girar, fotos para PDF), Recibo Pix e LimpaExtrato.',
  },
  {
    path: '/sobre',
    name: 'Sobre a Utilia',
    title: 'Sobre a Utilia — Ferramentas Financeiras e Documentos 100% no Navegador',
    description:
      'Conheça a Utilia: um hub gratuito e privado de ferramentas para finanças, tributos e documentos no Brasil, executando 100% no seu navegador sem upload para servidores.',
  },
  {
    path: '/metodologia',
    name: 'Metodologia e Registro de Atualizações',
    title: 'Como Calculamos — Metodologia e Registro de Atualizações | Utilia',
    description:
      'Veja exatamente como a Utilia calcula INSS 2026, IRRF 2026, Simples Nacional, CLT e juros compostos, com links para as leis oficiais e histórico de atualizações.',
  },
  {
    path: '/privacidade',
    name: 'Política de Privacidade',
    title: 'Política de Privacidade | Utilia',
    description:
      'Entenda como a Utilia protege sua privacidade: processamento 100% local no navegador sem upload de arquivos, métricas anônimas e transparência sobre anúncios.',
  },
  {
    path: '/termos',
    name: 'Termos de Uso',
    title: 'Termos de Uso | Utilia',
    description:
      'Leia os Termos de Uso da Utilia: uso gratuito, caráter estimativo das calculadoras financeiras e trabalhistas e responsabilidades sobre documentos gerados.',
  },
  {
    path: '/contato',
    name: 'Contato',
    title: 'Contato | Utilia',
    description:
      'Entre em contato com a Utilia para sugerir novas ferramentas, reportar problemas em arquivos OFX/CSV/XML ou tirar dúvidas sobre privacidade.',
  },
];

function escapeAttr(str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function buildFaqSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

function injectHeadExtras(html, { title, description, canonicalUrl, schemas }) {
  let out = html;
  if (title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(title)}</title>`);
    out = out.replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/i,
      `<meta property="og:title" content="${escapeAttr(title)}" />`,
    );
    out = out.replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
      `<meta name="twitter:title" content="${escapeAttr(title)}" />`,
    );
  }
  if (description) {
    out = out.replace(
      /<meta\s+name="description"[\s\S]*?\/>/i,
      `<meta name="description" content="${escapeAttr(description)}" />`,
    );
    out = out.replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/i,
      `<meta property="og:description" content="${escapeAttr(description)}" />`,
    );
    out = out.replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
      `<meta name="twitter:description" content="${escapeAttr(description)}" />`,
    );
  }

  const extraTags = [
    `<link rel="canonical" href="${escapeAttr(canonicalUrl)}" />`,
    `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />`,
    ...schemas.map(
      (s) =>
        `<script type="application/ld+json">${JSON.stringify(s).replace(/</g, '\\u003c')}</script>`,
    ),
  ].join('\n    ');

  out = out.replace(/<\/head>/i, `    ${extraTags}\n  </head>`);
  return out;
}

// 1. Enhance root index.html with canonical + WebSite/Organization/FAQPage JSON-LD
const homeSchemas = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    inLanguage: 'pt-BR',
    description:
      'Hub gratuito e privado de ferramentas para finanças, impostos e documentos no Brasil executando 100% no navegador.',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/favicon.svg`,
  },
  buildFaqSchema(HOME_FAQ),
];

const enhancedHomeHtml = injectHeadExtras(BASE_HTML, {
  canonicalUrl: `${SITE_URL}/`,
  schemas: homeSchemas,
});
fs.writeFileSync(path.join(DIST_DIR, 'index.html'), enhancedHomeHtml, 'utf-8');

// 2. Generate static HTMLs for tool routes with WebApplication + BreadcrumbList + FAQPage JSON-LD
for (const route of TOOL_ROUTES) {
  const canonicalUrl = `${SITE_URL}${route.path}`;
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: route.name,
      url: canonicalUrl,
      description: route.description,
      applicationCategory: route.category,
      operatingSystem: 'All',
      browserRequirements: 'Navegador web moderno com JavaScript habilitado',
      inLanguage: 'pt-BR',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'BRL',
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: `${SITE_URL}/`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: route.name, item: canonicalUrl },
      ],
    },
    buildFaqSchema(route.faq),
  ];

  const html = injectHeadExtras(BASE_HTML, {
    title: route.title,
    description: route.description,
    canonicalUrl,
    schemas,
  });

  const outDir = path.join(DIST_DIR, route.path.replace(/^\//, ''));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf-8');
}

// 3. Generate static HTMLs for legal / institutional routes
for (const route of LEGAL_ROUTES) {
  const canonicalUrl = `${SITE_URL}${route.path}`;
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: route.name,
      url: canonicalUrl,
      description: route.description,
      inLanguage: 'pt-BR',
      isPartOf: {
        '@type': 'WebSite',
        name: SITE_NAME,
        url: `${SITE_URL}/`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: route.name, item: canonicalUrl },
      ],
    },
  ];

  const html = injectHeadExtras(BASE_HTML, {
    title: route.title,
    description: route.description,
    canonicalUrl,
    schemas,
  });

  const outDir = path.join(DIST_DIR, route.path.replace(/^\//, ''));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf-8');
}

// 3b. Generate static 404.html so Vercel returns real HTTP 404 (not soft-404)
const html404 = injectHeadExtras(BASE_HTML, {
  title: 'Página não encontrada (404) | Utilia',
  description:
    'A página solicitada não foi encontrada na Utilia. Acesse nossas ferramentas financeiras, tributárias e de documentos 100% no navegador.',
  canonicalUrl: `${SITE_URL}/404`,
  schemas: [],
}).replace(
  /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i,
  '<meta name="robots" content="noindex, follow" />',
);
fs.writeFileSync(path.join(DIST_DIR, '404.html'), html404, 'utf-8');

// 4. Generate sitemap.xml & robots.txt using git last-modified dates per page
const FALLBACK_DATE = '2026-12-23';
const ROUTE_SOURCE_MAP = {
  '/': 'src/pages/HomePage.tsx',
  '/ferramentas/reforma-tributaria': 'src/pages/ReformaTributariaPage.tsx',
  '/ferramentas/limpa-extrato': 'src/pages/LimpaExtratoPage.tsx',
  '/ferramentas/xml-nfe-excel': 'src/pages/XmlNfePage.tsx',
  '/ferramentas/clt-vs-pj': 'src/pages/CltVsPjPage.tsx',
  '/ferramentas/rescisao-clt': 'src/pages/RescisaoCltPage.tsx',
  '/ferramentas/ferias-clt': 'src/pages/FeriasCltPage.tsx',
  '/ferramentas/decimo-terceiro': 'src/pages/DecimoTerceiroPage.tsx',
  '/ferramentas/juros-compostos': 'src/pages/JurosCompostosPage.tsx',
  '/ferramentas/pdf-privado': 'src/pages/PdfPrivadoPage.tsx',
  '/ferramentas/gerador-recibo-pdf': 'src/pages/GeradorReciboPage.tsx',
  '/sobre': 'src/pages/SobrePage.tsx',
  '/metodologia': 'src/pages/MetodologiaPage.tsx',
  '/privacidade': 'src/pages/PrivacidadePage.tsx',
  '/termos': 'src/pages/TermosPage.tsx',
  '/contato': 'src/pages/ContatoPage.tsx',
};

const sitemapEntries = [
  { path: '/', priority: '1.0' },
  ...TOOL_ROUTES.map((r) => ({ path: r.path, priority: '0.9' })),
  ...LEGAL_ROUTES.map((r) => ({ path: r.path, priority: '0.5' })),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map((entry) => {
    const srcFile = ROUTE_SOURCE_MAP[entry.path];
    const lastmod = srcFile ? getGitLastMod(srcFile, FALLBACK_DATE) : FALLBACK_DATE;
    return `  <url>
    <loc>${SITE_URL}${entry.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <priority>${entry.priority}</priority>
  </url>`;
  })
  .join('\n')}
</urlset>
`;

const robots = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemap, 'utf-8');
fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robots, 'utf-8');

console.log(
  `[postbuild-seo] Generated canonical + JSON-LD for Home, ${TOOL_ROUTES.length} tools and ${LEGAL_ROUTES.length} legal pages, plus sitemap.xml (${sitemapEntries.length} URLs) and robots.txt`,
);
