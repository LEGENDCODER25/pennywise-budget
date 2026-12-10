import { lentEntries, type FinanceData, type Transaction } from "./finance";

/** Resolve old link fields without modifying saved ledger entries. */
export function originalTransaction(data: FinanceData, tx: Transaction) {
  const id =
    tx.originalTransactionId ??
    tx.originalExpenseId ??
    (tx.lentId ? lentEntries(data).find((entry) => entry.id === tx.lentId)?.txId : undefined);
  if (id) return data.transactions.find((entry) => entry.id === id && entry.id !== tx.id);
  // An old repayment is only unambiguous when there is exactly one recorded borrowing.
  if (
    tx.kind === "transfer" &&
    data.accounts.some((a) => a.id === tx.toAccountId && a.type === "payable")
  ) {
    const borrows = borrowingTransactions(data, tx.toAccountId ?? "").filter(
      (entry) => entry.date <= tx.date,
    );
    if (borrows.length === 1) return borrows[0];
  }
  return undefined;
}

export function borrowingTransactions(data: FinanceData, payableId: string) {
  return data.transactions.filter(
    (tx) => tx.kind === "transfer" && tx.accountId === payableId && tx.toAccountId,
  );
}

export function relatedTransactions(data: FinanceData, tx: Transaction) {
  return data.transactions.filter((entry) => originalTransaction(data, entry)?.id === tx.id);
}
