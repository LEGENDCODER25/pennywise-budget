export type AccountType = "checking" | "savings" | "credit" | "cash" | "loan";

export const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: "checking", label: "Checking" },
  { value: "savings", label: "Savings" },
  { value: "credit", label: "Credit Card" },
  { value: "cash", label: "Cash" },
  { value: "loan", label: "Loan" },
];

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  /** Signed: money owed (credit card, loan) is negative. */
  openingBalance: number;
}
export interface Subcategory {
  id: string;
  name: string;
}
export interface Category {
  id: string;
  name: string;
  subcategories: Subcategory[];
}
export interface Split {
  categoryId: string;
  subcategoryId?: string;
  amount: number;
}
export type TxKind = "expense" | "income";
export interface Transaction {
  id: string;
  accountId: string;
  date: string;
  description: string;
  kind: TxKind;
  amount: number;
  splits: Split[];
  tags: string[];
  debtId?: string;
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
}
export interface FinanceData {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  debts: Debt[];
}

export const uid = () => crypto.randomUUID();
export const cents = (n: number) => Math.round(n * 100);

export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export function splitRemaining(total: number, splits: Pick<Split, "amount">[]) {
  return (cents(total) - splits.reduce((s, x) => s + cents(x.amount), 0)) / 100;
}

export function validateSplits(total: number, splits: Split[]): string | null {
  if (!(total > 0)) return "Enter a total amount greater than zero.";
  if (splits.length === 0) return "Choose a category.";
  if (splits.some((s) => !s.categoryId)) return "Every line needs a category.";
  if (splits.some((s) => !(s.amount > 0))) return "Every split line needs an amount greater than zero.";
  const rem = splitRemaining(total, splits);
  if (rem !== 0)
    return rem > 0 ? `${money(rem)} still unassigned.` : `Splits exceed the total by ${money(-rem)}.`;
  return null;
}

const signed = (t: Transaction) => (t.kind === "income" ? t.amount : -t.amount);

export function accountBalance(data: FinanceData, accountId: string) {
  const acc = data.accounts.find((a) => a.id === accountId);
  const flow = data.transactions
    .filter((t) => t.accountId === accountId)
    .reduce((s, t) => s + cents(signed(t)), 0);
  return (cents(acc?.openingBalance ?? 0) + flow) / 100;
}

export function debtPaid(data: FinanceData, debtId: string) {
  return (
    data.transactions
      .filter((t) => t.debtId === debtId && t.kind === "expense")
      .reduce((s, t) => s + cents(t.amount), 0) / 100
  );
}

export function debtRemaining(data: FinanceData, debtId: string) {
  const d = data.debts.find((x) => x.id === debtId);
  if (!d) return 0;
  return Math.max(0, (cents(d.startingBalance) - cents(debtPaid(data, debtId))) / 100);
}

export function netWorth(data: FinanceData) {
  let assets = 0;
  let liabilities = 0;
  for (const a of data.accounts) {
    const b = cents(accountBalance(data, a.id));
    if (b >= 0) assets += b;
    else liabilities += -b;
  }
  for (const d of data.debts) liabilities += cents(debtRemaining(data, d.id));
  return { assets: assets / 100, liabilities: liabilities / 100, net: (assets - liabilities) / 100 };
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
    if (t.kind !== "expense") continue;
    for (const s of t.splits) {
      const sub = map.get(s.categoryId) ?? new Map<string, number>();
      const key = s.subcategoryId ?? "";
      sub.set(key, (sub.get(key) ?? 0) + cents(s.amount));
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

export interface LedgerFilter {
  account?: string;
  category?: string;
  tag?: string;
}

export function filterTransactions(data: FinanceData, f: LedgerFilter) {
  return data.transactions
    .filter((t) => !f.account || t.accountId === f.account)
    .filter((t) => !f.category || t.splits.some((s) => s.categoryId === f.category))
    .filter((t) => !f.tag || t.tags.includes(f.tag))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function allTags(data: FinanceData) {
  return [...new Set(data.transactions.flatMap((t) => t.tags))].sort();
}

export function categoryLabel(data: FinanceData, s: Split) {
  const c = data.categories.find((x) => x.id === s.categoryId);
  const sub = c?.subcategories.find((x) => x.id === s.subcategoryId);
  return sub ? `${c?.name} › ${sub.name}` : (c?.name ?? "—");
}

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCSV(data: FinanceData, txs = data.transactions) {
  const head = ["Date", "Description", "Account", "Type", "Total", "Category", "Subcategory", "Split amount", "Tags", "Debt"];
  const rows = [head];
  for (const t of txs) {
    const acc = data.accounts.find((a) => a.id === t.accountId)?.name ?? "";
    const debt = data.debts.find((d) => d.id === t.debtId)?.name ?? "";
    for (const s of t.splits) {
      const c = data.categories.find((x) => x.id === s.categoryId);
      const sub = c?.subcategories.find((x) => x.id === s.subcategoryId);
      rows.push([t.date, t.description, acc, t.kind, t.amount.toFixed(2), c?.name ?? "", sub?.name ?? "", s.amount.toFixed(2), t.tags.join("; "), debt]);
    }
  }
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}

export function emptyData(): FinanceData {
  return { accounts: [], categories: [], transactions: [], debts: [] };
}

export function sampleData(): FinanceData {
  const sub = (name: string) => ({ id: uid(), name });
  const food = { id: uid(), name: "Food", subcategories: [sub("Groceries"), sub("Dining Out")] };
  const home = { id: uid(), name: "Housing", subcategories: [sub("Rent"), sub("Utilities")] };
  const trans = { id: uid(), name: "Transport", subcategories: [sub("Fuel"), sub("Transit")] };
  const income = { id: uid(), name: "Income", subcategories: [sub("Salary"), sub("Side work")] };
  const debtCat = { id: uid(), name: "Debt Payments", subcategories: [sub("Loan"), sub("Credit card")] };
  const checking: Account = { id: uid(), name: "Everyday Checking", type: "checking", openingBalance: 2400 };
  const savings: Account = { id: uid(), name: "Rainy Day Savings", type: "savings", openingBalance: 8200 };
  const card: Account = { id: uid(), name: "Rewards Card", type: "credit", openingBalance: -640 };
  const cash: Account = { id: uid(), name: "Wallet", type: "cash", openingBalance: 120 };
  const car: Debt = { id: uid(), name: "Car loan", lender: "Northside Credit Union", principal: 18000, interestRate: 6.4, minimumPayment: 345, startingBalance: 11250 };
  const d = new Date();
  const day = (n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - n).toISOString().slice(0, 10);
  const s = (c: Category, i: number | null, amount: number): Split =>
    i === null ? { categoryId: c.id, amount } : { categoryId: c.id, subcategoryId: c.subcategories[i]!.id, amount };
  const tx = (accountId: string, n: number, description: string, kind: TxKind, amount: number, splits: Split[], tags: string[] = [], debtId?: string): Transaction => ({
    id: uid(), accountId, date: day(n), description, kind, amount, splits, tags, ...(debtId ? { debtId } : {}),
  });
  return {
    accounts: [checking, savings, card, cash],
    categories: [food, home, trans, income, debtCat],
    debts: [car],
    transactions: [
      tx(checking.id, 1, "Paycheck", "income", 3100, [s(income, 0, 3100)]),
      tx(checking.id, 2, "Rent — December", "expense", 1450, [s(home, 0, 1450)]),
      tx(card.id, 3, "Market Hall run", "expense", 132.4, [s(food, 0, 98.4), s(home, 1, 34)], ["household"]),
      tx(card.id, 5, "Dinner with Sam", "expense", 64.2, [s(food, 1, 64.2)], ["social"]),
      tx(cash.id, 6, "Bus pass", "expense", 45, [s(trans, 1, 45)]),
      tx(checking.id, 7, "Car loan payment", "expense", 345, [s(debtCat, 0, 345)], [], car.id),
      tx(card.id, 9, "Gas station", "expense", 52.75, [s(trans, 0, 52.75)], ["roadtrip"]),
      tx(checking.id, 12, "Electric bill", "expense", 88.3, [s(home, 1, 88.3)]),
      tx(checking.id, 14, "Logo design gig", "income", 400, [s(income, 1, 400)], ["freelance"]),
    ],
  };
}
