import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { BudgetBars } from "@/components/finance/BudgetBars";
import { CategoryPie, IncomeExpenseChart } from "@/components/finance/DashboardCharts";
import { DueReminders } from "@/components/finance/DueReminders";
import { InlineRename } from "@/components/finance/InlineRename";
import { SpendingStats } from "@/components/finance/SpendingStats";
import { AccountIcon } from "@/lib/account-icons";
import {
  ACCOUNT_TYPES,
  accountBalance,
  cents,
  filterTransactionsByDateRange,
  incomeTotal,
  lentEntries,
  lentRemaining,
  money,
  moveAllToTrash,
  netWorth,
  spendingBreakdown,
  toCSV,
  totalBalance,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Ledgerly" },
      { name: "description", content: "Net worth, account balances and where your money goes." },
      { property: "og:title", content: "Dashboard — Ledgerly" },
      {
        property: "og:description",
        content: "Net worth, account balances and where your money goes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function download(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Dashboard() {
  const { data, reset, update } = useFinance();
  const { t, accountType } = useT();
  const ask = useConfirm();
  const [period, setPeriod] = useState<"month" | "range" | "all">("month");
  const [startDate, setStartDate] = useState(() => `${today().slice(0, 7)}-01`);
  const [endDate, setEndDate] = useState(() => today());
  const [showAllAccounts, setShowAllAccounts] = useState(false);
  const cash = totalBalance(data);
  const nw = netWorth(data);
  const pendingLent =
    lentEntries(data)
      .filter((e) => e.includeInTotal)
      .reduce((s, e) => s + cents(lentRemaining(data, e.id)), 0) / 100;
  const monthKey = today().slice(0, 7);
  const txs =
    period === "month"
      ? data.transactions.filter((tx) => tx.date.startsWith(monthKey))
      : period === "range"
        ? filterTransactionsByDateRange(
            data.transactions,
            startDate || undefined,
            endDate || undefined,
          )
        : data.transactions;
  const breakdown = spendingBreakdown(data, txs);
  const spent = breakdown.reduce((s, b) => s + cents(b.total), 0) / 100;
  const income = incomeTotal(data, txs);
  const stamp = today();
  const visibleAccounts = showAllAccounts ? data.accounts : data.accounts.slice(0, 4);

  return (
    <>
      <PageTitle
        title={t("dashboardTitle")}
        sub={t("dashboardSub")}
        action={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                download(
                  `ledgerly-${stamp}.json`,
                  JSON.stringify(data, null, 2),
                  "application/json",
                )
              }
            >
              <Download className="size-4" /> {t("exportJson")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                download(`ledgerly-transactions-${stamp}.csv`, toCSV(data), "text/csv")
              }
            >
              <Download className="size-4" /> {t("exportCsv")}
            </Button>
          </>
        }
      />

      <DueReminders />
      <section className="mb-6 grid gap-4 rounded-lg bg-primary p-6 text-primary-foreground sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <p className="text-xs uppercase tracking-widest opacity-75">{t("availableCash")}</p>
          <p className="num mt-1 text-3xl font-medium" data-testid="available-cash">
            {money(cash)}
          </p>
          <p className="mt-1 text-xs opacity-75">{t("cashExcludesLoans")}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest opacity-75">{t("assets")}</p>
          <p className="num mt-1 text-2xl">{money(nw.assets)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest opacity-75">Debt / Borrowed</p>
          <p className="num mt-1 text-2xl" data-testid="total-debt">
            {money(nw.liabilities)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest opacity-75">Lent</p>
          <p className="num mt-1 text-2xl" data-testid="total-lent">
            {money(pendingLent)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest opacity-75">{t("netWorth")}</p>
          <p className="num mt-1 text-2xl font-medium" data-testid="net-worth">
            {money(nw.net)}
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel title={t("accountBalances")}>
          {data.accounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No accounts yet.{" "}
              <Link to="/accounts" className="text-primary underline">
                Add one
              </Link>
              .
            </p>
          ) : (
            <>
              <ul className="divide-y divide-border">
                {visibleAccounts.map((a) => (
                  <li key={a.id}>
                    <Link
                      to="/accounts/$accountId"
                      params={{ accountId: a.id }}
                      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-2.5 transition-colors hover:bg-muted/40"
                    >
                      <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-primary">
                        <AccountIcon icon={a.icon} type={a.type} className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 font-medium">
                          <InlineRename
                            value={a.name}
                            stopPropagation
                            onRename={(next) =>
                              update((d) => ({
                                ...d,
                                accounts: d.accounts.map((x) =>
                                  x.id === a.id ? { ...x, name: next } : x,
                                ),
                              }))
                            }
                          />
                          {a.includeInTotal === false && (
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {t("excluded")}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {accountType(
                            a.type,
                            ACCOUNT_TYPES.find((x) => x.value === a.type)?.label ?? a.type,
                          )}
                        </p>
                      </div>
                      <Amount value={accountBalance(data, a.id)} />
                    </Link>
                  </li>
                ))}
              </ul>
              {data.accounts.length > 4 && (
                <div className="mt-3 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full text-primary"
                    onClick={() => setShowAllAccounts((v) => !v)}
                  >
                    {showAllAccounts ? "Show less" : `Expand / Show All (${data.accounts.length})`}
                  </Button>
                </div>
              )}
            </>
          )}
        </Panel>

        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t("spendingBreakdown")}</h2>
            <div className="grid grid-cols-3 gap-1 rounded-md bg-muted p-0.5 text-xs">
              <Button
                size="sm"
                variant={period === "month" ? "secondary" : "ghost"}
                onClick={() => setPeriod("month")}
              >
                {t("thisMonth")}
              </Button>
              <Button
                size="sm"
                variant={period === "range" ? "secondary" : "ghost"}
                onClick={() => setPeriod("range")}
              >
                {t("betweenDates")}
              </Button>
              <Button
                size="sm"
                variant={period === "all" ? "secondary" : "ghost"}
                onClick={() => setPeriod("all")}
              >
                {t("allTime")}
              </Button>
            </div>
          </div>
          {period === "range" && (
            <div className="mb-4 flex flex-wrap items-end gap-2">
              <div className="space-y-1">
                <Label htmlFor="dash-start" className="text-xs text-muted-foreground">
                  {t("startDate")}
                </Label>
                <Input
                  id="dash-start"
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 w-36 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="dash-end" className="text-xs text-muted-foreground">
                  {t("endDate")}
                </Label>
                <Input
                  id="dash-end"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 w-36 text-xs"
                />
              </div>
            </div>
          )}
          <div className="mb-4 flex gap-6 text-sm">
            <span>
              {t("spent")} <span className="num font-medium text-loss">{money(spent)}</span>
            </span>
            <span>
              {t("income")} <span className="num font-medium text-gain">{money(income)}</span>
            </span>
          </div>
          <SpendingStats data={data} txs={txs} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title={t("incomeVsExpenses")}>
          <IncomeExpenseChart />
        </Panel>
        <Panel
          title={`${t("categorySpending")} · ${
            period === "month"
              ? t("thisMonth")
              : period === "range"
                ? `${startDate || "…"} → ${endDate || "…"}`
                : t("allTime")
          }`}
        >
          <CategoryPie txs={txs} />
        </Panel>
      </div>
      {data.budgets.length > 0 && (
        <Panel className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{t("budgetsThisMonth")}</h2>
            <Link to="/budgets" className="text-sm text-primary underline">
              {t("manage")}
            </Link>
          </div>
          <BudgetBars month={monthKey} />
        </Panel>
      )}

      <div className="mt-10 flex flex-wrap gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="mr-2 self-center">Data lives only in this browser.</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            if (
              await ask({
                title: "Replace everything with sample data?",
                action: "Load sample",
              })
            ) {
              reset("sample");
            }
          }}
        >
          Load sample data
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive"
          onClick={async () => {
            if (
              await ask({
                title: "Move all accounts, transactions, categories and debts to Trashbin?",
                description:
                  "Everything will stay in the Trashbin for 15 days so you can restore it.",
                action: "Move to Trashbin",
              })
            ) {
              update((d) => moveAllToTrash(d));
              toast("All items moved to Trashbin");
            }
          }}
        >
          Erase all data
        </Button>
      </div>
    </>
  );
}
