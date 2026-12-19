import { useFinance } from "./finance-store";
import type { AccountType, Language, TrashItem, TxKind } from "./finance";

export const DICT = {
  // Brand & Nav
  brandSub: { en: "personal books", pa: "ਨਿੱਜੀ ਹਿਸਾਬ-ਕਿਤਾਬ" },
  navDashboard: { en: "Dashboard", pa: "ਮੁੱਖ ਪੰਨਾ" },
  navTransactions: { en: "Transactions", pa: "ਲੈਣ-ਦੇਣ" },
  navAccounts: { en: "Accounts", pa: "ਖਾਤੇ" },
  navCategories: { en: "Categories", pa: "ਸ਼੍ਰੇਣੀਆਂ" },
  navDebts: { en: "Debts & Loans", pa: "ਕਰਜ਼ੇ" },
  navBudgets: { en: "Budgets", pa: "ਬਜਟ" },
  navReports: { en: "Reports", pa: "ਰਿਪੋਰਟਾਂ" },
  navStock: { en: "Stock", pa: "ਸਟਾਕ" },
  navTrash: { en: "Trash", pa: "ਰੱਦੀ" },
  navSettings: { en: "Settings", pa: "ਸੈਟਿੰਗਾਂ" },
  openingBooks: { en: "Opening your books…", pa: "ਤੁਹਾਡਾ ਹਿਸਾਬ-ਕਿਤਾਬ ਖੁੱਲ੍ਹ ਰਿਹਾ ਹੈ…" },
  bottomNavLabel: { en: "Bottom navigation", pa: "ਹੇਠਲੀ ਨੈਵੀਗੇਸ਼ਨ" },

  // Global search
  searchPlaceholder: {
    en: "Search transactions, categories, accounts, notes…",
    pa: "ਲੈਣ-ਦੇਣ, ਸ਼੍ਰੇਣੀਆਂ, ਖਾਤੇ, ਨੋਟਸ ਖੋਜੋ…",
  },
  clearSearch: { en: "Clear search", pa: "ਖੋਜ ਸਾਫ਼ ਕਰੋ" },
  searchResults: { en: "Search results", pa: "ਖੋਜ ਨਤੀਜੇ" },
  searchNoResults: { en: "No matching results found.", pa: "ਕੋਈ ਨਤੀਜਾ ਨਹੀਂ ਮਿਲਿਆ।" },
  searchAccounts: { en: "Accounts", pa: "ਖਾਤੇ" },
  searchCategories: { en: "Categories", pa: "ਸ਼੍ਰੇਣੀਆਂ" },
  searchTransactions: { en: "Transactions", pa: "ਲੈਣ-ਦੇਣ" },

  // Dashboard
  dashboardTitle: { en: "Dashboard", pa: "ਮੁੱਖ ਪੰਨਾ" },
  dashboardSub: { en: "Your books at a glance.", pa: "ਤੁਹਾਡੇ ਹਿਸਾਬ ਦੀ ਝਲਕ।" },
  availableCash: { en: "Available cash", pa: "ਉਪਲਬਧ ਨਕਦ" },
  cashExcludesLoans: { en: "Excludes loans & payables", pa: "ਕਰਜ਼ੇ ਸ਼ਾਮਲ ਨਹੀਂ" },
  netWorth: { en: "Net worth", pa: "ਕੁੱਲ ਸੰਪਤੀ" },
  assets: { en: "Assets", pa: "ਸੰਪਤੀਆਂ" },
  debtBorrowed: { en: "Debt / Borrowed", pa: "ਕਰਜ਼ਾ / ਉਧਾਰ ਲਿਆ" },
  lent: { en: "Lent", pa: "ਉਧਾਰ ਦਿੱਤਾ" },
  totalDebtLoans: { en: "Total debt & loans", pa: "ਕੁੱਲ ਕਰਜ਼ੇ" },
  accountBalances: { en: "Account balances", pa: "ਖਾਤਿਆਂ ਦਾ ਬਕਾਇਆ" },
  noAccountsInMode: { en: "No accounts in this mode yet.", pa: "ਇਸ ਮੋਡ ਵਿੱਚ ਅਜੇ ਕੋਈ ਖਾਤਾ ਨਹੀਂ ਹੈ।" },
  addOne: { en: "Add one", pa: "ਇੱਕ ਸ਼ਾਮਲ ਕਰੋ" },
  showLess: { en: "Show less", pa: "ਘੱਟ ਦਿਖਾਓ" },
  expandShowAll: { en: "Expand / Show All ({n})", pa: "ਸਾਰੇ ਦਿਖਾਓ ({n})" },
  spendingBreakdown: { en: "Spending breakdown", pa: "ਖਰਚ ਵੇਰਵਾ" },
  thisMonth: { en: "This month", pa: "ਇਸ ਮਹੀਨੇ" },
  allTime: { en: "All time", pa: "ਸਾਰਾ ਸਮਾਂ" },
  spent: { en: "Spent", pa: "ਖਰਚ" },
  income: { en: "Income", pa: "ਆਮਦਨ" },
  expensesLabel: { en: "Expenses", pa: "ਖਰਚੇ" },
  incomeVsExpenses: { en: "Income vs. expenses", pa: "ਆਮਦਨ ਬਨਾਮ ਖਰਚ" },
  categorySpending: { en: "Category spending", pa: "ਸ਼੍ਰੇਣੀ ਅਨੁਸਾਰ ਖਰਚ" },
  budgetsThisMonth: { en: "Budgets this month", pa: "ਇਸ ਮਹੀਨੇ ਦੇ ਬਜਟ" },
  manage: { en: "Manage", pa: "ਪ੍ਰਬੰਧ" },
  exportJson: { en: "Export JSON", pa: "JSON ਨਿਰਯਾਤ" },
  exportCsv: { en: "Export CSV", pa: "CSV ਨਿਰਯਾਤ" },
  exportExcel: { en: "Export Excel (.xlsx)", pa: "Excel (.xlsx) ਨਿਰਯਾਤ" },
  printDownloadPdf: { en: "Print / Download PDF", pa: "ਪ੍ਰਿੰਟ / PDF ਡਾਊਨਲੋਡ" },
  downloadFullReportBundle: {
    en: "Download Full Report (PDF & Excel)",
    pa: "ਪੂਰੀ ਰਿਪੋਰਟ ਡਾਊਨਲੋਡ ਕਰੋ (PDF ਅਤੇ Excel)",
  },
  dataLivesBrowser: {
    en: "Data lives only in this browser.",
    pa: "ਡਾਟਾ ਸਿਰਫ਼ ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਹੀ ਸੁਰੱਖਿਅਤ ਰਹਿੰਦਾ ਹੈ।",
  },
  loadSampleData: { en: "Load sample data", pa: "ਨਮੂਨਾ ਡਾਟਾ ਲੋਡ ਕਰੋ" },
  loadSampleConfirmTitle: {
    en: "Replace everything with sample data?",
    pa: "ਕੀ ਸਾਰਾ ਡਾਟਾ ਨਮੂਨਾ ਡਾਟਾ ਨਾਲ ਬਦਲਣਾ ਹੈ?",
  },
  loadSampleAction: { en: "Load sample", pa: "ਨਮੂਨਾ ਲੋਡ ਕਰੋ" },
  eraseAllData: { en: "Erase all data", pa: "ਸਾਰਾ ਡਾਟਾ ਮਿਟਾਓ" },
  eraseAllTitle: {
    en: "Move all accounts, transactions, categories and debts to Trashbin?",
    pa: "ਕੀ ਸਾਰੇ ਖਾਤੇ, ਲੈਣ-ਦੇਣ, ਸ਼੍ਰੇਣੀਆਂ ਅਤੇ ਕਰਜ਼ੇ ਰੱਦੀ ਵਿੱਚ ਭੇਜਣੇ ਹਨ?",
  },
  eraseAllDesc: {
    en: "Everything will stay in the Trashbin for 15 days so you can restore it.",
    pa: "ਸਭ ਕੁਝ 15 ਦਿਨਾਂ ਲਈ ਰੱਦੀ ਵਿੱਚ ਰਹੇਗਾ ਤਾਂ ਜੋ ਤੁਸੀਂ ਇਸਨੂੰ ਬਹਾਲ ਕਰ ਸਕੋ।",
  },
  moveToTrashAction: { en: "Move to Trashbin", pa: "ਰੱਦੀ ਵਿੱਚ ਭੇਜੋ" },
  allItemsMovedToTrash: {
    en: "All items moved to Trashbin",
    pa: "ਸਾਰੀਆਂ ਆਈਟਮਾਂ ਰੱਦੀ ਵਿੱਚ ਭੇਜੀਆਂ ਗਈਆਂ",
  },

  // Charts & Widgets
  paymentsDueSoon: { en: "Payments due soon", pa: "ਜਲਦੀ ਆਉਣ ਵਾਲੇ ਭੁਗਤਾਨ" },
  paymentRemindersAria: { en: "Payment reminders", pa: "ਭੁਗਤਾਨ ਯਾਦ-ਦਹਾਨੀਆਂ" },
  dueToday: { en: "Due today", pa: "ਅੱਜ ਭੁਗਤਾਨ" },
  dueTomorrow: { en: "Due tomorrow", pa: "ਕੱਲ੍ਹ ਭੁਗਤਾਨ" },
  dueInDays: { en: "Due in {n} days", pa: "{n} ਦਿਨਾਂ ਵਿੱਚ ਭੁਗਤਾਨ" },
  todayWord: { en: "Today", pa: "ਅੱਜ" },
  tomorrowWord: { en: "Tomorrow", pa: "ਕੱਲ੍ਹ" },
  inDaysWord: { en: "in {n} days", pa: "{n} ਦਿਨਾਂ ਵਿੱਚ" },
  monthsShort: { en: "{n} mo", pa: "{n} ਮਹੀਨੇ" },
  noSpendingInPeriod: {
    en: "No spending in this period.",
    pa: "ਇਸ ਮਿਆਦ ਵਿੱਚ ਕੋਈ ਖਰਚ ਨਹੀਂ ਹੋਇਆ।",
  },
  subcategoriesSuffix: { en: "sub-categories", pa: "ਉਪ-ਸ਼੍ਰੇਣੀਆਂ" },
  allCategoriesLink: { en: "All categories", pa: "ਸਾਰੀਆਂ ਸ਼੍ਰੇਣੀਆਂ" },
  tapSliceSubcategories: {
    en: "Tap a slice to see its sub-categories",
    pa: "ਉਪ-ਸ਼੍ਰੇਣੀਆਂ ਦੇਖਣ ਲਈ ਕਿਸੇ ਹਿੱਸੇ 'ਤੇ ਟੈਪ ਕਰੋ",
  },
  noBudgetsYet: { en: "No budgets yet.", pa: "ਅਜੇ ਕੋਈ ਬਜਟ ਨਹੀਂ ਹੈ।" },
  overBudget: { en: "{amount} over budget", pa: "ਬਜਟ ਤੋਂ {amount} ਵੱਧ" },
  budgetLeft: { en: "{amount} left", pa: "{amount} ਬਾਕੀ" },
  budgetUsedAria: { en: "{name} budget used", pa: "{name} ਬਜਟ ਵਰਤਿਆ ਗਿਆ" },
  levelTags: { en: "Tags", pa: "ਟੈਗ" },
  levelSubcategories: { en: "Subcategories", pa: "ਉਪ-ਸ਼੍ਰੇਣੀਆਂ" },
  levelCategories: { en: "Categories", pa: "ਸ਼੍ਰੇਣੀਆਂ" },
  backToSpendingTotals: { en: "Back to spending totals", pa: "ਖਰਚ ਕੁੱਲ 'ਤੇ ਵਾਪਸ ਜਾਓ" },
  viewTags: { en: "View tags ›", pa: "ਟੈਗ ਦੇਖੋ ›" },
  noTxInSubcategory: {
    en: "No transactions in this subcategory.",
    pa: "ਇਸ ਉਪ-ਸ਼੍ਰੇਣੀ ਵਿੱਚ ਕੋਈ ਲੈਣ-ਦੇਣ ਨਹੀਂ ਹੈ।",
  },

  // Common actions & labels
  add: { en: "Add", pa: "ਸ਼ਾਮਲ ਕਰੋ" },
  save: { en: "Save", pa: "ਸੰਭਾਲੋ" },
  saveChanges: { en: "Save Changes", pa: "ਤਬਦੀਲੀਆਂ ਸੰਭਾਲੋ" },
  cancel: { en: "Cancel", pa: "ਰੱਦ ਕਰੋ" },
  edit: { en: "Edit", pa: "ਸੋਧੋ" },
  delete: { en: "Delete", pa: "ਮਿਟਾਓ" },
  remove: { en: "Remove", pa: "ਹਟਾਓ" },
  stop: { en: "Stop", pa: "ਰੋਕੋ" },
  restore: { en: "Restore", pa: "ਬਹਾਲ ਕਰੋ" },
  close: { en: "Close", pa: "ਬੰਦ ਕਰੋ" },
  done: { en: "Done", pa: "ਪੂਰਾ ਹੋਇਆ" },
  select: { en: "Select", pa: "ਚੁਣੋ" },
  selectAll: { en: "Select All", pa: "ਸਾਰੇ ਚੁਣੋ" },
  clear: { en: "Clear", pa: "ਸਾਫ਼ ਕਰੋ" },
  reorder: { en: "Reorder", pa: "ਕ੍ਰਮ ਬਦਲੋ" },
  listWord: { en: "List", pa: "ਸੂਚੀ" },
  gridWord: { en: "Grid", pa: "ਗਰਿੱਡ" },
  continueWord: { en: "Continue", pa: "ਜਾਰੀ ਰੱਖੋ" },
  moveUp: { en: "Move up", pa: "ਉੱਪਰ ਭੇਜੋ" },
  moveDown: { en: "Move down", pa: "ਹੇਠਾਂ ਭੇਜੋ" },
  date: { en: "Date", pa: "ਤਾਰੀਖ਼" },
  time: { en: "Time", pa: "ਸਮਾਂ" },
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
  cantBeUndone: { en: "This can't be undone.", pa: "ਇਹ ਕਾਰਵਾਈ ਵਾਪਸ ਨਹੀਂ ਲਈ ਜਾ ਸਕਦੀ।" },
  staysInTrash15Days: {
    en: "It will stay in the Trashbin for 15 days.",
    pa: "ਇਹ 15 ਦਿਨਾਂ ਲਈ ਰੱਦੀ ਵਿੱਚ ਰਹੇਗਾ।",
  },
  movedToTrash: { en: "Moved to Trashbin", pa: "ਰੱਦੀ ਵਿੱਚ ਭੇਜਿਆ ਗਿਆ" },
  clickToRename: { en: "Click to rename", pa: "ਨਾਮ ਬਦਲਣ ਲਈ ਕਲਿੱਕ ਕਰੋ" },
  selectAccountOpt: { en: "Select account…", pa: "ਖਾਤਾ ਚੁਣੋ…" },
  chooseAccountOpt: { en: "Choose account", pa: "ਖਾਤਾ ਚੁਣੋ" },
  deletedAccount: { en: "Deleted account", pa: "ਮਿਟਾਇਆ ਗਿਆ ਖਾਤਾ" },
  noLinkedAccount: { en: "No linked account", pa: "ਕੋਈ ਖਾਤਾ ਜੁੜਿਆ ਨਹੀਂ" },
  activeWord: { en: "Active", pa: "ਸਰਗਰਮ" },
  settledWord: { en: "Settled", pa: "ਨਿਪਟਾਰਾ ਹੋ ਗਿਆ" },
  paidOffWord: { en: "Paid off", pa: "ਭੁਗਤਾਨ ਪੂਰਾ" },
  yesWord: { en: "Yes", pa: "ਹਾਂ" },
  noWord: { en: "No", pa: "ਨਹੀਂ" },
  selectedCountOfTotal: { en: "{n} of {total} selected", pa: "{total} ਵਿੱਚੋਂ {n} ਚੁਣੇ ਗਏ" },
  deleteWithCount: { en: "Delete ({n})", pa: "ਮਿਟਾਓ ({n})" },
  txCountLabel: { en: "{n} transactions", pa: "{n} ਲੈਣ-ਦੇਣ" },
  txCountOne: { en: "{n} transaction", pa: "{n} ਲੈਣ-ਦੇਣ" },
  noteOptional: { en: "Note (optional)", pa: "ਨੋਟ (ਵਿਕਲਪਿਕ)" },
  optionalNotePlaceholder: { en: "Optional note", pa: "ਵਿਕਲਪਿਕ ਨੋਟ" },

  // Confirm / PIN dialogs
  setPinToContinueTitle: {
    en: "Set a 4-digit PIN to continue",
    pa: "ਜਾਰੀ ਰੱਖਣ ਲਈ 4-ਅੰਕਾਂ ਦਾ PIN ਸੈੱਟ ਕਰੋ",
  },
  setPinBulkDesc: {
    en: "Set your 4-digit Trashbin PIN to authorize moving multiple items to the Trashbin.",
    pa: "ਕਈ ਆਈਟਮਾਂ ਨੂੰ ਰੱਦੀ ਵਿੱਚ ਭੇਜਣ ਦੀ ਮਨਜ਼ੂਰੀ ਲਈ ਆਪਣਾ 4-ਅੰਕਾਂ ਦਾ ਰੱਦੀ PIN ਸੈੱਟ ਕਰੋ।",
  },
  fourDigitPin: { en: "4-digit PIN", pa: "4-ਅੰਕਾਂ ਦਾ PIN" },
  confirmFourDigitPin: { en: "Confirm 4-digit PIN", pa: "4-ਅੰਕਾਂ ਦੇ PIN ਦੀ ਪੁਸ਼ਟੀ ਕਰੋ" },
  setPinAndPrefix: { en: "Set PIN & {action}", pa: "PIN ਸੈੱਟ ਕਰੋ ਅਤੇ {action}" },
  pinInvalidSetup: {
    en: "Enter a 4-digit PIN (0000–9999).",
    pa: "4-ਅੰਕਾਂ ਦਾ PIN (0000–9999) ਦਰਜ ਕਰੋ।",
  },
  pinMismatch: { en: "PINs do not match.", pa: "PIN ਆਪਸ ਵਿੱਚ ਨਹੀਂ ਮਿਲਦੇ।" },
  pinSetSuccess: { en: "PIN set", pa: "PIN ਸੈੱਟ ਹੋ ਗਿਆ" },
  pinInvalidEnter: { en: "Enter your 4-digit PIN.", pa: "ਆਪਣਾ 4-ਅੰਕਾਂ ਦਾ PIN ਦਰਜ ਕਰੋ।" },
  pinIncorrect: { en: "Incorrect PIN.", pa: "ਗਲਤ PIN।" },

  // Transactions
  transactionsTitle: { en: "Transactions", pa: "ਲੈਣ-ਦੇਣ" },
  txShownSub: { en: "{n} of {total} shown", pa: "{total} ਵਿੱਚੋਂ {n} ਦਿਖਾਏ ਗਏ" },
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
  filterByTextAria: { en: "Filter transactions by text", pa: "ਲੈਣ-ਦੇਣ ਟੈਕਸਟ ਨਾਲ ਫਿਲਟਰ ਕਰੋ" },
  filterByAccountAria: { en: "Filter by account", pa: "ਖਾਤੇ ਅਨੁਸਾਰ ਫਿਲਟਰ ਕਰੋ" },
  filterByCategoryAria: { en: "Filter by category", pa: "ਸ਼੍ਰੇਣੀ ਅਨੁਸਾਰ ਫਿਲਟਰ ਕਰੋ" },
  filterByTagAria: { en: "Filter by tag", pa: "ਟੈਗ ਅਨੁਸਾਰ ਫਿਲਟਰ ਕਰੋ" },
  allAccountsOpt: { en: "All accounts", pa: "ਸਾਰੇ ਖਾਤੇ" },
  allCategoriesOpt: { en: "All categories", pa: "ਸਾਰੀਆਂ ਸ਼੍ਰੇਣੀਆਂ" },
  allTagsOpt: { en: "All tags", pa: "ਸਾਰੇ ਟੈਗ" },
  clickTxHint: {
    en: "Click any transaction to view or edit details",
    pa: "ਵੇਰਵਾ ਦੇਖਣ ਜਾਂ ਸੋਧਣ ਲਈ ਕਿਸੇ ਵੀ ਲੈਣ-ਦੇਣ 'ਤੇ ਕਲਿੱਕ ਕਰੋ",
  },
  noTxMatch: { en: "No transactions match.", pa: "ਕੋਈ ਮੇਲ ਖਾਂਦਾ ਲੈਣ-ਦੇਣ ਨਹੀਂ ਮਿਲਿਆ।" },
  verifyPinDeleteTx: {
    en: "Verify PIN to delete transactions",
    pa: "ਲੈਣ-ਦੇਣ ਮਿਟਾਉਣ ਲਈ PIN ਦੀ ਪੁਸ਼ਟੀ ਕਰੋ",
  },
  txUpdated: { en: "Transaction updated", pa: "ਲੈਣ-ਦੇਣ ਅੱਪਡੇਟ ਹੋ ਗਿਆ" },
  txAdded: { en: "Transaction added", pa: "ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਹੋ ਗਿਆ" },
  txMovedToTrash: {
    en: "Transaction moved to Trashbin",
    pa: "ਲੈਣ-ਦੇਣ ਰੱਦੀ ਵਿੱਚ ਭੇਜਿਆ ਗਿਆ",
  },
  bulkTxMovedToTrash: {
    en: "Moved {n} transactions to Trashbin",
    pa: "{n} ਲੈਣ-ਦੇਣ ਰੱਦੀ ਵਿੱਚ ਭੇਜੇ ਗਏ",
  },
  bulkTxMovedOneToTrash: {
    en: "Moved 1 transaction to Trashbin",
    pa: "1 ਲੈਣ-ਦੇਣ ਰੱਦੀ ਵਿੱਚ ਭੇਜਿਆ ਗਿਆ",
  },
  deleteNamedTitle: { en: 'Delete "{name}"?', pa: 'ਕੀ "{name}" ਨੂੰ ਮਿਟਾਉਣਾ ਹੈ?' },
  transferToPrefix: { en: "Transfer → {name}", pa: "ਟ੍ਰਾਂਸਫਰ → {name}" },
  transferFromPrefix: { en: "Transfer from {name}", pa: "{name} ਤੋਂ ਟ੍ਰਾਂਸਫਰ" },
  transferToAccPrefix: { en: "Transfer to {name}", pa: "{name} ਨੂੰ ਟ੍ਰਾਂਸਫਰ" },
  lentPrefix: { en: "Lent → {name}", pa: "ਉਧਾਰ ਦਿੱਤਾ → {name}" },
  lentToPrefix: { en: "Lent to {name}", pa: "{name} ਨੂੰ ਉਧਾਰ ਦਿੱਤਾ" },
  collectionPrefix: { en: "Collection ← {name}", pa: "ਵਸੂਲੀ ← {name}" },
  collectedFromPrefix: { en: "Collected from {name}", pa: "{name} ਤੋਂ ਵਸੂਲੀ" },
  splitPrefix: { en: "Split: {items}", pa: "ਵੰਡ: {items}" },
  directionOverride: { en: "Direction override", pa: "ਦਿਸ਼ਾ ਓਵਰਰਾਈਡ" },
  defaultOpt: { en: "Default", pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ" },
  creditPlus: { en: "Credit (+)", pa: "ਕ੍ਰੈਡਿਟ (+)" },
  debitMinus: { en: "Debit (-)", pa: "ਡੈਬਿਟ (-)" },
  originalBorrowing: { en: "Original borrowing", pa: "ਮੂਲ ਉਧਾਰ" },
  chooseBorrowing: { en: "Choose borrowing", pa: "ਉਧਾਰ ਚੁਣੋ" },
  personAccount: { en: "Person account", pa: "ਵਿਅਕਤੀ ਖਾਤਾ" },
  choosePersonPlaceholder: { en: "Choose person…", pa: "ਵਿਅਕਤੀ ਚੁਣੋ…" },
  newPersonAccount: { en: "New person account", pa: "ਨਵਾਂ ਵਿਅਕਤੀ ਖਾਤਾ" },
  personNamePlaceholder: { en: "Person name, e.g. abc", pa: "ਵਿਅਕਤੀ ਦਾ ਨਾਮ, ਜਿਵੇਂ ਗੁਰਪ੍ਰੀਤ" },
  personCreatedToast: {
    en: 'Person account "{name}" created',
    pa: 'ਵਿਅਕਤੀ ਖਾਤਾ "{name}" ਬਣ ਗਿਆ',
  },
  originalExpense: { en: "Original expense", pa: "ਮੂਲ ਖਰਚਾ" },
  chooseOriginalExpense: { en: "Choose original expense", pa: "ਮੂਲ ਖਰਚਾ ਚੁਣੋ" },
  descPlaceholder: { en: "e.g. Weekly groceries", pa: "ਜਿਵੇਂ: ਹਫ਼ਤਾਵਾਰੀ ਰਾਸ਼ਨ" },
  noPurpose: { en: "No purpose", pa: "ਕੋਈ ਉਦੇਸ਼ ਨਹੀਂ" },
  repeatLabel: { en: "Repeat", pa: "ਦੁਹਰਾਓ" },
  doesNotRepeat: { en: "Does not repeat", pa: "ਦੁਹਰਾਇਆ ਨਹੀਂ ਜਾਂਦਾ" },
  everyWeek: { en: "Every week", pa: "ਹਰ ਹਫ਼ਤੇ" },
  everyMonth: { en: "Every month", pa: "ਹਰ ਮਹੀਨੇ" },
  tagsPlaceholder: { en: "comma separated", pa: "ਕੌਮੇ ਨਾਲ ਵੱਖ ਕਰੋ" },
  loanDebtPayment: { en: "Loan / debt payment", pa: "ਕਰਜ਼ਾ / ਲੋਨ ਭੁਗਤਾਨ" },
  notDebtPayment: { en: "Not a debt payment", pa: "ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਨਹੀਂ" },
  commentPlaceholder: { en: "Optional note or memo", pa: "ਵਿਕਲਪਿਕ ਨੋਟ ਜਾਂ ਮੈਮੋ" },
  advancedOptions: { en: "Advanced Options", pa: "ਉੱਨਤ ਵਿਕਲਪ" },
  categoryAndSubcategory: { en: "Category & Subcategory", pa: "ਸ਼੍ਰੇਣੀ ਅਤੇ ਉਪ-ਸ਼੍ਰੇਣੀ" },
  singleMode: { en: "Single", pa: "ਇੱਕਲਾ" },
  splitMode: { en: "Split (2+)", pa: "ਵੰਡ (2+)" },
  lineNumber: { en: "Line {n}", pa: "ਲਾਈਨ {n}" },
  categoryPlaceholderOpt: { en: "Category…", pa: "ਸ਼੍ਰੇਣੀ…" },
  subcategoryPlaceholderOpt: { en: "Subcategory…", pa: "ਉਪ-ਸ਼੍ਰੇਣੀ…" },
  generalOpt: { en: "General", pa: "ਆਮ" },
  splitTagsPlaceholder: {
    en: "Tags for this line (comma separated)",
    pa: "ਇਸ ਲਾਈਨ ਲਈ ਟੈਗ (ਕੌਮੇ ਨਾਲ ਵੱਖ ਕਰੋ)",
  },
  addLine: { en: "Add line", pa: "ਲਾਈਨ ਸ਼ਾਮਲ ਕਰੋ" },
  addAccountRow: { en: "Add account", pa: "ਖਾਤਾ ਸ਼ਾਮਲ ਕਰੋ" },
  removeAccountRowAria: { en: "Remove account row", pa: "ਖਾਤਾ ਲਾਈਨ ਹਟਾਓ" },
  balancedWord: { en: "Balanced", pa: "ਸੰਤੁਲਿਤ" },
  allocatedAmountLabel: { en: "Allocated {amount}", pa: "ਵੰਡੀ {amount}" },
  remainingAmountLabel: { en: "Remaining {amount}", pa: "ਬਾਕੀ {amount}" },
  splitAccountBadge: { en: "Split Account", pa: "ਵੰਡਿਆ ਖਾਤਾ" },
  accountBreakdown: { en: "Account breakdown", pa: "ਖਾਤਾ ਵੰਡ ਵੇਰਵਾ" },
  accountSplitModeAria: { en: "Account split mode", pa: "ਖਾਤਾ ਵੰਡ ਮੋਡ" },
  percentageAria: { en: "Percentage for account {n}", pa: "ਖਾਤੇ {n} ਲਈ ਪ੍ਰਤੀਸ਼ਤ" },
  splitOfTotalLabel: { en: "{portion} of {total}", pa: "{total} ਵਿੱਚੋਂ {portion}" },

  // Tx Detail & Quick Actions
  recurringBadge: { en: "Recurring", pa: "ਦੁਹਰਾਇਆ" },
  collectedFromLabel: { en: "Collected from", pa: "ਕਿਸ ਤੋਂ ਵਸੂਲਿਆ" },
  borrowerLabel: { en: "Borrower", pa: "ਉਧਾਰ ਲੈਣ ਵਾਲਾ" },
  linkedDebtLabel: { en: "Linked debt", pa: "ਜੁੜਿਆ ਕਰਜ਼ਾ" },
  cropLimitLoanLabel: { en: "Crop Limit / Loan", pa: "ਫਸਲ ਲਿਮਿਟ / ਕਰਜ਼ਾ" },
  arhtiyaLoanLabel: { en: "Merchant / Arhtiya Loan", pa: "ਵਪਾਰੀ / ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ" },
  transferBreakdown: { en: "Transfer Breakdown", pa: "ਟ੍ਰਾਂਸਫਰ ਵੇਰਵਾ" },
  paymentBreakdown: { en: "Payment Breakdown", pa: "ਭੁਗਤਾਨ ਵੇਰਵਾ" },
  transferredToAccText: {
    en: "{amount} transferred to account",
    pa: "{amount} ਖਾਤੇ ਵਿੱਚ ਟ੍ਰਾਂਸਫਰ ਕੀਤੇ ਗਏ",
  },
  principalPlusInterestText: {
    en: "{principal} principal + {interest} interest",
    pa: "{principal} ਮੂਲ + {interest} ਵਿਆਜ",
  },
  interestAmountOnlyText: { en: "{interest} interest", pa: "{interest} ਵਿਆਜ" },
  originalTxLabel: { en: "Original transaction", pa: "ਮੂਲ ਲੈਣ-ਦੇਣ" },
  returnedSoFar: { en: "Returned so far", pa: "ਹੁਣ ਤੱਕ ਵਾਪਸ" },
  pendingToCollect: { en: "Pending to collect", pa: "ਵਸੂਲੀ ਬਾਕੀ" },
  relatedTransactions: { en: "Related transactions", pa: "ਸੰਬੰਧਿਤ ਲੈਣ-ਦੇਣ" },
  pendingWithAmount: { en: "Pending {amount}", pa: "ਬਾਕੀ {amount}" },
  leftToReturn: { en: "{amount} left to return", pa: "ਵਾਪਸੀ ਲਈ {amount} ਬਾਕੀ" },
  leftSuffix: { en: "left", pa: "ਬਾਕੀ" },
  returnedAmountLabel: { en: "Returned amount", pa: "ਵਾਪਸ ਕੀਤੀ ਰਕਮ" },
  refundRecorded: { en: "Refund recorded", pa: "ਰਿਫੰਡ ਦਰਜ ਹੋ ਗਿਆ" },
  reimbursementRecorded: { en: "Reimbursement recorded", pa: "ਭਰਪਾਈ ਦਰਜ ਹੋ ਗਈ" },
  pendingWord: { en: "pending", pa: "ਬਾਕੀ" },
  receivingAccount: { en: "Receiving account", pa: "ਪ੍ਰਾਪਤ ਕਰਨ ਵਾਲਾ ਖਾਤਾ" },
  collectionNotePlaceholder: {
    en: "Optional note about this collection",
    pa: "ਇਸ ਵਸੂਲੀ ਬਾਰੇ ਵਿਕਲਪਿਕ ਨੋਟ",
  },
  collectionRecorded: { en: "Collection recorded", pa: "ਵਸੂਲੀ ਦਰਜ ਹੋ ਗਈ" },
  collectTotalTitle: { en: "Collect Total / Settle All", pa: "ਕੁੱਲ ਵਸੂਲੀ / ਸਾਰਾ ਨਿਪਟਾਰਾ" },
  totalWord: { en: "total", pa: "ਕੁੱਲ" },
  collectTotalButton: { en: "Collect Total ({amount})", pa: "ਕੁੱਲ ਵਸੂਲੀ ({amount})" },
  settlementNotePlaceholder: {
    en: "Optional note about this settlement",
    pa: "ਇਸ ਨਿਪਟਾਰੇ ਬਾਰੇ ਵਿਕਲਪਿਕ ਨੋਟ",
  },
  collectedTotalToast: {
    en: "{name} ਤੋਂ {amount} ਵਸੂਲ ਕੀਤੇ ਗਏ",
    pa: "{name} ਤੋਂ {amount} ਵਸੂਲ ਕੀਤੇ ਗਏ",
  },
  collectedTotalToastEn: {
    en: "Collected {amount} from {name}",
    pa: "{name} ਤੋਂ {amount} ਵਸੂਲ ਕੀਤੇ ਗਏ",
  },
  owedWord: { en: "owed", pa: "ਬਕਾਇਆ" },
  paybackOpeningNotice: {
    en: "This loan starts from an opening balance; there is no original transaction to link.",
    pa: "ਇਹ ਕਰਜ਼ਾ ਸ਼ੁਰੂਆਤੀ ਬਕਾਏ ਤੋਂ ਸ਼ੁਰੂ ਹੁੰਦਾ ਹੈ; ਜੋੜਨ ਲਈ ਕੋਈ ਮੂਲ ਲੈਣ-ਦੇਣ ਨਹੀਂ ਹੈ।",
  },
  paidFromAccountLower: { en: "Paid from account", pa: "ਕਿਸ ਖਾਤੇ ਤੋਂ ਭੁਗਤਾਨ" },
  paybackRecorded: { en: "Payback recorded", pa: "ਵਾਪਸੀ ਦਰਜ ਹੋ ਗਈ" },
  borrowedRecorded: { en: "Borrowed funds recorded", pa: "ਉਧਾਰ ਰਕਮ ਦਰਜ ਹੋ ਗਈ" },

  // Accounts & Person Accounts & Ledger
  accountsTitle: { en: "Accounts", pa: "ਖਾਤੇ" },
  accountsSub: {
    en: "Opening balance is what the account held when you started tracking. Enter money owed (cards, loans) as a negative number.",
    pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ ਉਹ ਰਕਮ ਹੈ ਜੋ ਟਰੈਕਿੰਗ ਸ਼ੁਰੂ ਕਰਨ ਵੇਲੇ ਖਾਤੇ ਵਿੱਚ ਸੀ। ਦੇਣਦਾਰੀਆਂ (ਕਾਰਡ, ਕਰਜ਼ੇ) ਨੂੰ ਨੈਗੇਟਿਵ (-) ਵਿੱਚ ਦਰਜ ਕਰੋ।",
  },
  newAccount: { en: "New account", pa: "ਨਵਾਂ ਖਾਤਾ" },
  editAccount: { en: "Edit account", pa: "ਖਾਤਾ ਸੋਧੋ" },
  addAccount: { en: "Add account", pa: "ਖਾਤਾ ਸ਼ਾਮਲ ਕਰੋ" },
  accountName: { en: "Name", pa: "ਨਾਮ" },
  accountNamePlaceholder: { en: "e.g. Joint Checking", pa: "ਜਿਵੇਂ: ਸਾਂਝਾ ਬੈਂਕ ਖਾਤਾ" },
  accountType: { en: "Type", pa: "ਕਿਸਮ" },
  accountIcon: { en: "Icon", pa: "ਆਈਕਨ" },
  openingBalance: { en: "Opening balance", pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ" },
  originalOpeningBalance: { en: "Original opening balance", pa: "ਮੂਲ ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ" },
  currentBalance: { en: "Current balance", pa: "ਮੌਜੂਦਾ ਬਕਾਇਆ" },
  amountBorrowed: { en: "Amount borrowed", pa: "ਉਧਾਰ ਲਈ ਰਕਮ" },
  borrowedFrom: { en: "Borrowed from", pa: "ਕਿਸ ਤੋਂ ਉਧਾਰ ਲਿਆ" },
  borrowedFromPlaceholder: { en: "e.g. Mom, Alex", pa: "ਜਿਵੇਂ: ਦੋਸਤ, ਰਿਸ਼ਤੇਦਾਰ" },
  depositIntoAccount: { en: "Deposit borrowed cash into", pa: "ਉਧਾਰ ਰਕਮ ਕਿਸ ਖਾਤੇ ਵਿੱਚ ਜਮ੍ਹਾ ਹੋਈ" },
  openingOnlyOpt: {
    en: "Opening balance only (no cash deposit)",
    pa: "ਸਿਰਫ਼ ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ (ਕੋਈ ਨਕਦ ਜਮ੍ਹਾ ਨਹੀਂ)",
  },
  defaultModeLabel: { en: "Default mode", pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਮੋਡ" },
  statementDateOpt: { en: "Statement Date (optional)", pa: "ਸਟੇਟਮੈਂਟ ਤਾਰੀਖ਼ (ਵਿਕਲਪਿਕ)" },
  monthlyStatementDayOpt: {
    en: "Monthly Statement Day (1–31)",
    pa: "ਮਹੀਨਾਵਾਰ ਸਟੇਟਮੈਂਟ ਦਿਨ (1–31)",
  },
  dueDateOpt: { en: "Due Date (optional)", pa: "ਭੁਗਤਾਨ ਤਾਰੀਖ਼ (ਵਿਕਲਪਿਕ)" },
  paymentDueDayOpt: { en: "Payment due day (optional)", pa: "ਭੁਗਤਾਨ ਦਾ ਦਿਨ (ਵਿਕਲਪਿਕ)" },
  dayPlaceholderCredit: { en: "Day of month (1–31), e.g. 25", pa: "ਮਹੀਨੇ ਦਾ ਦਿਨ (1–31), ਜਿਵੇਂ 25" },
  dayPlaceholderStmt: { en: "Day of month (1–31), e.g. 5", pa: "ਮਹੀਨੇ ਦਾ ਦਿਨ (1–31), ਜਿਵੇਂ 5" },
  dayPlaceholderLoan: { en: "Day of month, e.g. 15", pa: "ਮਹੀਨੇ ਦਾ ਦਿਨ, ਜਿਵੇਂ 15" },
  enterDay1to31: { en: "Enter a day from 1 to 31.", pa: "1 ਤੋਂ 31 ਤੱਕ ਕੋਈ ਦਿਨ ਦਰਜ ਕਰੋ।" },
  reminderSound: { en: "Reminder sound", pa: "ਯਾਦ-ਦਹਾਨੀ ਆਵਾਜ਼" },
  previewSoundAria: { en: "Preview sound", pa: "ਆਵਾਜ਼ ਸੁਣੋ" },
  reminderSoundHint: {
    en: "Plays on the Dashboard when a payment is 3 days away. After saving, use the calendar button on the account to add a repeating reminder to your Calendar.",
    pa: "ਭੁਗਤਾਨ 3 ਦਿਨ ਦੂਰ ਹੋਣ 'ਤੇ ਮੁੱਖ ਪੰਨੇ 'ਤੇ ਵੱਜਦੀ ਹੈ। ਸੰਭਾਲਣ ਤੋਂ ਬਾਅਦ ਕੈਲੰਡਰ ਰੀਮਾਈਂਡਰ ਜੋੜਨ ਲਈ ਖਾਤੇ 'ਤੇ ਕੈਲੰਡਰ ਬਟਨ ਵਰਤੋ।",
  },
  accountUpdated: { en: "Account updated", pa: "ਖਾਤਾ ਅੱਪਡੇਟ ਹੋ ਗਿਆ" },
  accountAdded: { en: "Account added", pa: "ਖਾਤਾ ਸ਼ਾਮਲ ਹੋ ਗਿਆ" },
  accountAddedSwitched: {
    en: "Account added (switched to Both so custom items appear)",
    pa: "ਖਾਤਾ ਸ਼ਾਮਲ ਹੋ ਗਿਆ (ਕਸਟਮ ਆਈਟਮਾਂ ਦਿਖਾਉਣ ਲਈ ਦੋਵੇਂ ਮੋਡ ਚਾਲੂ)",
  },
  verifyPinDeleteAccounts: {
    en: "Verify PIN to delete accounts",
    pa: "ਖਾਤੇ ਮਿਟਾਉਣ ਲਈ PIN ਦੀ ਪੁਸ਼ਟੀ ਕਰੋ",
  },
  selectedAccountsBlockedErr: {
    en: "Selected accounts still have transactions. Delete or move their transactions first.",
    pa: "ਚੁਣੇ ਖਾਤਿਆਂ ਵਿੱਚ ਅਜੇ ਲੈਣ-ਦੇਣ ਮੌਜੂਦ ਹਨ। ਪਹਿਲਾਂ ਉਨ੍ਹਾਂ ਦੇ ਲੈਣ-ਦੇਣ ਮਿਟਾਓ ਜਾਂ ਬਦਲੋ।",
  },
  lentBorrowTitle: { en: "Lent / Borrow", pa: "ਉਧਾਰ ਦਿੱਤਾ / ਲਿਆ" },
  noPersonAccountsYet: {
    en: 'No person accounts yet. Add a "Lent" or "Lent money" transaction, or click "Borrow Money" to track money lent to or borrowed from someone.',
    pa: 'ਅਜੇ ਕੋਈ ਵਿਅਕਤੀ ਖਾਤਾ ਨਹੀਂ ਹੈ। ਕਿਸੇ ਨੂੰ ਉਧਾਰ ਦਿੱਤੀ ਜਾਂ ਲਈ ਰਕਮ ਟਰੈਕ ਕਰਨ ਲਈ "ਉਧਾਰ ਦਿੱਤਾ" ਲੈਣ-ਦੇਣ ਜੋੜੋ ਜਾਂ "ਉਧਾਰ ਲਓ" \'ਤੇ ਕਲਿੱਕ ਕਰੋ।',
  },
  moneyLentTitle: { en: "Money Lent / To Collect", pa: "ਉਧਾਰ ਦਿੱਤਾ / ਵਸੂਲੀ" },
  moneyBorrowedTitle: { en: "Money Borrowed / To Pay Back", pa: "ਉਧਾਰ ਲਿਆ / ਵਾਪਸ ਕਰਨਾ" },
  recordCollection: { en: "Record Collection", pa: "ਵਸੂਲੀ ਦਰਜ ਕਰੋ" },
  recordPayback: { en: "Record Payback", pa: "ਵਾਪਸੀ ਦਰਜ ਕਰੋ" },
  borrowMoney: { en: "Borrow Money", pa: "ਉਧਾਰ ਲਓ" },
  accountNotFound: { en: "This account doesn't exist anymore.", pa: "ਇਹ ਖਾਤਾ ਹੁਣ ਮੌਜੂਦ ਨਹੀਂ ਹੈ।" },
  accountHasTxErr: {
    en: "This account has transactions. Delete or move them first.",
    pa: "ਇਸ ਖਾਤੇ ਵਿੱਚ ਲੈਣ-ਦੇਣ ਮੌਜੂਦ ਹਨ। ਪਹਿਲਾਂ ਉਨ੍ਹਾਂ ਨੂੰ ਮਿਟਾਓ ਜਾਂ ਬਦਲੋ।",
  },
  deleteAccountTitle: { en: 'Delete account "{name}"?', pa: 'ਕੀ ਖਾਤਾ "{name}" ਮਿਟਾਉਣਾ ਹੈ?' },
  calendarReminder: { en: "Calendar reminder", pa: "ਕੈਲੰਡਰ ਰੀਮਾਈਂਡਰ" },
  editOpeningBalanceAria: { en: "Edit opening balance", pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ ਸੋਧੋ" },
  upcomingStatementDate: { en: "Upcoming statement date", pa: "ਆਉਣ ਵਾਲੀ ਸਟੇਟਮੈਂਟ ਤਾਰੀਖ਼" },
  upcomingDueDate: { en: "Upcoming due date", pa: "ਆਉਣ ਵਾਲੀ ਭੁਗਤਾਨ ਤਾਰੀਖ਼" },
  noTxInAccountYet: {
    en: "No transactions in this account yet.",
    pa: "ਇਸ ਖਾਤੇ ਵਿੱਚ ਅਜੇ ਕੋਈ ਲੈਣ-ਦੇਣ ਨਹੀਂ ਹੈ।",
  },
  editOpeningBalanceTitle: { en: "Edit opening balance", pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ ਸੋਧੋ" },
  enterPinEditOpeningTitle: {
    en: "Enter PIN to edit opening balance",
    pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ ਸੋਧਣ ਲਈ PIN ਦਰਜ ਕਰੋ",
  },
  setFourDigitPinTitle: { en: "Set a 4-digit PIN", pa: "4-ਅੰਕਾਂ ਦਾ PIN ਸੈੱਟ ਕਰੋ" },
  openingPinProtectDesc: {
    en: "Set a 4-digit PIN to protect opening balance edits and your Trashbin.",
    pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ ਸੋਧਾਂ ਅਤੇ ਆਪਣੀ ਰੱਦੀ ਦੀ ਸੁਰੱਖਿਆ ਲਈ 4-ਅੰਕਾਂ ਦਾ PIN ਸੈੱਟ ਕਰੋ।",
  },
  setPinAndContinue: { en: "Set PIN & Continue", pa: "PIN ਸੈੱਟ ਕਰੋ ਅਤੇ ਜਾਰੀ ਰੱਖੋ" },
  recalculatedCurrentBalance: {
    en: "Recalculated current balance",
    pa: "ਮੁੜ-ਗਣਨਾ ਕੀਤਾ ਮੌਜੂਦਾ ਬਕਾਇਆ",
  },
  openingBalanceUpdated: { en: "Opening balance updated", pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ ਅੱਪਡੇਟ ਹੋ ਗਿਆ" },
  personNotFound: {
    en: "This person account doesn't exist anymore.",
    pa: "ਇਹ ਵਿਅਕਤੀ ਖਾਤਾ ਹੁਣ ਮੌਜੂਦ ਨਹੀਂ ਹੈ।",
  },
  personAccountLabel: { en: "Person account", pa: "ਵਿਅਕਤੀ ਖਾਤਾ" },
  netBalanceLabel: { en: "Net balance", pa: "ਕੁੱਲ ਬਕਾਇਆ" },
  individualTransactions: { en: "Individual transactions", pa: "ਵੱਖਰੇ ਲੈਣ-ਦੇਣ" },
  moneyLentHeading: { en: "Money Lent", pa: "ਉਧਾਰ ਦਿੱਤਾ ਪੈਸਾ" },
  moneyBorrowedHeading: { en: "Money Borrowed", pa: "ਉਧਾਰ ਲਿਆ ਪੈਸਾ" },
  collectBtn: { en: "Collect", pa: "ਵਸੂਲ ਕਰੋ" },
  splitBadge: { en: "Split", pa: "ਵੰਡ" },
  statementPeriod: { en: "Statement Period", pa: "ਸਟੇਟਮੈਂਟ ਮਿਆਦ" },
  expandAll: { en: "Expand All", pa: "ਸਭ ਖੋਲ੍ਹੋ" },
  collapseAll: { en: "Collapse All", pa: "ਸਭ ਬੰਦ ਕਰੋ" },
  statementNetLabel: { en: "Period Net", pa: "ਮਿਆਦ ਦਾ ਕੁੱਲ" },
  startingBalanceLabel: { en: "Starting Balance", pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ" },
  endingBalanceLabel: { en: "Ending Balance", pa: "ਅੰਤਿਮ ਬਕਾਇਆ" },
  pdfShort: { en: "PDF", pa: "PDF" },
  excelShort: { en: "Excel", pa: "Excel" },
  payCreditCard: { en: "Pay Card", pa: "ਕਾਰਡ ਭੁਗਤਾਨ" },
  creditCardPaymentLabel: { en: "Credit Card Payment", pa: "ਕ੍ਰੈਡਿਟ ਕਾਰਡ ਭੁਗਤਾਨ" },
  creditCardPaymentModeAria: {
    en: "Credit card payment mode",
    pa: "ਕ੍ਰੈਡਿਟ ਕਾਰਡ ਭੁਗਤਾਨ ਢੰਗ",
  },
  paySpecificStatement: { en: "Pay Specific Statement", pa: "ਖ਼ਾਸ ਸਟੇਟਮੈਂਟ ਭਰੋ" },
  generalPayment: { en: "General Payment", pa: "ਆਮ ਭੁਗਤਾਨ" },
  chooseStatementOpt: { en: "Choose statement period", pa: "ਸਟੇਟਮੈਂਟ ਮਿਆਦ ਚੁਣੋ" },
  paidBadge: { en: "Paid", pa: "ਭੁਗਤਾਨ ਹੋਇਆ" },
  partiallyPaidBadge: { en: "Partially Paid", pa: "ਅੰਸ਼ਕ ਭੁਗਤਾਨ" },
  unpaidBadge: { en: "Unpaid", pa: "ਬਕਾਇਆ" },
  remainingStatementBalance: {
    en: "Remaining Statement Balance",
    pa: "ਬਾਕੀ ਸਟੇਟਮੈਂਟ ਬਕਾਇਆ",
  },
  statementTotalLabel: { en: "Statement Charges", pa: "ਸਟੇਟਮੈਂਟ ਬਿੱਲ" },
  paidTowardStatementLabel: { en: "Paid Toward Statement", pa: "ਸਟੇਟਮੈਂਟ ਲਈ ਭਰਿਆ" },
  overallCardBalanceLabel: { en: "Overall Card Balance", pa: "ਕੁੱਲ ਕਾਰਡ ਬਕਾਇਆ" },
  noCardStatementsHint: {
    en: "No statement cycles generated yet. Set a Statement Date on this card or use General Payment.",
    pa: "ਅਜੇ ਕੋਈ ਸਟੇਟਮੈਂਟ ਚੱਕਰ ਨਹੀਂ ਬਣਿਆ। ਇਸ ਕਾਰਡ 'ਤੇ ਸਟੇਟਮੈਂਟ ਤਾਰੀਖ਼ ਸੈੱਟ ਕਰੋ ਜਾਂ ਆਮ ਭੁਗਤਾਨ ਵਰਤੋ।",
  },
  generalPaymentHint: {
    en: "Applies directly toward the overall credit card balance.",
    pa: "ਸਿੱਧਾ ਕੁੱਲ ਕ੍ਰੈਡਿਟ ਕਾਰਡ ਬਕਾਏ ਵਿੱਚ ਜੁੜਦਾ ਹੈ।",
  },
  payStatementBtn: { en: "Pay Statement", pa: "ਸਟੇਟਮੈਂਟ ਭਰੋ" },
  downloadStatementPdfAria: {
    en: "Download statement PDF for {period}",
    pa: "{period} ਲਈ ਸਟੇਟਮੈਂਟ PDF ਡਾਊਨਲੋਡ ਕਰੋ",
  },
  downloadStatementExcelAria: {
    en: "Download statement Excel for {period}",
    pa: "{period} ਲਈ ਸਟੇਟਮੈਂਟ Excel ਡਾਊਨਲੋਡ ਕਰੋ",
  },

  // Categories
  categoriesTitle: { en: "Categories", pa: "ਸ਼੍ਰੇਣੀਆਂ" },
  categoriesSub: {
    en: "Parent categories with nested subcategories.",
    pa: "ਮੁੱਖ ਸ਼੍ਰੇਣੀਆਂ ਅਤੇ ਉਪ-ਸ਼੍ਰੇਣੀਆਂ।",
  },
  newCategoryPlaceholder: { en: "New category, e.g. Health", pa: "ਨਵੀਂ ਸ਼੍ਰੇਣੀ, ਜਿਵੇਂ ਸਿਹਤ" },
  categoryAddedSwitched: {
    en: "Category added (switched to Both so custom items appear)",
    pa: "ਸ਼੍ਰੇਣੀ ਸ਼ਾਮਲ ਹੋ ਗਈ (ਕਸਟਮ ਆਈਟਮਾਂ ਦਿਖਾਉਣ ਲਈ ਦੋਵੇਂ ਮੋਡ ਚਾਲੂ)",
  },
  noCategoriesInMode: {
    en: "No categories in this mode yet.",
    pa: "ਇਸ ਮੋਡ ਵਿੱਚ ਅਜੇ ਕੋਈ ਸ਼੍ਰੇਣੀ ਨਹੀਂ ਹੈ।",
  },
  selectedCategoriesUsedErr: {
    en: "Selected categories are used by existing transactions and cannot be deleted.",
    pa: "ਚੁਣੀਆਂ ਸ਼੍ਰੇਣੀਆਂ ਮੌਜੂਦਾ ਲੈਣ-ਦੇਣ ਵਿੱਚ ਵਰਤੀਆਂ ਜਾ ਰਹੀਆਂ ਹਨ ਅਤੇ ਮਿਟਾਈਆਂ ਨਹੀਂ ਜਾ ਸਕਦੀਆਂ।",
  },
  verifyPinDeleteCategories: {
    en: "Verify PIN to delete categories",
    pa: "ਸ਼੍ਰੇਣੀਆਂ ਮਿਟਾਉਣ ਲਈ PIN ਦੀ ਪੁਸ਼ਟੀ ਕਰੋ",
  },
  categoryDetailsTitle: { en: "Category details", pa: "ਸ਼੍ਰੇਣੀ ਦਾ ਵੇਰਵਾ" },
  subUsedErr: {
    en: "Transactions use this subcategory.",
    pa: "ਇਹ ਉਪ-ਸ਼੍ਰੇਣੀ ਲੈਣ-ਦੇਣ ਵਿੱਚ ਵਰਤੀ ਜਾ ਰਹੀ ਹੈ।",
  },
  catUsedErr: {
    en: "Transactions use this category.",
    pa: "ਇਹ ਸ਼੍ਰੇਣੀ ਲੈਣ-ਦੇਣ ਵਿੱਚ ਵਰਤੀ ਜਾ ਰਹੀ ਹੈ।",
  },
  deleteSubTitle: { en: "Delete this subcategory?", pa: "ਕੀ ਇਹ ਉਪ-ਸ਼੍ਰੇਣੀ ਮਿਟਾਉਣੀ ਹੈ?" },
  subMovedToTrash: { en: "Subcategory moved to Trashbin", pa: "ਉਪ-ਸ਼੍ਰੇਣੀ ਰੱਦੀ ਵਿੱਚ ਭੇਜੀ ਗਈ" },
  deleteCategoryTitle: { en: 'Delete category "{name}"?', pa: 'ਕੀ ਸ਼੍ਰੇਣੀ "{name}" ਮਿਟਾਉਣੀ ਹੈ?' },
  catMovedToTrash: { en: "Category moved to Trashbin", pa: "ਸ਼੍ਰੇਣੀ ਰੱਦੀ ਵਿੱਚ ਭੇਜੀ ਗਈ" },
  noSubcategories: { en: "No subcategories", pa: "ਕੋਈ ਉਪ-ਸ਼੍ਰੇਣੀ ਨਹੀਂ" },
  addSubcategoryPlaceholder: { en: "Add subcategory", pa: "ਉਪ-ਸ਼੍ਰੇਣੀ ਸ਼ਾਮਲ ਕਰੋ" },
  subCountOne: { en: "{n} sub", pa: "{n} ਉਪ" },
  subCountMany: { en: "{n} subs", pa: "{n} ਉਪ" },
  changeCategoryIconTitle: { en: "Change category icon", pa: "ਸ਼੍ਰੇਣੀ ਆਈਕਨ ਬਦਲੋ" },
  changeSubIconTitle: { en: "Change subcategory icon", pa: "ਉਪ-ਸ਼੍ਰੇਣੀ ਆਈਕਨ ਬਦਲੋ" },
  chooseSubIconTitle: { en: "Choose subcategory icon", pa: "ਉਪ-ਸ਼੍ਰੇਣੀ ਆਈਕਨ ਚੁਣੋ" },

  // Icon Picker
  iconTabFinancial: { en: "Icons", pa: "ਆਈਕਨ" },
  iconTabBank: { en: "Banks & Cards", pa: "ਬੈਂਕ ਅਤੇ ਕਾਰਡ" },
  iconTabCategory: { en: "Categories", pa: "ਸ਼੍ਰੇਣੀਆਂ" },
  iconTabEmoji: { en: "Emoji", pa: "ਇਮੋਜੀ" },
  iconTabCustom: { en: "Custom", pa: "ਕਸਟਮ" },
  findIconPlaceholder: { en: "Find icon…", pa: "ਆਈਕਨ ਲੱਭੋ…" },
  monogramTitle: { en: "Color & Letter Monogram", pa: "ਰੰਗ ਅਤੇ ਅੱਖਰ ਮੋਨੋਗ੍ਰਾਮ" },
  monogramPlaceholder: { en: "1–3 letters, e.g. TD", pa: "1–3 ਅੱਖਰ, ਜਿਵੇਂ PB" },
  applyWord: { en: "Apply", pa: "ਲਾਗੂ ਕਰੋ" },
  uploadCustomImageTitle: { en: "Upload Custom Image", pa: "ਕਸਟਮ ਤਸਵੀਰ ਅੱਪਲੋਡ ਕਰੋ" },
  uploadImageBtn: { en: "Upload image", pa: "ਤਸਵੀਰ ਅੱਪਲੋਡ ਕਰੋ" },
  noMatchingIcons: { en: "No matching icons.", pa: "ਕੋਈ ਮਿਲਦਾ ਆਈਕਨ ਨਹੀਂ ਮਿਲਿਆ।" },
  customEmojiPlaceholder: {
    en: "Custom emoji or bank code (e.g. 💎 or MY)",
    pa: "ਕਸਟਮ ਇਮੋਜੀ ਜਾਂ ਬੈਂਕ ਕੋਡ (ਜਿਵੇਂ 💎 ਜਾਂ PB)",
  },

  // Debts & Loans (Unified 3-Tab + Standard + Crop Limit + Arhtiya)
  debtsTitle: { en: "Debts & Loans", pa: "ਕਰਜ਼ੇ" },
  debtsTabsAria: { en: "Debts & Loans sections", pa: "ਕਰਜ਼ੇ ਅਤੇ ਲੋਨ ਭਾਗ" },
  tabCropLimit: { en: "Crop Limit / Revolving", pa: "ਫਸਲ ਲਿਮਿਟ / ਰਿਵਾਲਵਿੰਗ" },
  tabStandardDebt: { en: "Standard Debt / Loan", pa: "ਆਮ ਕਰਜ਼ਾ / ਲੋਨ" },
  tabArhtiyaLoan: { en: "Merchant / Arhtiya Loan", pa: "ਵਪਾਰੀ / ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ" },
  setAsDefaultBtn: { en: "Set as Default", pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਵਜੋਂ ਸੈੱਟ ਕਰੋ" },
  defaultTabSavedToast: {
    en: "Default Debts & Loans tab updated",
    pa: "ਕਰਜ਼ੇ ਭਾਗ ਦਾ ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਟੈਬ ਸੈੱਟ ਹੋ ਗਿਆ",
  },
  debtsSubCrop: {
    en: "Track 10-year revolving agricultural crop limits, transfers to bank accounts, implied interest rates, and cycle renewals.",
    pa: "10-ਸਾਲਾ ਰਿਵਾਲਵਿੰਗ ਖੇਤੀਬਾੜੀ ਫਸਲ ਲਿਮਿਟ, ਬੈਂਕ ਖਾਤਿਆਂ ਵਿੱਚ ਟ੍ਰਾਂਸਫਰ, ਵਿਆਜ ਦਰਾਂ ਅਤੇ ਨਵੀਨੀਕਰਨ ਟਰੈਕ ਕਰੋ।",
  },
  debtsSubStandard: {
    en: "Link a payment by choosing the debt when you add an expense transaction — it reduces the balance here.",
    pa: "ਖਰਚਾ ਲੈਣ-ਦੇਣ ਜੋੜਨ ਵੇਲੇ ਕਰਜ਼ਾ ਚੁਣ ਕੇ ਭੁਗਤਾਨ ਜੋੜੋ — ਇਹ ਇੱਥੇ ਬਕਾਇਆ ਘਟਾਉਂਦਾ ਹੈ।",
  },
  debtsSubArhtiya: {
    en: "Track merchant and commission agent (Arhtiya) advances with automatic principal deposit, exact-day pro-rata interest, and synced repayments.",
    pa: "ਆੜ੍ਹਤੀਆ / ਵਪਾਰੀ ਕਰਜ਼ੇ, ਖਾਤੇ ਵਿੱਚ ਆਟੋਮੈਟਿਕ ਜਮ੍ਹਾ, ਦਿਨਾਂ ਅਨੁਸਾਰ ਵਿਆਜ ਅਤੇ ਭੁਗਤਾਨ ਟਰੈਕ ਕਰੋ।",
  },
  noDebtsTracked: { en: "No standard debts tracked yet.", pa: "ਅਜੇ ਕੋਈ ਆਮ ਕਰਜ਼ਾ ਦਰਜ ਨਹੀਂ ਹੈ।" },
  noArhtiyaLoansYet: {
    en: "No Merchant / Arhtiya loans tracked yet.",
    pa: "ਅਜੇ ਕੋਈ ਵਪਾਰੀ / ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਦਰਜ ਨਹੀਂ ਹੈ।",
  },
  remainingUpper: { en: "Remaining", pa: "ਬਾਕੀ" },
  principalWord: { en: "Principal", pa: "ਮੂਲ ਰਕਮ" },
  aprWord: { en: "APR", pa: "ਸਾਲਾਨਾ ਦਰ (APR)" },
  minPaymentShort: { en: "Min. payment", pa: "ਘੱਟੋ-ਘੱਟ ਕਿਸ਼ਤ" },
  estInterestMo: { en: "Est. interest / mo", pa: "ਅੰਦਾਜ਼ਨ ਵਿਆਜ / ਮਹੀਨਾ" },
  linkedPaymentsTotal: {
    en: "Linked payments · {amount} total",
    pa: "ਜੁੜੇ ਭੁਗਤਾਨ · ਕੁੱਲ {amount}",
  },
  noneYet: { en: "None yet.", pa: "ਅਜੇ ਕੋਈ ਨਹੀਂ।" },
  recordPaymentBtn: { en: "Record payment", pa: "ਭੁਗਤਾਨ ਦਰਜ ਕਰੋ" },
  recordPaymentTitleBtn: { en: "Record Payment", pa: "ਭੁਗਤਾਨ ਦਰਜ ਕਰੋ" },
  debtNameLabel: { en: "Name", pa: "ਨਾਮ" },
  debtLenderLabel: { en: "Lender", pa: "ਕਰਜ਼ਦਾਤਾ" },
  debtOriginalPrincipal: { en: "Original principal", pa: "ਅਸਲ ਮੂਲ ਰਕਮ" },
  debtBalanceOwedNow: { en: "Balance owed now", pa: "ਮੌਜੂਦਾ ਬਕਾਇਆ ਕਰਜ਼ਾ" },
  debtAprInput: { en: "Interest rate (APR %)", pa: "ਵਿਆਜ ਦਰ (APR %)" },
  debtMinimumPayment: { en: "Minimum payment", pa: "ਘੱਟੋ-ਘੱਟ ਭੁਗਤਾਨ" },
  editDebtTitle: { en: "Edit debt", pa: "ਕਰਜ਼ਾ ਸੋਧੋ" },
  newDebtTitle: { en: "New debt or loan", pa: "ਨਵਾਂ ਕਰਜ਼ਾ ਜਾਂ ਲੋਨ" },
  addDebtBtn: { en: "Add debt", pa: "ਕਰਜ਼ਾ ਸ਼ਾਮਲ ਕਰੋ" },
  addStandardLoanBtn: { en: "Add Standard Loan", pa: "ਆਮ ਕਰਜ਼ਾ ਸ਼ਾਮਲ ਕਰੋ" },
  debtUpdatedToast: { en: "Debt updated", pa: "ਕਰਜ਼ਾ ਅੱਪਡੇਟ ਹੋ ਗਿਆ" },
  debtAddedToast: { en: "Debt added", pa: "ਕਰਜ਼ਾ ਸ਼ਾਮਲ ਹੋ ਗਿਆ" },
  debtMovedTrashToast: { en: "Debt moved to Trashbin", pa: "ਕਰਜ਼ਾ ਰੱਦੀ ਵਿੱਚ ਭੇਜਿਆ ਗਿਆ" },
  unlinkPaymentsFirstErr: {
    en: "Unlink or delete its payments first.",
    pa: "ਪਹਿਲਾਂ ਇਸਦੇ ਜੁੜੇ ਭੁਗਤਾਨ ਹਟਾਓ ਜਾਂ ਮਿਟਾਓ।",
  },

  // Crop Limit / Revolving Loan
  totalSanctionedLimits: { en: "Total Sanctioned Limits", pa: "ਕੁੱਲ ਮਨਜ਼ੂਰਸ਼ੁਦਾ ਲਿਮਿਟਾਂ" },
  totalSanctionedLimit: { en: "Total Sanctioned Limit", pa: "ਕੁੱਲ ਮਨਜ਼ੂਰਸ਼ੁਦਾ ਲਿਮਿਟ" },
  activeSettledSummary: {
    en: "{active} active · {settled} settled",
    pa: "{active} ਸਰਗਰਮ · {settled} ਨਿਪਟਾਏ",
  },
  usedCropPrincipal: { en: "Used Crop Principal", pa: "ਵਰਤਿਆ ਫਸਲ ਮੂਲ" },
  usedPrincipalLabel: { en: "Used Principal", pa: "ਵਰਤਿਆ ਮੂਲ" },
  availableRemainingShort: { en: "{amount} available remaining", pa: "{amount} ਉਪਲਬਧ ਬਾਕੀ" },
  availableRemainingLimit: { en: "Available Remaining Limit", pa: "ਉਪਲਬਧ ਬਾਕੀ ਲਿਮਿਟ" },
  tenYearRevolvingTerm: { en: "10-Year Revolving Term", pa: "10-ਸਾਲਾ ਰਿਵਾਲਵਿੰਗ ਮਿਆਦ" },
  nYearRevolvingTerm: { en: "{years}-Year Revolving Term", pa: "{years}-ਸਾਲਾ ਰਿਵਾਲਵਿੰਗ ਮਿਆਦ" },
  nYearRevolvingBadge: { en: "{years}-Year Revolving", pa: "{years}-ਸਾਲਾ ਰਿਵਾਲਵਿੰਗ" },
  nMoInterestCycleBadge: { en: "{months}-Mo Interest Cycle", pa: "{months}-ਮਹੀਨੇ ਵਿਆਜ ਚੱਕਰ" },
  cycleNumBadge: { en: "Cycle #{n}", pa: "ਚੱਕਰ #{n}" },
  availableInline: { en: "Available:", pa: "ਉਪਲਬਧ:" },
  cropBannerHint: {
    en: "Draw to bank, pay 6m/12m interest, settle & re-issue",
    pa: "ਬੈਂਕ ਵਿੱਚ ਟ੍ਰਾਂਸਫਰ, 6/12 ਮਹੀਨੇ ਵਿਆਜ ਭਰੋ, ਨਿਪਟਾਓ ਅਤੇ ਮੁੜ-ਜਾਰੀ ਕਰੋ",
  },
  noCropLimitsYet: {
    en: "No crop limits or revolving agricultural loans yet.",
    pa: "ਅਜੇ ਕੋਈ ਫਸਲ ਲਿਮਿਟ ਜਾਂ ਰਿਵਾਲਵਿੰਗ ਖੇਤੀ ਕਰਜ਼ਾ ਨਹੀਂ ਹੈ।",
  },
  noCropLimitsDesc: {
    en: "Add a 10-year revolving crop limit on the right. Leave the annual interest rate blank if you want Ledgerly to auto-calculate the implied rate when you record an interest payment.",
    pa: "ਸੱਜੇ ਪਾਸੇ 10-ਸਾਲਾ ਰਿਵਾਲਵਿੰਗ ਫਸਲ ਲਿਮਿਟ ਸ਼ਾਮਲ ਕਰੋ। ਜੇ ਤੁਸੀਂ ਚਾਹੁੰਦੇ ਹੋ ਕਿ ਵਿਆਜ ਭੁਗਤਾਨ ਦਰਜ ਕਰਨ 'ਤੇ ਵਿਆਜ ਦਰ ਆਪਣੇ ਆਪ ਗਣੀ ਜਾਵੇ, ਤਾਂ ਸਾਲਾਨਾ ਦਰ ਖਾਲੀ ਛੱਡੋ।",
  },
  limitSummaryTitle: { en: "Limit Summary", pa: "ਲਿਮਿਟ ਸਾਰ" },
  actionControlsTitle: { en: "Action Controls", pa: "ਕਾਰਵਾਈ ਕੰਟਰੋਲ" },
  individualTxHistoryTitle: { en: "Individual Transaction History", pa: "ਵੱਖਰੇ ਲੈਣ-ਦੇਣ ਦਾ ਇਤਿਹਾਸ" },
  transferToAccount: { en: "Transfer to Account", pa: "ਖਾਤੇ ਵਿੱਚ ਟ੍ਰਾਂਸਫਰ ਕਰੋ" },
  payInterestOnly: { en: "Pay Interest Only", pa: "ਸਿਰਫ਼ ਵਿਆਜ ਭਰੋ" },
  settleLimit: { en: "Settle Limit", pa: "ਲਿਮਿਟ ਨਿਪਟਾਓ" },
  reIssueBtn: { en: "Re-issue", pa: "ਮੁੜ-ਜਾਰੀ ਕਰੋ" },
  annualRateLabel: { en: "Annual Rate", pa: "ਸਾਲਾਨਾ ਦਰ" },
  impliedLabel: { en: "implied", pa: "ਅੰਦਾਜ਼ਨ" },
  statedLabel: { en: "stated", pa: "ਦਰਜ" },
  autoOnPayment: { en: "Auto on payment", pa: "ਭੁਗਤਾਨ 'ਤੇ ਆਪਣੇ ਆਪ" },
  interestStartLabel: { en: "Interest Start", pa: "ਵਿਆਜ ਸ਼ੁਰੂ" },
  next6MoDueLabel: { en: "Next 6-Mo Due", pa: "ਅਗਲਾ 6-ਮਹੀਨਾ ਭੁਗਤਾਨ" },
  estAccruedIntLabel: { en: "Est. Accrued Int.", pa: "ਅੰਦਾਜ਼ਨ ਬਣਿਆ ਵਿਆਜ" },
  interestPaidLabel: { en: "Interest Paid", pa: "ਭਰਿਆ ਵਿਆਜ" },
  noCropEntriesYet: {
    en: "No transfers, interest payments, or settlements recorded yet.",
    pa: "ਅਜੇ ਕੋਈ ਟ੍ਰਾਂਸਫਰ, ਵਿਆਜ ਭੁਗਤਾਨ ਜਾਂ ਨਿਪਟਾਰਾ ਦਰਜ ਨਹੀਂ ਹੋਇਆ।",
  },
  cropBadgeTransfer: { en: "Transferred to Account", pa: "ਖਾਤੇ ਵਿੱਚ ਟ੍ਰਾਂਸਫਰ" },
  cropBadgeInterestOnly: { en: "Interest Only", pa: "ਸਿਰਫ਼ ਵਿਆਜ" },
  cropBadgeSettled: { en: "Settled", pa: "ਨਿਪਟਾਰਾ" },
  depositedToLabel: { en: "Deposited to", pa: "ਜਮ੍ਹਾ ਖਾਤਾ" },
  paidViaLabel: { en: "Paid via", pa: "ਭੁਗਤਾਨ ਖਾਤਾ" },
  resetStartPrefix: { en: "· Reset start → {date}", pa: "· ਨਵੀਂ ਸ਼ੁਰੂਆਤ → {date}" },
  drawnAmount: { en: "+{amount} drawn", pa: "+{amount} ਕਢਵਾਏ" },
  editCropLimitTitle: { en: "Edit crop limit", pa: "ਫਸਲ ਲਿਮਿਟ ਸੋਧੋ" },
  newCropLimitTitle: { en: "New crop limit", pa: "ਨਵੀਂ ਫਸਲ ਲਿਮਿਟ" },
  addCropLimitBtn: { en: "Add Crop Limit", pa: "ਫਸਲ ਲਿਮਿਟ ਸ਼ਾਮਲ ਕਰੋ" },
  limitNameLabel: { en: "Limit Name", pa: "ਲਿਮਿਟ ਦਾ ਨਾਮ" },
  limitNamePlaceholder: { en: "e.g. KCC Crop Limit", pa: "ਜਿਵੇਂ: KCC ਫਸਲ ਲਿਮਿਟ" },
  bankLenderOptLabel: { en: "Bank / Lender (optional)", pa: "ਬੈਂਕ / ਕਰਜ਼ਦਾਤਾ (ਵਿਕਲਪਿਕ)" },
  bankLenderPlaceholder: { en: "e.g. Agri Bank", pa: "ਜਿਵੇਂ: ਪੰਜਾਬ ਐਂਡ ਸਿੰਧ ਬੈਂਕ" },
  sanctionedBelowUsedErr: {
    en: "Sanctioned limit cannot be less than currently used principal ({amount}).",
    pa: "ਮਨਜ਼ੂਰਸ਼ੁਦਾ ਲਿਮਿਟ ਮੌਜੂਦਾ ਵਰਤੇ ਮੂਲ ({amount}) ਤੋਂ ਘੱਟ ਨਹੀਂ ਹੋ ਸਕਦੀ।",
  },
  startDateLabel: { en: "Start Date", pa: "ਸ਼ੁਰੂ ਤਾਰੀਖ਼" },
  revolvingTermYearsLabel: { en: "Revolving Term (Years)", pa: "ਰਿਵਾਲਵਿੰਗ ਮਿਆਦ (ਸਾਲ)" },
  expiryRenewalDateLabel: { en: "Expiry / Renewal Date", pa: "ਮਿਆਦ ਪੁੱਗਣ / ਨਵੀਨੀਕਰਨ ਤਾਰੀਖ਼" },
  expiryHelperText: {
    en: "Defaults to Start Date + 10 years; adjust manually if your bank sets another date.",
    pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ: ਸ਼ੁਰੂ ਤਾਰੀਖ਼ + 10 ਸਾਲ; ਬੈਂਕ ਮੁਤਾਬਕ ਲੋੜ ਅਨੁਸਾਰ ਬਦਲੋ।",
  },
  expiryBeforeStartErr: {
    en: "Expiry date must be on or after Start Date.",
    pa: "ਮਿਆਦ ਪੁੱਗਣ ਦੀ ਤਾਰੀਖ਼ ਸ਼ੁਰੂ ਤਾਰੀਖ਼ ਦੇ ਬਰਾਬਰ ਜਾਂ ਬਾਅਦ ਦੀ ਹੋਣੀ ਚਾਹੀਦੀ ਹੈ।",
  },
  interestBillingCycleLabel: { en: "Interest Billing Cycle", pa: "ਵਿਆਜ ਬਿਲਿੰਗ ਚੱਕਰ" },
  monthsCountOpt: { en: "{months} Months", pa: "{months} ਮਹੀਨੇ" },
  annualRateOptLabel: {
    en: "Annual Interest Rate (% — optional)",
    pa: "ਸਾਲਾਨਾ ਵਿਆਜ ਦਰ (% — ਵਿਕਲਪਿਕ)",
  },
  leaveBlankAutoCalcPlaceholder: {
    en: "Leave blank to auto-calculate",
    pa: "ਆਪਣੇ ਆਪ ਗਣਨਾ ਲਈ ਖਾਲੀ ਛੱਡੋ",
  },
  annualRateHelperText: {
    en: "Leave blank to auto-calculate and display the implied annual rate when you enter an interest payment.",
    pa: "ਵਿਆਜ ਭੁਗਤਾਨ ਦਰਜ ਕਰਨ ਵੇਲੇ ਆਪਣੇ ਆਪ ਸਾਲਾਨਾ ਦਰ ਗਣਨ ਅਤੇ ਦਿਖਾਉਣ ਲਈ ਖਾਲੀ ਛੱਡੋ।",
  },
  cropLimitUpdatedToast: { en: "Crop limit updated", pa: "ਫਸਲ ਲਿਮਿਟ ਅੱਪਡੇਟ ਹੋ ਗਈ" },
  cropLimitAddedToast: { en: "Crop limit added", pa: "ਫਸਲ ਲਿਮਿਟ ਸ਼ਾਮਲ ਹੋ ਗਈ" },
  cropLimitMovedTrashToast: {
    en: "Crop limit moved to Trashbin",
    pa: "ਫਸਲ ਲਿਮਿਟ ਰੱਦੀ ਵਿੱਚ ਭੇਜੀ ਗਈ",
  },
  cropTransferDateLabel: { en: "Transfer Date", pa: "ਟ੍ਰਾਂਸਫਰ ਤਾਰੀਖ਼" },
  cropTransferTimeLabel: { en: "Transfer Time", pa: "ਟ੍ਰਾਂਸਫਰ ਸਮਾਂ" },
  cropTransferAmountLabel: { en: "Transfer Amount", pa: "ਟ੍ਰਾਂਸਫਰ ਰਕਮ" },
  depositToAccountLabel: { en: "Deposit To Account", pa: "ਕਿਸ ਖਾਤੇ ਵਿੱਚ ਜਮ੍ਹਾ ਕਰਨਾ ਹੈ" },
  payFromAccountLabel: { en: "Pay From Account", pa: "ਕਿਸ ਖਾਤੇ ਤੋਂ ਭੁਗਤਾਨ ਕਰਨਾ ਹੈ" },
  depositToAccountReqErr: {
    en: "Deposit To Account is required.",
    pa: "ਜਮ੍ਹਾ ਖਾਤਾ ਚੁਣਨਾ ਲਾਜ਼ਮੀ ਹੈ।",
  },
  payFromAccountReqErr: {
    en: "Pay From Account is required.",
    pa: "ਭੁਗਤਾਨ ਖਾਤਾ ਚੁਣਨਾ ਲਾਜ਼ਮੀ ਹੈ।",
  },
  addBankAccountFirstErr: {
    en: "Add a bank, cash, or card account first.",
    pa: "ਪਹਿਲਾਂ ਕੋਈ ਬੈਂਕ, ਨਕਦ ਜਾਂ ਕਾਰਡ ਖਾਤਾ ਸ਼ਾਮਲ ਕਰੋ।",
  },
  paymentDateLabel: { en: "Payment Date", pa: "ਭੁਗਤਾਨ ਤਾਰੀਖ਼" },
  paymentTimeLabel: { en: "Payment Time", pa: "ਭੁਗਤਾਨ ਸਮਾਂ" },
  timeframeBasisLabel: { en: "Timeframe Basis", pa: "ਸਮਾਂ ਆਧਾਰ" },
  settlePrincipalAmountLabel: { en: "Settle Principal Amount", pa: "ਨਿਪਟਾਉਣ ਵਾਲੀ ਮੂਲ ਰਕਮ" },
  interestPaymentAmountLabel: { en: "Interest Payment Amount", pa: "ਵਿਆਜ ਭੁਗਤਾਨ ਰਕਮ" },
  remainingInterestAmountLabel: { en: "Remaining Interest Amount", pa: "ਬਾਕੀ ਵਿਆਜ ਰਕਮ" },
  impliedAnnualInterestRateLabel: {
    en: "Implied Annual Interest Rate",
    pa: "ਗਣੀ ਗਈ ਸਾਲਾਨਾ ਵਿਆਜ ਦਰ",
  },
  cropNotePlaceholder: {
    en: "Receipt ref, bank transfer, or cycle note",
    pa: "ਰਸੀਦ ਨੰਬਰ, ਬੈਂਕ ਟ੍ਰਾਂਸਫਰ ਜਾਂ ਚੱਕਰ ਨੋਟ",
  },
  editCropTransferTitle: { en: "Edit Crop Limit Transfer", pa: "ਫਸਲ ਲਿਮਿਟ ਟ੍ਰਾਂਸਫਰ ਸੋਧੋ" },
  editCropSettleTitle: { en: "Edit Loan Settlement Payment", pa: "ਕਰਜ਼ਾ ਨਿਪਟਾਰਾ ਭੁਗਤਾਨ ਸੋਧੋ" },
  editCropInterestTitle: { en: "Edit Loan Interest Payment", pa: "ਕਰਜ਼ਾ ਵਿਆਜ ਭੁਗਤਾਨ ਸੋਧੋ" },
  cropTransferUpdatedToast: {
    en: "Crop limit transfer updated — balances recalculated",
    pa: "ਫਸਲ ਲਿਮਿਟ ਟ੍ਰਾਂਸਫਰ ਅੱਪਡੇਟ ਹੋ ਗਿਆ — ਬਕਾਏ ਮੁੜ ਗਣੇ ਗਏ",
  },
  cropPaymentUpdatedToast: {
    en: "Loan transaction updated — balances recalculated",
    pa: "ਕਰਜ਼ਾ ਲੈਣ-ਦੇਣ ਅੱਪਡੇਟ ਹੋ ਗਿਆ — ਬਕਾਏ ਮੁੜ ਗਣੇ ਗਏ",
  },
  cropPaymentDeleteBlockedErr: {
    en: "Settlements in this cycle depend on this transfer. Delete or adjust those settlements first.",
    pa: "ਇਸ ਚੱਕਰ ਦੇ ਨਿਪਟਾਰੇ ਇਸ ਟ੍ਰਾਂਸਫਰ 'ਤੇ ਨਿਰਭਰ ਹਨ। ਪਹਿਲਾਂ ਉਨ੍ਹਾਂ ਨਿਪਟਾਰਿਆਂ ਨੂੰ ਮਿਟਾਓ ਜਾਂ ਬਦਲੋ।",
  },
  deleteCropTransferTitle: {
    en: "Delete crop limit transfer?",
    pa: "ਕੀ ਫਸਲ ਲਿਮਿਟ ਟ੍ਰਾਂਸਫਰ ਮਿਟਾਉਣਾ ਹੈ?",
  },
  deleteCropPaymentTitle: {
    en: "Delete crop loan payment?",
    pa: "ਕੀ ਫਸਲ ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਮਿਟਾਉਣਾ ਹੈ?",
  },
  cropTransferDeletedToast: {
    en: "Crop limit transfer deleted and account balance adjusted",
    pa: "ਫਸਲ ਲਿਮਿਟ ਟ੍ਰਾਂਸਫਰ ਮਿਟਾਇਆ ਗਿਆ ਅਤੇ ਖਾਤੇ ਦਾ ਬਕਾਇਆ ਠੀਕ ਕੀਤਾ ਗਿਆ",
  },
  cropPaymentDeletedToast: {
    en: "Crop loan payment deleted and account balance restored",
    pa: "ਫਸਲ ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਮਿਟਾਇਆ ਗਿਆ ਅਤੇ ਖਾਤੇ ਦਾ ਬਕਾਇਆ ਬਹਾਲ ਹੋਇਆ",
  },

  // Arhtiya Loan
  editArhtiyaLoanTitle: { en: "Edit Arhtiya loan", pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਸੋਧੋ" },
  newArhtiyaLoanTitle: { en: "New Arhtiya loan", pa: "ਨਵਾਂ ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ" },
  addArhtiyaLoanBtn: { en: "Add Arhtiya Loan", pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਸ਼ਾਮਲ ਕਰੋ" },
  addMerchantArhtiyaLoanBtn: {
    en: "Add Merchant / Arhtiya Loan",
    pa: "ਵਪਾਰੀ / ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਸ਼ਾਮਲ ਕਰੋ",
  },
  arhtiyaLoanUpdatedToast: { en: "Arhtiya loan updated", pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਅੱਪਡੇਟ ਹੋ ਗਿਆ" },
  arhtiyaLoanAddedToast: { en: "Arhtiya loan added", pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਸ਼ਾਮਲ ਹੋ ਗਿਆ" },
  arhtiyaMovedTrashToast: {
    en: "Arhtiya loan moved to Trashbin",
    pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਰੱਦੀ ਵਿੱਚ ਭੇਜਿਆ ਗਿਆ",
  },
  arhtiyaDeletePaymentsFirstErr: {
    en: "Delete its individual payments first.",
    pa: "ਪਹਿਲਾਂ ਇਸਦੇ ਵੱਖਰੇ ਭੁਗਤਾਨ ਮਿਟਾਓ।",
  },
  deleteArhtiyaPaymentTitle: {
    en: "Delete Arhtiya loan payment?",
    pa: "ਕੀ ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਮਿਟਾਉਣਾ ਹੈ?",
  },
  arhtiyaPaymentDeletedToast: {
    en: "Arhtiya loan payment deleted and balance restored",
    pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਮਿਟਾਇਆ ਗਿਆ ਅਤੇ ਬਕਾਇਆ ਬਹਾਲ ਹੋਇਆ",
  },
  arhtiyaRecordPaymentTitle: {
    en: "Record Arhtiya Loan Payment",
    pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਦਰਜ ਕਰੋ",
  },
  arhtiyaEditPaymentTitle: {
    en: "Edit Arhtiya Loan Payment",
    pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਸੋਧੋ",
  },
  arhtiyaPaymentUpdatedToast: {
    en: "Arhtiya loan payment updated — balances recalculated",
    pa: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਅੱਪਡੇਟ ਹੋ ਗਿਆ — ਬਕਾਏ ਮੁੜ ਗਣੇ ਗਏ",
  },
  loanNameLabel: { en: "Loan Name", pa: "ਕਰਜ਼ੇ ਦਾ ਨਾਮ" },
  loanNamePlaceholder: { en: "e.g. Rabi Arhtiya Advance", pa: "ਜਿਵੇਂ: ਹਾੜ੍ਹੀ ਆੜ੍ਹਤੀਆ ਐਡਵਾਂਸ" },
  merchantAgentOptLabel: {
    en: "Merchant / Commission Agent (optional)",
    pa: "ਵਪਾਰੀ / ਆੜ੍ਹਤੀਆ (ਵਿਕਲਪਿਕ)",
  },
  merchantAgentPlaceholder: { en: "e.g. Singh Traders", pa: "ਜਿਵੇਂ: ਸਿੰਘ ਟ੍ਰੇਡਰਜ਼" },
  principalAmountLabel: { en: "Principal Amount", pa: "ਮੂਲ ਰਕਮ" },
  endSettlementDateLabel: { en: "End / Settlement Date", pa: "ਅੰਤ / ਨਿਪਟਾਰਾ ਤਾਰੀਖ਼" },
  arhtiyaDateOrderErr: {
    en: "End date must be on or after Start date.",
    pa: "ਅੰਤ ਤਾਰੀਖ਼ ਸ਼ੁਰੂ ਤਾਰੀਖ਼ ਦੇ ਬਰਾਬਰ ਜਾਂ ਬਾਅਦ ਦੀ ਹੋਣੀ ਚਾਹੀਦੀ ਹੈ।",
  },
  annualRatePctLabel: { en: "Annual Interest Rate (%)", pa: "ਸਾਲਾਨਾ ਵਿਆਜ ਦਰ (%)" },
  optionalOrAutoPlaceholder: { en: "Optional or auto", pa: "ਵਿਕਲਪਿਕ ਜਾਂ ਆਪਣੇ ਆਪ" },
  proRataInterestAmountLabel: { en: "Pro-rata Interest Amount", pa: "ਦਿਨਾਂ ਅਨੁਸਾਰ ਵਿਆਜ ਰਕਮ" },
  depositPayAccountLabel: {
    en: "Deposit To / Pay From Account",
    pa: "ਜਮ੍ਹਾ / ਭੁਗਤਾਨ ਖਾਤਾ",
  },
  arhtiyaDepositHelp: {
    en: "Principal is automatically deposited into this account when creating the loan.",
    pa: "ਕਰਜ਼ਾ ਬਣਾਉਣ 'ਤੇ ਮੂਲ ਰਕਮ ਆਪਣੇ ਆਪ ਇਸ ਖਾਤੇ ਵਿੱਚ ਜਮ੍ਹਾ ਹੋ ਜਾਂਦੀ ਹੈ।",
  },
  depositPayAccountReqErr: {
    en: "Deposit To / Pay From Account is required.",
    pa: "ਜਮ੍ਹਾ / ਭੁਗਤਾਨ ਖਾਤਾ ਚੁਣਨਾ ਲਾਜ਼ਮੀ ਹੈ।",
  },
  totalDueUpper: { en: "Total Due", pa: "ਕੁੱਲ ਬਕਾਇਆ" },
  principalRemLabel: { en: "Principal (Rem.)", pa: "ਮੂਲ (ਬਾਕੀ)" },
  exactSpanLabel: { en: "Exact Span", pa: "ਕੁੱਲ ਮਿਆਦ" },
  interestRemLabel: { en: "Interest (Rem.)", pa: "ਵਿਆਜ (ਬਾਕੀ)" },
  noRepaymentsYet: { en: "No repayments recorded yet.", pa: "ਅਜੇ ਕੋਈ ਭੁਗਤਾਨ ਦਰਜ ਨਹੀਂ ਹੋਇਆ।" },
  principalDepositedTag: { en: "Principal deposited", pa: "ਮੂਲ ਰਕਮ ਜਮ੍ਹਾ" },
  principalPaymentLabel: { en: "Principal Payment", pa: "ਮੂਲ ਭੁਗਤਾਨ" },
  interestPaymentLabel: { en: "Interest Payment", pa: "ਵਿਆਜ ਭੁਗਤਾਨ" },
  principalPaidLabel: { en: "Principal Paid", pa: "ਭਰਿਆ ਮੂਲ" },
  interestPaidEditLabel: { en: "Interest Paid", pa: "ਭਰਿਆ ਵਿਆਜ" },
  paymentTotalLabel: { en: "Payment Total", pa: "ਕੁੱਲ ਭੁਗਤਾਨ" },
  updatedPaymentTotalLabel: { en: "Updated Payment Total", pa: "ਨਵਾਂ ਕੁੱਲ ਭੁਗਤਾਨ" },
  enterAmountAboveZeroErr: {
    en: "Enter a principal or interest amount above zero.",
    pa: "ਜ਼ੀਰੋ ਤੋਂ ਵੱਧ ਮੂਲ ਜਾਂ ਵਿਆਜ ਰਕਮ ਦਰਜ ਕਰੋ।",
  },
  arhtiyaNotePlaceholder: {
    en: "Mandi receipt, crop sale adjustment, or transfer ref",
    pa: "ਮੰਡੀ ਪਰਚੀ, ਫਸਲ ਵਿਕਰੀ ਜਾਂ ਟ੍ਰਾਂਸਫਰ ਹਵਾਲਾ",
  },

  // Budgets
  budgetsTitle: { en: "Budgets", pa: "ਬਜਟ" },
  budgetsSub: {
    en: "Monthly spending limits per category. Refunds and reimbursements count against spending.",
    pa: "ਹਰ ਸ਼੍ਰੇਣੀ ਲਈ ਮਹੀਨਾਵਾਰ ਖਰਚ ਸੀਮਾ। ਰਿਫੰਡ ਅਤੇ ਭਰਪਾਈ ਖਰਚ ਵਿੱਚੋਂ ਘਟਾਏ ਜਾਂਦੇ ਹਨ।",
  },
  progressTitle: { en: "Progress", pa: "ਪ੍ਰਗਤੀ" },
  monthAria: { en: "Month", pa: "ਮਹੀਨਾ" },
  setBudgetTitle: { en: "Set a budget", pa: "ਬਜਟ ਸੈੱਟ ਕਰੋ" },
  chooseCategoryOpt: { en: "Choose category", pa: "ਸ਼੍ਰੇਣੀ ਚੁਣੋ" },
  monthlyBudgetLabel: { en: "Monthly budget", pa: "ਮਹੀਨਾਵਾਰ ਬਜਟ" },
  saveBudgetBtn: { en: "Save budget", pa: "ਬਜਟ ਸੰਭਾਲੋ" },
  editBudgetTitle: { en: "Edit budget", pa: "ਬਜਟ ਸੋਧੋ" },
  budgetNoteLabel: { en: "Note / details (optional)", pa: "ਨੋਟ / ਵੇਰਵਾ (ਵਿਕਲਪਿਕ)" },
  budgetNotePlaceholder: {
    en: "e.g., Seasonal groceries target",
    pa: "ਜਿਵੇਂ, ਮੌਸਮੀ ਰਾਸ਼ਨ ਟੀਚਾ",
  },
  budgetSavedToast: { en: "Budget saved", pa: "ਬਜਟ ਸੰਭਾਲਿਆ ਗਿਆ" },
  budgetUpdatedToast: { en: "Budget updated", pa: "ਬਜਟ ਅੱਪਡੇਟ ਹੋ ਗਿਆ" },
  budgetMovedTrashToast: { en: "Budget moved to Trashbin", pa: "ਬਜਟ ਰੱਦੀ ਵਿੱਚ ਭੇਜਿਆ ਗਿਆ" },
  deleteBudgetTitle: {
    en: "Delete the {name} budget?",
    pa: "ਕੀ {name} ਬਜਟ ਮਿਟਾਉਣਾ ਹੈ?",
  },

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
  cardsLoansPayablesSub: { en: "Cards, loans & payables", pa: "ਕਾਰਡ, ਕਰਜ਼ੇ ਅਤੇ ਦੇਣਦਾਰੀਆਂ" },
  moneyLentPendingLabel: { en: "Money lent (pending)", pa: "ਉਧਾਰ ਦਿੱਤਾ ਪੈਸਾ (ਬਾਕੀ)" },
  receivableAssetsSub: { en: "Receivable assets", pa: "ਪ੍ਰਾਪਤ ਕਰਨ ਯੋਗ ਸੰਪਤੀ" },
  periodSummary: { en: "Period Summary", pa: "ਮਿਆਦ ਦਾ ਸਾਰ" },
  reportMonthAria: { en: "Report month", pa: "ਰਿਪੋਰਟ ਮਹੀਨਾ" },
  badDateRangeErr: {
    en: "Start date is after end date — adjust the range to view matching transactions.",
    pa: "ਸ਼ੁਰੂ ਤਾਰੀਖ਼ ਅੰਤ ਤਾਰੀਖ਼ ਤੋਂ ਬਾਅਦ ਦੀ ਹੈ — ਮਿਲਦੇ ਲੈਣ-ਦੇਣ ਦੇਖਣ ਲਈ ਸੀਮਾ ਠੀਕ ਕਰੋ।",
  },
  netCashflow: { en: "Net cashflow", pa: "ਕੁੱਲ ਨਕਦ ਪ੍ਰਵਾਹ" },
  collectedWord: { en: "Collected", pa: "ਵਸੂਲਿਆ ਗਿਆ" },
  byPurpose: { en: "Spending by Purpose", pa: "ਉਦੇਸ਼ ਅਨੁਸਾਰ ਖਰਚ" },
  noExpensesInPeriod: {
    en: "No expenses in this period.",
    pa: "ਇਸ ਮਿਆਦ ਵਿੱਚ ਕੋਈ ਖਰਚਾ ਨਹੀਂ ਹੈ।",
  },
  lendingSummary: { en: "Lending & Collections", pa: "ਉਧਾਰ ਅਤੇ ਵਸੂਲੀ" },
  markSplitAsLent: { en: "Lent money", pa: "ਉਧਾਰ ਦਿੱਤਾ" },
  borrowerName: { en: "Borrower's name", pa: "ਉਧਾਰ ਲੈਣ ਵਾਲੇ ਦਾ ਨਾਮ" },

  // Stock
  stockTitle: { en: "Stock", pa: "ਸਟਾਕ" },
  itemsCountSub: { en: "{n} items", pa: "{n} ਆਈਟਮਾਂ" },
  noStockItemsYet: { en: "No stock items yet.", pa: "ਅਜੇ ਕੋਈ ਸਟਾਕ ਆਈਟਮ ਨਹੀਂ ਹੈ।" },
  editItemTitle: { en: "Edit item", pa: "ਆਈਟਮ ਸੋਧੋ" },
  newItemTitle: { en: "New item", pa: "ਨਵੀਂ ਆਈਟਮ" },
  itemNameLabel: { en: "Item name", pa: "ਆਈਟਮ ਦਾ ਨਾਮ" },
  unitLabel: { en: "Unit", pa: "ਇਕਾਈ" },
  unitPlaceholder: { en: "e.g. pieces, kg", pa: "ਜਿਵੇਂ: ਕਿਲੋ, ਨਗ" },
  quantityLabel: { en: "Quantity", pa: "ਮਾਤਰਾ" },
  saveItemBtn: { en: "Save item", pa: "ਆਈਟਮ ਸੰਭਾਲੋ" },
  addItemBtn: { en: "Add item", pa: "ਆਈਟਮ ਸ਼ਾਮਲ ਕਰੋ" },
  itemMovedTrashToast: { en: "Item moved to Trashbin", pa: "ਆਈਟਮ ਰੱਦੀ ਵਿੱਚ ਭੇਜੀ ਗਈ" },
  deleteItemTitle: { en: "Delete {name}?", pa: "ਕੀ {name} ਨੂੰ ਮਿਟਾਉਣਾ ਹੈ?" },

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
  emptyTrashBtn: { en: "Empty Trash", pa: "ਰੱਦੀ ਖਾਲੀ ਕਰੋ" },
  emptyTrashConfirmTitle: { en: "Empty Trashbin?", pa: "ਕੀ ਰੱਦੀ ਖਾਲੀ ਕਰਨੀ ਹੈ?" },
  emptyTrashConfirmDesc: {
    en: "All items in the Trashbin will be permanently deleted.",
    pa: "ਰੱਦੀ ਵਿੱਚ ਸਾਰੀਆਂ ਆਈਟਮਾਂ ਪੱਕੇ ਤੌਰ 'ਤੇ ਮਿਟਾ ਦਿੱਤੀਆਂ ਜਾਣਗੀਆਂ।",
  },
  trashEmptiedToast: { en: "Trashbin emptied", pa: "ਰੱਦੀ ਖਾਲੀ ਹੋ ਗਈ" },
  trashPinSetToast: { en: "Trashbin PIN set", pa: "ਰੱਦੀ PIN ਸੈੱਟ ਹੋ ਗਿਆ" },
  trashSetPinDesc: {
    en: "Set a 4-digit PIN to protect your Trashbin. You only need this PIN when opening the Trashbin.",
    pa: "ਆਪਣੀ ਰੱਦੀ ਦੀ ਸੁਰੱਖਿਆ ਲਈ 4-ਅੰਕਾਂ ਦਾ PIN ਸੈੱਟ ਕਰੋ। ਇਹ PIN ਸਿਰਫ਼ ਰੱਦੀ ਖੋਲ੍ਹਣ ਵੇਲੇ ਹੀ ਲੋੜੀਂਦਾ ਹੈ।",
  },
  setPinAndOpenTrash: { en: "Set PIN & Open Trashbin", pa: "PIN ਸੈੱਟ ਕਰੋ ਅਤੇ ਰੱਦੀ ਖੋਲ੍ਹੋ" },
  itemRestoredToast: { en: "Item restored", pa: "ਆਈਟਮ ਬਹਾਲ ਹੋ ਗਈ" },
  deletedForeverToast: { en: "Deleted permanently", pa: "ਪੱਕੇ ਤੌਰ 'ਤੇ ਮਿਟਾਇਆ ਗਿਆ" },
  permDeleteTitle: {
    en: 'Permanently delete "{name}"?',
    pa: 'ਕੀ "{name}" ਨੂੰ ਪੱਕੇ ਤੌਰ \'ਤੇ ਮਿਟਾਉਣਾ ਹੈ?',
  },
  permDeleteDesc: {
    en: "This item will be removed permanently.",
    pa: "ਇਹ ਆਈਟਮ ਪੱਕੇ ਤੌਰ 'ਤੇ ਹਟਾ ਦਿੱਤੀ ਜਾਵੇਗੀ।",
  },

  // Settings
  settingsTitle: { en: "Settings", pa: "ਸੈਟਿੰਗਾਂ" },
  settingsSub: { en: "Language, security, and data backup.", pa: "ਭਾਸ਼ਾ, ਸੁਰੱਖਿਆ ਅਤੇ ਡਾਟਾ ਬੈਕਅੱਪ।" },
  defaultCurrencyTitle: { en: "Default currency", pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਮੁਦਰਾ" },
  defaultCurrencyDesc: {
    en: "Set your primary currency for the entire app. Switching currency updates symbols and number formatting everywhere without changing your existing numeric amounts.",
    pa: "ਪੂਰੀ ਐਪ ਲਈ ਆਪਣੀ ਮੁੱਖ ਮੁਦਰਾ ਚੁਣੋ। ਮੁਦਰਾ ਬਦਲਣ ਨਾਲ ਤੁਹਾਡੀਆਂ ਮੌਜੂਦਾ ਰਕਮਾਂ ਬਦਲੇ ਬਿਨਾਂ ਚਿੰਨ੍ਹ ਅਤੇ ਫਾਰਮੈਟ ਅੱਪਡੇਟ ਹੋ ਜਾਂਦੇ ਹਨ।",
  },
  primaryCurrencyLabel: { en: "Primary currency", pa: "ਮੁੱਖ ਮੁਦਰਾ" },
  formatPreviewLabel: { en: "Format preview", pa: "ਫਾਰਮੈਟ ਝਲਕ" },
  currencyChangedToast: {
    en: "Default currency set to {code} ({symbol})",
    pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਮੁਦਰਾ {code} ({symbol}) ਸੈੱਟ ਹੋ ਗਿਆ",
  },
  setupModeTitle: {
    en: "Setup: Default vs. Custom accounts & categories",
    pa: "ਸੈੱਟਅੱਪ: ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਬਨਾਮ ਕਸਟਮ ਖਾਤੇ ਅਤੇ ਸ਼੍ਰੇਣੀਆਂ",
  },
  setupModeDesc: {
    en: "Choose whether to show Default Only (pre-loaded accounts, categories, and subcategories), Custom Only (user-created items only), or Both together. All items remain fully editable, renamable, and deletable.",
    pa: "ਚੁਣੋ ਕਿ ਸਿਰਫ਼ ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ, ਸਿਰਫ਼ ਕਸਟਮ (ਤੁਹਾਡੇ ਵੱਲੋਂ ਬਣਾਏ), ਜਾਂ ਦੋਵੇਂ ਇਕੱਠੇ ਦਿਖਾਉਣੇ ਹਨ। ਸਾਰੀਆਂ ਆਈਟਮਾਂ ਨੂੰ ਸੋਧਿਆ ਅਤੇ ਮਿਟਾਇਆ ਜਾ ਸਕਦਾ ਹੈ।",
  },
  defaultOnlyOpt: { en: "Default Only", pa: "ਸਿਰਫ਼ ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ" },
  customOnlyOpt: { en: "Custom Only", pa: "ਸਿਰਫ਼ ਕਸਟਮ" },
  bothOpt: { en: "Both", pa: "ਦੋਵੇਂ" },
  populateDefaultsBtn: { en: "Populate missing defaults", pa: "ਗੁੰਮ ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਸ਼ਾਮਲ ਕਰੋ" },
  defaultViewTitle: {
    en: "Default account & category view",
    pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਖਾਤਾ ਅਤੇ ਸ਼੍ਰੇਣੀ ਦਿੱਖ",
  },
  languageTitle: { en: "Language / ਭਾਸ਼ਾ", pa: "ਭਾਸ਼ਾ / Language" },
  languageDesc: {
    en: "Choose English, Punjabi (Gurmukhi), or both side-by-side.",
    pa: "ਅੰਗਰੇਜ਼ੀ, ਪੰਜਾਬੀ (ਗੁਰਮੁਖੀ), ਜਾਂ ਦੋਵੇਂ ਇਕੱਠੇ ਚੁਣੋ।",
  },
  openTrashbinBtn: { en: "Open Trashbin", pa: "ਰੱਦੀ ਖੋਲ੍ਹੋ" },
  currentPinLabel: { en: "Current 4-digit PIN", pa: "ਮੌਜੂਦਾ 4-ਅੰਕਾਂ ਦਾ PIN" },
  newPinLabel: { en: "New 4-digit PIN", pa: "ਨਵਾਂ 4-ਅੰਕਾਂ ਦਾ PIN" },
  setPinLabel: { en: "Set 4-digit PIN", pa: "4-ਅੰਕਾਂ ਦਾ PIN ਸੈੱਟ ਕਰੋ" },
  changePinBtn: { en: "Change PIN", pa: "PIN ਬਦਲੋ" },
  setPinBtn: { en: "Set PIN", pa: "PIN ਸੈੱਟ ਕਰੋ" },
  currentPinIncorrectErr: { en: "Current PIN is incorrect.", pa: "ਮੌਜੂਦਾ PIN ਗਲਤ ਹੈ।" },
  trashPinUpdatedToast: { en: "Trashbin PIN updated.", pa: "ਰੱਦੀ PIN ਅੱਪਡੇਟ ਹੋ ਗਿਆ।" },
  purposeOptionsTitle: { en: "Purpose options", pa: "ਉਦੇਸ਼ ਵਿਕਲਪ" },
  purposeOptionsDesc: {
    en: "These appear in the Purpose dropdown on every transaction.",
    pa: "ਇਹ ਹਰ ਲੈਣ-ਦੇਣ ਵਿੱਚ ਉਦੇਸ਼ ਚੋਣ ਸੂਚੀ ਵਿੱਚ ਦਿਖਾਈ ਦਿੰਦੇ ਹਨ।",
  },
  purposeExistsErr: { en: "That purpose already exists.", pa: "ਇਹ ਉਦੇਸ਼ ਪਹਿਲਾਂ ਹੀ ਮੌਜੂਦ ਹੈ।" },
  noOptionsYet: { en: "No options yet", pa: "ਅਜੇ ਕੋਈ ਵਿਕਲਪ ਨਹੀਂ" },
  addPurposePlaceholder: { en: "Add a purpose, e.g. Travel", pa: "ਉਦੇਸ਼ ਸ਼ਾਮਲ ਕਰੋ, ਜਿਵੇਂ ਯਾਤਰਾ" },
  recurringPaymentsTitle: { en: "Recurring payments", pa: "ਦੁਹਰਾਏ ਜਾਣ ਵਾਲੇ ਭੁਗਤਾਨ" },
  recurringPaymentsDesc: {
    en: 'Created when you pick "Repeat" on a new transaction. Due entries are added automatically each time you open the app.',
    pa: "ਨਵੇਂ ਲੈਣ-ਦੇਣ 'ਤੇ \"ਦੁਹਰਾਓ\" ਚੁਣਨ 'ਤੇ ਬਣਦੇ ਹਨ। ਹਰ ਵਾਰ ਐਪ ਖੋਲ੍ਹਣ 'ਤੇ ਬਕਾਇਆ ਐਂਟਰੀਆਂ ਆਪਣੇ ਆਪ ਜੁੜ ਜਾਂਦੀਆਂ ਹਨ।",
  },
  noRecurringYet: { en: "No recurring payments yet", pa: "ਅਜੇ ਕੋਈ ਦੁਹਰਾਇਆ ਭੁਗਤਾਨ ਨਹੀਂ ਹੈ" },
  backupRestore: { en: "Backup, Import & Export", pa: "ਬੈਕਅੱਪ, ਆਯਾਤ ਅਤੇ ਨਿਰਯਾਤ" },
  backupDesc: {
    en: "The backup includes accounts, categories, sub-categories, tags, transactions, debts and loans, money lent and borrowed, budgets, recurring payments, trash, settings, and stock items.",
    pa: "ਬੈਕਅੱਪ ਵਿੱਚ ਖਾਤੇ, ਸ਼੍ਰੇਣੀਆਂ, ਉਪ-ਸ਼੍ਰੇਣੀਆਂ, ਟੈਗ, ਲੈਣ-ਦੇਣ, ਕਰਜ਼ੇ, ਉਧਾਰ, ਬਜਟ, ਦੁਹਰਾਏ ਭੁਗਤਾਨ, ਰੱਦੀ, ਸੈਟਿੰਗਾਂ ਅਤੇ ਸਟਾਕ ਸ਼ਾਮਲ ਹੁੰਦੇ ਹਨ।",
  },
  downloadFullBackupBtn: {
    en: "Download Full Backup (.json)",
    pa: "ਪੂਰਾ ਬੈਕਅੱਪ ਡਾਊਨਲੋਡ ਕਰੋ (.json)",
  },
  restoreBackupBtn: {
    en: "Restore From Backup (.json)",
    pa: "ਬੈਕਅੱਪ ਤੋਂ ਬਹਾਲ ਕਰੋ (.json)",
  },
  autoBackupTitle: { en: "Auto-Backup", pa: "ਆਟੋ-ਬੈਕਅੱਪ" },
  autoBackupDesc: {
    en: "Automatically save a full JSON backup on a schedule or whenever your books change.",
    pa: "ਨਿਸ਼ਚਿਤ ਸਮੇਂ 'ਤੇ ਜਾਂ ਡਾਟਾ ਬਦਲਣ 'ਤੇ ਆਪਣੇ ਆਪ ਪੂਰਾ JSON ਬੈਕਅੱਪ ਸੰਭਾਲੋ।",
  },
  frequencyLabel: { en: "Frequency", pa: "ਬਾਰੰਬਾਰਤਾ" },
  freqDaily: { en: "Daily", pa: "ਰੋਜ਼ਾਨਾ" },
  freqWeekly: { en: "Weekly", pa: "ਹਫ਼ਤਾਵਾਰੀ" },
  freqOnChange: { en: "On Change", pa: "ਹਰ ਤਬਦੀਲੀ 'ਤੇ" },
  saveDestinationLabel: { en: "Save destination", pa: "ਸੰਭਾਲਣ ਦੀ ਥਾਂ" },
  chooseFolderBtn: { en: "Choose folder", pa: "ਫੋਲਡਰ ਚੁਣੋ" },
  useDownloadsBtn: { en: "Use Downloads", pa: "ਡਾਊਨਲੋਡ ਵਰਤੋ" },
  browserDownloadsJson: { en: "Browser Downloads (.json)", pa: "ਬ੍ਰਾਊਜ਼ਰ ਡਾਊਨਲੋਡ (.json)" },
  noAutoBackupYet: { en: "No auto-backup recorded yet.", pa: "ਅਜੇ ਕੋਈ ਆਟੋ-ਬੈਕਅੱਪ ਦਰਜ ਨਹੀਂ ਹੋਇਆ।" },
  importOtherApp: {
    en: "Import from CSV / JSON (Other Apps)",
    pa: "CSV / JSON ਆਯਾਤ (ਹੋਰ ਐਪਾਂ ਤੋਂ)",
  },
  importOtherAppDesc: {
    en: "Import a CSV (with Date, Description, Amount columns; optional Category, Subcategory, Account, Notes) or a JSON file from another budgeting app without wiping your current books.",
    pa: "ਆਪਣੇ ਮੌਜੂਦਾ ਹਿਸਾਬ ਨੂੰ ਮਿਟਾਏ ਬਿਨਾਂ CSV ਜਾਂ ਕਿਸੇ ਹੋਰ ਐਪ ਤੋਂ JSON ਫਾਈਲ ਆਯਾਤ ਕਰੋ।",
  },
  fallbackAccountLabel: {
    en: "Default account (when file omits Account)",
    pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਖਾਤਾ (ਜਦੋਂ ਫਾਈਲ ਵਿੱਚ ਖਾਤਾ ਨਾ ਹੋਵੇ)",
  },
  accountColRequired: { en: "Account column required", pa: "ਖਾਤਾ ਕਾਲਮ ਲੋੜੀਂਦਾ ਹੈ" },
  importCsvJsonBtn: { en: "Import CSV / JSON", pa: "CSV / JSON ਆਯਾਤ ਕਰੋ" },
  restoreConfirmTitle: {
    en: "Replace everything in this browser with this backup?",
    pa: "ਕੀ ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿਚਲਾ ਸਾਰਾ ਡਾਟਾ ਇਸ ਬੈਕਅੱਪ ਨਾਲ ਬਦਲਣਾ ਹੈ?",
  },
  backupRestoredToast: { en: "Backup restored.", pa: "ਬੈਕਅੱਪ ਬਹਾਲ ਹੋ ਗਿਆ।" },
  badBackupErr: { en: "That file isn't a Ledgerly backup.", pa: "ਇਹ ਫਾਈਲ Ledgerly ਬੈਕਅੱਪ ਨਹੀਂ ਹੈ।" },
  mergedBackupToast: {
    en: "Merged Ledgerly backup into your existing books.",
    pa: "Ledgerly ਬੈਕਅੱਪ ਤੁਹਾਡੇ ਮੌਜੂਦਾ ਹਿਸਾਬ ਵਿੱਚ ਸ਼ਾਮਲ ਕਰ ਦਿੱਤਾ ਗਿਆ।",
  },
  importedTxToast: {
    en: "Imported {added} transactions",
    pa: "{added} ਲੈਣ-ਦੇਣ ਆਯਾਤ ਕੀਤੇ ਗਏ",
  },
  importedTxSkippedToast: {
    en: "Imported {added} transactions ({skipped} skipped)",
    pa: "{added} ਲੈਣ-ਦੇਣ ਆਯਾਤ ਕੀਤੇ ਗਏ ({skipped} ਛੱਡੇ ਗਏ)",
  },
  couldNotImportErr: {
    en: "Could not import that file.",
    pa: "ਇਹ ਫਾਈਲ ਆਯਾਤ ਨਹੀਂ ਹੋ ਸਕੀ।",
  },
  autoBackupFolderSetToast: {
    en: 'Auto-backup folder set to "{name}"',
    pa: 'ਆਟੋ-ਬੈਕਅੱਪ ਫੋਲਡਰ "{name}" ਸੈੱਟ ਹੋ ਗਿਆ',
  },
  autoBackupFolderNotAllowedErr: {
    en: "Folder selection isn't allowed in this browser or frame. Backups will download automatically instead.",
    pa: "ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਫੋਲਡਰ ਚੁਣਨ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਹੈ। ਬੈਕਅੱਪ ਆਪਣੇ ਆਪ ਡਾਊਨਲੋਡ ਹੋਣਗੇ।",
  },
  autoBackupSwitchedDownloadsToast: {
    en: "Switched auto-backup destination to browser downloads",
    pa: "ਆਟੋ-ਬੈਕਅੱਪ ਟਿਕਾਣਾ ਬ੍ਰਾਊਜ਼ਰ ਡਾਊਨਲੋਡ ਵਿੱਚ ਬਦਲਿਆ ਗਿਆ",
  },
  showingCustomOnlyToast: {
    en: "Showing Custom Only accounts and categories",
    pa: "ਸਿਰਫ਼ ਕਸਟਮ ਖਾਤੇ ਅਤੇ ਸ਼੍ਰੇਣੀਆਂ ਦਿਖਾਈਆਂ ਜਾ ਰਹੀਆਂ ਹਨ",
  },
  showingDefaultOnlyToast: {
    en: "Showing Default Only accounts and categories",
    pa: "ਸਿਰਫ਼ ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਖਾਤੇ ਅਤੇ ਸ਼੍ਰੇਣੀਆਂ ਦਿਖਾਈਆਂ ਜਾ ਰਹੀਆਂ ਹਨ",
  },
  showingBothToast: {
    en: "Showing Both Default and Custom accounts and categories",
    pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਅਤੇ ਕਸਟਮ ਦੋਵੇਂ ਖਾਤੇ ਅਤੇ ਸ਼੍ਰੇਣੀਆਂ ਦਿਖਾਈਆਂ ਜਾ ਰਹੀਆਂ ਹਨ",
  },
  populatedDefaultsToast: {
    en: "Missing default accounts and categories populated",
    pa: "ਗੁੰਮ ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਖਾਤੇ ਅਤੇ ਸ਼੍ਰੇਣੀਆਂ ਸ਼ਾਮਲ ਕੀਤੀਆਂ ਗਈਆਂ",
  },
  itemsInTrashCount: {
    en: "{n} items in trash",
    pa: "ਰੱਦੀ ਵਿੱਚ {n} ਆਈਟਮਾਂ",
  },
  itemsInTrashOne: {
    en: "1 item in trash",
    pa: "ਰੱਦੀ ਵਿੱਚ 1 ਆਈਟਮ",
  },
  folderPrefix: { en: "Folder: {name}", pa: "ਫੋਲਡਰ: {name}" },
  lastAutoBackupLabel: {
    en: "Last auto-backup: {date}",
    pa: "ਆਖਰੀ ਆਟੋ-ਬੈਕਅੱਪ: {date}",
  },
  removePurposeTitle: { en: 'Remove "{name}"?', pa: 'ਕੀ "{name}" ਨੂੰ ਹਟਾਉਣਾ ਹੈ?' },
  removePurposeDesc: {
    en: "It will stay in the Trashbin for 15 days. Transactions already using it keep their purpose.",
    pa: "ਇਹ 15 ਦਿਨਾਂ ਲਈ ਰੱਦੀ ਵਿੱਚ ਰਹੇਗਾ। ਪਹਿਲਾਂ ਤੋਂ ਇਸਨੂੰ ਵਰਤਣ ਵਾਲੇ ਲੈਣ-ਦੇਣ ਆਪਣਾ ਉਦੇਸ਼ ਰੱਖਣਗੇ।",
  },
  purposeMovedTrashToast: {
    en: "Purpose moved to Trashbin",
    pa: "ਉਦੇਸ਼ ਰੱਦੀ ਵਿੱਚ ਭੇਜਿਆ ਗਿਆ",
  },
  stopRecurringTitle: { en: 'Stop "{name}"?', pa: 'ਕੀ "{name}" ਨੂੰ ਰੋਕਣਾ ਹੈ?' },
  stopRecurringDesc: {
    en: "It will stay in the Trashbin for 15 days. Entries already created stay in your books.",
    pa: "ਇਹ 15 ਦਿਨਾਂ ਲਈ ਰੱਦੀ ਵਿੱਚ ਰਹੇਗਾ। ਪਹਿਲਾਂ ਬਣੀਆਂ ਐਂਟਰੀਆਂ ਤੁਹਾਡੇ ਹਿਸਾਬ ਵਿੱਚ ਰਹਿਣਗੀਆਂ।",
  },
  recurringMovedTrashToast: {
    en: "Recurring payment moved to Trashbin",
    pa: "ਦੁਹਰਾਇਆ ਭੁਗਤਾਨ ਰੱਦੀ ਵਿੱਚ ਭੇਜਿਆ ਗਿਆ",
  },
  everyWeekLower: { en: "every week", pa: "ਹਰ ਹਫ਼ਤੇ" },
  everyMonthLower: { en: "every month", pa: "ਹਰ ਮਹੀਨੇ" },
  nextWord: { en: "next", pa: "ਅਗਲਾ" },
  iconForName: { en: "Icon for {name}", pa: "{name} ਲਈ ਆਈਕਨ" },
  movedCountTrashToast: {
    en: "Moved {n} categories to Trashbin",
    pa: "{n} ਸ਼੍ਰੇਣੀਆਂ ਰੱਦੀ ਵਿੱਚ ਭੇਜੀਆਂ ਗਈਆਂ",
  },
  movedOneCatTrashToast: {
    en: "Moved 1 category to Trashbin",
    pa: "1 ਸ਼੍ਰੇਣੀ ਰੱਦੀ ਵਿੱਚ ਭੇਜੀ ਗਈ",
  },
  movedCountSkippedTrashToast: {
    en: "Moved {n} to Trashbin ({skipped} in-use skipped)",
    pa: "{n} ਰੱਦੀ ਵਿੱਚ ਭੇਜੀਆਂ ਗਈਆਂ ({skipped} ਵਰਤੋਂ ਵਿੱਚ ਹੋਣ ਕਰਕੇ ਛੱਡੀਆਂ)",
  },
  trashDeletedDaysLeft: {
    en: "Deleted {date} · {days} days left",
    pa: "ਮਿਟਾਇਆ {date} · {days} ਦਿਨ ਬਾਕੀ",
  },
  trashDeletedOneDayLeft: {
    en: "Deleted {date} · 1 day left",
    pa: "ਮਿਟਾਇਆ {date} · 1 ਦਿਨ ਬਾਕੀ",
  },
  openingLabelPrefix: { en: "Opening {amount}", pa: "ਸ਼ੁਰੂਆਤੀ {amount}" },
  startingBalancePrefix: {
    en: "Starting balance {amount}",
    pa: "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ {amount}",
  },
  underPrefix: { en: "Under {name}", pa: "{name} ਦੇ ਅਧੀਨ" },
  categoryBudgetDefault: { en: "Category budget", pa: "ਸ਼੍ਰੇਣੀ ਬਜਟ" },
  perMonthSuffix: { en: "{amount} / month", pa: "{amount} / ਮਹੀਨਾ" },
  purposeOptionSub: { en: "Purpose option", pa: "ਉਦੇਸ਼ ਵਿਕਲਪ" },
  moCropLimitSub: {
    en: "{months}-mo Crop Limit · {amount}",
    pa: "{months}-ਮਹੀਨੇ ਫਸਲ ਲਿਮਿਟ · {amount}",
  },
  arhtiyaLoanSub: {
    en: "Merchant / Arhtiya Loan · {amount}",
    pa: "ਵਪਾਰੀ / ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ · {amount}",
  },
  subcategoriesCountSub: { en: "{n} subcategories", pa: "{n} ਉਪ-ਸ਼੍ਰੇਣੀਆਂ" },
  reorderItemAria: { en: "Reorder {name}", pa: "{name} ਦਾ ਕ੍ਰਮ ਬਦਲੋ" },
  exportPdfBtn: { en: "Export PDF", pa: "PDF ਨਿਰਯਾਤ" },
  exportExcelBtn: { en: "Export Excel", pa: "Excel ਨਿਰਯਾਤ" },
  exportAllPdfBtn: { en: "Export All PDF", pa: "ਸਾਰੇ PDF ਨਿਰਯਾਤ" },
  exportAllExcelBtn: { en: "Export All Excel", pa: "ਸਾਰੇ Excel ਨਿਰਯਾਤ" },
  exportSelectedPdfCount: {
    en: "Export Selected PDF ({n})",
    pa: "ਚੁਣੇ PDF ਨਿਰਯਾਤ ({n})",
  },
  exportSelectedExcelCount: {
    en: "Export Selected Excel ({n})",
    pa: "ਚੁਣੇ Excel ਨਿਰਯਾਤ ({n})",
  },
  selectTransactionsBtn: { en: "Select", pa: "ਚੁਣੋ" },
  doneSelectingBtn: { en: "Done Selecting", pa: "ਚੋਣ ਪੂਰੀ" },
  defaultAccountTitle: { en: "Default account", pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਖਾਤਾ" },
  defaultAccountDesc: {
    en: "Pre-selected when tapping + to add a new transaction outside an account page.",
    pa: "ਖਾਤੇ ਦੇ ਪੰਨੇ ਤੋਂ ਬਾਹਰ + ਦਬਾ ਕੇ ਨਵਾਂ ਲੈਣ-ਦੇਣ ਜੋੜਨ ਵੇਲੇ ਇਹ ਖਾਤਾ ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਜਾਵੇਗਾ।",
  },
  primaryAccountLabel: { en: "Default account", pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਖਾਤਾ" },
  firstVisibleFallbackOpt: {
    en: "First visible account (automatic)",
    pa: "ਪਹਿਲਾ ਦਿੱਸਣ ਵਾਲਾ ਖਾਤਾ (ਆਪਣੇ ਆਪ)",
  },
  defaultAccountUpdatedToast: {
    en: "Default account updated: {name}",
    pa: "ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਖਾਤਾ ਅੱਪਡੇਟ ਕੀਤਾ ਗਿਆ: {name}",
  },
  notesLabel: { en: "Notes", pa: "ਨੋਟਸ" },

  // Receipts, Account Colors/Uploads, Category Modal & Purpose Drill-down
  receiptViewerTitle: { en: "Receipt Viewer", pa: "ਰਸੀਦ ਦਰਸ਼ਕ" },
  zoomOutWord: { en: "Zoom out", pa: "ਜ਼ੂਮ ਆਉਟ" },
  zoomInWord: { en: "Zoom in", pa: "ਜ਼ੂਮ ਇਨ" },
  resetZoomWord: { en: "Reset zoom", pa: "ਜ਼ੂਮ ਰੀਸੈੱਟ" },
  downloadReceiptBtn: { en: "Download Receipt", pa: "ਰਸੀਦ ਡਾਊਨਲੋਡ ਕਰੋ" },
  receiptWord: { en: "Receipt", pa: "ਰਸੀਦ" },
  attachReceiptLabel: { en: "Attach Receipt (Optional)", pa: "ਰਸੀਦ ਨੱਥੀ ਕਰੋ (ਵਿਕਲਪਿਕ)" },
  receiptInvalidFileErr: {
    en: "Choose an image file (PNG, JPG, WebP, SVG).",
    pa: "ਇੱਕ ਚਿੱਤਰ ਫ਼ਾਈਲ ਚੁਣੋ (PNG, JPG, WebP, SVG)।",
  },
  receiptTooLargeErr: { en: "Image is too large.", pa: "ਚਿੱਤਰ ਬਹੁਤ ਵੱਡਾ ਹੈ।" },
  receiptAttachedToast: { en: "Receipt attached", pa: "ਰਸੀਦ ਨੱਥੀ ਕੀਤੀ ਗਈ" },
  receiptLoadErr: { en: "Could not load that image.", pa: "ਇਹ ਚਿੱਤਰ ਲੋਡ ਨਹੀਂ ਹੋ ਸਕਿਆ।" },
  replaceReceiptBtn: { en: "Replace Receipt", pa: "ਰਸੀਦ ਬਦਲੋ" },
  uploadReceiptBtn: { en: "Upload Receipt", pa: "ਰਸੀਦ ਅੱਪਲੋਡ ਕਰੋ" },
  viewReceiptBtn: { en: "View Receipt", pa: "ਰਸੀਦ ਵੇਖੋ" },
  removeReceiptBtn: { en: "Remove Receipt", pa: "ਰਸੀਦ ਹਟਾਓ" },
  viewReceiptForAria: { en: "View receipt for {name}", pa: "{name} ਦੀ ਰਸੀਦ ਵੇਖੋ" },
  uploadAccountPictureBtn: { en: "Upload Picture", pa: "ਤਸਵੀਰ ਅੱਪਲੋਡ ਕਰੋ" },
  accountPictureAppliedToast: {
    en: "Account picture updated",
    pa: "ਖਾਤਾ ਤਸਵੀਰ ਅੱਪਡੇਟ ਹੋ ਗਈ",
  },
  cardColorLabel: { en: "Card Color", pa: "ਕਾਰਡ ਦਾ ਰੰਗ" },
  customCardColorAria: { en: "Custom card color", pa: "ਕਸਟਮ ਕਾਰਡ ਰੰਗ" },
  addCategoryBtn: { en: "Add Category", pa: "ਸ਼੍ਰੇਣੀ ਸ਼ਾਮਲ ਕਰੋ" },
  purposeTransactionsTitle: { en: "{purpose} — Transactions", pa: "{purpose} — ਲੈਣ-ਦੇਣ" },
  noTxForPurpose: {
    en: "No expenses recorded for this purpose in this period.",
    pa: "ਇਸ ਮਿਆਦ ਵਿੱਚ ਇਸ ਉਦੇਸ਼ ਲਈ ਕੋਈ ਖਰਚਾ ਦਰਜ ਨਹੀਂ ਹੈ।",
  },
  fullNamesToggleLabel: { en: "Full Names", pa: "ਪੂਰੇ ਨਾਮ" },

  // Theme & Colors
  themeColorsTitle: { en: "Theme & Colors", pa: "ਥੀਮ ਅਤੇ ਰੰਗ" },
  themeColorsDesc: {
    en: "Customize the color for the Main Dashboard Box and Selected Navigation Tab. Text and icon contrast switches automatically between light and dark.",
    pa: "ਮੁੱਖ ਡੈਸ਼ਬੋਰਡ ਬਾਕਸ ਅਤੇ ਚੁਣੇ ਨੈਵੀਗੇਸ਼ਨ ਟੈਬ ਦੇ ਰੰਗ ਬਦਲੋ। ਹਲਕੇ ਜਾਂ ਗੂੜ੍ਹੇ ਰੰਗਾਂ ਮੁਤਾਬਕ ਟੈਕਸਟ ਅਤੇ ਆਈਕਨ ਦਾ ਕੰਟ੍ਰਾਸਟ ਆਪਣੇ ਆਪ ਬਦਲਦਾ ਹੈ।",
  },
  themeCustomizeSeparately: {
    en: "Customize Dashboard Box & Selected Tab separately",
    pa: "ਡੈਸ਼ਬੋਰਡ ਬਾਕਸ ਅਤੇ ਚੁਣੇ ਟੈਬ ਦੇ ਰੰਗ ਵੱਖਰੇ ਚੁਣੋ",
  },
  themeLinkedHint: {
    en: "Linked together: both the Main Dashboard Box and Selected Navigation Tab use this primary theme color.",
    pa: "ਆਪਸ ਵਿੱਚ ਜੁੜੇ ਹੋਏ: ਮੁੱਖ ਡੈਸ਼ਬੋਰਡ ਬਾਕਸ ਅਤੇ ਚੁਣਿਆ ਨੈਵੀਗੇਸ਼ਨ ਟੈਬ ਦੋਵੇਂ ਇਹੀ ਮੁੱਖ ਥੀਮ ਰੰਗ ਵਰਤਦੇ ਹਨ।",
  },
  themePrimaryColorLabel: { en: "Primary Theme Color", pa: "ਮੁੱਖ ਥੀਮ ਰੰਗ" },
  themeDashboardBoxLabel: { en: "Main Dashboard Box", pa: "ਮੁੱਖ ਡੈਸ਼ਬੋਰਡ ਬਾਕਸ" },
  themeSelectedTabLabel: { en: "Selected Navigation Tab", pa: "ਚੁਣਿਆ ਨੈਵੀਗੇਸ਼ਨ ਟੈਬ" },
  themeCustomPickerLabel: { en: "Custom Color", pa: "ਕਸਟਮ ਰੰਗ" },
  themeResetDefaultBtn: { en: "Reset to Default", pa: "ਮੂਲ ਰੰਗ 'ਤੇ ਵਾਪਸ" },
  themePreviewTitle: { en: "Live Contrast Preview", pa: "ਲਾਈਵ ਕੰਟ੍ਰਾਸਟ ਝਲਕ" },
  themeAutoContrastDark: { en: "Auto contrast: Dark text", pa: "ਆਟੋ ਕੰਟ੍ਰਾਸਟ: ਗੂੜ੍ਹਾ ਟੈਕਸਟ" },
  themeAutoContrastLight: { en: "Auto contrast: White text", pa: "ਆਟੋ ਕੰਟ੍ਰਾਸਟ: ਚਿੱਟਾ ਟੈਕਸਟ" },
  themeResetToast: {
    en: "Theme colors reset to Emerald Green",
    pa: "ਥੀਮ ਰੰਗ ਪੰਨਾ ਹਰੇ (ਡਿਫੌਲਟ) 'ਤੇ ਸੈੱਟ ਹੋ ਗਏ",
  },
  themeEmeraldGreen: { en: "Emerald Green", pa: "ਪੰਨਾ ਹਰਾ" },
  themeCharcoalBlack: { en: "Charcoal Black", pa: "ਚਾਰਕੋਲ ਕਾਲਾ" },
  themeDeepNavy: { en: "Deep Navy", pa: "ਗੂੜ੍ਹਾ ਨੀਲਾ" },
  themeRoyalPurple: { en: "Royal Purple", pa: "ਸ਼ਾਹੀ ਜਾਮਣੀ" },
  themeSlateGray: { en: "Slate Gray", pa: "ਸਲੇਟੀ ਗ੍ਰੇ" },
  themeCrimson: { en: "Crimson", pa: "ਕ੍ਰਿਮਸਨ ਲਾਲ" },

  // Crop Limit immediate transfer, cascading delete & Standard Loan deposit/payment
  cropImmediateTransferLabel: {
    en: "Deposit To Account",
    pa: "ਜਮ੍ਹਾ ਖਾਤਾ",
  },
  cropImmediateTransferNoneOpt: {
    en: "Select a regular deposit account",
    pa: "ਇੱਕ ਨਿਯਮਿਤ ਜਮ੍ਹਾ ਖਾਤਾ ਚੁਣੋ",
  },
  cropImmediateTransferAmountLabel: {
    en: "Initial Transfer Amount",
    pa: "ਸ਼ੁਰੂਆਤੀ ਟ੍ਰਾਂਸਫਰ ਰਕਮ",
  },
  cropImmediateTransferHint: {
    en: "Select a regular bank/cash account. Any amount greater than 0 transfers immediately to that account and adds to Debts/Borrowed (excluded from Total Assets).",
    pa: "ਇੱਕ ਨਿਯਮਿਤ ਬੈਂਕ/ਨਕਦ ਖਾਤਾ ਚੁਣੋ। 0 ਤੋਂ ਵੱਧ ਰਕਮ ਤੁਰੰਤ ਉਸ ਖਾਤੇ ਅਤੇ ਕਰਜ਼ੇ ਵਿੱਚ ਜੁੜ ਜਾਵੇਗੀ (ਕੁੱਲ ਜਾਇਦਾਦ ਤੋਂ ਬਾਹਰ)।",
  },
  cropDeleteCascadeDesc: {
    en: "Deleting this Crop Limit will also remove all transactions linked to it.",
    pa: "ਇਸ ਫਸਲ ਲਿਮਿਟ ਨੂੰ ਮਿਟਾਉਣ ਨਾਲ ਇਸ ਨਾਲ ਜੁੜੇ ਸਾਰੇ ਲੈਣ-ਦੇਣ ਵੀ ਹਟਾ ਦਿੱਤੇ ਜਾਣਗੇ।",
  },
  loanDepositAccountLabel: {
    en: "Deposit Loan Into Account",
    pa: "ਕਰਜ਼ਾ ਕਿਸ ਖਾਤੇ ਵਿੱਚ ਜਮ੍ਹਾ ਹੋਇਆ",
  },
  loanDepositNoneOpt: {
    en: "Select a regular deposit account",
    pa: "ਇੱਕ ਨਿਯਮਿਤ ਜਮ੍ਹਾ ਖਾਤਾ ਚੁਣੋ",
  },
  loanDepositAccountHint: {
    en: "Increases that account balance, Total Available Cash, and Debt/Borrowed equally (zero net change to Net Worth).",
    pa: "ਉਸ ਖਾਤੇ ਦਾ ਬਕਾਇਆ, ਕੁੱਲ ਉਪਲਬਧ ਨਕਦੀ ਅਤੇ ਕਰਜ਼ੇ ਨੂੰ ਬਰਾਬਰ ਵਧਾਉਂਦਾ ਹੈ (ਨੈੱਟ ਵਰਥ ਵਿੱਚ ਕੋਈ ਬਦਲਾਅ ਨਹੀਂ)।",
  },
  recordLoanPaymentTitle: {
    en: "Record Loan Payment",
    pa: "ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਦਰਜ ਕਰੋ",
  },
  loanPaymentRecordedToast: {
    en: "Loan payment recorded",
    pa: "ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਦਰਜ ਹੋ ਗਿਆ",
  },
  payAmountLabel: { en: "Payment Amount", pa: "ਭੁਗਤਾਨ ਰਕਮ" },
  payFromAccountRequiredErr: {
    en: "Choose the account to pay from.",
    pa: "ਭੁਗਤਾਨ ਲਈ ਖਾਤਾ ਚੁਣੋ।",
  },
  borrowPrefix: { en: "Borrowed from {name}", pa: "{name} ਤੋਂ ਉਧਾਰ ਲਿਆ" },
  borrowNoneAccountOpt: {
    en: "None (Paid Directly / No Cash Received)",
    pa: "ਕੋਈ ਨਹੀਂ (ਸਿੱਧਾ ਭੁਗਤਾਨ / ਨਕਦ ਨਹੀਂ ਮਿਲਿਆ)",
  },
  borrowDirectPurchaseHint: {
    en: "No cash is added to any account or Total Available Cash. Only Debt/Borrowed increases (Net Worth decreases).",
    pa: "ਕਿਸੇ ਵੀ ਖਾਤੇ ਜਾਂ ਕੁੱਲ ਉਪਲਬਧ ਨਕਦੀ ਵਿੱਚ ਪੈਸਾ ਨਹੀਂ ਜੁੜਦਾ। ਸਿਰਫ਼ ਕਰਜ਼ਾ ਵਧਦਾ ਹੈ (ਨੈੱਟ ਵਰਥ ਘਟਦੀ ਹੈ)।",
  },
  borrowCashDepositHint: {
    en: "Increases the selected account balance, Total Available Cash, and Debt/Borrowed equally (zero net change to Net Worth).",
    pa: "ਚੁਣੇ ਖਾਤੇ ਦਾ ਬਕਾਇਆ, ਕੁੱਲ ਉਪਲਬਧ ਨਕਦੀ ਅਤੇ ਕਰਜ਼ੇ ਨੂੰ ਬਰਾਬਰ ਵਧਾਉਂਦਾ ਹੈ (ਨੈੱਟ ਵਰਥ ਵਿੱਚ ਕੋਈ ਬਦਲਾਅ ਨਹੀਂ)।",
  },
  lenderPersonLabel: {
    en: "Borrowed From (Person)",
    pa: "ਕਿਸ ਤੋਂ ਉਧਾਰ ਲਿਆ (ਵਿਅਕਤੀ)",
  },
  optionalCategoryLabel: {
    en: "Category & Subcategory (Optional)",
    pa: "ਸ਼੍ਰੇਣੀ ਅਤੇ ਉਪ-ਸ਼੍ਰੇਣੀ (ਵਿਕਲਪਿਕ)",
  },
  debtPaymentCategoryOptionalHint: {
    en: "Optional when recording a Loan / Debt Payment.",
    pa: "ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਦਰਜ ਕਰਦੇ ਸਮੇਂ ਸ਼੍ਰੇਣੀ ਵਿਕਲਪਿਕ ਹੈ।",
  },
  editStandardLoanPaymentTitle: {
    en: "Edit Loan Payment",
    pa: "ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਸੋਧੋ",
  },
  standardLoanPaymentUpdatedToast: {
    en: "Loan payment updated",
    pa: "ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਅੱਪਡੇਟ ਹੋ ਗਿਆ",
  },
  standardLoanPaymentDeletedToast: {
    en: "Loan payment deleted",
    pa: "ਕਰਜ਼ਾ ਭੁਗਤਾਨ ਮਿਟਾਇਆ ਗਿਆ",
  },
  loanTxDeleteSyncDesc: {
    en: "Deleting this entry removes it from both Transactions and its linked loan record, recalculating all balances automatically.",
    pa: "ਇਸ ਐਂਟਰੀ ਨੂੰ ਮਿਟਾਉਣ ਨਾਲ ਇਹ ਲੈਣ-ਦੇਣ ਅਤੇ ਜੁੜੇ ਕਰਜ਼ੇ ਦੋਵਾਂ ਵਿੱਚੋਂ ਹਟ ਜਾਵੇਗੀ ਅਤੇ ਸਾਰੇ ਬਕਾਏ ਆਪਣੇ ਆਪ ਮੁੜ ਗਣੇ ਜਾਣਗੇ।",
  },
  debtDeleteDisbursementDesc: {
    en: "Deleting this loan will move it to Trash and remove its linked disbursement transaction from Transactions.",
    pa: "ਇਸ ਕਰਜ਼ੇ ਨੂੰ ਮਿਟਾਉਣ ਨਾਲ ਇਹ ਰੱਦੀ ਵਿੱਚ ਜਾਵੇਗਾ ਅਤੇ ਇਸ ਨਾਲ ਜੁੜਿਆ ਜਮ੍ਹਾ ਲੈਣ-ਦੇਣ ਵੀ ਹਟ ਜਾਵੇਗਾ।",
  },
  loanDepositAccountRequiredErr: {
    en: "Select a regular deposit account.",
    pa: "ਇੱਕ ਨਿਯਮਿਤ ਜਮ੍ਹਾ ਖਾਤਾ ਚੁਣੋ।",
  },
} as const;

export type DictKey = keyof typeof DICT;

export const KIND_LABEL_PA: Record<TxKind, string> = {
  expense: "ਖਰਚਾ",
  income: "ਆਮਦਨ",
  lent: "ਉਧਾਰ ਦਿੱਤਾ",
  borrow: "ਉਧਾਰ ਲਿਆ",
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

export const SOUND_LABEL_PA: Record<string, string> = {
  chime: "ਘੰਟੀ (ਚਾਈਮ)",
  bell: "ਘੰਟੀ",
  beep: "ਬੀਪ",
  none: "ਕੋਈ ਆਵਾਜ਼ ਨਹੀਂ",
};

export const TRASH_TYPE_PA: Record<TrashItem["type"], string> = {
  transaction: "ਲੈਣ-ਦੇਣ",
  account: "ਖਾਤਾ",
  category: "ਸ਼੍ਰੇਣੀ",
  subcategory: "ਉਪ-ਸ਼੍ਰੇਣੀ",
  debt: "ਕਰਜ਼ਾ",
  budget: "ਬਜਟ",
  stock: "ਸਟਾਕ",
  recurring: "ਦੁਹਰਾਇਆ ਭੁਗਤਾਨ",
  purpose: "ਉਦੇਸ਼",
  cropLimit: "ਫਸਲ ਲਿਮਿਟ",
  arhtiyaLoan: "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ",
};

export const LOAN_PAYMENT_BADGE_PA: Record<string, string> = {
  "Crop Limit Transfer": "ਫਸਲ ਲਿਮਿਟ ਟ੍ਰਾਂਸਫਰ",
  "Crop Limit Interest": "ਫਸਲ ਲਿਮਿਟ ਵਿਆਜ",
  "Crop Limit Settlement": "ਫਸਲ ਲਿਮਿਟ ਨਿਪਟਾਰਾ",
  "Arhtiya Loan Disbursement": "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਜਮ੍ਹਾ",
  "Arhtiya Loan Repayment": "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਵਾਪਸੀ",
};

export const FINANCE_ERR_PA: Record<string, string> = {
  "Enter a total amount greater than zero.": "ਜ਼ੀਰੋ ਤੋਂ ਵੱਧ ਕੁੱਲ ਰਕਮ ਦਰਜ ਕਰੋ।",
  "Choose a category.": "ਇੱਕ ਸ਼੍ਰੇਣੀ ਚੁਣੋ।",
  "Every line needs a category.": "ਹਰ ਲਾਈਨ ਲਈ ਸ਼੍ਰੇਣੀ ਚੁਣਨਾ ਜ਼ਰੂਰੀ ਹੈ।",
  "Enter the borrower's name for each lent line.": "ਹਰ ਉਧਾਰ ਲਾਈਨ ਲਈ ਵਿਅਕਤੀ ਦਾ ਨਾਮ ਦਰਜ ਕਰੋ।",
  "Enter the lender's name.": "ਉਧਾਰ ਦੇਣ ਵਾਲੇ ਵਿਅਕਤੀ ਦਾ ਨਾਮ ਦਰਜ ਕਰੋ।",
  "Every split line needs an amount greater than zero.":
    "ਹਰ ਵੰਡ ਲਾਈਨ ਵਿੱਚ ਜ਼ੀਰੋ ਤੋਂ ਵੱਧ ਰਕਮ ਹੋਣੀ ਚਾਹੀਦੀ ਹੈ।",
  "Choose a loan to collect.": "ਵਸੂਲੀ ਲਈ ਇੱਕ ਉਧਾਰ ਚੁਣੋ।",
  "Choose the receiving account.": "ਪ੍ਰਾਪਤ ਕਰਨ ਵਾਲਾ ਖਾਤਾ ਚੁਣੋ।",
  "Enter an amount greater than zero.": "ਜ਼ੀਰੋ ਤੋਂ ਵੱਧ ਰਕਮ ਦਰਜ ਕਰੋ।",
  "Amount exceeds the pending balance.": "ਰਕਮ ਬਾਕੀ ਬਕਾਏ ਤੋਂ ਵੱਧ ਹੈ।",
  "Expenses recorded as Credit (+) can't be returned.":
    "ਕ੍ਰੈਡਿਟ (+) ਵਜੋਂ ਦਰਜ ਖਰਚਿਆਂ ਦੀ ਵਾਪਸੀ ਨਹੀਂ ਹੋ ਸਕਦੀ।",
  "Choose which split is being returned.": "ਚੁਣੋ ਕਿ ਕਿਹੜੀ ਵੰਡ ਵਾਪਸ ਕੀਤੀ ਜਾ ਰਹੀ ਹੈ।",
  "Choose both accounts.": "ਦੋਵੇਂ ਖਾਤੇ ਚੁਣੋ।",
  "Choose two different accounts.": "ਦੋ ਵੱਖ-ਵੱਖ ਖਾਤੇ ਚੁਣੋ।",
  "Choose a receivable and a bank or cash account.": "ਇੱਕ ਲੈਣਯੋਗ ਅਤੇ ਇੱਕ ਬੈਂਕ ਜਾਂ ਨਕਦ ਖਾਤਾ ਚੁਣੋ।",
  "Amount exceeds the balance owed.": "ਰਕਮ ਬਕਾਇਆ ਕਰਜ਼ੇ ਤੋਂ ਵੱਧ ਹੈ।",
  "Amount exceeds what you owe.": "ਰਕਮ ਤੁਹਾਡੇ ਬਕਾਏ ਤੋਂ ਵੱਧ ਹੈ।",
  "Choose the original expense.": "ਮੂਲ ਖਰਚਾ ਚੁਣੋ।",
  "Enter the borrower's name.": "ਉਧਾਰ ਲੈਣ ਵਾਲੇ ਦਾ ਨਾਮ ਦਰਜ ਕਰੋ।",
  "Credit (+) transactions cannot include a Lent split.":
    "ਕ੍ਰੈਡਿਟ (+) ਲੈਣ-ਦੇਣ ਵਿੱਚ ਉਧਾਰ ਵੰਡ ਸ਼ਾਮਲ ਨਹੀਂ ਹੋ ਸਕਦੀ।",
  "Add an account first.": "ਪਹਿਲਾਂ ਕੋਈ ਖਾਤਾ ਸ਼ਾਮਲ ਕਰੋ।",
  "Choose a date.": "ਤਾਰੀਖ਼ ਚੁਣੋ।",
  "Enter a valid amount.": "ਸਹੀ ਰਕਮ ਦਰਜ ਕਰੋ।",
  "Add a description.": "ਵੇਰਵਾ ਸ਼ਾਮਲ ਕਰੋ।",
  "A split needs at least two lines.": "ਵੰਡ ਲਈ ਘੱਟੋ-ਘੱਟ ਦੋ ਲਾਈਨਾਂ ਚਾਹੀਦੀਆਂ ਹਨ।",
  "An account split needs at least two lines.": "ਖਾਤਾ ਵੰਡ ਲਈ ਘੱਟੋ-ਘੱਟ ਦੋ ਖਾਤੇ ਚਾਹੀਦੇ ਹਨ।",
  "Every account line needs an account.": "ਹਰ ਲਾਈਨ ਲਈ ਖਾਤਾ ਚੁਣਨਾ ਜ਼ਰੂਰੀ ਹੈ।",
  "Every split account line needs an amount greater than zero.":
    "ਹਰ ਵੰਡੇ ਖਾਤੇ ਦੀ ਲਾਈਨ ਵਿੱਚ ਜ਼ੀਰੋ ਤੋਂ ਵੱਧ ਰਕਮ ਹੋਣੀ ਚਾਹੀਦੀ ਹੈ।",
  "Choose the original borrowing.": "ਮੂਲ ਉਧਾਰ ਚੁਣੋ।",
  "Choose or create a person account.": "ਕੋਈ ਵਿਅਕਤੀ ਖਾਤਾ ਚੁਣੋ ਜਾਂ ਬਣਾਓ।",
  "Nothing pending to collect.": "ਵਸੂਲਣ ਲਈ ਕੁਝ ਬਾਕੀ ਨਹੀਂ ਹੈ।",
  "Choose a statement period.": "ਇੱਕ ਸਟੇਟਮੈਂਟ ਮਿਆਦ ਚੁਣੋ।",
};

export function formatLang(en: string, pa: string, lang: Language): string {
  if (lang === "pa") return pa;
  if (lang === "both") return `${en} · ${pa}`;
  return en;
}

const BILINGUAL_PAIR_RE = /^(.+?)\s+·\s+([^\n]*[\u0A00-\u0A7F][^\n]*)$/;

export function splitBilingual(text: string): { en: string; pa: string } | null {
  const m = text.match(BILINGUAL_PAIR_RE);
  if (!m) return null;
  return { en: m[1]!, pa: m[2]! };
}

function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`,
  );
}

export function tForLang(lang: Language, key: DictKey): string {
  const entry = DICT[key];
  return formatLang(entry.en, entry.pa, lang);
}

export function tfForLang(
  lang: Language,
  key: DictKey,
  vars: Record<string, string | number>,
): string {
  const entry = DICT[key];
  return formatLang(interpolate(entry.en, vars), interpolate(entry.pa, vars), lang);
}

export function accountTypeForLang(lang: Language, type: AccountType, enLabel: string): string {
  return formatLang(enLabel, ACCOUNT_TYPE_PA[type], lang);
}

export function kindLabelForLang(lang: Language, k: TxKind, enLabel: string): string {
  return formatLang(enLabel, KIND_LABEL_PA[k], lang);
}

export function loanPaymentBadgeForLang(lang: Language, label: string): string {
  const pa = LOAN_PAYMENT_BADGE_PA[label];
  return pa ? formatLang(label, pa, lang) : label;
}

export function useT() {
  const { data } = useFinance();
  const lang: Language = data.settings?.language ?? "en";
  const t = (key: DictKey) => tForLang(lang, key);
  const tf = (key: DictKey, vars: Record<string, string | number>) => tfForLang(lang, key, vars);
  const kindLabel = (k: TxKind, enLabel: string) => kindLabelForLang(lang, k, enLabel);
  const accountType = (type: AccountType, enLabel: string) =>
    accountTypeForLang(lang, type, enLabel);
  const soundLabel = (value: string, enLabel: string) =>
    formatLang(enLabel, SOUND_LABEL_PA[value] ?? enLabel, lang);
  const trashTypeLabel = (type: TrashItem["type"]) => formatLang(type, TRASH_TYPE_PA[type], lang);
  const loanPaymentBadge = (label: string) => loanPaymentBadgeForLang(lang, label);
  const translateErr = (msg: string | null | undefined): string | null => {
    if (!msg) return null;
    const pa = FINANCE_ERR_PA[msg];
    if (pa) return formatLang(msg, pa, lang);
    const accRem = msg.match(/^(.+) still unassigned across accounts\.$/);
    if (accRem) {
      return formatLang(msg, `${accRem[1]} ਅਜੇ ਵੀ ਖਾਤਿਆਂ ਵਿੱਚ ਵੰਡਿਆ ਨਹੀਂ ਗਿਆ।`, lang);
    }
    const accExc = msg.match(/^Account splits exceed the total by (.+)\.$/);
    if (accExc) {
      return formatLang(msg, `ਖਾਤਾ ਵੰਡ ਕੁੱਲ ਰਕਮ ਤੋਂ ${accExc[1]} ਵੱਧ ਹੈ।`, lang);
    }
    const splitRem = msg.match(/^(.+) still unassigned\.$/);
    if (splitRem) {
      return formatLang(msg, `${splitRem[1]} ਅਜੇ ਵੀ ਅਣ-ਵੰਡਿਆ ਹੈ।`, lang);
    }
    const splitExc = msg.match(/^Splits exceed the total by (.+)\.$/);
    if (splitExc) {
      return formatLang(msg, `ਵੰਡ ਕੁੱਲ ਰਕਮ ਤੋਂ ${splitExc[1]} ਵੱਧ ਹੈ।`, lang);
    }
    return msg;
  };
  return {
    t,
    tf,
    lang,
    kindLabel,
    accountType,
    soundLabel,
    trashTypeLabel,
    loanPaymentBadge,
    translateErr,
  };
}
