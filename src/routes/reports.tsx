import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { CategoryPie, IncomeExpenseChart } from "@/components/finance/DashboardCharts";
import { SpendingStats } from "@/components/finance/SpendingStats";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import { exportExcel } from "@/lib/excel";
import { downloadFullReportBundle } from "@/lib/pdf";
import {
  cents,
  filterTransactionsByDateRange,
  formatTxDateTime,
  includedTransaction,
  lentEntries,
  lentRemaining,
  money,
  monthlyReport,
  netWorth,
  reportSummary,
  signed,
  sortTransactionsDesc,
  toCSV,
  totalBalance,
  type Transaction,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Reports — Ledgerly" },
      {
        name: "description",
        content: "Spending breakdowns, net cash vs. debt summaries, and data exports.",
      },
      { property: "og:title", content: "Reports — Ledgerly" },
      {
        property: "og:description",
        content: "Spending breakdowns, net cash vs. debt summaries, and data exports.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Reports,
});

function downloadFile(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Reports() {
  const { data } = useFinance();
  const { t, tf } = useT();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [startDate, setStartDate] = useState(() => `${today().slice(0, 7)}-01`);
  const [endDate, setEndDate] = useState(() => today());
  const [scope, setScope] = useState<"month" | "range" | "all">("month");
  const [editingTx, setEditingTx] = useState<Transaction | undefined>();
  const [editOpen, setEditOpen] = useState(false);
  const [selectedPurpose, setSelectedPurpose] = useState<string | null>(null);

  const cash = totalBalance(data);
  const nw = netWorth(data);
  const pendingLent =
    lentEntries(data)
      .filter((e) => e.includeInTotal)
      .reduce((s, e) => s + cents(lentRemaining(data, e.id)), 0) / 100;

  const periodTxs =
    scope === "month"
      ? data.transactions.filter((tx) => tx.date.startsWith(month))
      : scope === "range"
        ? filterTransactionsByDateRange(
            data.transactions,
            startDate || undefined,
            endDate || undefined,
          )
        : data.transactions;

  const summary = scope === "month" ? monthlyReport(data, month) : reportSummary(data, periodTxs);

  const purposeTransactions = selectedPurpose
    ? sortTransactionsDesc(
        periodTxs.filter((tx) => {
          if (!includedTransaction(data, tx) || tx.kind !== "expense") return false;
          if ((tx.purpose || "No purpose") !== selectedPurpose) return false;
          const nonLentCents = tx.splits.length
            ? tx.splits.filter((s) => !s.isLent).reduce((sum, s) => sum + cents(s.amount), 0)
            : cents(tx.amount);
          return nonLentCents > 0;
        }),
        data.transactions,
      )
    : [];

  const stamp =
    scope === "month"
      ? month
      : scope === "range"
        ? `${startDate || "start"}-to-${endDate || "end"}`
        : "all-time";
  const badRange = scope === "range" && !!startDate && !!endDate && startDate > endDate;

  return (
    <>
      <PageTitle
        title={t("reportsTitle")}
        sub={t("reportsSub")}
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadFile(`ledgerly-report-${stamp}.csv`, toCSV(data, periodTxs), "text/csv")
              }
            >
              <Download className="size-4" /> {t("exportCsv")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void exportExcel(data, periodTxs, `ledgerly-report-${stamp}.xlsx`)}
            >
              <FileSpreadsheet className="size-4" /> {t("exportExcel")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                void downloadFullReportBundle(data, periodTxs, `ledgerly-report-${stamp}`)
              }
            >
              <Download className="size-4" /> {t("downloadFullReportBundle")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadFile(
                  `ledgerly-report-${stamp}.json`,
                  JSON.stringify({ period: stamp, cash, netWorth: nw, summary }, null, 2),
                  "application/json",
                )
              }
            >
              <Download className="size-4" /> {t("exportJson")}
            </Button>
          </>
        }
      />

      <Panel title={t("cashVsDebt")} className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-border bg-paper p-4">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("availableCash")}
            </p>
            <Amount value={cash} className="mt-1 block text-2xl font-semibold text-gain" />
            <p className="mt-1 text-xs text-muted-foreground">{t("cashExcludesLoans")}</p>
          </div>
          <div className="rounded-md border border-border bg-paper p-4">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("totalDebtLoans")}
            </p>
            <p className="num mt-1 text-2xl font-semibold text-loss">{money(nw.liabilities)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("cardsLoansPayablesSub")}</p>
          </div>
          <div className="rounded-md border border-border bg-paper p-4">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("moneyLentPendingLabel")}
            </p>
            <p className="num mt-1 text-2xl font-semibold">{money(pendingLent)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t("receivableAssetsSub")}</p>
          </div>
          <div className="rounded-md border border-border bg-paper p-4">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("netWorth")}
            </p>
            <Amount value={nw.net} className="mt-1 block text-2xl font-semibold" />
            <p className="mt-1 text-xs text-muted-foreground">
              {t("assets")}: <span className="num">{money(nw.assets)}</span>
            </p>
          </div>
        </div>
      </Panel>

      <Panel className="mb-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{t("periodSummary")}</h2>
          <div className="flex flex-wrap items-end gap-2">
            <div className="grid grid-cols-3 gap-1 rounded-md bg-muted p-0.5 text-xs">
              <Button
                size="sm"
                variant={scope === "month" ? "secondary" : "ghost"}
                onClick={() => setScope("month")}
              >
                {t("thisMonth")}
              </Button>
              <Button
                size="sm"
                variant={scope === "range" ? "secondary" : "ghost"}
                onClick={() => setScope("range")}
              >
                {t("betweenDates")}
              </Button>
              <Button
                size="sm"
                variant={scope === "all" ? "secondary" : "ghost"}
                onClick={() => setScope("all")}
              >
                {t("allTime")}
              </Button>
            </div>
            {scope === "month" && (
              <Input
                aria-label={t("reportMonthAria")}
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="h-9 w-40"
              />
            )}
            {scope === "range" && (
              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1">
                  <Label htmlFor="report-start" className="text-xs text-muted-foreground">
                    {t("startDate")}
                  </Label>
                  <Input
                    id="report-start"
                    aria-label={t("startDate")}
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-9 w-40"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="report-end" className="text-xs text-muted-foreground">
                    {t("endDate")}
                  </Label>
                  <Input
                    id="report-end"
                    aria-label={t("endDate")}
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-9 w-40"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        {badRange && <p className="mb-3 text-xs text-loss">{t("badDateRangeErr")}</p>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-md bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">{t("income")}</p>
            <p className="num text-xl font-medium text-gain">{money(summary.income)}</p>
          </div>
          <div className="rounded-md bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">{t("spent")}</p>
            <p className="num text-xl font-medium text-loss">{money(summary.spent)}</p>
          </div>
          <div className="rounded-md bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">{t("netCashflow")}</p>
            <Amount value={summary.net} className="text-xl font-medium" />
          </div>
          <div className="rounded-md bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">{t("lent")}</p>
            <p className="num text-xl font-medium">{money(summary.lent)}</p>
          </div>
          <div className="rounded-md bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">{t("collectedWord")}</p>
            <p className="num text-xl font-medium text-gain">{money(summary.collected)}</p>
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t("spendingBreakdown")}>
          <SpendingStats
            data={data}
            txs={periodTxs}
            onEditTransaction={(tx) => {
              setEditingTx(tx);
              setEditOpen(true);
            }}
          />
        </Panel>
        <Panel title={t("categorySpending")}>
          <CategoryPie txs={periodTxs} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={t("incomeVsExpenses")}>
          <IncomeExpenseChart />
        </Panel>
        <Panel title={t("byPurpose")}>
          {summary.byPurpose.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noExpensesInPeriod")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {summary.byPurpose.map((p) => {
                const label = p.name === "No purpose" ? t("noPurpose") : p.name;
                return (
                  <li key={p.name}>
                    <button
                      type="button"
                      onClick={() => setSelectedPurpose(p.name)}
                      className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-sm transition-colors hover:text-primary"
                    >
                      <span className="min-w-0 break-words font-medium">{label}</span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="num font-medium">{money(p.total)}</span>
                        <ChevronRight className="size-4 text-muted-foreground" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Dialog open={!!selectedPurpose} onOpenChange={(o) => !o && setSelectedPurpose(null)}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {tf("purposeTransactionsTitle", {
                purpose:
                  selectedPurpose === "No purpose" ? t("noPurpose") : (selectedPurpose ?? ""),
              })}
            </DialogTitle>
          </DialogHeader>
          <DialogBody>
            {purposeTransactions.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("noTxForPurpose")}</p>
            ) : (
              <ul className="divide-y divide-border">
                {purposeTransactions.map((tx) => {
                  const nonLentCents = tx.splits.length
                    ? tx.splits
                        .filter((s) => !s.isLent)
                        .reduce((sum, s) => sum + cents(s.amount), 0)
                    : cents(tx.amount);
                  const purposeAmt = (nonLentCents * -Math.sign(signed(tx))) / 100;
                  const accName =
                    data.accounts.find((a) => a.id === tx.accountId)?.name ?? t("deletedAccount");
                  return (
                    <li key={tx.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPurpose(null);
                          setEditingTx(tx);
                          setEditOpen(true);
                        }}
                        className="flex w-full items-start justify-between gap-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/40"
                      >
                        <div className="min-w-0">
                          <p className="font-medium whitespace-normal break-words">
                            {tx.description}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            <span className="num">{formatTxDateTime(tx.date, tx.time)}</span> ·{" "}
                            {accName}
                          </p>
                        </div>
                        <span className="num shrink-0 font-semibold text-loss">
                          {money(purposeAmt)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSelectedPurpose(null)}>
              {t("close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TransactionDialog
        open={editOpen}
        onOpenChange={(o) => {
          setEditOpen(o);
          if (!o) setEditingTx(undefined);
        }}
        initial={editingTx}
      />
    </>
  );
}
