import { describe, expect, it } from "vitest";
import {
  accountBalance,
  debtRemaining,
  spendingBreakdown,
  tagBreakdown,
  incomeTotal,
  signed,
  validateTransfer,
  adjustStockQuantity,
  toCSV,
  emptyData,
  netWorth,
  validateSplits,
  type FinanceData,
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
  it("collection reduces receivable, deposits to bank, and preserves net worth", () => {
    const d = fixture();
    d.accounts.push({ id: "lent", name: "Sam", type: "receivable", openingBalance: 200 });
    const before = netWorth(d).net;
    expect(validateTransfer(d, "lent", "chk", 50, true)).toBeNull();
    d.transactions.push({
      id: "collection",
      accountId: "lent",
      toAccountId: "chk",
      date: "2026-12-06",
      description: "Collection",
      kind: "transfer",
      amount: 50,
      splits: [],
      tags: [],
    });
    expect(accountBalance(d, "lent")).toBe(150);
    expect(accountBalance(d, "chk")).toBe(950);
    expect(netWorth(d).net).toBe(before);
    expect(spendingBreakdown(d)[0]?.total).toBe(100);
    expect(incomeTotal(d)).toBe(0);
    expect(toCSV(d)).toContain("Collection");
    expect(validateTransfer(d, "lent", "chk", 151, true)).toMatch(/exceeds/);
    expect(validateTransfer(d, "lent", "cc", 10, true)).not.toBeNull();
    expect(validateTransfer(d, "chk", "chk", 10)).not.toBeNull();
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
