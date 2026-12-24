import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it, vi } from 'vitest';
import {
  PROCESSING_LIMITS,
  ProcessingTimeoutError,
  validateFileBatch,
  withProcessingTimeout,
} from '../../processingLimits';
import { buildNfeExcelWorkbook } from '../nfeExporter';
import { parseNfeXml } from '../nfeParser';
import { prepareNfeXmlBatchInWorker } from '../nfeWorkerClient';
import { getSampleNfeInvoices, SAMPLE_NFE_XML_1, SAMPLE_NFE_XML_2 } from '../sampleNfe';

describe('Integração XML NF-e → Workbook Excel (6 abas) — Nível 3', () => {
  it('generates and reads back an .xlsx workbook with all 6 sheets and consistent totals', async () => {
    const invoices = getSampleNfeInvoices();
    const { XLSX, wb } = await buildNfeExcelWorkbook(invoices);

    // Serializa para buffer .xlsx real e reabre com SheetJS (teste ponta a ponta)
    const binary = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    const parsedWb = XLSX.read(binary, { type: 'buffer' });

    expect(parsedWb.SheetNames).toEqual([
      'Notas Fiscais',
      'Itens das Notas',
      'Por Fornecedor',
      'Por CFOP',
      'Resumo Mensal',
      'Auditoria Fiscal',
    ]);

    const notas = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      parsedWb.Sheets['Notas Fiscais'],
    );
    const itens = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      parsedWb.Sheets['Itens das Notas'],
    );
    const fornecedores = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      parsedWb.Sheets['Por Fornecedor'],
    );
    const cfops = XLSX.utils.sheet_to_json<Record<string, unknown>>(parsedWb.Sheets['Por CFOP']);
    const mensal = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      parsedWb.Sheets['Resumo Mensal'],
    );
    const auditoria = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      parsedWb.Sheets['Auditoria Fiscal'],
    );

    // Por padrão, a NF #12904 (Cancelada cStat 101) é excluída dos totais e abas, mas mantida na Auditoria Fiscal
    expect(notas).toHaveLength(1);
    expect(itens).toHaveLength(2);
    expect(fornecedores).toHaveLength(1);
    expect(cfops).toHaveLength(1);
    expect(mensal).toHaveLength(1);
    expect(auditoria.length).toBeGreaterThanOrEqual(1);

    // Soma dos totais na aba Notas Fiscais deve bater com a aba Por Fornecedor e Resumo Mensal (apenas NF válida)
    const totalNotas = notas.reduce((acc, r) => acc + Number(r['Valor Total NF'] ?? 0), 0);
    const totalFornecedores = fornecedores.reduce((acc, r) => acc + Number(r['Total NF'] ?? 0), 0);
    const totalMensal = mensal.reduce((acc, r) => acc + Number(r['Total NF'] ?? 0), 0);

    expect(totalNotas).toBeCloseTo(4335, 2);
    expect(totalFornecedores).toBeCloseTo(totalNotas, 2);
    expect(totalMensal).toBeCloseTo(totalNotas, 2);

    // Quando includeCancelled = true é solicitado explicitamente, ambas entram no workbook
    const { wb: wbAll } = await buildNfeExcelWorkbook(invoices, { includeCancelled: true });
    const notasAll = XLSX.utils.sheet_to_json<Record<string, unknown>>(wbAll.Sheets['Notas Fiscais']);
    expect(notasAll).toHaveLength(2);
    const totalAll = notasAll.reduce((acc, r) => acc + Number(r['Valor Total NF'] ?? 0), 0);
    expect(totalAll).toBeCloseTo(4335 + 1179.2, 2);
  });

  it('extracts valid XMLs from a ZIP while isolating corrupt/malformed XML files cleanly', async () => {
    const zipped = zipSync({
      'nota_ok_1.xml': strToU8(SAMPLE_NFE_XML_1),
      'nota_ok_2.xml': strToU8(SAMPLE_NFE_XML_2),
      'corrompida.xml': strToU8('<NFe><quebrado'),
      'vazio.xml': new Uint8Array(0),
      'readme.txt': strToU8('ignorar arquivo texto'),
    });

    const zipBytes = new Uint8Array(zipped.byteLength);
    zipBytes.set(zipped);
    const zipFile = new File([zipBytes.buffer], 'lote_sefaz.zip', { type: 'application/zip' });

    const prepared = await prepareNfeXmlBatchInWorker([], [zipFile], 200, 0, 10_000);
    expect(prepared.xmlEntries.map((e) => e.name)).toContain('nota_ok_1.xml');
    expect(prepared.xmlEntries.map((e) => e.name)).toContain('nota_ok_2.xml');
    expect(prepared.warnings.some((w) => w.includes('vazio.xml'))).toBe(true);

    const parsed = [];
    const parseErrors = [];
    for (const entry of prepared.xmlEntries) {
      try {
        parsed.push(parseNfeXml(entry.text, entry.name));
      } catch (err) {
        parseErrors.push(err instanceof Error ? err.message : String(err));
      }
    }

    expect(parsed).toHaveLength(2);
    expect(parseErrors).toHaveLength(1);
    expect(parseErrors[0]).toMatch(/corrompida\.xml/);
  });
});

describe('Limites de Processamento & Segurança CSP — Nível 2/3', () => {
  it('enforces file count, single file size, total batch size and rejects 0-byte corrupt files', () => {
    const files = [
      { name: 'vazio.xml', size: 0 },
      { name: 'gigante.xml', size: 6 * 1024 * 1024 },
      { name: 'ok1.xml', size: 1024 },
      { name: 'ok2.xml', size: 2048 },
    ];

    const res = validateFileBatch(files, 199, 0, PROCESSING_LIMITS.xmlNfe);
    expect(res.accepted).toHaveLength(1);
    expect(res.accepted[0].name).toBe('ok1.xml');
    expect(res.errors.some((e) => e.includes('vazio.xml'))).toBe(true);
    expect(res.errors.some((e) => e.includes('gigante.xml'))).toBe(true);
    expect(res.errors.some((e) => e.includes('200'))).toBe(true);
  });

  it('aborts hung tasks via withProcessingTimeout and calls onTimeout cleanup', async () => {
    const onTimeout = vi.fn();
    const neverResolves = new Promise<string>(() => {});

    await expect(
      withProcessingTimeout(neverResolves, 30, 'teste de lote', onTimeout),
    ).rejects.toBeInstanceOf(ProcessingTimeoutError);

    expect(onTimeout).toHaveBeenCalledTimes(1);
  });

  it('keeps vercel.json CSP strict while allowing same-origin Workers and Vercel Web Analytics', () => {
    const vercelJsonPath = resolve(process.cwd(), 'vercel.json');
    const raw = JSON.parse(readFileSync(vercelJsonPath, 'utf-8')) as {
      headers: Array<{ headers: Array<{ key: string; value: string }> }>;
    };
    const cspHeader = raw.headers
      .flatMap((h) => h.headers)
      .find((h) => h.key === 'Content-Security-Policy');

    expect(cspHeader).toBeDefined();
    const csp = cspHeader!.value;

    // Vercel Web Analytics carrega /_vercel/insights/script.js e envia para /_vercel/insights/view (mesma origem 'self')
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("connect-src 'self' blob:");
    // Web Workers locais do Vite em /assets/*.js
    expect(csp).toContain("worker-src 'self'");
    // Proteções essenciais mantidas
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
