import { describe, expect, it } from "vitest";
import { accountBalance, debtRemaining, emptyData, netWorth, validateSplits, type FinanceData } from "@/lib/finance";

function data(): FinanceData {
  return {
    ...emptyData(),
    accounts: [
      { id: "chk", name: "Checking", type: "checking", openingBalance: 1000 },
      { id: "cc", name: "Card", type: "credit", openingBalance: -200 },
    ],
    debts: [{ id: "loan", name: "Car", lender: "Bank", principal: 10000, interestRate: 5, minimumPayment: 300, startingBalance: 5000 }],
    transactions: [
      { id: "1", accountId: "chk", date: "2026-01-01", description: "Pay", kind: "income", amount: 500, splits: [{ categoryId: "c", amount: 500 }], tags: [] },
      { id: "2", accountId: "chk", date: "2026-01-02", description: "Loan", kind: "expense", amount: 300, splits: [{ categoryId: "c", amount: 300 }], tags: [], debtId: "loan" },
    ],
  };
}

describe("split validation", () => {
  it("accepts splits that add up to the total", () => {
    expect(validateSplits(100, [{ categoryId: "a", amount: 60.1 }, { categoryId: "b", amount: 39.9 }])).toBeNull();
  });
  it("rejects splits that fall short of or exceed the total", () => {
    expect(validateSplits(100, [{ categoryId: "a", amount: 60 }])).toMatch(/unassigned/);
    expect(validateSplits(100, [{ categoryId: "a", amount: 60 }, { categoryId: "b", amount: 50 }])).toMatch(/exceed/);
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
