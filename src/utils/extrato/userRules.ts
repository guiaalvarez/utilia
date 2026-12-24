import { ALL_CATEGORIES, CategoryName, Transaction } from '../../types/transaction';

export interface UserCategoryRule {
  id: string;
  pattern: string;
  category: CategoryName;
  createdAt: string;
}

export const LIMPAEXTRATO_RULES_KEY = 'utilia_limpaextrato_rules_v1';

function normalizeRuleText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function loadUserRules(): UserCategoryRule[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LIMPAEXTRATO_RULES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is UserCategoryRule =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.pattern === 'string' &&
        item.pattern.trim().length > 0 &&
        ALL_CATEGORIES.includes(item.category),
    );
  } catch {
    return [];
  }
}

export function saveUserRules(rules: UserCategoryRule[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (rules.length === 0) {
      window.localStorage.removeItem(LIMPAEXTRATO_RULES_KEY);
    } else {
      window.localStorage.setItem(LIMPAEXTRATO_RULES_KEY, JSON.stringify(rules));
    }
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function createUserRule(
  existing: UserCategoryRule[],
  pattern: string,
  category: CategoryName,
): UserCategoryRule[] {
  const cleanPattern = pattern.trim();
  if (!cleanPattern) return existing;

  const normalized = normalizeRuleText(cleanPattern);
  if (!normalized) return existing;

  // Replace rule if same normalized pattern already exists
  const filtered = existing.filter((r) => normalizeRuleText(r.pattern) !== normalized);
  const newRule: UserCategoryRule = {
    id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    pattern: cleanPattern,
    category,
    createdAt: new Date().toISOString(),
  };
  return [newRule, ...filtered].slice(0, 100);
}

export function updateUserRule(
  existing: UserCategoryRule[],
  id: string,
  pattern: string,
  category: CategoryName,
): UserCategoryRule[] {
  const cleanPattern = pattern.trim();
  if (!cleanPattern) return existing;
  const normalized = normalizeRuleText(cleanPattern);
  if (!normalized) return existing;

  return existing
    .filter((r) => r.id === id || normalizeRuleText(r.pattern) !== normalized)
    .map((r) => (r.id === id ? { ...r, pattern: cleanPattern, category } : r));
}

export function matchUserRule(
  description: string,
  rawDescription: string,
  rules: UserCategoryRule[],
): CategoryName | null {
  if (rules.length === 0) return null;
  const hay = `${normalizeRuleText(description)} ${normalizeRuleText(rawDescription)}`;
  for (const rule of rules) {
    const needle = normalizeRuleText(rule.pattern);
    if (needle && hay.includes(needle)) {
      return rule.category;
    }
  }
  return null;
}

export function applyUserRulesToTransactions(
  transactions: Transaction[],
  rules: UserCategoryRule[],
): { transactions: Transaction[]; updatedCount: number } {
  if (rules.length === 0) return { transactions, updatedCount: 0 };
  let updatedCount = 0;
  const next = transactions.map((tx) => {
    const matched = matchUserRule(tx.description, tx.rawDescription, rules);
    if (matched && matched !== tx.category) {
      updatedCount++;
      return { ...tx, category: matched };
    }
    return tx;
  });
  return { transactions: next, updatedCount };
}
