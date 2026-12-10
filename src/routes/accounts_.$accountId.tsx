import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowLeftRight, Plus, Pencil, Trash2, CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { CollectionDialog, type CollectTarget } from "@/components/finance/CollectionDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { QuickReturnDialog, type QuickReturn } from "@/components/finance/QuickReturnDialog";
import { TransactionDetailDialog } from "@/components/finance/TransactionDetailDialog";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import { AccountIcon } from "@/lib/account-icons";
import {
  icsReminder,
  accountBalance,
  accountEffect,
  accountTypeLabel,
  categoryLabel,
  KIND_LABEL,
  money,
  moveToTrash,
  runningBalances,
  type Transaction,
  type TxKind,
} from "@/lib/finance";
import { downloadFile } from "@/lib/sounds";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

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
  const { data, update } = useFinance();
  const { t, accountType, kindLabel } = useT();
  const ask = useConfirm();
  const [txOpen, setTxOpen] = useState(false);
  const [defaultKind, setDefaultKind] = useState<TxKind | undefined>();
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [quick, setQuick] = useState<QuickReturn | null>(null);
  const [collect, setCollect] = useState<CollectTarget | null>(null);

  const acc = data.accounts.find((a) => a.id === accountId);
  const back = (
    <Link to="/accounts" className="mb-4 inline-flex items-center gap-1 text-sm text-primary">
      <ArrowLeft className="size-4" /> {t("accountsTitle")}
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
    .map((tx, idx) => ({ tx, idx }))
    .filter(({ tx }) => tx.accountId === acc.id || tx.toAccountId === acc.id)
    .sort((a, b) => b.tx.date.localeCompare(a.tx.date) || b.idx - a.idx)
    .map(({ tx }) => tx);
  const balances = runningBalances(data, acc.id);
  const name = (id?: string) => data.accounts.find((a) => a.id === id)?.name ?? "Deleted account";

  return (
    <>
      {back}
      <PageTitle
        title={acc.name}
        sub={`${accountType(acc.type, accountTypeLabel(acc.type))} · ${txs.length} transaction${txs.length === 1 ? "" : "s"}`}
        action={
          <>
            <Button size="sm" variant="outline" asChild>
              <Link to="/accounts" search={{ edit: acc.id }}>
                <Pencil className="size-4" /> {t("edit")}
              </Link>
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={async () => {
                if (txs.length) {
                  toast.error("This account has transactions. Delete or move them first.");
                  return;
                }
                if (
                  !(await ask({
                    title: `Delete account "${acc.name}"?`,
                    description: "It will stay in the Trashbin for 15 days.",
                  }))
                )
                  return;
                update((d) => moveToTrash(d, "account", acc.id));
              }}
            >
              <Trash2 className="size-4" /> {t("delete")}
            </Button>
            {acc.dueDay && (
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadFile(
                    `${acc.name}-reminder.ics`,
                    icsReminder(acc, today()),
                    "text/calendar",
                  )
                }
              >
                <CalendarPlus className="size-4" /> Calendar reminder
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                setEditing(undefined);
                setDefaultKind(acc.defaultMode ?? "expense");
                setTxOpen(true);
              }}
            >
              <Plus className="size-4" /> {t("addTransaction")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={data.accounts.length < 2}
              onClick={() => {
                setEditing(undefined);
                setDefaultKind("transfer");
                setTxOpen(true);
              }}
            >
              <ArrowLeftRight className="size-4" /> {t("transfer")}
            </Button>
          </>
        }
      />

      <Panel className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <AccountIcon icon={acc.icon} type={acc.type} className="size-5" />
            </span>
            <div>
              <InlineRename
                value={acc.name}
                className="font-semibold text-base"
                onRename={(next) =>
                  update((d) => ({
                    ...d,
                    accounts: d.accounts.map((x) => (x.id === acc.id ? { ...x, name: next } : x)),
                  }))
                }
              />
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {t("originalOpeningBalance")}
              </p>
              <Amount value={acc.openingBalance} className="text-lg font-medium" />
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("currentBalance")}
            </p>
            <Amount value={accountBalance(data, acc.id)} className="text-2xl font-semibold" />
          </div>
        </div>
      </Panel>

      <Panel>
        {txs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions in this account yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {txs.map((tx) => {
              const afterBal = balances.get(tx.id);
              return (
                <li key={tx.id}>
                  <button
                    type="button"
                    onClick={() => setDetailTx(tx)}
                    className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-3 py-3 text-left transition-colors hover:bg-muted/30"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="num shrink-0 text-xs text-muted-foreground">
                          {tx.date}
                        </span>
                        <span className="truncate font-medium">{tx.description}</span>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {tx.kind === "transfer"
                          ? tx.toAccountId === acc.id
                            ? `Transfer from ${name(tx.accountId)}`
                            : `Transfer to ${name(tx.toAccountId)}`
                          : tx.kind === "lent"
                            ? `Lent to ${tx.borrower ?? "—"}`
                            : tx.kind === "collection"
                              ? `Collected from ${tx.borrower ?? "—"}`
                              : tx.splits.map((s) => categoryLabel(data, s)).join(", ")}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge variant="secondary">{kindLabel(tx.kind, KIND_LABEL[tx.kind])}</Badge>
                        {tx.purpose && <Badge variant="outline">{tx.purpose}</Badge>}
                        {tx.includeInTotal === false && (
                          <Badge variant="outline">{t("excluded")}</Badge>
                        )}
                      </div>
                      {afterBal !== undefined && (
                        <p className="num mt-1 text-xs text-muted-foreground">
                          {t("balanceAfter")}: {money(afterBal)}
                        </p>
                      )}
                    </div>
                    <Amount value={accountEffect(tx, acc.id)} className="pt-0.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <TransactionDialog
        open={txOpen}
        onOpenChange={(o) => {
          setTxOpen(o);
          if (!o) setEditing(undefined);
        }}
        initial={editing}
        defaultAccountId={acc.id}
        defaultKind={defaultKind}
      />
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
        onQuickReturn={(expense, kind) => setQuick({ expense, kind })}
        onCollect={(target) => setCollect(target)}
      />
      <QuickReturnDialog value={quick} onClose={() => setQuick(null)} />
      <CollectionDialog loan={collect} onClose={() => setCollect(null)} />
    </>
  );
}
