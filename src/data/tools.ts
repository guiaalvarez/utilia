import catalog from './seoCatalog.json';

export type ToolId =
  | 'reforma-tributaria'
  | 'limpa-extrato'
  | 'xml-nfe-excel'
  | 'clt-vs-pj'
  | 'rescisao-clt'
  | 'ferias-clt'
  | 'decimo-terceiro'
  | 'juros-compostos'
  | 'pdf-privado'
  | 'gerador-recibo-pdf';

export type ToolCategory =
  | 'Reforma 2027'
  | 'Planilhas & Notas'
  | 'Tributário & Renda'
  | 'Documentos PDF';

export interface ToolFaqItem {
  question: string;
  answer: string;
}

export interface HubTool {
  id: ToolId;
  slug: string;
  path: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  category: ToolCategory;
  schemaCategory: string;
  badge?: string;
  keywords: string[];
  seoTitle: string;
  seoDescription: string;
  faq: ToolFaqItem[];
}

/**
 * Fonte única de verdade (carregada de seoCatalog.json) compartilhada entre:
 * - Catálogo visual (Home, menus, relacionadas, páginas por público)
 * - Meta tags e FAQs das páginas
 * - Script scripts/postbuild-seo.mjs (HTML estático, Open Graph e JSON-LD)
 */
export const HOME_FAQ_ITEMS: ToolFaqItem[] = catalog.homeFaq;

export const HUB_TOOLS: HubTool[] = catalog.tools as HubTool[];

export function getToolById(id: string): HubTool {
  const found = HUB_TOOLS.find((t) => t.id === id);
  if (!found) {
    throw new Error(`Ferramenta não encontrada no catálogo: ${id}`);
  }
  return found;
}

export const TOOL_CATEGORIES: Array<'Todas' | ToolCategory> = [
  'Todas',
  'Reforma 2027',
  'Planilhas & Notas',
  'Tributário & Renda',
  'Documentos PDF',
];
