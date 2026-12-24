import { AudienceId, AUDIENCE_HUBS, AudienceHubConfig } from './audiences';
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

export const TOOL_CATEGORY_LIST: ToolCategory[] = [
  'Reforma 2027',
  'Planilhas & Notas',
  'Tributário & Renda',
  'Documentos PDF',
];

/**
 * Mapeamento de cada ferramenta para seu Hub principal por público
 * (usado no breadcrumb clicável e no schema BreadcrumbList).
 */
export const TOOL_PRIMARY_HUB: Record<ToolId, AudienceId> = {
  'reforma-tributaria': 'empresas',
  'xml-nfe-excel': 'empresas',
  'limpa-extrato': 'empresas',
  'clt-vs-pj': 'trabalhadores',
  'rescisao-clt': 'trabalhadores',
  'ferias-clt': 'trabalhadores',
  'decimo-terceiro': 'trabalhadores',
  'juros-compostos': 'dia-a-dia',
  'pdf-privado': 'dia-a-dia',
  'gerador-recibo-pdf': 'dia-a-dia',
};

export function getToolPrimaryHub(toolId: ToolId | string): AudienceHubConfig {
  const hubId = TOOL_PRIMARY_HUB[toolId as ToolId] ?? 'empresas';
  return AUDIENCE_HUBS[hubId];
}

/**
 * Relações orientadas à jornada do usuário (sempre exatamente 3 ferramentas distintas).
 */
export const RELATED_TOOL_JOURNEYS: Record<ToolId, [ToolId, ToolId, ToolId]> = {
  'rescisao-clt': ['ferias-clt', 'decimo-terceiro', 'clt-vs-pj'],
  'ferias-clt': ['decimo-terceiro', 'rescisao-clt', 'clt-vs-pj'],
  'decimo-terceiro': ['ferias-clt', 'rescisao-clt', 'clt-vs-pj'],
  'clt-vs-pj': ['gerador-recibo-pdf', 'reforma-tributaria', 'rescisao-clt'],
  'xml-nfe-excel': ['reforma-tributaria', 'limpa-extrato', 'gerador-recibo-pdf'],
  'reforma-tributaria': ['xml-nfe-excel', 'clt-vs-pj', 'limpa-extrato'],
  'limpa-extrato': ['xml-nfe-excel', 'juros-compostos', 'gerador-recibo-pdf'],
  'juros-compostos': ['clt-vs-pj', 'limpa-extrato', 'decimo-terceiro'],
  'pdf-privado': ['gerador-recibo-pdf', 'xml-nfe-excel', 'limpa-extrato'],
  'gerador-recibo-pdf': ['pdf-privado', 'clt-vs-pj', 'limpa-extrato'],
};

export function getRelatedToolsFor(toolId: ToolId | string): HubTool[] {
  const planned = RELATED_TOOL_JOURNEYS[toolId as ToolId];
  if (planned) {
    return planned.map((id) => getToolById(id));
  }
  return HUB_TOOLS.filter((t) => t.id !== toolId).slice(0, 3);
}

export function getToolsGroupedByCategory(): Array<{ category: ToolCategory; tools: HubTool[] }> {
  return TOOL_CATEGORY_LIST.map((category) => ({
    category,
    tools: HUB_TOOLS.filter((t) => t.category === category),
  })).filter((group) => group.tools.length > 0);
}
