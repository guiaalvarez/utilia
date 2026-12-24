import { afterEach, describe, expect, it, vi } from 'vitest';
import { getGuideBySlug, getGuidesByToolId, SEO_GUIDES } from '../../data/seoGuides';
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
});
