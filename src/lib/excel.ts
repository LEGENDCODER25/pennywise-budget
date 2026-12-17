import {
  accountBalance,
  accountEffect,
  accountTypeLabel,
  arhtiyaLoanDays,
  arhtiyaTotalDueRemaining,
  arhtiyaTotalPaid,
  categoryLabel,
  cents,
  cropLimitAvailableLimit,
  cropLimitDisplayRate,
  cropLimitExpiryDate,
  cropLimitSanctionedLimit,
  cropLimitUsedPrincipal,
  DEFAULT_CROP_REVOLVING_YEARS,
  KIND_LABEL,
  lentEntries,
  lentRemaining,
  netWorth,
  personTransactionExportRows,
  runningBalances,
  totalBalance,
  type Account,
  type FinanceData,
  type Language,
  type PersonAccountSummary,
  type StatementCycle,
  type Transaction,
} from "./finance";
import {
  accountTypeForLang,
  formatLang,
  kindLabelForLang,
  loanPaymentBadgeForLang,
  tForLang,
  type DictKey,
} from "./i18n";

/** Builds a multi-sheet .xlsx in the browser and downloads it. */
export async function exportExcel(
  data: FinanceData,
  txs: Transaction[] = data.transactions,
  fileName = `ledgerly-${new Date().toISOString().slice(0, 10)}.xlsx`,
) {
  const lang: Language = data.settings?.language ?? "en";
  const tl = (key: DictKey) => tForLang(lang, key);
  const sheetName = (en: string, pa: string) => formatLang(en, pa, lang).slice(0, 31);

  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const add = (name: string, rows: Record<string, unknown>[]) =>
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), name);
  const acc = (id?: string) => data.accounts.find((a) => a.id === id)?.name ?? "";

  const nw = netWorth(data);
  const cash = totalBalance(data);
  const pendingLent =
    lentEntries(data)
      .filter((e) => e.includeInTotal)
      .reduce((s, e) => s + cents(lentRemaining(data, e.id)), 0) / 100;

  const metricCol = formatLang("Metric", "ਵੇਰਵਾ", lang);
  const valueCol = tl("amount");
  add(sheetName("Dashboard", "ਮੁੱਖ ਪੰਨਾ"), [
    { [metricCol]: tl("availableCash"), [valueCol]: cash },
    { [metricCol]: tl("assets"), [valueCol]: nw.assets },
    { [metricCol]: tl("debtBorrowed"), [valueCol]: nw.liabilities },
    { [metricCol]: tl("lent"), [valueCol]: pendingLent },
    { [metricCol]: tl("netWorth"), [valueCol]: nw.net },
  ]);

  const colName = tl("accountName");
  const colType = tl("accountType");
  const colOpening = formatLang("Opening", "ਸ਼ੁਰੂਆਤੀ", lang);
  const colBalance = tl("balanceAfter");
  const colDueDay = formatLang("Due day", "ਭੁਗਤਾਨ ਦਿਨ", lang);
  const colInclude = tl("includeInTotal");
  add(
    sheetName("Accounts", "ਖਾਤੇ"),
    data.accounts.map((a) => ({
      [colName]: a.name,
      [colType]: accountTypeForLang(lang, a.type, accountTypeLabel(a.type)),
      [colOpening]: a.openingBalance,
      [colBalance]: accountBalance(data, a.id),
      [colDueDay]: a.dueDay ?? "",
      [colInclude]: a.includeInTotal !== false ? tl("yesWord") : tl("noWord"),
    })),
  );

  const colDate = tl("date");
  const colTime = tl("time");
  const colDesc = tl("description");
  const colToAcc = tl("toAccount");
  const colTotal = formatLang("Total", "ਕੁੱਲ", lang);
  const colCat = tl("category");
  const colSplitAmt = formatLang("Split amount", "ਵੰਡ ਰਕਮ", lang);
  const colTags = tl("tags");
  const colPurpose = tl("purpose");
  const colBorrower = tl("borrowerLabel");
  add(
    sheetName("Transactions", "ਲੈਣ-ਦੇਣ"),
    txs.flatMap((t) =>
      (t.splits.length ? t.splits : [null]).map((s) => ({
        [colDate]: t.date,
        [colTime]: t.time ?? "",
        [colDesc]: t.description,
        [colType]: kindLabelForLang(lang, t.kind, KIND_LABEL[t.kind]),
        [tl("account")]: t.accountSplits?.length
          ? t.accountSplits.map((as) => `${acc(as.accountId)} (${as.amount.toFixed(2)})`).join("; ")
          : acc(t.accountId),
        [colToAcc]: acc(t.toAccountId),
        [colTotal]: t.amount,
        [colCat]: s
          ? categoryLabel(data, s)
          : t.cropPaymentType
            ? loanPaymentBadgeForLang(lang, t.cropPaymentType)
            : t.arhtiyaPaymentType
              ? loanPaymentBadgeForLang(lang, t.arhtiyaPaymentType)
              : "",
        [colSplitAmt]: s?.amount ?? t.amount,
        [colTags]: t.tags.join(", "),
        [colPurpose]: t.purpose ?? "",
        [colBorrower]: s?.borrower ?? t.borrower ?? "",
      })),
    ),
  );

  const colLender = tl("debtLenderLabel");
  const colPrincipal = tl("principalWord");
  const colInterestPct = formatLang("Interest %", "ਵਿਆਜ %", lang);
  const colMinPay = tl("minPaymentShort");
  const colStartBal = formatLang("Starting balance", "ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ", lang);
  add(
    sheetName("Debts", "ਕਰਜ਼ੇ"),
    data.debts.map((d) => ({
      [colName]: d.name,
      [colLender]: d.lender,
      [colPrincipal]: d.principal,
      [colInterestPct]: d.interestRate,
      [colMinPay]: d.minimumPayment,
      [colStartBal]: d.startingBalance,
    })),
  );

  const colRevolving = formatLang("Revolving Term", "ਰਿਵਾਲਵਿੰਗ ਮਿਆਦ", lang);
  const colCycle = tl("interestBillingCycleLabel");
  const colCycleNum = formatLang("Cycle #", "ਚੱਕਰ #", lang);
  const colStatus = formatLang("Status", "ਸਥਿਤੀ", lang);
  const colSanctioned = tl("totalSanctionedLimit");
  const colUsedPrincipal = tl("usedPrincipalLabel");
  const colAvailRem = tl("availableRemainingLimit");
  const colAnnualRatePct = formatLang("Annual Rate %", "ਸਾਲਾਨਾ ਦਰ %", lang);
  const colStartDate = tl("startDateLabel");
  const colExpiryDate = tl("expiryRenewalDateLabel");
  const colIntStart = tl("interestStartLabel");
  const yearsUnit = formatLang("Years", "ਸਾਲ", lang);
  const monthsUnit = formatLang("Months", "ਮਹੀਨੇ", lang);
  add(
    sheetName("Crop Limits", "ਫਸਲ ਲਿਮਿਟਾਂ"),
    (data.cropLimits ?? []).map((c) => ({
      [colName]: c.name,
      [colLender]: c.lender ?? "",
      [colRevolving]: `${c.revolvingYears ?? DEFAULT_CROP_REVOLVING_YEARS} ${yearsUnit}`,
      [colCycle]: `${c.cycleMonths} ${monthsUnit}`,
      [colCycleNum]: c.cycleNumber ?? 1,
      [colStatus]: c.status === "settled" ? tl("settledWord") : tl("activeWord"),
      [colSanctioned]: cropLimitSanctionedLimit(c),
      [colUsedPrincipal]: cropLimitUsedPrincipal(c),
      [colAvailRem]: cropLimitAvailableLimit(c),
      [colAnnualRatePct]: cropLimitDisplayRate(c)?.rate ?? "",
      [colStartDate]: c.startDate,
      [colExpiryDate]: cropLimitExpiryDate(c),
      [colIntStart]: c.interestStartDate,
    })),
  );

  const colAgent = formatLang("Agent", "ਆੜ੍ਹਤੀਆ", lang);
  const colEndDate = tl("endDate");
  const colDays = formatLang("Days", "ਦਿਨ", lang);
  const colProRata = tl("proRataInterestAmountLabel");
  const colTotalPaid = formatLang("Total Paid", "ਕੁੱਲ ਭਰਿਆ", lang);
  const colDueRem = formatLang("Due Remaining", "ਬਾਕੀ ਬਕਾਇਆ", lang);
  add(
    sheetName("Arhtiya Loans", "ਆੜ੍ਹਤੀਆ ਕਰਜ਼ੇ"),
    (data.arhtiyaLoans ?? []).map((al) => ({
      [colName]: al.name,
      [colAgent]: al.merchantName ?? "",
      [colStartDate]: al.startDate,
      [colEndDate]: al.endDate,
      [colDays]: arhtiyaLoanDays(al.startDate, al.endDate),
      [colPrincipal]: al.principal,
      [colAnnualRatePct]: al.annualInterestRate ?? "",
      [colProRata]: al.interestAmount,
      [colTotalPaid]: arhtiyaTotalPaid(al),
      [colDueRem]: arhtiyaTotalDueRemaining(al),
      [tl("account")]: acc(al.accountId),
    })),
  );

  add(
    sheetName("Budgets", "ਬਜਟ"),
    data.budgets.map((b) => ({
      [colCat]: data.categories.find((c) => c.id === b.categoryId)?.name ?? "",
      [tl("monthlyBudgetLabel")]: b.amount,
    })),
  );

  const colNextDate = formatLang("Next date", "ਅਗਲੀ ਤਾਰੀਖ਼", lang);
  add(
    sheetName("Recurring", "ਦੁਹਰਾਏ ਭੁਗਤਾਨ"),
    data.recurring.map((r) => ({
      [colDesc]: r.template.description,
      [valueCol]: r.template.amount,
      [tl("frequencyLabel")]: r.frequency,
      [colNextDate]: r.nextDate,
    })),
  );

  add(
    sheetName("Stock", "ਸਟਾਕ"),
    data.stock.map((s) => ({
      [tl("itemNameLabel")]: s.name,
      [tl("unitLabel")]: s.unit,
      [tl("quantityLabel")]: s.quantity,
    })),
  );
  XLSX.writeFile(wb, fileName);
}

const slugExcel = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "statement";

/** Exports a single monthly statement cycle (summary + transactions) to an .xlsx workbook. */
export async function exportAccountStatementExcel(
  data: FinanceData,
  account: Account,
  cycle: StatementCycle,
) {
  const lang: Language = data.settings?.language ?? "en";
  const tl = (key: DictKey) => tForLang(lang, key);
  const sheetName = (en: string, pa: string) => formatLang(en, pa, lang).slice(0, 31);

  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const add = (name: string, rows: Record<string, unknown>[]) =>
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), name);
  const acc = (id?: string) => data.accounts.find((a) => a.id === id)?.name ?? "";
  const balances = runningBalances(data, account.id);

  const metricCol = formatLang("Metric", "ਵੇਰਵਾ", lang);
  const valueCol = formatLang("Value", "ਮੁੱਲ", lang);
  const summaryRows: Record<string, unknown>[] = [
    { [metricCol]: tl("accountName"), [valueCol]: account.name },
    {
      [metricCol]: tl("accountType"),
      [valueCol]: accountTypeForLang(lang, account.type, accountTypeLabel(account.type)),
    },
    { [metricCol]: tl("statementPeriod"), [valueCol]: `${cycle.startDate} – ${cycle.endDate}` },
    { [metricCol]: tl("startingBalanceLabel"), [valueCol]: cycle.startingBalance },
    { [metricCol]: tl("statementNetLabel"), [valueCol]: cycle.periodNet },
    { [metricCol]: tl("endingBalanceLabel"), [valueCol]: cycle.endingBalance },
    { [metricCol]: tl("transactionsTitle"), [valueCol]: cycle.transactions.length },
  ];
  if (account.type === "credit" && cycle.statementOwed > 0) {
    summaryRows.push(
      { [metricCol]: tl("statementTotalLabel"), [valueCol]: cycle.statementOwed },
      { [metricCol]: tl("paidTowardStatementLabel"), [valueCol]: cycle.paidTowardStatement },
      { [metricCol]: tl("remainingStatementBalance"), [valueCol]: cycle.remainingStatementBalance },
      {
        [metricCol]: formatLang("Status", "ਸਥਿਤੀ", lang),
        [valueCol]:
          cycle.paymentStatus === "paid"
            ? tl("paidBadge")
            : cycle.paymentStatus === "partial"
              ? tl("partiallyPaidBadge")
              : tl("unpaidBadge"),
      },
    );
  }
  add(sheetName("Statement Summary", "ਸਟੇਟਮੈਂਟ ਸੰਖੇਪ"), summaryRows);

  const colDate = tl("date");
  const colTime = tl("time");
  const colDesc = tl("description");
  const colType = tl("transactionType");
  const colToAcc = tl("toAccount");
  const colAmount = tl("amount");
  const colTotal = formatLang("Total", "ਕੁੱਲ", lang);
  const colBalanceAfter = tl("balanceAfter");
  const colDetails = tl("category");
  const colTags = tl("tags");
  const colPurpose = tl("purpose");

  add(
    sheetName("Transactions", "ਲੈਣ-ਦੇਣ"),
    cycle.transactions.map((t) => ({
      [colDate]: t.date,
      [colTime]: t.time ?? "",
      [colDesc]: t.description,
      [colType]: kindLabelForLang(lang, t.kind, KIND_LABEL[t.kind]),
      [tl("account")]: t.accountSplits?.length
        ? t.accountSplits.map((as) => `${acc(as.accountId)} (${as.amount.toFixed(2)})`).join("; ")
        : acc(t.accountId),
      [colToAcc]: acc(t.toAccountId),
      [colAmount]: accountEffect(t, account.id),
      [colTotal]: t.amount,
      [colBalanceAfter]: balances.get(t.id) ?? "",
      [colDetails]: t.cropPaymentType
        ? loanPaymentBadgeForLang(lang, t.cropPaymentType)
        : t.arhtiyaPaymentType
          ? loanPaymentBadgeForLang(lang, t.arhtiyaPaymentType)
          : t.splits.map((s) => categoryLabel(data, s)).join(", "),
      [colTags]: t.tags.join(", "),
      [colPurpose]: t.purpose ?? "",
    })),
  );

  XLSX.writeFile(
    wb,
    `${slugExcel(account.name)}-statement-${cycle.startDate}-to-${cycle.endDate}.xlsx`,
  );
}

/** Exports all or selected Lent & Borrow transactions for one person to an .xlsx workbook. */
export async function exportPersonLedgerExcel(
  data: FinanceData,
  summary: PersonAccountSummary,
  selectedRowIds?: ReadonlySet<string>,
) {
  const lang: Language = data.settings?.language ?? "en";
  const tl = (key: DictKey) => tForLang(lang, key);
  const sheetName = (en: string, pa: string) => formatLang(en, pa, lang).slice(0, 31);
  const rows = personTransactionExportRows(data, summary, selectedRowIds);
  const isFiltered = Boolean(selectedRowIds);
  const selectedSubtotal = rows.reduce((s, r) => s + cents(r.amount), 0) / 100;

  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const add = (name: string, sheetRows: Record<string, unknown>[]) =>
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheetRows), name);

  const metricCol = formatLang("Metric", "ਵੇਰਵਾ", lang);
  const valueCol = formatLang("Value", "ਮੁੱਲ", lang);
  const summaryRows: Record<string, unknown>[] = [
    { [metricCol]: tl("personAccount"), [valueCol]: summary.name },
  ];
  if (
    summary.lentTotal > 0 ||
    rows.some((r) => r.section === "lent" || r.section === "collection")
  ) {
    summaryRows.push(
      { [metricCol]: tl("lent"), [valueCol]: summary.lentTotal },
      { [metricCol]: tl("collectedWord"), [valueCol]: summary.collectedTotal },
      { [metricCol]: tl("pendingWord"), [valueCol]: summary.lentRemaining },
    );
  }
  if (
    summary.borrowedTotal > 0 ||
    rows.some((r) => r.section === "borrow" || r.section === "payback" || r.section === "opening")
  ) {
    summaryRows.push(
      { [metricCol]: formatLang("Borrowed", "ਉਧਾਰ ਲਿਆ", lang), [valueCol]: summary.borrowedTotal },
      {
        [metricCol]: formatLang("Paid back", "ਵਾਪਸ ਕੀਤਾ", lang),
        [valueCol]: summary.paidBackTotal,
      },
      { [metricCol]: tl("owedWord"), [valueCol]: summary.borrowedRemaining },
    );
  }
  summaryRows.push({
    [metricCol]: tl("netBalanceLabel"),
    [valueCol]: summary.netBalance,
  });
  if (isFiltered) {
    summaryRows.push(
      {
        [metricCol]: formatLang("Selected transactions", "ਚੁਣੇ ਲੈਣ-ਦੇਣ", lang),
        [valueCol]: rows.length,
      },
      {
        [metricCol]: formatLang("Selected subtotal", "ਚੁਣਿਆ ਕੁੱਲ", lang),
        [valueCol]: selectedSubtotal,
      },
    );
  }

  add(sheetName("Person Summary", "ਵਿਅਕਤੀ ਸੰਖੇਪ"), summaryRows);

  const colDate = tl("date");
  const colTime = tl("time");
  const colType = tl("transactionType");
  const colDesc = tl("description");
  const colAcc = tl("account");
  const colAmount = tl("amount");
  const colNotes = tl("notesLabel");

  add(
    sheetName("Transactions", "ਲੈਣ-ਦੇਣ"),
    rows.map((r) => ({
      [colDate]: r.date || formatLang("Opening", "ਸ਼ੁਰੂਆਤੀ", lang),
      [colTime]: r.time ?? "",
      [colType]: formatLang(r.typeEn, r.typePa, lang),
      [colDesc]: r.description,
      [colAcc]: r.accountName,
      [colAmount]: r.amount,
      [colNotes]: r.note,
    })),
  );

  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(
    wb,
    `${slugExcel(summary.name)}-lent-borrow${isFiltered ? "-selected" : ""}-${stamp}.xlsx`,
  );
}
