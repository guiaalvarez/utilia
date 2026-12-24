import { afterEach, describe, expect, it, vi } from 'vitest';
import { shouldShowStickySummary } from '../../components/common/StickyResultBar';
import { AUDIENCE_HUB_LIST } from '../../data/audiences';
import { REFORMA_CNAE_PROFILES } from '../../data/reformaCnaes';
import {
  calculateGuideReadingMinutes,
  countGuideWords,
  getGuideBySlug,
  getGuidesByToolId,
  SEO_GUIDES,
} from '../../data/seoGuides';
import { HUB_TOOLS } from '../../data/tools';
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
      expect(guide.faq.length).toBeGreaterThanOrEqual(2);
      expect(getGuideBySlug(guide.slug)?.title).toBe(guide.title);
    }
  });

  it('links multiple intent-based guides to every priority tool', () => {
    expect(getGuidesByToolId('rescisao-clt').length).toBeGreaterThanOrEqual(3);
    expect(getGuidesByToolId('limpa-extrato').length).toBeGreaterThanOrEqual(3);
    expect(getGuidesByToolId('xml-nfe-excel').length).toBeGreaterThanOrEqual(3);
    expect(getGuidesByToolId('reforma-tributaria').length).toBeGreaterThanOrEqual(1);
    expect(getGuidesByToolId('clt-vs-pj').length).toBeGreaterThanOrEqual(1);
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
    expect(distinctUpdated.size).toBeGreaterThanOrEqual(6);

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
  it('uses Rotacionar consistently (never Girar) in tool and audience catalogs', () => {
    const serialized = JSON.stringify({ HUB_TOOLS, AUDIENCE_HUB_LIST });
    expect(serialized).not.toMatch(/\bgirar\b/i);
    const pdfTool = HUB_TOOLS.find((t) => t.id === 'pdf-privado');
    expect(pdfTool?.seoTitle).toMatch(/Rotacionar/i);
  });

  it('provides concise shortLabels for all Reforma CNAE select options', () => {
    for (const cnae of REFORMA_CNAE_PROFILES) {
      expect(cnae.shortLabel.trim().length).toBeGreaterThan(3);
      expect(cnae.shortLabel.length).toBeLessThanOrEqual(28);
    }
  });
});
