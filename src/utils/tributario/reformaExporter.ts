import {
  CURRENT_REGIME_LABELS,
  CurrentTaxRegime,
  ReformaTransitionResult,
  SECTOR_REDUCTION_SHORT,
  SIMPLES_ANEXO_LABELS,
  SectorReduction,
  SimplesAnexoReforma,
  SimplesHibridoResult,
  SimplesPricingMode,
} from './reformaTributaria';
import { formatBRL, formatPercentBR } from '../extrato/cleaner';

function todayTag(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function sanitizePdfText(text: string): string {
  // pdf-lib StandardFonts (WinAnsi) handles Portuguese accents cleanly; replace unsupported arrows/dashes
  return text
    .replace(/→/g, '->')
    .replace(/×/g, 'x')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/—/g, '-')
    .replace(/≥/g, '>=')
    .replace(/•/g, '-');
}

export interface TransitionExportMeta {
  regime: CurrentTaxRegime;
  sectorReduction: SectorReduction;
  subnationalLabel: string;
  subnationalRate: number;
  cbsRefRate: number;
  ibsRefRate: number;
}

export interface SimplesExportMeta {
  anexo: SimplesAnexoReforma;
  clientType: 'b2b' | 'b2c';
  pricingMode: SimplesPricingMode;
  sectorReduction: SectorReduction;
  cbsRefRate: number;
  ibsRefRate: number;
}

export async function exportTransitionToExcel(
  result: ReformaTransitionResult,
  meta: TransitionExportMeta,
): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const summaryRows: Array<(string | number)[]> = [
    ['Relatório de Simulação — Reforma Tributária 2027–2033 (Utilia)', ''],
    ['Gerado em', new Date().toLocaleDateString('pt-BR')],
    ['Fonte base', 'Cartilha RFB (18/12/2026) e LC nº 214/2025'],
    [],
    ['Parâmetros da Simulação', 'Valor'],
    ['Faturamento Bruto Mensal', result.monthlyRevenue],
    ['Compras com Crédito / mês', result.creditablePurchases],
    ['Regime Atual', CURRENT_REGIME_LABELS[meta.regime]],
    [`Alíquota Atual (${meta.subnationalLabel})`, `${formatPercentBR(meta.subnationalRate, 2)}`],
    ['Enquadramento Setorial', SECTOR_REDUCTION_SHORT[meta.sectorReduction]],
    ['CBS de referência (2027 = -0,1 p.p.)', `${formatPercentBR(meta.cbsRefRate, 2)}`],
    ['IBS pleno 2033 (estimativa editável)', `${formatPercentBR(meta.ibsRefRate, 2)}`],
    [],
    ['Resumo Financeiro Mensal', 'Valor (R$)'],
    ['Carga Atual Estimada (2026)', result.currentMonthlyTax],
    ['Virada 2027 (CBS + IBS 0,1% + Legado)', result.tax2027Monthly],
    ['Diferença Mensal em 2027 vs Atual', result.diff2027Monthly],
    ['Sistema Pleno 2033 (Estimado)', result.tax2033Monthly],
    ['Diferença Mensal em 2033 vs Atual', result.diff2033Monthly],
    ['Retenção Estimada Split Payment (2027)', result.splitPayment2027],
    ['Retenção Estimada Split Payment (2033)', result.splitPayment2033],
    ['Saldo Credor Acumulado (2027)', result.creditSurplus2027],
    ['Saldo Credor Acumulado (2033)', result.creditSurplus2033],
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 44 }, { wch: 36 }];
  for (const r of [6, 7, 15, 16, 17, 18, 19, 20, 21, 22, 23]) {
    const ref = `B${r}`;
    if (wsSummary[ref] && typeof wsSummary[ref].v === 'number') {
      wsSummary[ref].t = 'n';
      wsSummary[ref].z = 'R$ #,##0.00;[Red]-R$ #,##0.00';
    }
  }
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo');

  const timelineRows = result.timeline.map((row) => ({
    Ano: row.year,
    Fase: row.phase,
    'Legado (PIS/COFINS + ICMS/ISS)': row.legacyTax,
    'CBS (Federal)': row.cbsTax,
    'IBS (Est./Mun.)': row.ibsTax,
    'Total Tributos / mês': row.totalTax,
    'Saldo Credor / mês': row.creditSurplus,
    'Carga Efetiva (%)': row.effectiveRate,
    'Diferença vs Atual': row.diffVsCurrent,
  }));

  const wsTimeline = XLSX.utils.json_to_sheet(timelineRows);
  wsTimeline['!cols'] = [
    { wch: 8 },
    { wch: 44 },
    { wch: 24 },
    { wch: 16 },
    { wch: 16 },
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 18 },
  ];
  wsTimeline['!autofilter'] = { ref: `A1:I${timelineRows.length + 1}` };

  for (let r = 2; r <= timelineRows.length + 1; r++) {
    for (const col of ['C', 'D', 'E', 'F', 'G', 'I']) {
      const ref = `${col}${r}`;
      if (wsTimeline[ref]) {
        wsTimeline[ref].t = 'n';
        wsTimeline[ref].z = 'R$ #,##0.00;[Red]-R$ #,##0.00';
      }
    }
    const pctRef = `H${r}`;
    if (wsTimeline[pctRef]) {
      wsTimeline[pctRef].t = 'n';
      wsTimeline[pctRef].z = '0.00"%"';
    }
  }
  XLSX.utils.book_append_sheet(wb, wsTimeline, 'Cronograma 2026-2033');

  XLSX.writeFile(wb, `Utilia_Reforma_Tributaria_2027_${todayTag()}.xlsx`);
}

export async function exportSimplesToExcel(
  result: SimplesHibridoResult,
  meta: SimplesExportMeta,
): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const rows: Array<(string | number)[]> = [
    ['Relatório Simples Nacional Híbrido — Reforma Tributária (Utilia)', ''],
    ['Gerado em', new Date().toLocaleDateString('pt-BR')],
    ['Anexo', SIMPLES_ANEXO_LABELS[meta.anexo]],
    ['Perfil de Clientes', meta.clientType.toUpperCase()],
    [
      'Política de Preço',
      meta.pricingMode === 'manter-margem'
        ? 'Preservar margem líquida (repassa IVA por fora)'
        : 'Manter preço bruto na nota',
    ],
    ['Enquadramento Setorial', SECTOR_REDUCTION_SHORT[meta.sectorReduction]],
    ['Alíquotas Ref. (CBS / IBS)', `${formatPercentBR(meta.cbsRefRate, 2)} / ${formatPercentBR(meta.ibsRefRate, 2)}`],
    [],
    ['Indicador', 'Por Dentro (DAS)', 'Simples Híbrido (Por Fora)'],
    ['Valor Bruto da Nota / mês', result.monthlyRevenue, result.hibridoInvoicePrice],
    ['Tributo Total da Empresa / mês', result.porDentroDasTotal, result.hibridoTotalCompanyTax],
    ['Líquido da Empresa / mês', result.porDentroCompanyNet, result.hibridoCompanyNet],
    ['Crédito Transferido ao Cliente B2B', result.porDentroClientCredit, result.hibridoClientCredit],
    ['Custo Líquido Real p/ Cliente B2B', result.porDentroNetPriceForB2B, result.hibridoNetPriceForB2B],
    ['Saldo Credor Acumulado', 0, result.hibridoCreditSurplus],
    [],
    ['Diagnóstico', result.summaryReason, ''],
  ];

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 36 }, { wch: 24 }, { wch: 28 }];
  for (let r = 10; r <= 15; r++) {
    for (const col of ['B', 'C']) {
      const ref = `${col}${r}`;
      if (ws[ref] && typeof ws[ref].v === 'number') {
        ws[ref].t = 'n';
        ws[ref].z = 'R$ #,##0.00;[Red]-R$ #,##0.00';
      }
    }
  }
  XLSX.utils.book_append_sheet(wb, ws, 'Simples Hibrido');

  XLSX.writeFile(wb, `Utilia_Simples_Hibrido_Reforma_${todayTag()}.xlsx`);
}

export async function exportReformaToPdf(
  params:
    | { mode: 'transicao'; result: ReformaTransitionResult; meta: TransitionExportMeta }
    | { mode: 'simples-hibrido'; result: SimplesHibridoResult; meta: SimplesExportMeta },
): Promise<void> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const slate900 = rgb(0.06, 0.09, 0.16);
  const slate600 = rgb(0.28, 0.33, 0.41);
  const slate200 = rgb(0.88, 0.91, 0.94);
  const emerald700 = rgb(0.02, 0.47, 0.34);
  const white = rgb(1, 1, 1);

  // Header escuro
  page.drawRectangle({ x: 0, y: 762, width: 595.28, height: 80, color: slate900 });
  page.drawText('UTILIA  |  RELATORIO DE SIMULACAO — REFORMA TRIBUTARIA 2027', {
    x: 36,
    y: 806,
    size: 13,
    font: fontBold,
    color: white,
  });
  page.drawText(
    sanitizePdfText(
      `Gerado em ${new Date().toLocaleDateString('pt-BR')} • Base: Cartilha RFB (18/12/2026) e LC 214/2025 • useutilia.com.br`,
    ),
    { x: 36, y: 784, size: 8.5, font: fontRegular, color: rgb(0.8, 0.85, 0.9) },
  );

  let y = 738;

  const drawSectionTitle = (title: string) => {
    page.drawText(sanitizePdfText(title), { x: 36, y, size: 11, font: fontBold, color: slate900 });
    y -= 6;
    page.drawLine({
      start: { x: 36, y },
      end: { x: 559, y },
      thickness: 0.7,
      color: slate200,
    });
    y -= 16;
  };

  const drawKeyVal = (label: string, val: string, boldVal = false) => {
    page.drawText(sanitizePdfText(label), { x: 36, y, size: 9.5, font: fontRegular, color: slate600 });
    page.drawText(sanitizePdfText(val), {
      x: 310,
      y,
      size: 9.5,
      font: boldVal ? fontBold : fontRegular,
      color: boldVal ? emerald700 : slate900,
    });
    y -= 15;
  };

  if (params.mode === 'transicao') {
    const { result, meta } = params;
    drawSectionTitle('1. Parametros da Operacao');
    drawKeyVal('Faturamento bruto mensal:', formatBRL(result.monthlyRevenue));
    drawKeyVal('Compras com credito integral / mes:', formatBRL(result.creditablePurchases));
    drawKeyVal('Regime tributario atual:', CURRENT_REGIME_LABELS[meta.regime]);
    drawKeyVal('Enquadramento setorial (LC 214/2025):', SECTOR_REDUCTION_SHORT[meta.sectorReduction]);
    drawKeyVal(
      'Aliquotas simuladas:',
      `CBS ref. ${formatPercentBR(meta.cbsRefRate, 2)} (2027: ${formatPercentBR(result.cbs2027Rate, 2)}) | IBS est. ${formatPercentBR(meta.ibsRefRate, 2)}`,
    );

    y -= 6;
    drawSectionTitle('2. Resumo Comparativo Mensal');
    drawKeyVal(
      'Carga atual (2026):',
      `${formatBRL(result.currentMonthlyTax)} (${formatPercentBR(result.currentEffectiveRate, 2)})`,
    );
    drawKeyVal(
      'Virada 2027 (CBS + IBS 0,1% + Legado):',
      `${formatBRL(result.tax2027Monthly)} (${result.diff2027Monthly >= 0 ? '+' : ''}${formatBRL(result.diff2027Monthly)}/mes)`,
      true,
    );
    drawKeyVal(
      'Sistema Pleno 2033 (estimativa):',
      `${formatBRL(result.tax2033Monthly)} (${result.diff2033Monthly >= 0 ? '+' : ''}${formatBRL(result.diff2033Monthly)}/mes)`,
      true,
    );
    drawKeyVal(
      'Retencao estimada Split Payment:',
      `2027: ${formatBRL(result.splitPayment2027)}/mes | 2033: ${formatBRL(result.splitPayment2033)}/mes`,
    );
    if (result.creditSurplus2027 > 0 || result.creditSurplus2033 > 0) {
      drawKeyVal(
        'Saldo credor acumulado:',
        `2027: ${formatBRL(result.creditSurplus2027)}/mes | 2033: ${formatBRL(result.creditSurplus2033)}/mes`,
        true,
      );
    }

    y -= 8;
    drawSectionTitle('3. Cronograma Financeiro Ano a Ano (2026 -> 2033)');
    // Cabeçalho da tabela
    const cols = [36, 86, 178, 266, 354, 456];
    const headers = ['Ano', 'Legado', 'CBS', 'IBS', 'Total/mes', 'Vs. Atual'];
    headers.forEach((h, idx) => {
      page.drawText(h, { x: cols[idx], y, size: 8.5, font: fontBold, color: slate900 });
    });
    y -= 14;

    for (const row of result.timeline) {
      const vals = [
        String(row.year),
        formatBRL(row.legacyTax),
        formatBRL(row.cbsTax),
        formatBRL(row.ibsTax),
        formatBRL(row.totalTax),
        `${row.diffVsCurrent >= 0 ? '+' : ''}${formatBRL(row.diffVsCurrent)}`,
      ];
      vals.forEach((v, idx) => {
        page.drawText(sanitizePdfText(v), {
          x: cols[idx],
          y,
          size: 8.5,
          font: idx === 0 || idx === 4 ? fontBold : fontRegular,
          color: slate900,
        });
      });
      y -= 15;
    }
  } else {
    const { result, meta } = params;
    drawSectionTitle('1. Parametros — Simples Nacional Hibrido');
    drawKeyVal('Faturamento mensal base:', formatBRL(result.monthlyRevenue));
    drawKeyVal('Anexo do Simples:', SIMPLES_ANEXO_LABELS[meta.anexo]);
    drawKeyVal('Perfil de clientes:', meta.clientType.toUpperCase());
    drawKeyVal(
      'Politica de preco:',
      meta.pricingMode === 'manter-margem'
        ? 'Preservar margem liquida (repassa IVA por fora)'
        : 'Manter preco bruto na nota',
    );
    drawKeyVal('Enquadramento setorial:', SECTOR_REDUCTION_SHORT[meta.sectorReduction]);

    y -= 6;
    drawSectionTitle('2. Comparativo: Por Dentro (DAS) x Hibrido (Por Fora)');
    drawKeyVal(
      'Valor bruto da nota:',
      `Por Dentro ${formatBRL(result.monthlyRevenue)} | Hibrido ${formatBRL(result.hibridoInvoicePrice)}`,
    );
    drawKeyVal(
      'Tributo total da empresa / mes:',
      `Por Dentro ${formatBRL(result.porDentroDasTotal)} | Hibrido ${formatBRL(result.hibridoTotalCompanyTax)}`,
    );
    drawKeyVal(
      'Liquido da empresa / mes:',
      `Por Dentro ${formatBRL(result.porDentroCompanyNet)} | Hibrido ${formatBRL(result.hibridoCompanyNet)}`,
      true,
    );
    drawKeyVal(
      'Credito transferido ao cliente B2B:',
      `Por Dentro ${formatBRL(result.porDentroClientCredit)} | Hibrido ${formatBRL(result.hibridoClientCredit)}`,
    );
    drawKeyVal(
      'Custo liquido real para cliente B2B:',
      `Por Dentro ${formatBRL(result.porDentroNetPriceForB2B)} | Hibrido ${formatBRL(result.hibridoNetPriceForB2B)}`,
      true,
    );
    drawKeyVal(
      'Economia liquida do cliente B2B:',
      `${result.b2bClientSavingsWithHibrido >= 0 ? '+' : ''}${formatBRL(result.b2bClientSavingsWithHibrido)}/mes`,
      true,
    );
  }

  // Rodapé de transparência
  page.drawLine({ start: { x: 36, y: 66 }, end: { x: 559, y: 66 }, thickness: 0.6, color: slate200 });
  page.drawText(
    'Simulacao educativa gerada 100% localmente no navegador (zero upload) em https://useutilia.com.br/ferramentas/reforma-tributaria',
    { x: 36, y: 50, size: 7.5, font: fontRegular, color: slate600 },
  );
  page.drawText(
    'Valide enquadramentos NCM/NBS, aproveitamento de creditos e planejamento tributario com um contador.',
    { x: 36, y: 38, size: 7.5, font: fontRegular, color: slate600 },
  );

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download =
    params.mode === 'transicao'
      ? `Utilia_Reforma_Tributaria_2027_${todayTag()}.pdf`
      : `Utilia_Simples_Hibrido_Reforma_${todayTag()}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
