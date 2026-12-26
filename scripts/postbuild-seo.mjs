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

// Fonte única de verdade compartilhada com src/data/tools.ts e páginas da aplicação
const SEO_CATALOG = JSON.parse(
  fs.readFileSync(path.resolve('src/data/seoCatalog.json'), 'utf-8'),
);

const SEO_GUIDES = JSON.parse(
  fs.readFileSync(path.resolve('src/data/seoGuides.json'), 'utf-8'),
).guides;

const HOME_FAQ = SEO_CATALOG.homeFaq.map((item) => ({
  q: item.question,
  a: item.answer,
}));

// Mapeamento ferramenta -> hub principal (espelhando src/data/tools.ts)
const TOOL_PRIMARY_HUB = {
  'reforma-tributaria': { name: 'Utilia para Empresas e Contadores', path: '/para-empresas' },
  'xml-nfe-excel': { name: 'Utilia para Empresas e Contadores', path: '/para-empresas' },
  'limpa-extrato': { name: 'Utilia para Empresas e Contadores', path: '/para-empresas' },
  'clt-vs-pj': { name: 'Utilia para Trabalhadores', path: '/para-trabalhadores' },
  'rescisao-clt': { name: 'Utilia para Trabalhadores', path: '/para-trabalhadores' },
  'ferias-clt': { name: 'Utilia para Trabalhadores', path: '/para-trabalhadores' },
  'decimo-terceiro': { name: 'Utilia para Trabalhadores', path: '/para-trabalhadores' },
  'juros-compostos': { name: 'Utilia para o Dia a Dia', path: '/dia-a-dia' },
  'pdf-privado': { name: 'Utilia para o Dia a Dia', path: '/dia-a-dia' },
  'gerador-recibo-pdf': { name: 'Utilia para o Dia a Dia', path: '/dia-a-dia' },
};

const TOOL_ROUTES = SEO_CATALOG.tools.map((tool) => ({
  id: tool.id,
  path: tool.path,
  name: tool.name,
  title: tool.seoTitle,
  description: tool.seoDescription,
  category: tool.schemaCategory || 'FinanceApplication',
  hub: TOOL_PRIMARY_HUB[tool.id] || { name: 'Ferramentas', path: '/' },
  faq: tool.faq.map((f) => ({ q: f.question, a: f.answer })),
}));

const LEGAL_ROUTES = [
  {
    path: '/para-empresas',
    name: 'Utilia para Empresas e Contadores',
    title: 'Utilia para Empresas e Contadores — Reforma Tributária 2027, XML NF-e e Extratos',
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
      'Ferramentas práticas e gratuitas para o cotidiano: Simulador de Juros Compostos com IR e IPCA, PDF Privado (juntar, dividir, rotacionar, fotos para PDF), Recibo Pix e LimpaExtrato.',
  },
  {
    path: '/guias',
    name: 'Guias Práticos',
    title: 'Guias Práticos — Rescisão CLT, OFX para Excel, XML NF-e e Reforma 2027 | Utilia',
    description:
      'Guias práticos em português com fórmulas de 2026 sobre rescisão CLT, aviso prévio, multa de 40% do FGTS, conversão de OFX/Nubank para Excel, XML de NF-e, CFOP e Reforma Tributária 2027.',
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
      'Veja exatamente como a Utilia calcula INSS 2026, IRRF 2026, Reforma Tributária (CBS ref. 10,5% / efetiva 10,4% em 2027–2028 + IBS inicial 0,1%), Simples Nacional, CLT e juros compostos.',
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

function stripGuideMarkup(str) {
  return String(str || '')
    .replace(/\[([^\]]+)\]\((?:https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1');
}

function buildFaqSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: stripGuideMarkup(item.q),
      acceptedAnswer: {
        '@type': 'Answer',
        text: stripGuideMarkup(item.a),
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
        {
          '@type': 'ListItem',
          position: 2,
          name: route.hub.name,
          item: `${SITE_URL}${route.hub.path}`,
        },
        { '@type': 'ListItem', position: 3, name: route.name, item: canonicalUrl },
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

// 3. Generate static HTMLs for audience & institutional routes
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

// 3a. Generate static HTMLs for intent-driven SEO guide articles (Article + BreadcrumbList + FAQPage JSON-LD)
for (const guide of SEO_GUIDES) {
  const guidePath = `/guias/${guide.slug}`;
  const canonicalUrl = `${SITE_URL}${guidePath}`;
  const schemas = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: guide.title,
      description: guide.seoDescription,
      url: canonicalUrl,
      inLanguage: 'pt-BR',
      dateModified: guide.updatedAt,
      datePublished: guide.publishedAt || guide.updatedAt,
      author: {
        '@type': 'Organization',
        name: 'Utilia Soluções Digitais',
        url: `${SITE_URL}/`,
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/favicon.svg`,
        },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: 'Guias Práticos', item: `${SITE_URL}/guias` },
        { '@type': 'ListItem', position: 3, name: guide.title, item: canonicalUrl },
      ],
    },
    ...(guide.faq && guide.faq.length > 0
      ? [buildFaqSchema(guide.faq.map((f) => ({ q: f.question, a: f.answer })))]
      : []),
  ];

  const html = injectHeadExtras(BASE_HTML, {
    title: guide.seoTitle,
    description: guide.seoDescription,
    canonicalUrl,
    schemas,
  });

  const outDir = path.join(DIST_DIR, 'guias', guide.slug);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf-8');
}

// 3b. Generate static 404.html so Vercel returns real HTTP 404 (not soft-404)
const html404 = injectHeadExtras(BASE_HTML, {
  title: 'Página não encontrada (404) | Utilia',
  description:
    'A página solicitada não foi encontrada na Utilia. Acesse nossas ferramentas financeiras, tributárias e de documentos.',
  canonicalUrl: `${SITE_URL}/404`,
  schemas: [],
}).replace(
  /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/i,
  '<meta name="robots" content="noindex, follow" />',
);
fs.writeFileSync(path.join(DIST_DIR, '404.html'), html404, 'utf-8');

// 4. Generate sitemap.xml & robots.txt using git last-modified dates per page
const FALLBACK_DATE = '2026-12-24';
const ROUTE_SOURCE_MAP = {
  '/': 'src/pages/HomePage.tsx',
  '/para-empresas': 'src/data/audiences.ts',
  '/para-trabalhadores': 'src/data/audiences.ts',
  '/dia-a-dia': 'src/data/audiences.ts',
  '/guias': 'src/data/seoGuides.json',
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
  ...SEO_GUIDES.map((g) => ({ path: `/guias/${g.slug}`, priority: '0.8', lastmod: g.updatedAt })),
  ...LEGAL_ROUTES.map((r) => ({
    path: r.path,
    priority: r.path.startsWith('/para-') || r.path === '/dia-a-dia' || r.path === '/guias' ? '0.8' : '0.5',
  })),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map((entry) => {
    const srcFile = ROUTE_SOURCE_MAP[entry.path];
    const lastmod = entry.lastmod || (srcFile ? getGitLastMod(srcFile, FALLBACK_DATE) : FALLBACK_DATE);
    return `  <url>
    <loc>${SITE_URL}${entry.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${entry.priority}</priority>
  </url>`;
  })
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemap, 'utf-8');

const robots = `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robots, 'utf-8');

console.log(
  `[postbuild-seo] Generated canonical + JSON-LD from seoCatalog.json + seoGuides.json for Home, ${TOOL_ROUTES.length} tools, ${SEO_GUIDES.length} guides and ${LEGAL_ROUTES.length} pages, plus sitemap.xml (${sitemapEntries.length} URLs) and robots.txt`,
);
