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
import {
  buildXlsxBuffer,
  downloadXlsxBuffer,
  objectsToXlsxSheet,
  XlsxSheetSpec,
} from '../xlsxWriter';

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
  const summarySheet: XlsxSheetSpec = {
    name: 'Resumo',
    columns: [44, 36],
    rows: [
      [{ value: 'Relatório de Simulação — Reforma Tributária 2027–2033 (Utilia)', bold: true }, ''],
      ['Gerado em', new Date().toLocaleDateString('pt-BR')],
      ['Fonte base', 'Cartilha RFB (18/12/2026) e LC nº 214/2025'],
      [],
      [{ value: 'Parâmetros da Simulação', bold: true }, { value: 'Valor', bold: true }],
      ['Faturamento Bruto Mensal', { value: result.monthlyRevenue, format: 'currency' }],
      ['Compras com Crédito / mês', { value: result.creditablePurchases, format: 'currency' }],
      ['Regime Atual', CURRENT_REGIME_LABELS[meta.regime]],
      [`Alíquota Atual (${meta.subnationalLabel})`, `${formatPercentBR(meta.subnationalRate, 2)}`],
      ['Enquadramento Setorial', SECTOR_REDUCTION_SHORT[meta.sectorReduction]],
      ['CBS de referência (2027 = -0,1 p.p.)', `${formatPercentBR(meta.cbsRefRate, 2)}`],
      ['IBS pleno 2033 (estimativa editável)', `${formatPercentBR(meta.ibsRefRate, 2)}`],
      [],
      [{ value: 'Resumo Financeiro Mensal', bold: true }, { value: 'Valor (R$)', bold: true }],
      ['Carga Atual Estimada (2026)', { value: result.currentMonthlyTax, format: 'currency' }],
      ['Virada 2027 (CBS + IBS 0,1% + Legado)', { value: result.tax2027Monthly, format: 'currency' }],
      ['Diferença Mensal em 2027 vs Atual', { value: result.diff2027Monthly, format: 'currency' }],
      ['Sistema Pleno 2033 (Estimado)', { value: result.tax2033Monthly, format: 'currency' }],
      ['Diferença Mensal em 2033 vs Atual', { value: result.diff2033Monthly, format: 'currency' }],
      ['Retenção Estimada Split Payment (2027)', { value: result.splitPayment2027, format: 'currency' }],
      ['Retenção Estimada Split Payment (2033)', { value: result.splitPayment2033, format: 'currency' }],
      ['Saldo Credor Excedente (2027 — não é caixa)', { value: result.creditSurplus2027, format: 'currency' }],
      ['Saldo Credor Excedente (2033 — não é caixa)', { value: result.creditSurplus2033, format: 'currency' }],
    ],
  };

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

  const timelineSheet = objectsToXlsxSheet('Cronograma 2026-2033', timelineRows, {
    columns: [8, 44, 24, 16, 16, 20, 18, 16, 18],
    columnFormats: {
      'Legado (PIS/COFINS + ICMS/ISS)': 'currency',
      'CBS (Federal)': 'currency',
      'IBS (Est./Mun.)': 'currency',
      'Total Tributos / mês': 'currency',
      'Saldo Credor / mês': 'currency',
      'Carga Efetiva (%)': 'percent',
      'Diferença vs Atual': 'currency',
    },
  });

  const buffer = buildXlsxBuffer([summarySheet, timelineSheet]);
  downloadXlsxBuffer(buffer, `Utilia_Reforma_Tributaria_2027_${todayTag()}.xlsx`);
}

export async function exportSimplesToExcel(
  result: SimplesHibridoResult,
  meta: SimplesExportMeta,
): Promise<void> {
  const isB2C = meta.clientType === 'b2c';
  const metricRows: XlsxSheetSpec['rows'] = [
    [
      isB2C ? 'Preço Final ao Consumidor / mês' : 'Valor Bruto da Nota / mês',
      { value: result.porDentroFinalPriceForCustomer, format: 'currency' },
      { value: result.hibridoFinalPriceForCustomer, format: 'currency' },
    ],
    [
      'Tributo Total da Empresa / mês',
      { value: result.porDentroTotalTax, format: 'currency' },
      { value: result.hibridoTotalCompanyTax, format: 'currency' },
    ],
    [
      'Líquido da Empresa / mês',
      { value: result.porDentroCompanyNet, format: 'currency' },
      { value: result.hibridoCompanyNet, format: 'currency' },
    ],
  ];

  if (isB2C) {
    metricRows.push(
      [
        'Carga Tributária Efetiva (%)',
        { value: result.porDentroEffectiveBurdenPercent, format: 'percent' },
        { value: result.hibridoEffectiveBurdenPercent, format: 'percent' },
      ],
      [
        'Margem Líquida da Empresa (%)',
        { value: result.porDentroCompanyMarginPercent, format: 'percent' },
        { value: result.hibridoCompanyMarginPercent, format: 'percent' },
      ],
    );
  } else {
    metricRows.push(
      [
        'Crédito Transferido ao Cliente B2B',
        { value: result.porDentroClientCredit, format: 'currency' },
        { value: result.hibridoClientCredit, format: 'currency' },
      ],
      [
        'Custo Líquido Real p/ Cliente B2B',
        { value: result.porDentroNetPriceForB2B, format: 'currency' },
        { value: result.hibridoNetPriceForB2B, format: 'currency' },
      ],
    );
  }

  metricRows.push([
    'Saldo Credor Excedente (não é caixa imediato)',
    { value: 0, format: 'currency' },
    { value: result.hibridoCreditSurplus, format: 'currency' },
  ]);

  const sheet: XlsxSheetSpec = {
    name: 'Simples Hibrido',
    columns: [40, 24, 28],
    rows: [
      [{ value: 'Relatório Simples Nacional Híbrido — Reforma Tributária (Utilia)', bold: true }, ''],
      ['Gerado em', new Date().toLocaleDateString('pt-BR')],
      ['Status da Simulação', result.simulationStatusLabel],
      ['Período de Apuração (PA)', `${result.paLabel} (Tabela ${result.simplesPeriod})`],
      [
        'RBT12 (faixa DAS)',
        `${formatBRL(result.rbt12)} (${result.rbt12Mode === 'manual' ? 'Manual efetivo' : 'Estimado 12× mensal'})`,
      ],
      ['Janela legal da RBT12', result.rbt12WindowLabel],
      [
        'RBA (ano-calendário — sublimite/teto)',
        `${formatBRL(result.rba)} (${result.rbaIsEstimated ? 'Estimada' : 'Manual efetiva'})`,
      ],
      [
        'RBAA (ano-calendário anterior)',
        result.rbaa !== null ? formatBRL(result.rbaa) : 'Não informada',
      ],
      [
        'Limites aplicáveis (Sublimite / Geral)',
        `${formatBRL(result.effectiveSublimit)} / ${formatBRL(result.effectiveGeneralCeiling)}${result.isOpeningYear ? ` (proporcional: ${result.activeMonthsInYear} meses)` : ''}`,
      ],
      [
        'Horizonte Analisado',
        result.analysisHorizon === 'ano-corrente'
          ? `${result.paLabel} (ano-calendário em curso)`
          : `Ano-calendário seguinte (a partir de 01/01/${result.paYear + 1})`,
      ],
      ['Anexo', SIMPLES_ANEXO_LABELS[meta.anexo]],
      ['Perfil de Clientes', isB2C ? 'B2C (Consumidor Final)' : 'B2B (Empresas)'],
      [
        'Política de Preço',
        meta.pricingMode === 'manter-margem'
          ? 'Preservar margem líquida (repassa IVA por fora)'
          : 'Manter preço bruto na nota',
      ],
      ['Enquadramento Setorial', SECTOR_REDUCTION_SHORT[meta.sectorReduction]],
      [
        'Alíquotas Ref. (CBS / IBS)',
        `${formatPercentBR(meta.cbsRefRate, 2)} / ${formatPercentBR(meta.ibsRefRate, 2)}`,
      ],
      [],
      [
        { value: 'Indicador', bold: true },
        { value: 'Por Dentro (DAS)', bold: true },
        { value: 'Simples Híbrido (Por Fora)', bold: true },
      ],
      ...metricRows,
      [],
      ['Diagnóstico', result.summaryReason, ''],
    ],
  };

  const buffer = buildXlsxBuffer([sheet]);
  downloadXlsxBuffer(buffer, `Utilia_Simples_Hibrido_Reforma_${todayTag()}.xlsx`);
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
    drawKeyVal('Status da simulacao:', result.simulationStatusLabel, !result.isConclusive);
    drawKeyVal('Periodo de apuracao (PA):', `${result.paLabel} (Tabela ${result.simplesPeriod})`);
    drawKeyVal('Faturamento mensal base:', formatBRL(result.monthlyRevenue));
    drawKeyVal(
      'RBT12 / RBA / RBAA:',
      `RBT12 ${formatBRL(result.rbt12)} | RBA ${formatBRL(result.rba)}${result.rbaa !== null ? ` | RBAA ${formatBRL(result.rbaa)}` : ''}`,
    );
    drawKeyVal(
      'Limites aplicaveis:',
      `Sublimite ${formatBRL(result.effectiveSublimit)} | Geral ${formatBRL(result.effectiveGeneralCeiling)}${result.isOpeningYear ? ` (${result.activeMonthsInYear}m)` : ''}`,
    );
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
      `Por Dentro ${formatBRL(result.porDentroTotalTax)} | Hibrido ${formatBRL(result.hibridoTotalCompanyTax)}`,
    );
    drawKeyVal(
      'Liquido da empresa / mes:',
      `Por Dentro ${formatBRL(result.porDentroCompanyNet)} | Hibrido ${formatBRL(result.hibridoCompanyNet)}`,
      true,
    );
    if (meta.clientType === 'b2c') {
      drawKeyVal(
        'Carga tributaria efetiva:',
        `Por Dentro ${formatPercentBR(result.porDentroEffectiveBurdenPercent, 2)} | Hibrido ${formatPercentBR(result.hibridoEffectiveBurdenPercent, 2)}`,
      );
      drawKeyVal(
        'Impacto no preco final ao consumidor (B2C):',
        `${result.b2cFinalPriceDiffWithHibrido >= 0 ? '+' : ''}${formatBRL(result.b2cFinalPriceDiffWithHibrido)}/mes`,
        true,
      );
    } else {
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
