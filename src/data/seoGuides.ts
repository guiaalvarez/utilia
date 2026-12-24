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
  updatedAt: string;
  summary: string;
  sections: GuideSection[];
  faq: GuideFaqItem[];
}

export const SEO_GUIDES: SeoGuide[] = seoGuidesRaw.guides as SeoGuide[];

export function getGuideBySlug(slug: string | undefined): SeoGuide | undefined {
  if (!slug) return undefined;
  return SEO_GUIDES.find((g) => g.slug === slug);
}

export function getGuidesByToolId(toolId: ToolId | string): SeoGuide[] {
  return SEO_GUIDES.filter((g) => g.toolId === toolId);
}
