import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { HandCoins, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { CollectionDialog, type CollectTarget } from "@/components/finance/CollectionDialog";
import { QuickReturnDialog, type QuickReturn } from "@/components/finance/QuickReturnDialog";
import { TransactionDetailDialog } from "@/components/finance/TransactionDetailDialog";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import {
  allTags,
  canReturn,
  categoryLabel,
  filterTransactions,
  KIND_LABEL,
  money,
  moveToTrash,
  returnedAmount,
  runningBalances,
  searchAll,
  signed,
  type Transaction,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

const str = (v: unknown) => (typeof v === "string" ? v : "");

export const Route = createFileRoute("/transactions")({
  validateSearch: (s: Record<string, unknown>) => ({
    account: str(s["account"]),
    category: str(s["category"]),
    tag: str(s["tag"]),
  }),
  head: () => ({
    meta: [
      { title: "Transactions — Ledgerly" },
      {
        name: "description",
        content: "A filterable ledger of every transaction, with split categories and tags.",
      },
      { property: "og:title", content: "Transactions — Ledgerly" },
      {
        property: "og:description",
        content: "A filterable ledger of every transaction, with split categories and tags.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Ledger,
});

function Ledger() {
  const { data, update } = useFinance();
  const { t, kindLabel } = useT();
  const ask = useConfirm();
  const f = Route.useSearch();
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [quick, setQuick] = useState<QuickReturn | null>(null);
  const [collect, setCollect] = useState<CollectTarget | null>(null);
  const [q, setQ] = useState("");

  const baseTxs = filterTransactions(data, f);
  const matchedIds = useMemo(
    () => (q.trim() ? new Set(searchAll(data, q).transactions.map((x) => x.id)) : null),
    [data, q],
  );
  const txs = matchedIds ? baseTxs.filter((tx) => matchedIds.has(tx.id)) : baseTxs;

  const balancesByAccount = useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    for (const a of data.accounts) {
      map.set(a.id, runningBalances(data, a.id));
    }
    return map;
  }, [data]);

  const setF = (patch: Partial<typeof f>) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }) });

  const removeTx = async (tx: Transaction) => {
    if (
      !(await ask({
        title: `Delete "${tx.description}"?`,
        description: "It will stay in the Trashbin for 15 days.",
      }))
    )
      return;
    update((d) => moveToTrash(d, "transaction", tx.id));
    toast("Transaction moved to Trashbin");
  };

  return (
    <>
      <PageTitle
        title={t("transactionsTitle")}
        sub={`${txs.length} of ${data.transactions.length} shown`}
        action={
          <Button
            onClick={() => {
              setEditing(undefined);
              setOpen(true);
            }}
            disabled={!data.accounts.length}
          >
            <Plus className="size-4" /> {t("addTransaction")}
          </Button>
        }
      />
      <Panel className="mb-4">
        <div className="grid gap-3 sm:grid-cols-4">
          <Input
            aria-label="Filter transactions by text"
            placeholder={t("searchPlaceholder")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <NativeSelect
            aria-label="Filter by account"
            value={f.account}
            onChange={(e) => setF({ account: e.target.value })}
          >
            <option value="">All accounts</option>
            {data.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label="Filter by category"
            value={f.category}
            onChange={(e) => setF({ category: e.target.value })}
          >
            <option value="">All categories</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label="Filter by tag"
            value={f.tag}
            onChange={(e) => setF({ tag: e.target.value })}
          >
            <option value="">All tags</option>
            {allTags(data).map((g) => (
              <option key={g} value={g}>
                #{g}
              </option>
            ))}
          </NativeSelect>
        </div>
      </Panel>

      <Panel>
        {txs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions match.</p>
        ) : (
          <ul className="divide-y divide-border">
            {txs.map((tx) => {
              const debt = data.debts.find((d) => d.id === tx.debtId);
              const accName =
                data.accounts.find((a) => a.id === tx.accountId)?.name ?? "Deleted account";
              const afterBal = balancesByAccount.get(tx.accountId)?.get(tx.id);
              const toAfterBal = tx.toAccountId
                ? balancesByAccount.get(tx.toAccountId)?.get(tx.id)
                : undefined;
              const returned = tx.kind === "expense" ? returnedAmount(data, tx.id) : 0;

              return (
                <li key={tx.id} className="py-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <div
                      className="min-w-0 cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Details for ${tx.description}`}
                      onClick={() => setDetailTx(tx)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setDetailTx(tx);
                        }
                      }}
                    >
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="num text-xs text-muted-foreground">{tx.date}</span>
                        <span className="truncate font-medium">{tx.description}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {accName}
                        {" · "}
                        {tx.kind === "transfer"
                          ? `Transfer → ${data.accounts.find((a) => a.id === tx.toAccountId)?.name ?? "Deleted account"}`
                          : tx.kind === "lent"
                            ? `Lent to ${tx.borrower ?? "—"}`
                            : tx.kind === "collection"
                              ? `Collected from ${tx.borrower ?? "—"}`
                              : tx.splits.length > 1
                                ? `Split: ${tx.splits.map((s) => categoryLabel(data, s)).join(", ")}`
                                : tx.splits[0]
                                  ? categoryLabel(data, tx.splits[0])
                                  : ""}
                      </p>
                      {tx.comment && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {tx.comment}
                        </p>
                      )}
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge variant="secondary">{kindLabel(tx.kind, KIND_LABEL[tx.kind])}</Badge>
                        {tx.direction && (
                          <Badge variant="outline">
                            {tx.direction === "credit" ? "Credit (+)" : "Debit (-)"}
                          </Badge>
                        )}
                        {tx.purpose && <Badge variant="outline">{tx.purpose}</Badge>}
                        {tx.includeInTotal === false && (
                          <Badge variant="outline">{t("excluded")}</Badge>
                        )}
                        {tx.originalExpenseId && (
                          <Badge variant="outline">
                            Linked:{" "}
                            {data.transactions.find((x) => x.id === tx.originalExpenseId)
                              ?.description ?? "Deleted expense"}
                          </Badge>
                        )}
                        {returned > 0 && (
                          <Badge variant="outline">Returned: {money(returned)}</Badge>
                        )}
                      </div>
                      {(tx.tags.length > 0 || debt) && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {debt && <Badge variant="secondary">Pays {debt.name}</Badge>}
                          {tx.tags.map((g) => (
                            <Button
                              key={g}
                              variant="ghost"
                              size="sm"
                              className="h-auto p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                setF({ tag: g });
                              }}
                            >
                              <Badge variant="outline">#{g}</Badge>
                            </Button>
                          ))}
                        </div>
                      )}
                      {afterBal !== undefined && (
                        <p className="num mt-1 text-xs text-muted-foreground">
                          {accName} {t("balanceAfter").toLowerCase()}: {money(afterBal)}
                          {toAfterBal !== undefined &&
                            ` · ${data.accounts.find((a) => a.id === tx.toAccountId)?.name ?? "To"}: ${money(toAfterBal)}`}
                        </p>
                      )}
                    </div>
                    <div className="flex items-start gap-1">
                      <Amount
                        value={signed(tx)}
                        className={`mr-2 pt-1.5 ${tx.kind === "income" ? "text-gain" : ""}`}
                      />
                      {canReturn(tx) && (!tx.splits.length || tx.splits.some((s) => !s.isLent)) && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("markAsRefund")}
                            title={t("markAsRefund")}
                            onClick={() => setQuick({ expense: tx, kind: "refund" })}
                          >
                            <Undo2 className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={t("recordReimbursement")}
                            title={t("recordReimbursement")}
                            onClick={() => setQuick({ expense: tx, kind: "reimbursement" })}
                          >
                            <HandCoins className="size-4" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Edit"
                        onClick={() => {
                          setEditing(tx);
                          setOpen(true);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Delete"
                        onClick={() => void removeTx(tx)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <TransactionDetailDialog
        tx={detailTx}
        onClose={() => setDetailTx(null)}
        onEdit={(tx) => {
          setEditing(tx);
          setOpen(true);
        }}
        onDelete={(tx) => void removeTx(tx)}
        onQuickReturn={(expense, kind) => setQuick({ expense, kind })}
        onCollect={(target) => setCollect(target)}
      />
      <QuickReturnDialog value={quick} onClose={() => setQuick(null)} />
      <CollectionDialog loan={collect} onClose={() => setCollect(null)} />
      <TransactionDialog open={open} onOpenChange={setOpen} initial={editing} />
    </>
  );
}
