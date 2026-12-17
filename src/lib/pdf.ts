import type { jsPDF as JsPdfType } from "jspdf";
import { exportExcel } from "./excel";
import {
  accountBalance,
  accountEffect,
  accountTypeLabel,
  arhtiyaInterestPaid,
  arhtiyaInterestRemaining,
  arhtiyaLoanDays,
  arhtiyaPrincipalPaid,
  arhtiyaPrincipalRemaining,
  arhtiyaTotalDueRemaining,
  arhtiyaTotalPaid,
  categoryLabel,
  cropLimitAvailableLimit,
  cropLimitDisplayRate,
  cropLimitExpiryDate,
  cropLimitNextInterestDueDate,
  cropLimitSanctionedLimit,
  cropLimitUsedPrincipal,
  DEFAULT_CROP_REVOLVING_YEARS,
  debtPaid,
  debtRemaining,
  formatTxDateTime,
  KIND_LABEL,
  money,
  netWorth,
  personTransactionExportRows,
  runningBalances,
  signed,
  sortTransactionsDesc,
  totalBalance,
  transactionTouchesAccount,
  type Account,
  type ArhtiyaLoan,
  type Category,
  type CropLimit,
  type Debt,
  type FinanceData,
  type PersonAccountSummary,
  type StatementCycle,
  type Transaction,
} from "./finance";

type PdfWithTable = JsPdfType & { lastAutoTable?: { finalY: number } };

const todayStamp = () => new Date().toISOString().slice(0, 10);

const slug = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "report";

/** Replace glyphs outside standard Helvetica WinAnsi encoding (e.g. ₹) so PDF text renders cleanly. */
const pdfMoney = (n: number) => money(n).replace(/₹/g, "INR ");

const safeText = (s: string) => s.replace(/₹/g, "INR ");

async function createPdf(title: string, subtitle: string) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ unit: "pt", format: "a4" }) as PdfWithTable;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(safeText(title), 40, 44);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(90, 98, 110);
  doc.text(safeText(subtitle), 40, 62);
  doc.setTextColor(20, 24, 31);

  return { doc, autoTable, nextY: () => (doc.lastAutoTable?.finalY ?? 76) + 18 };
}

function sectionHeading(doc: PdfWithTable, label: string, y: number): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  let startY = y;
  if (startY > pageHeight - 90) {
    doc.addPage();
    startY = 44;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.text(safeText(label), 40, startY);
  return startY + 8;
}

export async function downloadAccountPdf(data: FinanceData, account: Account) {
  const stamp = todayStamp();
  const { doc, autoTable, nextY } = await createPdf(
    `Account Statement — ${account.name}`,
    `${accountTypeLabel(account.type)} · Exported ${stamp}`,
  );
  const currentBal = accountBalance(data, account.id);
  const txs = sortTransactionsDesc(
    data.transactions.filter((tx) => transactionTouchesAccount(tx, account.id)),
    data.transactions,
  );
  const balances = runningBalances(data, account.id);
  const accName = (id?: string) =>
    id ? (data.accounts.find((a) => a.id === id)?.name ?? "Deleted account") : "No linked account";

  autoTable(doc, {
    startY: 78,
    head: [["Account Summary", "Value"]],
    body: [
      ["Account Name", safeText(account.name)],
      ["Account Type", accountTypeLabel(account.type)],
      ["Opening Balance", pdfMoney(account.openingBalance)],
      ["Current Balance", pdfMoney(currentBal)],
      ["Include in Total Cash", account.includeInTotal !== false ? "Yes" : "No"],
      ["Transactions", String(txs.length)],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  });

  const y = sectionHeading(doc, "Transaction Ledger", nextY());
  autoTable(doc, {
    startY: y,
    head: [["Date & Time", "Description", "Category / Details", "Type", "Amount", "Balance After"]],
    body: txs.length
      ? txs.map((tx) => {
          const details =
            tx.kind === "transfer"
              ? tx.toAccountId === account.id
                ? `From ${accName(tx.accountId)}`
                : `To ${accName(tx.toAccountId)}`
              : tx.kind === "lent"
                ? `Lent to ${tx.borrower ?? "—"}`
                : tx.kind === "collection"
                  ? `Collected from ${tx.borrower ?? "—"}`
                  : tx.cropPaymentType
                    ? tx.cropPaymentType
                    : tx.arhtiyaPaymentType
                      ? tx.arhtiyaPaymentType
                      : tx.accountSplits?.length
                        ? `Split Account: ${tx.splits.map((s) => categoryLabel(data, s)).join(", ")}`
                        : tx.splits.map((s) => categoryLabel(data, s)).join(", ");
          const afterBal = balances.get(tx.id);
          return [
            formatTxDateTime(tx.date, tx.time),
            safeText(tx.description),
            safeText(details),
            KIND_LABEL[tx.kind],
            pdfMoney(accountEffect(tx, account.id)),
            afterBal !== undefined ? pdfMoney(afterBal) : "—",
          ];
        })
      : [["—", "No transactions recorded in this account", "", "", "", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`${slug(account.name)}-statement-${stamp}.pdf`);
}

export async function downloadAccountStatementPdf(
  data: FinanceData,
  account: Account,
  cycle: StatementCycle,
) {
  const stamp = todayStamp();
  const { doc, autoTable, nextY } = await createPdf(
    `Statement Period — ${account.name}`,
    `${cycle.startDate} to ${cycle.endDate} · ${accountTypeLabel(account.type)} · Exported ${stamp}`,
  );
  const balances = runningBalances(data, account.id);
  const accName = (id?: string) =>
    id ? (data.accounts.find((a) => a.id === id)?.name ?? "Deleted account") : "No linked account";

  const summaryRows: [string, string][] = [
    ["Account Name", safeText(account.name)],
    ["Account Type", accountTypeLabel(account.type)],
    ["Statement Period", `${cycle.startDate} to ${cycle.endDate}`],
    ["Starting Balance", pdfMoney(cycle.startingBalance)],
    ["Period Net", pdfMoney(cycle.periodNet)],
    ["Ending Balance", pdfMoney(cycle.endingBalance)],
    ["Transactions", String(cycle.transactions.length)],
  ];
  if (account.type === "credit" && cycle.statementOwed > 0) {
    summaryRows.push(
      ["Statement Charges", pdfMoney(cycle.statementOwed)],
      ["Paid Toward Statement", pdfMoney(cycle.paidTowardStatement)],
      ["Remaining Statement Balance", pdfMoney(cycle.remainingStatementBalance)],
      [
        "Status",
        cycle.paymentStatus === "paid"
          ? "Paid"
          : cycle.paymentStatus === "partial"
            ? "Partially Paid"
            : "Unpaid",
      ],
    );
  }

  autoTable(doc, {
    startY: 78,
    head: [["Statement Summary", "Value"]],
    body: summaryRows,
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  });

  const y = sectionHeading(doc, "Statement Transactions", nextY());
  autoTable(doc, {
    startY: y,
    head: [["Date & Time", "Description", "Category / Details", "Type", "Amount", "Balance After"]],
    body: cycle.transactions.length
      ? cycle.transactions.map((tx) => {
          const details =
            tx.kind === "transfer"
              ? tx.toAccountId === account.id
                ? `From ${accName(tx.accountId)}`
                : `To ${accName(tx.toAccountId)}`
              : tx.kind === "lent"
                ? `Lent to ${tx.borrower ?? "—"}`
                : tx.kind === "collection"
                  ? `Collected from ${tx.borrower ?? "—"}`
                  : tx.cropPaymentType
                    ? tx.cropPaymentType
                    : tx.arhtiyaPaymentType
                      ? tx.arhtiyaPaymentType
                      : tx.accountSplits?.length
                        ? `Split Account: ${tx.splits.map((s) => categoryLabel(data, s)).join(", ")}`
                        : tx.splits.map((s) => categoryLabel(data, s)).join(", ");
          const afterBal = balances.get(tx.id);
          return [
            formatTxDateTime(tx.date, tx.time),
            safeText(tx.description),
            safeText(details),
            KIND_LABEL[tx.kind],
            pdfMoney(accountEffect(tx, account.id)),
            afterBal !== undefined ? pdfMoney(afterBal) : "—",
          ];
        })
      : [["—", "No transactions in this statement period", "", "", "", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`${slug(account.name)}-statement-${cycle.startDate}-to-${cycle.endDate}.pdf`);
}

export async function downloadCropLimitPdf(data: FinanceData, limit: CropLimit) {
  const stamp = todayStamp();
  const usedBal = cropLimitUsedPrincipal(limit);
  const availableBal = cropLimitAvailableLimit(limit);
  const sanctioned = cropLimitSanctionedLimit(limit);
  const rateInfo = cropLimitDisplayRate(limit);
  const revolvingYears = limit.revolvingYears ?? DEFAULT_CROP_REVOLVING_YEARS;
  const { doc, autoTable, nextY } = await createPdf(
    `Crop Limit Loan Statement — ${limit.name}`,
    `${revolvingYears}-Year Revolving Term · ${limit.cycleMonths}-Mo Interest Cycle #${limit.cycleNumber ?? 1} · Status: ${
      limit.status === "settled" ? "Settled" : "Active"
    } · Exported ${stamp}`,
  );

  autoTable(doc, {
    startY: 78,
    head: [["Loan Summary", "Value"]],
    body: [
      ["Loan Name", safeText(limit.name)],
      ["Lender / Bank", safeText(limit.lender || "—")],
      ["Total Sanctioned Limit", pdfMoney(sanctioned)],
      ["Used Principal", pdfMoney(usedBal)],
      ["Available Remaining Limit", pdfMoney(availableBal)],
      ["Revolving Term", `${revolvingYears} Years`],
      ["Start Date", limit.startDate],
      ["Expiry / Renewal Date", cropLimitExpiryDate(limit)],
      ["Interest Start Date", limit.interestStartDate],
      ["Next 6-Month Interest Due", usedBal > 0 ? cropLimitNextInterestDueDate(limit) : "—"],
      [
        "Annual Interest Rate",
        rateInfo ? `${rateInfo.rate.toFixed(2)}% (${rateInfo.source})` : "Auto on payment",
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  });

  const y = sectionHeading(doc, "Transfer, Payment & Settlement History", nextY());
  const accName = (id?: string) =>
    id ? (data.accounts.find((a) => a.id === id)?.name ?? "Deleted account") : "—";
  autoTable(doc, {
    startY: y,
    head: [
      [
        "Date & Time",
        "Type",
        "Linked Account",
        "Principal",
        "Interest",
        "Total",
        "Implied APR",
        "Note",
      ],
    ],
    body: limit.payments.length
      ? [...limit.payments]
          .reverse()
          .map((p) => [
            formatTxDateTime(p.date, p.time),
            p.type === "transfer"
              ? "Transfer to Account"
              : p.type === "interest_only"
                ? "Interest Only"
                : "Settlement",
            safeText(accName(p.accountId)),
            pdfMoney(p.principalPaid),
            pdfMoney(p.interestPaid),
            pdfMoney(p.totalPaid),
            p.impliedAnnualRate !== undefined ? `${p.impliedAnnualRate.toFixed(2)}%` : "—",
            safeText(p.note ?? ""),
          ])
      : [["—", "No transactions recorded yet", "", "", "", "", "", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8 },
  });

  doc.save(`${slug(limit.name)}-loan-statement-${stamp}.pdf`);
}

export async function downloadDebtPdf(data: FinanceData, debt: Debt) {
  const stamp = todayStamp();
  const remaining = debtRemaining(data, debt.id);
  const totalPaid = debtPaid(data, debt.id);
  const payments = sortTransactionsDesc(
    data.transactions.filter((tx) => tx.debtId === debt.id),
    data.transactions,
  );
  const { doc, autoTable, nextY } = await createPdf(
    `Debt / Loan Statement — ${debt.name}`,
    `Lender: ${debt.lender || "—"} · Exported ${stamp}`,
  );

  autoTable(doc, {
    startY: 78,
    head: [["Loan Summary", "Value"]],
    body: [
      ["Loan Name", safeText(debt.name)],
      ["Lender", safeText(debt.lender || "—")],
      ["Original Principal", pdfMoney(debt.principal)],
      ["Starting Balance", pdfMoney(debt.startingBalance)],
      ["Total Paid", pdfMoney(totalPaid)],
      ["Remaining Balance", pdfMoney(remaining)],
      ["Interest Rate (APR)", `${debt.interestRate}%`],
      ["Minimum Payment", pdfMoney(debt.minimumPayment)],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  });

  const y = sectionHeading(doc, "Linked Payments", nextY());
  const accName = (id?: string) =>
    id ? (data.accounts.find((a) => a.id === id)?.name ?? "Deleted account") : "No linked account";
  autoTable(doc, {
    startY: y,
    head: [["Date & Time", "Description", "Account", "Amount", "Note"]],
    body: payments.length
      ? payments.map((tx) => [
          formatTxDateTime(tx.date, tx.time),
          safeText(tx.description),
          safeText(accName(tx.accountId)),
          pdfMoney(tx.amount),
          safeText(tx.comment ?? ""),
        ])
      : [["—", "No linked payments recorded yet", "", "", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`${slug(debt.name)}-debt-statement-${stamp}.pdf`);
}

export async function downloadArhtiyaLoanPdf(data: FinanceData, loan: ArhtiyaLoan) {
  const stamp = todayStamp();
  const days = arhtiyaLoanDays(loan.startDate, loan.endDate);
  const remPrincipal = arhtiyaPrincipalRemaining(loan);
  const remInterest = arhtiyaInterestRemaining(loan);
  const remTotal = arhtiyaTotalDueRemaining(loan);
  const totalPaid = arhtiyaTotalPaid(loan);
  const accName = (id?: string) =>
    id ? (data.accounts.find((a) => a.id === id)?.name ?? "Deleted account") : "—";
  const { doc, autoTable, nextY } = await createPdf(
    `Merchant / Arhtiya Loan Statement — ${loan.name}`,
    `${loan.merchantName ? `Agent: ${loan.merchantName} · ` : ""}${loan.startDate} to ${loan.endDate} (${days} days) · Exported ${stamp}`,
  );

  autoTable(doc, {
    startY: 78,
    head: [["Loan Summary", "Value"]],
    body: [
      ["Loan Name", safeText(loan.name)],
      ["Merchant / Commission Agent", safeText(loan.merchantName || "—")],
      ["Principal Amount", pdfMoney(loan.principal)],
      ["Start Date", loan.startDate],
      ["End / Settlement Date", loan.endDate],
      ["Exact Days", `${days} day(s)`],
      [
        "Annual Interest Rate",
        loan.annualInterestRate !== undefined ? `${loan.annualInterestRate.toFixed(2)}% p.a.` : "—",
      ],
      ["Pro-rata Simple Interest", pdfMoney(loan.interestAmount)],
      ["Pay From / Deposit To Account", safeText(accName(loan.accountId))],
      ["Principal Paid", pdfMoney(arhtiyaPrincipalPaid(loan))],
      ["Interest Paid", pdfMoney(arhtiyaInterestPaid(loan))],
      ["Total Paid", pdfMoney(totalPaid)],
      ["Remaining Principal", pdfMoney(remPrincipal)],
      ["Remaining Interest", pdfMoney(remInterest)],
      ["Total Due Remaining", pdfMoney(remTotal)],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  });

  const y = sectionHeading(doc, "Repayment History", nextY());
  autoTable(doc, {
    startY: y,
    head: [
      ["Date & Time", "Pay From Account", "Principal Paid", "Interest Paid", "Total Paid", "Note"],
    ],
    body: loan.payments.length
      ? [...loan.payments]
          .reverse()
          .map((p) => [
            formatTxDateTime(p.date, p.time),
            safeText(accName(p.accountId)),
            pdfMoney(p.principalPaid),
            pdfMoney(p.interestPaid),
            pdfMoney(p.totalPaid),
            safeText(p.note ?? ""),
          ])
      : [["—", "No repayments recorded yet", "", "", "", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`${slug(loan.name)}-arhtiya-loan-${stamp}.pdf`);
}

export async function downloadCategoryPdf(data: FinanceData, category: Category) {
  const stamp = todayStamp();
  const { doc, autoTable, nextY } = await createPdf(
    `Category Report — ${category.name}`,
    `${category.subcategories.length} subcategories · Exported ${stamp}`,
  );

  const matchingTxs = sortTransactionsDesc(
    data.transactions.filter((tx) =>
      tx.splits.some((s) => !s.isLent && s.categoryId === category.id),
    ),
    data.transactions,
  );
  const subName = (subId?: string) =>
    subId
      ? (category.subcategories.find((s) => s.id === subId)?.name ?? "Deleted subcategory")
      : "General";
  const accName = (id?: string) =>
    id ? (data.accounts.find((a) => a.id === id)?.name ?? "Deleted account") : "No linked account";

  const subRows = category.subcategories.map((sub) => {
    let count = 0;
    let total = 0;
    for (const tx of matchingTxs) {
      for (const s of tx.splits) {
        if (!s.isLent && s.categoryId === category.id && s.subcategoryId === sub.id) {
          count += 1;
          total += s.amount * (signed(tx) < 0 ? 1 : -1);
        }
      }
    }
    return [safeText(sub.name), String(count), pdfMoney(total)];
  });

  const generalCount = matchingTxs.filter((tx) =>
    tx.splits.some((s) => !s.isLent && s.categoryId === category.id && !s.subcategoryId),
  ).length;
  if (generalCount > 0 || subRows.length === 0) {
    let generalTotal = 0;
    for (const tx of matchingTxs) {
      for (const s of tx.splits) {
        if (!s.isLent && s.categoryId === category.id && !s.subcategoryId) {
          generalTotal += s.amount * (signed(tx) < 0 ? 1 : -1);
        }
      }
    }
    subRows.push(["General (No subcategory)", String(generalCount), pdfMoney(generalTotal)]);
  }

  autoTable(doc, {
    startY: 78,
    head: [["Subcategory", "Split Entries", "Net Amount"]],
    body: subRows,
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  });

  const y = sectionHeading(doc, "Category Transactions", nextY());
  const txRows = matchingTxs.flatMap((tx) =>
    tx.splits
      .filter((s) => !s.isLent && s.categoryId === category.id)
      .map((s) => [
        formatTxDateTime(tx.date, tx.time),
        safeText(tx.description),
        safeText(
          tx.accountSplits?.length
            ? tx.accountSplits
                .map((as) => `${accName(as.accountId)} (${pdfMoney(as.amount)})`)
                .join(", ")
            : accName(tx.accountId),
        ),
        safeText(subName(s.subcategoryId)),
        KIND_LABEL[tx.kind],
        pdfMoney(s.amount * (signed(tx) < 0 ? -1 : 1)),
      ]),
  );

  autoTable(doc, {
    startY: y,
    head: [["Date & Time", "Description", "Account", "Subcategory", "Type", "Amount"]],
    body: txRows.length ? txRows : [["—", "No transactions in this category yet", "", "", "", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`${slug(category.name)}-category-report-${stamp}.pdf`);
}

export async function downloadFullReportPdf(
  data: FinanceData,
  txs: Transaction[] = data.transactions,
  fileBase = `ledgerly-full-report-${todayStamp()}`,
) {
  const stamp = todayStamp();
  const nw = netWorth(data);
  const cash = totalBalance(data);
  const sortedTxs = sortTransactionsDesc(txs, data.transactions);
  const accName = (id?: string) =>
    id ? (data.accounts.find((a) => a.id === id)?.name ?? "Deleted account") : "No linked account";

  const { doc, autoTable, nextY } = await createPdf(
    "Ledgerly — Full Financial Report",
    `Exported ${stamp} · ${data.accounts.length} accounts · ${sortedTxs.length} transactions`,
  );

  autoTable(doc, {
    startY: 78,
    head: [["Financial Summary", "Amount"]],
    body: [
      ["Available Cash / Total Balance", pdfMoney(cash)],
      ["Total Assets", pdfMoney(nw.assets)],
      ["Total Debt & Liabilities", pdfMoney(nw.liabilities)],
      ["Net Worth", pdfMoney(nw.net)],
      ["Transactions Included", String(sortedTxs.length)],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  });

  let y = sectionHeading(doc, "Accounts", nextY());
  autoTable(doc, {
    startY: y,
    head: [["Name", "Type", "Opening Balance", "Current Balance", "In Total"]],
    body: data.accounts.length
      ? data.accounts.map((a) => [
          safeText(a.name),
          accountTypeLabel(a.type),
          pdfMoney(a.openingBalance),
          pdfMoney(accountBalance(data, a.id)),
          a.includeInTotal !== false ? "Yes" : "No",
        ])
      : [["—", "No accounts", "", "", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8.5 },
  });

  if ((data.cropLimits ?? []).length > 0) {
    y = sectionHeading(doc, "Crop Limits / Revolving Loans", nextY());
    autoTable(doc, {
      startY: y,
      head: [
        [
          "Name",
          "Lender",
          "Cycle",
          "Status",
          "Sanctioned Limit",
          "Used Principal",
          "Available Limit",
          "Rate",
        ],
      ],
      body: (data.cropLimits ?? []).map((cl) => {
        const rate = cropLimitDisplayRate(cl);
        return [
          safeText(cl.name),
          safeText(cl.lender || "—"),
          `${cl.cycleMonths}m (#${cl.cycleNumber ?? 1})`,
          cl.status === "settled" ? "Settled" : "Active",
          pdfMoney(cropLimitSanctionedLimit(cl)),
          pdfMoney(cropLimitUsedPrincipal(cl)),
          pdfMoney(cropLimitAvailableLimit(cl)),
          rate ? `${rate.rate.toFixed(2)}%` : "Auto",
        ];
      }),
      theme: "striped",
      headStyles: { fillColor: [30, 58, 138] },
      styles: { fontSize: 8.5 },
    });
  }

  if (data.debts.length > 0) {
    y = sectionHeading(doc, "Debts & Loans", nextY());
    autoTable(doc, {
      startY: y,
      head: [["Name", "Lender", "Principal", "Paid", "Remaining", "APR %"]],
      body: data.debts.map((d) => [
        safeText(d.name),
        safeText(d.lender || "—"),
        pdfMoney(d.principal),
        pdfMoney(debtPaid(data, d.id)),
        pdfMoney(debtRemaining(data, d.id)),
        `${d.interestRate}%`,
      ]),
      theme: "striped",
      headStyles: { fillColor: [30, 58, 138] },
      styles: { fontSize: 8.5 },
    });
  }

  if ((data.arhtiyaLoans ?? []).length > 0) {
    y = sectionHeading(doc, "Merchant / Commission Agent (Arhtiya) Loans", nextY());
    autoTable(doc, {
      startY: y,
      head: [
        ["Name", "Agent", "Period", "Days", "Principal", "Interest", "Paid", "Total Due Remaining"],
      ],
      body: (data.arhtiyaLoans ?? []).map((al) => [
        safeText(al.name),
        safeText(al.merchantName || "—"),
        `${al.startDate} - ${al.endDate}`,
        String(arhtiyaLoanDays(al.startDate, al.endDate)),
        pdfMoney(al.principal),
        pdfMoney(al.interestAmount),
        pdfMoney(arhtiyaTotalPaid(al)),
        pdfMoney(arhtiyaTotalDueRemaining(al)),
      ]),
      theme: "striped",
      headStyles: { fillColor: [30, 58, 138] },
      styles: { fontSize: 8 },
    });
  }

  y = sectionHeading(doc, "Categories", nextY());
  autoTable(doc, {
    startY: y,
    head: [["Category", "Subcategories", "Kind"]],
    body: data.categories.length
      ? data.categories.map((c) => [
          safeText(c.name),
          safeText(c.subcategories.map((s) => s.name).join(", ") || "None"),
          c.kind ?? "general",
        ])
      : [["—", "No categories", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8.5 },
  });

  y = sectionHeading(doc, "Transactions", nextY());
  autoTable(doc, {
    startY: y,
    head: [["Date & Time", "Description", "Account", "Category / Details", "Type", "Amount"]],
    body: sortedTxs.length
      ? sortedTxs.map((tx) => {
          const catText =
            tx.kind === "transfer"
              ? `Transfer -> ${accName(tx.toAccountId)}`
              : tx.kind === "lent"
                ? `Lent -> ${tx.borrower ?? "—"}`
                : tx.kind === "collection"
                  ? `Collection <- ${tx.borrower ?? "—"}`
                  : tx.cropPaymentType
                    ? tx.cropPaymentType
                    : tx.arhtiyaPaymentType
                      ? tx.arhtiyaPaymentType
                      : tx.splits.map((s) => categoryLabel(data, s)).join(", ");
          return [
            formatTxDateTime(tx.date, tx.time),
            safeText(tx.description),
            safeText(
              tx.accountSplits?.length
                ? tx.accountSplits
                    .map((as) => `${accName(as.accountId)} (${pdfMoney(as.amount)})`)
                    .join(", ")
                : accName(tx.accountId),
            ),
            safeText(catText),
            KIND_LABEL[tx.kind],
            pdfMoney(signed(tx)),
          ];
        })
      : [["—", "No transactions", "", "", "", ""]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8 },
  });

  doc.save(`${fileBase}.pdf`);
}

export async function downloadFullReportBundle(
  data: FinanceData,
  txs: Transaction[] = data.transactions,
  fileBase = `ledgerly-full-report-${todayStamp()}`,
) {
  await downloadFullReportPdf(data, txs, fileBase);
  await exportExcel(data, txs, `${fileBase}.xlsx`);
}

export async function downloadPersonLedgerPdf(
  data: FinanceData,
  summary: PersonAccountSummary,
  selectedRowIds?: ReadonlySet<string>,
) {
  const allRows = personTransactionExportRows(data, summary);
  const rows = selectedRowIds
    ? personTransactionExportRows(data, summary, selectedRowIds)
    : allRows;
  const isFiltered = Boolean(selectedRowIds);
  const selectedTotal = rows.reduce((s, r) => s + Math.round(r.amount * 100), 0) / 100;

  const { doc, autoTable, nextY } = await createPdf(
    `Ledgerly — ${safeText(summary.name)}`,
    isFiltered
      ? `Lent & Borrow Statement · ${rows.length} of ${allRows.length} selected transactions · Exported ${todayStamp()}`
      : `Lent & Borrow Statement · ${rows.length} transactions · Exported ${todayStamp()}`,
  );

  const summaryRows: string[][] = [["Person Name", safeText(summary.name)]];
  if (
    summary.lentTotal > 0 ||
    rows.some((r) => r.section === "lent" || r.section === "collection")
  ) {
    summaryRows.push(
      ["Total Lent", pdfMoney(summary.lentTotal)],
      ["Total Collected", pdfMoney(summary.collectedTotal)],
      ["Pending to Collect", pdfMoney(summary.lentRemaining)],
    );
  }
  if (
    summary.borrowedTotal > 0 ||
    rows.some((r) => r.section === "borrow" || r.section === "payback" || r.section === "opening")
  ) {
    summaryRows.push(
      ["Total Borrowed", pdfMoney(summary.borrowedTotal)],
      ["Total Paid Back", pdfMoney(summary.paidBackTotal)],
      ["Remaining Owed", pdfMoney(summary.borrowedRemaining)],
    );
  }
  summaryRows.push([
    "Net Balance",
    summary.netBalance === 0 && summary.transactionCount > 0
      ? "Settled"
      : summary.netBalance > 0
        ? `${pdfMoney(summary.netBalance)} (They owe you)`
        : `${pdfMoney(Math.abs(summary.netBalance))} (You owe them)`,
  ]);
  if (isFiltered) {
    summaryRows.push(
      ["Selected Transactions", String(rows.length)],
      ["Selected Subtotal", pdfMoney(selectedTotal)],
    );
  }

  autoTable(doc, {
    startY: 78,
    head: [["Summary", "Value"]],
    body: summaryRows,
    theme: "grid",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 9 },
  });

  const y = sectionHeading(doc, isFiltered ? "Selected Transactions" : "Transactions", nextY());
  autoTable(doc, {
    startY: y,
    head: [["Date & Time", "Type", "Description", "Account", "Amount", "Notes"]],
    body: rows.length
      ? rows.map((r) => [
          r.date ? formatTxDateTime(r.date, r.time) : "Opening",
          r.typeEn,
          safeText(r.description),
          safeText(r.accountName),
          pdfMoney(r.amount),
          safeText(r.note || "—"),
        ])
      : [["—", "—", "No transactions", "—", "—", "—"]],
    theme: "striped",
    headStyles: { fillColor: [30, 58, 138] },
    styles: { fontSize: 8.5 },
  });

  doc.save(`${slug(summary.name)}-lent-borrow${isFiltered ? "-selected" : ""}-${todayStamp()}.pdf`);
}
