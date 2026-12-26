import {
  AlertTriangle,
  ArrowRightLeft,
  BookmarkPlus,
  Building2,
  CalendarClock,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Info,
  Landmark,
  Scale,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import {
  CurrencyInput,
  MAX_CURRENCY_VALUE,
  parseMoneyInput,
} from '../components/common/CurrencyInput';
import { PageToc, SectionAnchorButton } from '../components/common/PageToc';
import { RelatedTools } from '../components/common/RelatedTools';
import { StickyResultBar } from '../components/common/StickyResultBar';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { ReformaChecklist } from '../components/reforma/ReformaChecklist';
import { TransitionChart } from '../components/reforma/TransitionChart';
import { CnaeProfile, REFORMA_CNAE_PROFILES } from '../data/reformaCnaes';
import { TOOL_GUIDES } from '../data/toolGuides';
import { getToolById } from '../data/tools';
import { useCalculationTracker } from '../hooks/useCalculationTracker';
import { usePageMeta } from '../hooks/usePageMeta';
import { trackExportDownload } from '../utils/analytics';
import { copyToClipboard } from '../utils/clipboard';
import { formatBRL, formatPercentBR } from '../utils/extrato/cleaner';
import { formatCompactBRL } from '../utils/formatCompactCurrency';
import {
  exportReformaToPdf,
  exportSimplesToExcel,
  exportTransitionToExcel,
} from '../utils/tributario/reformaExporter';
import {
  buildMarginSensitivity,
  buildSavedScenario,
  compareRegimesForReforma,
  exportMultiScenariosToExcel,
  exportMultiScenariosToPdf,
  loadSavedReformaScenarios,
  persistSavedReformaScenarios,
  SavedReformaScenario,
} from '../utils/tributario/reformaScenarios';
import {
  CURRENT_REGIME_LABELS,
  CURRENT_REGIME_SHORT,
  CurrentTaxRegime,
  PurchaseCreditProfile,
  SECTOR_REDUCTION_HELP,
  SECTOR_REDUCTION_SHORT,
  SIMPLES_ANEXO_LABELS,
  SIMPLES_LEGAL_REFERENCES,
  SectorReduction,
  SimplesAnalysisHorizon,
  SimplesAnexoReforma,
  SimplesPricingMode,
  SimplesRbt12Mode,
  SimplesTablePeriod,
  calculateReformaTransition,
  calculateSimplesHibrido,
} from '../utils/tributario/reformaTributaria';

type ReformaMode = 'transicao' | 'simples-hibrido';

interface ProfilePreset {
  id: string;
  label: string;
  tag: string;
  mode: ReformaMode;
  revenue: string;
  purchases: string;
  regime?: CurrentTaxRegime;
  subRate?: string;
  sector: SectorReduction;
  anexo?: SimplesAnexoReforma;
  clientType?: 'b2b' | 'b2c';
  pricingMode?: SimplesPricingMode;
}

const PROFILE_PRESETS: ProfilePreset[] = [
  {
    id: 'servicos-b2b',
    label: 'Prestador de Serviços B2B',
    tag: 'Presumido • ISS 5%',
    mode: 'transicao',
    revenue: '50000,00',
    purchases: '10000,00',
    regime: 'presumido-servicos',
    subRate: '5',
    sector: 'padrao',
  },
  {
    id: 'comercio-varejo',
    label: 'Comércio Varejista',
    tag: 'Presumido • ICMS 18%',
    mode: 'transicao',
    revenue: '120000,00',
    purchases: '75000,00',
    regime: 'presumido-comercio',
    subRate: '18',
    sector: 'padrao',
  },
  {
    id: 'simples-anexo3',
    label: 'Simples Anexo III (B2B)',
    tag: 'Por Dentro × Híbrido',
    mode: 'simples-hibrido',
    revenue: '30000,00',
    purchases: '8000,00',
    anexo: 'anexo3',
    clientType: 'b2b',
    pricingMode: 'manter-margem',
    sector: 'padrao',
  },
  {
    id: 'saude-educacao',
    label: 'Saúde / Educação (–60%)',
    tag: 'Redução de 60%',
    mode: 'transicao',
    revenue: '60000,00',
    purchases: '12000,00',
    regime: 'presumido-servicos',
    subRate: '5',
    sector: 'reducao-60',
  },
  {
    id: 'profissao-reg',
    label: 'Profissão Regulamentada (–30%)',
    tag: 'Profissões liberais',
    mode: 'transicao',
    revenue: '35000,00',
    purchases: '6000,00',
    regime: 'presumido-servicos',
    subRate: '5',
    sector: 'reducao-30',
  },
];

const REFORMA_META = getToolById('reforma-tributaria');
const REFORMA_FAQ: FaqEntry[] = REFORMA_META.faq;

function parseRate(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  if (!cleaned) return null;
  const n = Number.parseFloat(cleaned);
  if (!Number.isFinite(n)) return null;
  return n;
}

function sanitizeRateInput(raw: string): string {
  const hasLeadingMinus = raw.trimStart().startsWith('-');
  const digits = raw.replace(/[^\d.,]/g, '');
  return hasLeadingMinus ? `-${digits}` : digits;
}

export function ReformaTributariaPage() {
  usePageMeta({
    title: REFORMA_META.seoTitle,
    description: REFORMA_META.seoDescription,
    canonicalPath: REFORMA_META.path,
  });

  const resultCardRef = useRef<HTMLDivElement>(null);
  const multiclienteRef = useRef<HTMLElement>(null);
  const scenarioNameInputRef = useRef<HTMLInputElement>(null);
  const extSubRateInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<ReformaMode>('transicao');

  // Parâmetros compartilhados (Cartilha RFB 18/12/2026: CBS ref. 10,5% -> 10,4% em 2027-2028; IBS est. 16,0% -> 26,5% em 2033)
  const [cbsRefStr, setCbsRefStr] = useState('10,5');
  const [ibsRefStr, setIbsRefStr] = useState('16,0');
  const [sectorReduction, setSectorReduction] = useState<SectorReduction>('padrao');
  const [purchaseCreditProfile, setPurchaseCreditProfile] =
    useState<PurchaseCreditProfile>('padrao');

  // Modo 1: Transição 2027–2033 (alinhado ao preset inicial "Prestador de Serviços B2B")
  const [monthlyRevenue, setMonthlyRevenue] = useState('50000,00');
  const [creditablePurchases, setCreditablePurchases] = useState('10000,00');
  const [currentRegime, setCurrentRegime] = useState<CurrentTaxRegime>('presumido-servicos');
  const [subnationalRateStr, setSubnationalRateStr] = useState('5');

  // Modo 2: Simples Nacional Híbrido (inicia sincronizado com o mesmo faturamento/compras da aba Transição)
  const [simplesRevenue, setSimplesRevenue] = useState('50000,00');
  const [simplesRbt12Mode, setSimplesRbt12Mode] = useState<SimplesRbt12Mode>('estimado-mensal');
  const [simplesRbt12ManualStr, setSimplesRbt12ManualStr] = useState('600000,00');
  const [simplesRbaManualStr, setSimplesRbaManualStr] = useState('600000,00');
  const [simplesRbaaManualStr, setSimplesRbaaManualStr] = useState('');
  const [simplesRbaaConfirmedNoExcess, setSimplesRbaaConfirmedNoExcess] = useState(false);
  const [simplesActivityStartDate, setSimplesActivityStartDate] = useState('');
  const [simplesPaMonth, setSimplesPaMonth] = useState<number>(6);
  const [simplesSublimitExcessMonth, setSimplesSublimitExcessMonth] = useState<number | null>(null);
  const [simplesCeilingExcessMonth, setSimplesCeilingExcessMonth] = useState<number | null>(null);
  const [simplesHorizon, setSimplesHorizon] = useState<SimplesAnalysisHorizon>('ano-corrente');
  const [simplesPurchases, setSimplesPurchases] = useState('10000,00');
  const [simplesAnexo, setSimplesAnexo] = useState<SimplesAnexoReforma>('anexo3');
  const [simplesPeriod, setSimplesPeriod] = useState<SimplesTablePeriod>('2026');
  const [simplesAdvancedOpen, setSimplesAdvancedOpen] = useState(false);
  const [simplesExternalSubRateStr, setSimplesExternalSubRateStr] = useState('');
  const [clientType, setClientType] = useState<'b2b' | 'b2c'>('b2b');
  const [pricingMode, setPricingMode] = useState<SimplesPricingMode>('manter-margem');
  const [activePresetId, setActivePresetId] = useState<string | null>('servicos-b2b');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [selectedTimelineYear, setSelectedTimelineYear] = useState<number>(2027);
  const [selectedCnaeCode, setSelectedCnaeCode] = useState<string>('');
  const [cnaeQuery, setCnaeQuery] = useState<string>('');
  const [scenarioNameInput, setScenarioNameInput] = useState<string>('');
  const [savedScenarios, setSavedScenarios] = useState<SavedReformaScenario[]>(() =>
    loadSavedReformaScenarios(),
  );

  const [copyFeedback, setCopyFeedback] = useState<'idle' | 'copied' | 'failed'>('idle');

  const selectedCnae: CnaeProfile | undefined = useMemo(
    () => REFORMA_CNAE_PROFILES.find((c) => c.code === selectedCnaeCode),
    [selectedCnaeCode],
  );

  const filteredCnaes = useMemo(() => {
    const q = cnaeQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (!q) return REFORMA_CNAE_PROFILES;
    return REFORMA_CNAE_PROFILES.filter((c) =>
      `${c.code} ${c.label} ${c.note}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .includes(q),
    );
  }, [cnaeQuery]);

  const applyCnaeProfile = (code: string) => {
    setSelectedCnaeCode(code);
    const found = REFORMA_CNAE_PROFILES.find((c) => c.code === code);
    if (!found) return;
    setActivePresetId(null);
    setMode('transicao');
    setCurrentRegime(found.regime);
    setSectorReduction(found.sectorReduction);
    setSubnationalRateStr(String(found.subnationalRate));
    const currentRev = parseMoneyInput(monthlyRevenue) ?? 50000;
    const estPurchases = Math.round(currentRev * found.purchaseRatio);
    setCreditablePurchases(estPurchases.toFixed(2).replace('.', ','));
    setExportStatus(`CNAE ${found.code} (${found.label}) aplicado automaticamente.`);
    window.setTimeout(() => setExportStatus(null), 3500);
  };

  const applyPreset = (preset: ProfilePreset) => {
    setSelectedCnaeCode('');
    setActivePresetId(preset.id);
    setMode(preset.mode);
    setSectorReduction(preset.sector);
    setPurchaseCreditProfile('padrao');
    setCbsRefStr('10,5');
    setIbsRefStr('16,0');
    // Mantém faturamento e compras sincronizados entre as duas abas para evitar surpresas ao trocar de modo
    setMonthlyRevenue(preset.revenue);
    setCreditablePurchases(preset.purchases);
    setSimplesRevenue(preset.revenue);
    setSimplesPurchases(preset.purchases);
    const presetRevNum = parseMoneyInput(preset.revenue);
    if (presetRevNum !== null) {
      const annualFormatted = (presetRevNum * 12).toFixed(2).replace('.', ',');
      setSimplesRbt12ManualStr(annualFormatted);
      setSimplesRbaManualStr(annualFormatted);
    }
    if (preset.mode === 'transicao') {
      if (preset.regime) setCurrentRegime(preset.regime);
      if (preset.subRate) setSubnationalRateStr(preset.subRate);
    } else {
      if (preset.anexo) setSimplesAnexo(preset.anexo);
      if (preset.clientType) setClientType(preset.clientType);
      if (preset.pricingMode) setPricingMode(preset.pricingMode);
    }
  };

  const showExportFeedback = (msg: string) => {
    setExportStatus(msg);
    window.setTimeout(() => setExportStatus((c) => (c === msg ? null : c)), 3500);
  };

  const parsedCbsRef = parseRate(cbsRefStr);
  const parsedIbsRef = parseRate(ibsRefStr);
  const parsedSubRate = parseRate(subnationalRateStr);

  const parsedRevenue = parseMoneyInput(monthlyRevenue);
  const parsedPurchasesRaw = parseMoneyInput(creditablePurchases);
  const parsedPurchases = parsedPurchasesRaw ?? 0;

  const parsedSimplesRev = parseMoneyInput(simplesRevenue);
  const parsedSimplesRbt12Manual = parseMoneyInput(simplesRbt12ManualStr);
  const parsedSimplesRbaManual = parseMoneyInput(simplesRbaManualStr);
  const parsedSimplesRbaaManual =
    simplesRbaaManualStr.trim() !== '' ? parseMoneyInput(simplesRbaaManualStr) : null;
  const parsedSimplesPurchRaw = parseMoneyInput(simplesPurchases);
  const parsedSimplesPurch = parsedSimplesPurchRaw ?? 0;
  const parsedSimplesExternalSubRate =
    simplesExternalSubRateStr.trim() !== '' ? parseRate(simplesExternalSubRateStr) : null;
  const simplesExternalSubRateError =
    simplesExternalSubRateStr.trim() !== '' &&
    (parsedSimplesExternalSubRate === null ||
      parsedSimplesExternalSubRate < 0 ||
      parsedSimplesExternalSubRate > 100)
      ? 'Informe uma alíquota externa entre 0% e 100%.'
      : null;
  const simplesRbt12Error =
    simplesRbt12Mode === 'manual'
      ? simplesRbt12ManualStr.includes('-')
        ? 'Valores negativos não são permitidos no RBT12.'
        : parsedSimplesRbt12Manual === null || parsedSimplesRbt12Manual < 0
          ? 'Informe o RBT12 efetivo da janela legal (R$ 0,00 ou maior).'
          : parsedSimplesRbt12Manual > MAX_CURRENCY_VALUE
            ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
            : null
      : null;
  const simplesRbaError =
    simplesRbt12Mode === 'manual'
      ? simplesRbaManualStr.includes('-')
        ? 'Valores negativos não são permitidos na RBA.'
        : parsedSimplesRbaManual === null || parsedSimplesRbaManual < 0
          ? 'Informe a RBA acumulada no ano-calendário (R$ 0,00 ou maior).'
          : parsedSimplesRbaManual > MAX_CURRENCY_VALUE
            ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
            : null
      : null;
  const simplesRbaaError =
    simplesRbaaManualStr.trim() !== ''
      ? simplesRbaaManualStr.includes('-')
        ? 'Valores negativos não são permitidos na RBAA.'
        : parsedSimplesRbaaManual === null || parsedSimplesRbaaManual < 0
          ? 'Informe uma RBAA válida (R$ 0,00 ou maior) ou deixe em branco.'
          : parsedSimplesRbaaManual > MAX_CURRENCY_VALUE
            ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
            : null
      : null;

  const revenueError = monthlyRevenue.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedRevenue === null || parsedRevenue <= 0
      ? 'Informe um faturamento mensal maior que R$ 0,00.'
      : parsedRevenue > MAX_CURRENCY_VALUE
        ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
        : null;
  const purchasesError = creditablePurchases.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedPurchases > MAX_CURRENCY_VALUE
      ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
      : null;
  const subRateError =
    parsedSubRate === null || parsedSubRate < 0 || parsedSubRate > 100
      ? 'Valores negativos ou acima de 100% não são permitidos em ICMS/ISS.'
      : null;
  const cbsError =
    parsedCbsRef === null || parsedCbsRef < 0 || parsedCbsRef > 100
      ? 'Valores negativos ou acima de 100% não são permitidos na CBS.'
      : null;
  const ibsError =
    parsedIbsRef === null || parsedIbsRef < 0 || parsedIbsRef > 100
      ? 'Valores negativos ou acima de 100% não são permitidos no IBS.'
      : null;

  const transitionReady =
    !revenueError && !purchasesError && !subRateError && !cbsError && !ibsError;

  const simplesRevError = simplesRevenue.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedSimplesRev === null || parsedSimplesRev <= 0
      ? 'Informe um faturamento mensal maior que R$ 0,00.'
      : parsedSimplesRev > MAX_CURRENCY_VALUE
        ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
        : null;
  const simplesPurchError = simplesPurchases.includes('-')
    ? 'Valores negativos não são permitidos.'
    : parsedSimplesPurch > MAX_CURRENCY_VALUE
      ? 'Valor máximo suportado: R$ 1.000.000.000,00.'
      : null;
  const simplesReady =
    !simplesRevError &&
    !simplesRbt12Error &&
    !simplesRbaError &&
    !simplesRbaaError &&
    !simplesPurchError &&
    !simplesExternalSubRateError &&
    !cbsError &&
    !ibsError;

  const transitionInput = useMemo(
    () => ({
      monthlyRevenue: parsedRevenue ?? 0,
      creditablePurchases: parsedPurchases,
      currentRegime,
      currentSubnationalRate: parsedSubRate ?? 5,
      sectorReduction,
      purchaseCreditProfile,
      cbsRefRate: parsedCbsRef ?? 10.5,
      ibsRefRate: parsedIbsRef ?? 16.0,
    }),
    [
      parsedRevenue,
      parsedPurchases,
      currentRegime,
      parsedSubRate,
      sectorReduction,
      purchaseCreditProfile,
      parsedCbsRef,
      parsedIbsRef,
    ],
  );

  const transition = useMemo(
    () => calculateReformaTransition(transitionInput),
    [transitionInput],
  );

  const regimeComparison = useMemo(
    () => (transitionReady ? compareRegimesForReforma(transitionInput) : []),
    [transitionInput, transitionReady],
  );

  const marginSensitivity = useMemo(
    () => (transitionReady ? buildMarginSensitivity(transitionInput) : []),
    [transitionInput, transitionReady],
  );

  const handleSaveScenario = () => {
    if (!transitionReady) return;
    const label =
      scenarioNameInput.trim() ||
      (selectedCnae ? `${selectedCnae.label} (${selectedCnae.code})` : `Cenário ${savedScenarios.length + 1}`);
    const entry = buildSavedScenario(label, transitionInput, transition, selectedCnae?.code);
    const next = [entry, ...savedScenarios].slice(0, 20);
    setSavedScenarios(next);
    persistSavedReformaScenarios(next);
    setScenarioNameInput('');
    setExportStatus(`Cenário "${label}" salvo neste navegador para comparação.`);
    window.setTimeout(() => setExportStatus(null), 3500);
  };

  const handleDeleteScenario = (id: string) => {
    const next = savedScenarios.filter((s) => s.id !== id);
    setSavedScenarios(next);
    persistSavedReformaScenarios(next);
  };

  const handleClearScenarios = () => {
    setSavedScenarios([]);
    persistSavedReformaScenarios([]);
    setExportStatus('Todos os cenários salvos foram removidos deste navegador.');
    window.setTimeout(() => setExportStatus(null), 3000);
  };

  const handleJumpToMulticliente = () => {
    if (mode !== 'transicao') {
      setMode('transicao');
    }
    window.setTimeout(() => {
      multiclienteRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      scenarioNameInputRef.current?.focus({ preventScroll: true });
    }, 60);
  };

  const simplesPaYear = Number(simplesPeriod);

  const simples = useMemo(
    () =>
      calculateSimplesHibrido({
        monthlyRevenue: parsedSimplesRev ?? 0,
        anexo: simplesAnexo,
        creditablePurchases: parsedSimplesPurch,
        clientType,
        sectorReduction,
        purchaseCreditProfile,
        pricingMode,
        simplesPeriod,
        paYear: simplesPaYear,
        paMonth: simplesPaMonth,
        sublimitExcessMonth: simplesSublimitExcessMonth,
        ceilingExcessMonth: simplesCeilingExcessMonth,
        activityStartDate: simplesActivityStartDate || null,
        rbt12Mode: simplesRbt12Mode,
        rbt12Manual:
          simplesRbt12Mode === 'manual' && parsedSimplesRbt12Manual !== null
            ? parsedSimplesRbt12Manual
            : undefined,
        rbaManual:
          simplesRbt12Mode === 'manual' && parsedSimplesRbaManual !== null
            ? parsedSimplesRbaManual
            : undefined,
        rbaaManual: parsedSimplesRbaaManual,
        rbaaConfirmedNoExcess: simplesRbaaConfirmedNoExcess,
        analysisHorizon: simplesHorizon,
        externalSubnationalRate: parsedSimplesExternalSubRate ?? undefined,
        cbsRefRate: parsedCbsRef ?? 10.5,
        ibsRefRate: parsedIbsRef ?? 16.0,
      }),
    [
      parsedSimplesRev,
      simplesAnexo,
      parsedSimplesPurch,
      clientType,
      sectorReduction,
      purchaseCreditProfile,
      pricingMode,
      simplesPeriod,
      simplesPaYear,
      simplesPaMonth,
      simplesSublimitExcessMonth,
      simplesCeilingExcessMonth,
      simplesActivityStartDate,
      simplesRbt12Mode,
      parsedSimplesRbt12Manual,
      parsedSimplesRbaManual,
      parsedSimplesRbaaManual,
      simplesRbaaConfirmedNoExcess,
      simplesHorizon,
      parsedSimplesExternalSubRate,
      parsedCbsRef,
      parsedIbsRef,
    ],
  );

  const subnationalLabel = currentRegime.endsWith('comercio') ? 'ICMS' : 'ISS';

  useEffect(() => {
    if (
      mode === 'simples-hibrido' &&
      (!simplesReady ||
        simples.requiresRbaaConfirmation ||
        simples.simulationStatus === 'pendente-informacao' ||
        simples.simplesCeilingExceeded ||
        simples.requiresExternalSubnationalRate)
    ) {
      setSimplesAdvancedOpen(true);
    }
  }, [
    mode,
    simplesReady,
    simples.requiresRbaaConfirmation,
    simples.simulationStatus,
    simples.simplesCeilingExceeded,
    simples.requiresExternalSubnationalRate,
  ]);

  useCalculationTracker(
    'reforma-tributaria',
    mode === 'transicao' ? transitionReady : simplesReady,
    `${mode}|${monthlyRevenue}|${creditablePurchases}|${currentRegime}|${sectorReduction}|${simplesRevenue}|${simplesAnexo}|${clientType}`,
    mode,
  );

  const handleCopySummary = async () => {
    const lines =
      mode === 'transicao'
        ? [
            'Simulação Reforma Tributária (2027–2033) — Utilia',
            `• Faturamento: ${formatBRL(transition.monthlyRevenue)}/mês | Compras c/ crédito: ${formatBRL(transition.creditablePurchases)}/mês`,
            `• Carga atual: ${formatBRL(transition.currentMonthlyTax)}/mês (PIS/COFINS ${formatBRL(transition.currentPisCofinsMonthly)} + ${subnationalLabel} ${formatBRL(transition.currentSubnationalMonthly)})`,
            `• 2027 (CBS ${formatPercentBR(transition.cbs2027Rate, 2)} + IBS ${formatPercentBR(transition.ibs2027Rate, 2)} + ${subnationalLabel}): ${formatBRL(transition.tax2027Monthly)}/mês`,
            `• 2033 (CBS ${formatPercentBR(transition.cbs2033Rate, 2)} + IBS est. ${formatPercentBR(transition.ibs2033Rate, 2)}): ${formatBRL(transition.tax2033Monthly)}/mês`,
            transition.creditSurplus2033 > 0
              ? `• Saldo credor estimado (2033): ${formatBRL(transition.creditSurplus2033)}/mês`
              : '',
            'Simulado em https://useutilia.com.br/ferramentas/reforma-tributaria',
          ].filter(Boolean)
        : !simples.isConclusive
          ? [
              'Simulação Simples Nacional na Reforma Tributária — Utilia',
              `• Status: ${simples.simulationStatusLabel}`,
              `• Faturamento mensal: ${formatBRL(simples.monthlyRevenue)} | RBT12: ${formatBRL(simples.rbt12)} | RBA (ano): ${formatBRL(simples.rba)}`,
              `• Horizonte analisado: ${simples.analysisHorizon === 'ano-corrente' ? 'Ano-calendário atual (mês subsequente)' : 'Ano-calendário seguinte (1º/jan)'}`,
              `• Diagnóstico: ${simples.summaryReason}`,
              'Simulado em https://useutilia.com.br/ferramentas/reforma-tributaria',
            ]
          : clientType === 'b2c'
          ? [
              'Simulação Simples Nacional Híbrido (B2C — Consumidor Final) — Utilia',
              `• Faturamento: ${formatBRL(simples.monthlyRevenue)}/mês | RBT12 (${simples.rbt12Mode === 'manual' ? 'manual' : 'estimado 12×'}): ${formatBRL(simples.rbt12)} (${SIMPLES_ANEXO_LABELS[simplesAnexo]} • Tabela ${simplesPeriod})`,
              `• Premissa de preço: ${pricingMode === 'manter-margem' ? 'Repasse de IVA preservando margem da empresa' : 'Mesmo preço bruto (empresa absorve)'}`,
              `• Por Dentro: carga total ${formatBRL(simples.porDentroTotalTax)}/mês (${formatPercentBR(simples.porDentroEffectiveBurdenPercent, 2)}) | preço final: ${formatBRL(simples.porDentroFinalPriceForCustomer)}`,
              `• Híbrido (Por Fora): preço final ${formatBRL(simples.hibridoFinalPriceForCustomer)} | carga total: ${formatBRL(simples.hibridoTotalCompanyTax)} (${formatPercentBR(simples.hibridoEffectiveBurdenPercent, 2)})`,
              'Simulado em https://useutilia.com.br/ferramentas/reforma-tributaria',
            ]
          : [
              'Simulação Simples Nacional Híbrido (B2B) — Utilia',
              `• Faturamento: ${formatBRL(simples.monthlyRevenue)}/mês | RBT12 (${simples.rbt12Mode === 'manual' ? 'manual' : 'estimado 12×'}): ${formatBRL(simples.rbt12)} (${SIMPLES_ANEXO_LABELS[simplesAnexo]} • Tabela ${simplesPeriod})`,
              `• Premissa de preço: ${pricingMode === 'manter-margem' ? 'Repasse de IVA preservando margem da empresa' : 'Mesmo preço bruto (empresa absorve)'}`,
              `• Por Dentro (DAS): carga total ${formatBRL(simples.porDentroTotalTax)}/mês | custo líq. B2B: ${formatBRL(simples.porDentroNetPriceForB2B)}`,
              `• Híbrido (Por Fora): nota ${formatBRL(simples.hibridoInvoicePrice)} | crédito B2B: ${formatBRL(simples.hibridoClientCredit)} | custo líq. B2B: ${formatBRL(simples.hibridoNetPriceForB2B)}`,
              'Simulado em https://useutilia.com.br/ferramentas/reforma-tributaria',
            ];

    const ok = await copyToClipboard(lines.join('\n'));
    if (ok) trackExportDownload('reforma-tributaria', 'copy_summary');
    setCopyFeedback(ok ? 'copied' : 'failed');
    window.setTimeout(() => setCopyFeedback('idle'), 3000);
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      if (mode === 'transicao' && transitionReady) {
        await exportTransitionToExcel(transition, {
          regime: currentRegime,
          sectorReduction,
          subnationalLabel,
          subnationalRate: parsedSubRate ?? 5,
          cbsRefRate: parsedCbsRef ?? 10.5,
          ibsRefRate: parsedIbsRef ?? 16.0,
        });
        trackExportDownload('reforma-tributaria', 'xlsx');
        showExportFeedback('Planilha Excel (2026–2033) baixada para enviar ao contador!');
      } else if (mode === 'simples-hibrido' && simplesReady) {
        await exportSimplesToExcel(simples, {
          anexo: simplesAnexo,
          clientType,
          pricingMode,
          sectorReduction,
          cbsRefRate: parsedCbsRef ?? 10.5,
          ibsRefRate: parsedIbsRef ?? 16.0,
        });
        trackExportDownload('reforma-tributaria', 'xlsx');
        showExportFeedback('Planilha Excel do Simples Híbrido baixada!');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      if (mode === 'transicao' && transitionReady) {
        await exportReformaToPdf({
          mode: 'transicao',
          result: transition,
          meta: {
            regime: currentRegime,
            sectorReduction,
            subnationalLabel,
            subnationalRate: parsedSubRate ?? 5,
            cbsRefRate: parsedCbsRef ?? 10.5,
            ibsRefRate: parsedIbsRef ?? 16.0,
          },
        });
        trackExportDownload('reforma-tributaria', 'pdf');
        showExportFeedback('Relatório PDF A4 (2026–2033) gerado com sucesso!');
      } else if (mode === 'simples-hibrido' && simplesReady) {
        await exportReformaToPdf({
          mode: 'simples-hibrido',
          result: simples,
          meta: {
            anexo: simplesAnexo,
            clientType,
            pricingMode,
            sectorReduction,
            cbsRefRate: parsedCbsRef ?? 10.5,
            ibsRefRate: parsedIbsRef ?? 16.0,
          },
        });
        trackExportDownload('reforma-tributaria', 'pdf');
        showExportFeedback('Relatório PDF A4 do Simples Híbrido gerado!');
      }
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div>
      <ToolHeader
        category="Fiscal & Empresas"
        title="Simulador da"
        highlight="Reforma Tributária 2027"
        description="Simule CBS e IBS de 2027 a 2033 (projeção sujeita a regulamentação) e compare o Simples Híbrido."
      />

      {/* Presets compactos por perfil (1 linha em desktop para manter o resultado acima da dobra) */}
      <div
        id="simulador"
        className="mx-auto mb-3 max-w-5xl scroll-mt-32 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-2xs"
      >
        <div className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto sm:flex-wrap sm:overflow-visible">
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
            Perfis:
          </span>
          {PROFILE_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                title={preset.tag}
                onClick={() => applyPreset(preset)}
                className={`shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/40'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {exportStatus && (
        <div className="mx-auto mb-3 max-w-5xl">
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-900"
          >
            <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>{exportStatus}</span>
          </div>
        </div>
      )}

      {/* Seletor de Modo (1 linha em desktop) */}
      <div className="mx-auto mb-4 flex max-w-5xl flex-col items-stretch justify-between gap-2.5 sm:flex-row sm:items-center">
        <div
          role="tablist"
          className="grid w-full grid-cols-1 gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-2xs sm:inline-flex sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'transicao'}
            onClick={() => setMode('transicao')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
              mode === 'transicao'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Transição 2027–2033</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'simples-hibrido'}
            onClick={() => setMode('simples-hibrido')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
              mode === 'simples-hibrido'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowRightLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Simples Híbrido</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
          <button
            type="button"
            onClick={handleJumpToMulticliente}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-900"
          >
            <Users className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
            <span>Comparativo ({savedScenarios.length})</span>
          </button>
          <span className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
            <Scale className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
            {mode === 'transicao'
              ? '01/03/2027 • LC 214 e 227'
              : simplesPeriod === '2026'
                ? '2026 • LC 123/2006'
                : simplesPeriod === '2033'
                  ? '2033 • Projeção indicativa'
                  : `${simplesPeriod} • CGSN 196 e 199`}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-6">
        {mode === 'transicao' ? (
          <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Formulário Transição */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                  <Landmark className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Dados da operação</h2>
                  <p className="text-xs text-slate-600">Simulação mensal e projeção 2026–2033</p>
                </div>
              </div>

              <div className="space-y-4">
                <details className="group rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
                  <summary className="cursor-pointer select-none text-xs font-semibold text-slate-700 hover:text-emerald-800">
                    Filtrar por CNAE / Atividade (opcional)
                  </summary>
                  <div className="mt-2.5">
                    <label htmlFor="ref-cnae-search" className="sr-only">
                      Filtrar CNAE / Atividade
                    </label>
                    <input
                      id="ref-cnae-search"
                      type="text"
                      value={cnaeQuery}
                      onChange={(e) => setCnaeQuery(e.target.value)}
                      placeholder="Filtrar CNAE (ex.: software, 6201)"
                      title="Filtre por atividade econômica ou código CNAE (ex.: software, médico, comércio, 6201)"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                    <select
                      id="ref-cnae"
                      aria-label="Selecionar CNAE típico"
                      value={selectedCnaeCode}
                      title={
                        selectedCnae
                          ? `${selectedCnae.code} — ${selectedCnae.label}`
                          : 'Selecione um CNAE típico para preencher a simulação'
                      }
                      onChange={(e) => applyCnaeProfile(e.target.value)}
                      className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="">
                        {filteredCnaes.length === REFORMA_CNAE_PROFILES.length
                          ? 'Escolha um CNAE na lista...'
                          : `${filteredCnaes.length} CNAE(s) — selecione...`}
                      </option>
                      {filteredCnaes.map((c) => (
                        <option key={c.code} value={c.code} title={`${c.code} — ${c.label}`}>
                          {c.code} — {c.shortLabel}
                        </option>
                      ))}
                    </select>
                    {selectedCnae && (
                      <p className="mt-1 text-xs leading-snug text-emerald-800">
                        {selectedCnae.note}
                      </p>
                    )}
                  </div>
                </details>

                <div>
                  <label htmlFor="ref-revenue" className="block text-xs font-semibold text-slate-700">
                    Faturamento Bruto Mensal
                  </label>
                  <CurrencyInput
                    id="ref-revenue"
                    value={monthlyRevenue}
                    onChange={(v) => {
                      setMonthlyRevenue(v);
                      setSimplesRevenue(v);
                      setActivePresetId(null);
                    }}
                    error={revenueError}
                    size="lg"
                  />
                </div>

                <div>
                  <label htmlFor="ref-purchases" className="block text-xs font-semibold text-slate-700">
                    Compras e insumos com crédito / mês
                  </label>
                  <CurrencyInput
                    id="ref-purchases"
                    value={creditablePurchases}
                    onChange={(v) => {
                      setCreditablePurchases(v);
                      setSimplesPurchases(v);
                      setActivePresetId(null);
                    }}
                    error={purchasesError}
                  />
                  <p className="mt-1 text-xs text-slate-600">
                    Mercadorias, software, aluguel PJ, energia e serviços B2B (folha CLT não gera crédito).
                  </p>
                </div>

                <div>
                  <label htmlFor="ref-regime" className="block text-xs font-semibold text-slate-700">
                    Regime Tributário Atual
                  </label>
                  <select
                    id="ref-regime"
                    value={currentRegime}
                    title={CURRENT_REGIME_LABELS[currentRegime]}
                    onChange={(e) => {
                      const next = e.target.value as CurrentTaxRegime;
                      setCurrentRegime(next);
                      setSubnationalRateStr(next.endsWith('comercio') ? '18' : '5');
                      setActivePresetId(null);
                    }}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(CURRENT_REGIME_SHORT) as CurrentTaxRegime[]).map((k) => (
                      <option key={k} value={k}>
                        {CURRENT_REGIME_SHORT[k]}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-600">
                    {CURRENT_REGIME_LABELS[currentRegime]}
                  </p>
                </div>

                <div>
                  <label htmlFor="ref-sector" className="block text-xs font-semibold text-slate-700">
                    Enquadramento Setorial (LC 214/2025)
                  </label>
                  <select
                    id="ref-sector"
                    value={sectorReduction}
                    title={SECTOR_REDUCTION_HELP[sectorReduction]}
                    onChange={(e) => {
                      setSectorReduction(e.target.value as SectorReduction);
                      setActivePresetId(null);
                    }}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(SECTOR_REDUCTION_SHORT) as SectorReduction[]).map((k) => (
                      <option key={k} value={k}>
                        {SECTOR_REDUCTION_SHORT[k]}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-600">
                    {SECTOR_REDUCTION_HELP[sectorReduction]}
                  </p>
                </div>

                {sectorReduction !== 'padrao' && (
                  <div>
                    <label
                      htmlFor="ref-credit-profile"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Premissa de alíquota nas compras (crédito)
                    </label>
                    <select
                      id="ref-credit-profile"
                      value={purchaseCreditProfile}
                      onChange={(e) =>
                        setPurchaseCreditProfile(e.target.value as PurchaseCreditProfile)
                      }
                      className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                    >
                      <option value="padrao">Fornecedores na alíquota padrão (cheia)</option>
                      <option value="mesma-aliquota">Mesma alíquota reduzida do seu setor</option>
                    </select>
                    <p className="mt-1 text-xs text-slate-600">
                      {purchaseCreditProfile === 'padrao'
                        ? 'Insumos gerais (energia, software, aluguel, mercadorias) costumam vir tributados na alíquota padrão.'
                        : 'Aplica a mesma redução setorial sobre os créditos tomados nas compras.'}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-3 sm:gap-2.5">
                  <div>
                    <label htmlFor="ref-sub-rate" className="block text-xs font-semibold text-slate-700">
                      {subnationalLabel} (%)
                    </label>
                    <input
                      id="ref-sub-rate"
                      type="text"
                      inputMode="decimal"
                      value={subnationalRateStr}
                      aria-invalid={Boolean(subRateError)}
                      onChange={(e) => setSubnationalRateStr(sanitizeRateInput(e.target.value))}
                      className={`mt-1.5 w-full rounded-xl border px-2.5 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        subRateError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label htmlFor="ref-cbs-rate" className="block text-xs font-semibold text-slate-700">
                      CBS ref. (%)
                    </label>
                    <input
                      id="ref-cbs-rate"
                      type="text"
                      inputMode="decimal"
                      value={cbsRefStr}
                      aria-invalid={Boolean(cbsError)}
                      onChange={(e) => setCbsRefStr(sanitizeRateInput(e.target.value))}
                      className={`mt-1.5 w-full rounded-xl border px-2.5 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        cbsError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label htmlFor="ref-ibs-rate" className="block text-xs font-semibold text-slate-700">
                      IBS est. (%)
                    </label>
                    <input
                      id="ref-ibs-rate"
                      type="text"
                      inputMode="decimal"
                      value={ibsRefStr}
                      aria-invalid={Boolean(ibsError)}
                      onChange={(e) => setIbsRefStr(sanitizeRateInput(e.target.value))}
                      className={`mt-1.5 w-full rounded-xl border px-2.5 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        ibsError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                      }`}
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  Padrão oficial: <strong>CBS 10,5%</strong> (10,4% em 2027–2028 + 0,1% IBS). O{' '}
                  <strong>IBS pleno de 2033 (16,0%)</strong> é uma estimativa editável para ilustrar o teto de 26,5%.
                </p>
                {(subRateError || cbsError || ibsError) && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {subRateError || cbsError || ibsError}
                  </p>
                )}

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  <strong>É MEI?</strong> O MEI não entra nesta tabela: continua no DAS fixo mensal, sem recolher CBS/IBS por fora (salvo desenquadramento para ME).
                </div>
              </div>
            </div>

            {/* Resultados Transição */}
            <div className="space-y-5 lg:sticky lg:top-24 lg:col-span-7 lg:self-start">
              <StickyResultBar
                targetRef={resultCardRef}
                enabled={transitionReady}
                primaryLabel="A partir de 01/03/2027"
                primaryValue={`${formatBRL(transition.tax2027Monthly)}/mês`}
                secondaryLabel="Pleno 2033 (est.)"
                secondaryValue={`${formatBRL(transition.tax2033Monthly)}/mês`}
              />
              <div
                ref={resultCardRef}
                className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm"
              >
                {!transitionReady ? (
                  <div className="py-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Aguardando parâmetros válidos
                    </span>
                    <p className="mt-2.5 text-lg font-bold text-white">
                      Informe faturamento maior que R$ 0,00 e alíquotas entre 0% e 100%
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      Corrija os campos destacados ao lado para visualizar a projeção de 2026 a 2033.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span>
                        2027: CBS <strong className="text-white">{formatPercentBR(transition.cbs2027Rate, 2)}</strong> + IBS{' '}
                        <strong className="text-white">{formatPercentBR(transition.ibs2027Rate, 2)}</strong> • 2033 est.:{' '}
                        <strong className="text-white">{formatPercentBR(transition.combinedIva2033Rate, 2)}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        aria-live="polite"
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        {copyFeedback === 'copied' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-300" />
                            Resumo copiado!
                          </>
                        ) : copyFeedback === 'failed' ? (
                          <>
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                            Não foi possível copiar
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-emerald-300" />
                            Copiar resumo
                          </>
                        )}
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="min-w-0 rounded-xl bg-white/10 p-4">
                        <span className="text-xs font-medium uppercase text-slate-300">
                          Carga Atual (2026)
                        </span>
                        <p
                          title={formatBRL(transition.currentMonthlyTax)}
                          className="mt-1 whitespace-nowrap text-[clamp(1rem,1.4vw,1.25rem)] font-bold text-white tabular-nums"
                        >
                          {formatCompactBRL(transition.currentMonthlyTax)}
                          <span className="sr-only"> ({formatBRL(transition.currentMonthlyTax)})</span>
                        </p>
                        <span className="text-xs text-slate-300">
                          {formatPercentBR(transition.currentEffectiveRate, 2)} s/ faturamento
                        </span>
                      </div>

                      <div className="min-w-0 rounded-xl border border-amber-400/30 bg-amber-500/15 p-4">
                        <span className="text-xs font-medium uppercase text-amber-200">
                          A partir de 01/03/2027
                        </span>
                        <p
                          title={formatBRL(transition.tax2027Monthly)}
                          className="mt-1 whitespace-nowrap text-[clamp(1rem,1.4vw,1.25rem)] font-bold text-amber-200 tabular-nums"
                        >
                          {formatCompactBRL(transition.tax2027Monthly)}
                          <span className="sr-only"> ({formatBRL(transition.tax2027Monthly)})</span>
                        </p>
                        <span className="block break-normal text-xs text-amber-100/90">
                          <span className="whitespace-nowrap">
                            {transition.diff2027Monthly >= 0 ? '+' : ''}
                            {formatCompactBRL(transition.diff2027Monthly)}/mês
                          </span>{' '}
                          • Ano 2027 (2m atual + 10m CBS):{' '}
                          <span className="whitespace-nowrap" title={formatBRL(transition.annualTax2027Weighted)}>
                            {formatCompactBRL(transition.annualTax2027Weighted)}
                          </span>
                        </span>
                      </div>

                      <div className="min-w-0 rounded-xl border border-emerald-400/30 bg-emerald-500/20 p-4">
                        <span className="text-xs font-medium uppercase text-emerald-200">
                          Pleno 2033 (est.)
                        </span>
                        <p
                          title={formatBRL(transition.tax2033Monthly)}
                          className="mt-1 whitespace-nowrap text-[clamp(1rem,1.4vw,1.25rem)] font-bold text-emerald-300 tabular-nums"
                        >
                          {formatCompactBRL(transition.tax2033Monthly)}
                          <span className="sr-only"> ({formatBRL(transition.tax2033Monthly)})</span>
                        </p>
                        <span className="block break-normal text-xs text-emerald-100/90">
                          <span className="whitespace-nowrap">
                            {transition.diff2033Monthly >= 0 ? '+' : ''}
                            {formatCompactBRL(transition.diff2033Monthly)}/mês
                          </span>{' '}
                          • Base líquida por fora:{' '}
                          <span className="whitespace-nowrap" title={formatBRL(transition.tax2033PorForaMonthly)}>
                            {formatCompactBRL(transition.tax2033PorForaMonthly)}/mês
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200">
                      <strong className="text-white">Reconciliação de alíquotas e base:</strong> na regra padrão, a CBS de referência de{' '}
                      <strong className="text-white">{formatPercentBR(transitionInput.cbsRefRate, 1)}</strong>{' '}
                      recua 0,1 p.p. para{' '}
                      <strong className="text-white">
                        {formatPercentBR(Math.max(0, transitionInput.cbsRefRate - 0.1), 1)}
                      </strong>{' '}
                      em mar/2027–2028 para acomodar o IBS inicial de{' '}
                      <strong className="text-white">0,10%</strong>
                      {transition.reductionPercent > 0 ? (
                        <>
                          {' '}
                          (com a redução setorial de{' '}
                          <strong className="text-white">{transition.reductionPercent}%</strong> aplicada, sua alíquota efetiva neste cenário fica em CBS{' '}
                          <strong className="text-white">{formatPercentBR(transition.cbs2027Rate, 2)}</strong> e IBS{' '}
                          <strong className="text-white">{formatPercentBR(transition.ibs2027Rate, 2)}</strong>)
                        </>
                      ) : null}
                      ; já a referência <em>&ldquo;por fora&rdquo;</em> (Art. 12 §2º LC 214/2025) aplica o IVA sobre o preço líquido sem tributos legados.{' '}
                      <strong className="text-white">Marco legal 2027:</strong> conforme o{' '}
                      <a
                        href="https://cgibs.gov.br/comite-gestor-do-ibs-e-receita-federal-emitem-comunicado-conjunto-sobre-adiamento-da-reforma-tributaria"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-300 underline hover:text-emerald-200"
                      >
                        Comunicado Conjunto RFB/CGIBS (23/12/2026)
                      </a>{' '}
                      e a{' '}
                      <a
                        href="https://www.gov.br/agu/pt-br/comunicacao/noticias/ministro-toffoli-homologa-acordo-e-adia-inicio-da-reforma-tributaria-1"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-300 underline hover:text-emerald-200"
                      >
                        homologação do acordo no STF (ADIs 8.053/8.071 — AGU)
                      </a>
                      , jan–fev/2027 mantêm PIS/COFINS/ICMS/ISS (teste sem cobrança); a cobrança efetiva de CBS (10,4%) + IBS (0,1%) inicia em{' '}
                      <strong className="text-white">01/03/2027</strong> (ver também{' '}
                      <a
                        href="https://www.planalto.gov.br/ccivil_03/leis/LCP/Lcp227.htm"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-300 underline hover:text-emerald-200"
                      >
                        LC nº 227/2026
                      </a>
                      ). O IBS pleno de 2033 (16,0%) é estimativa editável (trava legal de 26,5%) e não inclui Imposto Seletivo (IS).
                    </div>

                    {/* Alerta de Saldo Credor se existir */}
                    {(transition.creditSurplus2027 > 0 || transition.creditSurplus2033 > 0) && (
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                        <span>
                          <strong className="text-white">Saldo Credor Excedente (não é caixa imediato):</strong>{' '}
                          seus créditos potenciais nas compras ({formatBRL(transition.creditPotential2033)}/mês em 2033; aproveitados no mês:{' '}
                          {formatBRL(transition.creditUsable2033)}) superam os débitos nas vendas — gerando saldo credor de{' '}
                          <strong className="text-white tabular-nums">
                            {formatBRL(transition.creditSurplus2027)}/mês em 2027
                          </strong>{' '}
                          e{' '}
                          <strong className="text-white tabular-nums">
                            {formatBRL(transition.creditSurplus2033)}/mês em 2033
                          </strong>
                          , sujeito a compensação em competências futuras ou pedido de ressarcimento (LC nº 214/2025).
                        </span>
                      </div>
                    )}

                    <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs text-slate-200">
                      <strong className="text-white">Fluxo de Caixa (Split Payment):</strong> em 2027,
                      até{' '}
                      <strong className="text-emerald-300 tabular-nums">
                        {formatBRL(transition.splitPayment2027)}/mês
                      </strong>{' '}
                      (e{' '}
                      <strong className="text-emerald-300 tabular-nums">
                        {formatBRL(transition.splitPayment2033)}/mês
                      </strong>{' '}
                      em 2033) podem ser retidos automaticamente na liquidação financeira.
                    </div>

                    <p className="mt-3 text-xs text-slate-300">
                      Estimativa educativa • Cartilha RFB (18/12/2026) + LC nº 214/2025 • Revisado em 26/12/2026
                    </p>

                    {/* Barra de exportação para o contador */}
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={handleExportExcel}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 sm:flex-none"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                        Baixar Excel (.xlsx)
                      </button>
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={handleExportPdf}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-400 sm:flex-none"
                      >
                        <FileText className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                        Relatório PDF
                        <Download className="h-3 w-3 opacity-80" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Decomposição por Imposto (Atual x 2027 x 2033) */}
              {transitionReady && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 sm:px-5">
                    <span>Decomposição por Tributo (Mensal)</span>
                    <span className="text-xs font-normal normal-case text-slate-600 sm:hidden">
                      ← deslize →
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[440px] text-left text-xs">
                      <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Tributo</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Atual (2026)</th>
                          <th className="px-3 py-2.5 text-right font-semibold">Virada 2027</th>
                          <th className="px-4 py-2.5 text-right font-semibold">Pleno 2033 (est.)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-slate-800">PIS / COFINS</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-900">
                            {formatBRL(transition.currentPisCofinsMonthly)}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-emerald-700">
                            R$ 0,00 (extinto)
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-emerald-700">
                            R$ 0,00
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-slate-800">{subnationalLabel}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-900">
                            {formatBRL(transition.currentSubnationalMonthly)}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-900">
                            {formatBRL(transition.subnational2027Monthly)}
                          </td>
                          <td className="px-4 py-2.5 text-right tabular-nums text-emerald-700">
                            R$ 0,00 (extinto)
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-slate-800">CBS (Federal)</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-500">
                            Teste (dispensado)
                          </td>
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                            {formatBRL(transition.cbs2027Monthly)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                            {formatBRL(transition.cbs2033Monthly)}
                          </td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-slate-800">IBS (Est./Mun.)</td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-500">
                            Teste (dispensado)
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-slate-900">
                            {formatBRL(transition.ibs2027Monthly)}
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                            {formatBRL(transition.ibs2033Monthly)}
                          </td>
                        </tr>
                        <tr className="bg-slate-50/70 font-bold text-slate-900">
                          <td className="px-4 py-3">Total a recolher / mês</td>
                          <td className="px-3 py-3 text-right tabular-nums">
                            {formatBRL(transition.currentMonthlyTax)}
                          </td>
                          <td className="px-3 py-3 text-right tabular-nums">
                            {formatBRL(transition.tax2027Monthly)}
                          </td>
                          <td className="px-4 py-3 text-right text-emerald-700 tabular-nums">
                            {formatBRL(transition.tax2033Monthly)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Gráfico empilhado 2026-2033 em largura total */}
          {transitionReady && <TransitionChart timeline={transition.timeline} />}

          {/* Cronograma ano a ano 2026-2033 em largura total (sem corte no desktop) */}
          {transitionReady && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-700 sm:px-5">
                <span>Cronograma Financeiro da Transição (2026 → 2033)</span>
                <span className="text-xs font-normal normal-case text-slate-600">
                  Ano em destaque: <strong className="text-emerald-700">{selectedTimelineYear}</strong> (clique em um ano para destacar)
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">Ano e Fase</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">Legado</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">CBS</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">IBS</th>
                      <th className="whitespace-nowrap px-3 py-2.5 text-right font-semibold">Total/mês</th>
                      <th className="whitespace-nowrap px-5 py-2.5 text-right font-semibold">Vs. Atual</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transition.timeline.map((row) => {
                      const isSelected = row.year === selectedTimelineYear;
                      const isCurrent = row.year === 2026;
                      return (
                        <tr
                          key={row.year}
                          onClick={() => setSelectedTimelineYear(row.year)}
                          className={`cursor-pointer transition-colors ${
                            isSelected
                              ? 'bg-emerald-50/80 ring-1 ring-inset ring-emerald-300'
                              : isCurrent
                                ? 'bg-slate-50/80 hover:bg-slate-100/70'
                                : 'hover:bg-slate-50/60'
                          }`}
                        >
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900 tabular-nums">{row.year}</span>
                              {isCurrent && (
                                <span className="rounded bg-slate-200 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                                  Atual
                                </span>
                              )}
                              {isSelected && (
                                <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-xs font-semibold text-white">
                                  Selecionado
                                </span>
                              )}
                            </div>
                            <span className="block text-xs text-slate-600">{row.phase}</span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700 tabular-nums">
                            {formatBRL(row.legacyTax)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700 tabular-nums">
                            {formatBRL(row.cbsTax)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700 tabular-nums">
                            {formatBRL(row.ibsTax)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                            {formatBRL(row.totalTax)}
                          </td>
                          <td
                            className={`whitespace-nowrap px-5 py-2.5 text-right font-semibold tabular-nums ${
                              row.diffVsCurrent > 0
                                ? 'text-rose-600'
                                : row.diffVsCurrent < 0
                                  ? 'text-emerald-700'
                                  : 'text-slate-600'
                            }`}
                          >
                            {row.diffVsCurrent > 0 ? '+' : ''}
                            {formatBRL(row.diffVsCurrent)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="border-t border-slate-100 bg-slate-50/60 px-5 py-2.5 text-xs text-slate-600">
                <strong>Por que 2033 tem um degrau maior que 2032?</strong> Pelo Art. 128 do ADCT, ICMS e ISS caem 10% ao ano entre 2029 e 2032 (chegando a 60% legado + 40% IBS em 2032) e os 60% finais migram integralmente para o IBS em 2033.
              </p>
            </div>
          )}

          {/* Comparação entre Regimes Tributários + Sensibilidade por Margem de Compras */}
          {transitionReady && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                  Comparação entre Regimes (Mesmo Faturamento)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Regime</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Atual</th>
                        <th className="px-3 py-2.5 text-right font-semibold">2027</th>
                        <th className="px-4 py-2.5 text-right font-semibold">2033 est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {regimeComparison.map((row) => (
                        <tr key={row.regimeLabel} className="hover:bg-slate-50/60">
                          <td className="px-4 py-2.5">
                            <span className="font-semibold text-slate-900">{row.regimeLabel}</span>
                            <span className="block text-xs text-slate-600">{row.note}</span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">
                            {formatBRL(row.currentMonthly)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">
                            {formatBRL(row.tax2027Monthly)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold tabular-nums text-emerald-700">
                            {formatBRL(row.tax2033Monthly)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                  Sensibilidade por Margem / Compras com Crédito
                </div>
                {transition.creditablePurchases > transition.monthlyRevenue && (
                  <p className="border-b border-amber-200 bg-amber-50/80 px-5 py-2 text-xs font-medium text-amber-950">
                    Compras ({formatBRL(transition.creditablePurchases)}) superam o faturamento (
                    {formatBRL(transition.monthlyRevenue)}): neste patamar, a empresa tende a acumular{' '}
                    <strong>saldo credor de CBS/IBS</strong> ressarcível/compensável.
                  </p>
                )}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[400px] text-left text-xs">
                    <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold">Perfil de Compras</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Compras/mês</th>
                        <th className="px-3 py-2.5 text-right font-semibold">2027</th>
                        <th className="px-4 py-2.5 text-right font-semibold">2033 est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {marginSensitivity.map((row) => (
                        <tr key={row.label} className="hover:bg-slate-50/60">
                          <td className="px-4 py-2.5">
                            <span className="font-semibold text-slate-900">{row.label}</span>
                            <span className="block text-xs text-slate-600">
                              {formatPercentBR(
                                row.purchaseRatioPercent,
                                row.purchaseRatioPercent % 1 === 0 ? 0 : 1,
                              )}{' '}
                              do faturamento em insumos tributados
                              {row.purchaseRatioPercent >= 100 && (
                                <span className="ml-1 font-medium text-amber-800">
                                  — teto de 100% do débito atingido (excedente vira saldo credor)
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">
                            {formatBRL(row.purchasesAmount)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-slate-700">
                            {formatBRL(row.tax2027Monthly)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold tabular-nums text-slate-900">
                            {formatBRL(row.tax2033Monthly)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Salvar e Comparar Múltiplos Cenários (ideal para contadores e clientes) */}
          {transitionReady && (
            <section
              id="comparativo-multicliente"
              ref={multiclienteRef}
              aria-label="Comparativo multicliente"
              className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="inline-flex items-center text-sm font-bold text-slate-900">
                    <span>Comparativo multicliente ({savedScenarios.length})</span>
                    <SectionAnchorButton
                      id="comparativo-multicliente"
                      label="Comparativo multicliente"
                    />
                  </h2>
                  <p className="text-xs text-slate-600">
                    Salve simulações de múltiplos clientes ou cenários lado a lado neste navegador e exporte o comparativo consolidado em Excel ou PDF.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="ref-scenario-name" className="sr-only">
                    Nome do cliente ou cenário
                  </label>
                  <input
                    id="ref-scenario-name"
                    ref={scenarioNameInputRef}
                    type="text"
                    value={scenarioNameInput}
                    onChange={(e) => setScenarioNameInput(e.target.value)}
                    placeholder="Ex.: Cliente A — Clínica"
                    className="w-48 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveScenario}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Salvar cenário
                  </button>
                </div>
              </div>

              {savedScenarios.length > 0 && (
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] text-left text-xs">
                      <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Cliente / Cenário</th>
                          <th className="px-3 py-2 font-semibold">Regime</th>
                          <th className="px-3 py-2 text-right font-semibold">Faturamento</th>
                          <th className="px-3 py-2 text-right font-semibold">Atual</th>
                          <th className="px-3 py-2 text-right font-semibold">2027</th>
                          <th className="px-3 py-2 text-right font-semibold">2033 est.</th>
                          <th className="px-2 py-2 text-center font-semibold">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {savedScenarios.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2 font-semibold text-slate-900">
                              {s.clientName}
                              {s.cnaeCode && (
                                <span className="ml-1.5 font-mono text-[10px] font-normal text-slate-500">
                                  ({s.cnaeCode})
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              {CURRENT_REGIME_SHORT[s.regime]}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-700">
                              {formatBRL(s.monthlyRevenue)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-700">
                              {formatBRL(s.currentMonthlyTax)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-slate-800">
                              {formatBRL(s.tax2027Monthly)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right font-bold tabular-nums text-emerald-700">
                              {formatBRL(s.tax2033Monthly)}
                            </td>
                            <td className="px-2 py-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteScenario(s.id)}
                                aria-label={`Remover cenário ${s.clientName}`}
                                className="cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await exportMultiScenariosToExcel(savedScenarios);
                          setExportStatus('Comparativo multi-cenários baixado em Excel (.xlsx).');
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" />
                        Exportar Comparativo Excel
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await exportMultiScenariosToPdf(savedScenarios);
                          setExportStatus('Comparativo multi-cenários baixado em PDF (A4 paisagem).');
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <FileText className="h-3.5 w-3.5 text-emerald-700" />
                        Exportar Comparativo PDF
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearScenarios}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-rose-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Limpar salvos
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
          </div>
        ) : (
          /* MODO 2: SIMPLES NACIONAL HÍBRIDO */
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="mb-5 flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Simples Nacional na Reforma</h2>
                  <p className="text-xs text-slate-600">DAS tradicional × CBS/IBS por fora (cenário pleno)</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="simp-rev" className="block text-xs font-semibold text-slate-700">
                    Faturamento Mensal do Mês Analisado
                  </label>
                  <CurrencyInput
                    id="simp-rev"
                    value={simplesRevenue}
                    onChange={(v) => {
                      setSimplesRevenue(v);
                      setMonthlyRevenue(v);
                    }}
                    error={simplesRevError}
                    size="lg"
                  />
                </div>

                {/* Período de Apuração (PA) e Vigência da Tabela */}
                <details
                  open={simplesAdvancedOpen}
                  onToggle={(e) => setSimplesAdvancedOpen(e.currentTarget.open)}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                >
                  <summary className="cursor-pointer select-none text-xs font-semibold text-slate-800 hover:text-emerald-800">
                    Parâmetros avançados (tabela {simplesPeriod}, PA, RBT12/RBA/RBAA e abertura)
                  </summary>
                  <div className="mt-3 space-y-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                  <div className="grid grid-cols-1 gap-2.5">
                    <div>
                      <label htmlFor="simp-period" className="block text-xs font-semibold text-slate-700">
                        Ano / Tabela do Simples
                      </label>
                      <select
                        id="simp-period"
                        value={simplesPeriod}
                        onChange={(e) => setSimplesPeriod(e.target.value as SimplesTablePeriod)}
                        className="mt-1 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                      >
                        <option value="2026">2026 — LC nº 123/2006 (oficial)</option>
                        <option value="2027">2027 — CGSN 196 e 199/2026 (CBS + IBS)</option>
                        <option value="2028">2028 — CGSN 196 e 199/2026 (transição)</option>
                        <option value="2029">2029 — Transição proj. (ISS 4,5% / IBS 10%)</option>
                        <option value="2030">2030 — Transição proj. (ISS 4,0% / IBS 20%)</option>
                        <option value="2031">2031 — Transição proj. (ISS 3,5% / IBS 30%)</option>
                        <option value="2032">2032 — Transição proj. (ISS 3,0% / IBS 40%)</option>
                        <option value="2033">2033 — Pleno proj. (depende regulamentação)</option>
                      </select>
                      <p className="mt-1 text-[11px] leading-snug text-slate-600">
                        Anos 2029–2033 refletem o cronograma EC 132/2023 + Res. CGSN 199/2026 como projeção indicativa (status INDETERMINADO até resolução final do CGSN).
                      </p>
                    </div>
                    <div>
                      <label htmlFor="simp-pa-month" className="block text-xs font-semibold text-slate-700">
                        Mês do Período de Apuração (PA)
                      </label>
                      <select
                        id="simp-pa-month"
                        value={simplesPaMonth}
                        onChange={(e) => {
                          const nextMonth = Number(e.target.value);
                          setSimplesPaMonth(nextMonth);
                          if (simplesSublimitExcessMonth !== null && simplesSublimitExcessMonth > nextMonth) {
                            setSimplesSublimitExcessMonth(nextMonth);
                          }
                          if (simplesCeilingExcessMonth !== null && simplesCeilingExcessMonth > nextMonth) {
                            setSimplesCeilingExcessMonth(nextMonth);
                          }
                        }}
                        className="mt-1 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                      >
                        {[
                          '01 — Janeiro',
                          '02 — Fevereiro',
                          '03 — Março',
                          '04 — Abril',
                          '05 — Maio',
                          '06 — Junho',
                          '07 — Julho',
                          '08 — Agosto',
                          '09 — Setembro',
                          '10 — Outubro',
                          '11 — Novembro',
                          '12 — Dezembro',
                        ].map((label, idx) => (
                          <option key={label} value={idx + 1}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <p className="text-xs leading-snug text-slate-700">
                    <strong>Janela legal da RBT12 ({simples.paLabel}):</strong> {simples.rbt12WindowLabel}
                  </p>
                  <p className="text-xs leading-snug text-slate-600">
                    {simples.simplesTableLegalNote}
                  </p>
                </div>

                {/* Apuração de RBT12 (faixa DAS), RBA (ano corrente) e RBAA (ano anterior) */}
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">
                      RBT12 (faixa DAS), RBA ({simplesPaYear}) e RBAA ({simplesPaYear - 1})
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200 tabular-nums">
                      {simplesRbt12Mode === 'estimado-mensal'
                        ? `Projeção (12× mensal): ${formatBRL(simples.rba)}`
                        : `RBT12 ${formatBRL(simples.rbt12)} • RBA real ${formatBRL(simples.rba)}`}
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Método de apuração de RBT12 e RBA"
                    className="grid grid-cols-2 gap-1.5"
                  >
                    <button
                      type="button"
                      role="radio"
                      aria-checked={simplesRbt12Mode === 'estimado-mensal'}
                      onClick={() => setSimplesRbt12Mode('estimado-mensal')}
                      className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all ${
                        simplesRbt12Mode === 'estimado-mensal'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      Estimar (mês × 12)
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={simplesRbt12Mode === 'manual'}
                      onClick={() => {
                        if (simplesRbt12Mode !== 'manual' && parsedSimplesRev) {
                          const annualStr = (parsedSimplesRev * 12).toFixed(2).replace('.', ',');
                          setSimplesRbt12ManualStr(annualStr);
                          setSimplesRbaManualStr(annualStr);
                        }
                        setSimplesRbt12Mode('manual');
                      }}
                      className={`cursor-pointer rounded-lg border px-2.5 py-2 text-xs font-semibold transition-all ${
                        simplesRbt12Mode === 'manual'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300'
                      }`}
                    >
                      Informar RBT12 / RBA reais
                    </button>
                  </div>

                  {simplesRbt12Mode === 'manual' ? (
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor="simp-rbt12-manual"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          RBT12 — {simples.rbt12WindowRule === '12-meses-anteriores-ao-mes-anterior'
                            ? '12 meses anteriores ao mês anterior ao PA (define faixa do DAS)'
                            : simples.rbt12WindowRule === 'proporcional-inicio-atividade'
                              ? 'receita proporcionalizada de início de atividade (define faixa do DAS)'
                              : '12 meses imediatamente anteriores ao PA (define faixa do DAS)'}
                        </label>
                        <CurrencyInput
                          id="simp-rbt12-manual"
                          value={simplesRbt12ManualStr}
                          onChange={setSimplesRbt12ManualStr}
                          error={simplesRbt12Error}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="simp-rba-manual"
                          className="block text-xs font-semibold text-slate-700"
                        >
                          RBA ({simplesPaYear}) — acumulado no ano-calendário até o PA (sublimite {formatBRL(simples.effectiveSublimit)} / teto {formatBRL(simples.effectiveGeneralCeiling)})
                        </label>
                        <CurrencyInput
                          id="simp-rba-manual"
                          value={simplesRbaManualStr}
                          onChange={setSimplesRbaManualStr}
                          error={simplesRbaError}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs leading-snug text-slate-600">
                      <strong>Premissa estimada:</strong> {simples.rbt12MethodNote}
                    </p>
                  )}

                  {/* RBAA (Ano-calendário Anterior) — sempre disponível se não for ano de abertura */}
                  {!simples.isOpeningYear && (
                    <div className="border-t border-slate-200/80 pt-2.5">
                      <label
                        htmlFor="simp-rbaa-manual"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        RBAA ({simplesPaYear - 1}) — acumulado no ano-calendário anterior (obrigatória p/ conclusão)
                      </label>
                      <CurrencyInput
                        id="simp-rbaa-manual"
                        value={simplesRbaaManualStr}
                        onChange={(v) => {
                          setSimplesRbaaManualStr(v);
                          if (v.trim()) setSimplesRbaaConfirmedNoExcess(false);
                        }}
                        placeholder="Informe o valor ou confirme abaixo"
                        error={simplesRbaaError}
                      />
                      <label className="mt-2 flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={simplesRbaaConfirmedNoExcess}
                          onChange={(e) => setSimplesRbaaConfirmedNoExcess(e.target.checked)}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-slate-300 text-emerald-600"
                        />
                        <span>
                          Confirmo que a RBAA de {simplesPaYear - 1} não ultrapassou sublimite ({formatBRL(simples.rbaaEffectiveSublimit)}) nem limite geral ({formatBRL(simples.rbaaEffectiveCeiling)}).
                        </span>
                      </label>
                      <p className="mt-1 text-xs leading-snug text-slate-600">
                        Verifica separadamente sublimite ({formatBRL(simples.rbaaEffectiveSublimit)}) e limite geral ({formatBRL(simples.rbaaEffectiveCeiling)}) de {simplesPaYear - 1}, cujos efeitos vigoram desde 01/01/{simplesPaYear}.
                      </p>
                    </div>
                  )}

                  {/* Data de início de atividade (proporcionalização — Art. 3º §§ 2º, 10–12 LC 123/2006) */}
                  <div className="border-t border-slate-200/80 pt-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="simp-start-date"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Início de atividade (opcional — para empresa aberta em {simplesPaYear} ou {simplesPaYear - 1})
                      </label>
                      {simplesActivityStartDate && (
                        <button
                          type="button"
                          onClick={() => setSimplesActivityStartDate('')}
                          className="cursor-pointer text-xs font-semibold text-slate-600 underline hover:text-rose-600"
                        >
                          Limpar
                        </button>
                      )}
                    </div>
                    <input
                      id="simp-start-date"
                      type="date"
                      value={simplesActivityStartDate}
                      onChange={(e) => setSimplesActivityStartDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
                    />
                    {simples.proportionalizationNote ? (
                      <p className="mt-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1.5 text-xs leading-snug text-emerald-950">
                        {simples.proportionalizationNote}
                      </p>
                    ) : (
                      <p className="mt-1 text-xs leading-snug text-slate-600">
                        Aplica limites proporcionais (R$ 300 mil e R$ 400 mil × meses ativos) e verifica retroatividade em caso de excesso &gt; 20%.
                      </p>
                    )}
                  </div>
                </div>

                {/* Mês do excesso > 20% quando necessário para efeito temporal exato (não aplicar no próprio mês) */}
                {!simples.isOpeningYear &&
                  !simples.previousYearSublimitExceeded &&
                  simples.rba > simples.effectiveSublimitTolerance20 &&
                  simplesPaMonth >= 2 && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs">
                      <label
                        htmlFor="simp-sublimit-excess-month"
                        className="block font-bold text-amber-950"
                      >
                        Mês em que a RBA superou {formatBRL(simples.effectiveSublimitTolerance20)} (&gt; 20% do sublimite) *
                      </label>
                      <select
                        id="simp-sublimit-excess-month"
                        value={simplesSublimitExcessMonth ?? ''}
                        onChange={(e) =>
                          setSimplesSublimitExcessMonth(
                            e.target.value ? Number(e.target.value) : null,
                          )
                        }
                        className="mt-1.5 w-full cursor-pointer rounded-xl border border-amber-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                      >
                        <option value="">Não informado (resultado fica INDETERMINADO)</option>
                        {Array.from({ length: simplesPaMonth }, (_, i) => i + 1).map((m) => (
                          <option key={m} value={m}>
                            {String(m).padStart(2, '0')}/{simplesPaYear}
                            {m === simplesPaMonth ? ' (próprio mês do PA — efeito só no mês seguinte)' : ' (mês anterior — efeito já ativo neste PA)'}
                          </option>
                        ))}
                      </select>
                      <p className="mt-1 text-xs leading-snug text-amber-900">
                        Pela LC nº 123/2006 (Art. 20, §1º-A, II), o impedimento por excesso &gt; 20% começa no <strong>mês subsequente</strong>, nunca no próprio mês do excesso.
                      </p>
                    </div>
                  )}

                {!simples.isOpeningYear &&
                  !simples.previousYearCeilingExceeded &&
                  simples.rba > simples.effectiveGeneralCeilingTolerance20 &&
                  simplesPaMonth >= 2 && (
                    <div className="rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-xs">
                      <label
                        htmlFor="simp-ceiling-excess-month"
                        className="block font-bold text-rose-950"
                      >
                        Mês em que a RBA superou {formatBRL(simples.effectiveGeneralCeilingTolerance20)} (&gt; 20% do limite geral)
                      </label>
                      <select
                        id="simp-ceiling-excess-month"
                        value={simplesCeilingExcessMonth ?? ''}
                        onChange={(e) =>
                          setSimplesCeilingExcessMonth(
                            e.target.value ? Number(e.target.value) : null,
                          )
                        }
                        className="mt-1.5 w-full cursor-pointer rounded-xl border border-rose-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900"
                      >
                        <option value="">Não informado</option>
                        {Array.from({ length: simplesPaMonth }, (_, i) => i + 1).map((m) => (
                          <option key={m} value={m}>
                            {String(m).padStart(2, '0')}/{simplesPaYear}
                            {m === simplesPaMonth ? ' (próprio mês do PA — último DAS antes da exclusão)' : ' (mês anterior — já excluído neste PA)'}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                {/* Horizonte temporal (regra dos 20% — LC 123/2006) */}
                <div>
                  <label htmlFor="simp-horizon" className="block text-xs font-semibold text-slate-700">
                    Horizonte analisado (efeitos de sublimite e exclusão)
                  </label>
                  <select
                    id="simp-horizon"
                    value={simplesHorizon}
                    onChange={(e) => setSimplesHorizon(e.target.value as SimplesAnalysisHorizon)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="ano-corrente">
                      {simples.paLabel} (ano-calendário em curso)
                    </option>
                    <option value="ano-seguinte">
                      Ano-calendário seguinte (a partir de 01/01/{simplesPaYear + 1} — aplica excessos ≤ 20%)
                    </option>
                  </select>
                  <p className="mt-1 text-xs leading-snug text-slate-600">
                    Excessos de até 20% só produzem efeito em 1º de janeiro do ano seguinte; excessos &gt; 20% valem no mês subsequente (ou retroativamente no ano de início de atividade).
                  </p>
                </div>
                  </div>
                </details>

                {simples.externalSubnationalAppliesNow && !simples.simplesCeilingExceeded && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs">
                    <label
                      htmlFor="simp-ext-sub-rate"
                      className="block font-bold text-amber-950"
                    >
                      Obrigatório neste período — Alíquota externa de{' '}
                      {simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} (%) fora do DAS *
                    </label>
                    <input
                      ref={extSubRateInputRef}
                      id="simp-ext-sub-rate"
                      type="text"
                      inputMode="decimal"
                      value={simplesExternalSubRateStr}
                      placeholder={simplesAnexo === 'anexo1' ? 'Ex.: 18' : 'Ex.: 5'}
                      aria-invalid={Boolean(
                        simplesExternalSubRateError || simples.requiresExternalSubnationalRate,
                      )}
                      onChange={(e) =>
                        setSimplesExternalSubRateStr(sanitizeRateInput(e.target.value))
                      }
                      className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        simplesExternalSubRateError || simples.requiresExternalSubnationalRate
                          ? 'border-rose-400 bg-rose-50/40'
                          : 'border-amber-300 bg-white'
                      }`}
                    />
                    {simplesExternalSubRateError ? (
                      <p role="alert" className="mt-1 font-medium text-rose-600">
                        {simplesExternalSubRateError}
                      </p>
                    ) : simples.requiresExternalSubnationalRate ? (
                      <p role="alert" className="mt-1 font-medium text-amber-950">
                        Falta informar a alíquota externa de {simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} para calcular e liberar a recomendação (não substituímos por 0%).
                      </p>
                    ) : (
                      <p className="mt-1 text-xs leading-snug text-amber-900">
                        Alíquota externa aplicada fora do DAS no cenário Por Dentro ({formatPercentBR(simples.externalSubnationalRateApplied ?? 0, 2)}).
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="simp-anexo" className="block text-xs font-semibold text-slate-700">
                    Anexo do Simples Nacional
                  </label>
                  <select
                    id="simp-anexo"
                    value={simplesAnexo}
                    onChange={(e) => setSimplesAnexo(e.target.value as SimplesAnexoReforma)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(SIMPLES_ANEXO_LABELS) as SimplesAnexoReforma[]).map((k) => (
                      <option key={k} value={k}>
                        {SIMPLES_ANEXO_LABELS[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="simp-purch" className="block text-xs font-semibold text-slate-700">
                    Compras com crédito de CBS/IBS / mês
                  </label>
                  <CurrencyInput
                    id="simp-purch"
                    value={simplesPurchases}
                    onChange={(v) => {
                      setSimplesPurchases(v);
                      setCreditablePurchases(v);
                    }}
                    error={simplesPurchError}
                  />
                </div>

                <div>
                  <label htmlFor="simp-clients" className="block text-xs font-semibold text-slate-700">
                    Perfil predominante dos clientes
                  </label>
                  <select
                    id="simp-clients"
                    value={clientType}
                    onChange={(e) => setClientType(e.target.value as 'b2b' | 'b2c')}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="b2b">Empresas (B2B — aproveitam crédito)</option>
                    <option value="b2c">Consumidor final (B2C — pessoa física)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="simp-pricing" className="block text-xs font-semibold text-slate-700">
                    Política de preço no Simples Híbrido
                  </label>
                  <select
                    id="simp-pricing"
                    value={pricingMode}
                    onChange={(e) => setPricingMode(e.target.value as SimplesPricingMode)}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    <option value="manter-margem">Preservar margem líquida (repassa IVA por fora)</option>
                    <option value="mesmo-preco">Manter preço bruto (empresa absorve a diferença)</option>
                  </select>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {pricingMode === 'manter-margem'
                      ? 'Convenção: o valor digitado acima é o faturamento no Simples Por Dentro; no Híbrido, o CBS/IBS é calculado por fora sobre a base ajustada para manter o mesmo lucro líquido da empresa.'
                      : 'Convenção: o mesmo valor digitado acima é usado como preço bruto total da nota nos dois cenários (no Híbrido, o imposto por fora é absorvido na margem).'}
                  </p>
                </div>

                <div>
                  <label htmlFor="simp-sector" className="block text-xs font-semibold text-slate-700">
                    Enquadramento Setorial (LC 214/2025)
                  </label>
                  <select
                    id="simp-sector"
                    value={sectorReduction}
                    onChange={(e) => {
                      setSectorReduction(e.target.value as SectorReduction);
                      setActivePresetId(null);
                    }}
                    className="mt-1.5 w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                  >
                    {(Object.keys(SECTOR_REDUCTION_SHORT) as SectorReduction[]).map((k) => (
                      <option key={k} value={k}>
                        {SECTOR_REDUCTION_SHORT[k]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
                  <div>
                    <label htmlFor="simp-cbs-rate" className="block text-xs font-semibold text-slate-700">
                      CBS ref. (%)
                    </label>
                    <input
                      id="simp-cbs-rate"
                      type="text"
                      inputMode="decimal"
                      value={cbsRefStr}
                      aria-invalid={Boolean(cbsError)}
                      onChange={(e) => setCbsRefStr(sanitizeRateInput(e.target.value))}
                      className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        cbsError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                      }`}
                    />
                  </div>
                  <div>
                    <label htmlFor="simp-ibs-rate" className="block text-xs font-semibold text-slate-700">
                      IBS est. (%)
                    </label>
                    <input
                      id="simp-ibs-rate"
                      type="text"
                      inputMode="decimal"
                      value={ibsRefStr}
                      aria-invalid={Boolean(ibsError)}
                      onChange={(e) => setIbsRefStr(sanitizeRateInput(e.target.value))}
                      className={`mt-1.5 w-full rounded-xl border px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none ${
                        ibsError ? 'border-rose-400 bg-rose-50/40' : 'border-slate-200 bg-white'
                      }`}
                    />
                  </div>
                </div>
                {(cbsError || ibsError) && (
                  <p role="alert" className="text-xs font-medium text-rose-600">
                    {cbsError || ibsError}
                  </p>
                )}

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  <strong>Atenção MEI:</strong> o MEI permanece no DAS fixo mensal e não adere ao Simples Híbrido, exceto se desenquadrar para ME.
                </div>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-7">
              <StickyResultBar
                targetRef={resultCardRef}
                enabled={simplesReady && simples.isConclusive}
                primaryLabel={
                  simples.porDentroExternalSubnationalTax > 0
                    ? 'Por Dentro (DAS + externo)'
                    : 'Simples Por Dentro (DAS)'
                }
                primaryValue={`${formatBRL(simples.porDentroTotalTax)}/mês`}
                secondaryLabel={
                  clientType === 'b2c' ? 'Híbrido — Preço final B2C' : 'Híbrido — Custo líq. B2B'
                }
                secondaryValue={`${formatBRL(
                  clientType === 'b2c'
                    ? simples.hibridoFinalPriceForCustomer
                    : simples.hibridoNetPriceForB2B,
                )}/mês`}
              />
              {simples.simplesCeilingWarning && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-950"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                  <div className="min-w-0 space-y-1.5">
                    <p className="font-bold text-rose-950">
                      {simples.simplesImmediateExclusion
                        ? `Acima do teto +20%: exclusão do Simples ${
                            simples.simplesExclusionStartLabel
                              ? `a partir de ${simples.simplesExclusionStartLabel}`
                              : 'obrigatória'
                          } — alternativas do Simples não recomendadas.`
                        : `Acima do limite geral do Simples${
                            simples.simplesExclusionStartLabel
                              ? ` (${simples.simplesExclusionStartLabel})`
                              : ''
                          } — planeje Lucro Presumido ou Real.`}
                    </p>
                    <details className="group">
                      <summary className="cursor-pointer select-none font-semibold text-rose-900 underline decoration-rose-400 underline-offset-2 hover:text-rose-950">
                        Entenda a regra e o que informar
                      </summary>
                      <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed text-rose-950/90">
                        <li>
                          <strong>Regra:</strong> {simples.simplesCeilingWarning}
                        </li>
                        <li>
                          <strong>A partir de quando:</strong>{' '}
                          {simples.simplesExclusionStartLabel ?? 'conforme excesso apurado'}.
                        </li>
                        <li>
                          <strong>Efeito na comparação:</strong> recomendações Por Dentro × Híbrido ficam bloqueadas porque pressupõem permanência no Simples.
                        </li>
                      </ul>
                    </details>
                  </div>
                </div>
              )}
              {simples.sublimitWarning && !simples.simplesCeilingExceeded && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                  <div className="min-w-0 space-y-1.5">
                    <p className="font-bold text-amber-950">
                      {simples.requiresSublimitExcessMonth
                        ? `RBA acima do sublimite +20%: informe o mês do excesso para saber se ${simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} já sai do DAS.`
                        : simples.subnationalRemainsInDasThisYear
                          ? `Acima do sublimite: ${simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} segue no DAS neste PA e sai ${simples.sublimitEffectStartLabel ?? 'no próximo período'}.`
                          : simples.requiresExternalSubnationalRate
                            ? `Acima do sublimite: ${simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} fora do DAS (${simples.sublimitEffectStartLabel ?? 'ativo'}) — informe a alíquota externa.`
                            : `Acima do sublimite: ${simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} externo (${simples.sublimitEffectStartLabel ?? 'ativo'}) computado fora do DAS.`}
                    </p>
                    <details className="group">
                      <summary className="cursor-pointer select-none font-semibold text-amber-900 underline decoration-amber-500 underline-offset-2 hover:text-amber-950">
                        Entenda a regra e o que informar
                      </summary>
                      <ul className="mt-2 list-disc space-y-1 pl-4 leading-relaxed text-amber-950/90">
                        <li>
                          <strong>Regra:</strong> {simples.sublimitWarning}
                        </li>
                        <li>
                          <strong>A partir de quando:</strong>{' '}
                          {simples.sublimitEffectStartLabel ?? 'conforme mês do excesso/ano seguinte'}.
                        </li>
                        <li>
                          <strong>O que informar para destravar:</strong>{' '}
                          {simples.requiresSublimitExcessMonth
                            ? 'mês em que a RBA ultrapassou +20% do sublimite.'
                            : simples.requiresExternalSubnationalRate
                              ? `alíquota externa de ${simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} (%) recolhida fora do DAS.`
                              : 'revise RBA/RBAA ou alterne o horizonte para o ano seguinte.'}
                        </li>
                      </ul>
                    </details>
                    {simples.subnationalRemainsInDasThisYear && (
                      <button
                        type="button"
                        onClick={() => setSimplesHorizon('ano-seguinte')}
                        className="cursor-pointer font-bold text-amber-950 underline hover:text-emerald-800"
                      >
                        Simular efeito no ano-calendário seguinte (a partir de 1º/jan) →
                      </button>
                    )}
                  </div>
                </div>
              )}
              <div
                ref={resultCardRef}
                className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm"
              >
                {!simplesReady ? (
                  <div className="py-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-200">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Aguardando parâmetros válidos
                    </span>
                    <p className="mt-2.5 text-lg font-bold text-white">
                      Informe faturamento maior que R$ 0,00, RBT12 válido e alíquotas entre 0% e 100%
                    </p>
                  </div>
                ) : simples.simulationStatus === 'simples-nao-aplicavel' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/40 bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-200">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        {simples.simulationStatusLabel}
                      </span>
                      <span className="text-xs text-slate-300 tabular-nums">
                        RBA: <strong className="text-white">{formatBRL(simples.rba)}</strong> • RBT12:{' '}
                        <strong className="text-white">{formatBRL(simples.rbt12)}</strong>
                      </span>
                    </div>

                    <h2 className="text-xl font-bold tracking-tight text-rose-200 sm:text-2xl">
                      {simples.previousYearCeilingExceeded
                        ? `Excluída desde 01/01/${simples.paYear} pela RBAA de ${simples.paYear - 1} — Simples não aplicável`
                        : simples.simplesExclusionEffectTiming === 'retroativo-inicio-atividade'
                          ? 'Exclusão RETROATIVA ao início de atividade (> 20% proporcional) — Simples não aplicável'
                          : simples.simplesImmediateExclusion
                            ? simples.simplesExcludedInCurrentPa === false
                              ? `Excesso > 20% no próprio ${simples.paLabel} — último DAS antes da exclusão em ${simples.simplesExclusionStartLabel}`
                              : `Exclusão obrigatória a partir de ${simples.simplesExclusionStartLabel} — Simples não aplicável`
                            : `Exclusão obrigatória em 01/01/${simples.paYear + 1} (> limite geral) — recomendação do Simples bloqueada`}
                    </h2>

                    <div className="rounded-xl border border-white/15 bg-white/5 p-4 text-xs leading-relaxed text-slate-200 space-y-1.5">
                      <p>
                        <strong className="text-white">Situação no {simples.paLabel}:</strong>{' '}
                        {simples.simplesExcludedInCurrentPa === true
                          ? 'Empresa já excluída do Simples Nacional neste PA.'
                          : simples.simplesExcludedInCurrentPa === false
                            ? 'Empresa ainda recolhe o DAS neste PA (com acréscimo de 20% sobre a parcela excedente — Art. 18, §16-A), mas a exclusão já está determinada.'
                            : 'Informe o mês do excesso (> 20%) ao lado para saber se este PA ainda recolhe o último DAS ou já está excluído.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMonthlyRevenue(simplesRevenue);
                          setCreditablePurchases(simplesPurchases);
                          setCurrentRegime(
                            simplesAnexo === 'anexo1' ? 'presumido-comercio' : 'presumido-servicos',
                          );
                          setMode('transicao');
                        }}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-emerald-400"
                      >
                        <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                        Simular Lucro Presumido / Lucro Real na aba Transição
                      </button>
                    </div>
                  </div>
                ) : simples.simulationStatus === 'pendente-informacao' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        {simples.simulationStatusLabel}
                      </span>
                      <span className="text-xs text-slate-300 tabular-nums">
                        RBA: <strong className="text-white">{formatBRL(simples.rba)}</strong> • RBT12:{' '}
                        <strong className="text-white">{formatBRL(simples.rbt12)}</strong>
                      </span>
                    </div>

                    <h2 className="text-xl font-bold tracking-tight text-amber-200 sm:text-2xl">
                      Status: INDETERMINADO —{' '}
                      {simples.requiresSublimitExcessMonth
                        ? 'informe o mês do excesso (> 20% do sublimite)'
                        : simples.requiresExternalSubnationalRate
                          ? `informe a alíquota externa de ${simplesPeriod === '2033' ? 'IBS' : simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'}`
                          : 'corrija os dados pendentes ou inconsistentes'}
                    </h2>

                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-100">
                      <p className="font-bold text-white">Exatamente o que está faltando para concluir o cálculo:</p>
                      <ul className="mt-1.5 list-disc space-y-1 pl-4">
                        {simples.missingFields.map((field) => (
                          <li key={field}>{field}</li>
                        ))}
                      </ul>
                    </div>

                    {simples.requiresExternalSubnationalRate && (
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            extSubRateInputRef.current?.focus();
                            extSubRateInputRef.current?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'center',
                            });
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300"
                        >
                          Informar alíquota externa e recalcular
                        </button>
                      </div>
                    )}
                  </div>
                ) : simples.simulationStatus === 'depende-regulamentacao' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/20 px-3 py-1 text-xs font-bold text-indigo-200">
                        <Info className="h-3.5 w-3.5" aria-hidden="true" />
                        {simples.simulationStatusLabel}
                      </span>
                      <span className="text-xs text-slate-300 tabular-nums">
                        {simples.paLabel} • RBT12: <strong className="text-white">{formatBRL(simples.rbt12)}</strong>
                      </span>
                    </div>

                    <h2 className="text-xl font-bold tracking-tight text-indigo-200 sm:text-2xl">
                      {simples.isJanFeb2027Deferred
                        ? `Status: INDETERMINADO (${simples.paLabel}) — harmonização operacional pendente`
                        : `Status: INDETERMINADO (${simples.simplesPeriod}) — depende de regulamentação futura`}
                    </h2>

                    <p className="text-sm leading-relaxed text-slate-200">{simples.summaryReason}</p>

                    {simples.janFeb2027Treatment && (
                      <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-50">
                        <p className="font-bold text-white">
                          Tratamento de jan–fev/2027 (Comunicado RFB/CGIBS + Ato Conjunto nº 15/2026):
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4">
                          <li>{simples.janFeb2027Treatment.simplesPuro}</li>
                          <li>{simples.janFeb2027Treatment.simplesHibrido}</li>
                          <li>{simples.janFeb2027Treatment.regimeRegular}</li>
                          <li>{simples.janFeb2027Treatment.atoConjunto15Note}</li>
                        </ul>
                      </div>
                    )}

                    <div className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 p-3.5 text-xs text-indigo-100">
                      <strong className="text-white">
                        {simples.isJanFeb2027Deferred
                          ? 'Partilha aplicada (legada 2026):'
                          : 'Partilha projetada (indicativa):'}
                      </strong>{' '}
                      {simples.dasConsumptionBreakdownLabel}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="min-w-0 rounded-xl bg-white/10 p-4">
                        <span className="text-xs font-semibold uppercase text-slate-300">
                          {simples.isJanFeb2027Deferred
                            ? 'Referência Por Dentro (DAS legado 2026)'
                            : `Projeção Por Dentro (DAS ${simples.simplesPeriod})`}
                        </span>
                        <p
                          title={formatBRL(simples.porDentroCompanyNet)}
                          className="mt-1.5 whitespace-nowrap text-[clamp(1rem,1.4vw,1.25rem)] font-bold text-white tabular-nums"
                        >
                          {formatCompactBRL(simples.porDentroCompanyNet)}/mês
                          <span className="sr-only"> ({formatBRL(simples.porDentroCompanyNet)} por mês)</span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-300">
                          Tributo estimado: {formatCompactBRL(simples.porDentroTotalTax)} ({formatPercentBR(simples.porDentroEffectiveBurdenPercent, 2)})
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl border border-indigo-400/30 bg-indigo-500/15 p-4">
                        <span className="text-xs font-semibold uppercase text-indigo-200">
                          {simples.isJanFeb2027Deferred
                            ? 'Referência Simples Híbrido (sem cobrança até 28/02/2027)'
                            : `Projeção Simples Híbrido (${simples.simplesPeriod})`}
                        </span>
                        <p
                          title={formatBRL(simples.hibridoCompanyNet)}
                          className="mt-1.5 whitespace-nowrap text-[clamp(1rem,1.4vw,1.25rem)] font-bold text-indigo-200 tabular-nums"
                        >
                          {formatCompactBRL(simples.hibridoCompanyNet)}/mês
                          <span className="sr-only"> ({formatBRL(simples.hibridoCompanyNet)} por mês)</span>
                        </p>
                        <p className="mt-0.5 text-xs text-indigo-100/90">
                          Nota: {formatBRL(simples.hibridoInvoicePrice)} • Tributo: {formatBRL(simples.hibridoTotalCompanyTax)}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300">
                      {simples.isJanFeb2027Deferred
                        ? 'Valores de referência sem recomendação definitiva até harmonização formal entre a vigência nominal das Resoluções CGSN nº 196/199 e o adiamento operacional para 01/03/2027.'
                        : `Valores meramente indicativos — sem recomendação definitiva até publicação das tabelas definitivas do CGSN e alíquotas finais para ${simples.simplesPeriod}.`}
                    </p>

                    <details className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-slate-200">
                      <summary className="cursor-pointer font-semibold text-white">
                        Ver status regulatório granular (6 dimensões)
                      </summary>
                      <dl className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(
                          [
                            ['Tabela de partilha', simples.regulatoryBreakdown.partitionTable],
                            ['Alíquotas de referência', simples.regulatoryBreakdown.referenceRates],
                            ['Limites e sublimites', simples.regulatoryBreakdown.thresholds],
                            ['Premissas econômicas', simples.regulatoryBreakdown.economicPremises],
                            ['Regras de crédito', simples.regulatoryBreakdown.creditRules],
                            ['Regras operacionais', simples.regulatoryBreakdown.operationalRules],
                          ] as const
                        ).map(([title, item]) => (
                          <div key={title} className="rounded-lg border border-white/10 bg-slate-900/50 p-2.5">
                            <dt className="flex flex-wrap items-center justify-between gap-1 font-semibold text-white">
                              <span>{title}</span>
                              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-indigo-100">
                                {item.status === 'vigente'
                                  ? 'Vigente'
                                  : item.status === 'transitoria-oficial'
                                    ? 'Transitória oficial'
                                    : item.status === 'projecao-estimada'
                                      ? 'Estimada'
                                      : 'Pendente'}
                              </span>
                            </dt>
                            <dd className="mt-1 text-slate-300">{item.label} — {item.detail}</dd>
                          </div>
                        ))}
                      </dl>
                    </details>
                  </div>
                ) : (
                  <>
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          simples.simulationStatus === 'completa'
                            ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                            : 'border-sky-400/40 bg-sky-500/20 text-sky-200'
                        }`}
                      >
                        {simples.simulationStatus === 'completa' ? (
                          <Check className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <Info className="h-3 w-3" aria-hidden="true" />
                        )}
                        {simples.simulationStatusLabel}
                      </span>
                      <span className="text-xs text-slate-200 tabular-nums">
                        {simplesRbt12Mode === 'estimado-mensal' ? (
                          <>
                            Projeção anual (12× mensal):{' '}
                            <strong className="text-white">{formatBRL(simples.rba)}</strong>
                          </>
                        ) : (
                          <>
                            RBT12: <strong className="text-white">{formatBRL(simples.rbt12)}</strong> • RBA real:{' '}
                            <strong className="text-white">{formatBRL(simples.rba)}</strong>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                      <span>
                        DAS efetivo: <strong className="text-white">{formatPercentBR(simples.dasEffectiveRate, 2)}</strong>
                        {simples.externalSubnationalRateApplied !== null && (
                          <>
                            {' '}
                            + {simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} externo{' '}
                            <strong className="text-white">
                              {formatPercentBR(simples.externalSubnationalRateApplied, 1)}
                            </strong>
                          </>
                        )}{' '}
                        • <strong className="text-white">{clientType.toUpperCase()}</strong> •{' '}
                        {pricingMode === 'manter-margem' ? 'Margem preservada' : 'Mesmo preço bruto'}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopySummary}
                        aria-live="polite"
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20"
                      >
                        {copyFeedback === 'copied' ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-300" />
                            Resumo copiado!
                          </>
                        ) : copyFeedback === 'failed' ? (
                          <>
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
                            Não foi possível copiar
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-emerald-300" />
                            Copiar resumo
                          </>
                        )}
                      </button>
                    </div>

                    <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-emerald-400">
                      {simples.recommended === 'HIBRIDO'
                        ? 'Simples Híbrido (CBS/IBS por fora) é mais competitivo'
                        : simples.recommended === 'POR_DENTRO'
                          ? 'Simples Tradicional (Por Dentro do DAS) compensa mais'
                          : 'Empate técnico — avalie exigência de crédito dos clientes'}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                      {simples.summaryReason}
                    </p>

                    {simples.estimatedPremises.length > 0 && (
                      <div className="mt-3 rounded-xl border border-sky-300/35 bg-sky-500/15 px-3.5 py-2.5 text-xs leading-relaxed text-sky-50">
                        <strong className="text-white">Premissas estimadas nesta simulação:</strong>{' '}
                        {simples.estimatedPremises.join(' ')}
                      </div>
                    )}

                    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="min-w-0 rounded-xl bg-white/10 p-4">
                        <span className="text-xs font-semibold uppercase text-slate-300">
                          Por Dentro ({simples.porDentroExternalSubnationalTax > 0 ? 'DAS + externo' : 'DAS tradicional'})
                        </span>
                        <p
                          title={formatBRL(simples.porDentroCompanyNet)}
                          className="mt-1.5 whitespace-nowrap text-[clamp(1rem,1.4vw,1.25rem)] font-bold text-white tabular-nums"
                        >
                          {formatCompactBRL(simples.porDentroCompanyNet)}/mês
                          <span className="sr-only"> ({formatBRL(simples.porDentroCompanyNet)} por mês)</span>
                        </p>
                        <p className="mt-0.5 text-xs text-slate-300">
                          Líquido da sua empresa ({formatPercentBR(simples.porDentroCompanyMarginPercent, 1)})
                        </p>
                        {clientType === 'b2c' ? (
                          <p className="mt-1.5 break-normal text-xs text-slate-300">
                            Preço final ao consumidor:{' '}
                            <strong className="whitespace-nowrap text-white" title={formatBRL(simples.porDentroFinalPriceForCustomer)}>
                              {formatCompactBRL(simples.porDentroFinalPriceForCustomer)}
                            </strong>
                          </p>
                        ) : (
                          <p className="mt-1.5 break-normal text-xs text-slate-300">
                            Custo líq. cliente B2B:{' '}
                            <strong className="whitespace-nowrap text-white" title={formatBRL(simples.porDentroNetPriceForB2B)}>
                              {formatCompactBRL(simples.porDentroNetPriceForB2B)}
                            </strong>
                          </p>
                        )}
                      </div>

                      <div className="min-w-0 rounded-xl border border-emerald-400/30 bg-emerald-500/20 p-4">
                        <span className="text-xs font-semibold uppercase text-emerald-200">
                          Simples Híbrido (Por Fora)
                        </span>
                        <p
                          title={formatBRL(simples.hibridoCompanyNet)}
                          className="mt-1.5 whitespace-nowrap text-[clamp(1rem,1.4vw,1.25rem)] font-bold text-emerald-300 tabular-nums"
                        >
                          {formatCompactBRL(simples.hibridoCompanyNet)}/mês
                          <span className="sr-only"> ({formatBRL(simples.hibridoCompanyNet)} por mês)</span>
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-100/90">
                          Líquido da sua empresa ({formatPercentBR(simples.hibridoCompanyMarginPercent, 1)})
                        </p>
                        {clientType === 'b2c' ? (
                          <p className="mt-1.5 break-words text-xs text-emerald-100/90">
                            Preço final ao consumidor:{' '}
                            <strong className="text-white">
                              {formatBRL(simples.hibridoFinalPriceForCustomer)}
                            </strong>
                          </p>
                        ) : (
                          <p className="mt-1.5 break-words text-xs text-emerald-100/90">
                            Custo líq. cliente B2B:{' '}
                            <strong className="text-white">{formatBRL(simples.hibridoNetPriceForB2B)}</strong>
                          </p>
                        )}
                      </div>
                    </div>

                    {simples.hibridoCreditSurplus > 0 && (
                      <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-3 text-xs text-amber-100">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                        <span>
                          <strong className="text-white">Saldo Credor Excedente (não é caixa imediato):</strong>{' '}
                          crédito potencial {formatBRL(simples.hibridoCreditPotential)}/mês (aproveitado no mês:{' '}
                          {formatBRL(simples.hibridoCreditUsable)}/mês) → saldo credor excedente de{' '}
                          <strong className="text-white tabular-nums">
                            {formatBRL(simples.hibridoCreditSurplus)}/mês
                          </strong>
                          , não somado ao caixa imediato da empresa (sujeito a compensação ou pedido de ressarcimento).
                        </span>
                      </div>
                    )}

                    <p className="mt-3 text-xs text-slate-300">
                      <strong className="text-white">Partilha aplicada ({simples.paLabel}):</strong>{' '}
                      {simples.dasConsumptionBreakdownLabel}
                    </p>

                    <p className="mt-1.5 text-xs text-slate-300">
                      Simulação Simples Nacional ({simples.simplesPeriod}) • Revisado em 26/12/2026
                    </p>

                    <details className="mt-3 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-slate-200">
                      <summary className="cursor-pointer font-semibold text-white">
                        Ver status regulatório granular (6 dimensões)
                      </summary>
                      <dl className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {(
                          [
                            ['Tabela de partilha', simples.regulatoryBreakdown.partitionTable],
                            ['Alíquotas de referência', simples.regulatoryBreakdown.referenceRates],
                            ['Limites e sublimites', simples.regulatoryBreakdown.thresholds],
                            ['Premissas econômicas', simples.regulatoryBreakdown.economicPremises],
                            ['Regras de crédito', simples.regulatoryBreakdown.creditRules],
                            ['Regras operacionais', simples.regulatoryBreakdown.operationalRules],
                          ] as const
                        ).map(([title, item]) => (
                          <div key={title} className="rounded-lg border border-white/10 bg-slate-900/50 p-2.5">
                            <dt className="flex flex-wrap items-center justify-between gap-1 font-semibold text-white">
                              <span>{title}</span>
                              <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-medium text-emerald-100">
                                {item.status === 'vigente'
                                  ? 'Vigente'
                                  : item.status === 'transitoria-oficial'
                                    ? 'Transitória oficial'
                                    : item.status === 'projecao-estimada'
                                      ? 'Estimada'
                                      : 'Pendente'}
                              </span>
                            </dt>
                            <dd className="mt-1 text-slate-300">{item.label} — {item.detail}</dd>
                          </div>
                        ))}
                      </dl>
                    </details>

                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3.5">
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={handleExportExcel}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 sm:flex-none"
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                        Baixar Excel (.xlsx)
                      </button>
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={handleExportPdf}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:border-slate-700 disabled:bg-slate-800 disabled:text-slate-400 sm:flex-none"
                      >
                        <FileText className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                        Relatório PDF
                        <Download className="h-3 w-3 opacity-80" aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}
              </div>

              {simplesReady && simples.isConclusive && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-700">
                    {clientType === 'b2c'
                      ? 'Decomposição B2C: Preço Final ao Consumidor, Carga e Margem'
                      : 'Decomposição B2B: Sua Empresa × Cliente PJ'}
                  </div>
                  <div className="divide-y divide-slate-100 text-sm">
                    <div className="flex justify-between px-5 py-3">
                      <span className="text-slate-700">
                        {clientType === 'b2c'
                          ? 'Preço final ao consumidor (Por Dentro → Híbrido)'
                          : 'Valor bruto da nota (Por Dentro → Híbrido)'}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatBRL(simples.porDentroFinalPriceForCustomer)} →{' '}
                        {formatBRL(simples.hibridoFinalPriceForCustomer)}
                      </span>
                    </div>
                    <div className="flex justify-between px-5 py-3">
                      <span className="text-slate-700">
                        {simples.porDentroExternalSubnationalTax > 0
                          ? `Por Dentro: DAS (${formatBRL(simples.porDentroDasTotal)}) + ${simplesAnexo === 'anexo1' ? 'ICMS' : 'ISS'} externo (${formatBRL(simples.porDentroExternalSubnationalTax)})`
                          : 'DAS tradicional (Por Dentro)'}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatBRL(simples.porDentroTotalTax)} (
                        {formatPercentBR(simples.porDentroEffectiveBurdenPercent, 2)})
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-4 px-5 py-3">
                      <span className="min-w-0 text-slate-700">
                        No Híbrido: DAS residual + CBS/IBS líquido (crédito aproveitado:{' '}
                        {formatBRL(simples.hibridoCreditUsable)})
                      </span>
                      <span className="shrink-0 whitespace-nowrap font-semibold text-slate-900 tabular-nums">
                        {formatBRL(simples.hibridoDasResidual)} + {formatBRL(simples.hibridoIvaPayable)} (
                        {formatPercentBR(simples.hibridoEffectiveBurdenPercent, 2)})
                      </span>
                    </div>
                    {clientType === 'b2c' ? (
                      <>
                        <div className="flex justify-between px-5 py-3">
                          <span className="text-slate-700">Margem líquida da empresa (Por Dentro → Híbrido)</span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatPercentBR(simples.porDentroCompanyMarginPercent, 1)} →{' '}
                            {formatPercentBR(simples.hibridoCompanyMarginPercent, 1)}
                          </span>
                        </div>
                        <div className="flex justify-between bg-slate-50/60 px-5 py-3.5 font-bold text-slate-900">
                          <span>Impacto do Híbrido no preço final ao consumidor (B2C)</span>
                          <span
                            className={`tabular-nums ${
                              simples.b2cFinalPriceDiffWithHibrido <= 0
                                ? 'text-emerald-700'
                                : 'text-rose-600'
                            }`}
                          >
                            {simples.b2cFinalPriceDiffWithHibrido > 0 ? '+' : ''}
                            {formatBRL(simples.b2cFinalPriceDiffWithHibrido)}/mês
                          </span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between px-5 py-3">
                          <span className="text-slate-700">Crédito transferido ao cliente B2B</span>
                          <span className="font-semibold text-emerald-700 tabular-nums">
                            {formatBRL(simples.porDentroClientCredit)} → {formatBRL(simples.hibridoClientCredit)}
                          </span>
                        </div>
                        <div className="flex justify-between bg-slate-50/60 px-5 py-3.5 font-bold text-slate-900">
                          <span>Economia líquida do cliente B2B com Híbrido</span>
                          <span
                            className={`tabular-nums ${
                              simples.b2bClientSavingsWithHibrido >= 0 ? 'text-emerald-700' : 'text-rose-600'
                            }`}
                          >
                            {simples.b2bClientSavingsWithHibrido >= 0 ? '+' : ''}
                            {formatBRL(simples.b2bClientSavingsWithHibrido)}/mês
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Base normativa do Simples Nacional e sublimite (LC 123/2006 + CGSN 140/2018 + CGSN 196/199 + LC 214/2025) */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Base legal e rastreabilidade (Simples Nacional, RBAA, PA, Início de Atividade e Transição)
                </h3>
                <ul className="mt-2.5 space-y-2.5 text-xs leading-relaxed text-slate-600">
                  {SIMPLES_LEGAL_REFERENCES.map((ref) => (
                    <li key={`${ref.norm}-${ref.device}`}>
                      <a
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-emerald-700 underline hover:text-emerald-800"
                      >
                        {ref.norm} — {ref.device}
                      </a>{' '}
                      <span className="text-xs font-medium text-slate-600">
                        ({ref.effectivePeriod})
                      </span>
                      : {ref.summary}
                      {ref.limitations && (
                        <span className="mt-0.5 block text-xs text-amber-800">
                          <strong>Limitação / Nota interpretativa:</strong> {ref.limitations}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Checklist prático de preparação por regime */}
        {((mode === 'transicao' && transitionReady) ||
          (mode === 'simples-hibrido' && simplesReady && simples.isConclusive)) && (
          <ReformaChecklist
            mode={mode}
            currentRegime={currentRegime}
            sectorReduction={sectorReduction}
            clientType={clientType}
            splitPayment2027={transition.splitPayment2027}
            hasCreditSurplus={
              mode === 'transicao'
                ? transition.creditSurplus2027 > 0 || transition.creditSurplus2033 > 0
                : simples.hibridoCreditSurplus > 0
            }
            recommendedHibrido={simples.recommended === 'HIBRIDO'}
          />
        )}

        <AdSlot slotId="utilia-reforma-abaixo-resumo" label="Publicidade" format="horizontal" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['reforma-tributaria']} />
      <RelatedTools currentToolId="reforma-tributaria" />
      <div className="mx-auto mt-4 max-w-5xl">
        <PageToc
          items={[
            { id: 'simulador', label: 'Voltar ao simulador' },
            { id: 'comparativo-multicliente', label: 'Comparativo multicliente' },
            { id: 'faq', label: 'Perguntas frequentes' },
          ]}
        />
      </div>
      <ToolFaq title="Dúvidas sobre a Reforma Tributária 2027 (CBS e IBS)" items={REFORMA_FAQ} />

      <div className="mx-auto mt-6 max-w-5xl">
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-relaxed text-slate-700">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <div className="space-y-2">
              <p className="font-semibold text-slate-900">
                Fontes oficiais e status normativo
              </p>
              <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
                <li>
                  <span className="mr-1.5 inline-block rounded bg-emerald-100 px-1.5 py-0.5 font-semibold text-emerald-900">
                    Vigente
                  </span>
                  <a
                    href="https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-emerald-700 underline hover:text-emerald-800"
                  >
                    EC nº 132/2023
                  </a>{' '}
                  (base constitucional da reforma do consumo),{' '}
                  <a
                    href="https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-emerald-700 underline hover:text-emerald-800"
                  >
                    LC nº 214/2025
                  </a>{' '}
                  (CBS, IBS e Imposto Seletivo),{' '}
                  <a
                    href="https://www.planalto.gov.br/ccivil_03/leis/LCP/Lcp227.htm"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-emerald-700 underline hover:text-emerald-800"
                  >
                    LC nº 227/2026
                  </a>{' '}
                  e{' '}
                  <a
                    href="https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-emerald-700 underline hover:text-emerald-800"
                  >
                    LC nº 123/2006
                  </a>{' '}
                  (Simples Nacional).
                </li>
                <li>
                  <span className="mr-1.5 inline-block rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900">
                    Transitória
                  </span>
                  Resoluções CGSN nº 140/2018, 196/2026 e 199/2026 (tabelas do Simples 2027–2028) e{' '}
                  <a
                    href="https://cgibs.gov.br/comite-gestor-do-ibs-e-receita-federal-emitem-comunicado-conjunto-sobre-adiamento-da-reforma-tributaria"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-emerald-700 underline hover:text-emerald-800"
                  >
                    Comunicado Conjunto RFB/CGIBS (23/12/2026)
                  </a>{' '}
                  / acordo STF nas ADIs 8.053 e 8.071 (início efetivo em 01/03/2027).
                </li>
                <li>
                  <span className="mr-1.5 inline-block rounded bg-sky-100 px-1.5 py-0.5 font-semibold text-sky-900">
                    Projeção
                  </span>
                  Cenário pleno de 2033 (IBS est. 16,0% para ilustrar a trava de 26,5%) e partilha definitiva do Simples sujeitos a regulamentação futura. Valide com um contador.
                </li>
              </ul>
              <p className="text-xs text-slate-600">
                Consulte também as{' '}
                <a
                  href="https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/reforma-tributaria-do-consumo/cartilhas"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-emerald-700 underline hover:text-emerald-800"
                >
                  Cartilhas Oficiais da Receita Federal
                </a>{' '}
                (CBS ref. 10,5% / 10,4% em 2027).
              </p>
            </div>
          </div>
        </div>
        <CalculationFeedbackBar toolName="Simulador da Reforma Tributária 2027" />
      </div>
    </div>
  );
}
