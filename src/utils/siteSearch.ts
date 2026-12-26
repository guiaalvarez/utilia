import { AUDIENCE_HUB_LIST } from '../data/audiences';
import { SEO_GUIDES_INDEX } from '../data/seoGuidesIndex';
import { HUB_TOOLS } from '../data/tools';

export type SiteSearchItemType = 'Ferramenta' | 'Guia' | 'Hub';

export interface SiteSearchItem {
  id: string;
  type: SiteSearchItemType;
  title: string;
  subtitle: string;
  path: string;
  category: string;
}

const SYNONYM_MAP: Record<string, string[]> = {
  pix: ['recibo', 'qr', 'cobranca', 'br code', 'extrato'],
  nota: ['xml', 'nf-e', 'nfe', 'nfce', 'cfop', 'ncm', 'fornecedor'],
  notas: ['xml', 'nf-e', 'nfe', 'cfop', 'ncm'],
  extrato: ['ofx', 'ofc', 'csv', 'nubank', 'itau', 'bradesco', 'banco', 'excel'],
  salario: ['clt', 'pj', 'liquido', 'inss', 'irrf', '13', 'rescisao', 'ferias'],
  demissao: ['rescisao', 'aviso', 'fgts', 'multa', 'seguro-desemprego', 'acordo'],
  imposto: ['reforma', 'cbs', 'ibs', 'irrf', 'simples', 'tributaria', 'xml'],
  pdf: ['juntar', 'dividir', 'rotacionar', 'foto', 'imagem', 'recibo'],
  investimento: ['juros', 'compostos', 'cdi', 'selic', 'ipca', 'meta'],
  contador: ['xml', 'reforma', 'ofx', 'empresas', 'simples'],
  trabalhador: ['clt', 'rescisao', 'ferias', '13', 'trabalhadores'],
};

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function expandTerms(query: string): string[] {
  const base = normalizeSearchText(query).trim();
  if (!base) return [];
  const tokens = base.split(/\s+/).filter(Boolean);
  const expanded = new Set<string>([base, ...tokens]);

  for (const token of tokens) {
    const syns = SYNONYM_MAP[token];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
  }
  return Array.from(expanded);
}

/**
 * Busca unificada em ferramentas, guias práticos e hubs por audiência.
 * Suporta acentos, sinônimos (pix, nota, extrato, salário, etc.) e ranqueamento por relevância.
 */
export function searchSiteNavigation(query: string): SiteSearchItem[] {
  const normalizedQuery = normalizeSearchText(query).trim();
  if (!normalizedQuery) return [];

  const expanded = expandTerms(normalizedQuery);
  const scored: Array<{ item: SiteSearchItem; score: number }> = [];

  // 1. Ferramentas (fonte única: HUB_TOOLS)
  for (const tool of HUB_TOOLS) {
    const nameNorm = normalizeSearchText(`${tool.name} ${tool.shortName}`);
    const kwNorm = normalizeSearchText(tool.keywords.join(' '));
    const tagCatNorm = normalizeSearchText(`${tool.category} ${tool.tagline}`);
    const descNorm = normalizeSearchText(tool.description);

    let score = 0;
    if (nameNorm.includes(normalizedQuery)) score += 120;
    if (kwNorm.includes(normalizedQuery)) score += 80;
    if (tagCatNorm.includes(normalizedQuery)) score += 45;
    if (descNorm.includes(normalizedQuery)) score += 20;

    for (const term of expanded) {
      if (term === normalizedQuery) continue;
      if (nameNorm.includes(term)) score += 45;
      else if (kwNorm.includes(term)) score += 30;
      else if (tagCatNorm.includes(term)) score += 15;
    }

    if (score > 0) {
      // Tier estrito: Ferramenta (+300) > Hub (+150) > Guia (+0)
      scored.push({
        score: score + 300,
        item: {
          id: `tool:${tool.id}`,
          type: 'Ferramenta',
          title: tool.name,
          subtitle: tool.tagline,
          path: tool.path,
          category: tool.category,
        },
      });
    }
  }

  // 2. Hubs por audiência
  for (const hub of AUDIENCE_HUB_LIST) {
    const titleNorm = normalizeSearchText(`${hub.badge} ${hub.title} ${hub.highlight}`);
    const subNorm = normalizeSearchText(
      `${hub.subtitle} ${hub.tasks.map((t) => `${t.label} ${t.hint}`).join(' ')}`,
    );

    let score = 0;
    if (titleNorm.includes(normalizedQuery)) score += 90;
    if (subNorm.includes(normalizedQuery)) score += 30;
    for (const term of expanded) {
      if (term === normalizedQuery) continue;
      if (titleNorm.includes(term)) score += 35;
    }

    if (score > 0) {
      // Tier estrito: Ferramenta (+300) > Hub (+150) > Guia (+0)
      scored.push({
        score: score + 150,
        item: {
          id: `hub:${hub.id}`,
          type: 'Hub',
          title: `${hub.title} ${hub.highlight}`,
          subtitle: hub.badge,
          path: hub.path,
          category: 'Hub por perfil',
        },
      });
    }
  }

  // 3. Guias Práticos (usa índice leve sem puxar o corpo completo dos 12 artigos para o bundle inicial)
  for (const guide of SEO_GUIDES_INDEX) {
    const titleNorm = normalizeSearchText(guide.title);
    const summaryNorm = normalizeSearchText(`${guide.category} ${guide.summary}`);
    const bodyNorm = normalizeSearchText(guide.searchKeywords.join(' '));

    let score = 0;
    if (titleNorm.includes(normalizedQuery)) score += 85;
    if (summaryNorm.includes(normalizedQuery)) score += 45;
    if (bodyNorm.includes(normalizedQuery)) score += 15;

    for (const term of expanded) {
      if (term === normalizedQuery) continue;
      if (titleNorm.includes(term)) score += 30;
      else if (summaryNorm.includes(term)) score += 15;
    }

    if (score > 0) {
      scored.push({
        score,
        item: {
          id: `guide:${guide.slug}`,
          type: 'Guia',
          title: guide.title,
          subtitle: `${guide.category} • ${guide.readingMinutes} min`,
          path: `/guias/${guide.slug}`,
          category: guide.category,
        },
      });
    }
  }

  const typeRank: Record<SiteSearchItem['type'], number> = {
    Ferramenta: 0,
    Hub: 1,
    Guia: 2,
  };

  return scored
    .sort((a, b) => typeRank[a.item.type] - typeRank[b.item.type] || b.score - a.score)
    .slice(0, 12)
    .map((entry) => entry.item);
}
