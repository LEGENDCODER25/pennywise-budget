import { describe, expect, it } from "vitest";
import {
  accountBalance,
  accountEffect,
  accountSplitRemaining,
  accountStatementCycles,
  addYearsYmd,
  applyAtmMoneyInput,
  applyDefaultSetup,
  arhtiyaInterestRemaining,
  arhtiyaLoanDays,
  arhtiyaPrincipalRemaining,
  arhtiyaTotalDueRemaining,
  buildBackupPayload,
  bulkDeleteAccounts,
  bulkDeleteCategories,
  bulkDeleteTransactions,
  calculateArhtiyaInterest,
  calculateArhtiyaRateFromInterest,
  calculateCropAccruedInterest,
  calculateImpliedAnnualRate,
  canDeleteCropLimitPayment,
  canReturn,
  cropLimitActiveBalance,
  cropLimitAvailableLimit,
  cropLimitDisplayRate,
  cropLimitExpiryDate,
  cropLimitIncludedTotal,
  cropLimitMaturityDate,
  cropLimitNextInterestDueDate,
  cropLimitSanctionedLimit,
  cropLimitUsedPrincipal,
  CURRENCIES,
  debtRemaining,
  DEFAULT_ACCOUNTS,
  DEFAULT_CATEGORIES,
  DEFAULT_CROP_REVOLVING_YEARS,
  deleteArhtiyaLoan,
  deleteArhtiyaPayment,
  deleteCropLimitPayment,
  deleteForever,
  effectiveSetupMode,
  emptyData,
  filterTransactions,
  filterTransactionsByDateRange,
  formatTxDateTime,
  hashPin,
  importCsv,
  importGenericJson,
  incomeTotal,
  isAutoBackupDue,
  isPin,
  lentEntries,
  lentRemaining,
  mergeVisibleOrder,
  money,
  monthlyReport,
  moveAllToTrash,
  moveItem,
  moveToTrash,
  netWorth,
  nextDueDate,
  nowTime,
  payCropLimitInterest,
  payableOwed,
  personAccountOptions,
  personAccountSummaries,
  previewBulkDeleteAccounts,
  previewBulkDeleteCategories,
  previewBulkDeleteTransactions,
  purgeTrash,
  recordArhtiyaPayment,
  renewCropLimit,
  reportSummary,
  restoreFromTrash,
  returnedAmount,
  returnedOnSplit,
  returnOneSplit,
  returnSplits,
  runningBalances,
  saveArhtiyaLoan,
  searchAll,
  setActiveCurrency,
  settleCropLimit,
  signed,
  sortTransactionsDesc,
  spendingBreakdown,
  splitLentId,
  statementPeriodForDate,
  statementPeriodLabelForTx,
  subcategoryTransactions,
  tagBreakdown,
  toCSV,
  totalBalance,
  transactionTouchesAccount,
  transferCropLimitToAccount,
  trashDaysLeft,
  TRASH_DAYS,
  updateArhtiyaPayment,
  updateCropLimitPayment,
  validateAccountSplits,
  validateCollection,
  validateReturn,
  validateSplits,
  validateTransfer,
  visibleAccounts,
  visibleCategories,
  adjustStockQuantity,
  type FinanceData,
  type Transaction,
} from "@/lib/finance";

function data(): FinanceData {
  return {
    ...emptyData(),
    accounts: [
      { id: "chk", name: "Checking", type: "checking", openingBalance: 1000 },
      { id: "cc", name: "Card", type: "credit", openingBalance: -200 },
    ],
    debts: [
      {
        id: "loan",
        name: "Car",
        lender: "Bank",
        principal: 10000,
        interestRate: 5,
        minimumPayment: 300,
        startingBalance: 5000,
      },
    ],
    transactions: [
      {
        id: "1",
        accountId: "chk",
        date: "2026-01-01",
        description: "Pay",
        kind: "income",
        amount: 500,
        splits: [{ categoryId: "c", amount: 500 }],
        tags: [],
      },
      {
        id: "2",
        accountId: "chk",
        date: "2026-01-02",
        description: "Loan",
        kind: "expense",
        amount: 300,
        splits: [{ categoryId: "c", amount: 300 }],
        tags: [],
        debtId: "loan",
      },
    ],
  };
}

describe("split validation", () => {
  it("accepts splits that add up to the total", () => {
    expect(
      validateSplits(100, [
        { categoryId: "a", amount: 60.1 },
        { categoryId: "b", amount: 39.9 },
      ]),
    ).toBeNull();
  });
  it("rejects splits that fall short of or exceed the total", () => {
    expect(validateSplits(100, [{ categoryId: "a", amount: 60 }])).toMatch(/unassigned/);
    expect(
      validateSplits(100, [
        { categoryId: "a", amount: 60 },
        { categoryId: "b", amount: 50 },
      ]),
    ).toMatch(/exceed/);
  });
});

describe("balances", () => {
  it("account balance is opening plus income minus expenses", () => {
    expect(accountBalance(data(), "chk")).toBe(1200);
  });
  it("linked loan payments reduce the debt's remaining balance", () => {
    expect(debtRemaining(data(), "loan")).toBe(4700);
  });
  it("net worth is account balances minus card balances and remaining debts", () => {
    expect(netWorth(data())).toEqual({ assets: 1200, liabilities: 4900, net: -3700 });
  });
});

describe("extended finance rules", () => {
  const fixture = (): FinanceData => ({
    ...data(),
    categories: [
      { id: "c", name: "Food", subcategories: [{ id: "groceries", name: "Groceries" }] },
    ],
    transactions: [
      {
        id: "expense",
        accountId: "chk",
        date: "2026-12-06",
        description: "Shop",
        kind: "expense",
        amount: 100,
        splits: [{ categoryId: "c", subcategoryId: "groceries", amount: 100 }],
        tags: ["home", "weekly"],
      },
    ],
  });
  it.each(["refund", "reimbursement"] as const)(
    "%s subtracts from spending and is not income",
    (kind) => {
      const d = fixture();
      d.transactions.push({
        id: "return",
        accountId: "chk",
        date: "2026-12-06",
        description: "Return",
        kind,
        amount: 20,
        splits: [{ categoryId: "c", subcategoryId: "groceries", amount: 20 }],
        tags: ["home", "weekly"],
        originalExpenseId: "expense",
      });
      expect(spendingBreakdown(d)[0]?.total).toBe(80);
      expect(incomeTotal(d)).toBe(0);
      expect(accountBalance(d, "chk")).toBe(920);
      expect(tagBreakdown(d, "c", "groceries")).toEqual([
        { name: "home", total: 40 },
        { name: "weekly", total: 40 },
      ]);
    },
  );
  it("tags reconcile to subcategory and category totals, including odd cents", () => {
    const d = fixture();
    const t = d.transactions[0];
    if (!t) throw new Error("Missing fixture");
    t.amount = 10.01;
    t.splits = [{ categoryId: "c", subcategoryId: "groceries", amount: 10.01 }];
    expect(tagBreakdown(d, "c", "groceries")).toEqual([
      { name: "home", total: 5.01 },
      { name: "weekly", total: 5 },
    ]);
    expect(spendingBreakdown(d)[0]?.subs[0]?.total).toBe(10.01);
  });
  it("lent subtracts from the account, collections add back and reduce the pending balance", () => {
    const d = fixture();
    const before = netWorth(d).net;
    const chk = accountBalance(d, "chk");
    d.transactions.push({
      id: "lend",
      accountId: "chk",
      date: "2026-12-01",
      description: "Lent to Sam",
      kind: "lent",
      amount: 200,
      splits: [],
      tags: [],
      borrower: "Sam",
    });
    expect(accountBalance(d, "chk")).toBe(chk - 200);
    expect(lentRemaining(d, "lend")).toBe(200);
    expect(netWorth(d).net).toBe(before);
    expect(incomeTotal(d)).toBe(0);
    expect(validateCollection(d, "lend", "cc", 50)).toBeNull();
    expect(validateCollection(d, "lend", "chk", 201)).toMatch(/exceeds/);
    d.transactions.push({
      id: "col",
      accountId: "cc",
      date: "2026-12-06",
      description: "Collection",
      kind: "collection",
      amount: 50,
      splits: [],
      tags: [],
      lentId: "lend",
    });
    expect(lentRemaining(d, "lend")).toBe(150);
    expect(accountBalance(d, "cc")).toBe(-150);
    expect(netWorth(d).net).toBe(before);
    expect(spendingBreakdown(d)[0]?.total).toBe(100);
    expect(validateTransfer(d, "chk", "chk", 10)).not.toBeNull();
  });
  it("quick refund splits proportionally and reduces category net spending", () => {
    const d = fixture();
    const exp: Transaction = {
      id: "e",
      accountId: "chk",
      date: "2026-12-01",
      description: "Shop",
      kind: "expense",
      amount: 30,
      splits: [
        { categoryId: "a", amount: 20 },
        { categoryId: "b", amount: 10 },
      ],
      tags: [],
    };
    d.transactions = [exp];
    const splits = returnSplits(exp, 10);
    expect(splits.map((s) => s.amount)).toEqual([6.67, 3.33]);
    d.transactions.push({
      id: "r",
      accountId: "chk",
      date: "2026-12-02",
      description: "Refund",
      kind: "refund",
      amount: 10,
      splits,
      tags: [],
      originalExpenseId: "e",
    });
    const totals = Object.fromEntries(spendingBreakdown(d).map((b) => [b.categoryId, b.total]));
    expect(totals).toEqual({ a: 13.33, b: 6.67 });
    expect(returnedAmount(d, "e")).toBe(10);
    expect(validateReturn(d, exp, 20)).toBeNull();
    expect(validateReturn(d, exp, 20.01)).not.toBeNull();
  });
  it("credit/debit overrides change a single transaction's balance direction", () => {
    const d = fixture();
    const t = d.transactions[0];
    if (!t) throw new Error("Missing fixture");
    t.direction = "credit";
    expect(signed(t)).toBe(100);
    expect(accountBalance(d, "chk")).toBe(1100);
    expect(spendingBreakdown(d)[0]?.total).toBe(-100);
    t.kind = "income";
    t.direction = "debit";
    expect(signed(t)).toBe(-100);
    expect(accountBalance(d, "chk")).toBe(900);
  });
  it("excluded transactions stay in actual balances but not overall balance or stats", () => {
    const d = fixture();
    const t = d.transactions[0];
    if (!t) throw new Error("Missing fixture");
    t.includeInTotal = false;
    expect(accountBalance(d, "chk")).toBe(900);
    expect(accountBalance(d, "chk", true)).toBe(1000);
    expect(spendingBreakdown(d)).toEqual([]);
    expect(netWorth(d).assets).toBe(1000);
  });
  it("excluded accounts do not contribute to overall balance or stats", () => {
    const d = fixture();
    const a = d.accounts[0];
    if (!a) throw new Error("Missing fixture");
    a.includeInTotal = false;
    expect(netWorth(d).assets).toBe(0);
    expect(spendingBreakdown(d)).toEqual([]);
    expect(accountBalance(d, "chk")).toBe(900);
  });
  it("inventory quick adjustments cannot create negative stock", () => {
    expect(adjustStockQuantity(2, 1)).toBe(3);
    expect(adjustStockQuantity(2, -1)).toBe(1);
    expect(adjustStockQuantity(0.5, -1)).toBe(0);
  });
});

import { normalizeData as _norm } from "@/lib/finance";
describe("saved data migration", () => {
  it("keeps existing records and adds missing collections", () => {
    const d = _norm({ accounts: [{ id: "a", name: "Cash" }], extra: 1 });
    expect(d.accounts).toHaveLength(1);
    expect(d.stock).toEqual([]);
    expect((d as unknown as Record<string, unknown>)["extra"]).toBe(1);
  });
  it("rejects non-objects", () => {
    expect(() => _norm("nope")).toThrow();
  });
});

describe("purposes and split tags", () => {
  it("gives older saved data the default purpose list but keeps a saved one", () => {
    expect(_norm({ accounts: [] }).purposes.length).toBeGreaterThan(0);
    expect(_norm({ purposes: ["Travel"] }).purposes).toEqual(["Travel"]);
  });
});

describe("lending, borrowing, and loan exclusion from totalBalance", () => {
  it("excludes loans and payables from totalBalance, decreases on lent/payback, increases on collect/borrow", () => {
    const d: FinanceData = {
      ...emptyData(),
      accounts: [
        { id: "chk", name: "Checking", type: "checking", openingBalance: 1000 },
        { id: "car", name: "Car Loan", type: "loan", openingBalance: -15000 },
        {
          id: "pay",
          name: "Borrowed from Alex",
          type: "payable",
          openingBalance: 0,
          lender: "Alex",
        },
      ],
    };
    expect(totalBalance(d)).toBe(1000);
    expect(netWorth(d).liabilities).toBe(15000);

    // Borrow $300 into checking
    d.transactions.push({
      id: "borrow1",
      accountId: "pay",
      toAccountId: "chk",
      date: "2026-12-01",
      description: "Borrowed — Alex",
      kind: "transfer",
      amount: 300,
      splits: [],
      tags: [],
    });
    expect(totalBalance(d)).toBe(1300);
    expect(payableOwed(d, "pay")).toBe(300);

    // Payback $100 from checking to payable
    d.transactions.push({
      id: "payback1",
      accountId: "chk",
      toAccountId: "pay",
      date: "2026-12-02",
      description: "Payback — Alex",
      kind: "transfer",
      amount: 100,
      splits: [],
      tags: [],
      comment: "First installment",
    });
    expect(totalBalance(d)).toBe(1200);
    expect(payableOwed(d, "pay")).toBe(200);

    // Lend $250 from checking
    d.transactions.push({
      id: "lent1",
      accountId: "chk",
      date: "2026-12-03",
      description: "Lent to Pat",
      kind: "lent",
      amount: 250,
      splits: [],
      tags: [],
      borrower: "Pat",
    });
    expect(totalBalance(d)).toBe(950);

    // Collect $50 back with comment
    d.transactions.push({
      id: "col1",
      accountId: "chk",
      date: "2026-12-04",
      description: "Collection — Pat",
      kind: "collection",
      amount: 50,
      splits: [],
      tags: [],
      lentId: "lent1",
      borrower: "Pat",
      comment: "Cash back",
    });
    expect(totalBalance(d)).toBe(1000);
  });
});

describe("split returns and credit return validation", () => {
  it("applies return to selected split category and blocks over-returns on that split", () => {
    const d = data();
    const exp: Transaction = {
      id: "split-exp",
      accountId: "chk",
      date: "2026-12-01",
      description: "Store run",
      kind: "expense",
      amount: 100,
      splits: [
        { categoryId: "food", subcategoryId: "groceries", amount: 70 },
        { categoryId: "home", subcategoryId: "supplies", amount: 30 },
      ],
      tags: [],
    };
    d.transactions = [exp];

    expect(canReturn(exp)).toBe(true);
    expect(validateReturn(d, exp, 31, 1)).toMatch(/Only \$30\.00/);
    expect(validateReturn(d, exp, 20, 1)).toBeNull();

    const retSplits = returnOneSplit(exp, 1, 20);
    expect(retSplits).toEqual([{ categoryId: "home", subcategoryId: "supplies", amount: 20 }]);

    d.transactions.push({
      id: "ret1",
      accountId: "chk",
      date: "2026-12-02",
      description: "Refund",
      kind: "refund",
      amount: 20,
      splits: retSplits,
      tags: [],
      originalExpenseId: "split-exp",
    });

    expect(returnedOnSplit(d, exp, 0)).toBe(0);
    expect(returnedOnSplit(d, exp, 1)).toBe(20);
    expect(validateReturn(d, exp, 11, 1)).toMatch(/Only \$10\.00/);
    expect(validateReturn(d, exp, 10, 1)).toBeNull();
  });

  it("blocks refunds and reimbursements on credit transactions", () => {
    const d = data();
    const creditExp: Transaction = {
      id: "cred-exp",
      accountId: "chk",
      date: "2026-12-01",
      description: "Credit adjustment",
      kind: "expense",
      direction: "credit",
      amount: 50,
      splits: [{ categoryId: "c", amount: 50 }],
      tags: [],
    };
    expect(canReturn(creditExp)).toBe(false);
    expect(validateReturn(d, creditExp, 10)).toMatch(/Credit/);
  });
});

describe("running balances, ordering, trash, search, reports, and imports", () => {
  it("computes chronological running balance after each transaction", () => {
    const d = data();
    const map = runningBalances(d, "chk");
    expect(map.get("1")).toBe(1500);
    expect(map.get("2")).toBe(1200);
  });

  it("reorders accounts and categories cleanly with moveItem", () => {
    expect(moveItem(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b", "c"], 0, -1)).toEqual(["a", "b", "c"]);
    expect(moveItem(["a", "b", "c"], 1, 1)).toEqual(["a", "c", "b"]);
  });

  it("moves items to trash, restores, hashes PIN, and auto-purges after 15 days", async () => {
    const d = data();
    const now = new Date("2026-12-10T00:00:00Z");
    const trashed = moveToTrash(d, "transaction", "1", now);
    expect(trashed.transactions).toHaveLength(1);
    expect(trashed.trash).toHaveLength(1);
    expect(trashDaysLeft(trashed.trash[0]!, now)).toBe(TRASH_DAYS);

    const restored = restoreFromTrash(trashed, trashed.trash[0]!.id);
    expect(restored.transactions).toHaveLength(2);
    expect(restored.trash).toHaveLength(0);

    const stillKept = purgeTrash(trashed, new Date("2026-12-24T00:00:00Z"));
    expect(stillKept.trash).toHaveLength(1);

    const expired = purgeTrash(trashed, new Date("2026-12-26T00:00:00Z"));
    expect(expired.trash).toHaveLength(0);

    const deleted = deleteForever(trashed, trashed.trash[0]!.id);
    expect(deleted.trash).toHaveLength(0);

    expect(isPin("1234")).toBe(true);
    expect(isPin("12a4")).toBe(false);
    const h1 = await hashPin("1234");
    const h2 = await hashPin("1234");
    const h3 = await hashPin("4321");
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it("searches across transactions, comments, categories, and accounts", () => {
    const d = data();
    d.categories = [{ id: "c", name: "Groceries", subcategories: [{ id: "s1", name: "Organic" }] }];
    d.transactions[0]!.comment = "Bonus check memo";
    expect(searchAll(d, "bonus").transactions.map((t) => t.id)).toEqual(["1"]);
    expect(searchAll(d, "organic").categories.map((c) => c.id)).toEqual(["c"]);
    expect(searchAll(d, "checking").accounts.map((a) => a.id)).toEqual(["chk"]);
  });

  it("summarizes monthly reports and imports CSV and generic JSON", () => {
    const d = data();
    const rep = monthlyReport(d, "2026-01");
    expect(rep.income).toBe(500);
    expect(rep.spent).toBe(300);
    expect(rep.net).toBe(200);

    const csv =
      "Date,Description,Amount,Category,Notes\n2026-12-01,Coffee,-4.50,Dining,Morning latte\n2026-12-02,Salary,1000,Work,Pay";
    const csvRes = importCsv(d, csv, "chk");
    expect(csvRes.added).toBe(2);
    expect(csvRes.skipped).toBe(0);
    expect(csvRes.data.transactions.some((t) => t.comment === "Morning latte")).toBe(true);

    const jsonRes = importGenericJson(
      d,
      [{ date: "2026-12-05", description: "Bookstore", amount: -19.99, category: "Books" }],
      "chk",
    );
    expect(jsonRes.added).toBe(1);
    expect(jsonRes.data.categories.some((c) => c.name === "Books")).toBe(true);
  });
});

describe("split expenses linked to Lent and subcategory transaction drilldown", () => {
  it("tracks split-lent receivables separately from spending while deducting the full expense from the account", () => {
    const d: FinanceData = {
      ...emptyData(),
      accounts: [{ id: "chk", name: "Checking", type: "checking", openingBalance: 500 }],
      categories: [
        { id: "food", name: "Food", subcategories: [{ id: "dinner", name: "Dining Out" }] },
      ],
      transactions: [],
    };

    expect(
      validateSplits(100, [
        { categoryId: "food", subcategoryId: "dinner", amount: 30 },
        { categoryId: "", amount: 70, isLent: true, borrower: "" },
      ]),
    ).toMatch(/borrower/i);

    const splitExp: Transaction = {
      id: "tx-dinner",
      accountId: "chk",
      date: "2026-12-06",
      description: "Group dinner",
      kind: "expense",
      amount: 100,
      splits: [
        { categoryId: "food", subcategoryId: "dinner", amount: 30 },
        { categoryId: "", amount: 70, isLent: true, borrower: "Sam", lentId: "lent-sam-1" },
      ],
      tags: [],
    };
    d.transactions.push(splitExp);

    expect(accountBalance(d, "chk")).toBe(400);
    expect(totalBalance(d)).toBe(400);
    expect(spendingBreakdown(d)).toEqual([
      {
        categoryId: "food",
        name: "Food",
        total: 30,
        subs: [{ id: "dinner", name: "Dining Out", total: 30 }],
      },
    ]);

    const entries = lentEntries(d);
    expect(entries).toHaveLength(1);
    expect(entries[0]?.id).toBe("lent-sam-1");
    expect(entries[0]?.fromSplit).toBe(true);
    expect(entries[0]?.borrower).toBe("Sam");
    expect(lentRemaining(d, splitLentId("tx-dinner", 1, splitExp.splits[1]!))).toBe(70);
    // Net worth: $400 cash + $70 receivable = $470
    expect(netWorth(d).net).toBe(470);
    // Return splits only apportion non-lent lines
    expect(returnSplits(splitExp, 15)).toEqual([
      { categoryId: "food", subcategoryId: "dinner", amount: 15 },
    ]);

    // Collect $50 of the $70 lent split
    expect(validateCollection(d, "lent-sam-1", "chk", 80)).toMatch(/exceeds/);
    expect(validateCollection(d, "lent-sam-1", "chk", 50)).toBeNull();
    d.transactions.push({
      id: "col-sam",
      accountId: "chk",
      date: "2026-12-07",
      description: "Collection — Sam",
      kind: "collection",
      amount: 50,
      splits: [],
      tags: [],
      lentId: "lent-sam-1",
      borrower: "Sam",
    });

    expect(accountBalance(d, "chk")).toBe(450);
    expect(lentRemaining(d, "lent-sam-1")).toBe(20);
    expect(netWorth(d).net).toBe(470);

    const rep = reportSummary(d, d.transactions);
    expect(rep.spent).toBe(30);
    expect(rep.lent).toBe(70);
    expect(rep.collected).toBe(50);
  });

  it("lists individual underlying transactions per subcategory including refunds and excluding isLent splits", () => {
    const d: FinanceData = {
      ...emptyData(),
      accounts: [{ id: "chk", name: "Checking", type: "checking", openingBalance: 1000 }],
      categories: [
        {
          id: "food",
          name: "Food",
          subcategories: [
            { id: "groc", name: "Groceries" },
            { id: "dine", name: "Dining Out" },
          ],
        },
      ],
      transactions: [
        {
          id: "t1",
          accountId: "chk",
          date: "2026-12-01",
          description: "Market haul",
          kind: "expense",
          amount: 80,
          splits: [
            { categoryId: "food", subcategoryId: "groc", amount: 55 },
            { categoryId: "food", subcategoryId: "dine", amount: 25 },
          ],
          tags: [],
        },
        {
          id: "t2",
          accountId: "chk",
          date: "2026-12-03",
          description: "Spoiled milk refund",
          kind: "refund",
          amount: 10,
          splits: [{ categoryId: "food", subcategoryId: "groc", amount: 10 }],
          tags: [],
          originalExpenseId: "t1",
        },
        {
          id: "t3",
          accountId: "chk",
          date: "2026-12-04",
          description: "Shared lunch",
          kind: "expense",
          amount: 40,
          splits: [
            { categoryId: "food", subcategoryId: "dine", amount: 20 },
            { categoryId: "", amount: 20, isLent: true, borrower: "Pat" },
          ],
          tags: [],
        },
      ],
    };

    const grocTxs = subcategoryTransactions(d, "food", "groc");
    expect(grocTxs.map((r) => [r.tx.id, r.spentAmount])).toEqual([
      ["t2", -10],
      ["t1", 55],
    ]);

    const dineTxs = subcategoryTransactions(d, "food", "dine");
    expect(dineTxs.map((r) => [r.tx.id, r.spentAmount])).toEqual([
      ["t3", 20],
      ["t1", 25],
    ]);
  });
});

describe("custom date range reports and universal Trashbin", () => {
  it("filters transactions and computes reportSummary over a custom date range", () => {
    const d: FinanceData = {
      ...emptyData(),
      accounts: [{ id: "chk", name: "Checking", type: "checking", openingBalance: 1000 }],
      categories: [{ id: "food", name: "Food", subcategories: [] }],
      transactions: [
        {
          id: "a",
          accountId: "chk",
          date: "2026-11-28",
          description: "Before range",
          kind: "expense",
          amount: 50,
          splits: [{ categoryId: "food", amount: 50 }],
          tags: [],
        },
        {
          id: "b",
          accountId: "chk",
          date: "2026-12-02",
          description: "In range income",
          kind: "income",
          amount: 400,
          splits: [{ categoryId: "food", amount: 400 }],
          tags: [],
        },
        {
          id: "c",
          accountId: "chk",
          date: "2026-12-10",
          description: "In range expense",
          kind: "expense",
          amount: 120,
          splits: [{ categoryId: "food", amount: 120 }],
          tags: [],
        },
        {
          id: "d",
          accountId: "chk",
          date: "2026-12-20",
          description: "After range",
          kind: "expense",
          amount: 75,
          splits: [{ categoryId: "food", amount: 75 }],
          tags: [],
        },
      ],
    };

    const ranged = filterTransactionsByDateRange(d.transactions, "2026-12-01", "2026-12-15");
    expect(ranged.map((t) => t.id)).toEqual(["b", "c"]);
    const summary = reportSummary(d, ranged);
    expect(summary.income).toBe(400);
    expect(summary.spent).toBe(120);
    expect(summary.net).toBe(280);
  });

  it("moves debts, budgets, stock, recurring rules, purposes, subcategories, and bulk clear into Trashbin and restores them", () => {
    const d: FinanceData = {
      ...data(),
      categories: [
        { id: "food", name: "Food", subcategories: [{ id: "groc", name: "Groceries" }] },
      ],
      budgets: [{ categoryId: "food", amount: 300 }],
      stock: [{ id: "s1", name: "Coffee beans", unit: "kg", quantity: 2 }],
      recurring: [
        {
          id: "r1",
          frequency: "monthly",
          nextDate: "2027-01-01",
          template: {
            accountId: "chk",
            description: "Rent",
            kind: "expense",
            amount: 1000,
            splits: [{ categoryId: "food", amount: 1000 }],
            tags: [],
          },
        },
      ],
      settings: { language: "en", pinHash: "abc123" },
    };

    let state = moveToTrash(d, "debt", "loan");
    state = moveToTrash(state, "budget", "food");
    state = moveToTrash(state, "stock", "s1");
    state = moveToTrash(state, "recurring", "r1");
    state = moveToTrash(state, "purpose", "Personal");
    state = moveToTrash(state, "subcategory", "groc");

    expect(state.debts).toHaveLength(0);
    expect(state.budgets).toHaveLength(0);
    expect(state.stock).toHaveLength(0);
    expect(state.recurring).toHaveLength(0);
    expect(state.purposes).not.toContain("Personal");
    expect(state.categories[0]?.subcategories).toHaveLength(0);
    expect(state.trash).toHaveLength(6);

    for (const entry of [...state.trash]) {
      state = restoreFromTrash(state, entry.id);
    }
    expect(state.debts).toHaveLength(1);
    expect(state.budgets).toHaveLength(1);
    expect(state.stock).toHaveLength(1);
    expect(state.recurring).toHaveLength(1);
    expect(state.purposes).toContain("Personal");
    expect(state.categories[0]?.subcategories).toHaveLength(1);
    expect(state.trash).toHaveLength(0);

    const cleared = moveAllToTrash(state);
    expect(cleared.accounts).toHaveLength(0);
    expect(cleared.categories).toHaveLength(0);
    expect(cleared.transactions).toHaveLength(0);
    expect(cleared.debts).toHaveLength(0);
    expect(cleared.stock).toHaveLength(0);
    expect(cleared.budgets).toHaveLength(0);
    expect(cleared.recurring).toHaveLength(0);
    expect(cleared.settings.pinHash).toBe("abc123");
    expect(cleared.trash.length).toBeGreaterThanOrEqual(8);
  });
});

describe("credit card dates, opening balance recalculation, and auto-backup", () => {
  it("computes upcoming statement and due dates for credit cards and preserves them in normalizeData", () => {
    expect(nextDueDate(5, "2026-12-10")).toBe("2027-01-05");
    expect(nextDueDate(25, "2026-12-10")).toBe("2026-12-25");
    expect(nextDueDate(31, "2026-02-10")).toBe("2026-02-28");

    const normalized = _norm({
      accounts: [
        {
          id: "cc1",
          name: "Visa",
          type: "credit",
          openingBalance: -150,
          statementDay: 5,
          dueDay: 25,
        },
      ],
    });
    expect(normalized.accounts[0]?.statementDay).toBe(5);
    expect(normalized.accounts[0]?.dueDay).toBe(25);
  });

  it("recalculates current and running balances when openingBalance is adjusted", () => {
    const d = data();
    expect(accountBalance(d, "chk")).toBe(1200);
    expect(runningBalances(d, "chk").get("1")).toBe(1500);
    expect(runningBalances(d, "chk").get("2")).toBe(1200);

    const adjusted: FinanceData = {
      ...d,
      accounts: d.accounts.map((a) => (a.id === "chk" ? { ...a, openingBalance: 1500 } : a)),
    };
    expect(accountBalance(adjusted, "chk")).toBe(1700);
    expect(runningBalances(adjusted, "chk").get("1")).toBe(2000);
    expect(runningBalances(adjusted, "chk").get("2")).toBe(1700);
  });

  it("evaluates auto-backup schedule rules and builds valid backup payloads", () => {
    const now = new Date("2026-12-10T12:00:00.000Z");
    expect(isAutoBackupDue(undefined, now)).toBe(false);
    expect(isAutoBackupDue({ enabled: false, frequency: "daily" }, now)).toBe(false);
    expect(isAutoBackupDue({ enabled: true, frequency: "daily" }, now)).toBe(true);
    expect(isAutoBackupDue({ enabled: true, frequency: "on_change" }, now)).toBe(true);

    expect(
      isAutoBackupDue(
        { enabled: true, frequency: "daily", lastBackupAt: "2026-12-10T01:00:00.000Z" },
        now,
      ),
    ).toBe(false);
    expect(
      isAutoBackupDue(
        { enabled: true, frequency: "daily", lastBackupAt: "2026-12-09T11:59:59.000Z" },
        now,
      ),
    ).toBe(true);

    expect(
      isAutoBackupDue(
        { enabled: true, frequency: "weekly", lastBackupAt: "2026-12-05T12:00:00.000Z" },
        now,
      ),
    ).toBe(false);
    expect(
      isAutoBackupDue(
        { enabled: true, frequency: "weekly", lastBackupAt: "2026-12-03T11:59:59.000Z" },
        now,
      ),
    ).toBe(true);

    const d = data();
    d.settings.autoBackup = { enabled: true, frequency: "weekly", folderName: "Backups" };
    const normalized = _norm(JSON.parse(buildBackupPayload(d, now)));
    expect(normalized.settings.autoBackup).toEqual({
      enabled: true,
      frequency: "weekly",
      folderName: "Backups",
    });
  });
});

import { originalTransaction, relatedTransactions } from "@/lib/transaction-links";
describe("person account consolidation and dual collection", () => {
  it("consolidates multiple lent, split-lent, and borrowed transactions under one person account", () => {
    const d: FinanceData = {
      ...emptyData(),
      personAccounts: [
        { id: "p-abc", name: "abc" },
        { id: "p-bcd", name: "bcd" },
      ],
      accounts: [
        { id: "chk", name: "Checking", type: "checking", openingBalance: 500 },
        { id: "sav", name: "Savings", type: "savings", openingBalance: 100 },
        {
          id: "pay-abc",
          name: "abc Loan",
          type: "payable",
          openingBalance: 0,
          lender: "abc",
          personId: "p-abc",
        },
      ],
      categories: [{ id: "food", name: "Food", subcategories: [] }],
      transactions: [
        {
          id: "l1",
          accountId: "chk",
          date: "2026-12-01",
          description: "Coffee for abc",
          kind: "lent",
          amount: 10,
          splits: [],
          tags: [],
          borrower: "abc",
          personId: "p-abc",
        },
        {
          id: "l2",
          accountId: "chk",
          date: "2026-12-02",
          description: "Lunch split",
          kind: "expense",
          amount: 20,
          splits: [
            { categoryId: "food", amount: 15 },
            {
              categoryId: "",
              amount: 5,
              isLent: true,
              borrower: "abc",
              personId: "p-abc",
              lentId: "split-abc-1",
            },
          ],
          tags: [],
        },
        {
          id: "l3-legacy",
          accountId: "chk",
          date: "2026-12-03",
          description: "Single-line lent expense",
          kind: "expense",
          amount: 12,
          splits: [
            { categoryId: "", amount: 12, isLent: true, borrower: "bcd", lentId: "split-bcd-1" },
          ],
          tags: [],
        },
      ],
    };

    expect(
      validateSplits(12, [
        { categoryId: "", amount: 12, isLent: true, borrower: "bcd", personId: "p-bcd" },
      ]),
    ).toBeNull();

    const summaries = personAccountSummaries(d);
    expect(summaries).toHaveLength(2);
    const abc = summaries.find((p) => p.personId === "p-abc");
    const bcd = summaries.find((p) => p.personId === "p-bcd");
    expect(abc?.lentTotal).toBe(15);
    expect(abc?.lentRemaining).toBe(15);
    expect(abc?.netBalance).toBe(15);
    expect(abc?.transactionCount).toBe(2);
    expect(bcd?.lentRemaining).toBe(12);
    expect(personAccountOptions(d).map((o) => o.name)).toEqual(["abc", "bcd"]);

    // Borrow $4 from abc -> combined net balance becomes $15 - $4 = $11
    d.transactions.push({
      id: "bor-1",
      accountId: "pay-abc",
      toAccountId: "chk",
      date: "2026-12-04",
      description: "Borrowed — abc",
      kind: "transfer",
      amount: 4,
      splits: [],
      tags: [],
    });
    const abcAfterBorrow = personAccountSummaries(d).find((p) => p.personId === "p-abc");
    expect(abcAfterBorrow?.borrowedRemaining).toBe(4);
    expect(abcAfterBorrow?.netBalance).toBe(11);
    expect(abcAfterBorrow?.transactionCount).toBe(3);

    // Settle all lent entries for abc into Savings with comments, linking back to original transactions
    for (const entry of abcAfterBorrow!.lentEntries) {
      const rem = lentRemaining(d, entry.id);
      if (rem > 0) {
        d.transactions.push({
          id: `col-${entry.id}`,
          accountId: "sav",
          date: "2026-12-05",
          description: `Collection — ${abcAfterBorrow!.name}`,
          kind: "collection",
          amount: rem,
          splits: [],
          tags: [],
          lentId: entry.id,
          borrower: abcAfterBorrow!.name,
          personId: "p-abc",
          comment: "Settled all via bank transfer",
          includeInTotal: entry.includeInTotal,
        });
      }
    }

    expect(accountBalance(d, "sav")).toBe(115);
    const abcSettled = personAccountSummaries(d).find((p) => p.personId === "p-abc");
    expect(abcSettled?.lentRemaining).toBe(0);
    expect(abcSettled?.netBalance).toBe(-4);

    const colL1 = d.transactions.find((tx) => tx.id === "col-l1")!;
    const colL2 = d.transactions.find((tx) => tx.id === "col-split-abc-1")!;
    expect(originalTransaction(d, colL1)?.id).toBe("l1");
    expect(originalTransaction(d, colL2)?.id).toBe("l2");
    expect(
      relatedTransactions(
        d,
        d.transactions.find((tx) => tx.id === "l2")!,
      ).map((tx) => tx.id),
    ).toEqual(["col-split-abc-1"]);
  });
});

import { ALL_ICONS, encodeMonogram, parseMonogram, suggestCategoryIcon } from "@/lib/account-icons";
describe("ATM cents-first money input, badges, and category/subcategory icons", () => {
  it("always formats ATM cents-first input with 2 decimal places", () => {
    expect(applyAtmMoneyInput("1")).toBe("0.01");
    expect(applyAtmMoneyInput("15")).toBe("0.15");
    expect(applyAtmMoneyInput("151")).toBe("1.51");
    expect(applyAtmMoneyInput("0.001")).toBe("0.01");
    expect(applyAtmMoneyInput("0.015")).toBe("0.15");
    expect(applyAtmMoneyInput("0.151")).toBe("1.51");
    expect(applyAtmMoneyInput("12.34")).toBe("12.34");
    expect(applyAtmMoneyInput("")).toBe("0.00");
    expect(applyAtmMoneyInput("-151", false)).toBe("1.51");
    expect(applyAtmMoneyInput("-151", true)).toBe("-1.51");
  });

  it("includes all copyright-safe bank/card SVG badges and category/subcategory icons", () => {
    const keys = new Set(ALL_ICONS.map((i) => i.key));
    for (const svgKey of [
      "svg-blue-octagon",
      "svg-red-blue-stripes",
      "svg-red-gold-vault",
      "svg-blue-arch-card",
      "svg-dual-circles",
      "svg-teal-cash",
      "svg-titanium-card",
      "svg-gold-shield",
      "svg-green-note",
      "svg-rupay-arrow",
      "svg-diners-split",
      "svg-black-metal-card",
      "svg-sbi-keyhole",
      "svg-hdfc-grid",
      "svg-icici-flame",
      "svg-axis-crest",
      "svg-kotak-infinity",
      "svg-pnb-sun",
      "svg-coop-grain",
      "svg-upi-arrows",
    ]) {
      expect(keys.has(svgKey)).toBe(true);
    }
    expect(ALL_ICONS.filter((i) => i.group === "bank").every((i) => Boolean(i.svg))).toBe(true);

    for (const catKey of [
      "house",
      "fork-knife",
      "grocery-cart",
      "fuel-pump",
      "car",
      "lightning-bolt",
      "water-drop",
      "shopping-bag",
      "medical-cross",
      "movie-clapper",
      "graduation-cap",
      "airplane",
      "scissors-spa",
      "baby-stroller",
      "shield-cat",
      "paw-print",
      "gift-box",
      "briefcase",
      "coins-cat",
    ]) {
      expect(keys.has(catKey)).toBe(true);
    }

    expect(suggestCategoryIcon("Groceries")).toBe("grocery-cart");
    expect(suggestCategoryIcon("Water bill")).toBe("water-drop");
    expect(suggestCategoryIcon("Hair salon & spa")).toBe("scissors-spa");
    expect(suggestCategoryIcon("Baby daycare")).toBe("baby-stroller");

    const encoded = encodeMonogram("#1d4ed8", "td");
    expect(encoded).toBe("monogram:#1d4ed8:TD");
    expect(parseMonogram(encoded)).toEqual({ color: "#1d4ed8", text: "TD" });
  });

  it("preserves subcategory icon when moved to Trashbin and restored", () => {
    const d: FinanceData = {
      ...emptyData(),
      categories: [
        {
          id: "food",
          name: "Food",
          icon: "fork-knife",
          subcategories: [{ id: "groc", name: "Groceries", icon: "grocery-cart" }],
        },
      ],
    };
    const trashed = moveToTrash(d, "subcategory", "groc");
    expect(trashed.categories[0]?.subcategories).toHaveLength(0);
    const restored = restoreFromTrash(trashed, trashed.trash[0]!.id);
    expect(restored.categories[0]?.subcategories[0]).toEqual({
      id: "groc",
      name: "Groceries",
      icon: "grocery-cart",
    });
  });
});

describe("Default vs Custom setup mode", () => {
  it("populates all default accounts ($0.00), income & expense categories and subcategories without duplicating existing items", () => {
    const start = {
      ...emptyData(),
      accounts: [{ id: "acc-1", name: "Bank 1", type: "checking" as const, openingBalance: 500 }],
      categories: [
        {
          id: "cat-housing",
          name: "Housing",
          subcategories: [{ id: "sub-rent", name: "Rent" }],
        },
      ],
    };

    const populated = applyDefaultSetup(start);
    expect(populated.settings.setupMode).toBe("default");

    // 8 exact default accounts; existing Bank 1 keeps its $500 openingBalance
    expect(populated.accounts.map((a) => a.name)).toEqual([
      "Bank 1",
      "Bank 2",
      "Bank 3",
      "Cash 1",
      "Cash 2",
      "Credit Card 1",
      "Credit Card 2",
      "Credit Card 3",
    ]);
    expect(populated.accounts[0]?.openingBalance).toBe(500);
    for (const acc of populated.accounts.slice(1)) {
      expect(acc.openingBalance).toBe(0);
    }

    // All 4 income + 15 expense categories present and subcategories merged cleanly
    expect(DEFAULT_ACCOUNTS).toHaveLength(8);
    expect(DEFAULT_CATEGORIES.filter((c) => c.kind === "income")).toHaveLength(4);
    expect(DEFAULT_CATEGORIES.filter((c) => c.kind === "expense")).toHaveLength(15);
    expect(populated.categories).toHaveLength(19);

    const housing = populated.categories.find((c) => c.name === "Housing");
    expect(housing?.subcategories.map((s) => s.name)).toEqual([
      "Rent",
      "Mortgage",
      "Property Tax",
      "Maintenance",
      "Home Insurance",
    ]);

    // Running applyDefaultSetup again is idempotent
    const secondPass = applyDefaultSetup(populated);
    expect(secondPass.accounts).toHaveLength(populated.accounts.length);
    expect(secondPass.categories).toHaveLength(populated.categories.length);

    // Default accounts, categories, and subcategories remain editable and deletable
    const afterTrash = moveToTrash(populated, "account", populated.accounts[1]!.id);
    expect(afterTrash.accounts).toHaveLength(7);
  });

  it("separates Default Only, Custom Only, and Both cleanly without lumping defaults into Custom", () => {
    const start: FinanceData = {
      ...emptyData(),
      accounts: [
        {
          id: "cust-acc",
          name: "My Chase",
          type: "checking",
          openingBalance: 750,
          source: "custom",
        },
      ],
      categories: [
        {
          id: "cust-cat",
          name: "Side Hustle",
          source: "custom",
          subcategories: [{ id: "cust-sub", name: "Consulting" }],
        },
      ],
    };

    // Default Only shows only the 8 default accounts and 19 default categories
    const defaultOnly = applyDefaultSetup(start, "default");
    expect(effectiveSetupMode(defaultOnly)).toBe("default");
    expect(visibleAccounts(defaultOnly)).toHaveLength(8);
    expect(visibleAccounts(defaultOnly).some((a) => a.id === "cust-acc")).toBe(false);
    expect(visibleCategories(defaultOnly)).toHaveLength(19);
    expect(visibleCategories(defaultOnly).some((c) => c.id === "cust-cat")).toBe(false);

    // Custom Only shows only user-created custom items, never defaults
    const customOnly: FinanceData = {
      ...defaultOnly,
      settings: { ...defaultOnly.settings, setupMode: "custom" },
    };
    expect(visibleAccounts(customOnly).map((a) => a.id)).toEqual(["cust-acc"]);
    expect(visibleCategories(customOnly).map((c) => c.id)).toEqual(["cust-cat"]);

    // Both shows default + custom together
    const both = applyDefaultSetup(customOnly, "both");
    expect(effectiveSetupMode(both)).toBe("both");
    expect(visibleAccounts(both)).toHaveLength(9);
    expect(visibleCategories(both)).toHaveLength(20);

    // Reordering visible accounts in Custom Only preserves hidden default accounts
    const withSecondCustom: FinanceData = {
      ...both,
      accounts: [
        ...both.accounts,
        {
          id: "cust-acc-2",
          name: "My Savings",
          type: "savings",
          openingBalance: 100,
          source: "custom",
        },
      ],
      settings: { ...both.settings, setupMode: "custom" },
    };
    const reorderedCustom = [
      withSecondCustom.accounts.find((a) => a.id === "cust-acc-2")!,
      withSecondCustom.accounts.find((a) => a.id === "cust-acc")!,
    ];
    const merged = mergeVisibleOrder(withSecondCustom.accounts, reorderedCustom);
    expect(merged).toHaveLength(10);
    expect(merged.filter((a) => a.source !== "default").map((a) => a.id)).toEqual([
      "cust-acc-2",
      "cust-acc",
    ]);

    // Migrating legacy setupMode: "default" untagged defaults marks default names as source: "default"
    const legacyNormalized = _norm({
      accounts: [
        { id: "d1", name: "Bank 1", type: "checking", openingBalance: 0 },
        { id: "u1", name: "Custom Wallet", type: "cash", openingBalance: 40 },
      ],
      categories: [
        { id: "dc1", name: "Housing", subcategories: [] },
        { id: "uc1", name: "Custom Hobby", subcategories: [] },
      ],
      settings: { language: "en", setupMode: "default" },
    });
    expect(visibleAccounts(legacyNormalized).map((a) => a.id)).toEqual(["d1"]);
    expect(visibleCategories(legacyNormalized).map((c) => c.id)).toEqual(["dc1"]);
  });
});

describe("bulk move-to-trash across accounts, categories, and transactions", () => {
  it("bulkDeleteAccounts deletes empty accounts + linked recurring rules, updates balances, skips accounts with transactions, and restores cleanly", () => {
    const d: FinanceData = {
      ...data(),
      accounts: [
        { id: "chk", name: "Checking", type: "checking", openingBalance: 1000 },
        { id: "sav", name: "Savings", type: "savings", openingBalance: 400 },
        { id: "cash", name: "Cash Wallet", type: "cash", openingBalance: 150 },
      ],
      recurring: [
        {
          id: "rec-sav",
          frequency: "monthly",
          nextDate: "2026-12-20",
          template: {
            accountId: "sav",
            description: "Monthly savings fee",
            kind: "expense",
            amount: 5,
            splits: [{ categoryId: "c", amount: 5 }],
            tags: [],
          },
        },
        {
          id: "rec-chk",
          frequency: "monthly",
          nextDate: "2026-12-20",
          template: {
            accountId: "chk",
            description: "Checking recurring",
            kind: "expense",
            amount: 20,
            splits: [{ categoryId: "c", amount: 20 }],
            tags: [],
          },
        },
      ],
    };

    // chk has transactions in data(), sav & cash are empty
    expect(totalBalance(d)).toBe(1200 + 400 + 150);

    const preview = previewBulkDeleteAccounts(d, ["chk", "sav", "cash", "sav"]);
    expect(preview.eligible.map((a) => a.id)).toEqual(["sav", "cash"]);
    expect(preview.blocked.map((a) => a.id)).toEqual(["chk"]);
    expect(preview.linkedRecurringIds).toEqual(["rec-sav"]);

    const res = bulkDeleteAccounts(d, ["chk", "sav", "cash"]);
    expect(res.deletedIds).toEqual(["sav", "cash"]);
    expect(res.skippedIds).toEqual(["chk"]);
    expect(res.trashedRecurringCount).toBe(1);
    expect(res.data.accounts.map((a) => a.id)).toEqual(["chk"]);
    expect(res.data.recurring.map((r) => r.id)).toEqual(["rec-chk"]);
    expect(res.data.trash).toHaveLength(3); // rec-sav + sav + cash
    expect(totalBalance(res.data)).toBe(1200);
    expect(netWorth(res.data).assets).toBe(1200);

    // Restoring sav and rec-sav from Trash restores balance and rule
    let restored = res.data;
    for (const entry of [...res.data.trash]) {
      restored = restoreFromTrash(restored, entry.id);
    }
    expect(restored.accounts).toHaveLength(3);
    expect(restored.recurring).toHaveLength(2);
    expect(totalBalance(restored)).toBe(1750);
  });

  it("bulkDeleteCategories trashes unused categories with linked budgets/recurring while skipping categories in use", () => {
    const d: FinanceData = {
      ...data(),
      categories: [
        { id: "c", name: "In Use", subcategories: [] },
        { id: "unused1", name: "Hobbies", subcategories: [{ id: "sub1", name: "Crafts" }] },
        { id: "unused2", name: "Travel", subcategories: [] },
      ],
      budgets: [
        { categoryId: "c", amount: 500 },
        { categoryId: "unused1", amount: 120 },
      ],
      recurring: [
        {
          id: "rec-hobby",
          frequency: "monthly",
          nextDate: "2026-12-20",
          template: {
            accountId: "chk",
            description: "Craft box",
            kind: "expense",
            amount: 25,
            splits: [{ categoryId: "unused1", amount: 25 }],
            tags: [],
          },
        },
      ],
    };

    const preview = previewBulkDeleteCategories(d, ["c", "unused1", "unused2"]);
    expect(preview.blocked.map((c) => c.id)).toEqual(["c"]);
    expect(preview.eligible.map((c) => c.id)).toEqual(["unused1", "unused2"]);
    expect(preview.linkedBudgetCategoryIds).toEqual(["unused1"]);
    expect(preview.linkedRecurringIds).toEqual(["rec-hobby"]);

    const res = bulkDeleteCategories(d, ["c", "unused1", "unused2"]);
    expect(res.deletedIds).toEqual(["unused1", "unused2"]);
    expect(res.skippedIds).toEqual(["c"]);
    expect(res.trashedBudgetCount).toBe(1);
    expect(res.trashedRecurringCount).toBe(1);
    expect(res.data.categories.map((c) => c.id)).toEqual(["c"]);
    expect(res.data.budgets.map((b) => b.categoryId)).toEqual(["c"]);
    expect(res.data.recurring).toHaveLength(0);

    const trashedBudget = res.data.trash.find((t) => t.type === "budget");
    expect((trashedBudget?.item as { name?: string })?.name).toBe("Hobbies");
  });

  it("bulkDeleteTransactions moves selected transactions to trash, counts linked items, and recalculates all balances", () => {
    const d: FinanceData = {
      ...data(),
      categories: [{ id: "c", name: "General", subcategories: [] }],
      transactions: [
        ...data().transactions,
        {
          id: "xfer1",
          accountId: "chk",
          toAccountId: "cc",
          date: "2026-01-03",
          description: "Card payment",
          kind: "transfer",
          amount: 100,
          splits: [],
          tags: [],
        },
        {
          id: "exp1",
          accountId: "chk",
          date: "2026-01-04",
          description: "Jacket",
          kind: "expense",
          amount: 80,
          splits: [{ categoryId: "c", amount: 80 }],
          tags: [],
        },
        {
          id: "ret1",
          accountId: "chk",
          date: "2026-01-05",
          description: "Jacket refund",
          kind: "refund",
          amount: 20,
          splits: [{ categoryId: "c", amount: 20 }],
          tags: [],
          originalExpenseId: "exp1",
        },
        {
          id: "lent1",
          accountId: "chk",
          date: "2026-01-06",
          description: "Lent to Sam",
          kind: "lent",
          amount: 50,
          splits: [],
          tags: [],
          borrower: "Sam",
        },
      ],
    };

    // Baseline: chk = 1000 + 500 - 300 - 100 - 80 + 20 - 50 = 990; cc = -200 + 100 = -100; loan = 4700
    expect(accountBalance(d, "chk")).toBe(990);
    expect(accountBalance(d, "cc")).toBe(-100);
    expect(debtRemaining(d, "loan")).toBe(4700);
    expect(lentRemaining(d, "lent1")).toBe(50);

    // Select debt payment ("2"), transfer ("xfer1"), and expense ("exp1") while leaving "ret1" unselected
    const preview = previewBulkDeleteTransactions(d, ["2", "xfer1", "exp1"]);
    expect(preview.selected).toHaveLength(3);
    expect(preview.transferCount).toBe(1);
    expect(preview.debtLinkedCount).toBe(1);
    expect(preview.linkedUnselectedCount).toBe(1); // ret1 references exp1

    const res = bulkDeleteTransactions(d, ["2", "xfer1", "exp1"]);
    expect(res.deletedIds).toEqual(["2", "xfer1", "exp1"]);
    expect(res.data.trash).toHaveLength(3);
    // chk = 1000 + 500 + 20 - 50 = 1470; cc = -200; loan = 5000
    expect(accountBalance(res.data, "chk")).toBe(1470);
    expect(accountBalance(res.data, "cc")).toBe(-200);
    expect(debtRemaining(res.data, "loan")).toBe(5000);
    expect(runningBalances(res.data, "chk").get("lent1")).toBe(1470);
    expect(totalBalance(res.data)).toBe(1270);
    expect(netWorth(res.data)).toEqual({ assets: 1520, liabilities: 5200, net: -3680 });

    // Restoring all trashed transactions returns exact original balances
    let restored = res.data;
    for (const entry of [...res.data.trash]) {
      restored = restoreFromTrash(restored, entry.id);
    }
    expect(accountBalance(restored, "chk")).toBe(990);
    expect(accountBalance(restored, "cc")).toBe(-100);
    expect(debtRemaining(restored, "loan")).toBe(4700);
  });
});

describe("descending chronological transaction sorting", () => {
  it("orders latest date first and uses createdAt, array order, and ID as same-day tiebreakers", () => {
    const d: FinanceData = {
      ...emptyData(),
      accounts: [{ id: "chk", name: "Checking", type: "checking", openingBalance: 1000 }],
      categories: [
        { id: "food", name: "Food", subcategories: [{ id: "groc", name: "Groceries" }] },
      ],
      transactions: [
        // Legacy same-day entries without createdAt (appended oldest -> newest)
        {
          id: "legacy-1",
          accountId: "chk",
          date: "2026-12-12",
          description: "Morning coffee (legacy 1)",
          kind: "expense",
          amount: 5,
          splits: [{ categoryId: "food", subcategoryId: "groc", amount: 5 }],
          tags: [],
        },
        {
          id: "legacy-2",
          accountId: "chk",
          date: "2026-12-12",
          description: "Lunch (legacy 2)",
          kind: "expense",
          amount: 15,
          splits: [{ categoryId: "food", subcategoryId: "groc", amount: 15 }],
          tags: [],
        },
        // Older date even if added later
        {
          id: "older-date",
          accountId: "chk",
          date: "2026-12-10",
          description: "Backdated purchase",
          kind: "expense",
          amount: 20,
          splits: [{ categoryId: "food", subcategoryId: "groc", amount: 20 }],
          tags: [],
          createdAt: "2026-12-12T18:00:00.000Z",
        },
        // Same-day entries with createdAt (tx-3 is latest, even if tx-1 appears after it in array after restore)
        {
          id: "tx-2",
          accountId: "chk",
          date: "2026-12-12",
          description: "Second entry",
          kind: "expense",
          amount: 10,
          splits: [{ categoryId: "food", subcategoryId: "groc", amount: 10 }],
          tags: [],
          createdAt: "2026-12-12T09:00:00.000Z",
        },
        {
          id: "tx-3",
          accountId: "chk",
          date: "2026-12-12",
          description: "Latest entry",
          kind: "expense",
          amount: 30,
          splits: [{ categoryId: "food", subcategoryId: "groc", amount: 30 }],
          tags: [],
          createdAt: "2026-12-12T10:00:00.000Z",
        },
        {
          id: "tx-1",
          accountId: "chk",
          date: "2026-12-12",
          description: "First entry (restored after tx-3)",
          kind: "expense",
          amount: 25,
          splits: [{ categoryId: "food", subcategoryId: "groc", amount: 25 }],
          tags: [],
          createdAt: "2026-12-12T08:00:00.000Z",
        },
      ],
    };

    const expectedOrder = ["tx-3", "tx-2", "tx-1", "legacy-2", "legacy-1", "older-date"];
    expect(filterTransactions(d, {}).map((t) => t.id)).toEqual(expectedOrder);
    expect(sortTransactionsDesc(d.transactions).map((t) => t.id)).toEqual(expectedOrder);
    expect(searchAll(d, "checking").transactions.map((t) => t.id)).toEqual(expectedOrder);
    expect(subcategoryTransactions(d, "food", "groc").map((r) => r.tx.id)).toEqual(expectedOrder);

    // runningBalances computes in exact reverse order so the top/latest transaction shows the final balance
    const rb = runningBalances(d, "chk");
    expect(rb.get("older-date")).toBe(980);
    expect(rb.get("legacy-1")).toBe(975);
    expect(rb.get("legacy-2")).toBe(960);
    expect(rb.get("tx-1")).toBe(935);
    expect(rb.get("tx-2")).toBe(925);
    expect(rb.get("tx-3")).toBe(895);
    expect(rb.get("tx-3")).toBe(accountBalance(d, "chk"));
  });

  it("formats local time with minutes and sorts same-day transactions by time (HH:mm) before createdAt", () => {
    expect(nowTime(new Date(2026, 11, 12, 9, 5))).toBe("09:05");
    expect(nowTime(new Date(2026, 11, 12, 21, 48))).toBe("21:48");
    expect(formatTxDateTime("2026-12-12")).toBe("2026-12-12");
    expect(formatTxDateTime("2026-12-12", "21:48")).toBe("2026-12-12 · 21:48");

    const d: FinanceData = {
      ...emptyData(),
      accounts: [{ id: "chk", name: "Checking", type: "checking", openingBalance: 500 }],
      transactions: [
        {
          id: "morning",
          accountId: "chk",
          date: "2026-12-12",
          time: "08:30",
          description: "Breakfast",
          kind: "expense",
          amount: 10,
          splits: [],
          tags: [],
          createdAt: "2026-12-12T20:00:00.000Z", // edited/added later but with earlier time 08:30
        },
        {
          id: "afternoon-1",
          accountId: "chk",
          date: "2026-12-12",
          time: "14:15",
          description: "Snack 1",
          kind: "expense",
          amount: 5,
          splits: [],
          tags: [],
          createdAt: "2026-12-12T14:15:10.000Z",
        },
        {
          id: "afternoon-2",
          accountId: "chk",
          date: "2026-12-12",
          time: "14:15",
          description: "Snack 2 (same minute, newer createdAt)",
          kind: "expense",
          amount: 7,
          splits: [],
          tags: [],
          createdAt: "2026-12-12T14:15:40.000Z",
        },
        {
          id: "evening",
          accountId: "chk",
          date: "2026-12-12",
          time: "21:48",
          description: "Dinner",
          kind: "expense",
          amount: 25,
          splits: [],
          tags: [],
          createdAt: "2026-12-12T21:48:05.000Z",
        },
      ],
    };

    expect(filterTransactions(d, {}).map((t) => t.id)).toEqual([
      "evening",
      "afternoon-2",
      "afternoon-1",
      "morning",
    ]);
    const rb = runningBalances(d, "chk");
    expect(rb.get("morning")).toBe(490);
    expect(rb.get("afternoon-1")).toBe(485);
    expect(rb.get("afternoon-2")).toBe(478);
    expect(rb.get("evening")).toBe(453);
  });
});

describe("crop limit / revolving agricultural loan", () => {
  it("tracks Sanctioned, Used, Available limits, and 10-year revolving expiry without adding Crop Limit to Total Cash", () => {
    expect(DEFAULT_CROP_REVOLVING_YEARS).toBe(10);
    expect(addYearsYmd("2026-01-01", 10)).toBe("2036-01-01");
    expect(addYearsYmd("2024-02-29", 10)).toBe("2034-02-28");

    const base = data();
    const baseTotal = totalBalance(base);
    const baseNet = netWorth(base);
    const baseDebt = debtRemaining(base, "loan");

    const excluded: FinanceData = {
      ...base,
      cropLimits: [
        {
          id: "cl-1",
          name: "KCC Crop Limit",
          lender: "Agri Bank",
          sanctionedLimit: 10000,
          usedPrincipal: 0,
          principalLimit: 0,
          cycleMonths: 12,
          startDate: "2026-01-01",
          interestStartDate: "2026-01-01",
          includeInTotal: false,
          status: "active",
          cycleNumber: 1,
          payments: [],
        },
      ],
    };
    expect(cropLimitIncludedTotal(excluded)).toBe(0);
    expect(cropLimitExpiryDate(excluded.cropLimits[0]!)).toBe("2036-01-01");
    expect(totalBalance(excluded)).toBe(baseTotal);
    expect(netWorth(excluded)).toEqual(baseNet);
    expect(debtRemaining(excluded, "loan")).toBe(baseDebt);

    // Even if a legacy record had includeInTotal: true, Crop Limits are never added to Total Cash
    const included: FinanceData = {
      ...excluded,
      cropLimits: excluded.cropLimits.map((c) => ({ ...c, includeInTotal: true })),
    };
    expect(cropLimitAvailableLimit(included.cropLimits[0]!)).toBe(10000);
    expect(cropLimitUsedPrincipal(included.cropLimits[0]!)).toBe(0);
    expect(cropLimitIncludedTotal(included)).toBe(0);
    expect(totalBalance(included)).toBe(baseTotal);
    expect(netWorth(included)).toEqual(baseNet);
    expect(debtRemaining(included, "loan")).toBe(baseDebt);

    // Drawing $4,000 into Checking adds +$4,000 to Checking and drops Available Limit from $10,000 -> $6,000
    const bankAcc = included.accounts.find((a) => a.type === "checking")!;
    const afterDraw = transferCropLimitToAccount(included, {
      limitId: "cl-1",
      date: "2026-02-01",
      amount: 4000,
      accountId: bankAcc.id,
      note: "Seed purchase draw",
    });
    expect(cropLimitUsedPrincipal(afterDraw.cropLimits[0]!)).toBe(4000);
    expect(cropLimitAvailableLimit(afterDraw.cropLimits[0]!)).toBe(6000);
    expect(cropLimitIncludedTotal(afterDraw)).toBe(0);
    expect(totalBalance(afterDraw)).toBe(baseTotal + 4000);

    // Settling $4,000 used principal (0 interest) reduces bank by $4,000 and restores Available Limit to $10,000
    const afterSettle = settleCropLimit(afterDraw, {
      limitId: "cl-1",
      date: "2026-03-01",
      principalAmount: 4000,
      interestAmount: 0,
      accountId: bankAcc.id,
    });
    expect(cropLimitUsedPrincipal(afterSettle.cropLimits[0]!)).toBe(0);
    expect(cropLimitAvailableLimit(afterSettle.cropLimits[0]!)).toBe(10000);
    expect(cropLimitIncludedTotal(afterSettle)).toBe(0);
    expect(totalBalance(afterSettle)).toBe(baseTotal);
  });

  it("requires drawing principal before Pay Interest Only / Settle Limit and auto-calculates implied annual rate", () => {
    // 6-month cycle: $450 interest on $10,000 -> 9.00% p.a.
    expect(
      calculateImpliedAnnualRate({
        principalLimit: 10000,
        interestAmount: 450,
        startDate: "2026-01-01",
        endDate: "2026-07-01",
        fallbackMonths: 6,
      }),
    ).toBe(9);

    // 12-month cycle: $700 interest on $10,000 -> 7.00% p.a.
    expect(
      calculateImpliedAnnualRate({
        principalLimit: 10000,
        interestAmount: 700,
        startDate: "2026-01-01",
        endDate: "2027-01-01",
        fallbackMonths: 12,
      }),
    ).toBe(7);

    const startState: FinanceData = {
      ...emptyData(),
      accounts: [{ id: "bank-1", name: "Agri Checking", type: "checking", openingBalance: 5000 }],
      cropLimits: [
        {
          id: "cl-6m",
          name: "Rabi Crop Limit",
          sanctionedLimit: 10000,
          usedPrincipal: 0,
          principalLimit: 0,
          cycleMonths: 12,
          startDate: "2026-01-15",
          interestStartDate: "2026-01-15",
          includeInTotal: true,
          status: "active",
          cycleNumber: 1,
          payments: [],
        },
      ],
    };

    expect(cropLimitMaturityDate(startState.cropLimits[0]!)).toBe("2027-01-15");
    expect(cropLimitNextInterestDueDate(startState.cropLimits[0]!)).toBe("2026-07-15");
    expect(cropLimitDisplayRate(startState.cropLimits[0]!)).toBeNull();

    // Cannot pay interest or settle while Used Principal is 0
    expect(
      payCropLimitInterest(startState, {
        limitId: "cl-6m",
        date: "2026-07-15",
        interestAmount: 450,
        accountId: "bank-1",
      }),
    ).toBe(startState);
    expect(
      settleCropLimit(startState, {
        limitId: "cl-6m",
        date: "2026-07-15",
        principalAmount: 1000,
        interestAmount: 0,
        accountId: "bank-1",
      }),
    ).toBe(startState);

    // Transfer validation: missing accountId or > availableLimit is blocked
    expect(
      transferCropLimitToAccount(startState, {
        limitId: "cl-6m",
        date: "2026-01-15",
        amount: 10000,
        accountId: "",
      }),
    ).toBe(startState);
    expect(
      transferCropLimitToAccount(startState, {
        limitId: "cl-6m",
        date: "2026-01-15",
        amount: 12000,
        accountId: "bank-1",
      }),
    ).toBe(startState);

    // Draw full $10,000 to bank-1: bank-1 rises 5000 -> 15000, available limit drops 10000 -> 0, totalBalance stays 15000
    const drawnState = transferCropLimitToAccount(startState, {
      limitId: "cl-6m",
      date: "2026-01-15",
      time: "08:30",
      amount: 10000,
      accountId: "bank-1",
      note: "Full draw",
    });
    expect(accountBalance(drawnState, "bank-1")).toBe(15000);
    expect(totalBalance(drawnState)).toBe(15000);
    expect(drawnState.transactions[0]?.cropPaymentType).toBe("Crop Limit Transfer");
    expect(drawnState.transactions[0]?.kind).toBe("income");

    // Missing/empty accountId on Pay Interest Only is blocked
    const blockedNoAccount = payCropLimitInterest(drawnState, {
      limitId: "cl-6m",
      date: "2026-07-15",
      interestAmount: 450,
      accountId: "",
    });
    expect(blockedNoAccount).toBe(drawnState);

    // Pay Interest Only after 6 months: used principal stays $10,000, interestStartDate resets to payment date
    const afterInterest = payCropLimitInterest(drawnState, {
      limitId: "cl-6m",
      date: "2026-07-15",
      time: "09:15",
      interestAmount: 450,
      accountId: "bank-1",
      note: "6-month interest payment",
    });

    const updated = afterInterest.cropLimits[0]!;
    expect(cropLimitUsedPrincipal(updated)).toBe(10000);
    expect(cropLimitAvailableLimit(updated)).toBe(0);
    expect(updated.status).toBe("active");
    expect(updated.interestStartDate).toBe("2026-07-15");
    expect(cropLimitNextInterestDueDate(updated)).toBe("2027-01-15");
    expect(updated.payments).toHaveLength(2);
    expect(updated.payments[1]?.type).toBe("interest_only");
    expect(updated.payments[1]?.principalPaid).toBe(0);
    expect(updated.payments[1]?.interestPaid).toBe(450);
    expect(updated.payments[1]?.impliedAnnualRate).toBe(9);
    expect(cropLimitDisplayRate(updated)).toEqual({ rate: 9, source: "implied" });
    expect(accountBalance(afterInterest, "bank-1")).toBe(14550);
    expect(totalBalance(afterInterest)).toBe(14550);
    expect(afterInterest.transactions).toHaveLength(2);
    expect(afterInterest.transactions[1]?.cropLimitName).toBe("Rabi Crop Limit");
    expect(afterInterest.transactions[1]?.cropPaymentType).toBe("Crop Limit Interest");
    expect(afterInterest.transactions[1]?.amount).toBe(450);
    expect(afterInterest.transactions[1]?.time).toBe("09:15");
  });

  it("supports transfer draws, partial settlements, edit/delete recalculation, post-settlement Re-issue, and legacy normalization", () => {
    const baseState: FinanceData = {
      ...emptyData(),
      accounts: [
        { id: "bank-1", name: "Bank 1", type: "checking", openingBalance: 15000 },
        { id: "bank-2", name: "Bank 2", type: "savings", openingBalance: 10000 },
      ],
      cropLimits: [
        {
          id: "cl-r",
          name: "Kharif Limit",
          lender: "Rural Co-op",
          sanctionedLimit: 8000,
          usedPrincipal: 0,
          principalLimit: 0,
          cycleMonths: 6,
          startDate: "2026-01-01",
          interestStartDate: "2026-01-01",
          annualInterestRate: 8,
          includeInTotal: true,
          status: "active",
          cycleNumber: 1,
          payments: [],
        },
      ],
    };

    expect(calculateCropAccruedInterest(5000, 8, "2026-01-01", "2026-07-01")).toBe(200);

    // Draw $5,000 of $8,000 sanctioned limit into Bank 1
    const startState = transferCropLimitToAccount(baseState, {
      limitId: "cl-r",
      date: "2026-01-01",
      time: "09:00",
      amount: 5000,
      accountId: "bank-1",
      note: "Initial farm draw",
    });
    expect(accountBalance(startState, "bank-1")).toBe(20000);
    expect(cropLimitUsedPrincipal(startState.cropLimits[0]!)).toBe(5000);
    expect(cropLimitAvailableLimit(startState.cropLimits[0]!)).toBe(3000);
    expect(totalBalance(startState)).toBe(20000 + 10000);

    // Reject settlement exceeding used principal ($5,000) or missing account
    expect(
      settleCropLimit(startState, {
        limitId: "cl-r",
        date: "2026-07-01",
        principalAmount: 6000,
        interestAmount: 200,
        accountId: "bank-1",
      }),
    ).toBe(startState);
    expect(
      settleCropLimit(startState, {
        limitId: "cl-r",
        date: "2026-07-01",
        principalAmount: 2000,
        interestAmount: 100,
        accountId: "",
      }),
    ).toBe(startState);

    // 1) Partial installment ($2,000 principal + $100 interest)
    const partial = settleCropLimit(startState, {
      limitId: "cl-r",
      date: "2026-04-01",
      time: "10:15",
      principalAmount: 2000,
      interestAmount: 100,
      accountId: "bank-1",
      note: "First installment",
    });
    expect(partial.cropLimits[0]?.status).toBe("active");
    expect(cropLimitUsedPrincipal(partial.cropLimits[0]!)).toBe(3000);
    expect(cropLimitAvailableLimit(partial.cropLimits[0]!)).toBe(5000);
    expect(cropLimitSanctionedLimit(partial.cropLimits[0]!)).toBe(8000);
    expect(accountBalance(partial, "bank-1")).toBe(17900);
    expect(totalBalance(partial)).toBe(17900 + 10000);
    // Cannot Re-issue before used principal hits 0
    expect(renewCropLimit(partial, "cl-r", "2026-04-02")).toBe(partial);
    // Cannot delete the transfer while $2,000 settlement depends on it
    const transferPaymentId = partial.cropLimits[0]!.payments[0]!.id;
    expect(canDeleteCropLimitPayment(partial.cropLimits[0]!, transferPaymentId)).toBe(false);
    expect(deleteCropLimitPayment(partial, "cl-r", transferPaymentId)).toBe(partial);

    // 2) Edit the transfer ($5,000 -> $6,000) and confirm available limit & used principal adjust seamlessly
    const editedTransfer = updateCropLimitPayment(partial, {
      limitId: "cl-r",
      paymentId: transferPaymentId,
      date: "2026-01-01",
      time: "09:15",
      principalPaid: 6000,
      interestPaid: 0,
      accountId: "bank-1",
      note: "Increased draw",
    });
    expect(accountBalance(editedTransfer, "bank-1")).toBe(18900);
    expect(cropLimitUsedPrincipal(editedTransfer.cropLimits[0]!)).toBe(4000);
    expect(cropLimitAvailableLimit(editedTransfer.cropLimits[0]!)).toBe(4000);

    // Revert transfer back to $5,000
    const revertedTransfer = updateCropLimitPayment(editedTransfer, {
      limitId: "cl-r",
      paymentId: transferPaymentId,
      date: "2026-01-01",
      time: "09:00",
      principalPaid: 5000,
      interestPaid: 0,
      accountId: "bank-1",
      note: "Initial farm draw",
    });

    // 3) Edit the installment amount ($2,000 -> $2,500) and switch Pay From Account (bank-1 -> bank-2)
    const settlePaymentId = revertedTransfer.cropLimits[0]!.payments[1]!.id;
    const editedPartial = updateCropLimitPayment(revertedTransfer, {
      limitId: "cl-r",
      paymentId: settlePaymentId,
      date: "2026-04-01",
      time: "10:30",
      principalPaid: 2500,
      interestPaid: 100,
      accountId: "bank-2",
      note: "Moved to Bank 2",
    });
    expect(cropLimitUsedPrincipal(editedPartial.cropLimits[0]!)).toBe(2500);
    expect(cropLimitAvailableLimit(editedPartial.cropLimits[0]!)).toBe(5500);
    expect(editedPartial.cropLimits[0]?.status).toBe("active");
    expect(accountBalance(editedPartial, "bank-1")).toBe(20000);
    expect(accountBalance(editedPartial, "bank-2")).toBe(7400);
    expect(editedPartial.transactions[1]?.amount).toBe(2600);
    expect(editedPartial.transactions[1]?.accountId).toBe("bank-2");
    expect(editedPartial.transactions[1]?.comment).toBe("Moved to Bank 2");

    // 4) Final settlement installment ($2,500 remaining used principal + $100 interest) -> clears used to 0 & marks settled
    const settledOnly = settleCropLimit(editedPartial, {
      limitId: "cl-r",
      date: "2026-07-01",
      principalAmount: 2500,
      interestAmount: 100,
      accountId: "bank-1",
      note: "Final settlement",
    });
    const settledCard = settledOnly.cropLimits[0]!;
    expect(settledCard.status).toBe("settled");
    expect(cropLimitUsedPrincipal(settledCard)).toBe(0);
    expect(cropLimitAvailableLimit(settledCard)).toBe(8000);
    expect(cropLimitActiveBalance(settledCard)).toBe(0);
    expect(cropLimitSanctionedLimit(settledCard)).toBe(8000);
    expect(settledCard.settledDate).toBe("2026-07-01");
    expect(accountBalance(settledOnly, "bank-1")).toBe(17400);
    expect(cropLimitIncludedTotal(settledOnly)).toBe(0);

    // 5) Edit final settlement principal down ($2,500 -> $2,000) -> status returns to active with $500 used!
    const finalPaymentId = settledCard.payments[2]!.id;
    const reopened = updateCropLimitPayment(settledOnly, {
      limitId: "cl-r",
      paymentId: finalPaymentId,
      date: "2026-07-01",
      principalPaid: 2000,
      interestPaid: 100,
      accountId: "bank-1",
    });
    expect(reopened.cropLimits[0]?.status).toBe("active");
    expect(cropLimitUsedPrincipal(reopened.cropLimits[0]!)).toBe(500);
    expect(accountBalance(reopened, "bank-1")).toBe(17900);

    // Re-settle back to 0 and Re-issue -> starts Cycle #2 with usedPrincipal 0 and full available sanctioned limit
    const resettled = updateCropLimitPayment(reopened, {
      limitId: "cl-r",
      paymentId: finalPaymentId,
      date: "2026-07-01",
      principalPaid: 2500,
      interestPaid: 100,
      accountId: "bank-1",
    });
    const manualRenewed = renewCropLimit(resettled, "cl-r", "2026-07-10");
    expect(manualRenewed.cropLimits).toHaveLength(1);
    const reissuedCard = manualRenewed.cropLimits[0]!;
    expect(reissuedCard.status).toBe("active");
    expect(cropLimitUsedPrincipal(reissuedCard)).toBe(0);
    expect(cropLimitAvailableLimit(reissuedCard)).toBe(8000);
    expect(cropLimitSanctionedLimit(reissuedCard)).toBe(8000);
    expect(reissuedCard.startDate).toBe("2026-07-10");
    expect(reissuedCard.interestStartDate).toBe("2026-07-10");
    expect(reissuedCard.expiryDate).toBe("2036-07-10");
    expect(reissuedCard.cycleNumber).toBe(2);
    expect(reissuedCard.payments).toHaveLength(3);

    // Legacy normalization checks
    const legacyNorm = _norm({
      cropLimits: [
        {
          id: "legacy-settled",
          name: "Legacy Settled",
          principalLimit: 8000,
          cycleMonths: 12,
          startDate: "2025-01-01",
          interestStartDate: "2025-01-01",
          includeInTotal: true,
          status: "settled",
          payments: [],
        },
        {
          id: "legacy-active",
          name: "Legacy Active",
          principalLimit: 6000,
          cycleMonths: 12,
          startDate: "2025-06-01",
          interestStartDate: "2025-06-01",
          includeInTotal: true,
          status: "active",
          payments: [],
        },
      ],
    });
    expect(legacyNorm.cropLimits[0]?.usedPrincipal).toBe(0);
    expect(legacyNorm.cropLimits[0]?.sanctionedLimit).toBe(8000);
    expect(legacyNorm.cropLimits[0]?.revolvingYears).toBe(10);
    expect(legacyNorm.cropLimits[0]?.expiryDate).toBe("2035-01-01");
    expect(legacyNorm.cropLimits[0]?.includeInTotal).toBe(false);
    expect(legacyNorm.cropLimits[1]?.usedPrincipal).toBe(6000);
    expect(legacyNorm.cropLimits[1]?.legacyOpeningUsed).toBe(6000);
    expect(legacyNorm.cropLimits[1]?.expiryDate).toBe("2035-06-01");
    expect(cropLimitAvailableLimit(legacyNorm.cropLimits[1]!)).toBe(0);

    // Trash & restore preserves cropLimits
    const trashed = moveToTrash(manualRenewed, "cropLimit", reissuedCard.id);
    expect(trashed.cropLimits).toHaveLength(0);
    const restored = restoreFromTrash(trashed, trashed.trash[0]!.id);
    expect(restored.cropLimits).toHaveLength(1);
    expect(_norm({}).cropLimits).toEqual([]);
  });

  it("creates separate individual transactions for transfers, interest, and settlements with distinct timestamps", () => {
    const startState: FinanceData = {
      ...emptyData(),
      accounts: [
        { id: "bank-1", name: "Bank 1", type: "checking", openingBalance: 20000 },
        { id: "cash-1", name: "Cash 1", type: "cash", openingBalance: 2000 },
      ],
      cropLimits: [
        {
          id: "cl-tx",
          name: "Wheat KCC",
          sanctionedLimit: 10000,
          usedPrincipal: 0,
          principalLimit: 0,
          cycleMonths: 12,
          startDate: "2026-01-01",
          interestStartDate: "2026-01-01",
          includeInTotal: false,
          status: "active",
          cycleNumber: 1,
          payments: [],
        },
      ],
    };

    const s0 = transferCropLimitToAccount(startState, {
      limitId: "cl-tx",
      date: "2026-01-02",
      time: "09:00",
      amount: 10000,
      accountId: "bank-1",
      note: "Sanctioned draw",
    });
    const s1 = payCropLimitInterest(s0, {
      limitId: "cl-tx",
      date: "2026-07-01",
      time: "10:00",
      interestAmount: 450,
      accountId: "bank-1",
      note: "First 6m interest",
    });
    const s2 = payCropLimitInterest(s1, {
      limitId: "cl-tx",
      date: "2026-07-01",
      time: "10:05",
      interestAmount: 100,
      accountId: "cash-1",
      note: "Extra interest payment via cash",
    });
    const s3 = settleCropLimit(s2, {
      limitId: "cl-tx",
      date: "2026-12-31",
      time: "16:30",
      principalAmount: 10000,
      interestAmount: 400,
      accountId: "bank-1",
      note: "Year-end full settlement",
    });

    expect(s3.transactions).toHaveLength(4);
    const [tx0, tx1, tx2, tx3] = s3.transactions;
    expect(new Set([tx0!.id, tx1!.id, tx2!.id, tx3!.id]).size).toBe(4);
    expect(new Set([tx0!.createdAt, tx1!.createdAt, tx2!.createdAt, tx3!.createdAt]).size).toBe(4);

    expect(tx0).toMatchObject({
      accountId: "bank-1",
      kind: "income",
      date: "2026-01-02",
      time: "09:00",
      amount: 10000,
      cropLimitId: "cl-tx",
      cropLimitName: "Wheat KCC",
      cropPaymentType: "Crop Limit Transfer",
      comment: "Sanctioned draw",
    });
    expect(tx1).toMatchObject({
      accountId: "bank-1",
      kind: "expense",
      date: "2026-07-01",
      time: "10:00",
      amount: 450,
      cropLimitId: "cl-tx",
      cropLimitName: "Wheat KCC",
      cropPaymentType: "Crop Limit Interest",
      comment: "First 6m interest",
    });
    expect(tx2).toMatchObject({
      accountId: "cash-1",
      kind: "expense",
      date: "2026-07-01",
      time: "10:05",
      amount: 100,
      cropLimitId: "cl-tx",
      cropLimitName: "Wheat KCC",
      cropPaymentType: "Crop Limit Interest",
      comment: "Extra interest payment via cash",
    });
    expect(tx3).toMatchObject({
      accountId: "bank-1",
      kind: "expense",
      date: "2026-12-31",
      time: "16:30",
      amount: 10400,
      cropLimitId: "cl-tx",
      cropLimitName: "Wheat KCC",
      cropPaymentType: "Crop Limit Settlement",
      comment: "Year-end full settlement",
    });

    // bank-1: 20000 + 10000 - 450 - 10400 = 19150; cash-1: 2000 - 100 = 1900
    expect(accountBalance(s3, "bank-1")).toBe(19150);
    expect(accountBalance(s3, "cash-1")).toBe(1900);
    expect(totalBalance(s3)).toBe(21050);
    expect(cropLimitUsedPrincipal(s3.cropLimits[0]!)).toBe(0);
    expect(s3.cropLimits[0]?.status).toBe("settled");
    expect(s3.cropLimits[0]?.payments).toHaveLength(4);

    const s4 = renewCropLimit(s3, "cl-tx", "2027-01-01");
    expect(cropLimitUsedPrincipal(s4.cropLimits[0]!)).toBe(0);
    expect(cropLimitAvailableLimit(s4.cropLimits[0]!)).toBe(10000);
    expect(s4.cropLimits[0]?.status).toBe("active");
    expect(s4.cropLimits[0]?.cycleNumber).toBe(2);
  });
});

describe("global default currency formatting", () => {
  it("formats amounts across currencies without altering numeric values and preserves settings.currency", () => {
    expect(CURRENCIES.map((c) => c.code)).toEqual(
      expect.arrayContaining(["INR", "USD", "EUR", "GBP", "CAD", "AUD"]),
    );
    expect(money(123456.78, "INR")).toBe("₹1,23,456.78");
    expect(money(123456.78, "USD")).toBe("$123,456.78");
    expect(money(123456.78, "EUR")).toBe("€123,456.78");
    expect(money(123456.78, "GBP")).toBe("£123,456.78");

    try {
      setActiveCurrency("INR");
      expect(money(1500)).toBe("₹1,500.00");
      setActiveCurrency("GBP");
      expect(money(1500)).toBe("£1,500.00");
    } finally {
      setActiveCurrency("USD");
    }

    const saved = _norm({ settings: { language: "en", currency: "INR" } });
    expect(saved.settings.currency).toBe("INR");
  });
});

describe("crop limit synchronized deletion & single-deduction settlement", () => {
  it("deducts strictly once on settle and restores account + used principal when deleting transfer or settlement", () => {
    const baseState: FinanceData = {
      ...emptyData(),
      accounts: [{ id: "bank-1", name: "Checking", type: "checking", openingBalance: 5000 }],
      cropLimits: [
        {
          id: "cl-1",
          name: "Rabi KCC",
          sanctionedLimit: 1000,
          usedPrincipal: 0,
          principalLimit: 0,
          cycleMonths: 6,
          startDate: "2026-01-01",
          interestStartDate: "2026-01-01",
          includeInTotal: false,
          status: "active",
          cycleNumber: 1,
          payments: [],
        },
      ],
    };

    // Draw 1000 into bank-1 (5000 -> 6000)
    const drawn = transferCropLimitToAccount(baseState, {
      limitId: "cl-1",
      date: "2026-01-05",
      amount: 1000,
      accountId: "bank-1",
    });
    expect(accountBalance(drawn, "bank-1")).toBe(6000);
    expect(cropLimitUsedPrincipal(drawn.cropLimits[0]!)).toBe(1000);

    // Settling 1000 principal (0 interest) deducts strictly 1000 once (leaving 5000, NOT 4000)
    const settled = settleCropLimit(drawn, {
      limitId: "cl-1",
      date: "2026-05-01",
      principalAmount: 1000,
      interestAmount: 0,
      accountId: "bank-1",
    });
    expect(settled.transactions).toHaveLength(2);
    expect(accountBalance(settled, "bank-1")).toBe(5000);
    expect(cropLimitUsedPrincipal(settled.cropLimits[0]!)).toBe(0);
    expect(settled.cropLimits[0]?.status).toBe("settled");

    // Synchronized delete of settlement removes tx, refunds 1000 (5000 -> 6000), restores used principal to 1000
    const settlePayId = settled.cropLimits[0]!.payments[1]!.id;
    const afterDeleteSettle = deleteCropLimitPayment(settled, "cl-1", settlePayId);
    expect(afterDeleteSettle.cropLimits[0]?.payments).toHaveLength(1);
    expect(afterDeleteSettle.transactions).toHaveLength(1);
    expect(accountBalance(afterDeleteSettle, "bank-1")).toBe(6000);
    expect(cropLimitUsedPrincipal(afterDeleteSettle.cropLimits[0]!)).toBe(1000);
    expect(afterDeleteSettle.cropLimits[0]?.status).toBe("active");
    expect(afterDeleteSettle.cropLimits[0]?.settledDate).toBeUndefined();

    // Synchronized delete of transfer removes deposit tx, restores bank-1 to 5000, resets used principal to 0
    const transferPayId = afterDeleteSettle.cropLimits[0]!.payments[0]!.id;
    const afterDeleteTransfer = deleteCropLimitPayment(afterDeleteSettle, "cl-1", transferPayId);
    expect(afterDeleteTransfer.cropLimits[0]?.payments).toHaveLength(0);
    expect(afterDeleteTransfer.transactions).toHaveLength(0);
    expect(accountBalance(afterDeleteTransfer, "bank-1")).toBe(5000);
    expect(cropLimitUsedPrincipal(afterDeleteTransfer.cropLimits[0]!)).toBe(0);
  });
});

describe("Merchant / Commission Agent Loan (Arhtiya Loan)", () => {
  it("calculates exact-day pro-rata simple interest, supports reverse rate, edits, repayments, and synced deletes", () => {
    expect(arhtiyaLoanDays("2026-01-01", "2026-03-15")).toBe(73);
    expect(calculateArhtiyaInterest(100000, 10, "2026-01-01", "2026-03-15")).toBe(2000);
    expect(calculateArhtiyaRateFromInterest(100000, 2000, "2026-01-01", "2026-03-15")).toBe(10);

    const base: FinanceData = {
      ...emptyData(),
      accounts: [
        { id: "bank-1", name: "Checking", type: "checking", openingBalance: 50000 },
        { id: "cash-1", name: "Wallet", type: "cash", openingBalance: 10000 },
      ],
    };

    // Mandatory accountId check
    expect(
      saveArhtiyaLoan(base, {
        name: "Mandi Advance",
        principal: 10000,
        startDate: "2026-01-01",
        endDate: "2026-03-15",
        annualInterestRate: 10,
        accountId: "",
      }),
    ).toBe(base);

    // Create Arhtiya loan with direct interest entry (reverse-calculates rate -> 10%)
    const created = saveArhtiyaLoan(base, {
      name: "Mandi Advance",
      merchantName: "Singh Traders",
      principal: 20000,
      startDate: "2026-01-01",
      endDate: "2026-03-15", // 73 days
      interestAmount: 400, // 20000 * 10% * 73/365 = 400
      accountId: "bank-1",
      depositPrincipal: false,
    });
    const loan = created.arhtiyaLoans![0]!;
    expect(loan.annualInterestRate).toBe(10);
    expect(loan.interestAmount).toBe(400);
    expect(netWorth(created).liabilities).toBe(20400);
    expect(accountBalance(created, "bank-1")).toBe(50000);

    // Edit End Date (146 days -> doubles exact interest to 800)
    const editedSpan = saveArhtiyaLoan(created, {
      id: loan.id,
      name: loan.name,
      merchantName: loan.merchantName,
      principal: 20000,
      startDate: "2026-01-01",
      endDate: "2026-05-27", // 146 days
      annualInterestRate: 10,
      accountId: "bank-1",
      depositPrincipal: false,
    });
    expect(arhtiyaLoanDays("2026-01-01", "2026-05-27")).toBe(146);
    expect(editedSpan.arhtiyaLoans![0]!.interestAmount).toBe(800);

    // Record partial repayment (5000 principal + 300 interest from bank-1 -> deducts 5300 strictly once)
    const paid1 = recordArhtiyaPayment(editedSpan, {
      loanId: loan.id,
      date: "2026-04-01",
      time: "14:00",
      principalAmount: 5000,
      interestAmount: 300,
      accountId: "bank-1",
      note: "Part 1",
    });
    expect(accountBalance(paid1, "bank-1")).toBe(44700);
    expect(arhtiyaPrincipalRemaining(paid1.arhtiyaLoans![0]!)).toBe(15000);
    expect(arhtiyaInterestRemaining(paid1.arhtiyaLoans![0]!)).toBe(500);
    expect(arhtiyaTotalDueRemaining(paid1.arhtiyaLoans![0]!)).toBe(15500);
    expect(paid1.transactions).toHaveLength(1);
    expect(paid1.transactions[0]?.arhtiyaPaymentType).toBe("Arhtiya Loan Repayment");

    // Edit individual payment row: move to cash-1 and change to 6000 principal + 200 interest
    const payId = paid1.arhtiyaLoans![0]!.payments[0]!.id;
    const editedPay = updateArhtiyaPayment(paid1, {
      loanId: loan.id,
      paymentId: payId,
      date: "2026-04-02",
      time: "15:10",
      principalPaid: 6000,
      interestPaid: 200,
      accountId: "cash-1",
      note: "Moved to wallet",
    });
    expect(accountBalance(editedPay, "bank-1")).toBe(50000);
    expect(accountBalance(editedPay, "cash-1")).toBe(3800);
    expect(arhtiyaPrincipalRemaining(editedPay.arhtiyaLoans![0]!)).toBe(14000);
    expect(arhtiyaInterestRemaining(editedPay.arhtiyaLoans![0]!)).toBe(600);

    // Delete individual payment row: removes payment, removes linked tx, restores cash-1 back to 10000
    const afterDelPay = deleteArhtiyaPayment(editedPay, loan.id, payId);
    expect(afterDelPay.arhtiyaLoans![0]!.payments).toHaveLength(0);
    expect(afterDelPay.transactions).toHaveLength(0);
    expect(accountBalance(afterDelPay, "cash-1")).toBe(10000);
    expect(arhtiyaTotalDueRemaining(afterDelPay.arhtiyaLoans![0]!)).toBe(20800);

    // Delete Arhtiya loan cleanly moves to trash
    const trashedLoan = deleteArhtiyaLoan(afterDelPay, loan.id);
    expect(trashedLoan.arhtiyaLoans).toHaveLength(0);
    expect(trashedLoan.trash).toHaveLength(1);
  });

  it("automatically deposits Arhtiya loan principal once on creation and updates or removes that disbursement on edit/delete", () => {
    const base: FinanceData = {
      ...emptyData(),
      accounts: [
        { id: "bank-1", name: "Checking", type: "checking", openingBalance: 50000 },
        { id: "cash-1", name: "Wallet", type: "cash", openingBalance: 10000 },
      ],
    };

    const created = saveArhtiyaLoan(base, {
      name: "Auto Deposit Advance",
      merchantName: "Singh Traders",
      principal: 20000,
      startDate: "2026-01-01",
      endDate: "2026-03-15",
      annualInterestRate: 10,
      accountId: "bank-1",
    });
    const loan = created.arhtiyaLoans![0]!;
    expect(loan.depositPrincipal).toBe(true);
    expect(loan.disbursementTxId).toBeTruthy();
    expect(created.transactions).toHaveLength(1);
    expect(created.transactions[0]?.arhtiyaPaymentType).toBe("Arhtiya Loan Disbursement");
    expect(created.transactions[0]?.kind).toBe("income");
    expect(accountBalance(created, "bank-1")).toBe(70000);

    // Edit principal & switch deposit account without duplicating disbursement
    const edited = saveArhtiyaLoan(created, {
      id: loan.id,
      name: "Auto Deposit Advance",
      merchantName: "Singh Traders",
      principal: 25000,
      startDate: "2026-01-01",
      endDate: "2026-03-15",
      annualInterestRate: 10,
      accountId: "cash-1",
    });
    expect(edited.transactions).toHaveLength(1);
    expect(edited.transactions[0]?.id).toBe(loan.disbursementTxId);
    expect(accountBalance(edited, "bank-1")).toBe(50000);
    expect(accountBalance(edited, "cash-1")).toBe(35000);

    // Deleting loan removes its linked disbursement transaction and restores cash-1
    const deleted = deleteArhtiyaLoan(edited, loan.id);
    expect(deleted.arhtiyaLoans).toHaveLength(0);
    expect(deleted.transactions).toHaveLength(0);
    expect(accountBalance(deleted, "cash-1")).toBe(10000);
  });

  it("handles Split Account validation, balances, running balances, filtering, search, and delete protection", () => {
    setActiveCurrency("USD");
    const base = data();
    // Missing / unassigned / exceeding validation
    expect(validateAccountSplits(100, [{ accountId: "chk", amount: 100 }])).toBe(
      "An account split needs at least two lines.",
    );
    expect(
      validateAccountSplits(100, [
        { accountId: "chk", amount: 60 },
        { accountId: "", amount: 40 },
      ]),
    ).toBe("Every account line needs an account.");
    expect(
      validateAccountSplits(100, [
        { accountId: "chk", amount: 60 },
        { accountId: "cash", amount: 25 },
      ]),
    ).toBe("$15.00 still unassigned across accounts.");
    expect(
      validateAccountSplits(100, [
        { accountId: "chk", amount: 60 },
        { accountId: "cash", amount: 50 },
      ]),
    ).toBe("Account splits exceed the total by $10.00.");
    expect(
      validateAccountSplits(100, [
        { accountId: "chk", amount: 60 },
        { accountId: "cash", amount: 40 },
      ]),
    ).toBeNull();
    expect(accountSplitRemaining(100, [{ amount: 60 }, { amount: 15 }])).toBe(25);

    const expTx: Transaction = {
      id: "split-exp-1",
      accountId: "chk",
      accountSplits: [
        { accountId: "chk", amount: 60 },
        { accountId: "cash", amount: 25 },
        { accountId: "cc", amount: 15 },
      ],
      date: "2026-03-01",
      description: "Split Farm Supplies",
      kind: "expense",
      amount: 100,
      splits: [{ categoryId: "groceries", amount: 100 }],
      tags: ["farm"],
    };
    const incTx: Transaction = {
      id: "split-inc-1",
      accountId: "chk",
      accountSplits: [
        { accountId: "chk", amount: 800, percentage: 80 },
        { accountId: "sav", amount: 200, percentage: 20 },
      ],
      date: "2026-03-02",
      description: "Harvest Sale",
      kind: "income",
      amount: 1000,
      splits: [{ categoryId: "salary", amount: 1000 }],
      tags: [],
    };
    const d: FinanceData = {
      ...base,
      accounts: [
        ...base.accounts,
        { id: "cash", name: "Cash", type: "cash", openingBalance: 100 },
        { id: "sav", name: "Savings", type: "savings", openingBalance: 5000 },
      ],
      transactions: [expTx, incTx],
    };

    // Balances adjust strictly once per split account
    // Initial: chk=1000, sav=5000, cc=-200, cash=100
    expect(accountEffect(expTx, "chk")).toBe(-60);
    expect(accountEffect(expTx, "cash")).toBe(-25);
    expect(accountEffect(expTx, "cc")).toBe(-15);
    expect(accountEffect(expTx, "sav")).toBe(0);
    expect(accountEffect(incTx, "chk")).toBe(800);
    expect(accountEffect(incTx, "sav")).toBe(200);

    expect(accountBalance(d, "chk")).toBe(1740); // 1000 - 60 + 800
    expect(accountBalance(d, "cash")).toBe(75); // 100 - 25
    expect(accountBalance(d, "cc")).toBe(-215); // -200 - 15
    expect(accountBalance(d, "sav")).toBe(5200); // 5000 + 200
    expect(totalBalance(d)).toBe(6800); // (1000+5000-200+100) - 100 + 1000 = 5900 + 900 = 6800
    expect(netWorth(d).net).toBe(1800); // 6800 - 5000 loan debt

    expect(runningBalances(d, "chk").get("split-exp-1")).toBe(940);
    expect(runningBalances(d, "chk").get("split-inc-1")).toBe(1740);
    expect(runningBalances(d, "cash").get("split-exp-1")).toBe(75);
    expect(runningBalances(d, "sav").get("split-inc-1")).toBe(5200);

    // Filter, search, bulk delete protection, and CSV export include split accounts
    expect(transactionTouchesAccount(expTx, "cc")).toBe(true);
    expect(filterTransactions(d, { account: "cc" }).map((t) => t.id)).toEqual(["split-exp-1"]);
    expect(filterTransactions(d, { account: "sav" }).map((t) => t.id)).toEqual(["split-inc-1"]);
    expect(searchAll(d, "Cash").transactions.map((t) => t.id)).toEqual(["split-exp-1"]);
    expect(previewBulkDeleteAccounts(d, ["cc"]).blocked.map((a) => a.id)).toEqual(["cc"]);
    expect(toCSV(d)).toContain("Checking (60.00); Cash (25.00); Card (15.00)");

    // Editing / deleting restores split accounts cleanly
    const deleted = moveToTrash(d, "transaction", "split-exp-1");
    expect(accountBalance(deleted, "chk")).toBe(1800);
    expect(accountBalance(deleted, "cash")).toBe(100);
    expect(accountBalance(deleted, "cc")).toBe(-200);
  });

  it("groups monthly statement cycles with month-end clamping and tracks credit card statement vs general payments", () => {
    setActiveCurrency("USD");
    // Mid-month statement day 15 -> 16th of prior month through 15th of current month
    expect(statementPeriodForDate(15, "2026-03-10")).toEqual({
      id: "2026-03-15",
      startDate: "2026-02-16",
      endDate: "2026-03-15",
    });
    expect(statementPeriodForDate(15, "2026-03-16")).toEqual({
      id: "2026-04-15",
      startDate: "2026-03-16",
      endDate: "2026-04-15",
    });

    // Shorter month clamping (statementDay 31 in Feb non-leap & leap years)
    expect(statementPeriodForDate(31, "2025-02-28")).toEqual({
      id: "2025-02-28",
      startDate: "2025-02-01",
      endDate: "2025-02-28",
    });
    expect(statementPeriodForDate(31, "2024-02-29")).toEqual({
      id: "2024-02-29",
      startDate: "2024-02-01",
      endDate: "2024-02-29",
    });
    expect(statementPeriodForDate(30, "2025-03-01")).toEqual({
      id: "2025-03-30",
      startDate: "2025-03-01",
      endDate: "2025-03-30",
    });

    const base = data();
    const d: FinanceData = {
      ...base,
      accounts: [
        {
          id: "chk",
          name: "Farm Checking",
          type: "checking",
          openingBalance: 2000,
          statementDay: 15,
        },
        { id: "cash-flat", name: "Petty Cash", type: "cash", openingBalance: 500 },
        { id: "cc", name: "Agri Card", type: "credit", openingBalance: 0, statementDay: 15 },
      ],
      transactions: [
        {
          id: "t1",
          accountId: "cc",
          date: "2026-02-20",
          description: "Seeds",
          kind: "expense",
          amount: 300,
          splits: [{ categoryId: "c", amount: 300 }],
          tags: [],
        },
        {
          id: "t2",
          accountId: "cc",
          date: "2026-03-10",
          description: "Fertilizer",
          kind: "expense",
          amount: 200,
          splits: [{ categoryId: "c", amount: 200 }],
          tags: [],
        },
        {
          id: "t3",
          accountId: "cc",
          date: "2026-03-20",
          description: "Diesel",
          kind: "expense",
          amount: 100,
          splits: [{ categoryId: "c", amount: 100 }],
          tags: [],
        },
        // Partial payment ($200) toward Feb 16 – Mar 15 statement recorded during Mar 16 – Apr 15 cycle
        {
          id: "p1",
          accountId: "chk",
          toAccountId: "cc",
          statementPeriodId: "2026-03-15",
          date: "2026-03-25",
          description: "Partial Card Payment",
          kind: "transfer",
          amount: 200,
          splits: [],
          tags: [],
        },
        // General payment ($50) not tied to any specific statement cycle
        {
          id: "p-gen",
          accountId: "chk",
          toAccountId: "cc",
          date: "2026-03-26",
          description: "General Card Payment",
          kind: "transfer",
          amount: 50,
          splits: [],
          tags: [],
        },
      ],
    };

    // Fallback rule: account without statementDay produces no statement cycles
    expect(accountStatementCycles(d, "cash-flat")).toEqual([]);

    // Checking account cycles (with statementDay 15)
    const chkCycles = accountStatementCycles(d, "chk");
    expect(chkCycles).toHaveLength(1);
    expect(chkCycles[0]).toMatchObject({
      id: "2026-04-15",
      startDate: "2026-03-16",
      endDate: "2026-04-15",
      startingBalance: 2000,
      periodNet: -250,
      endingBalance: 1750,
    });
    expect(accountBalance(d, "chk")).toBe(1750);

    // Credit card cycles (newest first)
    const ccCycles = accountStatementCycles(d, "cc");
    expect(ccCycles).toHaveLength(2);
    expect(ccCycles[0]).toMatchObject({
      id: "2026-04-15",
      startDate: "2026-03-16",
      endDate: "2026-04-15",
      statementOwed: 100,
      paidTowardStatement: 0,
      remainingStatementBalance: 100,
      paymentStatus: "unpaid",
    });
    expect(ccCycles[1]).toMatchObject({
      id: "2026-03-15",
      startDate: "2026-02-16",
      endDate: "2026-03-15",
      statementOwed: 500,
      paidTowardStatement: 200,
      remainingStatementBalance: 300,
      paymentStatus: "partial",
    });
    expect(accountBalance(d, "cc")).toBe(-350); // -600 charges + 200 + 50 payments

    // Paying remaining $300 marks 2026-03-15 statement cycle Paid and adjusts both accounts once
    const fullyPaid: FinanceData = {
      ...d,
      transactions: [
        ...d.transactions,
        {
          id: "p2",
          accountId: "chk",
          toAccountId: "cc",
          statementPeriodId: "2026-03-15",
          date: "2026-03-28",
          description: "Final Card Payment",
          kind: "transfer",
          amount: 300,
          splits: [],
          tags: [],
        },
      ],
    };
    const cyclesAfter = accountStatementCycles(fullyPaid, "cc");
    expect(cyclesAfter[1]).toMatchObject({
      id: "2026-03-15",
      statementOwed: 500,
      paidTowardStatement: 500,
      remainingStatementBalance: 0,
      paymentStatus: "paid",
    });
    expect(accountBalance(fullyPaid, "chk")).toBe(1450);
    expect(accountBalance(fullyPaid, "cc")).toBe(-50);
    expect(statementPeriodLabelForTx(fullyPaid, fullyPaid.transactions[3]!)).toBe(
      "2026-02-16 – 2026-03-15",
    );
  });
});
