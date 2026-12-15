import {
  accountBalance,
  accountTypeLabel,
  arhtiyaLoanDays,
  arhtiyaTotalDueRemaining,
  arhtiyaTotalPaid,
  categoryLabel,
  cropLimitAvailableLimit,
  cropLimitDisplayRate,
  cropLimitExpiryDate,
  cropLimitSanctionedLimit,
  cropLimitUsedPrincipal,
  DEFAULT_CROP_REVOLVING_YEARS,
  type FinanceData,
  type Transaction,
} from "./finance";

/** Builds a multi-sheet .xlsx in the browser and downloads it. */
export async function exportExcel(
  data: FinanceData,
  txs: Transaction[] = data.transactions,
  fileName = `ledgerly-${new Date().toISOString().slice(0, 10)}.xlsx`,
) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const add = (name: string, rows: Record<string, unknown>[]) =>
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), name);
  const acc = (id?: string) => data.accounts.find((a) => a.id === id)?.name ?? "";
  add(
    "Accounts",
    data.accounts.map((a) => ({
      Name: a.name,
      Type: accountTypeLabel(a.type),
      Opening: a.openingBalance,
      Balance: accountBalance(data, a.id),
      "Due day": a.dueDay ?? "",
      "Include in Total": a.includeInTotal !== false ? "Yes" : "No",
    })),
  );
  add(
    "Transactions",
    txs.flatMap((t) =>
      (t.splits.length ? t.splits : [null]).map((s) => ({
        Date: t.date,
        Time: t.time ?? "",
        Description: t.description,
        Type: t.kind,
        Account: acc(t.accountId),
        "To Account": acc(t.toAccountId),
        Total: t.amount,
        Category: s ? categoryLabel(data, s) : (t.cropPaymentType ?? t.arhtiyaPaymentType ?? ""),
        "Split amount": s?.amount ?? t.amount,
        Tags: t.tags.join(", "),
        Purpose: t.purpose ?? "",
        Borrower: s?.borrower ?? t.borrower ?? "",
      })),
    ),
  );
  add(
    "Debts",
    data.debts.map((d) => ({
      Name: d.name,
      Lender: d.lender,
      Principal: d.principal,
      "Interest %": d.interestRate,
      "Minimum payment": d.minimumPayment,
      "Starting balance": d.startingBalance,
    })),
  );
  add(
    "Crop Limits",
    (data.cropLimits ?? []).map((c) => ({
      Name: c.name,
      Lender: c.lender ?? "",
      "Revolving Term": `${c.revolvingYears ?? DEFAULT_CROP_REVOLVING_YEARS} Years`,
      "Interest Cycle": `${c.cycleMonths} Months`,
      "Cycle #": c.cycleNumber ?? 1,
      Status: c.status,
      "Total Sanctioned Limit": cropLimitSanctionedLimit(c),
      "Used Principal": cropLimitUsedPrincipal(c),
      "Available Remaining Limit": cropLimitAvailableLimit(c),
      "Annual Rate %": cropLimitDisplayRate(c)?.rate ?? "",
      "Start Date": c.startDate,
      "Expiry / Renewal Date": cropLimitExpiryDate(c),
      "Interest Start Date": c.interestStartDate,
    })),
  );
  add(
    "Arhtiya Loans",
    (data.arhtiyaLoans ?? []).map((al) => ({
      Name: al.name,
      Agent: al.merchantName ?? "",
      "Start Date": al.startDate,
      "End Date": al.endDate,
      Days: arhtiyaLoanDays(al.startDate, al.endDate),
      Principal: al.principal,
      "Annual Rate %": al.annualInterestRate ?? "",
      "Pro-rata Interest": al.interestAmount,
      "Total Paid": arhtiyaTotalPaid(al),
      "Due Remaining": arhtiyaTotalDueRemaining(al),
      Account: acc(al.accountId),
    })),
  );
  add(
    "Budgets",
    data.budgets.map((b) => ({
      Category: data.categories.find((c) => c.id === b.categoryId)?.name ?? "",
      "Monthly budget": b.amount,
    })),
  );
  add(
    "Recurring",
    data.recurring.map((r) => ({
      Description: r.template.description,
      Amount: r.template.amount,
      Frequency: r.frequency,
      "Next date": r.nextDate,
    })),
  );
  add(
    "Stock",
    data.stock.map((s) => ({ Item: s.name, Unit: s.unit, Quantity: s.quantity })),
  );
  XLSX.writeFile(wb, fileName);
}
