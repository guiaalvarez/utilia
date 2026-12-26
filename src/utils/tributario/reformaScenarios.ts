import { formatBRL, formatPercentBR } from '../extrato/cleaner';
import {
  buildXlsxBuffer,
  downloadXlsxBuffer,
  objectsToXlsxSheet,
} from '../xlsxWriter';
import {
  calculateReformaTransition,
  calculateSimplesHibrido,
  CURRENT_REGIME_SHORT,
  CurrentTaxRegime,
  ReformaTransitionInput,
  ReformaTransitionResult,
  SectorReduction,
} from './reformaTributaria';

export interface SavedReformaScenario {
  id: string;
  clientName: string;
  cnaeCode?: string;
  regime: CurrentTaxRegime;
  sectorReduction: SectorReduction;
  monthlyRevenue: number;
  creditablePurchases: number;
  currentMonthlyTax: number;
  tax2027Monthly: number;
  tax2033Monthly: number;
  diff2027Monthly: number;
  diff2033Monthly: number;
  splitPayment2027: number;
  savedAt: string;
}

export interface RegimeComparisonRow {
  regimeLabel: string;
  currentMonthly: number;
  tax2027Monthly: number;
  tax2033Monthly: number;
  effective2033: number;
  note: string;
}

export interface MarginSensitivityRow {
  label: string;
  purchaseRatioPercent: number;
  purchasesAmount: number;
  tax2027Monthly: number;
  tax2033Monthly: number;
  diff2033VsCurrent: number;
}

export const REFORMA_SCENARIOS_KEY = 'utilia_reforma_scenarios_v1';

export function loadSavedReformaScenarios(): SavedReformaScenario[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REFORMA_SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedReformaScenario =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.clientName === 'string',
    );
  } catch {
    return [];
  }
}

export function persistSavedReformaScenarios(list: SavedReformaScenario[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (list.length === 0) {
      window.localStorage.removeItem(REFORMA_SCENARIOS_KEY);
    } else {
      window.localStorage.setItem(REFORMA_SCENARIOS_KEY, JSON.stringify(list));
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function buildSavedScenario(
  clientName: string,
  input: ReformaTransitionInput,
  result: ReformaTransitionResult,
  cnaeCode?: string,
): SavedReformaScenario {
  return {
    id: `sc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    clientName: clientName.trim() || 'Cenário sem nome',
    cnaeCode,
    regime: input.currentRegime,
    sectorReduction: input.sectorReduction,
    monthlyRevenue: result.monthlyRevenue,
    creditablePurchases: result.creditablePurchases,
    currentMonthlyTax: result.currentMonthlyTax,
    tax2027Monthly: result.tax2027Monthly,
    tax2033Monthly: result.tax2033Monthly,
    diff2027Monthly: result.diff2027Monthly,
    diff2033Monthly: result.diff2033Monthly,
    splitPayment2027: result.splitPayment2027,
    savedAt: new Date().toLocaleDateString('pt-BR'),
  };
}

/**
 * Compara o mesmo faturamento e compras entre Lucro Presumido, Lucro Real e Simples Nacional (Por Dentro).
 */
export function compareRegimesForReforma(input: ReformaTransitionInput): RegimeComparisonRow[] {
  const isComercio = input.currentRegime.endsWith('comercio');
  const presRegime: CurrentTaxRegime = isComercio ? 'presumido-comercio' : 'presumido-servicos';
  const realRegime: CurrentTaxRegime = isComercio ? 'lucro-real-comercio' : 'lucro-real-servicos';

  const pres = calculateReformaTransition({ ...input, currentRegime: presRegime });
  const real = calculateReformaTransition({ ...input, currentRegime: realRegime });
  const simplesCurrentYear = calculateSimplesHibrido({
    monthlyRevenue: input.monthlyRevenue,
    anexo: isComercio ? 'anexo1' : 'anexo3',
    creditablePurchases: input.creditablePurchases,
    clientType: 'b2b',
    sectorReduction: input.sectorReduction,
    purchaseCreditProfile: input.purchaseCreditProfile,
    analysisHorizon: 'ano-corrente',
    externalSubnationalRate: input.currentSubnationalRate,
    cbsRefRate: input.cbsRefRate,
    ibsRefRate: input.ibsRefRate,
  });
  const simplesNextYear = calculateSimplesHibrido({
    monthlyRevenue: input.monthlyRevenue,
    anexo: isComercio ? 'anexo1' : 'anexo3',
    creditablePurchases: input.creditablePurchases,
    clientType: 'b2b',
    sectorReduction: input.sectorReduction,
    purchaseCreditProfile: input.purchaseCreditProfile,
    analysisHorizon: 'ano-seguinte',
    externalSubnationalRate: input.currentSubnationalRate,
    cbsRefRate: input.cbsRefRate,
    ibsRefRate: input.ibsRefRate,
  });

  const withinSimplesCeiling = !simplesCurrentYear.simplesCeilingExceeded;

  return [
    {
      regimeLabel: CURRENT_REGIME_SHORT[presRegime],
      currentMonthly: pres.currentMonthlyTax,
      tax2027Monthly: pres.tax2027Monthly,
      tax2033Monthly: pres.tax2033Monthly,
      effective2033: pres.effectiveRate2033,
      note: 'Tributos sobre consumo (PIS/COFINS + ISS/ICMS → CBS/IBS).',
    },
    {
      regimeLabel: CURRENT_REGIME_SHORT[realRegime],
      currentMonthly: real.currentMonthlyTax,
      tax2027Monthly: real.tax2027Monthly,
      tax2033Monthly: real.tax2033Monthly,
      effective2033: real.effectiveRate2033,
      note: 'Já aproveita créditos de PIS/COFINS hoje; transição tende a ser mais suave.',
    },
    {
      regimeLabel: isComercio ? 'Simples Nacional (Anexo I)' : 'Simples Nacional (Anexo III)',
      currentMonthly: simplesCurrentYear.porDentroTotalTax,
      tax2027Monthly: simplesNextYear.porDentroTotalTax,
      tax2033Monthly: simplesNextYear.porDentroTotalTax,
      effective2033: simplesNextYear.porDentroEffectiveBurdenPercent,
      note: !withinSimplesCeiling
        ? simplesCurrentYear.simplesImmediateExclusion
          ? 'Não aplicável: excede R$ 5,76M (exclusão já no mês subsequente — Art. 3º, §9º LC 123/2006).'
          : 'Excede o teto de R$ 4,8M (exclusão a partir de 1º/jan do ano seguinte — Art. 3º, §9º-A LC 123/2006).'
        : simplesNextYear.externalSubnationalAppliesNow
          ? `Inclui ${isComercio ? 'ICMS' : 'ISS'} externo fora do DAS após sublimite de R$ 3,6M (Art. 20, §1º-A LC 123/2006).`
          : 'DAS unificado (inclui IRPJ/CSLL/CPP); transfere crédito reduzido no B2B.',
    },
  ];
}

/**
 * Sensibilidade da carga tributária conforme a proporção de compras com crédito sobre o faturamento.
 * Nunca distorce ou trunca o cenário atual quando compras >= faturamento (saldo credor) e mantém
 * as linhas estritamente ordenadas em ordem crescente de compras/faturamento.
 */
export function buildMarginSensitivity(input: ReformaTransitionInput): MarginSensitivityRow[] {
  if (input.monthlyRevenue <= 0) return [];
  const actualRatio = Math.max(0, input.creditablePurchases / input.monthlyRevenue);
  const lowRatio = Math.max(0.05, actualRatio - 0.15);
  const highRatio = actualRatio + 0.15;

  const isAtOrAbove100 = actualRatio >= 1;
  const formatDeltaPp = (ratio: number): string => {
    const delta = Math.round((ratio - actualRatio) * 1000) / 10;
    const formatted = Math.abs(delta).toFixed(delta % 1 === 0 ? 0 : 1).replace('.', ',');
    return `${delta >= 0 ? '+' : '−'}${formatted} p.p.`;
  };

  const lowDelta = Math.round((lowRatio - actualRatio) * 1000) / 10;
  const lowLabel =
    lowDelta === 0
      ? 'Cenário atual informado'
      : lowDelta < 0
        ? isAtOrAbove100
          ? `Menos compras (${formatDeltaPp(lowRatio)})`
          : `Margem maior (${formatDeltaPp(lowRatio)} em compras c/ crédito)`
        : `Piso mínimo de compras (${formatDeltaPp(lowRatio)} acima do atual)`;

  const highLabel = isAtOrAbove100
    ? `Mais compras (${formatDeltaPp(highRatio)} — teto de 100% atingido)`
    : `Margem menor (${formatDeltaPp(highRatio)} em compras c/ crédito)`;

  const rawScenarios = [
    {
      label: lowLabel,
      ratio: lowRatio,
      isCurrent: false,
    },
    {
      label:
        actualRatio > 1
          ? 'Cenário atual (compras superam faturamento — saldo credor)'
          : actualRatio === 1
            ? 'Cenário atual (teto de 100% — CBS/IBS líquidos zerados)'
            : 'Cenário atual informado',
      ratio: actualRatio,
      isCurrent: true,
    },
    {
      label: highLabel,
      ratio: highRatio,
      isCurrent: false,
    },
  ];

  // Remove duplicados caso actualRatio === 0.05 e ordena crescentemente por ratio
  const seen = new Set<number>();
  const uniqueSorted = rawScenarios
    .sort((a, b) => a.ratio - b.ratio || Number(a.isCurrent) - Number(b.isCurrent))
    .filter((s) => {
      const key = Math.round(s.ratio * 1000);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  return uniqueSorted.map((r) => {
    const purchases = r.isCurrent
      ? Math.round(input.creditablePurchases * 100) / 100
      : Math.round(input.monthlyRevenue * r.ratio * 100) / 100;
    const res = calculateReformaTransition({ ...input, creditablePurchases: purchases });
    return {
      label: r.label,
      purchaseRatioPercent: Math.round(r.ratio * 1000) / 10,
      purchasesAmount: purchases,
      tax2027Monthly: res.tax2027Monthly,
      tax2033Monthly: res.tax2033Monthly,
      diff2033VsCurrent: res.diff2033Monthly,
    };
  });
}

export async function exportMultiScenariosToExcel(
  scenarios: SavedReformaScenario[],
): Promise<void> {
  const rows = scenarios.map((s) => ({
    'Cliente / Cenário': s.clientName,
    CNAE: s.cnaeCode || '—',
    Regime: CURRENT_REGIME_SHORT[s.regime],
    'Faturamento / mês': s.monthlyRevenue,
    'Compras c/ Crédito': s.creditablePurchases,
    'Carga Atual (2026)': s.currentMonthlyTax,
    'Virada 2027': s.tax2027Monthly,
    'Diferença 2027': s.diff2027Monthly,
    'Pleno 2033 (est.)': s.tax2033Monthly,
    'Diferença 2033': s.diff2033Monthly,
    'Split Payment 2027': s.splitPayment2027,
    'Salvo em': s.savedAt,
  }));

  const sheet = objectsToXlsxSheet('Comparativo Clientes', rows, {
    columns: [28, 11, 26, 18, 18, 18, 16, 16, 16, 16, 18, 12],
    columnFormats: {
      'Faturamento / mês': 'currency',
      'Compras c/ Crédito': 'currency',
      'Carga Atual (2026)': 'currency',
      'Virada 2027': 'currency',
      'Diferença 2027': 'currency',
      'Pleno 2033 (est.)': 'currency',
      'Diferença 2033': 'currency',
      'Split Payment 2027': 'currency',
    },
  });

  const buffer = buildXlsxBuffer([sheet]);
  const d = new Date().toISOString().slice(0, 10);
  downloadXlsxBuffer(buffer, `Utilia_Reforma_Comparativo_Clientes_${d}.xlsx`);
}

export async function exportMultiScenariosToPdf(
  scenarios: SavedReformaScenario[],
): Promise<void> {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const page = doc.addPage([841.89, 595.28]); // A4 Landscape for side-by-side client table
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  const slate900 = rgb(0.06, 0.09, 0.16);
  const slate600 = rgb(0.3, 0.36, 0.44);
  const emerald700 = rgb(0.02, 0.47, 0.34);

  const clean = (t: string) =>
    t
      .replace(/[—–−]/g, '-')
      .replace(/→/g, '->')
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');

  page.drawRectangle({ x: 0, y: 525, width: 841.89, height: 70, color: slate900 });
  page.drawText('UTILIA  |  COMPARATIVO DE CLIENTES — REFORMA TRIBUTARIA 2027-2033', {
    x: 34,
    y: 562,
    size: 13,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText(
    clean(`Gerado em ${new Date().toLocaleDateString('pt-BR')} - ${scenarios.length} cenarios comparados - useutilia.com.br`),
    { x: 34, y: 542, size: 9, font: fontReg, color: rgb(0.8, 0.85, 0.9) },
  );

  let y = 495;
  const cols = [34, 188, 308, 392, 476, 560, 646, 738];
  const headers = ['Cliente / Cenario', 'Regime', 'Faturamento', 'Atual 2026', 'Virada 2027', 'Pleno 2033', 'Dif. 2033', 'Carga 2033'];
  headers.forEach((h, i) => {
    page.drawText(h, { x: cols[i], y, size: 8.5, font: fontBold, color: slate900 });
  });
  y -= 10;
  page.drawLine({ start: { x: 34, y }, end: { x: 808, y }, thickness: 0.8, color: rgb(0.82, 0.85, 0.89) });
  y -= 16;

  for (const s of scenarios.slice(0, 22)) {
    const eff2033 = s.monthlyRevenue > 0 ? (s.tax2033Monthly / s.monthlyRevenue) * 100 : 0;
    const vals = [
      s.clientName.slice(0, 26),
      CURRENT_REGIME_SHORT[s.regime].slice(0, 20),
      formatBRL(s.monthlyRevenue),
      formatBRL(s.currentMonthlyTax),
      formatBRL(s.tax2027Monthly),
      formatBRL(s.tax2033Monthly),
      `${s.diff2033Monthly >= 0 ? '+' : ''}${formatBRL(s.diff2033Monthly)}`,
      formatPercentBR(eff2033, 1),
    ];
    vals.forEach((v, i) => {
      page.drawText(clean(v), {
        x: cols[i],
        y,
        size: 8.5,
        font: i === 0 || i === 5 ? fontBold : fontReg,
        color: i === 6 && s.diff2033Monthly < 0 ? emerald700 : slate900,
      });
    });
    y -= 18;
  }

  page.drawText('Relatorio educativo gerado localmente no navegador em https://useutilia.com.br/ferramentas/reforma-tributaria', {
    x: 34,
    y: 30,
    size: 8,
    font: fontReg,
    color: slate600,
  });

  const bytes = await doc.save();
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Utilia_Reforma_Comparativo_Clientes_${new Date().toISOString().slice(0, 10)}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
