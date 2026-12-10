import { describe, expect, it } from "vitest";
import { emptyData, normalizeData, type Transaction } from "@/lib/finance";
import { originalTransaction, relatedTransactions } from "@/lib/transaction-links";

const tx = (id: string, patch: Partial<Transaction> = {}): Transaction => ({
  id,
  accountId: "cash",
  date: "2026-12-10",
  description: id,
  kind: "expense",
  amount: 100,
  splits: [],
  tags: [],
  ...patch,
});

describe("Two-way transaction links", () => {
  it.each(["refund", "reimbursement"] as const)("%s links in both directions", (kind) => {
    const data = emptyData();
    const expense = tx("expense");
    const child = tx("returned", { kind, originalExpenseId: expense.id, amount: 20 });
    data.transactions = [expense, child];
    expect(originalTransaction(data, child)?.id).toBe("expense");
    expect(relatedTransactions(data, expense).map((entry) => entry.id)).toEqual(["returned"]);
  });
  it("links collections to their original lent split, not to another loan", () => {
    const data = emptyData();
    const expense = tx("expense", {
      splits: [
        { categoryId: "", isLent: true, lentId: "split-loan", borrower: "Sam", amount: 100 },
      ],
    });
    const collection = tx("collection", { kind: "collection", lentId: "split-loan", amount: 40 });
    data.transactions = [expense, tx("other", { kind: "lent" }), collection];
    expect(originalTransaction(data, collection)?.id).toBe("expense");
    expect(relatedTransactions(data, expense).map((entry) => entry.id)).toEqual(["collection"]);
  });
  it("links repayments to the selected borrowing when a lender has several loans", () => {
    const data = emptyData();
    data.accounts = [{ id: "payable", name: "Loan", type: "payable", openingBalance: 0 }];
    const borrow = tx("borrow", { kind: "transfer", accountId: "payable", toAccountId: "cash" });
    const child = tx("repayment", {
      kind: "transfer",
      toAccountId: "payable",
      originalTransactionId: "borrow",
    });
    data.transactions = [borrow, tx("second-borrow", { ...borrow, id: "second-borrow" }), child];
    expect(originalTransaction(data, child)?.id).toBe("borrow");
    expect(relatedTransactions(data, borrow).map((entry) => entry.id)).toEqual(["repayment"]);
  });
  it("does not guess an ambiguous legacy repayment or fabricate an opening transaction", () => {
    const data = emptyData();
    data.accounts = [{ id: "payable", name: "Loan", type: "payable", openingBalance: -100 }];
    const child = tx("repayment", { kind: "transfer", toAccountId: "payable" });
    data.transactions = [child];
    expect(originalTransaction(data, child)).toBeUndefined();
    const borrow = tx("borrow", { kind: "transfer", accountId: "payable", toAccountId: "cash" });
    data.transactions.push(borrow);
    expect(originalTransaction(data, child)?.id).toBe("borrow");
    data.transactions.push(tx("second", { ...borrow, id: "second" }));
    expect(originalTransaction(data, child)).toBeUndefined();
  });
  it("preserves saved view preferences and new links during migration", () => {
    const saved = {
      ...emptyData(),
      settings: { language: "en", defaultView: "list", custom: "kept" },
      transactions: [tx("repayment", { originalTransactionId: "borrow" })],
    };
    const restored = normalizeData(JSON.parse(JSON.stringify(saved)));
    expect(restored.settings.defaultView).toBe("list");
    expect(restored.transactions[0]?.originalTransactionId).toBe("borrow");
    expect(restored.settings).toMatchObject({ custom: "kept" });
  });
});
