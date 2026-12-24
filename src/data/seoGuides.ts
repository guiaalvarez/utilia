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

export interface SeoGuide {
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  category: string;
  toolId: ToolId;
  ctaLabel: string;
  readingMinutes: number;
  wordCount: number;
  publishedAt: string;
  updatedAt: string;
  summary: string;
  sections: GuideSection[];
  faq: GuideFaqItem[];
}

type RawSeoGuide = Omit<SeoGuide, 'readingMinutes' | 'wordCount'> & {
  readingMinutes?: number;
};

function countWordsInText(text: string): number {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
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
