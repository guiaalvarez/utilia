import { CheckCircle2, Pencil, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import { RelatedTools } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { TOOL_GUIDES } from '../data/toolGuides';
import { ExportBar } from '../components/extrato/ExportBar';
import { FinancialInsightsPanel } from '../components/extrato/FinancialInsightsPanel';
import { FinancialSummary } from '../components/extrato/FinancialSummary';
import { HeroDropzone } from '../components/extrato/HeroDropzone';
import { LimpaExtratoChart } from '../components/extrato/LimpaExtratoChart';
import {
  SortDirection,
  SortField,
  TransactionTable,
} from '../components/extrato/TransactionTable';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  ALL_CATEGORIES,
  CategoryName,
  LoadedFileSummary,
  Transaction,
  TransactionType,
} from '../types/transaction';
import {
  trackExportDownload,
  trackFileImportSuccess,
  trackToolError,
} from '../utils/analytics';
import { copyToClipboard } from '../utils/clipboard';
import { formatBRL } from '../utils/extrato/cleaner';
import { exportToCsv, exportToExcel } from '../utils/extrato/exporter';
import { processBankFilesInWorker } from '../utils/extrato/extratoWorkerClient';
import { analyzeExtratoInsights } from '../utils/extrato/financialInsights';
import { PROCESSING_LIMITS, validateFileBatch } from '../utils/processingLimits';
import { getSampleParseResult } from '../utils/extrato/sampleData';
import {
  applyUserRulesToTransactions,
  createUserRule,
  loadUserRules,
  saveUserRules,
  updateUserRule,
  UserCategoryRule,
} from '../utils/extrato/userRules';

const EXTRATO_FAQ: FaqEntry[] = [
  {
    question: 'Quais bancos brasileiros funcionam no LimpaExtrato?',
    answer:
      'Compatível com OFX (SGML/ISO-8859-1 e XML) e CSV de Itaú, Bradesco, Banco do Brasil, Santander, Nubank, Caixa Econômica, Banco Inter, BTG Pactual, C6 Bank, Sicredi e Sicoob.',
  },
  {
    question: 'Os acentos e valores ficam corretos no Excel brasileiro?',
    answer:
      'Sim! Detectamos automaticamente UTF-8 vs ISO-8859-1 e separador "," vs ";". O Excel (.xlsx) sai formatado em R$ com aba de resumo, e o CSV sai em UTF-8 com BOM e ponto e vírgula.',
  },
  {
    question: 'Posso juntar extratos de vários meses ou contas diferentes?',
    answer:
      'Sim, basta arrastar vários arquivos .ofx e .csv ao mesmo tempo. Tudo é unificado, limpo e categorizado em uma única tabela editável.',
  },
];

export function LimpaExtratoPage() {
  usePageMeta({
    title: 'LimpaExtrato — Converter OFX e CSV para Excel Grátis | Utilia',
    description:
      'Converta e limpe extratos bancários OFX e CSV (Itaú, Bradesco, BB, Santander, Nubank e Caixa) em planilhas Excel (.xlsx) e CSV categorizadas. 100% no navegador.',
  });

  const [loadedFiles, setLoadedFiles] = useState<LoadedFileSummary[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'Todos' | TransactionType>('Todos');
  const [categoryFilter, setCategoryFilter] = useState<'Todas' | CategoryName>('Todas');
  const [sortField, setSortField] = useState<SortField>('isoDate');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [excludeInternalTransfers, setExcludeInternalTransfers] = useState(true);

  const [userRules, setUserRules] = useState<UserCategoryRule[]>(() => loadUserRules());
  const [rulePattern, setRulePattern] = useState('');
  const [ruleCategory, setRuleCategory] = useState<CategoryName>('Moradia e Contas');
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [showRulesPanel, setShowRulesPanel] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3500);
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const validFiles = incoming.filter((f) => {
        const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
        return ext === 'ofx' || ext === 'ofc' || ext === 'qfx' || ext === 'csv';
      });

      if (validFiles.length === 0) {
        setErrorMessage('Formato não suportado. Envie arquivos com extensão .ofx, .ofc ou .csv.');
        trackToolError('limpa-extrato', 'unsupported_format');
        return;
      }

      const validated = validateFileBatch(
        validFiles,
        loadedFiles.length,
        0,
        PROCESSING_LIMITS.limpaExtrato,
      );

      if (validated.accepted.length === 0) {
        setErrorMessage(
          validated.errors[0] ?? 'Nenhum arquivo válido encontrado dentro dos limites de segurança.',
        );
        trackToolError('limpa-extrato', 'limit');
        return;
      }

      const batchOutput = await processBankFilesInWorker(
        validated.accepted,
        PROCESSING_LIMITS.limpaExtrato.maxProcessingMs,
      );
      const newSummaries: LoadedFileSummary[] = [];
      const newTransactions: Transaction[] = [];
      const warnings: string[] = [...validated.errors, ...batchOutput.errors];

      for (const res of batchOutput.results) {
        if (res.transactions.length > 0) {
          newSummaries.push(res.fileSummary);
          newTransactions.push(...res.transactions);
        }
        if (res.fileSummary.warnings.length > 0) {
          warnings.push(`${res.fileSummary.fileName}: ${res.fileSummary.warnings.join(' ')}`);
        }
      }

      if (warnings.length > 0) setErrorMessage(warnings.slice(0, 5).join(' | '));

      if (newTransactions.length > 0) {
        const hasOfx = validated.accepted.some((f) => /\.(ofx|ofc|qfx)$/i.test(f.name));
        const hasCsv = validated.accepted.some((f) => /\.csv$/i.test(f.name));
        trackFileImportSuccess(
          'limpa-extrato',
          newSummaries.length,
          hasOfx && hasCsv ? 'mixed' : hasOfx ? 'ofx' : 'csv',
        );
        const existingFitKeys = new Set(
          transactions
            .filter((t) => t.fitId)
            .map((t) => `${t.fitId}|${t.isoDate}|${t.amount}`),
        );
        const deduped: Transaction[] = [];
        let skippedDuplicates = 0;

        for (const tx of newTransactions) {
          if (tx.fitId) {
            const key = `${tx.fitId}|${tx.isoDate}|${tx.amount}`;
            if (existingFitKeys.has(key)) {
              skippedDuplicates++;
              continue;
            }
            existingFitKeys.add(key);
          }
          deduped.push(tx);
        }

        setLoadedFiles((prev) => [...prev, ...newSummaries]);
        if (deduped.length > 0) {
          const { transactions: ruled } = applyUserRulesToTransactions(deduped, userRules);
          setTransactions((prev) => [...prev, ...ruled]);
        }
        showToast(
          skippedDuplicates > 0
            ? `${deduped.length} lançamentos importados (${skippedDuplicates} duplicado(s) ignorado(s)).`
            : `${deduped.length} lançamentos importados com sucesso.`,
        );
      }
    } catch (err) {
      trackToolError(
        'limpa-extrato',
        err instanceof Error && err.name === 'ProcessingTimeoutError' ? 'timeout' : 'corrupt_file',
      );
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Ocorreu um erro ao ler o arquivo. Verifique se o OFX ou CSV é válido.',
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    const sample = getSampleParseResult();
    const { transactions: ruled } = applyUserRulesToTransactions(sample.transactions, userRules);
    setLoadedFiles([sample.fileSummary]);
    setTransactions(ruled);
    setSearchQuery('');
    setTypeFilter('Todos');
    setCategoryFilter('Todas');
    trackFileImportSuccess('limpa-extrato', 1, 'sample');
    showToast('Extrato de exemplo carregado (12 lançamentos).');
  };

  const handleAddRule = (e: FormEvent) => {
    e.preventDefault();
    if (!rulePattern.trim()) return;
    const isEditing = Boolean(editingRuleId);
    const nextRules = editingRuleId
      ? updateUserRule(userRules, editingRuleId, rulePattern, ruleCategory)
      : createUserRule(userRules, rulePattern, ruleCategory);
    setUserRules(nextRules);
    saveUserRules(nextRules);
    setRulePattern('');
    setEditingRuleId(null);

    if (transactions.length > 0) {
      const { transactions: nextTxs, updatedCount } = applyUserRulesToTransactions(
        transactions,
        nextRules,
      );
      setTransactions(nextTxs);
      showToast(
        updatedCount > 0
          ? `Regra ${isEditing ? 'atualizada' : 'salva'} neste navegador e aplicada a ${updatedCount} lançamento(s).`
          : `Regra ${isEditing ? 'atualizada' : 'salva'} neste navegador para este e próximos extratos.`,
      );
    } else {
      showToast(
        `Regra ${isEditing ? 'atualizada' : 'salva'} neste navegador para seus próximos extratos.`,
      );
    }
  };

  const handleStartEditRule = (rule: UserCategoryRule) => {
    setEditingRuleId(rule.id);
    setRulePattern(rule.pattern);
    setRuleCategory(rule.category);
    setShowRulesPanel(true);
  };

  const handleRemoveRule = (ruleId: string) => {
    const nextRules = userRules.filter((r) => r.id !== ruleId);
    setUserRules(nextRules);
    saveUserRules(nextRules);
    if (editingRuleId === ruleId) {
      setEditingRuleId(null);
      setRulePattern('');
    }
    showToast('Regra removida.');
  };

  const handleClearRules = () => {
    setUserRules([]);
    saveUserRules([]);
    setEditingRuleId(null);
    setRulePattern('');
    showToast('Todas as regras salvas foram apagadas deste navegador.');
  };

  const handleRemoveFile = (fileId: string) => {
    setLoadedFiles((prev) => prev.filter((f) => f.id !== fileId));
    setTransactions((prev) => prev.filter((tx) => !tx.id.startsWith(`${fileId}-`)));
  };

  const handleClearAll = () => {
    setLoadedFiles([]);
    setTransactions([]);
    setSearchQuery('');
    setTypeFilter('Todos');
    setCategoryFilter('Todas');
    setErrorMessage(null);
  };

  const handleCategoryUpdate = (transactionId: string, newCategory: CategoryName) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === transactionId ? { ...tx, category: newCategory } : tx)),
    );
  };

  const handleSortChange = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'isoDate' ? 'desc' : 'asc');
    }
  };

  const availableCategories = useMemo(() => {
    const set = new Set<CategoryName>();
    for (const tx of transactions) set.add(tx.category);
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const filtered = transactions.filter((tx) => {
      if (typeFilter !== 'Todos' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'Todas' && tx.category !== categoryFilter) return false;
      if (q) {
        const hay = `${tx.date} ${tx.description} ${tx.rawDescription} ${tx.category} ${tx.bankName ?? ''} ${tx.sourceFile}`
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '');
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortField === 'isoDate') return a.isoDate.localeCompare(b.isoDate) * dir;
      if (sortField === 'amount') return (a.amount - b.amount) * dir;
      if (sortField === 'category') return a.category.localeCompare(b.category, 'pt-BR') * dir;
      return a.description.localeCompare(b.description, 'pt-BR') * dir;
    });
  }, [transactions, searchQuery, typeFilter, categoryFilter, sortField, sortDir]);

  const insights = useMemo(() => analyzeExtratoInsights(transactions), [transactions]);

  const handleRemoveTransactionIds = (ids: string[]) => {
    if (ids.length === 0) return;
    const toRemove = new Set(ids);
    setTransactions((prev) => prev.filter((t) => !toRemove.has(t.id)));
    showToast(`${ids.length} lançamento(s) duplicado(s) removido(s).`);
  };

  const financialStats = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;
    for (const tx of filteredTransactions) {
      if (excludeInternalTransfers && insights.internalTransferIds.has(tx.id)) continue;
      if (tx.type === 'Entrada') totalIncome += tx.amount;
      else totalExpenses += tx.amount;
    }
    return {
      totalIncome: Math.round(totalIncome * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      balance: Math.round((totalIncome + totalExpenses) * 100) / 100,
    };
  }, [filteredTransactions, excludeInternalTransfers, insights.internalTransferIds]);

  const isFiltered =
    searchQuery.trim() !== '' || typeFilter !== 'Todos' || categoryFilter !== 'Todas';

  return (
    <div>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      <ToolHeader
        category="Planilhas & Notas"
        title="LimpaExtrato —"
        highlight="OFX, OFC e CSV para Excel"
        description="Converta e limpe extratos bancários OFX, OFC e CSV em planilhas Excel (.xlsx) e CSV BR padronizadas e categorizadas."
        compact={transactions.length > 0}
      />

      <HeroDropzone
        loadedFiles={loadedFiles}
        isProcessing={isProcessing}
        errorMessage={errorMessage}
        onFilesSelected={handleFilesSelected}
        onRemoveFile={handleRemoveFile}
        onLoadSample={handleLoadSample}
      />

      {/* Regras personalizadas do usuário salvas localmente (sempre acessíveis) */}
      <div className="mx-auto mb-6 max-w-4xl">
        <section
          aria-label="Regras personalizadas de categorização"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <h2 className="text-sm font-bold text-slate-900">
                Minhas regras de categorização ({userRules.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowRulesPanel((v) => !v)}
              className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
            >
              {showRulesPanel ? 'Ocultar formulário' : 'Criar ou editar regras'}
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Ensine regras recorrentes (ex.: &ldquo;João Silva → Moradia e Contas&rdquo;). Salvas
            somente neste navegador e aplicadas automaticamente ao importar extratos.
          </p>

          {(showRulesPanel || userRules.length > 0) && (
            <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              {showRulesPanel && (
                <form
                  onSubmit={handleAddRule}
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end"
                >
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="user-rule-pattern"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Se a descrição contiver
                    </label>
                    <input
                      id="user-rule-pattern"
                      type="text"
                      value={rulePattern}
                      onChange={(e) => setRulePattern(e.target.value)}
                      placeholder="Ex.: Pix João, Condomínio, Academia"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="user-rule-category"
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      Categorizar como
                    </label>
                    <select
                      id="user-rule-category"
                      value={ruleCategory}
                      onChange={(e) => setRuleCategory(e.target.value as CategoryName)}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
                    >
                      {ALL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-1.5 sm:col-span-3">
                    <button
                      type="submit"
                      disabled={!rulePattern.trim()}
                      className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {editingRuleId ? 'Atualizar' : 'Salvar regra'}
                    </button>
                    {editingRuleId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRuleId(null);
                          setRulePattern('');
                        }}
                        className="cursor-pointer rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        title="Cancelar edição"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </form>
              )}

              {userRules.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {userRules.map((rule) => (
                    <span
                      key={rule.id}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                        editingRuleId === rule.id
                          ? 'border-emerald-500 bg-emerald-100 text-emerald-950'
                          : 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                      }`}
                    >
                      <span>
                        &ldquo;{rule.pattern}&rdquo; → <strong>{rule.category}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStartEditRule(rule)}
                        aria-label={`Editar regra ${rule.pattern}`}
                        title="Editar regra"
                        className="cursor-pointer rounded-full p-0.5 text-emerald-700 hover:bg-emerald-200/70"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveRule(rule.id)}
                        aria-label={`Remover regra ${rule.pattern}`}
                        title="Remover regra"
                        className="cursor-pointer rounded-full p-0.5 text-emerald-700 hover:bg-rose-100 hover:text-rose-700"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={handleClearRules}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Apagar todas
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {transactions.length > 0 ? (
        <div className="space-y-6 pb-4">
          <FinancialSummary
            totalIncome={financialStats.totalIncome}
            totalExpenses={financialStats.totalExpenses}
            balance={financialStats.balance}
            totalCount={transactions.length}
            filteredCount={filteredTransactions.length}
            isFiltered={isFiltered}
          />

          <LimpaExtratoChart transactions={filteredTransactions} />

          <FinancialInsightsPanel
            insights={insights}
            excludeInternalTransfers={excludeInternalTransfers}
            onToggleExcludeTransfers={setExcludeInternalTransfers}
            onRemoveTransactionIds={handleRemoveTransactionIds}
          />

          <AdSlot slotId="utilia-extrato-resumo" label="Publicidade" format="horizontal" />

          <ExportBar
            visibleCount={filteredTransactions.length}
            totalCount={transactions.length}
            isFiltered={isFiltered}
            copiedSummary={copiedSummary}
            onCopySummary={async () => {
              const summary = [
                'Resumo do Extrato — Utilia LimpaExtrato',
                `• Lançamentos: ${filteredTransactions.length}`,
                `• Total de Entradas: ${formatBRL(financialStats.totalIncome)}`,
                `• Total de Saídas: ${formatBRL(Math.abs(financialStats.totalExpenses))}`,
                `• Saldo do Período: ${formatBRL(financialStats.balance)}`,
                'Processado localmente em https://useutilia.com.br/ferramentas/limpa-extrato',
              ].join('\n');
              const ok = await copyToClipboard(summary);
              if (ok) {
                trackExportDownload('limpa-extrato', 'copy_summary');
                setCopiedSummary(true);
                showToast('Resumo do extrato copiado!');
                window.setTimeout(() => setCopiedSummary(false), 2500);
              }
            }}
            onExportExcel={async () => {
              await exportToExcel(filteredTransactions);
              trackExportDownload('limpa-extrato', 'xlsx');
              showToast('Planilha Excel (.xlsx) gerada com sucesso!');
            }}
            onExportCsv={() => {
              exportToCsv(filteredTransactions);
              trackExportDownload('limpa-extrato', 'csv');
              showToast('Arquivo CSV (Excel BR) baixado com sucesso!');
            }}
            onClearAll={handleClearAll}
          />

          <TransactionTable
            transactions={filteredTransactions}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            availableCategories={availableCategories}
            sortField={sortField}
            sortDir={sortDir}
            onSortChange={handleSortChange}
            onCategoryUpdate={handleCategoryUpdate}
            showSourceColumn={loadedFiles.length > 1}
          />
        </div>
      ) : (
        <div className="py-4">
          <AdSlot slotId="utilia-extrato-resumo" label="Publicidade" format="horizontal" />
        </div>
      )}

      <div className="mx-auto max-w-6xl">
        <CalculationFeedbackBar toolName="LimpaExtrato (OFX/OFC/CSV)" />
      </div>

      <ToolGuide guide={TOOL_GUIDES['limpa-extrato']} />
      <RelatedTools currentToolId="limpa-extrato" />
      <ToolFaq title="Dúvidas sobre o LimpaExtrato" items={EXTRATO_FAQ} />
    </div>
  );
}
