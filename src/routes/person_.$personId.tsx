import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, HandCoins, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import {
  CollectionDialog,
  CollectTotalDialog,
  type CollectTarget,
} from "@/components/finance/CollectionDialog";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { PaybackDialog } from "@/components/finance/PaybackDialog";
import { TransactionDetailDialog } from "@/components/finance/TransactionDetailDialog";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import {
  formatTxDateTime,
  lentCollected,
  lentRemaining,
  money,
  moveToTrash,
  nextDueDate,
  payableOwed,
  paybacks,
  personAccountSummaries,
  sortTransactionsDesc,
  type Account,
  type Transaction,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/person_/$personId")({
  head: () => ({
    meta: [
      { title: "Person account — Ledgerly" },
      { name: "description", content: "Lent, borrowed and settlement history for one person." },
      { property: "og:title", content: "Person account — Ledgerly" },
      {
        property: "og:description",
        content: "Lent, borrowed and settlement history for one person.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PersonAccountPage,
});

function PersonAccountPage() {
  const { personId } = Route.useParams();
  const { data, update } = useFinance();
  const { t } = useT();
  const ask = useConfirm();
  const [collect, setCollect] = useState<CollectTarget | null>(null);
  const [settlingAll, setSettlingAll] = useState(false);
  const [payback, setPayback] = useState<Account | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [txOpen, setTxOpen] = useState(false);

  const summary = personAccountSummaries(data).find((p) => p.key === personId);
  const back = (
    <Link to="/accounts" className="mb-4 inline-flex items-center gap-1 text-sm text-primary">
      <ArrowLeft className="size-4" /> {t("accountsTitle")}
    </Link>
  );

  if (!summary) {
    return (
      <>
        {back}
        <p className="text-sm text-muted-foreground">This person account doesn't exist anymore.</p>
      </>
    );
  }

  const accName = (id?: string) =>
    data.accounts.find((a) => a.id === id)?.name ?? "Deleted account";
  const unsettledPayable = summary.payables.find((p) => payableOwed(data, p.id) > 0) ?? null;

  const renamePerson = (next: string) => {
    const prevNorm = summary.name.trim().toLowerCase();
    update((d) => ({
      ...d,
      personAccounts: summary.personId
        ? d.personAccounts.map((p) => (p.id === summary.personId ? { ...p, name: next } : p))
        : d.personAccounts,
      accounts: d.accounts.map((a) =>
        a.type === "payable" &&
        ((summary.personId && a.personId === summary.personId) ||
          (a.lender || a.name).trim().toLowerCase() === prevNorm)
          ? { ...a, lender: next }
          : a,
      ),
      transactions: d.transactions.map((tx) => {
        const matchesTx =
          (summary.personId && tx.personId === summary.personId) ||
          (!tx.personId && tx.borrower?.trim().toLowerCase() === prevNorm);
        const splits = tx.splits.map((s) =>
          s.isLent &&
          ((summary.personId && s.personId === summary.personId) ||
            (!s.personId && s.borrower?.trim().toLowerCase() === prevNorm))
            ? { ...s, borrower: next }
            : s,
        );
        return matchesTx ? { ...tx, borrower: next, splits } : { ...tx, splits };
      }),
    }));
  };

  return (
    <>
      {back}
      <PageTitle
        title={summary.name}
        sub={`Person account · ${summary.transactionCount} transaction${summary.transactionCount === 1 ? "" : "s"}`}
        action={
          <>
            {summary.lentRemaining > 0 && (
              <Button size="sm" onClick={() => setSettlingAll(true)}>
                <HandCoins className="size-4" /> Collect Total / Settle All
              </Button>
            )}
            {unsettledPayable && (
              <Button size="sm" variant="outline" onClick={() => setPayback(unsettledPayable)}>
                <HandCoins className="size-4" /> {t("recordPayback")}
              </Button>
            )}
          </>
        }
      />

      <Panel className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            {summary.personId ? (
              <InlineRename
                value={summary.name}
                className="text-base font-semibold"
                onRename={renamePerson}
              />
            ) : (
              <p className="text-base font-semibold">{summary.name}</p>
            )}
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              {summary.lentTotal > 0 && (
                <span>
                  Lent{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.lentTotal)}
                  </span>{" "}
                  · Collected{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.collectedTotal)}
                  </span>{" "}
                  · Pending{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.lentRemaining)}
                  </span>
                </span>
              )}
              {summary.borrowedTotal > 0 && (
                <span>
                  Borrowed{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.borrowedTotal)}
                  </span>{" "}
                  · Paid back{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.paidBackTotal)}
                  </span>{" "}
                  · Owed{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.borrowedRemaining)}
                  </span>
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Net balance</p>
            {summary.netBalance === 0 && summary.transactionCount > 0 ? (
              <p className="text-xl font-semibold text-gain">Settled</p>
            ) : (
              <Amount value={summary.netBalance} className="text-2xl font-semibold" />
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Individual transactions">
        {summary.lentEntries.length === 0 && summary.payables.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions for {summary.name} yet.</p>
        ) : (
          <div className="space-y-6">
            {summary.lentEntries.length > 0 && (
              <div>
                {summary.payables.length > 0 && (
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Money Lent
                  </h3>
                )}
                <ul className="divide-y divide-border">
                  {summary.lentEntries.map((l) => {
                    const sourceTx = data.transactions.find((tx) => tx.id === l.txId);
                    const pending = lentRemaining(data, l.id);
                    const collected = lentCollected(data, l.id);
                    const collections = sortTransactionsDesc(
                      data.transactions.filter(
                        (tx) => tx.kind === "collection" && tx.lentId === l.id,
                      ),
                      data.transactions,
                    );
                    return (
                      <li key={l.id} className="py-3">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                          <button
                            type="button"
                            className="min-w-0 text-left transition-colors hover:opacity-80"
                            onClick={() => {
                              if (sourceTx) setDetailTx(sourceTx);
                            }}
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="num text-xs text-muted-foreground">
                                {formatTxDateTime(l.date, l.time)}
                              </span>
                              <span className="truncate font-medium">{l.description}</span>
                              {l.fromSplit && <Badge variant="outline">Split</Badge>}
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Lent <span className="num">{money(l.amount)}</span> from{" "}
                              {accName(l.accountId)} · collected{" "}
                              <span className="num">{money(collected)}</span>
                              {sourceTx?.comment ? ` — ${sourceTx.comment}` : ""}
                            </p>
                          </button>
                          <div className="flex items-center gap-1.5">
                            <span className={`num font-medium ${pending > 0 ? "" : "text-gain"}`}>
                              {pending > 0 ? money(pending) : "Settled"}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={pending <= 0}
                              onClick={() => setCollect(l)}
                            >
                              Collect
                            </Button>
                            {!l.fromSplit && (
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete lent transaction ${l.description}`}
                                onClick={async () => {
                                  if (collections.length > 0) {
                                    toast.error("Delete its collections first.");
                                    return;
                                  }
                                  if (
                                    !(await ask({
                                      title: `Delete lent record "${l.description}"?`,
                                      description: "It will stay in the Trashbin for 15 days.",
                                    }))
                                  )
                                    return;
                                  update((d) => moveToTrash(d, "transaction", l.txId));
                                  toast("Lent record moved to Trashbin");
                                }}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                        {collections.length > 0 && (
                          <ul className="mt-2 space-y-1 border-l-2 border-border pl-3 text-xs text-muted-foreground">
                            {collections.map((c) => (
                              <li key={c.id}>
                                <button
                                  type="button"
                                  className="text-left hover:underline"
                                  onClick={() => setDetailTx(c)}
                                >
                                  <span className="num">{formatTxDateTime(c.date, c.time)}</span> ·{" "}
                                  <span className="num">{money(c.amount)}</span> into{" "}
                                  {accName(c.accountId)}
                                  {c.comment ? ` — ${c.comment}` : ""}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {summary.payables.length > 0 && (
              <div>
                {summary.lentEntries.length > 0 && (
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Money Borrowed
                  </h3>
                )}
                <ul className="divide-y divide-border">
                  {summary.payables.map((p) => {
                    const owed = payableOwed(data, p.id);
                    const paid = paybacks(data, p.id);
                    const borrows = sortTransactionsDesc(
                      data.transactions.filter(
                        (tx) => tx.kind === "transfer" && tx.accountId === p.id,
                      ),
                      data.transactions,
                    );
                    const borrowedTotal =
                      Math.abs(p.openingBalance) + borrows.reduce((s, tx) => s + tx.amount, 0);
                    return (
                      <li key={p.id} className="py-3">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium">{p.name}</p>
                            <p className="text-xs text-muted-foreground">
                              Borrowed <span className="num">{money(borrowedTotal)}</span> · paid
                              back{" "}
                              <span className="num">
                                {money(paid.reduce((s, tx) => s + tx.amount, 0))}
                              </span>
                              {p.dueDay ? ` · next due ${nextDueDate(p.dueDay, today())}` : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`num font-medium ${owed > 0 ? "text-loss" : "text-gain"}`}
                            >
                              {owed > 0 ? money(owed) : "Paid off"}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={owed <= 0}
                              onClick={() => setPayback(p)}
                            >
                              {t("recordPayback")}
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete borrowed record ${p.lender || p.name}`}
                              onClick={async () => {
                                if (
                                  data.transactions.some(
                                    (tx) => tx.accountId === p.id || tx.toAccountId === p.id,
                                  )
                                ) {
                                  toast.error("Delete its linked transactions first.");
                                  return;
                                }
                                if (
                                  !(await ask({
                                    title: `Delete "${p.lender || p.name}"?`,
                                    description: "It will stay in the Trashbin for 15 days.",
                                  }))
                                )
                                  return;
                                update((d) => moveToTrash(d, "account", p.id));
                                toast("Borrowed record moved to Trashbin");
                              }}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </div>
                        {(borrows.length > 0 || paid.length > 0) && (
                          <ul className="mt-2 space-y-1 border-l-2 border-border pl-3 text-xs text-muted-foreground">
                            {borrows.map((tx) => (
                              <li key={tx.id}>
                                <button
                                  type="button"
                                  className="text-left hover:underline"
                                  onClick={() => setDetailTx(tx)}
                                >
                                  <span className="num">{formatTxDateTime(tx.date, tx.time)}</span>{" "}
                                  · Borrowed <span className="num">{money(tx.amount)}</span> into{" "}
                                  {accName(tx.toAccountId)}
                                  {tx.comment ? ` — ${tx.comment}` : ""}
                                </button>
                              </li>
                            ))}
                            {paid.map((tx) => (
                              <li key={tx.id}>
                                <button
                                  type="button"
                                  className="text-left hover:underline"
                                  onClick={() => setDetailTx(tx)}
                                >
                                  <span className="num">{formatTxDateTime(tx.date, tx.time)}</span>{" "}
                                  · Paid back <span className="num">{money(tx.amount)}</span> from{" "}
                                  {accName(tx.accountId)}
                                  {tx.comment ? ` — ${tx.comment}` : ""}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </Panel>

      <CollectionDialog loan={collect} onClose={() => setCollect(null)} />
      <CollectTotalDialog
        person={settlingAll ? summary : null}
        onClose={() => setSettlingAll(false)}
      />
      <PaybackDialog payable={payback} onClose={() => setPayback(null)} />
      <TransactionDetailDialog
        tx={detailTx}
        onClose={() => setDetailTx(null)}
        onEdit={(tx) => {
          setEditing(tx);
          setTxOpen(true);
        }}
        onDelete={async (tx) => {
          if (
            !(await ask({
              title: `Delete "${tx.description}"?`,
              description: "It will stay in the Trashbin for 15 days.",
            }))
          )
            return;
          update((d) => moveToTrash(d, "transaction", tx.id));
          toast("Moved to Trashbin");
        }}
        onCollect={(target) => setCollect(target)}
      />
      <TransactionDialog
        open={txOpen}
        onOpenChange={(o) => {
          setTxOpen(o);
          if (!o) setEditing(undefined);
        }}
        initial={editing}
      />
    </>
  );
}
