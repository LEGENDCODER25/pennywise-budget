import { lentEntries, type Account, type FinanceData, type Transaction } from "./finance";

/** Regular liquid deposit accounts (excludes credit cards, loans, payables, legacy receivables). */
export function isRegularDepositAccount(a: Pick<Account, "type">): boolean {
  return a.type === "checking" || a.type === "savings" || a.type === "cash";
}

export type LoanEditTarget =
  | { kind: "cropPayment"; limitId: string; paymentId: string }
  | { kind: "arhtiyaPayment"; loanId: string; paymentId: string }
  | { kind: "arhtiyaLoan"; loanId: string }
  | { kind: "standardDebt"; debtId: string }
  | { kind: "standardPayment"; debtId: string; txId: string };

/** Identify whether a transaction belongs to a parent loan so edits stay strictly linked. */
export function resolveLoanEditTarget(data: FinanceData, tx: Transaction): LoanEditTarget | null {
  const cropLimit = (data.cropLimits ?? []).find(
    (c) =>
      (tx.cropLimitId && c.id === tx.cropLimitId) ||
      c.payments.some(
        (p) =>
          p.transactionId === tx.id || (tx.cropLimitPaymentId && p.id === tx.cropLimitPaymentId),
      ),
  );
  if (cropLimit) {
    const payment = cropLimit.payments.find(
      (p) => (tx.cropLimitPaymentId && p.id === tx.cropLimitPaymentId) || p.transactionId === tx.id,
    );
    if (payment) {
      return { kind: "cropPayment", limitId: cropLimit.id, paymentId: payment.id };
    }
  }

  const arhtiyaLoan = (data.arhtiyaLoans ?? []).find(
    (l) =>
      (tx.arhtiyaLoanId && l.id === tx.arhtiyaLoanId) ||
      l.disbursementTxId === tx.id ||
      l.payments.some(
        (p) => p.transactionId === tx.id || (tx.arhtiyaPaymentId && p.id === tx.arhtiyaPaymentId),
      ),
  );
  if (arhtiyaLoan) {
    const payment = arhtiyaLoan.payments.find(
      (p) => (tx.arhtiyaPaymentId && p.id === tx.arhtiyaPaymentId) || p.transactionId === tx.id,
    );
    if (payment) {
      return { kind: "arhtiyaPayment", loanId: arhtiyaLoan.id, paymentId: payment.id };
    }
    return { kind: "arhtiyaLoan", loanId: arhtiyaLoan.id };
  }

  const stdDebtDisbursement = data.debts.find(
    (d) =>
      (tx.loanDisbursementDebtId && d.id === tx.loanDisbursementDebtId) ||
      d.disbursementTxId === tx.id,
  );
  if (stdDebtDisbursement) {
    return { kind: "standardDebt", debtId: stdDebtDisbursement.id };
  }

  if (tx.debtId && data.debts.some((d) => d.id === tx.debtId)) {
    return { kind: "standardPayment", debtId: tx.debtId, txId: tx.id };
  }

  return null;
}

/** Resolve blocked Crop Limit payment deletion before prompting or calling moveToTrash. */
export function findLinkedCropPayment(data: FinanceData, tx: Transaction) {
  const limit = (data.cropLimits ?? []).find(
    (c) =>
      (tx.cropLimitId && c.id === tx.cropLimitId) ||
      c.payments.some(
        (p) =>
          p.transactionId === tx.id || (tx.cropLimitPaymentId && p.id === tx.cropLimitPaymentId),
      ),
  );
  if (!limit) return null;
  const payment = limit.payments.find(
    (p) => (tx.cropLimitPaymentId && p.id === tx.cropLimitPaymentId) || p.transactionId === tx.id,
  );
  if (!payment) return null;
  return { limit, payment };
}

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
