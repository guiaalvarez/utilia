export type TransactionType = 'Entrada' | 'Saída';

export type CategoryName =
  | 'Alimentação'
  | 'Mercado'
  | 'Transporte'
  | 'Saúde'
  | 'Assinaturas'
  | 'Transferência/Pix'
  | 'Moradia e Contas'
  | 'Lazer'
  | 'Educação'
  | 'Compras'
  | 'Salário e Renda'
  | 'Investimentos'
  | 'Tarifas e Impostos'
  | 'Outros';

export const ALL_CATEGORIES: CategoryName[] = [
  'Alimentação',
  'Mercado',
  'Transporte',
  'Saúde',
  'Assinaturas',
  'Transferência/Pix',
  'Moradia e Contas',
  'Lazer',
  'Educação',
  'Compras',
  'Salário e Renda',
  'Investimentos',
  'Tarifas e Impostos',
  'Outros',
];

export interface Transaction {
  id: string;
  /** Formatted as DD/MM/AAAA */
  date: string;
  /** Formatted as YYYY-MM-DD for accurate sorting */
  isoDate: string;
  /** Cleaned human-readable description */
  description: string;
  /** Original unmodified description from bank file */
  rawDescription: string;
  /** Signed amount: positive for Entrada, negative for Saída */
  amount: number;
  type: TransactionType;
  category: CategoryName;
  sourceFile: string;
  bankName?: string;
  fitId?: string;
}

export interface LoadedFileSummary {
  id: string;
  fileName: string;
  format: 'OFX' | 'CSV';
  encoding: 'UTF-8' | 'ISO-8859-1';
  separator?: string;
  bankName?: string;
  transactionCount: number;
  warnings: string[];
}

export interface ParseResult {
  transactions: Transaction[];
  fileSummary: LoadedFileSummary;
}
