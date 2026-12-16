import {
  accountBalance,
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
  totalBalance,
  type FinanceData,
  type Language,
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
