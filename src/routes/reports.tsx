import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { CategoryPie, IncomeExpenseChart } from "@/components/finance/DashboardCharts";
import { SpendingStats } from "@/components/finance/SpendingStats";
import { exportExcel } from "@/lib/excel";
import {
  cents,
  incomeTotal,
  includedTransaction,
  lentRemaining,
  money,
  monthlyReport,
  netWorth,
  signed,
  spendingBreakdown,
  toCSV,
  totalBalance,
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
  const { t } = useT();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [scope, setScope] = useState<"month" | "all">("month");

  const cash = totalBalance(data);
  const nw = netWorth(data);
  const pendingLent =
    data.transactions
      .filter((tx) => tx.kind === "lent" && includedTransaction(data, tx))
      .reduce((s, tx) => s + cents(lentRemaining(data, tx.id)), 0) / 100;

  const periodTxs =
    scope === "month"
      ? data.transactions.filter((tx) => tx.date.startsWith(month))
      : data.transactions;

  const mRep = monthlyReport(data, month);
  const allInc = incomeTotal(data, periodTxs);
  const allSpend = spendingBreakdown(data, periodTxs);
  const allSpent = allSpend.reduce((s, b) => s + cents(b.total), 0) / 100;
  const byPurposeAll = (() => {
    const map = new Map<string, number>();
    for (const tx of periodTxs) {
      if (tx.kind === "expense" && includedTransaction(data, tx)) {
        const k = tx.purpose || "No purpose";
        map.set(k, (map.get(k) ?? 0) - cents(signed(tx)));
      }
    }
    return [...map]
      .map(([name, c]) => ({ name, total: c / 100 }))
      .sort((a, b) => b.total - a.total);
  })();

  const summary =
    scope === "month"
      ? mRep
      : {
          income: allInc,
          spent: allSpent,
          net: (cents(allInc) - cents(allSpent)) / 100,
          lent:
            periodTxs
              .filter((tx) => tx.kind === "lent" && includedTransaction(data, tx))
              .reduce((s, tx) => s + cents(tx.amount), 0) / 100,
          collected:
            periodTxs
              .filter((tx) => tx.kind === "collection" && includedTransaction(data, tx))
              .reduce((s, tx) => s + cents(tx.amount), 0) / 100,
          byPurpose: byPurposeAll,
          count: periodTxs.length,
        };

  const stamp = scope === "month" ? month : "all-time";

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
            <Button variant="outline" size="sm" onClick={() => void exportExcel(data)}>
              <FileSpreadsheet className="size-4" /> {t("exportExcel")}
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
            <p className="mt-1 text-xs text-muted-foreground">Cards, loans & payables</p>
          </div>
          <div className="rounded-md border border-border bg-paper p-4">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              Money lent (pending)
            </p>
            <p className="num mt-1 text-2xl font-semibold">{money(pendingLent)}</p>
            <p className="mt-1 text-xs text-muted-foreground">Receivable assets</p>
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
          <div className="flex flex-wrap items-center gap-2">
            <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-0.5 text-xs">
              <Button
                size="sm"
                variant={scope === "month" ? "secondary" : "ghost"}
                onClick={() => setScope("month")}
              >
                {t("thisMonth")}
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
                aria-label="Report month"
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="h-9 w-40"
              />
            )}
          </div>
        </div>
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
            <p className="text-xs text-muted-foreground">Net cashflow</p>
            <Amount value={summary.net} className="text-xl font-medium" />
          </div>
          <div className="rounded-md bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">Lent</p>
            <p className="num text-xl font-medium">{money(summary.lent)}</p>
          </div>
          <div className="rounded-md bg-muted/60 p-3">
            <p className="text-xs text-muted-foreground">Collected</p>
            <p className="num text-xl font-medium text-gain">{money(summary.collected)}</p>
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={t("spendingBreakdown")}>
          <SpendingStats data={data} txs={periodTxs} />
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
            <p className="text-sm text-muted-foreground">No expenses in this period.</p>
          ) : (
            <ul className="divide-y divide-border">
              {summary.byPurpose.map((p) => (
                <li key={p.name} className="flex items-center justify-between py-2.5 text-sm">
                  <span>{p.name}</span>
                  <span className="num font-medium">{money(p.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
