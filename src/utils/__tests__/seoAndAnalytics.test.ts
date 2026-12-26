import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { shouldShowStickySummary } from '../../components/common/StickyResultBar';
import { GuideRichText } from '../../components/guides/GuideRichText';
import { AUDIENCE_HUB_LIST } from '../../data/audiences';
import { REFORMA_CNAE_PROFILES } from '../../data/reformaCnaes';
import {
  calculateGuideReadingMinutes,
  countGuideWords,
  getGuideBySlug,
  getGuidesByToolId,
  getRelatedGuidesForGuide,
  getRelatedGuidesForTool,
  SEO_GUIDES,
} from '../../data/seoGuides';
import {
  getRelatedToolsFor,
  getToolPrimaryHub,
  getToolsGroupedByCategory,
  HUB_TOOLS,
} from '../../data/tools';
import { resolveActiveGuideCategory } from '../../pages/GuidesIndexPage';
import { aggregateNfeByCfop } from '../nfe/nfeExporter';
import { getSampleNfeInvoices } from '../nfe/sampleNfe';
import { searchSiteNavigation } from '../siteSearch';
import { findPjBreakEvenMonthly } from '../tributario/calculators';
import { calculateReformaTransition } from '../tributario/reformaTributaria';
import { calculateRescisaoClt } from '../tributario/rescisao';
import {
  sanitizeAnalyticsPayload,
  setAnalyticsDispatcherForTesting,
  toFileCountBucket,
  trackCalculationComplete,
  trackExportDownload,
  trackFileImportSuccess,
  trackToolError,
  trackToolOpen,
} from '../analytics';

describe('Telemetria Privada de Ferramentas (analytics.ts)', () => {
  afterEach(() => {
    setAnalyticsDispatcherForTesting(null);
  });

  it('dispatches all 5 standard events strictly with anonymized categorical properties', () => {
    const spy = vi.fn();
    setAnalyticsDispatcherForTesting(spy);

    trackToolOpen('rescisao-clt');
    trackCalculationComplete('reforma-tributaria', 'transicao');
    trackFileImportSuccess('xml-nfe-excel', 12, 'zip');
    trackExportDownload('limpa-extrato', 'xlsx');
    trackToolError('pdf-privado', 'timeout');

    expect(spy).toHaveBeenNthCalledWith(1, 'tool_open', { tool: 'rescisao-clt' });
    expect(spy).toHaveBeenNthCalledWith(2, 'calculation_complete', {
      tool: 'reforma-tributaria',
      mode: 'transicao',
    });
    expect(spy).toHaveBeenNthCalledWith(3, 'file_import_success', {
      tool: 'xml-nfe-excel',
      fileCountBucket: '6-20',
      sourceType: 'zip',
    });
    expect(spy).toHaveBeenNthCalledWith(4, 'export_download', {
      tool: 'limpa-extrato',
      format: 'xlsx',
    });
    expect(spy).toHaveBeenNthCalledWith(5, 'tool_error', {
      tool: 'pdf-privado',
      category: 'timeout',
    });
  });

  it('strips any accidental sensitive fields (salary, cpf, filename, raw text) via allowlist', () => {
    const sanitized = sanitizeAnalyticsPayload('file_import_success', {
      tool: 'limpa-extrato',
      fileCountBucket: '1',
      sourceType: 'ofx',
      fileName: 'extrato_itau_joao.ofx',
      salary: '12000',
      cpf: '123.456.789-01',
      totalAmount: 45000,
    });

    expect(sanitized).toEqual({
      tool: 'limpa-extrato',
      fileCountBucket: '1',
      sourceType: 'ofx',
    });
    expect(Object.keys(sanitized)).not.toContain('fileName');
    expect(Object.keys(sanitized)).not.toContain('salary');
    expect(Object.keys(sanitized)).not.toContain('cpf');
  });

  it('buckets file counts into anonymized ranges', () => {
    expect(toFileCountBucket(1)).toBe('1');
    expect(toFileCountBucket(3)).toBe('2-5');
    expect(toFileCountBucket(15)).toBe('6-20');
    expect(toFileCountBucket(120)).toBe('21+');
  });
});

describe('Guias Práticos de SEO Orientados à Intenção (seoGuides.json)', () => {
  it('contains unique slugs, valid toolIds, complete metadata and rich content for every guide', () => {
    expect(SEO_GUIDES.length).toBeGreaterThanOrEqual(12);
    const validToolIds = new Set(HUB_TOOLS.map((t) => t.id));
    const seenSlugs = new Set<string>();

    for (const guide of SEO_GUIDES) {
      expect(seenSlugs.has(guide.slug)).toBe(false);
      seenSlugs.add(guide.slug);

      expect(validToolIds.has(guide.toolId)).toBe(true);
      expect(guide.slug).toMatch(/^[a-z0-9-]+$/);
      expect(guide.seoTitle.length).toBeGreaterThan(20);
      expect(guide.seoDescription.length).toBeGreaterThan(80);
      expect(guide.summary.length).toBeGreaterThan(60);
      expect(guide.sections.length).toBeGreaterThanOrEqual(2);
      expect(guide.faq.length).toBeGreaterThanOrEqual(5);
      expect(guide.sources.length).toBeGreaterThanOrEqual(1);
      expect(['Utilia', 'Equipe Editorial Utilia']).toContain(guide.author);
      expect(guide.revisionNote.length).toBeGreaterThan(20);
      expect(guide.ctaClosingTitle.length).toBeGreaterThan(15);
      expect(guide.faqTitle.length).toBeGreaterThan(10);
      expect(guide.faqTitle).not.toMatch(/Perguntas frequentes sobre este tema/i);
      expect(guide.faqSubtitle).not.toMatch(/Privacidade, funcionamento e compatibilidade/i);
      expect(guide.sections.some((s) => Boolean(s.table))).toBe(true);
      expect(getGuideBySlug(guide.slug)?.title).toBe(guide.title);
    }
  });

  it('renders all inline and nested markdown links cleanly across all 12 guides with zero raw markdown', () => {
    for (const guide of SEO_GUIDES) {
      const texts = [
        guide.summary,
        guide.ctaClosingDescription,
        ...guide.sections.flatMap((s) => [
          ...s.paragraphs,
          ...(s.bullets ?? []),
          ...(s.table ? s.table.rows.flat() : []),
          ...(s.callout ? [s.callout] : []),
        ]),
        ...guide.faq.map((f) => f.answer),
      ];

      for (const text of texts) {
        const html = renderToStaticMarkup(
          createElement(MemoryRouter, null, createElement(GuideRichText, { text })),
        );
        // Nenhum markdown cru ([...](...), **, *itálico*, `código` ou ##) pode escapar para o leitor
        expect(html, `Raw link in ${guide.slug}: ${text}`).not.toMatch(/\[[^\]]+\]\((?:https?:\/\/|\/)/);
        expect(html, `Raw bold in ${guide.slug}: ${text}`).not.toContain('**');
        expect(html, `Raw italic in ${guide.slug}: ${text}`).not.toMatch(/(?:^|[^*])\*[^*\n]+\*(?:[^*]|$)/);
        expect(html, `Raw backtick in ${guide.slug}: ${text}`).not.toContain('`');
        expect(html, `Raw heading in ${guide.slug}: ${text}`).not.toMatch(/(?:^|\s)##\s/);
      }
    }
  });

  it('links multiple intent-based guides to every priority tool and respects pdf-privado journey', () => {
    expect(getGuidesByToolId('rescisao-clt').length).toBeGreaterThanOrEqual(3);
    expect(getGuidesByToolId('limpa-extrato').length).toBeGreaterThanOrEqual(3);
    expect(getGuidesByToolId('xml-nfe-excel').length).toBeGreaterThanOrEqual(3);
    expect(getGuidesByToolId('reforma-tributaria').length).toBeGreaterThanOrEqual(1);
    expect(getGuidesByToolId('clt-vs-pj').length).toBeGreaterThanOrEqual(1);

    // Ferramentas sem guias temáticos fortes (PDF Privado e Recibo) não devem empurrar guias desconexos
    expect(getRelatedGuidesForTool('pdf-privado', 3)).toHaveLength(0);
    expect(getRelatedGuidesForTool('gerador-recibo-pdf', 3)).toHaveLength(0);
    expect(getGuidesByToolId('juros-compostos').length).toBeGreaterThanOrEqual(4);
    expect(getRelatedGuidesForTool('juros-compostos', 3)).toHaveLength(3);

    // Demais ferramentas exibem somente guias tematicamente relevantes (1 a 3 itens únicos, sem preenchimento forçado)
    for (const tool of HUB_TOOLS.filter(
      (t) => t.id !== 'pdf-privado' && t.id !== 'gerador-recibo-pdf',
    )) {
      const relGuides = getRelatedGuidesForTool(tool.id, 3);
      expect(relGuides.length).toBeGreaterThanOrEqual(1);
      expect(relGuides.length).toBeLessThanOrEqual(3);
      expect(new Set(relGuides.map((g) => g.slug)).size).toBe(relGuides.length);
    }

    for (const guide of SEO_GUIDES) {
      const relGuides = getRelatedGuidesForGuide(guide.slug, 3);
      expect(relGuides).toHaveLength(3);
      expect(relGuides.some((g) => g.slug === guide.slug)).toBe(false);
      const sameCategoryPeers = SEO_GUIDES.filter(
        (g) => g.category === guide.category && g.slug !== guide.slug,
      );
      if (sameCategoryPeers.length >= 3) {
        expect(
          relGuides.every((g) => g.category === guide.category),
          `Relacionados de ${guide.slug} deveriam ser da categoria ${guide.category}`,
        ).toBe(true);
      }
    }
  });

  it('keeps numerical examples in key guides synchronized with the actual calculation engine', () => {
    // 1. Guia Rescisão (R$ 5.000, 10/03/2024 a 15/09/2026, FGTS R$ 12.000)
    const resc = calculateRescisaoClt({
      grossSalary: 5000,
      admissionDate: '2024-03-10',
      dismissalDate: '2026-09-15',
      reason: 'sem-justa-causa',
      noticeType: 'indenizado',
      expiredVacationsCount: 0,
      fgtsBalance: 12000,
      dependents: 0,
      applyIr2026Exemption: true,
    });
    const rescGuide = JSON.stringify(getGuideBySlug('quanto-vou-receber-se-for-demitido'));
    expect(resc.netRescisao).toBe(15966.28);
    expect(resc.fgtsWithdrawable).toBe(18218.66);
    expect(resc.totalWithFgts).toBe(34184.94);
    expect(rescGuide).toContain('15.966,28');
    expect(rescGuide).toContain('18.218,66');
    expect(rescGuide).toContain('34.184,94');

    // 2. Guia Reforma 2027 (R$ 50.000 / R$ 10.000 compras, Presumido ISS 5%)
    const ref = calculateReformaTransition({
      monthlyRevenue: 50000,
      creditablePurchases: 10000,
      currentRegime: 'presumido-servicos',
      currentSubnationalRate: 5,
      sectorReduction: 'padrao',
      purchaseCreditProfile: 'padrao',
      cbsRefRate: 10.5,
      ibsRefRate: 16.0,
    });
    const refGuide = JSON.stringify(getGuideBySlug('reforma-tributaria-2027-cbs-10-4-e-ibs'));
    expect(ref.currentMonthlyTax).toBe(4325);
    expect(ref.tax2027Monthly).toBe(6700);
    expect(ref.tax2033Monthly).toBe(10600);
    expect(refGuide).toContain('4.325,00');
    expect(refGuide).toContain('6.700,00');
    expect(refGuide).toContain('10.600,00');

    // 3. Guia CLT vs PJ (R$ 10.000 CLT, R$ 1.000 benef., Fator R vs Anexo V)
    const be10kFatorR = findPjBreakEvenMonthly({
      cltGross: 10000,
      cltBenefits: 1000,
      cltDependents: 0,
      includeFgts: true,
      pjGross: 15000,
      pjRegime: 'simples-fator-r',
      pjAccountingCost: 250,
      pjHealthPlan: 500,
      pjOtherCosts: 0,
      pjBilledMonthsPerYear: 11,
      applyIr2026Exemption: true,
    });
    const cltGuide = JSON.stringify(getGuideBySlug('clt-ou-pj-quanto-pedir-para-compensar'));
    expect(be10kFatorR).toBe(13080);
    expect(cltGuide).toContain('13.080/mês');

    // 4. Guias de XML/CFOP/Itens sincronizados com o exemplo real da ferramenta (NF #12904 cancelada excluída por padrão)
    const sampleNfe = getSampleNfeInvoices();
    const cfopDefault = aggregateNfeByCfop(sampleNfe, false);
    expect(cfopDefault).toHaveLength(1);
    expect(cfopDefault[0].cfop).toBe('5102');
    expect(cfopDefault[0].valorProdutos).toBe(4470);
    expect(cfopDefault[0].valorDesconto).toBe(180);
    expect(cfopDefault[0].valorLiquido).toBe(4290);

    const cfopGuide = JSON.stringify(getGuideBySlug('como-identificar-cfop-em-xml-nfe'));
    expect(cfopGuide).toContain('4.290,00');
    expect(cfopGuide).toContain('Total válido (padrão)');
    expect(cfopGuide).toContain('Cancelada');

    const itensGuide = JSON.stringify(getGuideBySlug('como-extrair-produtos-itens-xml-nfe'));
    expect(itensGuide).toContain('4.290,00');
    expect(itensGuide).toContain('Total válido (padrão)');
    expect(itensGuide).toContain('Cancelada');
  });

  it('computes guide readingMinutes from real word count and keeps varied publication/update dates', () => {
    const distinctPublished = new Set<string>();
    const distinctUpdated = new Set<string>();

    for (const guide of SEO_GUIDES) {
      expect(guide.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(guide.updatedAt >= guide.publishedAt).toBe(true);
      expect(guide.wordCount).toBe(countGuideWords(guide));
      expect(guide.wordCount).toBeGreaterThan(150);
      expect(guide.readingMinutes).toBe(calculateGuideReadingMinutes(guide));

      distinctPublished.add(guide.publishedAt);
      distinctUpdated.add(guide.updatedAt);
    }

    expect(distinctPublished.size).toBeGreaterThanOrEqual(8);
    expect(distinctUpdated.size).toBeGreaterThanOrEqual(4);

    // Pure reading-time calculation scales deterministically with word count
    const shortGuide = {
      title: 'Título curto',
      summary: 'Resumo rápido de teste.',
      sections: [{ heading: 'Seção', paragraphs: ['Texto breve com poucas palavras.'] }],
      faq: [],
    };
    expect(calculateGuideReadingMinutes(shortGuide)).toBe(1);

    const longParagraph = Array.from({ length: 420 }, () => 'palavra').join(' ');
    const longGuide = {
      title: 'Guia completo',
      summary: 'Resumo detalhado.',
      sections: [{ heading: 'Análise', paragraphs: [longParagraph] }],
      faq: [],
    };
    expect(calculateGuideReadingMinutes(longGuide)).toBe(3);
  });
});

describe('Barra-resumo sticky nas calculadoras longas (shouldShowStickySummary)', () => {
  it('shows only when enabled, card is out of viewport, and user scrolled past it', () => {
    expect(
      shouldShowStickySummary({
        enabled: true,
        isResultCardVisible: false,
        hasScrolledPastCard: true,
      }),
    ).toBe(true);

    // Never duplicate when the main result card is visible
    expect(
      shouldShowStickySummary({
        enabled: true,
        isResultCardVisible: true,
        hasScrolledPastCard: false,
      }),
    ).toBe(false);
    expect(
      shouldShowStickySummary({
        enabled: true,
        isResultCardVisible: true,
        hasScrolledPastCard: true,
      }),
    ).toBe(false);

    // Do not show when user is still above the result card or calculation is invalid
    expect(
      shouldShowStickySummary({
        enabled: true,
        isResultCardVisible: false,
        hasScrolledPastCard: false,
      }),
    ).toBe(false);
    expect(
      shouldShowStickySummary({
        enabled: false,
        isResultCardVisible: false,
        hasScrolledPastCard: true,
      }),
    ).toBe(false);
  });
});

describe('Padronização de vocabulário e selects enxutos', () => {
  it('uses Rotacionar consistently (never Girar) and aligns LimpaExtrato OFC naming', () => {
    const serialized = JSON.stringify({ HUB_TOOLS, AUDIENCE_HUB_LIST });
    expect(serialized).not.toMatch(/\bgirar\b/i);
    const pdfTool = HUB_TOOLS.find((t) => t.id === 'pdf-privado');
    expect(pdfTool?.seoTitle).toMatch(/Rotacionar/i);
    const extratoTool = HUB_TOOLS.find((t) => t.id === 'limpa-extrato');
    expect(extratoTool?.name).toContain('OFC');
    expect(extratoTool?.seoTitle).toContain('OFC');
  });

  it('resolves active guide category strictly from URL without highlighting Todos alongside a category', () => {
    const cats = ['Todos', 'Rescisão & Trabalhista', 'Extratos OFX & CSV', 'XML NF-e & Fiscal', 'Reforma 2027 & PJ'];
    expect(resolveActiveGuideCategory(null, cats)).toBe('Todos');
    expect(resolveActiveGuideCategory('Rescisão & Trabalhista', cats)).toBe('Rescisão & Trabalhista');
    expect(resolveActiveGuideCategory('rescisao & trabalhista', cats)).toBe('Rescisão & Trabalhista');
    expect(resolveActiveGuideCategory('Inexistente', cats)).toBe('Todos');
  });

  it('provides concise shortLabels for all Reforma CNAE select options', () => {
    for (const cnae of REFORMA_CNAE_PROFILES) {
      expect(cnae.shortLabel.trim().length).toBeGreaterThan(3);
      expect(cnae.shortLabel.length).toBeLessThanOrEqual(28);
    }
  });
});

describe('Navegação unificada, hubs clicáveis, jornadas e busca global', () => {
  it('groups all 10 tools by category without omission and resolves clickable hub + 3 related tools', () => {
    const groups = getToolsGroupedByCategory();
    const totalTools = groups.reduce((acc, g) => acc + g.tools.length, 0);
    expect(totalTools).toBe(HUB_TOOLS.length);
    expect(totalTools).toBe(10);

    for (const tool of HUB_TOOLS) {
      const hub = getToolPrimaryHub(tool.id);
      expect(['/para-empresas', '/para-trabalhadores', '/dia-a-dia']).toContain(hub.path);

      const related = getRelatedToolsFor(tool.id);
      expect(related).toHaveLength(3);
      expect(related.some((r) => r.id === tool.id)).toBe(false);
      expect(new Set(related.map((r) => r.id)).size).toBe(3);
    }

    // CLT vs PJ deve priorizar Rescisão / Reforma / Férias, não Gerador de Recibo em primeiro
    expect(getRelatedToolsFor('clt-vs-pj')[0].id).toBe('rescisao-clt');
  });

  it('searches across tools, guides and hubs using synonyms (pix, nota, extrato, salário)', () => {
    const pixResults = searchSiteNavigation('pix');
    expect(pixResults.some((r) => r.type === 'Ferramenta' && r.path === '/ferramentas/gerador-recibo-pdf')).toBe(true);

    const notaResults = searchSiteNavigation('nota');
    expect(notaResults[0].path).toBe('/ferramentas/xml-nfe-excel');
    expect(notaResults.some((r) => r.type === 'Guia')).toBe(true);

    const extratoResults = searchSiteNavigation('extrato');
    const firstExtratoHub = extratoResults.findIndex((r) => r.type === 'Hub');
    const firstExtratoGuide = extratoResults.findIndex((r) => r.type === 'Guia');
    expect(extratoResults.some((r) => r.type === 'Ferramenta' && r.path === '/ferramentas/limpa-extrato')).toBe(true);
    if (firstExtratoHub !== -1 && firstExtratoGuide !== -1) {
      expect(firstExtratoHub).toBeLessThan(firstExtratoGuide);
    }

    const hubResults = searchSiteNavigation('trabalhadores');
    const hubIndex = hubResults.findIndex((r) => r.type === 'Hub' && r.path === '/para-trabalhadores');
    const firstGuideIndex = hubResults.findIndex((r) => r.type === 'Guia');
    expect(hubIndex).toBeGreaterThanOrEqual(0);
    if (firstGuideIndex !== -1) {
      expect(hubIndex).toBeLessThan(firstGuideIndex);
    }
  });
});
