import { useFinance } from "./finance-store";
import type { AccountType, Language, TxKind } from "./finance";

export const DICT = {
  // Brand & Nav
  brandSub: { en: "personal books", pa: "ਨਿੱਜੀ ਹਿਸਾਬ-ਕਿਤਾਬ" },
  navDashboard: { en: "Dashboard", pa: "ਡੈਸ਼ਬੋਰਡ" },
  navTransactions: { en: "Transactions", pa: "ਲੈਣ-ਦੇਣ" },
  navAccounts: { en: "Accounts", pa: "ਖਾਤੇ" },
  navCategories: { en: "Categories", pa: "ਸ਼੍ਰੇਣੀਆਂ" },
  navDebts: { en: "Debts & Loans", pa: "ਕਰਜ਼ੇ" },
  navBudgets: { en: "Budgets", pa: "ਬਜਟ" },
  navReports: { en: "Reports", pa: "ਰਿਪੋਰਟਾਂ" },
  navStock: { en: "Stock", pa: "ਸਟਾਕ" },
  navTrash: { en: "Trash", pa: "ਰੱਦੀ" },
  navSettings: { en: "Settings", pa: "ਸੈਟਿੰਗਾਂ" },

  // Global search
  searchPlaceholder: {
    en: "Search transactions, categories, accounts, notes…",
    pa: "ਲੈਣ-ਦੇਣ, ਸ਼੍ਰੇਣੀਆਂ, ਖਾਤੇ, ਨੋਟਸ ਖੋਜੋ…",
  },
  searchNoResults: { en: "No matching results found.", pa: "ਕੋਈ ਨਤੀਜਾ ਨਹੀਂ ਮਿਲਿਆ।" },
  searchAccounts: { en: "Accounts", pa: "ਖਾਤੇ" },
  searchCategories: { en: "Categories", pa: "ਸ਼੍ਰੇਣੀਆਂ" },
  searchTransactions: { en: "Transactions", pa: "ਲੈਣ-ਦੇਣ" },

  // Dashboard
  dashboardTitle: { en: "Dashboard", pa: "ਡੈਸ਼ਬੋਰਡ" },
  dashboardSub: { en: "Your books at a glance.", pa: "ਤੁਹਾਡੇ ਹਿਸਾਬ ਦੀ ਝਲਕ।" },
  availableCash: { en: "Available cash", pa: "ਉਪਲਬਧ ਨਕਦ" },
  cashExcludesLoans: { en: "Excludes loans & payables", pa: "ਕਰਜ਼ੇ ਸ਼ਾਮਲ ਨਹੀਂ" },
  netWorth: { en: "Net worth", pa: "ਕੁੱਲ ਸੰਪਤੀ" },
  assets: { en: "Assets", pa: "ਸੰਪਤੀਆਂ" },
  totalDebtLoans: { en: "Total debt & loans", pa: "ਕੁੱਲ ਕਰਜ਼ੇ" },
  accountBalances: { en: "Account balances", pa: "ਖਾਤਿਆਂ ਦਾ ਬਕਾਇਆ" },
  spendingBreakdown: { en: "Spending breakdown", pa: "ਖਰਚ ਵੇਰਵਾ" },
  thisMonth: { en: "This month", pa: "ਇਸ ਮਹੀਨੇ" },
  allTime: { en: "All time", pa: "ਸਾਰਾ ਸਮਾਂ" },
  spent: { en: "Spent", pa: "ਖਰਚ" },
  income: { en: "Income", pa: "ਆਮਦਨ" },
  incomeVsExpenses: { en: "Income vs. expenses", pa: "ਆਮਦਨ ਬਨਾਮ ਖਰਚ" },
  categorySpending: { en: "Category spending", pa: "ਸ਼੍ਰੇਣੀ ਅਨੁਸਾਰ ਖਰਚ" },
  budgetsThisMonth: { en: "Budgets this month", pa: "ਇਸ ਮਹੀਨੇ ਦੇ ਬਜਟ" },
  manage: { en: "Manage", pa: "ਪ੍ਰਬੰਧ" },
  exportJson: { en: "Export JSON", pa: "JSON ਨਿਰਯਾਤ" },
  exportCsv: { en: "Export CSV", pa: "CSV ਨਿਰਯਾਤ" },
  exportExcel: { en: "Export Excel (.xlsx)", pa: "Excel (.xlsx) ਨਿਰਯਾਤ" },

  // Common actions & labels
  add: { en: "Add", pa: "ਸ਼ਾਮਲ ਕਰੋ" },
  save: { en: "Save", pa: "ਸੰਭਾਲੋ" },
  cancel: { en: "Cancel", pa: "ਰੱਦ ਕਰੋ" },
  edit: { en: "Edit", pa: "ਸੋਧੋ" },
  delete: { en: "Delete", pa: "ਮਿਟਾਓ" },
  restore: { en: "Restore", pa: "ਬਹਾਲ ਕਰੋ" },
  close: { en: "Close", pa: "ਬੰਦ ਕਰੋ" },
  moveUp: { en: "Move up", pa: "ਉੱਪਰ ਭੇਜੋ" },
  moveDown: { en: "Move down", pa: "ਹੇਠਾਂ ਭੇਜੋ" },
  date: { en: "Date", pa: "ਤਾਰੀਖ਼" },
  description: { en: "Description", pa: "ਵੇਰਵਾ" },
  amount: { en: "Amount", pa: "ਰਕਮ" },
  totalAmount: { en: "Total amount", pa: "ਕੁੱਲ ਰਕਮ" },
  account: { en: "Account", pa: "ਖਾਤਾ" },
  fromAccount: { en: "From Account", pa: "ਕਿਸ ਖਾਤੇ ਤੋਂ" },
  toAccount: { en: "To Account", pa: "ਕਿਸ ਖਾਤੇ ਵਿੱਚ" },
  category: { en: "Category", pa: "ਸ਼੍ਰੇਣੀ" },
  subcategory: { en: "Subcategory", pa: "ਉਪ-ਸ਼੍ਰੇਣੀ" },
  purpose: { en: "Purpose", pa: "ਉਦੇਸ਼" },
  tags: { en: "Tags", pa: "ਟੈਗ" },
  comments: { en: "Comments / Notes", pa: "ਟਿੱਪਣੀ / ਨੋਟਸ" },
  includeInTotal: { en: "Include in Total", pa: "ਕੁੱਲ ਵਿੱਚ ਸ਼ਾਮਲ ਕਰੋ" },
  excluded: { en: "Excluded", pa: "ਬਾਹਰ ਰੱਖਿਆ" },
  balanceAfter: { en: "Balance", pa: "ਬਕਾਇਆ" },

  // Transactions
  transactionsTitle: { en: "Transactions", pa: "ਲੈਣ-ਦੇਣ" },
  addTransaction: { en: "Add transaction", pa: "ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਕਰੋ" },
  newTransaction: { en: "New transaction", pa: "ਨਵਾਂ ਲੈਣ-ਦੇਣ" },
  editTransaction: { en: "Edit transaction", pa: "ਲੈਣ-ਦੇਣ ਸੋਧੋ" },
  transactionType: { en: "Transaction type", pa: "ਲੈਣ-ਦੇਣ ਦੀ ਕਿਸਮ" },
  transactionDetails: { en: "Transaction details", pa: "ਲੈਣ-ਦੇਣ ਦਾ ਵੇਰਵਾ" },
  splitBreakdown: { en: "Category breakdown", pa: "ਸ਼੍ਰੇਣੀ ਵੇਰਵਾ" },
  markAsRefund: { en: "Mark as Refund", pa: "ਰਿਫੰਡ ਵਜੋਂ ਦਰਜ ਕਰੋ" },
  recordReimbursement: { en: "Record Reimbursement", pa: "ਭਰਪਾਈ ਦਰਜ ਕਰੋ" },
  transfer: { en: "Transfer", pa: "ਟ੍ਰਾਂਸਫਰ" },
  selectSplitReturn: { en: "Apply return to category", pa: "ਵਾਪਸੀ ਕਿਸ ਸ਼੍ਰੇਣੀ ਵਿੱਚ ਲਾਗੂ ਕਰਨੀ ਹੈ" },
  creditNoReturn: {
    en: "Credit (+) transactions cannot be refunded or reimbursed.",
    pa: "ਕ੍ਰੈਡਿਟ (+) ਲੈਣ-ਦੇਣ 'ਤੇ ਰਿਫੰਡ ਜਾਂ ਭਰਪਾਈ ਲਾਗੂ ਨਹੀਂ ਹੋ ਸਕਦੀ।",
  },

  // Accounts
  accountsTitle: { en: "Accounts", pa: "ਖਾਤੇ" },
  newAccount: { en: "New account", pa: "ਨਵਾਂ ਖਾਤਾ" },
  editAccount: { en: "Edit account", pa: "ਖਾਤਾ ਸੋਧੋ" },
  addAccount: { en: "Add account", pa: "ਖਾਤਾ ਸ਼ਾਮਲ ਕਰੋ" },
  accountName: { en: "Name", pa: "ਨਾਮ" },
  accountType: { en: "Type", pa: "ਕਿਸਮ" },
  accountIcon: { en: "Icon", pa: "ਆਈਕਨ" },
  openingBalance: { en: "Opening balance", pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ" },
  originalOpeningBalance: { en: "Original opening balance", pa: "ਮੂਲ ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ" },
  currentBalance: { en: "Current balance", pa: "ਮੌਜੂਦਾ ਬਕਾਇਆ" },
  amountBorrowed: { en: "Amount borrowed", pa: "ਉਧਾਰ ਲਈ ਰਕਮ" },
  borrowedFrom: { en: "Borrowed from", pa: "ਕਿਸ ਤੋਂ ਉਧਾਰ ਲਿਆ" },
  depositIntoAccount: { en: "Deposit borrowed cash into", pa: "ਉਧਾਰ ਰਕਮ ਕਿਸ ਖਾਤੇ ਵਿੱਚ ਜਮ੍ਹਾ ਹੋਈ" },
  moneyLentTitle: { en: "Money Lent / To Collect", pa: "ਉਧਾਰ ਦਿੱਤਾ / ਵਸੂਲੀ" },
  moneyBorrowedTitle: { en: "Money Borrowed / To Pay Back", pa: "ਉਧਾਰ ਲਿਆ / ਵਾਪਸ ਕਰਨਾ" },
  recordCollection: { en: "Record Collection", pa: "ਵਸੂਲੀ ਦਰਜ ਕਰੋ" },
  recordPayback: { en: "Record Payback", pa: "ਵਾਪਸੀ ਦਰਜ ਕਰੋ" },
  borrowMoney: { en: "Borrow Money", pa: "ਉਧਾਰ ਲਓ" },

  // Categories
  categoriesTitle: { en: "Categories", pa: "ਸ਼੍ਰੇਣੀਆਂ" },
  categoriesSub: {
    en: "Parent categories with nested subcategories.",
    pa: "ਮੁੱਖ ਸ਼੍ਰੇਣੀਆਂ ਅਤੇ ਉਪ-ਸ਼੍ਰੇਣੀਆਂ।",
  },
  newCategoryPlaceholder: { en: "New category, e.g. Health", pa: "ਨਵੀਂ ਸ਼੍ਰੇਣੀ, ਜਿਵੇਂ ਸਿਹਤ" },

  // Debts & Budgets & Stock
  debtsTitle: { en: "Debts & Loans", pa: "ਕਰਜ਼ੇ" },
  budgetsTitle: { en: "Budgets", pa: "ਬਜਟ" },
  stockTitle: { en: "Stock", pa: "ਸਟਾਕ" },

  // Reports
  reportsTitle: { en: "Reports", pa: "ਰਿਪੋਰਟਾਂ" },
  reportsSub: {
    en: "Spending breakdowns, cash vs. debt summaries, and exports.",
    pa: "ਖਰਚ ਵੇਰਵਾ, ਨਕਦ ਬਨਾਮ ਕਰਜ਼ਾ ਸਾਰ, ਅਤੇ ਨਿਰਯਾਤ।",
  },
  betweenDates: { en: "Between Dates", pa: "ਤਾਰੀਖ਼ਾਂ ਵਿਚਕਾਰ" },
  startDate: { en: "Start date", pa: "ਸ਼ੁਰੂ ਤਾਰੀਖ਼" },
  endDate: { en: "End date", pa: "ਅੰਤ ਤਾਰੀਖ਼" },
  cashVsDebt: { en: "Net Cash vs. Debt Summary", pa: "ਨਕਦ ਬਨਾਮ ਕਰਜ਼ਾ ਸਾਰ" },
  periodSummary: { en: "Period Summary", pa: "ਮਿਆਦ ਦਾ ਸਾਰ" },
  byPurpose: { en: "Spending by Purpose", pa: "ਉਦੇਸ਼ ਅਨੁਸਾਰ ਖਰਚ" },
  lendingSummary: { en: "Lending & Collections", pa: "ਉਧਾਰ ਅਤੇ ਵਸੂਲੀ" },
  markSplitAsLent: { en: "Lent money", pa: "ਉਧਾਰ ਦਿੱਤਾ" },
  borrowerName: { en: "Borrower's name", pa: "ਉਧਾਰ ਲੈਣ ਵਾਲੇ ਦਾ ਨਾਮ" },

  // Trash
  trashTitle: { en: "Trashbin", pa: "ਰੱਦੀ" },
  trashSub: {
    en: "Deleted items stay for 15 days before permanent deletion.",
    pa: "ਮਿਟਾਏ ਗਏ ਰਿਕਾਰਡ 15 ਦਿਨਾਂ ਬਾਅਦ ਪੱਕੇ ਤੌਰ 'ਤੇ ਹਟਾ ਦਿੱਤੇ ਜਾਣਗੇ।",
  },
  trashSetPinTitle: { en: "Set a 4-Digit Trashbin PIN", pa: "ਰੱਦੀ ਲਈ 4-ਅੰਕਾਂ ਦਾ PIN ਸੈੱਟ ਕਰੋ" },
  trashUnlockTitle: {
    en: "Enter 4-Digit PIN to Open Trashbin",
    pa: "ਰੱਦੀ ਖੋਲ੍ਹਣ ਲਈ 4-ਅੰਕਾਂ ਦਾ PIN ਦਰਜ ਕਰੋ",
  },
  trashUnlock: { en: "Unlock Trashbin", pa: "ਰੱਦੀ ਖੋਲ੍ਹੋ" },
  trashLock: { en: "Lock Trashbin", pa: "ਰੱਦੀ ਬੰਦ ਕਰੋ" },
  trashEmpty: { en: "Trashbin is empty.", pa: "ਰੱਦੀ ਖਾਲੀ ਹੈ।" },
  deleteForever: { en: "Delete forever", pa: "ਪੱਕੇ ਤੌਰ 'ਤੇ ਮਿਟਾਓ" },

  // Settings
  settingsTitle: { en: "Settings", pa: "ਸੈਟਿੰਗਾਂ" },
  settingsSub: { en: "Language, security, and data backup.", pa: "ਭਾਸ਼ਾ, ਸੁਰੱਖਿਆ ਅਤੇ ਡਾਟਾ ਬੈਕਅੱਪ।" },
  languageTitle: { en: "Language / ਭਾਸ਼ਾ", pa: "ਭਾਸ਼ਾ / Language" },
  languageDesc: {
    en: "Choose English, Punjabi (Gurmukhi), or both side-by-side.",
    pa: "ਅੰਗਰੇਜ਼ੀ, ਪੰਜਾਬੀ (ਗੁਰਮੁਖੀ), ਜਾਂ ਦੋਵੇਂ ਇਕੱਠੇ ਚੁਣੋ।",
  },
  backupRestore: { en: "Backup, Import & Export", pa: "ਬੈਕਅੱਪ, ਆਯਾਤ ਅਤੇ ਨਿਰਯਾਤ" },
  importOtherApp: {
    en: "Import from CSV / JSON (Other Apps)",
    pa: "CSV / JSON ਆਯਾਤ (ਹੋਰ ਐਪਾਂ ਤੋਂ)",
  },
} as const;

export type DictKey = keyof typeof DICT;

export const KIND_LABEL_PA: Record<TxKind, string> = {
  expense: "ਖਰਚਾ",
  income: "ਆਮਦਨ",
  lent: "ਉਧਾਰ ਦਿੱਤਾ",
  collection: "ਉਧਾਰ ਵਸੂਲੀ",
  refund: "ਰਿਫੰਡ",
  reimbursement: "ਭਰਪਾਈ",
  transfer: "ਟ੍ਰਾਂਸਫਰ",
};

export const ACCOUNT_TYPE_PA: Record<AccountType, string> = {
  checking: "ਚੈਕਿੰਗ",
  savings: "ਬੱਚਤ",
  credit: "ਕ੍ਰੈਡਿਟ ਕਾਰਡ",
  cash: "ਨਕਦ",
  loan: "ਕਰਜ਼ਾ",
  payable: "ਉਧਾਰ ਲਿਆ",
  receivable: "ਲੈਣਾ ਬਾਕੀ",
};

export function formatLang(en: string, pa: string, lang: Language): string {
  if (lang === "pa") return pa;
  if (lang === "both") return `${en} · ${pa}`;
  return en;
}

export function useT() {
  const { data } = useFinance();
  const lang: Language = data.settings?.language ?? "en";
  const t = (key: DictKey) => {
    const entry = DICT[key];
    return formatLang(entry.en, entry.pa, lang);
  };
  const kindLabel = (k: TxKind, enLabel: string) => formatLang(enLabel, KIND_LABEL_PA[k], lang);
  const accountType = (type: AccountType, enLabel: string) =>
    formatLang(enLabel, ACCOUNT_TYPE_PA[type], lang);
  return { t, lang, kindLabel, accountType };
}
