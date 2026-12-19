export type AccountType =
  "checking" | "savings" | "credit" | "cash" | "loan" | "payable" | "receivable";

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: "checking", label: "Checking" },
  { value: "savings", label: "Savings" },
  { value: "credit", label: "Credit Card" },
  { value: "cash", label: "Cash" },
  { value: "loan", label: "Loan" },
  { value: "payable", label: "Borrowed / Loan Payable" },
];
/** Legacy "receivable" accounts from older saved data keep working; new ones can't be created. */
export const accountTypeLabel = (t: AccountType) =>
  t === "receivable"
    ? "Money Lent (legacy)"
    : (ACCOUNT_TYPES.find((x) => x.value === t)?.label ?? t);

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  /** Signed: money owed (credit card, loan) is negative. */
  openingBalance: number;
  defaultMode?: "income" | "expense";
  includeInTotal?: boolean;
  /** Payable: who lent the money to you. */
  lender?: string;
  /** Payable: linked PersonAccount id. */
  personId?: string;
  /** Day of month (1-31) a payment is due; enables reminders. */
  dueDay?: number;
  /** Day of month (1-31) a monthly statement closes (credit card, bank, or cash). */
  statementDay?: number;
  reminderSound?: ReminderSound;
  /** Key from ACCOUNT_ICONS shown next to the account. */
  icon?: string;
  /** Optional background hex color for the account card. */
  color?: string;
  /** Whether this account came from Default presets or was created as Custom. */
  source?: "default" | "custom";
}
export interface PersonAccount {
  id: string;
  name: string;
}
export type ReminderSound = "chime" | "bell" | "beep" | "none";
export interface Budget {
  categoryId: string;
  /** Monthly spending limit. */
  amount: number;
  /** Optional details or note for the budget. */
  note?: string;
}
export type Frequency = "weekly" | "monthly";
export interface Recurring {
  id: string;
  frequency: Frequency;
  /** Date (YYYY-MM-DD) of the next entry to create. */
  nextDate: string;
  template: Omit<Transaction, "id" | "date">;
}
export interface Subcategory {
  id: string;
  name: string;
  /** Icon key or emoji shown next to the subcategory. */
  icon?: string;
}
export interface Category {
  id: string;
  name: string;
  subcategories: Subcategory[];
  /** Icon key or emoji shown next to the category. */
  icon?: string;
  /** Optional category type ("income" or "expense"). */
  kind?: "income" | "expense";
  /** Whether this category came from Default presets or was created as Custom. */
  source?: "default" | "custom";
}
export interface Split {
  categoryId: string;
  subcategoryId?: string;
  amount: number;
  /** Tags for this split line; older data falls back to the transaction's tags. */
  tags?: string[];
  /** When true, this split line represents money lent to someone rather than personal spending. */
  isLent?: boolean;
  /** Borrower name when isLent is true. */
  borrower?: string;
  /** Linked PersonAccount id when isLent is true. */
  personId?: string;
  /** Stable id used by collection transactions when isLent is true. */
  lentId?: string;
}
export type TxKind =
  "expense" | "income" | "lent" | "borrow" | "collection" | "refund" | "reimbursement" | "transfer";
/** Kinds chosen in the transaction form; collections are recorded from the Money Lent section. */
export const TX_TYPES: TxKind[] = [
  "expense",
  "income",
  "lent",
  "borrow",
  "refund",
  "reimbursement",
  "transfer",
];
export const KIND_LABEL: Record<TxKind, string> = {
  expense: "Expense",
  income: "Income",
  lent: "Lent",
  borrow: "Borrow",
  collection: "Collection",
  refund: "Refund",
  reimbursement: "Reimbursement",
  transfer: "Transfer",
};
/** Kinds with no required category splits. */
export const isUncategorized = (k: TxKind) =>
  k === "transfer" || k === "lent" || k === "borrow" || k === "collection";
export interface AccountSplit {
  accountId: string;
  amount: number;
  /** Optional percentage (e.g. 80 for 80%) used to auto-calculate from total on Income splits. */
  percentage?: number;
}
export interface Transaction {
  id: string;
  accountId: string;
  /** Optional multi-account split breakdown for Expenses and Income. */
  accountSplits?: AccountSplit[];
  date: string;
  /** Local time with minutes (HH:mm) used for display and same-day sorting. */
  time?: string;
  description: string;
  kind: TxKind;
  amount: number;
  splits: Split[];
  tags: string[];
  debtId?: string;
  originalExpenseId?: string;
  /** Original borrowing transaction for a repayment. */
  originalTransactionId?: string;
  toAccountId?: string;
  direction?: "credit" | "debit";
  includeInTotal?: boolean;
  /** Lent: who borrowed. Collection: copied from the loan. */
  borrower?: string;
  /** Lent / Collection: linked PersonAccount id. */
  personId?: string;
  /** Collection: id of the "lent" transaction it repays. */
  lentId?: string;
  /** One of FinanceData.purposes, chosen from the Purpose dropdown. */
  purpose?: string;
  /** Created automatically from this recurring rule. */
  recurringId?: string;
  /** Free-text note, e.g. added when recording a collection. */
  comment?: string;
  /** Linked Crop Limit / Revolving Loan id when generated from a crop limit payment/settlement. */
  cropLimitId?: string;
  /** Loan name snapshot for crop limit transactions. */
  cropLimitName?: string;
  /** Specific Crop Limit payment record id. */
  cropLimitPaymentId?: string;
  /** Display payment type label for crop limit transactions. */
  cropPaymentType?: "Crop Limit Transfer" | "Crop Limit Interest" | "Crop Limit Settlement";
  /** ISO timestamp recorded when the transaction is created, used to break same-day ties. */
  createdAt?: string;
  /** Linked Merchant / Commission Agent (Arhtiya) loan id. */
  arhtiyaLoanId?: string;
  /** Merchant / Commission Agent loan name snapshot. */
  arhtiyaLoanName?: string;
  /** Specific Arhtiya payment record id. */
  arhtiyaPaymentId?: string;
  /** Display payment type label for Arhtiya loan transactions. */
  arhtiyaPaymentType?: "Arhtiya Loan Repayment" | "Arhtiya Loan Disbursement";
  /** Target credit card statement cycle closing date (YYYY-MM-DD) for statement-specific payments. */
  statementPeriodId?: string;
  /** Optional compressed receipt image data URL. */
  receiptImage?: string;
  /** Linked Standard Loan (Debt) id when generated from taking a loan deposited into an account. */
  loanDisbursementDebtId?: string;
}
export interface Debt {
  id: string;
  name: string;
  lender: string;
  principal: number;
  interestRate: number;
  minimumPayment: number;
  /** Balance owed when tracking started; linked payments reduce it. */
  startingBalance: number;
  /** Optional account where the loan principal was deposited. */
  depositAccountId?: string;
  /** Linked income disbursement transaction id when deposited into an account. */
  disbursementTxId?: string;
}
export type CropCycleMonths = 6 | 12;
export interface CropLimitPayment {
  id: string;
  date: string;
  time?: string;
  cycleNumber?: number;
  type: "transfer" | "interest_only" | "settle";
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  timeframeDays: number;
  timeframeMonths: number;
  impliedAnnualRate?: number;
  previousInterestStartDate: string;
  nextInterestStartDate?: string;
  accountId?: string;
  transactionId?: string;
  note?: string;
}
export interface CropLimit {
  id: string;
  name: string;
  lender?: string;
  /** Legacy/mirrored used principal amount (kept synced with usedPrincipal). */
  principalLimit: number;
  /** Original total sanctioned revolving limit amount. */
  sanctionedLimit?: number;
  /** Amount drawn / currently used against the sanctioned limit. */
  usedPrincipal?: number;
  /** Legacy opening drawn balance preserved for pre-transfer records. */
  legacyOpeningUsed?: number;
  /** Optional revolving period in years (defaults to 10 years). */
  revolvingYears?: number;
  /** Editable revolving limit expiry / renewal date (defaults to startDate + 10 years). */
  expiryDate?: string;
  cycleMonths: CropCycleMonths;
  startDate: string;
  interestStartDate: string;
  annualInterestRate?: number;
  includeInTotal?: boolean;
  status: "active" | "settled";
  settledDate?: string;
  cycleNumber?: number;
  renewedFromId?: string;
  payments: CropLimitPayment[];
}
export interface ArhtiyaLoanPayment {
  id: string;
  date: string;
  time?: string;
  principalPaid: number;
  interestPaid: number;
  totalPaid: number;
  accountId: string;
  transactionId?: string;
  note?: string;
}
export interface ArhtiyaLoan {
  id: string;
  name: string;
  merchantName?: string;
  principal: number;
  startDate: string;
  endDate: string;
  /** Optional annual simple interest rate (% p.a.). */
  annualInterestRate?: number;
  /** Pro-rata simple interest strictly for exact days between startDate and endDate on full principal. */
  interestAmount: number;
  /** Mandatory linked Pay From / Deposit To account id. */
  accountId: string;
  /** Whether principal was deposited into accountId on disbursement. */
  depositPrincipal?: boolean;
  disbursementTxId?: string;
  payments: ArhtiyaLoanPayment[];
}
export interface StockItem {
  id: string;
  name: string;
  unit: string;
  quantity: number;
}
export interface FinanceData {
  accounts: Account[];
  personAccounts: PersonAccount[];
  categories: Category[];
  transactions: Transaction[];
  debts: Debt[];
  cropLimits: CropLimit[];
  arhtiyaLoans?: ArhtiyaLoan[];
  stock: StockItem[];
  /** Options for the transaction Purpose dropdown, edited in Settings. */
  purposes: string[];
  budgets: Budget[];
  recurring: Recurring[];
  /** Deleted items kept for TRASH_DAYS so they can be restored. */
  trash: TrashItem[];
  settings: AppSettings;
}
export type Language = "en" | "pa" | "both";
export type CurrencyCode =
  "INR" | "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "SGD" | "AED" | "CHF" | "JPY";
export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
}
export const CURRENCIES: CurrencyOption[] = [
  { code: "INR", symbol: "₹", name: "Indian Rupee", locale: "en-IN" },
  { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US" },
  { code: "EUR", symbol: "€", name: "Euro", locale: "en-IE" },
  { code: "GBP", symbol: "£", name: "British Pound", locale: "en-GB" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar", locale: "en-US" },
  { code: "AUD", symbol: "A$", name: "Australian Dollar", locale: "en-US" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar", locale: "en-US" },
  { code: "AED", symbol: "AED", name: "UAE Dirham", locale: "en-AE" },
  { code: "CHF", symbol: "CHF", name: "Swiss Franc", locale: "en-US" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", locale: "en-US" },
];
export type AutoBackupFrequency = "daily" | "weekly" | "on_change";
export interface AutoBackupSettings {
  enabled: boolean;
  frequency: AutoBackupFrequency;
  lastBackupAt?: string;
  folderName?: string;
}
export type SetupMode = "default" | "custom" | "both";
export interface AppSettings {
  language: Language;
  currency?: CurrencyCode;
  defaultAccountId?: string;
  defaultView?: "grid" | "list";
  setupMode?: SetupMode;
  /** SHA-256 hex of the 4-digit Trash Bin PIN. */
  pinHash?: string;
  autoBackup?: AutoBackupSettings;
  /** Linked primary hex theme color for Main Dashboard Box & Selected Tab. */
  themeColor?: string;
  /** When true, Main Dashboard Box and Selected Tab use separate custom colors. */
  themeSeparate?: boolean;
  /** Custom hex color for Main Dashboard Box when themeSeparate is enabled. */
  dashboardCardColor?: string;
  /** Custom hex color for Selected Navigation Tab when themeSeparate is enabled. */
  selectedTabColor?: string;
}
export type TrashType =
  | "transaction"
  | "account"
  | "category"
  | "subcategory"
  | "debt"
  | "cropLimit"
  | "arhtiyaLoan"
  | "budget"
  | "stock"
  | "recurring"
  | "purpose";
export interface TrashedSubcategory {
  id: string;
  name: string;
  icon?: string;
  categoryId: string;
  categoryName: string;
}
export interface TrashedBudget extends Budget {
  id: string;
  name?: string;
}
export interface TrashedPurpose {
  id: string;
  name: string;
}
export interface TrashItem {
  id: string;
  type: TrashType;
  deletedAt: string;
  item:
    | Transaction
    | Account
    | Category
    | TrashedSubcategory
    | Debt
    | CropLimit
    | ArhtiyaLoan
    | TrashedBudget
    | StockItem
    | Recurring
    | TrashedPurpose;
}
export const TRASH_DAYS = 15;

export const DEFAULT_PURPOSES = ["Personal", "Household", "Business", "Gift"];

export const uid = () => crypto.randomUUID();
export const cents = (n: number) => Math.round(n * 100);

let activeCurrency: CurrencyCode = "USD";

export function currencyInfo(code?: string): CurrencyOption {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[1]!;
}

export function getActiveCurrency(): CurrencyCode {
  return activeCurrency;
}

export function setActiveCurrency(code?: string) {
  activeCurrency = currencyInfo(code).code;
}

export const money = (n: number, currencyCode?: string) => {
  const info = currencyInfo(currencyCode ?? activeCurrency);
  return new Intl.NumberFormat(info.locale, { style: "currency", currency: info.code }).format(n);
};

export const moneyCompact = (n: number, currencyCode?: string) => {
  const info = currencyInfo(currencyCode ?? activeCurrency);
  return new Intl.NumberFormat(info.locale, {
    style: "currency",
    currency: info.code,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
};

export function splitRemaining(total: number, splits: Pick<Split, "amount">[]) {
  return (cents(total) - splits.reduce((s, x) => s + cents(x.amount), 0)) / 100;
}

export function validateSplits(total: number, splits: Split[]): string | null {
  if (!(total > 0)) return "Enter a total amount greater than zero.";
  if (splits.length === 0) return "Choose a category.";
  if (splits.some((s) => !s.isLent && !s.categoryId)) return "Every line needs a category.";
  if (splits.some((s) => s.isLent && !s.borrower?.trim()))
    return "Enter the borrower's name for each lent line.";
  if (splits.some((s) => !(s.amount > 0)))
    return "Every split line needs an amount greater than zero.";
  const rem = splitRemaining(total, splits);
  if (rem !== 0)
    return rem > 0
      ? `${money(rem)} still unassigned.`
      : `Splits exceed the total by ${money(-rem)}.`;
  return null;
}

export function accountSplitRemaining(
  total: number,
  accountSplits: Pick<AccountSplit, "amount">[],
) {
  return (cents(total) - accountSplits.reduce((s, x) => s + cents(x.amount), 0)) / 100;
}

export function validateAccountSplits(total: number, accountSplits: AccountSplit[]): string | null {
  if (!(total > 0)) return "Enter a total amount greater than zero.";
  if (accountSplits.length < 2) return "An account split needs at least two lines.";
  if (accountSplits.some((s) => !s.accountId)) return "Every account line needs an account.";
  if (accountSplits.some((s) => !(s.amount > 0)))
    return "Every split account line needs an amount greater than zero.";
  const rem = accountSplitRemaining(total, accountSplits);
  if (rem !== 0)
    return rem > 0
      ? `${money(rem)} still unassigned across accounts.`
      : `Account splits exceed the total by ${money(-rem)}.`;
  return null;
}

export function transactionTouchesAccount(t: Transaction, accountId: string): boolean {
  if (t.accountSplits && t.accountSplits.length > 0) {
    return t.accountSplits.some((s) => s.accountId === accountId);
  }
  return t.accountId === accountId || t.toAccountId === accountId;
}

export const signed = (t: Transaction) => {
  if (t.kind === "transfer" || t.kind === "lent") return -t.amount;
  if (t.kind === "collection" || t.kind === "borrow") return t.amount;
  if (t.direction) return t.direction === "credit" ? t.amount : -t.amount;
  return t.kind === "expense" ? -t.amount : t.amount;
};

export function includedTransaction(data: FinanceData, t: Transaction) {
  if (t.includeInTotal === false) return false;
  if (t.accountSplits && t.accountSplits.length > 0) {
    return t.accountSplits.some(
      (s) => data.accounts.find((a) => a.id === s.accountId)?.includeInTotal !== false,
    );
  }
  return data.accounts.find((a) => a.id === t.accountId)?.includeInTotal !== false;
}

export function incomeTotal(data: FinanceData, txs = data.transactions) {
  return (
    txs
      .filter((t) => t.kind === "income" && includedTransaction(data, t))
      .reduce((sum, t) => sum + cents(signed(t)), 0) / 100
  );
}

/** How one transaction moves a given account's balance (signed). */
export function accountEffect(t: Transaction, accountId: string) {
  if (t.kind === "borrow" && !t.accountId) return 0;
  if (t.accountSplits && t.accountSplits.length > 0) {
    const portionCents = t.accountSplits
      .filter((s) => s.accountId === accountId)
      .reduce((sum, s) => sum + cents(s.amount), 0);
    if (portionCents === 0) return 0;
    const dir = signed(t) >= 0 ? 1 : -1;
    return (portionCents * dir) / 100;
  }
  if (t.kind === "transfer" && t.toAccountId === accountId) return t.amount;
  if (t.accountId === accountId) return signed(t);
  return 0;
}

export function accountBalance(data: FinanceData, accountId: string, totalsOnly = false) {
  const acc = data.accounts.find((a) => a.id === accountId);
  const flow = data.transactions
    .filter(
      (t) => transactionTouchesAccount(t, accountId) && (!totalsOnly || t.includeInTotal !== false),
    )
    .reduce((s, t) => s + cents(accountEffect(t, accountId)), 0);
  return (cents(acc?.openingBalance ?? 0) + flow) / 100;
}

export function debtPaid(data: FinanceData, debtId: string, totalsOnly = false) {
  return (
    data.transactions
      .filter(
        (t) =>
          t.debtId === debtId &&
          t.kind === "expense" &&
          (!totalsOnly || includedTransaction(data, t)),
      )
      .reduce((s, t) => s - cents(signed(t)), 0) / 100
  );
}

export function debtRemaining(data: FinanceData, debtId: string, totalsOnly = false) {
  const d = data.debts.find((x) => x.id === debtId);
  if (!d) return 0;
  return Math.max(0, (cents(d.startingBalance) - cents(debtPaid(data, debtId, totalsOnly))) / 100);
}

export function netWorth(data: FinanceData) {
  let grossAssets = 0;
  let liabilities = 0;
  for (const a of data.accounts) {
    if (a.includeInTotal === false) continue;
    const b = cents(accountBalance(data, a.id, true));
    if (isLongTermDebt(a) || a.type === "credit") {
      if (b < 0) liabilities += -b;
    } else {
      if (b >= 0) grossAssets += b;
      else liabilities += -b;
    }
  }
  for (const entry of lentEntries(data)) {
    if (entry.includeInTotal) grossAssets += cents(lentRemaining(data, entry.id));
  }

  const isIncludedAssetAccount = (accId: string | undefined) => {
    if (!accId) return false;
    const acc = data.accounts.find((a) => a.id === accId);
    return !!acc && acc.includeInTotal !== false && !isLongTermDebt(acc) && acc.type !== "credit";
  };

  let borrowedFundsInAssets = 0;

  // Standard Loans (Debts)
  for (const d of data.debts) {
    const remCents = cents(debtRemaining(data, d.id, true));
    liabilities += remCents;
    if (d.depositAccountId || d.disbursementTxId) {
      const depTx = data.transactions.find(
        (t) =>
          (d.disbursementTxId && t.id === d.disbursementTxId) || t.loanDisbursementDebtId === d.id,
      );
      if (depTx && includedTransaction(data, depTx) && isIncludedAssetAccount(depTx.accountId)) {
        borrowedFundsInAssets += Math.min(remCents, Math.max(0, cents(depTx.amount)));
      }
    }
  }

  // Merchant / Arhtiya Loans
  for (const al of data.arhtiyaLoans ?? []) {
    const dueCents = cents(arhtiyaTotalDueRemaining(al));
    liabilities += dueCents;
    if (al.depositPrincipal !== false && (al.depositPrincipal || al.disbursementTxId)) {
      const depTx = data.transactions.find(
        (t) =>
          (al.disbursementTxId && t.id === al.disbursementTxId) ||
          (t.arhtiyaLoanId === al.id && t.arhtiyaPaymentType === "Arhtiya Loan Disbursement"),
      );
      if (depTx && includedTransaction(data, depTx) && isIncludedAssetAccount(depTx.accountId)) {
        borrowedFundsInAssets += Math.min(
          cents(arhtiyaPrincipalRemaining(al)),
          Math.max(0, cents(depTx.amount)),
        );
      }
    }
  }

  // Crop Limits / Revolving Loans (transferred funds count as debt & available cash, never assets)
  for (const cl of data.cropLimits ?? []) {
    const usedCents = cents(cropLimitUsedPrincipal(cl));
    liabilities += usedCents;
    const currentCycle = cl.cycleNumber ?? 1;
    const transferredInCents = cl.payments
      .filter((p) => p.type === "transfer" && (p.cycleNumber ?? 1) === currentCycle)
      .reduce((sum, p) => {
        const tx = p.transactionId
          ? data.transactions.find((t) => t.id === p.transactionId)
          : undefined;
        if (tx && !includedTransaction(data, tx)) return sum;
        if (!isIncludedAssetAccount(tx?.accountId ?? p.accountId)) return sum;
        return sum + cents(p.principalPaid);
      }, 0);
    if (transferredInCents > 0) {
      borrowedFundsInAssets += Math.min(usedCents, transferredInCents);
    }
  }

  // Borrowed money (payable, loan, and credit card accounts) transferred into owned asset accounts
  for (const a of data.accounts) {
    if (a.includeInTotal === false || (!isLongTermDebt(a) && a.type !== "credit")) continue;
    const owedCents = Math.max(0, -cents(accountBalance(data, a.id, true)));
    if (owedCents <= 0) continue;
    const transferredOutToAssets = data.transactions
      .filter(
        (t) =>
          t.kind === "transfer" &&
          t.accountId === a.id &&
          t.toAccountId &&
          includedTransaction(data, t) &&
          isIncludedAssetAccount(t.toAccountId),
      )
      .reduce((sum, t) => sum + cents(t.amount), 0);
    if (transferredOutToAssets > 0) {
      borrowedFundsInAssets += Math.min(owedCents, transferredOutToAssets);
    }
  }

  // Direct "borrow" transactions (cash deposit or direct item purchase on credit)
  for (const t of data.transactions) {
    if (t.kind !== "borrow" || !includedTransaction(data, t)) continue;
    const amtCents = Math.max(0, cents(t.amount));
    if (amtCents <= 0) continue;
    liabilities += amtCents;
    if (isIncludedAssetAccount(t.accountId)) {
      borrowedFundsInAssets += amtCents;
    }
  }

  const assets = Math.max(0, grossAssets - borrowedFundsInAssets);
  return {
    assets: assets / 100,
    liabilities: liabilities / 100,
    net: (grossAssets - liabilities) / 100,
  };
}

export interface LentEntry {
  id: string;
  txId: string;
  splitIndex?: number;
  accountId: string;
  date: string;
  time?: string;
  description: string;
  borrower: string;
  personId?: string;
  amount: number;
  includeInTotal: boolean;
  fromSplit: boolean;
}

export const splitLentId = (txId: string, splitIndex: number, s: Pick<Split, "lentId">) =>
  s.lentId || `${txId}#${splitIndex}`;

export function lentEntries(data: FinanceData): LentEntry[] {
  const out: LentEntry[] = [];
  for (const t of data.transactions) {
    if (t.kind === "lent") {
      out.push({
        id: t.id,
        txId: t.id,
        accountId: t.accountId,
        date: t.date,
        ...(t.time ? { time: t.time } : {}),
        description: t.description,
        borrower: t.borrower ?? t.description,
        ...(t.personId ? { personId: t.personId } : {}),
        amount: t.amount,
        includeInTotal: includedTransaction(data, t),
        fromSplit: false,
      });
    } else if (t.kind === "expense" && t.direction !== "credit") {
      t.splits.forEach((s, splitIndex) => {
        if (s.isLent && s.amount > 0) {
          out.push({
            id: splitLentId(t.id, splitIndex, s),
            txId: t.id,
            splitIndex,
            accountId: t.accountId,
            date: t.date,
            ...(t.time ? { time: t.time } : {}),
            description: t.description,
            borrower: s.borrower?.trim() || "Borrower",
            ...(s.personId ? { personId: s.personId } : {}),
            amount: s.amount,
            includeInTotal: includedTransaction(data, t),
            fromSplit: true,
          });
        }
      });
    }
  }
  return out;
}

export function lentCollected(data: FinanceData, lentId: string) {
  return (
    data.transactions
      .filter((t) => t.kind === "collection" && t.lentId === lentId)
      .reduce((s, t) => s + cents(t.amount), 0) / 100
  );
}

export function lentRemaining(data: FinanceData, lentId: string) {
  const l = lentEntries(data).find((e) => e.id === lentId);
  if (!l) return 0;
  return Math.max(0, (cents(l.amount) - cents(lentCollected(data, lentId))) / 100);
}

export function validateCollection(
  data: FinanceData,
  lentId: string,
  toAccountId: string,
  amount: number,
) {
  if (!lentEntries(data).some((e) => e.id === lentId)) return "Choose a loan to collect.";
  if (!data.accounts.some((a) => a.id === toAccountId)) return "Choose the receiving account.";
  if (!Number.isFinite(amount) || cents(amount) <= 0) return "Enter an amount greater than zero.";
  if (cents(amount) > cents(lentRemaining(data, lentId)))
    return "Amount exceeds the pending balance.";
  return null;
}

/** Amount already refunded or reimbursed against an expense. */
export function returnedAmount(data: FinanceData, expenseId: string) {
  return (
    data.transactions
      .filter(
        (t) =>
          (t.kind === "refund" || t.kind === "reimbursement") && t.originalExpenseId === expenseId,
      )
      .reduce((s, t) => s + cents(t.amount), 0) / 100
  );
}

/** Only debit (money-out) expenses can be refunded or reimbursed. */
export const canReturn = (t: Transaction) => t.kind === "expense" && t.direction !== "credit";

export function validateReturn(
  data: FinanceData,
  expense: Transaction,
  amount: number,
  splitIndex?: number,
) {
  if (!canReturn(expense)) return "Expenses recorded as Credit (+) can't be returned.";
  if (splitIndex !== undefined) {
    const s = expense.splits[splitIndex];
    if (!s) return "Choose which split is being returned.";
    const left = cents(s.amount) - cents(returnedOnSplit(data, expense, splitIndex));
    if (Number.isFinite(amount) && cents(amount) > left)
      return `Only ${money(Math.max(0, left) / 100)} is left to return on this split.`;
  }
  if (!Number.isFinite(amount) || cents(amount) <= 0) return "Enter an amount greater than zero.";
  const left = cents(expense.amount) - cents(returnedAmount(data, expense.id));
  if (cents(amount) > left) return `Only ${money(Math.max(0, left) / 100)} is left to return.`;
  return null;
}

/** Spread a returned amount across non-lent expense splits proportionally, in cents; remainder to the first lines. */
export function returnSplits(expense: Transaction, amount: number): Split[] {
  const total = cents(amount);
  const eligible = expense.splits.filter((x) => !x.isLent);
  const base = eligible.reduce((s, x) => s + cents(x.amount), 0);
  if (!eligible.length || base <= 0) return [];
  const shares = eligible.map((x) => Math.floor((cents(x.amount) * total) / base));
  let rest = total - shares.reduce((a, b) => a + b, 0);
  for (let i = 0; rest > 0; i = (i + 1) % shares.length, rest--) shares[i] = (shares[i] ?? 0) + 1;
  return eligible
    .map((x, i) => ({
      categoryId: x.categoryId,
      ...(x.subcategoryId ? { subcategoryId: x.subcategoryId } : {}),
      amount: (shares[i] ?? 0) / 100,
    }))
    .filter((x) => x.amount > 0);
}

export interface Breakdown {
  categoryId: string;
  name: string;
  total: number;
  subs: { id: string; name: string; total: number }[];
}

export function spendingBreakdown(data: FinanceData, txs = data.transactions): Breakdown[] {
  const map = new Map<string, Map<string, number>>();
  for (const t of txs) {
    const isDirectBorrow = t.kind === "borrow" && !t.accountId && t.splits.length > 0;
    if (
      (!["expense", "refund", "reimbursement"].includes(t.kind) && !isDirectBorrow) ||
      !includedTransaction(data, t)
    )
      continue;
    for (const s of t.splits) {
      if (s.isLent || !s.categoryId) continue;
      const sub = map.get(s.categoryId) ?? new Map<string, number>();
      const key = s.subcategoryId ?? "";
      const delta = isDirectBorrow ? cents(s.amount) : -cents(s.amount) * Math.sign(signed(t));
      sub.set(key, (sub.get(key) ?? 0) + delta);
      map.set(s.categoryId, sub);
    }
  }
  const out: Breakdown[] = [];
  for (const [catId, subs] of map) {
    const cat = data.categories.find((c) => c.id === catId);
    const list = [...subs].map(([id, c]) => ({
      id,
      name: id ? (cat?.subcategories.find((s) => s.id === id)?.name ?? "Deleted") : "General",
      total: c / 100,
    }));
    list.sort((a, b) => b.total - a.total);
    out.push({
      categoryId: catId,
      name: cat?.name ?? "Deleted category",
      total: list.reduce((s, x) => s + cents(x.total), 0) / 100,
      subs: list,
    });
  }
  return out.sort((a, b) => b.total - a.total);
}

/** Underlying transactions contributing to one category/subcategory pair within a transaction list. */
export function subcategoryTransactions(
  data: FinanceData,
  categoryId: string,
  subcategoryId: string,
  txs = data.transactions,
) {
  const out: { tx: Transaction; splitAmount: number; spentAmount: number }[] = [];
  for (const t of txs) {
    const isDirectBorrow = t.kind === "borrow" && !t.accountId && t.splits.length > 0;
    if (
      (!["expense", "refund", "reimbursement"].includes(t.kind) && !isDirectBorrow) ||
      !includedTransaction(data, t)
    )
      continue;
    let splitCents = 0;
    for (const s of t.splits) {
      if (s.isLent) continue;
      if (s.categoryId === categoryId && (s.subcategoryId ?? "") === subcategoryId) {
        splitCents += cents(s.amount);
      }
    }
    if (splitCents > 0) {
      out.push({
        tx: t,
        splitAmount: splitCents / 100,
        spentAmount: (isDirectBorrow ? splitCents : -splitCents * Math.sign(signed(t))) / 100,
      });
    }
  }
  const indexMap = new Map<string, number>();
  data.transactions.forEach((t, i) => indexMap.set(t.id, i));
  return out.sort((a, b) => compareTransactionsDesc(a.tx, b.tx, indexMap));
}

/** Local time with minutes (HH:mm). */
export function nowTime(d = new Date()): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function formatTxDateTime(date: string, time?: string): string {
  return time ? `${date} · ${time}` : date;
}

export function compareTransactionsDesc(
  a: Transaction,
  b: Transaction,
  indexMap?: ReadonlyMap<string, number>,
): number {
  const dateCmp = b.date.localeCompare(a.date);
  if (dateCmp !== 0) return dateCmp;

  const aTime = a.time ?? "";
  const bTime = b.time ?? "";
  if (aTime !== bTime) {
    if (aTime && bTime) return bTime.localeCompare(aTime);
    return bTime ? 1 : -1;
  }

  const aCreated = a.createdAt ?? "";
  const bCreated = b.createdAt ?? "";
  if (aCreated !== bCreated) {
    if (aCreated && bCreated) return bCreated.localeCompare(aCreated);
    return bCreated ? 1 : -1;
  }

  if (indexMap) {
    const aIdx = indexMap.get(a.id);
    const bIdx = indexMap.get(b.id);
    if (aIdx !== undefined && bIdx !== undefined && aIdx !== bIdx) {
      return bIdx - aIdx;
    }
  }

  return b.id.localeCompare(a.id);
}

export function sortTransactionsDesc(
  txs: readonly Transaction[],
  sourceOrder: readonly Transaction[] = txs,
): Transaction[] {
  const indexMap = new Map<string, number>();
  sourceOrder.forEach((t, i) => indexMap.set(t.id, i));
  return [...txs].sort((a, b) => compareTransactionsDesc(a, b, indexMap));
}

export interface LedgerFilter {
  account?: string;
  category?: string;
  tag?: string;
}

export function filterTransactions(data: FinanceData, f: LedgerFilter) {
  return sortTransactionsDesc(
    data.transactions
      .filter((t) => !f.account || transactionTouchesAccount(t, f.account))
      .filter((t) => !f.category || t.splits.some((s) => !s.isLent && s.categoryId === f.category))
      .filter((t) => !f.tag || t.tags.includes(f.tag)),
    data.transactions,
  );
}

export function allTags(data: FinanceData) {
  return [...new Set(data.transactions.flatMap((t) => t.tags))].sort();
}

export function categoryLabel(data: FinanceData, s: Split) {
  if (s.isLent) return s.borrower ? `Lent → ${s.borrower}` : "Lent";
  const c = data.categories.find((x) => x.id === s.categoryId);
  const sub = c?.subcategories.find((x) => x.id === s.subcategoryId);
  return sub ? `${c?.name} › ${sub.name}` : (c?.name ?? "—");
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCSV(data: FinanceData, txs = data.transactions) {
  const rows: (string | number)[][] = [
    [
      "Date",
      "Description",
      "Account",
      "To Account",
      "Type",
      "Total",
      "Category",
      "Subcategory",
      "Split amount",
      "Tags",
      "Debt",
      "Original Expense",
      "Direction",
      "Include in Total",
      "Borrower",
      "Comment",
    ],
  ];
  for (const t of txs) {
    for (const s of t.splits.length ? t.splits : [{ categoryId: "", amount: t.amount }]) {
      const splitObj = s as Split;
      const c = splitObj.isLent ? undefined : data.categories.find((x) => x.id === s.categoryId);
      const accountSummary = t.accountSplits?.length
        ? t.accountSplits
            .map(
              (aSplit) =>
                `${data.accounts.find((a) => a.id === aSplit.accountId)?.name ?? ""} (${aSplit.amount.toFixed(2)})`,
            )
            .join("; ")
        : (data.accounts.find((a) => a.id === t.accountId)?.name ?? "");
      rows.push([
        t.date,
        t.description,
        accountSummary,
        data.accounts.find((a) => a.id === t.toAccountId)?.name ?? "",
        t.kind,
        t.amount.toFixed(2),
        splitObj.isLent ? "Lent" : (c?.name ?? ""),
        splitObj.isLent ? "" : (c?.subcategories.find((x) => x.id === s.subcategoryId)?.name ?? ""),
        s.amount.toFixed(2),
        t.tags.join("; "),
        data.debts.find((d) => d.id === t.debtId)?.name ?? "",
        t.originalExpenseId ?? "",
        t.direction ?? "default",
        t.includeInTotal !== false ? "Yes" : "No",
        splitObj.borrower ?? t.borrower ?? "",
        t.comment ?? "",
      ]);
    }
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}

// Multiple tags share a split's cents equally; the remainder goes to the first tags.
export function tagBreakdown(
  data: FinanceData,
  categoryId: string,
  subcategoryId: string,
  txs = data.transactions,
) {
  const totals = new Map<string, number>();
  for (const t of txs) {
    if (!["expense", "refund", "reimbursement"].includes(t.kind) || !includedTransaction(data, t))
      continue;
    for (const split of t.splits) {
      if (
        split.isLent ||
        split.categoryId !== categoryId ||
        (split.subcategoryId ?? "") !== subcategoryId
      )
        continue;
      const tags = [...new Set(split.tags ?? t.tags)].sort();
      if (!tags.length) tags.push("Untagged");
      const value = cents(split.amount);
      tags.forEach((tag, i) => {
        const share = Math.floor(value / tags.length) + (i < value % tags.length ? 1 : 0);
        totals.set(tag, (totals.get(tag) ?? 0) - share * Math.sign(signed(t)));
      });
    }
  }
  return [...totals]
    .map(([name, total]) => ({ name, total: total / 100 }))
    .sort((a, b) => b.total - a.total);
}

export function validateTransfer(
  data: FinanceData,
  fromId: string,
  toId: string,
  amount: number,
  collection = false,
) {
  const from = data.accounts.find((a) => a.id === fromId);
  const to = data.accounts.find((a) => a.id === toId);
  if (!from || !to) return "Choose both accounts.";
  if (fromId === toId) return "Choose two different accounts.";
  if (!Number.isFinite(amount) || cents(amount) <= 0) return "Enter an amount greater than zero.";
  if (
    collection &&
    (from.type !== "receivable" || !["checking", "savings", "cash"].includes(to.type))
  )
    return "Choose a receivable and a bank or cash account.";
  if (from.type === "receivable" && cents(amount) > cents(accountBalance(data, fromId)))
    return "Amount exceeds the balance owed.";
  return null;
}

export function adjustStockQuantity(quantity: number, delta: number) {
  return Math.max(0, Math.round((quantity + delta) * 1000) / 1000);
}

export interface DefaultAccountTemplate {
  name: string;
  type: AccountType;
  icon: string;
}

export interface DefaultCategoryTemplate {
  name: string;
  kind: "income" | "expense";
  icon: string;
  subcategories: { name: string; icon: string }[];
}

export const DEFAULT_ACCOUNTS: DefaultAccountTemplate[] = [
  { name: "Bank 1", type: "checking", icon: "landmark" },
  { name: "Bank 2", type: "checking", icon: "landmark" },
  { name: "Bank 3", type: "checking", icon: "landmark" },
  { name: "Cash 1", type: "cash", icon: "svg-green-note" },
  { name: "Cash 2", type: "cash", icon: "svg-green-note" },
  { name: "Credit Card 1", type: "credit", icon: "svg-blue-arch-card" },
  { name: "Credit Card 2", type: "credit", icon: "svg-blue-arch-card" },
  { name: "Credit Card 3", type: "credit", icon: "svg-blue-arch-card" },
];

export const DEFAULT_CATEGORIES: DefaultCategoryTemplate[] = [
  // Income Categories & Subcategories
  {
    name: "Salary",
    kind: "income",
    icon: "briefcase",
    subcategories: [
      { name: "Monthly Salary", icon: "briefcase" },
      { name: "Bonus", icon: "coins-cat" },
      { name: "Commission", icon: "coins-cat" },
    ],
  },
  {
    name: "Business Income",
    kind: "income",
    icon: "briefcase",
    subcategories: [
      { name: "Business Revenue", icon: "briefcase" },
      { name: "Freelancing", icon: "coins-cat" },
    ],
  },
  {
    name: "Investment Income",
    kind: "income",
    icon: "coins-cat",
    subcategories: [
      { name: "Dividends", icon: "coins-cat" },
      { name: "Interest", icon: "coins-cat" },
      { name: "Capital Gains", icon: "coins-cat" },
      { name: "Rental Income", icon: "house" },
    ],
  },
  {
    name: "Other Income",
    kind: "income",
    icon: "coins-cat",
    subcategories: [
      { name: "Gifts Received", icon: "gift-box" },
      { name: "Cashback", icon: "coins-cat" },
      { name: "Refunds", icon: "receipt" },
      { name: "Tax Refund", icon: "receipt" },
    ],
  },
  // Expense Categories & Subcategories
  {
    name: "Housing",
    kind: "expense",
    icon: "house",
    subcategories: [
      { name: "Rent", icon: "house" },
      { name: "Mortgage", icon: "house" },
      { name: "Property Tax", icon: "receipt" },
      { name: "Maintenance", icon: "wrench" },
      { name: "Home Insurance", icon: "shield-cat" },
    ],
  },
  {
    name: "Food & Dining",
    kind: "expense",
    icon: "fork-knife",
    subcategories: [
      { name: "Groceries", icon: "grocery-cart" },
      { name: "Eating Out", icon: "fork-knife" },
    ],
  },
  {
    name: "Transportation",
    kind: "expense",
    icon: "car",
    subcategories: [
      { name: "Fuel", icon: "fuel-pump" },
      { name: "Public Transport", icon: "bus" },
      { name: "Taxi", icon: "car" },
      { name: "Parking", icon: "car" },
      { name: "Car Maintenance", icon: "wrench" },
      { name: "Car Insurance", icon: "shield-cat" },
    ],
  },
  {
    name: "Utilities",
    kind: "expense",
    icon: "lightning-bolt",
    subcategories: [
      { name: "Electricity", icon: "lightning-bolt" },
      { name: "Water", icon: "water-drop" },
      { name: "Gas", icon: "fuel-pump" },
      { name: "Internet", icon: "smartphone" },
      { name: "Mobile", icon: "smartphone" },
      { name: "Garbage", icon: "package" },
    ],
  },
  {
    name: "Shopping",
    kind: "expense",
    icon: "shopping-bag",
    subcategories: [
      { name: "Clothing", icon: "shirt" },
      { name: "Shoes", icon: "shopping-bag" },
      { name: "Electronics", icon: "smartphone" },
      { name: "Home Accessories", icon: "house" },
      { name: "Personal Items", icon: "shopping-bag" },
    ],
  },
  {
    name: "Healthcare",
    kind: "expense",
    icon: "medical-cross",
    subcategories: [
      { name: "Doctor", icon: "medical-cross" },
      { name: "Dentist", icon: "medical-cross" },
      { name: "Pharmacy", icon: "medical-cross" },
      { name: "Medical Insurance", icon: "shield-cat" },
    ],
  },
  {
    name: "Entertainment",
    kind: "expense",
    icon: "movie-clapper",
    subcategories: [
      { name: "Movies", icon: "movie-clapper" },
      { name: "Games", icon: "movie-clapper" },
      { name: "Concerts", icon: "music" },
      { name: "Hobbies", icon: "music" },
      { name: "Subscriptions", icon: "receipt" },
    ],
  },
  {
    name: "Education",
    kind: "expense",
    icon: "graduation-cap",
    subcategories: [
      { name: "Tuition", icon: "graduation-cap" },
      { name: "Books", icon: "book-open" },
      { name: "Courses", icon: "graduation-cap" },
      { name: "School Supplies", icon: "package" },
    ],
  },
  {
    name: "Travel",
    kind: "expense",
    icon: "airplane",
    subcategories: [
      { name: "Flights", icon: "airplane" },
      { name: "Hotels", icon: "house" },
      { name: "Accommodation", icon: "house" },
      { name: "Vacation", icon: "airplane" },
      { name: "Travel Insurance", icon: "shield-cat" },
    ],
  },
  {
    name: "Personal Care",
    kind: "expense",
    icon: "scissors-spa",
    subcategories: [
      { name: "Haircut", icon: "scissors-spa" },
      { name: "Salon", icon: "scissors-spa" },
      { name: "Cosmetics", icon: "scissors-spa" },
      { name: "Fitness", icon: "dumbbell" },
    ],
  },
  {
    name: "Family & Kids",
    kind: "expense",
    icon: "baby-stroller",
    subcategories: [
      { name: "Childcare", icon: "baby-stroller" },
      { name: "School Fees", icon: "graduation-cap" },
      { name: "Toys", icon: "gift-box" },
      { name: "Baby Supplies", icon: "baby-stroller" },
    ],
  },
  {
    name: "Insurance",
    kind: "expense",
    icon: "shield-cat",
    subcategories: [
      { name: "Life Insurance", icon: "shield-cat" },
      { name: "Health Insurance", icon: "medical-cross" },
      { name: "Auto Insurance", icon: "car" },
      { name: "Home Insurance", icon: "house" },
    ],
  },
  {
    name: "Pets",
    kind: "expense",
    icon: "paw-print",
    subcategories: [
      { name: "Pet Food", icon: "paw-print" },
      { name: "Veterinary", icon: "medical-cross" },
      { name: "Grooming", icon: "scissors-spa" },
      { name: "Pet Supplies", icon: "paw-print" },
    ],
  },
  {
    name: "Gifts & Donations",
    kind: "expense",
    icon: "gift-box",
    subcategories: [
      { name: "Birthday Gifts", icon: "gift-box" },
      { name: "Wedding Gifts", icon: "gift-box" },
      { name: "Charity", icon: "gift-box" },
      { name: "Donations", icon: "gift-box" },
    ],
  },
  {
    name: "Miscellaneous",
    kind: "expense",
    icon: "tag",
    subcategories: [
      { name: "Other Expenses", icon: "tag" },
      { name: "Unclassified Expenses", icon: "tag" },
    ],
  },
];

const DEFAULT_ACCOUNT_NAMES = new Set(DEFAULT_ACCOUNTS.map((a) => a.name.toLowerCase()));
const DEFAULT_CATEGORY_NAMES = new Set(DEFAULT_CATEGORIES.map((c) => c.name.toLowerCase()));

/** Populate pre-loaded Default accounts, categories, and subcategories if not already present. */
export function applyDefaultSetup(
  data: FinanceData,
  mode: "default" | "both" = "default",
): FinanceData {
  const accounts: Account[] = data.accounts.map((a) =>
    !a.source && DEFAULT_ACCOUNT_NAMES.has(a.name.trim().toLowerCase())
      ? { ...a, source: "default" }
      : a,
  );
  const existingAccNames = new Set(accounts.map((a) => a.name.trim().toLowerCase()));
  const addedAccounts: Account[] = [];
  for (const tpl of DEFAULT_ACCOUNTS) {
    if (!existingAccNames.has(tpl.name.toLowerCase())) {
      existingAccNames.add(tpl.name.toLowerCase());
      addedAccounts.push({
        id: uid(),
        name: tpl.name,
        type: tpl.type,
        openingBalance: 0,
        defaultMode: "expense",
        includeInTotal: true,
        icon: tpl.icon,
        source: "default",
      });
    }
  }

  const nextCategories: Category[] = data.categories.map((c) => ({
    ...c,
    ...(!c.source && DEFAULT_CATEGORY_NAMES.has(c.name.trim().toLowerCase())
      ? { source: "default" as const }
      : {}),
    subcategories: [...c.subcategories],
  }));
  const catByName = new Map(nextCategories.map((c) => [c.name.trim().toLowerCase(), c]));
  for (const tpl of DEFAULT_CATEGORIES) {
    const key = tpl.name.toLowerCase();
    const existing = catByName.get(key);
    if (!existing) {
      const created: Category = {
        id: uid(),
        name: tpl.name,
        icon: tpl.icon,
        kind: tpl.kind,
        source: "default",
        subcategories: tpl.subcategories.map((s) => ({
          id: uid(),
          name: s.name,
          icon: s.icon,
        })),
      };
      nextCategories.push(created);
      catByName.set(key, created);
    } else {
      if (!existing.kind) existing.kind = tpl.kind;
      const existingSubNames = new Set(
        existing.subcategories.map((s) => s.name.trim().toLowerCase()),
      );
      for (const s of tpl.subcategories) {
        if (!existingSubNames.has(s.name.toLowerCase())) {
          existingSubNames.add(s.name.toLowerCase());
          existing.subcategories.push({ id: uid(), name: s.name, icon: s.icon });
        }
      }
    }
  }

  return {
    ...data,
    accounts: [...accounts, ...addedAccounts],
    categories: nextCategories,
    settings: { ...data.settings, setupMode: mode },
  };
}

export function effectiveSetupMode(data: FinanceData): SetupMode {
  return data.settings.setupMode ?? "custom";
}

export function visibleAccounts(data: FinanceData): Account[] {
  const mode = effectiveSetupMode(data);
  if (mode === "default") return data.accounts.filter((a) => a.source === "default");
  if (mode === "custom") return data.accounts.filter((a) => a.source !== "default");
  return data.accounts;
}

export function visibleCategories(data: FinanceData): Category[] {
  const mode = effectiveSetupMode(data);
  if (mode === "default") return data.categories.filter((c) => c.source === "default");
  if (mode === "custom") return data.categories.filter((c) => c.source !== "default");
  return data.categories;
}

export function mergeVisibleOrder<T extends { id: string }>(all: T[], reorderedVisible: T[]): T[] {
  const visibleIds = new Set(reorderedVisible.map((item) => item.id));
  let idx = 0;
  return all.map((item) => (visibleIds.has(item.id) ? (reorderedVisible[idx++] ?? item) : item));
}

export function emptyData(): FinanceData {
  return {
    accounts: [],
    personAccounts: [],
    categories: [],
    transactions: [],
    debts: [],
    cropLimits: [],
    arhtiyaLoans: [],
    stock: [],
    purposes: [...DEFAULT_PURPOSES],
    budgets: [],
    recurring: [],
    trash: [],
    settings: { language: "en" },
  };
}

export function sampleData(): FinanceData {
  const sub = (name: string, icon?: string): Subcategory => ({
    id: uid(),
    name,
    ...(icon ? { icon } : {}),
  });
  const food = {
    id: uid(),
    name: "Food",
    icon: "fork-knife",
    subcategories: [sub("Groceries", "grocery-cart"), sub("Dining Out", "fork-knife")],
  };
  const home = {
    id: uid(),
    name: "Housing",
    icon: "house",
    subcategories: [sub("Rent", "house"), sub("Utilities", "lightning-bolt")],
  };
  const trans = {
    id: uid(),
    name: "Transport",
    icon: "car",
    subcategories: [sub("Fuel", "fuel-pump"), sub("Transit", "bus")],
  };
  const income = {
    id: uid(),
    name: "Income",
    icon: "coins",
    subcategories: [sub("Salary", "briefcase"), sub("Side work", "coins")],
  };
  const debtCat = {
    id: uid(),
    name: "Debt Payments",
    icon: "shield",
    subcategories: [sub("Loan", "shield"), sub("Credit card", "credit-card")],
  };
  const checking: Account = {
    id: uid(),
    name: "Everyday Checking",
    type: "checking",
    openingBalance: 2400,
  };
  const savings: Account = {
    id: uid(),
    name: "Rainy Day Savings",
    type: "savings",
    openingBalance: 8200,
  };
  const card: Account = { id: uid(), name: "Rewards Card", type: "credit", openingBalance: -640 };
  const cash: Account = { id: uid(), name: "Wallet", type: "cash", openingBalance: 120 };
  const car: Debt = {
    id: uid(),
    name: "Car loan",
    lender: "Northside Credit Union",
    principal: 18000,
    interestRate: 6.4,
    minimumPayment: 345,
    startingBalance: 11250,
  };
  const d = new Date();
  const day = (n: number) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toISOString().slice(0, 10);
  const s = (c: Category, i: number | null, amount: number): Split =>
    i === null || !c.subcategories[i]
      ? { categoryId: c.id, amount }
      : { categoryId: c.id, subcategoryId: c.subcategories[i]?.id ?? "", amount };
  const tx = (
    accountId: string,
    n: number,
    description: string,
    kind: TxKind,
    amount: number,
    splits: Split[],
    tags: string[] = [],
    debtId?: string,
  ): Transaction => ({
    id: uid(),
    accountId,
    date: day(n),
    description,
    kind,
    amount,
    splits,
    tags,
    ...(debtId ? { debtId } : {}),
  });
  return {
    accounts: [checking, savings, card, cash],
    personAccounts: [],
    categories: [food, home, trans, income, debtCat],
    debts: [car],
    cropLimits: [],
    arhtiyaLoans: [],
    stock: [],
    budgets: [{ categoryId: food.id, amount: 400 }],
    recurring: [],
    trash: [],
    settings: { language: "en" },
    purposes: [...DEFAULT_PURPOSES],
    transactions: [
      tx(checking.id, 1, "Paycheck", "income", 3100, [s(income, 0, 3100)]),
      tx(checking.id, 2, "Rent — December", "expense", 1450, [s(home, 0, 1450)]),
      tx(
        card.id,
        3,
        "Market Hall run",
        "expense",
        132.4,
        [s(food, 0, 98.4), s(home, 1, 34)],
        ["household"],
      ),
      tx(card.id, 5, "Dinner with Sam", "expense", 64.2, [s(food, 1, 64.2)], ["social"]),
      tx(cash.id, 6, "Bus pass", "expense", 45, [s(trans, 1, 45)]),
      tx(checking.id, 7, "Car loan payment", "expense", 345, [s(debtCat, 0, 345)], [], car.id),
      tx(card.id, 9, "Gas station", "expense", 52.75, [s(trans, 0, 52.75)], ["roadtrip"]),
      tx(checking.id, 12, "Electric bill", "expense", 88.3, [s(home, 1, 88.3)]),
      tx(checking.id, 14, "Logo design gig", "income", 400, [s(income, 1, 400)], ["freelance"]),
    ],
  };
}

const COLLECTIONS = ["accounts", "categories", "transactions", "debts", "stock"] as const;
const FILLED = [
  ...COLLECTIONS,
  "cropLimits",
  "arhtiyaLoans",
  "personAccounts",
  "purposes",
  "budgets",
  "recurring",
  "trash",
] as const;

/** Upgrade any saved/backup object to the current shape without dropping anything. */
export function normalizeData(raw: unknown): FinanceData {
  if (!raw || typeof raw !== "object" || Array.isArray(raw))
    throw new Error("Not a Ledgerly backup.");
  const src = raw as Record<string, unknown>;
  const out: Record<string, unknown> = { ...emptyData(), ...src };
  const base = emptyData() as unknown as Record<string, unknown>;
  for (const k of FILLED) out[k] = Array.isArray(src[k]) ? src[k] : base[k];
  const st = src["settings"];
  const settings: AppSettings = {
    ...(base["settings"] as AppSettings),
    ...(st && typeof st === "object" && !Array.isArray(st) ? (st as Partial<AppSettings>) : {}),
  };
  out["settings"] = settings;
  out["cropLimits"] = (out["cropLimits"] as CropLimit[]).map((c) => {
    const sanctioned = Math.max(0, c.sanctionedLimit ?? c.principalLimit);
    const cycleNumber = c.cycleNumber ?? 1;
    let walkedCycle = 1;
    const payments = Array.isArray(c.payments)
      ? c.payments.map((p) => {
          const pCycle = p.cycleNumber ?? Math.min(walkedCycle, cycleNumber);
          if (p.cycleNumber === undefined && p.type === "settle" && p.nextInterestStartDate) {
            walkedCycle = Math.min(cycleNumber, walkedCycle + 1);
          }
          return { ...p, cycleNumber: pCycle };
        })
      : [];
    const usedPrincipal =
      c.usedPrincipal !== undefined
        ? Math.min(sanctioned, Math.max(0, c.usedPrincipal))
        : c.status === "settled"
          ? 0
          : Math.min(sanctioned, Math.max(0, c.principalLimit));
    const currentCycleSettledCents = payments
      .filter((p) => p.type === "settle" && (p.cycleNumber ?? 1) === cycleNumber)
      .reduce((s, p) => s + cents(p.principalPaid), 0);
    const currentCycleTransferCents = payments
      .filter((p) => p.type === "transfer" && (p.cycleNumber ?? 1) === cycleNumber)
      .reduce((s, p) => s + cents(p.principalPaid), 0);
    const hasLegacyOpening =
      c.usedPrincipal === undefined &&
      (usedPrincipal > 0 || currentCycleSettledCents > 0) &&
      currentCycleTransferCents === 0;
    const legacyOpeningUsed =
      c.legacyOpeningUsed !== undefined
        ? c.legacyOpeningUsed
        : hasLegacyOpening
          ? Math.min(
              sanctioned,
              Math.max(0, (cents(usedPrincipal) + currentCycleSettledCents) / 100),
            )
          : 0;
    const revolvingYears =
      c.revolvingYears !== undefined && Number.isFinite(c.revolvingYears) && c.revolvingYears > 0
        ? c.revolvingYears
        : DEFAULT_CROP_REVOLVING_YEARS;
    const expiryDate =
      c.expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(c.expiryDate)
        ? c.expiryDate
        : c.startDate && /^\d{4}-\d{2}-\d{2}$/.test(c.startDate)
          ? addYearsYmd(c.startDate, revolvingYears)
          : undefined;
    return {
      ...c,
      sanctionedLimit: sanctioned,
      revolvingYears,
      ...(expiryDate ? { expiryDate } : {}),
      includeInTotal: false,
      cycleNumber,
      usedPrincipal,
      principalLimit: usedPrincipal,
      ...(legacyOpeningUsed > 0 ? { legacyOpeningUsed } : {}),
      payments,
    };
  });
  out["arhtiyaLoans"] = (out["arhtiyaLoans"] as ArhtiyaLoan[]).map((al) => ({
    ...al,
    payments: Array.isArray(al.payments) ? al.payments : [],
  }));
  // Backfill `source: "default"` on untagged default items saved before 3-way setupMode existed.
  if (settings.setupMode === "default" || settings.setupMode === "both") {
    out["accounts"] = (out["accounts"] as Account[]).map((a) =>
      !a.source && DEFAULT_ACCOUNT_NAMES.has((a.name ?? "").trim().toLowerCase())
        ? { ...a, source: "default" }
        : a,
    );
    out["categories"] = (out["categories"] as Category[]).map((c) =>
      !c.source && DEFAULT_CATEGORY_NAMES.has((c.name ?? "").trim().toLowerCase())
        ? { ...c, source: "default" }
        : c,
    );
  }
  return out as unknown as FinanceData;
}

export function isBackupLike(raw: unknown): boolean {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const src = raw as Record<string, unknown>;
  return COLLECTIONS.some((k) => Array.isArray(src[k]));
}

// ---------- Borrowed money (payables) ----------
/** What you still owe on a payable account (positive). */
export const payableOwed = (data: FinanceData, accountId: string) =>
  Math.max(0, -accountBalance(data, accountId));

/** Paybacks are transfers into the payable account. */
export const paybacks = (data: FinanceData, accountId: string) =>
  sortTransactionsDesc(
    data.transactions.filter((t) => t.kind === "transfer" && t.toAccountId === accountId),
    data.transactions,
  );

export function validatePayback(
  data: FinanceData,
  payableId: string,
  fromId: string,
  amount: number,
) {
  const err = validateTransfer(data, fromId, payableId, amount);
  if (err) return err;
  if (cents(amount) > cents(payableOwed(data, payableId))) return "Amount exceeds what you owe.";
  return null;
}

// ---------- Budgets ----------
export function budgetProgress(data: FinanceData, monthKey: string) {
  const spent = new Map(
    spendingBreakdown(
      data,
      data.transactions.filter((t) => t.date.startsWith(monthKey)),
    ).map((b) => [b.categoryId, b.total]),
  );
  return data.budgets.map((b) => {
    const used = spent.get(b.categoryId) ?? 0;
    return {
      categoryId: b.categoryId,
      name: data.categories.find((c) => c.id === b.categoryId)?.name ?? "Deleted category",
      budget: b.amount,
      ...(b.note ? { note: b.note } : {}),
      spent: used,
      left: (cents(b.amount) - cents(used)) / 100,
      pct: b.amount > 0 ? Math.round((used / b.amount) * 100) : 0,
    };
  });
}

// ---------- Dates ----------
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const parse = (s: string) => new Date(`${s}T00:00:00Z`);
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
/** Same day next month, clamped to month end (Jan 31 → Feb 28). `anchor` keeps the original day. */
export function addMonth(date: string, anchor = parse(date).getUTCDate()) {
  const d = parse(date);
  const y = d.getUTCFullYear() + (d.getUTCMonth() === 11 ? 1 : 0);
  const m = (d.getUTCMonth() + 1) % 12;
  return ymd(new Date(Date.UTC(y, m, Math.min(anchor, daysIn(y, m)))));
}
export function addDaysYmd(date: string, days: number): string {
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + days);
  return ymd(d);
}
export function advance(date: string, f: Frequency, anchor?: number) {
  if (f === "monthly") return addMonth(date, anchor);
  const d = parse(date);
  d.setUTCDate(d.getUTCDate() + 7);
  return ymd(d);
}

// ---------- Recurring ----------
/** Create every scheduled entry due on or before `today` and move rules forward. */
export function applyRecurring(data: FinanceData, today: string): FinanceData {
  if (!data.recurring.length) return data;
  const created: Transaction[] = [];
  let changed = false;
  const now = new Date();
  const createdAt = now.toISOString();
  const time = nowTime(now);
  const recurring = data.recurring.map((r) => {
    let next = r.nextDate;
    const anchor = Number(r.nextDate.slice(8, 10));
    for (let i = 0; next <= today && i < 500; i++) {
      created.push({ ...r.template, id: uid(), date: next, time, recurringId: r.id, createdAt });
      next = advance(next, r.frequency, anchor);
    }
    if (next === r.nextDate) return r;
    changed = true;
    return { ...r, nextDate: next };
  });
  return changed ? { ...data, recurring, transactions: [...data.transactions, ...created] } : data;
}

// ---------- Payment reminders ----------
/** Next date (on or after today) that falls on the account's due day. */
export function nextDueDate(dueDay: number, today: string) {
  const d = parse(today);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const thisMonth = ymd(new Date(Date.UTC(y, m, Math.min(dueDay, daysIn(y, m)))));
  return thisMonth >= today ? thisMonth : addMonth(thisMonth, dueDay);
}
export const daysBetween = (a: string, b: string) =>
  Math.round((parse(b).getTime() - parse(a).getTime()) / 86400000);

export interface StatementPeriodRange {
  id: string;
  startDate: string;
  endDate: string;
}

export interface StatementCycle {
  id: string;
  startDate: string;
  endDate: string;
  transactions: Transaction[];
  periodNet: number;
  startingBalance: number;
  endingBalance: number;
  statementOwed: number;
  paidTowardStatement: number;
  remainingStatementBalance: number;
  paymentStatus: "none" | "unpaid" | "partial" | "paid";
}

function clampedMonthDate(year: number, month0: number, day: number): string {
  const norm = new Date(Date.UTC(year, month0, 1));
  const y = norm.getUTCFullYear();
  const m = norm.getUTCMonth();
  const clamped = Math.min(Math.max(1, Math.trunc(day)), daysIn(y, m));
  return ymd(new Date(Date.UTC(y, m, clamped)));
}

/** Returns the monthly statement cycle (startDate..endDate) containing `dateStr` for a configured closing day (1–31). */
export function statementPeriodForDate(
  statementDay: number,
  dateStr: string,
): StatementPeriodRange {
  const d = parse(dateStr);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const thisClose = clampedMonthDate(y, m, statementDay);
  if (dateStr <= thisClose) {
    const prevClose = clampedMonthDate(y, m - 1, statementDay);
    return {
      id: thisClose,
      startDate: addDaysYmd(prevClose, 1),
      endDate: thisClose,
    };
  }
  const nextClose = clampedMonthDate(y, m + 1, statementDay);
  return {
    id: nextClose,
    startDate: addDaysYmd(thisClose, 1),
    endDate: nextClose,
  };
}

/** Groups an account's transactions into newest-first monthly statement cycles when `account.statementDay` is set. */
export function accountStatementCycles(
  data: FinanceData,
  accountId: string,
  excludeTxId?: string,
): StatementCycle[] {
  const acc = data.accounts.find((a) => a.id === accountId);
  if (!acc || !acc.statementDay || acc.statementDay < 1) return [];
  const statementDay = acc.statementDay;
  const allAccTxs = data.transactions.filter((tx) => transactionTouchesAccount(tx, accountId));
  if (allAccTxs.length === 0) return [];
  const sortedDesc = sortTransactionsDesc(allAccTxs, data.transactions);
  const balances = runningBalances(data, accountId);

  const buckets = new Map<string, { range: StatementPeriodRange; txs: Transaction[] }>();
  for (const tx of sortedDesc) {
    const range = statementPeriodForDate(statementDay, tx.date);
    const existing = buckets.get(range.id);
    if (existing) existing.txs.push(tx);
    else buckets.set(range.id, { range, txs: [tx] });
  }

  return [...buckets.values()]
    .sort((a, b) => b.range.endDate.localeCompare(a.range.endDate))
    .map(({ range, txs }) => {
      const periodNetCents = txs.reduce((s, tx) => s + cents(accountEffect(tx, accountId)), 0);
      const endingBalance = balances.get(txs[0]!.id) ?? acc.openingBalance;
      const startingBalance = (cents(endingBalance) - periodNetCents) / 100;

      const nonPaymentNetCents = txs
        .filter((tx) => !(tx.kind === "transfer" && tx.toAccountId === accountId))
        .reduce((s, tx) => s + cents(accountEffect(tx, accountId)), 0);
      const statementOwedCents = acc.type === "credit" ? Math.max(0, -nonPaymentNetCents) : 0;

      const paidTowardCents =
        acc.type === "credit"
          ? allAccTxs
              .filter(
                (tx) =>
                  tx.id !== excludeTxId &&
                  tx.statementPeriodId === range.id &&
                  accountEffect(tx, accountId) > 0,
              )
              .reduce((s, tx) => s + cents(accountEffect(tx, accountId)), 0)
          : 0;

      const remainingCents = Math.max(0, statementOwedCents - paidTowardCents);
      const paymentStatus: StatementCycle["paymentStatus"] =
        acc.type !== "credit" || statementOwedCents === 0
          ? "none"
          : remainingCents === 0
            ? "paid"
            : paidTowardCents > 0
              ? "partial"
              : "unpaid";

      return {
        id: range.id,
        startDate: range.startDate,
        endDate: range.endDate,
        transactions: txs,
        periodNet: periodNetCents / 100,
        startingBalance,
        endingBalance,
        statementOwed: statementOwedCents / 100,
        paidTowardStatement: paidTowardCents / 100,
        remainingStatementBalance: remainingCents / 100,
        paymentStatus,
      };
    });
}

/** Resolves a human-readable statement period range (`YYYY-MM-DD – YYYY-MM-DD`) for a statement-linked transaction. */
export function statementPeriodLabelForTx(data: FinanceData, tx: Transaction): string | null {
  if (!tx.statementPeriodId) return null;
  const targetAcc = tx.toAccountId
    ? data.accounts.find((a) => a.id === tx.toAccountId)
    : data.accounts.find((a) => a.id === tx.accountId);
  if (targetAcc?.statementDay) {
    const r = statementPeriodForDate(targetAcc.statementDay, tx.statementPeriodId);
    return `${r.startDate} – ${r.endDate}`;
  }
  return tx.statementPeriodId;
}

const icsText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
export function icsReminder(account: Account, today: string, stamp = new Date()) {
  const day = account.dueDay ?? 1;
  const start = nextDueDate(day, today).replace(/-/g, "");
  const dt = stamp.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Ledgerly//Payment reminder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:ledgerly-${account.id}@ledgerly`,
    `DTSTAMP:${dt}`,
    `DTSTART;VALUE=DATE:${start}`,
    `RRULE:FREQ=MONTHLY;BYMONTHDAY=${day > 28 ? -1 : day}`,
    `SUMMARY:${icsText(`Payment due: ${account.name}`)}`,
    `DESCRIPTION:${icsText("Reminder from Ledgerly")}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(`${account.name} payment is due`)}`,
    "TRIGGER:-P1D",
    "END:VALARM",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${icsText(`${account.name} payment is due today`)}`,
    "TRIGGER:PT9H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

// ---------- Charts ----------
export function monthlyIncomeExpense(data: FinanceData, today: string, months = 6) {
  const out: { month: string; label: string; income: number; expenses: number }[] = [];
  const d = parse(today);
  for (let i = months - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    const key = ymd(m).slice(0, 7);
    const txs = data.transactions.filter((t) => t.date.startsWith(key));
    out.push({
      month: key,
      label: m.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      income: incomeTotal(data, txs),
      expenses: spendingBreakdown(data, txs).reduce((s, b) => s + cents(b.total), 0) / 100,
    });
  }
  return out;
}

/** Amount already returned against one split line (matched by category + subcategory). */
export function returnedOnSplit(data: FinanceData, expense: Transaction, index: number) {
  const s = expense.splits[index];
  if (!s || s.isLent) return 0;
  let c = 0;
  for (const t of data.transactions)
    if ((t.kind === "refund" || t.kind === "reimbursement") && t.originalExpenseId === expense.id)
      for (const r of t.splits)
        if (
          !r.isLent &&
          r.categoryId === s.categoryId &&
          (r.subcategoryId ?? "") === (s.subcategoryId ?? "")
        )
          c += cents(r.amount);
  return c / 100;
}

/** Return only against one split line of the expense. */
export function returnOneSplit(expense: Transaction, index: number, amount: number): Split[] {
  const s = expense.splits[index];
  if (!s || s.isLent) return [];
  return [
    {
      categoryId: s.categoryId,
      ...(s.subcategoryId ? { subcategoryId: s.subcategoryId } : {}),
      amount: cents(amount) / 100,
    },
  ];
}

// ---------- Total balance (cash on hand) ----------
/** Loans and borrowed-money accounts don't reduce the cash you hold. */
export const isLongTermDebt = (a: Account) => a.type === "loan" || a.type === "payable";

export const cropLimitSanctionedLimit = (
  limit: Pick<CropLimit, "principalLimit" | "sanctionedLimit">,
) => Math.max(0, limit.sanctionedLimit ?? limit.principalLimit);

export const cropLimitUsedPrincipal = (
  limit: Pick<CropLimit, "status" | "principalLimit" | "usedPrincipal" | "sanctionedLimit">,
) => {
  const sanctioned = cropLimitSanctionedLimit(limit);
  const rawUsed =
    limit.usedPrincipal !== undefined
      ? limit.usedPrincipal
      : limit.status === "settled"
        ? 0
        : limit.principalLimit;
  return Math.min(sanctioned, Math.max(0, rawUsed));
};

export const cropLimitAvailableLimit = (
  limit: Pick<CropLimit, "status" | "principalLimit" | "usedPrincipal" | "sanctionedLimit">,
) =>
  Math.max(0, cents(cropLimitSanctionedLimit(limit)) - cents(cropLimitUsedPrincipal(limit))) / 100;

export const cropLimitActiveBalance = (
  limit: Pick<CropLimit, "status" | "principalLimit" | "usedPrincipal" | "sanctionedLimit">,
) => cropLimitUsedPrincipal(limit);

export function cropLimitIncludedTotal(_data: FinanceData) {
  // Crop Limit / Revolving Credit balances are tracked separately and never added to Total Cash/Balance.
  return 0;
}

/** Sum of included non-debt account balances: drops when you lend or pay back, rises when you collect or borrow. */
export function totalBalance(data: FinanceData) {
  const accountsCents = data.accounts
    .filter((a) => a.includeInTotal !== false && !isLongTermDebt(a))
    .reduce((s, a) => s + cents(accountBalance(data, a.id, true)), 0);
  return (accountsCents + cents(cropLimitIncludedTotal(data))) / 100;
}

/** Account balance right after each of its transactions (oldest first by date, then entry order). */
export function runningBalances(data: FinanceData, accountId: string) {
  const acc = data.accounts.find((a) => a.id === accountId);
  const out = new Map<string, number>();
  let bal = cents(acc?.openingBalance ?? 0);
  const indexMap = new Map<string, number>();
  data.transactions.forEach((t, i) => indexMap.set(t.id, i));
  data.transactions
    .filter((t) => transactionTouchesAccount(t, accountId))
    .sort((a, b) => compareTransactionsDesc(b, a, indexMap))
    .forEach((t) => {
      bal += cents(accountEffect(t, accountId));
      out.set(t.id, bal / 100);
    });
  return out;
}

// ---------- Ordering ----------
export function moveItem<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const j = index + dir;
  if (index < 0 || j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[index], next[j]] = [next[j] as T, next[index] as T];
  return next;
}

// ---------- Trash ----------
const TRASH_ARRAY_KEY: Partial<
  Record<
    TrashType,
    | "transactions"
    | "accounts"
    | "categories"
    | "debts"
    | "cropLimits"
    | "arhtiyaLoans"
    | "stock"
    | "recurring"
  >
> = {
  transaction: "transactions",
  account: "accounts",
  category: "categories",
  debt: "debts",
  cropLimit: "cropLimits",
  arhtiyaLoan: "arhtiyaLoans",
  stock: "stock",
  recurring: "recurring",
};

export function moveToTrash(
  data: FinanceData,
  type: TrashType,
  id: string,
  now = new Date(),
): FinanceData {
  const deletedAt = now.toISOString();
  if (type === "subcategory") {
    let found: TrashedSubcategory | null = null;
    const categories = data.categories.map((c) => {
      const sub = c.subcategories.find((s) => s.id === id);
      if (!sub) return c;
      found = {
        id: sub.id,
        name: sub.name,
        ...(sub.icon ? { icon: sub.icon } : {}),
        categoryId: c.id,
        categoryName: c.name,
      };
      return { ...c, subcategories: c.subcategories.filter((s) => s.id !== id) };
    });
    if (!found) return data;
    return {
      ...data,
      categories,
      trash: [...data.trash, { id: uid(), type, deletedAt, item: found }],
    };
  }
  if (type === "budget") {
    const b = data.budgets.find((x) => x.categoryId === id);
    if (!b) return data;
    const catName = data.categories.find((c) => c.id === b.categoryId)?.name;
    const entry: TrashedBudget = { ...b, id: b.categoryId, ...(catName ? { name: catName } : {}) };
    return {
      ...data,
      budgets: data.budgets.filter((x) => x.categoryId !== id),
      trash: [...data.trash, { id: uid(), type, deletedAt, item: entry }],
    };
  }
  if (type === "purpose") {
    if (!data.purposes.includes(id)) return data;
    const entry: TrashedPurpose = { id, name: id };
    return {
      ...data,
      purposes: data.purposes.filter((x) => x !== id),
      trash: [...data.trash, { id: uid(), type, deletedAt, item: entry }],
    };
  }
  const key = TRASH_ARRAY_KEY[type];
  if (!key) return data;
  const list = data[key] as { id: string }[];
  const item = list.find((x) => x.id === id);
  if (!item) return data;
  if (type === "transaction") {
    const tx = data.transactions.find((t) => t.id === id);
    if (!tx) return data;

    // 1. Two-way synced delete for Crop Limit payment/transfer transactions
    const cropLimit = (data.cropLimits ?? []).find(
      (c) =>
        (tx.cropLimitId && c.id === tx.cropLimitId) ||
        c.payments.some(
          (p) =>
            p.transactionId === tx.id || (tx.cropLimitPaymentId && p.id === tx.cropLimitPaymentId),
        ),
    );
    if (cropLimit) {
      const cropPayment = cropLimit.payments.find(
        (p) =>
          (tx.cropLimitPaymentId && p.id === tx.cropLimitPaymentId) || p.transactionId === tx.id,
      );
      if (cropPayment) {
        if (!canDeleteCropLimitPayment(cropLimit, cropPayment.id)) return data;
        return deleteCropLimitPayment(data, cropLimit.id, cropPayment.id);
      }
    }

    // 2. Two-way synced delete for Merchant / Arhtiya Loan repayment & disbursement transactions
    const arhtiyaLoan = (data.arhtiyaLoans ?? []).find(
      (l) =>
        (tx.arhtiyaLoanId && l.id === tx.arhtiyaLoanId) ||
        l.disbursementTxId === tx.id ||
        l.payments.some(
          (p) => p.transactionId === tx.id || (tx.arhtiyaPaymentId && p.id === tx.arhtiyaPaymentId),
        ),
    );
    if (arhtiyaLoan) {
      const arhtiyaPayment = arhtiyaLoan.payments.find(
        (p) => (tx.arhtiyaPaymentId && p.id === tx.arhtiyaPaymentId) || p.transactionId === tx.id,
      );
      if (arhtiyaPayment) {
        return deleteArhtiyaPayment(data, arhtiyaLoan.id, arhtiyaPayment.id);
      }
      if (arhtiyaLoan.disbursementTxId === tx.id) {
        if (arhtiyaLoan.payments.length === 0) {
          return deleteArhtiyaLoan(data, arhtiyaLoan.id);
        }
        return {
          ...data,
          transactions: data.transactions.filter((t) => t.id !== tx.id),
          arhtiyaLoans: (data.arhtiyaLoans ?? []).map((l) => {
            if (l.id !== arhtiyaLoan.id) return l;
            const { disbursementTxId: _dtx, ...rest } = l;
            return { ...rest, depositPrincipal: false };
          }),
          trash: [...data.trash, { id: uid(), type, deletedAt, item: tx }],
        };
      }
    }

    // 3. Two-way synced delete for Standard Loan disbursement transactions
    const stdDebt = data.debts.find(
      (d) =>
        (tx.loanDisbursementDebtId && d.id === tx.loanDisbursementDebtId) ||
        d.disbursementTxId === tx.id,
    );
    if (stdDebt) {
      return {
        ...data,
        transactions: data.transactions.filter((t) => t.id !== tx.id),
        debts: data.debts.filter((d) => d.id !== stdDebt.id),
        trash: [
          ...data.trash,
          { id: uid(), type: "debt", deletedAt, item: stdDebt },
          { id: uid(), type: "transaction", deletedAt, item: tx },
        ],
      };
    }
  }

  let nextTransactions = data.transactions;
  if (type === "cropLimit") {
    const cl = item as CropLimit;
    const linkedTxIds = new Set(
      (cl.payments ?? []).map((p) => p.transactionId).filter((x): x is string => Boolean(x)),
    );
    const linkedPaymentIds = new Set((cl.payments ?? []).map((p) => p.id));
    nextTransactions = data.transactions.filter(
      (t) =>
        t.cropLimitId !== cl.id &&
        !linkedTxIds.has(t.id) &&
        !(t.cropLimitPaymentId && linkedPaymentIds.has(t.cropLimitPaymentId)),
    );
  }
  if (type === "debt") {
    const d = item as Debt;
    nextTransactions = data.transactions.filter(
      (t) => t.id !== d.disbursementTxId && t.loanDisbursementDebtId !== d.id,
    );
  }
  return {
    ...data,
    transactions: nextTransactions,
    [key]: list.filter((x) => x.id !== id),
    trash: [...data.trash, { id: uid(), type, deletedAt, item: item as TrashItem["item"] }],
  } as FinanceData;
}

/** Route every active record into the Trashbin instead of permanently erasing outside Trash. */
export function moveAllToTrash(data: FinanceData, now = new Date()): FinanceData {
  let next = data;
  for (const t of data.transactions) next = moveToTrash(next, "transaction", t.id, now);
  for (const b of data.budgets) next = moveToTrash(next, "budget", b.categoryId, now);
  for (const r of data.recurring) next = moveToTrash(next, "recurring", r.id, now);
  for (const d of data.debts) next = moveToTrash(next, "debt", d.id, now);
  for (const cl of data.cropLimits ?? []) next = moveToTrash(next, "cropLimit", cl.id, now);
  for (const al of data.arhtiyaLoans ?? []) next = moveToTrash(next, "arhtiyaLoan", al.id, now);
  for (const s of data.stock) next = moveToTrash(next, "stock", s.id, now);
  for (const c of data.categories) next = moveToTrash(next, "category", c.id, now);
  for (const a of data.accounts) next = moveToTrash(next, "account", a.id, now);
  return next;
}

export function previewBulkDeleteAccounts(data: FinanceData, ids: string[]) {
  const uniqueIds = new Set(ids);
  const selected = data.accounts.filter((a) => uniqueIds.has(a.id));
  const blocked = selected.filter((a) =>
    data.transactions.some((t) => transactionTouchesAccount(t, a.id)),
  );
  const blockedSet = new Set(blocked.map((a) => a.id));
  const eligible = selected.filter((a) => !blockedSet.has(a.id));
  const eligibleSet = new Set(eligible.map((a) => a.id));
  const linkedRecurringIds = data.recurring
    .filter(
      (r) =>
        eligibleSet.has(r.template.accountId) ||
        (r.template.toAccountId ? eligibleSet.has(r.template.toAccountId) : false) ||
        (r.template.accountSplits?.some((s) => eligibleSet.has(s.accountId)) ?? false),
    )
    .map((r) => r.id);
  return { eligible, blocked, linkedRecurringIds };
}

export function bulkDeleteAccounts(data: FinanceData, ids: string[], now = new Date()) {
  const { eligible, blocked, linkedRecurringIds } = previewBulkDeleteAccounts(data, ids);
  let next = data;
  for (const rId of linkedRecurringIds) next = moveToTrash(next, "recurring", rId, now);
  for (const a of eligible) next = moveToTrash(next, "account", a.id, now);
  return {
    data: next,
    deletedIds: eligible.map((a) => a.id),
    skippedIds: blocked.map((a) => a.id),
    trashedRecurringCount: linkedRecurringIds.length,
  };
}

export function previewBulkDeleteCategories(data: FinanceData, ids: string[]) {
  const uniqueIds = new Set(ids);
  const selected = data.categories.filter((c) => uniqueIds.has(c.id));
  const blocked = selected.filter((c) =>
    data.transactions.some((tx) => tx.splits.some((s) => s.categoryId === c.id)),
  );
  const blockedSet = new Set(blocked.map((c) => c.id));
  const eligible = selected.filter((c) => !blockedSet.has(c.id));
  const eligibleSet = new Set(eligible.map((c) => c.id));
  const linkedBudgetCategoryIds = data.budgets
    .filter((b) => eligibleSet.has(b.categoryId))
    .map((b) => b.categoryId);
  const linkedRecurringIds = data.recurring
    .filter((r) => r.template.splits.some((s) => eligibleSet.has(s.categoryId)))
    .map((r) => r.id);
  return { eligible, blocked, linkedBudgetCategoryIds, linkedRecurringIds };
}

export function bulkDeleteCategories(data: FinanceData, ids: string[], now = new Date()) {
  const { eligible, blocked, linkedBudgetCategoryIds, linkedRecurringIds } =
    previewBulkDeleteCategories(data, ids);
  let next = data;
  // Trash budgets before categories so the trashed budget preserves its category name.
  for (const catId of linkedBudgetCategoryIds) next = moveToTrash(next, "budget", catId, now);
  for (const rId of linkedRecurringIds) next = moveToTrash(next, "recurring", rId, now);
  for (const c of eligible) next = moveToTrash(next, "category", c.id, now);
  return {
    data: next,
    deletedIds: eligible.map((c) => c.id),
    skippedIds: blocked.map((c) => c.id),
    trashedBudgetCount: linkedBudgetCategoryIds.length,
    trashedRecurringCount: linkedRecurringIds.length,
  };
}

export function previewBulkDeleteTransactions(data: FinanceData, ids: string[]) {
  const uniqueIds = new Set(ids);
  const selected = data.transactions.filter((t) => uniqueIds.has(t.id));
  const selectedSet = new Set(selected.map((t) => t.id));
  const selectedLentIds = new Set<string>();
  for (const tx of selected) {
    if (tx.kind === "lent") selectedLentIds.add(tx.id);
    tx.splits.forEach((s, idx) => {
      if (s.isLent) selectedLentIds.add(splitLentId(tx.id, idx, s));
    });
  }
  const linkedUnselectedCount = data.transactions.filter(
    (other) =>
      !selectedSet.has(other.id) &&
      ((other.originalExpenseId && selectedSet.has(other.originalExpenseId)) ||
        (other.originalTransactionId && selectedSet.has(other.originalTransactionId)) ||
        (other.kind === "collection" && !!other.lentId && selectedLentIds.has(other.lentId))),
  ).length;
  const transferCount = selected.filter((t) => t.kind === "transfer").length;
  const debtLinkedCount = selected.filter((t) => !!t.debtId).length;
  return { selected, linkedUnselectedCount, transferCount, debtLinkedCount };
}

export function bulkDeleteTransactions(data: FinanceData, ids: string[], now = new Date()) {
  const uniqueIds = new Set(ids);
  const existingIds = data.transactions.filter((t) => uniqueIds.has(t.id)).map((t) => t.id);
  let next = data;
  for (const id of existingIds) next = moveToTrash(next, "transaction", id, now);
  return { data: next, deletedIds: existingIds };
}

export function restoreFromTrash(data: FinanceData, trashId: string): FinanceData {
  const t = data.trash.find((x) => x.id === trashId);
  if (!t) return data;
  const restTrash = data.trash.filter((x) => x.id !== trashId);
  if (t.type === "subcategory") {
    const sub = t.item as TrashedSubcategory;
    const hasParent = data.categories.some((c) => c.id === sub.categoryId);
    const restoredSub: Subcategory = {
      id: sub.id,
      name: sub.name,
      ...(sub.icon ? { icon: sub.icon } : {}),
    };
    const categories = hasParent
      ? data.categories.map((c) =>
          c.id === sub.categoryId && !c.subcategories.some((s) => s.id === sub.id)
            ? { ...c, subcategories: [...c.subcategories, restoredSub] }
            : c,
        )
      : [
          ...data.categories,
          {
            id: sub.categoryId,
            name: sub.categoryName || "Restored Category",
            subcategories: [restoredSub],
          },
        ];
    return { ...data, categories, trash: restTrash };
  }
  if (t.type === "budget") {
    const b = t.item as TrashedBudget;
    const budgets = data.budgets.some((x) => x.categoryId === b.categoryId)
      ? data.budgets
      : [...data.budgets, { categoryId: b.categoryId, amount: b.amount }];
    return { ...data, budgets, trash: restTrash };
  }
  if (t.type === "purpose") {
    const p = t.item as TrashedPurpose;
    const purposes = data.purposes.includes(p.name) ? data.purposes : [...data.purposes, p.name];
    return { ...data, purposes, trash: restTrash };
  }
  const key = TRASH_ARRAY_KEY[t.type];
  if (!key) return data;
  const list = data[key] as { id: string }[];
  return {
    ...data,
    [key]: list.some((x) => x.id === (t.item as { id: string }).id) ? list : [...list, t.item],
    trash: restTrash,
  } as FinanceData;
}
export const deleteForever = (data: FinanceData, trashId: string): FinanceData => ({
  ...data,
  trash: data.trash.filter((x) => x.id !== trashId),
});
export const trashDaysLeft = (t: TrashItem, now = new Date()) =>
  Math.max(0, TRASH_DAYS - Math.floor((now.getTime() - Date.parse(t.deletedAt)) / 86400000));
/** Permanently remove trash older than TRASH_DAYS. */
export function purgeTrash(data: FinanceData, now = new Date()) {
  const keep = data.trash.filter(
    (t) => now.getTime() - Date.parse(t.deletedAt) < TRASH_DAYS * 86400000,
  );
  return keep.length === data.trash.length ? data : { ...data, trash: keep };
}
export const isPin = (p: string) => /^\d{4}$/.test(p);

export async function hashPin(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(`ledgerly-pin:${pin}`);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.subtle) {
    const buf = await globalThis.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let h = 2166136261;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

// ---------- Search ----------
export function searchAll(data: FinanceData, q: string) {
  const s = q.trim().toLowerCase();
  if (!s) return { transactions: [], accounts: [], categories: [] };
  const has = (v?: string) => !!v && v.toLowerCase().includes(s);
  const accName = (id?: string) => data.accounts.find((a) => a.id === id)?.name;
  const debtName = (id?: string) => data.debts.find((d) => d.id === id)?.name;
  return {
    accounts: data.accounts.filter((a) => has(a.name) || has(a.lender)),
    categories: data.categories.filter(
      (c) => has(c.name) || c.subcategories.some((x) => has(x.name)),
    ),
    transactions: sortTransactionsDesc(
      data.transactions.filter(
        (t) =>
          has(t.description) ||
          has(t.comment) ||
          has(t.cropLimitName) ||
          has(t.cropPaymentType) ||
          has(t.arhtiyaLoanName) ||
          has(t.arhtiyaPaymentType) ||
          has(t.borrower) ||
          has(t.purpose) ||
          has(accName(t.accountId)) ||
          has(accName(t.toAccountId)) ||
          (t.accountSplits?.some((s) => has(accName(s.accountId))) ?? false) ||
          has(debtName(t.debtId)) ||
          has(t.amount.toFixed(2)) ||
          t.tags.some(has) ||
          t.splits.some((x) => has(categoryLabel(data, x)) || has(x.borrower)),
      ),
      data.transactions,
    ),
  };
}

// ---------- Reports ----------
export function filterTransactionsByDateRange(
  txs: Transaction[],
  startDate?: string,
  endDate?: string,
) {
  return txs.filter((t) => (!startDate || t.date >= startDate) && (!endDate || t.date <= endDate));
}

export function reportSummary(data: FinanceData, sourceTxs: Transaction[]) {
  const txs = sourceTxs.filter((t) => includedTransaction(data, t));
  const income = incomeTotal(data, txs);
  const spending = spendingBreakdown(data, txs);
  const spent = spending.reduce((s, b) => s + cents(b.total), 0) / 100;
  const byPurpose = new Map<string, number>();
  for (const t of txs) {
    if (t.kind === "expense") {
      const k = t.purpose || "No purpose";
      const nonLentCents = t.splits.length
        ? t.splits.filter((s) => !s.isLent).reduce((sum, s) => sum + cents(s.amount), 0)
        : cents(t.amount);
      if (nonLentCents > 0) {
        byPurpose.set(k, (byPurpose.get(k) ?? 0) + nonLentCents * -Math.sign(signed(t)));
      }
    }
  }
  const lentCents = txs.reduce((s, t) => {
    if (t.kind === "lent") return s + cents(t.amount);
    if (t.kind === "expense" && t.direction !== "credit") {
      return s + t.splits.filter((x) => x.isLent).reduce((sum, x) => sum + cents(x.amount), 0);
    }
    return s;
  }, 0);
  const collected =
    txs.filter((t) => t.kind === "collection").reduce((s, t) => s + cents(t.amount), 0) / 100;
  return {
    income,
    spent,
    net: (cents(income) - cents(spent)) / 100,
    lent: lentCents / 100,
    collected,
    spending,
    byPurpose: [...byPurpose]
      .map(([name, c]) => ({ name, total: c / 100 }))
      .sort((a, b) => b.total - a.total),
    count: txs.length,
  };
}

export function monthlyReport(data: FinanceData, monthKey: string) {
  return reportSummary(
    data,
    data.transactions.filter((t) => t.date.startsWith(monthKey)),
  );
}

export function renamePurpose(data: FinanceData, oldName: string, nextName: string): FinanceData {
  const trimmed = nextName.trim();
  if (!trimmed || trimmed === oldName) return data;
  const purposes = data.purposes.includes(trimmed)
    ? data.purposes.filter((p) => p !== oldName)
    : data.purposes.map((p) => (p === oldName ? trimmed : p));
  return {
    ...data,
    purposes,
    transactions: data.transactions.map((t) =>
      t.purpose === oldName ? { ...t, purpose: trimmed } : t,
    ),
  };
}

// ---------- Import from other apps (CSV & generic JSON) ----------
function parseCsvRows(text: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] as string;
    if (q) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

function importMappedRows(
  data: FinanceData,
  items: {
    date: string;
    description: string;
    amountRaw: string | number;
    type?: string;
    category?: string;
    subcategory?: string;
    account?: string;
    note?: string;
  }[],
  fallbackAccountId: string,
) {
  const categories = data.categories.map((c) => ({ ...c, subcategories: [...c.subcategories] }));
  const accounts = [...data.accounts];
  const txs: Transaction[] = [];
  let skipped = 0;
  for (const item of items) {
    const raw =
      typeof item.amountRaw === "number"
        ? item.amountRaw
        : Number(String(item.amountRaw).replace(/[^0-9.-]/g, ""));
    const d = new Date(item.date);
    if (!Number.isFinite(raw) || raw === 0 || Number.isNaN(d.getTime())) {
      skipped++;
      continue;
    }
    const type = (item.type ?? "").toLowerCase();
    const isIncome = type ? /income|credit|deposit/.test(type) : raw > 0;
    const accName = (item.account ?? "").trim();
    let acc = accName
      ? accounts.find((a) => a.name.toLowerCase() === accName.toLowerCase())
      : undefined;
    if (accName && !acc) {
      acc = { id: uid(), name: accName, type: "checking", openingBalance: 0 };
      accounts.push(acc);
    }
    const accountId = acc?.id ?? fallbackAccountId;
    if (!accountId) {
      skipped++;
      continue;
    }
    const catName = (item.category ?? "").trim() || (isIncome ? "Income" : "Uncategorized");
    let cat = categories.find((c) => c.name.toLowerCase() === catName.toLowerCase());
    if (!cat) {
      cat = { id: uid(), name: catName, subcategories: [] };
      categories.push(cat);
    }
    const subName = (item.subcategory ?? "").trim();
    let sub = subName
      ? cat.subcategories.find((x) => x.name.toLowerCase() === subName.toLowerCase())
      : undefined;
    if (subName && !sub) {
      sub = { id: uid(), name: subName };
      cat.subcategories.push(sub);
    }
    const amount = Math.abs(cents(raw)) / 100;
    const note = (item.note ?? "").trim();
    txs.push({
      id: uid(),
      accountId,
      date: new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
        .toISOString()
        .slice(0, 10),
      description: item.description.trim() || "Imported",
      kind: isIncome ? "income" : "expense",
      amount,
      splits: [{ categoryId: cat.id, ...(sub ? { subcategoryId: sub.id } : {}), amount }],
      tags: ["imported"],
      createdAt: new Date().toISOString(),
      ...(note ? { comment: note } : {}),
    });
  }
  return {
    data: { ...data, accounts, categories, transactions: [...data.transactions, ...txs] },
    added: txs.length,
    skipped,
  };
}

/**
 * Import a CSV from another app. Needs Date, Description and Amount columns
 * (negative or a Type of expense/debit = money out). Optional Category, Subcategory, Account, Notes.
 * Unknown categories and accounts are created; rows go into `fallbackAccountId` when no account matches.
 */
export function importCsv(data: FinanceData, text: string, fallbackAccountId: string) {
  const rows = parseCsvRows(text);
  const head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const col = (...names: string[]) => head.findIndex((h) => names.includes(h));
  const iDate = col("date");
  const iDesc = col("description", "desc", "payee", "memo", "name");
  const iAmt = col("amount", "total", "value");
  if (iDate < 0 || iDesc < 0 || iAmt < 0)
    throw new Error("The file needs Date, Description and Amount columns.");
  const iType = col("type", "kind");
  const iCat = col("category");
  const iSub = col("subcategory", "sub-category");
  const iAcc = col("account");
  const iNote = col("notes", "note", "comment", "comments");
  const get = (r: string[], i: number) => (i >= 0 ? (r[i] ?? "").trim() : "");
  return importMappedRows(
    data,
    rows.map((r) => ({
      date: get(r, iDate),
      description: get(r, iDesc),
      amountRaw: get(r, iAmt),
      type: get(r, iType),
      category: get(r, iCat),
      subcategory: get(r, iSub),
      account: get(r, iAcc),
      note: get(r, iNote),
    })),
    fallbackAccountId,
  );
}

/** Import a generic JSON export (array of transaction objects or `{ transactions: [...] }`) from another app. */
export function importGenericJson(data: FinanceData, raw: unknown, fallbackAccountId: string) {
  const list = Array.isArray(raw)
    ? raw
    : raw &&
        typeof raw === "object" &&
        Array.isArray((raw as Record<string, unknown>)["transactions"])
      ? ((raw as Record<string, unknown>)["transactions"] as unknown[])
      : null;
  if (!list) throw new Error("Unsupported JSON format.");
  const pick = (obj: Record<string, unknown>, ...keys: string[]) => {
    for (const [k, v] of Object.entries(obj)) {
      if (keys.includes(k.toLowerCase()) && v != null) return String(v);
    }
    return "";
  };
  const rows = list
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x))
    .map((obj) => ({
      date: pick(obj, "date", "txdate", "createdat"),
      description: pick(obj, "description", "desc", "payee", "memo", "name", "title"),
      amountRaw: pick(obj, "amount", "total", "value"),
      type: pick(obj, "type", "kind"),
      category: pick(obj, "category"),
      subcategory: pick(obj, "subcategory", "sub-category"),
      account: pick(obj, "account", "accountname"),
      note: pick(obj, "notes", "note", "comment", "comments"),
    }));
  if (!rows.length) throw new Error("No transaction rows found in JSON.");
  return importMappedRows(data, rows, fallbackAccountId);
}

/** Add a Ledgerly backup's records to current data without replacing anything (skips ids already present). */
export function mergeBackup(data: FinanceData, other: FinanceData): FinanceData {
  const add = <T extends { id: string }>(a: T[], b: T[]) => {
    const ids = new Set(a.map((x) => x.id));
    return [...a, ...b.filter((x) => !ids.has(x.id))];
  };
  return {
    ...data,
    accounts: add(data.accounts, other.accounts),
    personAccounts: add(data.personAccounts, other.personAccounts),
    categories: add(data.categories, other.categories),
    transactions: add(data.transactions, other.transactions),
    debts: add(data.debts, other.debts),
    cropLimits: add(data.cropLimits ?? [], other.cropLimits ?? []),
    arhtiyaLoans: add(data.arhtiyaLoans ?? [], other.arhtiyaLoans ?? []),
    stock: add(data.stock, other.stock),
    recurring: add(data.recurring, other.recurring),
    purposes: [...new Set([...data.purposes, ...other.purposes])],
    budgets: [
      ...data.budgets,
      ...other.budgets.filter((b) => !data.budgets.some((x) => x.categoryId === b.categoryId)),
    ],
  };
}

// ---------- Person Accounts (Lent / Borrowed consolidation) ----------
export interface PersonAccountSummary {
  key: string;
  personId?: string;
  name: string;
  lentEntries: LentEntry[];
  payables: Account[];
  lentTotal: number;
  collectedTotal: number;
  lentRemaining: number;
  borrowedTotal: number;
  paidBackTotal: number;
  borrowedRemaining: number;
  /** Positive = they owe you; negative = you owe them; zero = settled. */
  netBalance: number;
  transactionCount: number;
}

export function legacyPersonKey(name: string): string {
  const norm = name.trim().toLowerCase();
  const hex = Array.from(new TextEncoder().encode(norm))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `name_${hex}`;
}

export function personAccountSummaries(data: FinanceData): PersonAccountSummary[] {
  type Bucket = {
    key: string;
    personId?: string;
    name: string;
    lentEntries: LentEntry[];
    payables: Account[];
  };
  const byKey = new Map<string, Bucket>();
  const byPersonId = new Map<string, Bucket>();
  const byNormName = new Map<string, Bucket>();

  for (const p of data.personAccounts) {
    const b: Bucket = {
      key: p.id,
      personId: p.id,
      name: p.name,
      lentEntries: [],
      payables: [],
    };
    byKey.set(b.key, b);
    byPersonId.set(p.id, b);
    byNormName.set(p.name.trim().toLowerCase(), b);
  }

  const getBucket = (personId: string | undefined, rawName: string): Bucket => {
    if (personId) {
      const existing = byPersonId.get(personId);
      if (existing) return existing;
    }
    const clean = rawName.trim() || "Unknown";
    const norm = clean.toLowerCase();
    const byName = byNormName.get(norm);
    if (byName) return byName;
    const key = legacyPersonKey(clean);
    const created: Bucket = {
      key,
      name: clean,
      lentEntries: [],
      payables: [],
    };
    byKey.set(key, created);
    byNormName.set(norm, created);
    return created;
  };

  for (const entry of lentEntries(data)) {
    getBucket(entry.personId, entry.borrower).lentEntries.push(entry);
  }
  for (const acc of data.accounts) {
    if (acc.type !== "payable") continue;
    getBucket(acc.personId, acc.lender || acc.name).payables.push(acc);
  }

  const txById = new Map(data.transactions.map((tx) => [tx.id, tx]));
  const txIndexMap = new Map(data.transactions.map((tx, idx) => [tx.id, idx]));

  const out: PersonAccountSummary[] = [];
  for (const b of byKey.values()) {
    let lentTotalCents = 0;
    let collectedCents = 0;
    let lentRemainingCents = 0;
    for (const e of b.lentEntries) {
      lentTotalCents += cents(e.amount);
      collectedCents += cents(lentCollected(data, e.id));
      lentRemainingCents += cents(lentRemaining(data, e.id));
    }

    let borrowedTotalCents = 0;
    let paidBackCents = 0;
    let borrowedRemainingCents = 0;
    let borrowTxCount = 0;
    for (const p of b.payables) {
      const borrows = data.transactions.filter(
        (tx) => tx.kind === "transfer" && tx.accountId === p.id,
      );
      const paid = paybacks(data, p.id);
      borrowedTotalCents +=
        cents(Math.abs(p.openingBalance)) + borrows.reduce((s, tx) => s + cents(tx.amount), 0);
      paidBackCents += paid.reduce((s, tx) => s + cents(tx.amount), 0);
      borrowedRemainingCents += cents(payableOwed(data, p.id));
      borrowTxCount += borrows.length + (p.openingBalance !== 0 && borrows.length === 0 ? 1 : 0);
    }

    out.push({
      key: b.key,
      ...(b.personId ? { personId: b.personId } : {}),
      name: b.name,
      lentEntries: [...b.lentEntries].sort((a, z) => {
        const txA = txById.get(a.txId);
        const txZ = txById.get(z.txId);
        if (txA && txZ) {
          const cmp = compareTransactionsDesc(txA, txZ, txIndexMap);
          if (cmp !== 0) return cmp;
        }
        const dateCmp = z.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return (z.splitIndex ?? -1) - (a.splitIndex ?? -1);
      }),
      payables: b.payables,
      lentTotal: lentTotalCents / 100,
      collectedTotal: collectedCents / 100,
      lentRemaining: lentRemainingCents / 100,
      borrowedTotal: borrowedTotalCents / 100,
      paidBackTotal: paidBackCents / 100,
      borrowedRemaining: borrowedRemainingCents / 100,
      netBalance: (lentRemainingCents - borrowedRemainingCents) / 100,
      transactionCount: b.lentEntries.length + borrowTxCount,
    });
  }

  return out.sort((a, b) => a.name.localeCompare(b.name));
}

export function personAccountOptions(
  data: FinanceData,
): { key: string; personId?: string; name: string }[] {
  return personAccountSummaries(data).map((s) => ({
    key: s.key,
    ...(s.personId ? { personId: s.personId } : {}),
    name: s.name,
  }));
}

export interface PersonExportRow {
  id: string;
  section: "lent" | "collection" | "borrow" | "payback" | "opening";
  date: string;
  time?: string;
  typeEn: string;
  typePa: string;
  description: string;
  accountName: string;
  amount: number;
  note: string;
}

/** Collects all exportable rows for one person (or filters by selected row IDs). */
export function personTransactionExportRows(
  data: FinanceData,
  summary: PersonAccountSummary,
  selectedRowIds?: ReadonlySet<string>,
): PersonExportRow[] {
  const accName = (id?: string) =>
    data.accounts.find((a) => a.id === id)?.name ?? "Deleted account";
  const txById = new Map(data.transactions.map((tx) => [tx.id, tx]));
  const rows: PersonExportRow[] = [];

  for (const l of summary.lentEntries) {
    const sourceTx = txById.get(l.txId);
    rows.push({
      id: `lent:${l.id}`,
      section: "lent",
      date: l.date,
      ...(l.time ? { time: l.time } : {}),
      typeEn: "Lent",
      typePa: "ਉਧਾਰ ਦਿੱਤਾ",
      description: l.description,
      accountName: accName(l.accountId),
      amount: l.amount,
      note: sourceTx?.comment ?? "",
    });
    const collections = sortTransactionsDesc(
      data.transactions.filter((tx) => tx.kind === "collection" && tx.lentId === l.id),
      data.transactions,
    );
    for (const c of collections) {
      rows.push({
        id: `col:${c.id}`,
        section: "collection",
        date: c.date,
        ...(c.time ? { time: c.time } : {}),
        typeEn: "Collection",
        typePa: "ਉਧਾਰ ਵਸੂਲੀ",
        description: c.description,
        accountName: accName(c.accountId),
        amount: c.amount,
        note: c.comment ?? "",
      });
    }
  }

  for (const p of summary.payables) {
    const borrows = sortTransactionsDesc(
      data.transactions.filter((tx) => tx.kind === "transfer" && tx.accountId === p.id),
      data.transactions,
    );
    if (p.openingBalance !== 0 && borrows.length === 0) {
      rows.push({
        id: `opening:${p.id}`,
        section: "opening",
        date: "",
        typeEn: "Opening Borrowed",
        typePa: "ਸ਼ੁਰੂਆਤੀ ਉਧਾਰ",
        description: p.name,
        accountName: p.name,
        amount: Math.abs(p.openingBalance),
        note: "",
      });
    }
    for (const tx of borrows) {
      rows.push({
        id: `borrow:${tx.id}`,
        section: "borrow",
        date: tx.date,
        ...(tx.time ? { time: tx.time } : {}),
        typeEn: "Borrowed",
        typePa: "ਉਧਾਰ ਲਿਆ",
        description: tx.description,
        accountName: accName(tx.toAccountId),
        amount: tx.amount,
        note: tx.comment ?? "",
      });
    }
    const paid = sortTransactionsDesc(paybacks(data, p.id), data.transactions);
    for (const tx of paid) {
      rows.push({
        id: `payback:${tx.id}`,
        section: "payback",
        date: tx.date,
        ...(tx.time ? { time: tx.time } : {}),
        typeEn: "Paid Back",
        typePa: "ਵਾਪਸ ਕੀਤਾ",
        description: tx.description,
        accountName: accName(tx.accountId),
        amount: tx.amount,
        note: tx.comment ?? "",
      });
    }
  }

  if (selectedRowIds) {
    return rows.filter((r) => selectedRowIds.has(r.id));
  }
  return rows;
}

// ---------- Backups ----------
export function buildBackupPayload(data: FinanceData, now = new Date()): string {
  return JSON.stringify({ app: "ledgerly", exportedAt: now.toISOString(), ...data }, null, 2);
}

const AUTO_BACKUP_INTERVAL_MS: Record<Exclude<AutoBackupFrequency, "on_change">, number> = {
  daily: 86_400_000,
  weekly: 7 * 86_400_000,
};

export function isAutoBackupDue(
  autoBackup: AutoBackupSettings | undefined,
  now = new Date(),
): boolean {
  if (!autoBackup?.enabled) return false;
  if (autoBackup.frequency === "on_change") return true;
  if (!autoBackup.lastBackupAt) return true;
  const lastMs = Date.parse(autoBackup.lastBackupAt);
  if (Number.isNaN(lastMs)) return true;
  return now.getTime() - lastMs >= AUTO_BACKUP_INTERVAL_MS[autoBackup.frequency];
}

// ---------- ATM Cents-First Money Input ----------
/** Always place the decimal before the last 2 digits (e.g. "151" -> "1.51"). */
export function applyAtmMoneyInput(raw: string, allowNegative = false): string {
  const isNeg = allowNegative && raw.includes("-");
  const digits = raw.replace(/\D/g, "").slice(0, 13);
  const centsInt = digits ? Number(digits) : 0;
  const formatted = (centsInt / 100).toFixed(2);
  return isNeg ? `-${formatted}` : formatted;
}

// ---------- Crop Limit / Revolving Agricultural Credit ----------
export function addMonthsYmd(date: string, months: number): string {
  const anchor = parse(date).getUTCDate();
  let cur = date;
  for (let i = 0; i < months; i++) cur = addMonth(cur, anchor);
  return cur;
}

export const DEFAULT_CROP_REVOLVING_YEARS = 10;

export function addYearsYmd(date: string, years: number): string {
  const d = parse(date);
  const y = d.getUTCFullYear() + Math.round(years);
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  return ymd(new Date(Date.UTC(y, m, Math.min(day, daysIn(y, m)))));
}

export const cropLimitExpiryDate = (
  limit: Pick<CropLimit, "startDate" | "revolvingYears" | "expiryDate">,
) => {
  if (limit.expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(limit.expiryDate)) {
    return limit.expiryDate;
  }
  return addYearsYmd(limit.startDate, limit.revolvingYears ?? DEFAULT_CROP_REVOLVING_YEARS);
};

export const cropLimitMaturityDate = (limit: Pick<CropLimit, "startDate" | "cycleMonths">) =>
  addMonthsYmd(limit.startDate, limit.cycleMonths);

export const cropLimitNextInterestDueDate = (limit: Pick<CropLimit, "interestStartDate">) =>
  addMonthsYmd(limit.interestStartDate, 6);

export function cropLimitTimeframe(
  startDate: string,
  endDate: string,
  fallbackMonths: number,
): { days: number; months: number; exactWholeMonths?: number } {
  const days = endDate > startDate ? Math.max(0, daysBetween(startDate, endDate)) : 0;
  if (endDate > startDate) {
    for (const m of [6, 12, fallbackMonths]) {
      if (addMonthsYmd(startDate, m) === endDate) {
        return { days, months: m, exactWholeMonths: m };
      }
    }
    if (days > 0) {
      return { days, months: Math.round((days / 365) * 12 * 100) / 100 };
    }
  }
  return { days: 0, months: fallbackMonths, exactWholeMonths: fallbackMonths };
}

export function calculateCropAccruedInterest(
  principalLimit: number,
  annualInterestRate: number | undefined,
  startDate: string,
  asOfDate: string,
): number {
  if (!annualInterestRate || annualInterestRate <= 0 || principalLimit <= 0) return 0;
  if (asOfDate <= startDate) return 0;
  if (addMonthsYmd(startDate, 6) === asOfDate) {
    return Math.round(principalLimit * (annualInterestRate / 100) * 0.5 * 100) / 100;
  }
  if (addMonthsYmd(startDate, 12) === asOfDate) {
    return Math.round(principalLimit * (annualInterestRate / 100) * 100) / 100;
  }
  const days = daysBetween(startDate, asOfDate);
  if (days <= 0) return 0;
  return Math.round(principalLimit * (annualInterestRate / 100) * (days / 365) * 100) / 100;
}

export function calculateCropCycleInterest(
  principalLimit: number,
  annualInterestRate: number | undefined,
  months: number,
): number {
  if (!annualInterestRate || annualInterestRate <= 0 || principalLimit <= 0 || months <= 0)
    return 0;
  return Math.round(principalLimit * (annualInterestRate / 100) * (months / 12) * 100) / 100;
}

export function calculateImpliedAnnualRate({
  principalLimit,
  interestAmount,
  startDate,
  endDate,
  fallbackMonths = 6,
  overrideMonths,
}: {
  principalLimit: number;
  interestAmount: number;
  startDate: string;
  endDate: string;
  fallbackMonths?: number;
  overrideMonths?: number;
}): number | null {
  if (!(principalLimit > 0) || !(interestAmount > 0)) return null;
  if (overrideMonths && overrideMonths > 0) {
    const rate = (interestAmount / principalLimit) * (12 / overrideMonths) * 100;
    return Number.isFinite(rate) ? Math.round(rate * 100) / 100 : null;
  }
  const tf = cropLimitTimeframe(startDate, endDate, fallbackMonths);
  const raw =
    tf.exactWholeMonths !== undefined
      ? (interestAmount / principalLimit) * (12 / tf.exactWholeMonths) * 100
      : tf.days > 0
        ? (interestAmount / principalLimit) * (365 / tf.days) * 100
        : (interestAmount / principalLimit) * (12 / fallbackMonths) * 100;
  return Number.isFinite(raw) ? Math.round(raw * 100) / 100 : null;
}

export function cropLimitDisplayRate(
  limit: CropLimit,
): { rate: number; source: "stated" | "implied" } | null {
  if (limit.annualInterestRate !== undefined && limit.annualInterestRate > 0) {
    return { rate: limit.annualInterestRate, source: "stated" };
  }
  for (let i = limit.payments.length - 1; i >= 0; i--) {
    const p = limit.payments[i];
    if (p?.impliedAnnualRate !== undefined && p.impliedAnnualRate > 0) {
      return { rate: p.impliedAnnualRate, source: "implied" };
    }
  }
  return null;
}

function nextDistinctTimestamp(
  existing: readonly Transaction[],
  now = new Date(),
  explicitTime?: string,
): { time: string; createdAt: string } {
  const time = explicitTime || nowTime(now);
  let ms = now.getTime();
  const taken = new Set(existing.map((t) => t.createdAt).filter(Boolean));
  while (taken.has(new Date(ms).toISOString())) {
    ms += 1;
  }
  return { time, createdAt: new Date(ms).toISOString() };
}

export function cropLimitCycleOpeningUsedCents(limit: CropLimit): number {
  const sanctionedCents = cents(cropLimitSanctionedLimit(limit));
  if (limit.legacyOpeningUsed !== undefined) {
    return Math.min(sanctionedCents, Math.max(0, cents(limit.legacyOpeningUsed)));
  }
  if (limit.usedPrincipal !== undefined) {
    return 0;
  }
  const currentCycle = limit.cycleNumber ?? 1;
  const transferCents = limit.payments
    .filter((p) => p.type === "transfer" && (p.cycleNumber ?? currentCycle) === currentCycle)
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  if (transferCents > 0) return 0;
  const settledCents = limit.payments
    .filter((p) => p.type === "settle" && (p.cycleNumber ?? currentCycle) === currentCycle)
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const currentUsedCents =
    limit.status === "settled"
      ? 0
      : Math.min(sanctionedCents, Math.max(0, cents(limit.principalLimit)));
  return Math.min(sanctionedCents, currentUsedCents + settledCents);
}

export function transferCropLimitToAccount(
  data: FinanceData,
  params: {
    limitId: string;
    date: string;
    time?: string;
    amount: number;
    accountId: string;
    note?: string;
  },
): FinanceData {
  const limits = data.cropLimits ?? [];
  const limit = limits.find((c) => c.id === params.limitId);
  if (!limit || !params.date) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;

  const sanctioned = cropLimitSanctionedLimit(limit);
  const usedCents = cents(cropLimitUsedPrincipal(limit));
  const availableCents = Math.max(0, cents(sanctioned) - usedCents);
  const transferCents = Math.round(params.amount * 100);
  if (!(transferCents > 0) || transferCents > availableCents) return data;

  const transferAmount = transferCents / 100;
  const nextUsedPrincipal = (usedCents + transferCents) / 100;
  const cycleNumber = limit.cycleNumber ?? 1;
  const paymentId = uid();
  const txId = uid();
  const cleanNote = params.note?.trim() || undefined;
  const { time, createdAt } = nextDistinctTimestamp(
    data.transactions,
    new Date(),
    params.time?.trim() || undefined,
  );

  const payment: CropLimitPayment = {
    id: paymentId,
    date: params.date,
    time,
    cycleNumber,
    type: "transfer",
    principalPaid: transferAmount,
    interestPaid: 0,
    totalPaid: transferAmount,
    timeframeDays: 0,
    timeframeMonths: 0,
    previousInterestStartDate: limit.interestStartDate,
    accountId: params.accountId,
    transactionId: txId,
    ...(cleanNote ? { note: cleanNote } : {}),
  };

  const tx: Transaction = {
    id: txId,
    accountId: params.accountId,
    date: params.date,
    time,
    description: `${limit.name} — Crop Limit Transfer`,
    kind: "income",
    amount: transferAmount,
    splits: [],
    tags: [],
    includeInTotal: true,
    cropLimitId: limit.id,
    cropLimitName: limit.name,
    cropLimitPaymentId: paymentId,
    cropPaymentType: "Crop Limit Transfer",
    ...(cleanNote ? { comment: cleanNote } : {}),
    createdAt,
  };

  return {
    ...data,
    transactions: [...data.transactions, tx],
    cropLimits: limits.map((c) => {
      if (c.id !== limit.id) return c;
      const { settledDate: _sd, ...rest } = c;
      return {
        ...rest,
        sanctionedLimit: sanctioned,
        cycleNumber,
        usedPrincipal: nextUsedPrincipal,
        principalLimit: nextUsedPrincipal,
        status: "active" as const,
        payments: [...c.payments, payment],
      };
    }),
  };
}

export function payCropLimitInterest(
  data: FinanceData,
  params: {
    limitId: string;
    date: string;
    time?: string;
    interestAmount: number;
    accountId: string;
    overrideMonths?: number;
    note?: string;
  },
): FinanceData {
  const limits = data.cropLimits ?? [];
  const limit = limits.find((c) => c.id === params.limitId);
  const usedPrincipal = limit ? cropLimitUsedPrincipal(limit) : 0;
  if (!limit || !(usedPrincipal > 0)) return data;
  const interestPaid = Math.round(params.interestAmount * 100) / 100;
  if (!(interestPaid > 0)) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;
  const linkedAccountId = params.accountId;
  const cycleNumber = limit.cycleNumber ?? 1;
  const tf = cropLimitTimeframe(limit.interestStartDate, params.date, 6);
  const effectiveMonths = params.overrideMonths ?? tf.months;
  const impliedAnnualRate = calculateImpliedAnnualRate({
    principalLimit: usedPrincipal,
    interestAmount: interestPaid,
    startDate: limit.interestStartDate,
    endDate: params.date,
    fallbackMonths: 6,
    ...(params.overrideMonths ? { overrideMonths: params.overrideMonths } : {}),
  });
  const paymentId = uid();
  const txId = uid();
  const cleanNote = params.note?.trim() || undefined;
  const { time, createdAt } = nextDistinctTimestamp(
    data.transactions,
    new Date(),
    params.time?.trim() || undefined,
  );
  const payment: CropLimitPayment = {
    id: paymentId,
    date: params.date,
    time,
    cycleNumber,
    type: "interest_only",
    principalPaid: 0,
    interestPaid,
    totalPaid: interestPaid,
    timeframeDays: params.overrideMonths ? Math.round(params.overrideMonths * 30.4375) : tf.days,
    timeframeMonths: effectiveMonths,
    ...(impliedAnnualRate !== null ? { impliedAnnualRate } : {}),
    previousInterestStartDate: limit.interestStartDate,
    nextInterestStartDate: params.date,
    accountId: linkedAccountId,
    transactionId: txId,
    ...(cleanNote ? { note: cleanNote } : {}),
  };
  const tx: Transaction = {
    id: txId,
    accountId: linkedAccountId,
    date: params.date,
    time,
    description: `${limit.name} — Crop Limit Interest`,
    kind: "expense",
    amount: interestPaid,
    splits: [],
    tags: [],
    includeInTotal: true,
    cropLimitId: limit.id,
    cropLimitName: limit.name,
    cropLimitPaymentId: paymentId,
    cropPaymentType: "Crop Limit Interest",
    ...(cleanNote ? { comment: cleanNote } : {}),
    createdAt,
  };
  return {
    ...data,
    transactions: [...data.transactions, tx],
    cropLimits: limits.map((c) =>
      c.id === limit.id
        ? {
            ...c,
            sanctionedLimit: cropLimitSanctionedLimit(c),
            usedPrincipal,
            principalLimit: usedPrincipal,
            cycleNumber,
            interestStartDate: params.date,
            payments: [...c.payments, payment],
          }
        : c,
    ),
  };
}

export function settleCropLimit(
  data: FinanceData,
  params: {
    limitId: string;
    date: string;
    time?: string;
    principalAmount?: number;
    interestAmount: number;
    renew?: boolean;
    accountId: string;
    overrideMonths?: number;
    note?: string;
  },
): FinanceData {
  const limits = data.cropLimits ?? [];
  const limit = limits.find((c) => c.id === params.limitId);
  const usedPrincipal = limit ? cropLimitUsedPrincipal(limit) : 0;
  if (!limit || !(usedPrincipal > 0)) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;

  const sanctioned = cropLimitSanctionedLimit(limit);
  const usedCents = cents(usedPrincipal);
  const requestedPrincipal =
    params.principalAmount !== undefined ? params.principalAmount : usedPrincipal;
  const principalCents = Math.round(requestedPrincipal * 100);
  if (!(principalCents > 0) || principalCents > usedCents) return data;

  const principalPaid = principalCents / 100;
  const interestPaid = Math.max(0, Math.round(params.interestAmount * 100) / 100);
  const totalPaid = (principalCents + cents(interestPaid)) / 100;
  const remainingUsedCents = usedCents - principalCents;
  const remainingUsed = remainingUsedCents / 100;
  const isFullySettled = remainingUsedCents === 0;
  const shouldRenew = !!params.renew && isFullySettled;
  const linkedAccountId = params.accountId;
  const cycleNumber = limit.cycleNumber ?? 1;

  const tf = cropLimitTimeframe(limit.interestStartDate, params.date, limit.cycleMonths);
  const effectiveMonths = params.overrideMonths ?? tf.months;
  const impliedAnnualRate =
    interestPaid > 0
      ? calculateImpliedAnnualRate({
          principalLimit: usedPrincipal,
          interestAmount: interestPaid,
          startDate: limit.interestStartDate,
          endDate: params.date,
          fallbackMonths: limit.cycleMonths,
          ...(params.overrideMonths ? { overrideMonths: params.overrideMonths } : {}),
        })
      : null;

  const paymentId = uid();
  const txId = uid();
  const cleanNote = params.note?.trim() || undefined;
  const { time, createdAt } = nextDistinctTimestamp(
    data.transactions,
    new Date(),
    params.time?.trim() || undefined,
  );
  const resetInterestDate = interestPaid > 0 || shouldRenew;
  const payment: CropLimitPayment = {
    id: paymentId,
    date: params.date,
    time,
    cycleNumber,
    type: "settle",
    principalPaid,
    interestPaid,
    totalPaid,
    timeframeDays: params.overrideMonths ? Math.round(params.overrideMonths * 30.4375) : tf.days,
    timeframeMonths: effectiveMonths,
    ...(impliedAnnualRate !== null ? { impliedAnnualRate } : {}),
    previousInterestStartDate: limit.interestStartDate,
    ...(resetInterestDate ? { nextInterestStartDate: params.date } : {}),
    accountId: linkedAccountId,
    transactionId: txId,
    ...(cleanNote ? { note: cleanNote } : {}),
  };
  const tx: Transaction = {
    id: txId,
    accountId: linkedAccountId,
    date: params.date,
    time,
    description: `${limit.name} — Crop Limit Settlement`,
    kind: "expense",
    amount: totalPaid,
    splits: [],
    tags: [],
    includeInTotal: true,
    cropLimitId: limit.id,
    cropLimitName: limit.name,
    cropLimitPaymentId: paymentId,
    cropPaymentType: "Crop Limit Settlement",
    ...(cleanNote ? { comment: cleanNote } : {}),
    createdAt,
  };

  return {
    ...data,
    transactions: [...data.transactions, tx],
    cropLimits: limits.map((c) => {
      if (c.id !== limit.id) return c;
      if (shouldRenew) {
        const { settledDate: _sd, legacyOpeningUsed: _lo, ...rest } = c;
        const years = c.revolvingYears ?? DEFAULT_CROP_REVOLVING_YEARS;
        return {
          ...rest,
          sanctionedLimit: sanctioned,
          revolvingYears: years,
          expiryDate: addYearsYmd(params.date, years),
          usedPrincipal: 0,
          principalLimit: 0,
          status: "active" as const,
          startDate: params.date,
          interestStartDate: params.date,
          cycleNumber: cycleNumber + 1,
          payments: [...c.payments, payment],
        };
      }
      if (isFullySettled) {
        return {
          ...c,
          sanctionedLimit: sanctioned,
          cycleNumber,
          usedPrincipal: 0,
          principalLimit: 0,
          status: "settled" as const,
          settledDate: params.date,
          payments: [...c.payments, payment],
        };
      }
      const { settledDate: _sd, ...rest } = c;
      return {
        ...rest,
        sanctionedLimit: sanctioned,
        cycleNumber,
        usedPrincipal: remainingUsed,
        principalLimit: remainingUsed,
        status: "active" as const,
        interestStartDate: interestPaid > 0 ? params.date : c.interestStartDate,
        payments: [...c.payments, payment],
      };
    }),
  };
}

export function updateCropLimitPayment(
  data: FinanceData,
  params: {
    limitId: string;
    paymentId: string;
    date: string;
    time?: string;
    principalPaid?: number;
    interestPaid: number;
    accountId: string;
    overrideMonths?: number;
    note?: string;
  },
): FinanceData {
  const limits = data.cropLimits ?? [];
  const limit = limits.find((c) => c.id === params.limitId);
  if (!limit || !params.date) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;
  const target = limit.payments.find((p) => p.id === params.paymentId);
  if (!target) return data;

  const sanctioned = cropLimitSanctionedLimit(limit);
  const sanctionedCents = cents(sanctioned);
  const currentCycle = limit.cycleNumber ?? 1;
  const paymentCycle = target.cycleNumber ?? currentCycle;
  const openingUsedCents = cropLimitCycleOpeningUsedCents(limit);

  const otherTransfersCents = limit.payments
    .filter(
      (p) =>
        p.id !== target.id &&
        p.type === "transfer" &&
        (p.cycleNumber ?? currentCycle) === paymentCycle,
    )
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const otherSettledCents = limit.payments
    .filter(
      (p) =>
        p.id !== target.id &&
        p.type === "settle" &&
        (p.cycleNumber ?? currentCycle) === paymentCycle,
    )
    .reduce((s, p) => s + cents(p.principalPaid), 0);

  let nextPrincipalPaid = 0;
  let nextInterestPaid = Math.max(0, Math.round(params.interestPaid * 100) / 100);

  if (target.type === "transfer") {
    const requestedAmount =
      params.principalPaid !== undefined ? params.principalPaid : target.principalPaid;
    const nextAmountCents = Math.round(requestedAmount * 100);
    const minTransferCents = Math.max(
      1,
      otherSettledCents - openingUsedCents - otherTransfersCents,
    );
    const maxTransferCents = Math.max(
      0,
      sanctionedCents - (openingUsedCents + otherTransfersCents - otherSettledCents),
    );
    if (
      !(nextAmountCents > 0) ||
      nextAmountCents < minTransferCents ||
      nextAmountCents > maxTransferCents
    ) {
      return data;
    }
    nextPrincipalPaid = nextAmountCents / 100;
    nextInterestPaid = 0;
  } else if (target.type === "interest_only") {
    nextInterestPaid = Math.round(params.interestPaid * 100) / 100;
    if (!(nextInterestPaid > 0)) return data;
  } else {
    const requestedPrincipal =
      params.principalPaid !== undefined ? params.principalPaid : target.principalPaid;
    const nextPrincipalCents = Math.round(requestedPrincipal * 100);
    const maxAllowedCents = Math.max(0, openingUsedCents + otherTransfersCents - otherSettledCents);
    if (!(nextPrincipalCents > 0) || nextPrincipalCents > maxAllowedCents) return data;
    nextPrincipalPaid = nextPrincipalCents / 100;
  }

  const nextTotalPaid = (cents(nextPrincipalPaid) + cents(nextInterestPaid)) / 100;
  const fallbackMonths = target.type === "interest_only" ? 6 : limit.cycleMonths;
  const tf =
    target.type === "transfer"
      ? { days: 0, months: 0 }
      : cropLimitTimeframe(target.previousInterestStartDate, params.date, fallbackMonths);
  const effectiveMonths = target.type === "transfer" ? 0 : (params.overrideMonths ?? tf.months);

  let ratePrincipalBase = sanctioned;
  if (target.type === "interest_only") {
    const used = cropLimitUsedPrincipal(limit);
    ratePrincipalBase = used > 0 ? used : sanctioned;
  } else if (target.type === "settle") {
    const idx = limit.payments.findIndex((p) => p.id === target.id);
    const prior = limit.payments
      .slice(0, idx)
      .filter((p) => (p.cycleNumber ?? currentCycle) === paymentCycle);
    const priorTransfersCents = prior
      .filter((p) => p.type === "transfer")
      .reduce((s, p) => s + cents(p.principalPaid), 0);
    const priorSettledCents = prior
      .filter((p) => p.type === "settle")
      .reduce((s, p) => s + cents(p.principalPaid), 0);
    ratePrincipalBase = Math.max(
      nextPrincipalPaid,
      Math.max(0, openingUsedCents + priorTransfersCents - priorSettledCents) / 100,
    );
  }

  const impliedAnnualRate =
    target.type !== "transfer" && nextInterestPaid > 0
      ? calculateImpliedAnnualRate({
          principalLimit: ratePrincipalBase,
          interestAmount: nextInterestPaid,
          startDate: target.previousInterestStartDate,
          endDate: params.date,
          fallbackMonths,
          ...(params.overrideMonths ? { overrideMonths: params.overrideMonths } : {}),
        })
      : null;

  const cleanNote = params.note?.trim() || undefined;
  const nextTime = params.time?.trim() || target.time;
  const resetInterestDate =
    target.type === "interest_only" || (target.type === "settle" && nextInterestPaid > 0);

  const nextPayments = limit.payments.map((p) => {
    if (p.id !== target.id) return p;
    const {
      impliedAnnualRate: _oldRate,
      nextInterestStartDate: _oldNext,
      note: _oldNote,
      time: _oldTime,
      ...rest
    } = p;
    return {
      ...rest,
      cycleNumber: paymentCycle,
      date: params.date,
      ...(nextTime ? { time: nextTime } : {}),
      principalPaid: nextPrincipalPaid,
      interestPaid: nextInterestPaid,
      totalPaid: nextTotalPaid,
      timeframeDays:
        target.type === "transfer"
          ? 0
          : params.overrideMonths
            ? Math.round(params.overrideMonths * 30.4375)
            : tf.days,
      timeframeMonths: effectiveMonths,
      ...(impliedAnnualRate !== null ? { impliedAnnualRate } : {}),
      ...(resetInterestDate ? { nextInterestStartDate: params.date } : {}),
      accountId: params.accountId,
      ...(cleanNote ? { note: cleanNote } : {}),
    };
  });

  const currentCycleTransfersCents = nextPayments
    .filter((p) => p.type === "transfer" && (p.cycleNumber ?? currentCycle) === currentCycle)
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const currentCycleSettlePayments = nextPayments.filter(
    (p) => p.type === "settle" && (p.cycleNumber ?? currentCycle) === currentCycle,
  );
  const currentCycleSettledCents = currentCycleSettlePayments.reduce(
    (s, p) => s + cents(p.principalPaid),
    0,
  );
  const nextUsedCents = Math.min(
    sanctionedCents,
    Math.max(0, openingUsedCents + currentCycleTransfersCents - currentCycleSettledCents),
  );
  const nextUsed = nextUsedCents / 100;
  const nextStatus =
    nextUsedCents === 0 && currentCycleSettlePayments.length > 0
      ? ("settled" as const)
      : ("active" as const);
  const latestSettleDate =
    [...currentCycleSettlePayments].sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.date ??
    params.date;
  const latestInterestReset =
    nextPayments
      .filter((p) => (p.cycleNumber ?? currentCycle) === currentCycle && p.nextInterestStartDate)
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1)?.nextInterestStartDate ?? limit.startDate;

  const nextTransactions = data.transactions.map((t) => {
    const isMatch =
      (target.transactionId && t.id === target.transactionId) || t.cropLimitPaymentId === target.id;
    if (!isMatch) return t;
    const { comment: _oldComment, ...txRest } = t;
    return {
      ...txRest,
      accountId: params.accountId,
      date: params.date,
      ...(nextTime ? { time: nextTime } : {}),
      amount: nextTotalPaid,
      ...(cleanNote ? { comment: cleanNote } : {}),
    };
  });

  return {
    ...data,
    transactions: nextTransactions,
    cropLimits: limits.map((c) => {
      if (c.id !== limit.id) return c;
      const { settledDate: _sd, ...rest } = c;
      return {
        ...rest,
        sanctionedLimit: sanctioned,
        cycleNumber: currentCycle,
        usedPrincipal: nextUsed,
        principalLimit: nextUsed,
        status: nextStatus,
        ...(nextStatus === "settled" ? { settledDate: latestSettleDate } : {}),
        interestStartDate: latestInterestReset,
        payments: nextPayments,
      };
    }),
  };
}

export function renewCropLimit(data: FinanceData, limitId: string, startDate: string): FinanceData {
  const limits = data.cropLimits ?? [];
  const limit = limits.find((c) => c.id === limitId);
  if (!limit || cropLimitUsedPrincipal(limit) > 0) return data;
  if (limits.some((c) => c.renewedFromId === limit.id && c.status === "active")) return data;
  const sanctioned = cropLimitSanctionedLimit(limit);
  if (!(sanctioned > 0)) return data;
  return {
    ...data,
    cropLimits: limits.map((c) => {
      if (c.id !== limit.id) return c;
      const { settledDate: _sd, legacyOpeningUsed: _lo, ...rest } = c;
      const years = c.revolvingYears ?? DEFAULT_CROP_REVOLVING_YEARS;
      return {
        ...rest,
        sanctionedLimit: sanctioned,
        revolvingYears: years,
        expiryDate: addYearsYmd(startDate, years),
        usedPrincipal: 0,
        principalLimit: 0,
        status: "active" as const,
        startDate,
        interestStartDate: startDate,
        cycleNumber: (c.cycleNumber ?? 1) + 1,
      };
    }),
  };
}

export function canDeleteCropLimitPayment(limit: CropLimit, paymentId: string): boolean {
  const target = limit.payments.find((p) => p.id === paymentId);
  if (!target) return false;
  if (target.type !== "transfer") return true;
  const currentCycle = limit.cycleNumber ?? 1;
  const openingUsedCents = cropLimitCycleOpeningUsedCents(limit);
  const nextPayments = limit.payments.filter((p) => p.id !== paymentId);
  const transfersCents = nextPayments
    .filter((p) => p.type === "transfer" && (p.cycleNumber ?? currentCycle) === currentCycle)
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const settledCents = nextPayments
    .filter((p) => p.type === "settle" && (p.cycleNumber ?? currentCycle) === currentCycle)
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  return openingUsedCents + transfersCents - settledCents >= 0;
}

export function deleteCropLimitPayment(
  data: FinanceData,
  limitId: string,
  paymentId: string,
): FinanceData {
  const limits = data.cropLimits ?? [];
  const limit = limits.find((c) => c.id === limitId);
  if (!limit) return data;
  const target = limit.payments.find((p) => p.id === paymentId);
  if (!target) return data;
  if (!canDeleteCropLimitPayment(limit, paymentId)) return data;

  const sanctioned = cropLimitSanctionedLimit(limit);
  const sanctionedCents = cents(sanctioned);
  const currentCycle = limit.cycleNumber ?? 1;
  const openingUsedCents = cropLimitCycleOpeningUsedCents(limit);
  const nextPayments = limit.payments.filter((p) => p.id !== paymentId);

  const nextTransactions = data.transactions.filter((t) => {
    const isMatch =
      (target.transactionId && t.id === target.transactionId) || t.cropLimitPaymentId === target.id;
    return !isMatch;
  });

  const currentCycleTransfersCents = nextPayments
    .filter((p) => p.type === "transfer" && (p.cycleNumber ?? currentCycle) === currentCycle)
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const currentCycleSettlePayments = nextPayments.filter(
    (p) => p.type === "settle" && (p.cycleNumber ?? currentCycle) === currentCycle,
  );
  const currentCycleSettledCents = currentCycleSettlePayments.reduce(
    (s, p) => s + cents(p.principalPaid),
    0,
  );
  const nextUsedCents = Math.min(
    sanctionedCents,
    Math.max(0, openingUsedCents + currentCycleTransfersCents - currentCycleSettledCents),
  );
  const nextUsed = nextUsedCents / 100;
  const nextStatus =
    nextUsedCents === 0 && currentCycleSettlePayments.length > 0
      ? ("settled" as const)
      : ("active" as const);
  const latestSettleDate = [...currentCycleSettlePayments]
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1)?.date;
  const latestInterestReset =
    nextPayments
      .filter((p) => (p.cycleNumber ?? currentCycle) === currentCycle && p.nextInterestStartDate)
      .sort((a, b) => a.date.localeCompare(b.date))
      .at(-1)?.nextInterestStartDate ?? limit.startDate;

  return {
    ...data,
    transactions: nextTransactions,
    cropLimits: limits.map((c) => {
      if (c.id !== limit.id) return c;
      const { settledDate: _sd, ...rest } = c;
      return {
        ...rest,
        sanctionedLimit: sanctioned,
        cycleNumber: currentCycle,
        usedPrincipal: nextUsed,
        principalLimit: nextUsed,
        status: nextStatus,
        ...(nextStatus === "settled" && latestSettleDate ? { settledDate: latestSettleDate } : {}),
        interestStartDate: latestInterestReset,
        payments: nextPayments,
      };
    }),
  };
}

export function deleteCropLimit(data: FinanceData, limitId: string, now = new Date()): FinanceData {
  return moveToTrash(data, "cropLimit", limitId, now);
}

export function saveStandardDebt(
  data: FinanceData,
  params: {
    id?: string | undefined;
    name: string;
    lender: string;
    principal: number;
    startingBalance: number;
    interestRate: number;
    minimumPayment: number;
    depositAccountId?: string | undefined;
    date?: string | undefined;
  },
): FinanceData {
  const cleanName = params.name.trim();
  if (!cleanName) return data;
  const existing = params.id ? data.debts.find((x) => x.id === params.id) : undefined;
  const debtId = existing?.id ?? uid();
  const principal = Math.max(0, Math.round(params.principal * 100) / 100);
  const startingBalance = Math.max(
    0,
    Math.round((params.startingBalance > 0 ? params.startingBalance : principal) * 100) / 100,
  );
  const depositAccId =
    params.depositAccountId && data.accounts.some((a) => a.id === params.depositAccountId)
      ? params.depositAccountId
      : "";

  let nextTransactions = data.transactions;
  let disbursementTxId = existing?.disbursementTxId;

  if (depositAccId && principal > 0) {
    const txId = disbursementTxId || uid();
    disbursementTxId = txId;
    const existingTx = data.transactions.find((t) => t.id === txId);
    const txDate = params.date || existingTx?.date || new Date().toISOString().slice(0, 10);
    const txPayload: Transaction = {
      id: txId,
      accountId: depositAccId,
      date: txDate,
      time: existingTx?.time ?? nowTime(),
      description: `${cleanName} — Loan Disbursement`,
      kind: "income",
      amount: principal,
      splits: [],
      tags: [],
      includeInTotal: true,
      loanDisbursementDebtId: debtId,
      createdAt: existingTx?.createdAt ?? new Date().toISOString(),
    };
    nextTransactions = existingTx
      ? nextTransactions.map((t) => (t.id === txId ? txPayload : t))
      : [...nextTransactions, txPayload];
  } else if (disbursementTxId) {
    nextTransactions = nextTransactions.filter((t) => t.id !== disbursementTxId);
    disbursementTxId = undefined;
  }

  const debt: Debt = {
    id: debtId,
    name: cleanName,
    lender: params.lender.trim(),
    principal,
    startingBalance,
    interestRate: Number.isFinite(params.interestRate) ? params.interestRate : 0,
    minimumPayment: Math.max(0, Math.round((params.minimumPayment || 0) * 100) / 100),
    ...(depositAccId ? { depositAccountId: depositAccId } : {}),
    ...(disbursementTxId ? { disbursementTxId } : {}),
  };

  return {
    ...data,
    transactions: nextTransactions,
    debts: existing ? data.debts.map((y) => (y.id === debtId ? debt : y)) : [...data.debts, debt],
  };
}

export function recordStandardLoanPayment(
  data: FinanceData,
  params: {
    debtId: string;
    accountId: string;
    amount: number;
    date: string;
    time?: string | undefined;
    note?: string | undefined;
  },
): FinanceData {
  const debt = data.debts.find((d) => d.id === params.debtId);
  if (!debt || !params.date) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;
  const amountCents = Math.round(params.amount * 100);
  if (!(amountCents > 0)) return data;
  const payAmount = amountCents / 100;
  const cleanNote = params.note?.trim() || undefined;
  const { time, createdAt } = nextDistinctTimestamp(
    data.transactions,
    new Date(),
    params.time?.trim() || undefined,
  );
  const tx: Transaction = {
    id: uid(),
    accountId: params.accountId,
    date: params.date,
    time,
    description: `${debt.name} Payment`,
    kind: "expense",
    amount: payAmount,
    splits: [],
    tags: [],
    debtId: debt.id,
    includeInTotal: true,
    ...(cleanNote ? { comment: cleanNote } : {}),
    createdAt,
  };
  return {
    ...data,
    transactions: [...data.transactions, tx],
  };
}

export function updateStandardLoanPayment(
  data: FinanceData,
  params: {
    txId: string;
    accountId: string;
    amount: number;
    date: string;
    time?: string | undefined;
    note?: string | undefined;
  },
): FinanceData {
  const existing = data.transactions.find((t) => t.id === params.txId && !!t.debtId);
  if (!existing || !params.date) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;
  const amountCents = Math.round(params.amount * 100);
  if (!(amountCents > 0)) return data;
  const payAmount = amountCents / 100;
  const cleanNote = params.note?.trim() || undefined;
  const nextSplits =
    existing.splits.length === 1
      ? existing.splits.map((s) => ({ ...s, amount: payAmount }))
      : existing.splits.length > 1
        ? []
        : [];
  return {
    ...data,
    transactions: data.transactions.map((t) => {
      if (t.id !== existing.id) return t;
      const { comment: _c, time: _tm, ...rest } = t;
      return {
        ...rest,
        accountId: params.accountId,
        date: params.date,
        ...(params.time?.trim() ? { time: params.time.trim() } : {}),
        amount: payAmount,
        splits: nextSplits,
        ...(cleanNote ? { comment: cleanNote } : {}),
      };
    }),
  };
}

// ---------- Merchant / Commission Agent Loan (Arhtiya Loan) ----------
export function arhtiyaLoanDays(startDate: string, endDate: string): number {
  if (!startDate || !endDate || endDate <= startDate) return 0;
  return Math.max(0, daysBetween(startDate, endDate));
}

export function calculateArhtiyaInterest(
  principal: number,
  annualInterestRate: number | undefined,
  startDate: string,
  endDate: string,
): number {
  const days = arhtiyaLoanDays(startDate, endDate);
  if (!(principal > 0) || !annualInterestRate || !(annualInterestRate > 0) || days <= 0) return 0;
  return Math.round(principal * (annualInterestRate / 100) * (days / 365) * 100) / 100;
}

export function calculateArhtiyaRateFromInterest(
  principal: number,
  interestAmount: number,
  startDate: string,
  endDate: string,
): number | null {
  const days = arhtiyaLoanDays(startDate, endDate);
  if (!(principal > 0) || !(interestAmount > 0) || days <= 0) return null;
  const rate = (interestAmount / principal) * (365 / days) * 100;
  return Number.isFinite(rate) ? Math.round(rate * 100) / 100 : null;
}

export const arhtiyaPrincipalPaid = (loan: Pick<ArhtiyaLoan, "payments">) =>
  loan.payments.reduce((s, p) => s + cents(p.principalPaid), 0) / 100;

export const arhtiyaInterestPaid = (loan: Pick<ArhtiyaLoan, "payments">) =>
  loan.payments.reduce((s, p) => s + cents(p.interestPaid), 0) / 100;

export const arhtiyaTotalPaid = (loan: Pick<ArhtiyaLoan, "payments">) =>
  loan.payments.reduce((s, p) => s + cents(p.totalPaid), 0) / 100;

export const arhtiyaPrincipalRemaining = (loan: Pick<ArhtiyaLoan, "principal" | "payments">) =>
  Math.max(0, cents(loan.principal) - cents(arhtiyaPrincipalPaid(loan))) / 100;

export const arhtiyaInterestRemaining = (loan: Pick<ArhtiyaLoan, "interestAmount" | "payments">) =>
  Math.max(0, cents(loan.interestAmount) - cents(arhtiyaInterestPaid(loan))) / 100;

export const arhtiyaTotalDueRemaining = (
  loan: Pick<ArhtiyaLoan, "principal" | "interestAmount" | "payments">,
) => (cents(arhtiyaPrincipalRemaining(loan)) + cents(arhtiyaInterestRemaining(loan))) / 100;

export function saveArhtiyaLoan(
  data: FinanceData,
  params: {
    id?: string | undefined;
    name: string;
    merchantName?: string | undefined;
    principal: number;
    startDate: string;
    endDate: string;
    annualInterestRate?: number | undefined;
    interestAmount?: number | undefined;
    accountId: string;
    depositPrincipal?: boolean | undefined;
  },
): FinanceData {
  const principal = Math.round(params.principal * 100) / 100;
  if (!(principal > 0) || !params.startDate || !params.endDate) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;

  const loans = data.arhtiyaLoans ?? [];
  const existing = params.id ? loans.find((l) => l.id === params.id) : undefined;
  const loanId = existing?.id ?? uid();
  const cleanName = params.name.trim() || "Merchant / Arhtiya Loan";
  const cleanMerchant = params.merchantName?.trim() || undefined;

  let annualRate =
    params.annualInterestRate !== undefined &&
    Number.isFinite(params.annualInterestRate) &&
    params.annualInterestRate >= 0
      ? Math.round(params.annualInterestRate * 100) / 100
      : undefined;

  let interestAmount =
    params.interestAmount !== undefined &&
    Number.isFinite(params.interestAmount) &&
    params.interestAmount >= 0
      ? Math.round(params.interestAmount * 100) / 100
      : undefined;

  if (annualRate !== undefined && annualRate > 0) {
    interestAmount = calculateArhtiyaInterest(
      principal,
      annualRate,
      params.startDate,
      params.endDate,
    );
  } else if (interestAmount !== undefined && interestAmount > 0) {
    const derivedRate = calculateArhtiyaRateFromInterest(
      principal,
      interestAmount,
      params.startDate,
      params.endDate,
    );
    annualRate = derivedRate ?? annualRate;
  } else {
    interestAmount = 0;
  }

  const shouldDeposit =
    params.depositPrincipal !== undefined
      ? params.depositPrincipal
      : existing
        ? existing.depositPrincipal !== false
        : true;
  let nextTransactions = data.transactions;
  let disbursementTxId = existing?.disbursementTxId;

  if (shouldDeposit) {
    const txId = disbursementTxId || uid();
    disbursementTxId = txId;
    const existingTx = data.transactions.find((t) => t.id === txId);
    const txPayload: Transaction = {
      id: txId,
      accountId: params.accountId,
      date: params.startDate,
      ...(existingTx?.time ? { time: existingTx.time } : { time: nowTime() }),
      description: `${cleanName} — Arhtiya Loan Disbursement`,
      kind: "income",
      amount: principal,
      splits: [],
      tags: [],
      includeInTotal: true,
      arhtiyaLoanId: loanId,
      arhtiyaLoanName: cleanName,
      arhtiyaPaymentType: "Arhtiya Loan Disbursement",
      createdAt: existingTx?.createdAt ?? new Date().toISOString(),
    };
    nextTransactions = existingTx
      ? nextTransactions.map((t) => (t.id === txId ? txPayload : t))
      : [...nextTransactions, txPayload];
  } else if (disbursementTxId) {
    nextTransactions = nextTransactions.filter((t) => t.id !== disbursementTxId);
    disbursementTxId = undefined;
  }

  // Keep existing repayment transaction descriptions synced with updated loan name.
  nextTransactions = nextTransactions.map((t) =>
    t.arhtiyaLoanId === loanId && t.arhtiyaPaymentType === "Arhtiya Loan Repayment"
      ? {
          ...t,
          description: `${cleanName} — Arhtiya Loan Repayment`,
          arhtiyaLoanName: cleanName,
        }
      : t,
  );

  const nextLoan: ArhtiyaLoan = {
    id: loanId,
    name: cleanName,
    ...(cleanMerchant ? { merchantName: cleanMerchant } : {}),
    principal,
    startDate: params.startDate,
    endDate: params.endDate,
    ...(annualRate !== undefined ? { annualInterestRate: annualRate } : {}),
    interestAmount: interestAmount ?? 0,
    accountId: params.accountId,
    depositPrincipal: shouldDeposit,
    ...(disbursementTxId ? { disbursementTxId } : {}),
    payments: existing?.payments ?? [],
  };

  return {
    ...data,
    transactions: nextTransactions,
    arhtiyaLoans: existing
      ? loans.map((l) => (l.id === loanId ? nextLoan : l))
      : [...loans, nextLoan],
  };
}

export function recordArhtiyaPayment(
  data: FinanceData,
  params: {
    loanId: string;
    date: string;
    time?: string;
    principalAmount: number;
    interestAmount: number;
    accountId: string;
    note?: string;
  },
): FinanceData {
  const loans = data.arhtiyaLoans ?? [];
  const loan = loans.find((l) => l.id === params.loanId);
  if (!loan || !params.date) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;

  const remPrincipalCents = cents(arhtiyaPrincipalRemaining(loan));
  const principalCents = Math.max(0, Math.round(params.principalAmount * 100));
  const interestCents = Math.max(0, Math.round(params.interestAmount * 100));
  const totalCents = principalCents + interestCents;
  if (!(totalCents > 0) || principalCents > remPrincipalCents) return data;

  const principalPaid = principalCents / 100;
  const interestPaid = interestCents / 100;
  const totalPaid = totalCents / 100;
  const paymentId = uid();
  const txId = uid();
  const cleanNote = params.note?.trim() || undefined;
  const { time, createdAt } = nextDistinctTimestamp(
    data.transactions,
    new Date(),
    params.time?.trim() || undefined,
  );

  const payment: ArhtiyaLoanPayment = {
    id: paymentId,
    date: params.date,
    time,
    principalPaid,
    interestPaid,
    totalPaid,
    accountId: params.accountId,
    transactionId: txId,
    ...(cleanNote ? { note: cleanNote } : {}),
  };

  const tx: Transaction = {
    id: txId,
    accountId: params.accountId,
    date: params.date,
    time,
    description: `${loan.name} — Arhtiya Loan Repayment`,
    kind: "expense",
    amount: totalPaid,
    splits: [],
    tags: [],
    includeInTotal: true,
    arhtiyaLoanId: loan.id,
    arhtiyaLoanName: loan.name,
    arhtiyaPaymentId: paymentId,
    arhtiyaPaymentType: "Arhtiya Loan Repayment",
    ...(cleanNote ? { comment: cleanNote } : {}),
    createdAt,
  };

  return {
    ...data,
    transactions: [...data.transactions, tx],
    arhtiyaLoans: loans.map((l) =>
      l.id === loan.id ? { ...l, payments: [...l.payments, payment] } : l,
    ),
  };
}

export function updateArhtiyaPayment(
  data: FinanceData,
  params: {
    loanId: string;
    paymentId: string;
    date: string;
    time?: string;
    principalPaid: number;
    interestPaid: number;
    accountId: string;
    note?: string;
  },
): FinanceData {
  const loans = data.arhtiyaLoans ?? [];
  const loan = loans.find((l) => l.id === params.loanId);
  if (!loan || !params.date) return data;
  if (!params.accountId || !data.accounts.some((a) => a.id === params.accountId)) return data;
  const target = loan.payments.find((p) => p.id === params.paymentId);
  if (!target) return data;

  const otherPrincipalCents = loan.payments
    .filter((p) => p.id !== target.id)
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const maxPrincipalCents = Math.max(0, cents(loan.principal) - otherPrincipalCents);

  const nextPrincipalCents = Math.max(0, Math.round(params.principalPaid * 100));
  const nextInterestCents = Math.max(0, Math.round(params.interestPaid * 100));
  const nextTotalCents = nextPrincipalCents + nextInterestCents;
  if (!(nextTotalCents > 0) || nextPrincipalCents > maxPrincipalCents) return data;

  const nextPrincipalPaid = nextPrincipalCents / 100;
  const nextInterestPaid = nextInterestCents / 100;
  const nextTotalPaid = nextTotalCents / 100;
  const cleanNote = params.note?.trim() || undefined;
  const nextTime = params.time?.trim() || target.time;

  const nextPayments = loan.payments.map((p) => {
    if (p.id !== target.id) return p;
    const { note: _oldNote, time: _oldTime, ...rest } = p;
    return {
      ...rest,
      date: params.date,
      ...(nextTime ? { time: nextTime } : {}),
      principalPaid: nextPrincipalPaid,
      interestPaid: nextInterestPaid,
      totalPaid: nextTotalPaid,
      accountId: params.accountId,
      ...(cleanNote ? { note: cleanNote } : {}),
    };
  });

  const nextTransactions = data.transactions.map((t) => {
    const isMatch =
      (target.transactionId && t.id === target.transactionId) || t.arhtiyaPaymentId === target.id;
    if (!isMatch) return t;
    const { comment: _oldComment, ...txRest } = t;
    return {
      ...txRest,
      accountId: params.accountId,
      date: params.date,
      ...(nextTime ? { time: nextTime } : {}),
      amount: nextTotalPaid,
      ...(cleanNote ? { comment: cleanNote } : {}),
    };
  });

  return {
    ...data,
    transactions: nextTransactions,
    arhtiyaLoans: loans.map((l) => (l.id === loan.id ? { ...l, payments: nextPayments } : l)),
  };
}

export function deleteArhtiyaPayment(
  data: FinanceData,
  loanId: string,
  paymentId: string,
): FinanceData {
  const loans = data.arhtiyaLoans ?? [];
  const loan = loans.find((l) => l.id === loanId);
  if (!loan) return data;
  const target = loan.payments.find((p) => p.id === paymentId);
  if (!target) return data;

  const nextPayments = loan.payments.filter((p) => p.id !== paymentId);
  const nextTransactions = data.transactions.filter((t) => {
    const isMatch =
      (target.transactionId && t.id === target.transactionId) || t.arhtiyaPaymentId === target.id;
    return !isMatch;
  });

  return {
    ...data,
    transactions: nextTransactions,
    arhtiyaLoans: loans.map((l) => (l.id === loan.id ? { ...l, payments: nextPayments } : l)),
  };
}

export function deleteArhtiyaLoan(data: FinanceData, loanId: string): FinanceData {
  const loans = data.arhtiyaLoans ?? [];
  const loan = loans.find((l) => l.id === loanId);
  if (!loan || loan.payments.length > 0) return data;
  const next = moveToTrash(data, "arhtiyaLoan", loanId);
  if (loan.disbursementTxId) {
    return {
      ...next,
      transactions: next.transactions.filter((t) => t.id !== loan.disbursementTxId),
    };
  }
  return next;
}
