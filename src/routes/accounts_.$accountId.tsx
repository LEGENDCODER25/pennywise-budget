import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import {
  accountBalance,
  accountEffect,
  accountTypeLabel,
  categoryLabel,
  KIND_LABEL,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";

export const Route = createFileRoute("/accounts_/$accountId")({
  head: () => ({
    meta: [
      { title: "Account ledger — Ledgerly" },
      { name: "description", content: "Every transaction for one account." },
      { property: "og:title", content: "Account ledger — Ledgerly" },
      { property: "og:description", content: "Every transaction for one account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AccountLedger,
});

function AccountLedger() {
  const { accountId } = Route.useParams();
  const { data } = useFinance();
  const acc = data.accounts.find((a) => a.id === accountId);
  const back = (
    <Link to="/accounts" className="mb-4 inline-flex items-center gap-1 text-sm text-primary">
      <ArrowLeft className="size-4" /> Accounts
    </Link>
  );
  if (!acc)
    return (
      <>
        {back}
        <p className="text-sm text-muted-foreground">This account doesn't exist anymore.</p>
      </>
    );
  const txs = data.transactions
    .filter((t) => t.accountId === acc.id || t.toAccountId === acc.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const name = (id?: string) => data.accounts.find((a) => a.id === id)?.name ?? "Deleted account";

  return (
    <>
      {back}
      <PageTitle
        title={acc.name}
        sub={`${accountTypeLabel(acc.type)} · ${txs.length} transaction${txs.length === 1 ? "" : "s"}`}
        action={<Amount value={accountBalance(data, acc.id)} className="text-2xl font-medium" />}
      />
      <Panel>
        {txs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions in this account yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {txs.map((t) => (
              <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="num shrink-0 text-xs text-muted-foreground">{t.date}</span>
                    <span className="truncate font-medium">{t.description}</span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {t.kind === "transfer"
                      ? t.toAccountId === acc.id
                        ? `Transfer from ${name(t.accountId)}`
                        : `Transfer to ${name(t.toAccountId)}`
                      : t.kind === "lent"
                        ? `Lent to ${t.borrower ?? "—"}`
                        : t.kind === "collection"
                          ? `Collected from ${t.borrower ?? "—"}`
                          : t.splits.map((s) => categoryLabel(data, s)).join(", ")}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge variant="secondary">{KIND_LABEL[t.kind]}</Badge>
                    {t.purpose && <Badge variant="outline">{t.purpose}</Badge>}
                    {t.includeInTotal === false && <Badge variant="outline">Excluded</Badge>}
                  </div>
                </div>
                <Amount value={accountEffect(t, acc.id)} />
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
