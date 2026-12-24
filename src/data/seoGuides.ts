import { stripGuideMarkup } from '../components/guides/GuideRichText';
import seoGuidesRaw from './seoGuides.json';
import { ToolId } from './tools';

export interface GuideTable {
  headers: string[];
  rows: string[][];
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: GuideTable;
  callout?: string;
}

export interface GuideFaqItem {
  question: string;
  answer: string;
}

export interface GuideSourceRef {
  label: string;
  url: string;
  note?: string;
}

export interface SeoGuide {
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  category: string;
  toolId: ToolId;
  ctaLabel: string;
  ctaClosingTitle: string;
  ctaClosingDescription: string;
  faqSubtitle: string;
  author: string;
  reviewer: string;
  readingMinutes: number;
  wordCount: number;
  publishedAt: string;
  updatedAt: string;
  revisionNote: string;
  summary: string;
  sections: GuideSection[];
  faq: GuideFaqItem[];
  sources: GuideSourceRef[];
}

type RawSeoGuide = Omit<SeoGuide, 'readingMinutes' | 'wordCount'> & {
  readingMinutes?: number;
};

function countWordsInText(text: string): number {
  const tokens = stripGuideMarkup(text).trim().split(/\s+/).filter(Boolean);
  return tokens.length;
}

/**
 * Conta o total real de palavras de um guia (título, resumo, seções, listas, tabelas e FAQ).
 */
export function countGuideWords(guide: Pick<SeoGuide, 'title' | 'summary' | 'sections' | 'faq'>): number {
  let words = countWordsInText(guide.title) + countWordsInText(guide.summary);
  for (const sec of guide.sections) {
    words += countWordsInText(sec.heading);
    for (const p of sec.paragraphs) words += countWordsInText(p);
    if (sec.bullets) {
      for (const b of sec.bullets) words += countWordsInText(b);
    }
    if (sec.table) {
      for (const h of sec.table.headers) words += countWordsInText(h);
      for (const row of sec.table.rows) {
        for (const cell of row) words += countWordsInText(cell);
      }
    }
    if (sec.callout) words += countWordsInText(sec.callout);
  }
  for (const item of guide.faq) {
    words += countWordsInText(item.question) + countWordsInText(item.answer);
  }
  return words;
}

/**
 * Calcula o tempo real de leitura em minutos a partir da contagem efetiva de palavras.
 * Velocidade técnica de leitura em pt-BR: ~180 palavras/minuto (inclui tabelas e fórmulas).
 */
export function calculateGuideReadingMinutes(
  guide: Pick<SeoGuide, 'title' | 'summary' | 'sections' | 'faq'>,
  wordsPerMinute = 180,
): number {
  const words = countGuideWords(guide);
  return Math.max(1, Math.ceil(words / wordsPerMinute));
}

export const SEO_GUIDES: SeoGuide[] = (seoGuidesRaw.guides as RawSeoGuide[]).map((raw) => {
  const wordCount = countGuideWords(raw);
  return {
    ...raw,
    wordCount,
    readingMinutes: calculateGuideReadingMinutes(raw),
  };
});

export function getGuideBySlug(slug: string | undefined): SeoGuide | undefined {
  if (!slug) return undefined;
  return SEO_GUIDES.find((g) => g.slug === slug);
}

export function getGuidesByToolId(toolId: ToolId | string): SeoGuide[] {
  return SEO_GUIDES.filter((g) => g.toolId === toolId);
}

/**
 * Curadoria por jornada para garantir sempre 3 guias relevantes em cada ferramenta
 * (evitando blocos solitários com apenas 1 guia).
 */
const TOOL_GUIDE_JOURNEYS: Record<ToolId, string[]> = {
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
    'quanto-vou-receber-se-for-demitido',
    'reforma-tributaria-2027-cbs-10-4-e-ibs',
  ],
  'rescisao-clt': [
    'quanto-vou-receber-se-for-demitido',
    'como-calcular-aviso-previo-proporcional',
    'diferenca-pedido-demissao-e-sem-justa-causa',
  ],
  'ferias-clt': [
    'quanto-vou-receber-se-for-demitido',
    'diferenca-pedido-demissao-e-sem-justa-causa',
    'clt-ou-pj-quanto-pedir-para-compensar',
  ],
  'decimo-terceiro': [
    'quanto-vou-receber-se-for-demitido',
    'clt-ou-pj-quanto-pedir-para-compensar',
    'multa-40-fgts-e-saque-rescisao',
  ],
  'juros-compostos': [
    'clt-ou-pj-quanto-pedir-para-compensar',
    'como-converter-extrato-nubank-para-excel',
    'multa-40-fgts-e-saque-rescisao',
  ],
  'pdf-privado': [
    'como-converter-xml-nfe-para-excel',
    'como-converter-ofx-para-excel',
    'clt-ou-pj-quanto-pedir-para-compensar',
  ],
  'gerador-recibo-pdf': [
    'clt-ou-pj-quanto-pedir-para-compensar',
    'reforma-tributaria-2027-cbs-10-4-e-ibs',
    'como-converter-ofx-para-excel',
  ],
};

/**
 * Curadoria cruzada entre categorias para artigos de guia (sempre exatamente 3 guias).
 */
const GUIDE_CROSS_RELATED: Record<string, [string, string, string]> = {
  'quanto-vou-receber-se-for-demitido': [
    'como-calcular-aviso-previo-proporcional',
    'multa-40-fgts-e-saque-rescisao',
    'clt-ou-pj-quanto-pedir-para-compensar',
  ],
  'como-calcular-aviso-previo-proporcional': [
    'quanto-vou-receber-se-for-demitido',
    'diferenca-pedido-demissao-e-sem-justa-causa',
    'multa-40-fgts-e-saque-rescisao',
  ],
  'diferenca-pedido-demissao-e-sem-justa-causa': [
    'quanto-vou-receber-se-for-demitido',
    'multa-40-fgts-e-saque-rescisao',
    'clt-ou-pj-quanto-pedir-para-compensar',
  ],
  'multa-40-fgts-e-saque-rescisao': [
    'quanto-vou-receber-se-for-demitido',
    'diferenca-pedido-demissao-e-sem-justa-causa',
    'como-calcular-aviso-previo-proporcional',
  ],
  'como-converter-ofx-para-excel': [
    'como-converter-extrato-nubank-para-excel',
    'como-abrir-arquivo-ofx',
    'como-converter-xml-nfe-para-excel',
  ],
  'como-converter-extrato-nubank-para-excel': [
    'como-converter-ofx-para-excel',
    'como-abrir-arquivo-ofx',
    'clt-ou-pj-quanto-pedir-para-compensar',
  ],
  'como-abrir-arquivo-ofx': [
    'como-converter-ofx-para-excel',
    'como-converter-extrato-nubank-para-excel',
    'como-converter-xml-nfe-para-excel',
  ],
  'como-converter-xml-nfe-para-excel': [
    'como-extrair-produtos-itens-xml-nfe',
    'como-identificar-cfop-em-xml-nfe',
    'reforma-tributaria-2027-cbs-10-4-e-ibs',
  ],
  'como-extrair-produtos-itens-xml-nfe': [
    'como-converter-xml-nfe-para-excel',
    'como-identificar-cfop-em-xml-nfe',
    'reforma-tributaria-2027-cbs-10-4-e-ibs',
  ],
  'como-identificar-cfop-em-xml-nfe': [
    'como-converter-xml-nfe-para-excel',
    'como-extrair-produtos-itens-xml-nfe',
    'reforma-tributaria-2027-cbs-10-4-e-ibs',
  ],
  'reforma-tributaria-2027-cbs-10-4-e-ibs': [
    'como-converter-xml-nfe-para-excel',
    'clt-ou-pj-quanto-pedir-para-compensar',
    'como-identificar-cfop-em-xml-nfe',
  ],
  'clt-ou-pj-quanto-pedir-para-compensar': [
    'quanto-vou-receber-se-for-demitido',
    'diferenca-pedido-demissao-e-sem-justa-causa',
    'reforma-tributaria-2027-cbs-10-4-e-ibs',
  ],
};

export function getRelatedGuidesForTool(toolId: ToolId | string, count = 3): SeoGuide[] {
  const slugs = TOOL_GUIDE_JOURNEYS[toolId as ToolId] ?? [];
  const picked: SeoGuide[] = [];
  const seen = new Set<string>();

  for (const slug of slugs) {
    const g = getGuideBySlug(slug);
    if (g && !seen.has(g.slug)) {
      seen.add(g.slug);
      picked.push(g);
    }
  }
  for (const g of SEO_GUIDES) {
    if (picked.length >= count) break;
    if (!seen.has(g.slug)) {
      seen.add(g.slug);
      picked.push(g);
    }
  }
  return picked.slice(0, count);
}

export function getRelatedGuidesForGuide(slug: string, count = 3): SeoGuide[] {
  const mapped = GUIDE_CROSS_RELATED[slug] ?? [];
  const picked: SeoGuide[] = [];
  const seen = new Set<string>([slug]);

  for (const relSlug of mapped) {
    const g = getGuideBySlug(relSlug);
    if (g && !seen.has(g.slug)) {
      seen.add(g.slug);
      picked.push(g);
    }
  }
  for (const g of SEO_GUIDES) {
    if (picked.length >= count) break;
    if (!seen.has(g.slug)) {
      seen.add(g.slug);
      picked.push(g);
    }
  }
  return picked.slice(0, count);
}
