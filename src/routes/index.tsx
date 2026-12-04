import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { ACCOUNT_TYPES, accountBalance, money, netWorth, spendingBreakdown, toCSV } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Ledgerly" },
      { name: "description", content: "Net worth, account balances and where your money goes." },
      { property: "og:title", content: "Dashboard — Ledgerly" },
      { property: "og:description", content: "Net worth, account balances and where your money goes." },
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
  a.click();
  URL.revokeObjectURL(url);
}

function Dashboard() {
  const { data, reset } = useFinance();
  const [period, setPeriod] = useState<"month" | "all">("month");
  const nw = netWorth(data);
  const monthKey = new Date().toISOString().slice(0, 7);
  const txs = period === "month" ? data.transactions.filter((t) => t.date.startsWith(monthKey)) : data.transactions;
  const breakdown = spendingBreakdown(data, txs);
  const spent = breakdown.reduce((s, b) => s + b.total, 0);
  const income = txs.filter((t) => t.kind === "income").reduce((s, t) => s + t.amount, 0);
  const stamp = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageTitle
        title="Dashboard"
        sub="Your books at a glance."
        action={
          <>
            <Button variant="outline" size="sm" onClick={() => download(`ledgerly-${stamp}.json`, JSON.stringify(data, null, 2), "application/json")}>
              <Download className="size-4" /> Export JSON
            </Button>
            <Button variant="outline" size="sm" onClick={() => download(`ledgerly-transactions-${stamp}.csv`, toCSV(data), "text/csv")}>
              <Download className="size-4" /> Export CSV
            </Button>
          </>
        }
      />

      <section className="mb-6 grid gap-4 rounded-lg bg-primary p-6 text-primary-foreground md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="text-xs uppercase tracking-widest opacity-75">Net worth</p>
          <p className="num mt-1 text-4xl font-medium" data-testid="net-worth">{money(nw.net)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest opacity-75">Assets</p>
          <p className="num mt-1 text-2xl">{money(nw.assets)}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest opacity-75">Liabilities</p>
          <p className="num mt-1 text-2xl">{money(nw.liabilities)}</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel title="Account balances">
          {data.accounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No accounts yet. <Link to="/accounts" className="text-primary underline">Add one</Link>.</p>
          ) : (
            <ul className="divide-y divide-border">
              {data.accounts.map((a) => (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.name}</p>
                    <p className="text-xs text-muted-foreground">{ACCOUNT_TYPES.find((t) => t.value === a.type)?.label}</p>
                  </div>
                  <Amount value={accountBalance(data, a.id)} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Spending breakdown</h2>
            <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-0.5 text-xs">
              <button onClick={() => setPeriod("month")} className={`rounded px-2.5 py-1 ${period === "month" ? "bg-paper font-medium" : "text-muted-foreground"}`}>This month</button>
              <button onClick={() => setPeriod("all")} className={`rounded px-2.5 py-1 ${period === "all" ? "bg-paper font-medium" : "text-muted-foreground"}`}>All time</button>
            </div>
          </div>
          <div className="mb-4 flex gap-6 text-sm">
            <span>Spent <span className="num font-medium text-loss">{money(spent)}</span></span>
            <span>Income <span className="num font-medium text-gain">{money(income)}</span></span>
          </div>
          {breakdown.length === 0 ? (
            <p className="text-sm text-muted-foreground">No spending in this period.</p>
          ) : (
            <ul className="space-y-4">
              {breakdown.map((b) => (
                <li key={b.categoryId}>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="font-medium">{b.name}</span>
                    <span className="num">{money(b.total)} <span className="text-muted-foreground">· {Math.round((b.total / spent) * 100)}%</span></span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(b.total / spent) * 100}%` }} />
                  </div>
                  <ul className="mt-1.5 space-y-0.5 pl-3">
                    {b.subs.map((s) => (
                      <li key={s.id} className="flex justify-between text-xs text-muted-foreground">
                        <span>{s.name}</span>
                        <span className="num">{money(s.total)}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-10 flex flex-wrap gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span className="mr-2 self-center">Data lives only in this browser.</span>
        <Button variant="ghost" size="sm" onClick={() => confirm("Replace everything with sample data?") && reset("sample")}>Load sample data</Button>
        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => confirm("Erase all accounts, transactions, categories and debts?") && reset("empty")}>Erase all data</Button>
      </div>
    </>
  );
}
