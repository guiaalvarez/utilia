import { CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdSlot } from '../components/common/AdSlot';
import { CalculationFeedbackBar } from '../components/common/CalculationFeedbackBar';
import { RelatedTools } from '../components/common/RelatedTools';
import { FaqEntry, ToolFaq } from '../components/common/ToolFaq';
import { ToolGuide } from '../components/common/ToolGuide';
import { ToolHeader } from '../components/common/ToolHeader';
import { TOOL_GUIDES } from '../data/toolGuides';
import { ExportBar } from '../components/extrato/ExportBar';
import { FinancialSummary } from '../components/extrato/FinancialSummary';
import { HeroDropzone } from '../components/extrato/HeroDropzone';
import {
  SortDirection,
  SortField,
  TransactionTable,
} from '../components/extrato/TransactionTable';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  CategoryName,
  LoadedFileSummary,
  Transaction,
  TransactionType,
} from '../types/transaction';
import { copyToClipboard } from '../utils/clipboard';
import { formatBRL } from '../utils/extrato/cleaner';
import { exportToCsv, exportToExcel } from '../utils/extrato/exporter';
import { processBankFile } from '../utils/extrato/fileProcessor';
import { getSampleParseResult } from '../utils/extrato/sampleData';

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
        return;
      }

      if (loadedFiles.length + validFiles.length > 20) {
        setErrorMessage('Limite de segurança: selecione no máximo 20 extratos por vez para evitar travamento do navegador.');
        return;
      }
      const oversized = validFiles.find((f) => f.size > 15 * 1024 * 1024);
      if (oversized) {
        setErrorMessage(`O arquivo "${oversized.name}" ultrapassa o limite de 15 MB por arquivo.`);
        return;
      }
      const batchBytes = validFiles.reduce((acc, f) => acc + f.size, 0);
      if (batchBytes > 30 * 1024 * 1024) {
        setErrorMessage('O lote selecionado ultrapassa 30 MB no total. Divida em lotes menores para processar com folga.');
        return;
      }

      const results = await Promise.all(validFiles.map((f) => processBankFile(f)));
      const newSummaries: LoadedFileSummary[] = [];
      const newTransactions: Transaction[] = [];
      const warnings: string[] = [];

      for (const res of results) {
        if (res.transactions.length > 0) {
          newSummaries.push(res.fileSummary);
          newTransactions.push(...res.transactions);
        }
        if (res.fileSummary.warnings.length > 0) {
          warnings.push(`${res.fileSummary.fileName}: ${res.fileSummary.warnings.join(' ')}`);
        }
      }

      if (warnings.length > 0) setErrorMessage(warnings.join(' | '));

      if (newTransactions.length > 0) {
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
          setTransactions((prev) => [...prev, ...deduped]);
        }
        showToast(
          skippedDuplicates > 0
            ? `${deduped.length} lançamentos importados (${skippedDuplicates} duplicado(s) ignorado(s)).`
            : `${deduped.length} lançamentos importados com sucesso.`,
        );
      }
    } catch {
      setErrorMessage('Ocorreu um erro ao ler o arquivo. Verifique se o OFX ou CSV é válido.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    const sample = getSampleParseResult();
    setLoadedFiles([sample.fileSummary]);
    setTransactions(sample.transactions);
    setSearchQuery('');
    setTypeFilter('Todos');
    setCategoryFilter('Todas');
    showToast('Extrato de exemplo carregado (12 lançamentos).');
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

  const financialStats = useMemo(() => {
    let totalIncome = 0;
    let totalExpenses = 0;
    for (const tx of filteredTransactions) {
      if (tx.type === 'Entrada') totalIncome += tx.amount;
      else totalExpenses += tx.amount;
    }
    return {
      totalIncome: Math.round(totalIncome * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      balance: Math.round((totalIncome + totalExpenses) * 100) / 100,
    };
  }, [filteredTransactions]);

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
        description="Converta e limpe extratos bancários OFX, OFC e CSV em planilhas Excel (.xlsx) e CSV BR padronizadas e categorizadas localmente no navegador."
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
                setCopiedSummary(true);
                showToast('Resumo do extrato copiado!');
                window.setTimeout(() => setCopiedSummary(false), 2500);
              }
            }}
            onExportExcel={async () => {
              await exportToExcel(filteredTransactions);
              showToast('Planilha Excel (.xlsx) gerada com sucesso!');
            }}
            onExportCsv={() => {
              exportToCsv(filteredTransactions);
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
