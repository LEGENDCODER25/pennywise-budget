import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { BudgetBars } from "@/components/finance/BudgetBars";
import { CategoryPie, IncomeExpenseChart } from "@/components/finance/DashboardCharts";
import { DueReminders } from "@/components/finance/DueReminders";
import { PinVerifyDialog } from "@/components/finance/PinVerifyDialog";
import { SpendingStats } from "@/components/finance/SpendingStats";
import { AccountIcon, contrastTextColor } from "@/lib/account-icons";
import { useShowFullAccountNames } from "@/lib/account-name-pref";
import {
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
  visibleAccounts as getVisibleAccounts,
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
  const { t, tf } = useT();
  const ask = useConfirm();
  const [period, setPeriod] = useState<"month" | "range" | "all">("month");
  const [startDate, setStartDate] = useState(() => `${today().slice(0, 7)}-01`);
  const [endDate, setEndDate] = useState(() => today());
  const [showAllAccounts, setShowAllAccounts] = useState(false);
  const [showFullNames, setShowFullNames] = useShowFullAccountNames();
  const [erasePinOpen, setErasePinOpen] = useState(false);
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
  const modeAccounts = getVisibleAccounts(data);
  const shownAccounts = showAllAccounts ? modeAccounts : modeAccounts.slice(0, 3);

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
      <section
        data-testid="dashboard-summary-card"
        className="relative mb-5 overflow-hidden rounded-xl border border-emerald-400/35 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 px-4 py-3 text-white shadow-md sm:px-5 sm:py-3.5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/15 via-emerald-200/5 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
        />
        <div className="relative flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-emerald-100/85">
              {t("availableCash")}
            </p>
            <p
              className="num mt-0.5 text-2xl font-bold tracking-tight text-white sm:text-3xl"
              data-testid="available-cash"
            >
              {money(cash)}
            </p>
          </div>
          <p className="text-[11px] text-emerald-100/75">{t("cashExcludesLoans")}</p>
        </div>
        <div className="relative mt-2.5 grid grid-cols-2 gap-x-6 gap-y-1.5 border-t border-white/15 pt-2.5">
          <div className="text-left">
            <p className="text-[11px] uppercase tracking-wider text-emerald-100/85">
              {t("assets")}
            </p>
            <p className="num text-sm font-semibold text-white sm:text-base">{money(nw.assets)}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-emerald-100/85">
              {t("debtBorrowed")}
            </p>
            <p
              className="num text-sm font-semibold text-white sm:text-base"
              data-testid="total-debt"
            >
              {money(nw.liabilities)}
            </p>
          </div>
          <div className="text-left">
            <p className="text-[11px] uppercase tracking-wider text-emerald-100/85">{t("lent")}</p>
            <p
              className="num text-sm font-semibold text-white sm:text-base"
              data-testid="total-lent"
            >
              {money(pendingLent)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-emerald-100/85">
              {t("netWorth")}
            </p>
            <p
              className="num text-sm font-semibold text-white sm:text-base"
              data-testid="net-worth"
            >
              {money(nw.net)}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t("accountBalances")}</h2>
            {modeAccounts.length > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <Label
                  htmlFor="dash-full-names"
                  className="cursor-pointer text-xs font-medium text-muted-foreground sm:text-sm"
                >
                  {t("fullNamesToggleLabel")}
                </Label>
                <Switch
                  id="dash-full-names"
                  aria-label={t("fullNamesToggleLabel")}
                  checked={showFullNames}
                  onCheckedChange={setShowFullNames}
                />
              </div>
            )}
          </div>
          {modeAccounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("noAccountsInMode")}{" "}
              <Link to="/accounts" className="text-primary underline">
                {t("addOne")}
              </Link>
              .
            </p>
          ) : (
            <>
              <ul className="grid grid-cols-3 gap-2.5">
                {shownAccounts.map((a) => {
                  const cardBg = a.color?.trim();
                  const cardFg = cardBg ? contrastTextColor(cardBg) : undefined;
                  const isDarkCard = cardFg === "#ffffff";
                  const darkContrastFix = isDarkCard
                    ? "[&_.text-loss]:text-rose-200 [&_.text-gain]:text-emerald-200"
                    : "";
                  return (
                    <li key={a.id} className="min-w-0">
                      <Link
                        to="/accounts/$accountId"
                        params={{ accountId: a.id }}
                        style={
                          cardBg
                            ? { backgroundColor: cardBg, color: cardFg, borderColor: cardBg }
                            : undefined
                        }
                        className={`flex h-full flex-col justify-between gap-2 rounded-md border p-2.5 transition-colors sm:p-3 ${darkContrastFix} ${
                          cardBg ? "hover:opacity-95" : "border-border bg-paper hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-1.5">
                          <AccountIcon
                            icon={a.icon}
                            type={a.type}
                            className={`mt-0.5 size-4 shrink-0 ${
                              cardBg ? "text-current" : "text-primary"
                            }`}
                          />
                          <span
                            className={`min-w-0 text-sm font-semibold ${
                              showFullNames
                                ? "whitespace-normal break-words leading-snug"
                                : "truncate leading-tight"
                            } ${cardBg ? "" : "text-foreground"}`}
                          >
                            {a.name}
                          </span>
                        </div>
                        <Amount
                          value={accountBalance(data, a.id)}
                          className="text-xs font-bold leading-normal"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {modeAccounts.length > 3 && (
                <div className="mt-3 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full text-primary"
                    onClick={() => setShowAllAccounts((v) => !v)}
                  >
                    {showAllAccounts
                      ? t("showLess")
                      : tf("expandShowAll", { n: modeAccounts.length })}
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
        <span className="mr-2 self-center">{t("dataLivesBrowser")}</span>
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            if (
              await ask({
                title: t("loadSampleConfirmTitle"),
                action: t("loadSampleAction"),
              })
            ) {
              reset("sample");
            }
          }}
        >
          {t("loadSampleData")}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive"
          onClick={() => setErasePinOpen(true)}
        >
          {t("eraseAllData")}
        </Button>
      </div>
      <PinVerifyDialog
        open={erasePinOpen}
        onOpenChange={setErasePinOpen}
        title={t("eraseAllTitle")}
        description={t("eraseAllDesc")}
        confirmLabel={t("moveToTrashAction")}
        onVerified={() => {
          update((d) => moveAllToTrash(d));
          toast(t("allItemsMovedToTrash"));
        }}
      />
    </>
  );
}
