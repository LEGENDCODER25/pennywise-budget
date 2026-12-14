import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Sprout, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { CollectionDialog, type CollectTarget } from "@/components/finance/CollectionDialog";
import { PinVerifyDialog } from "@/components/finance/PinVerifyDialog";
import { QuickReturnDialog, type QuickReturn } from "@/components/finance/QuickReturnDialog";
import {
  ArhtiyaPaymentEditDialog,
  type ArhtiyaPaymentEditTarget,
} from "@/components/finance/ArhtiyaPaymentEditDialog";
import {
  CropLimitPaymentEditDialog,
  type CropLimitPaymentEditTarget,
} from "@/components/finance/CropLimitPaymentEditDialog";
import { TransactionDetailDialog } from "@/components/finance/TransactionDetailDialog";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import { CategoryIcon } from "@/lib/account-icons";
import {
  allTags,
  bulkDeleteTransactions,
  categoryLabel,
  filterTransactions,
  formatTxDateTime,
  KIND_LABEL,
  moveToTrash,
  previewBulkDeleteTransactions,
  searchAll,
  signed,
  visibleAccounts,
  visibleCategories,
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
  const [cropEditTarget, setCropEditTarget] = useState<CropLimitPaymentEditTarget | null>(null);
  const [arhtiyaEditTarget, setArhtiyaEditTarget] = useState<ArhtiyaPaymentEditTarget | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [quick, setQuick] = useState<QuickReturn | null>(null);
  const [collect, setCollect] = useState<CollectTarget | null>(null);
  const [q, setQ] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [pinOpen, setPinOpen] = useState(false);

  const baseTxs = filterTransactions(data, f);
  const matchedIds = useMemo(
    () => (q.trim() ? new Set(searchAll(data, q).transactions.map((x) => x.id)) : null),
    [data, q],
  );
  const txs = matchedIds ? baseTxs.filter((tx) => matchedIds.has(tx.id)) : baseTxs;
  const activeSelectedIds = txs.filter((tx) => selectedIds.has(tx.id)).map((tx) => tx.id);
  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const txPreview = previewBulkDeleteTransactions(data, activeSelectedIds);
  const txDeleteDesc = [
    `Move ${txPreview.selected.length} ${txPreview.selected.length === 1 ? "transaction" : "transactions"} to the Trashbin (kept for 15 days). Affected account, debt, and lending balances will recalculate automatically.`,
    txPreview.linkedUnselectedCount > 0
      ? `${txPreview.linkedUnselectedCount} related follow-up ${txPreview.linkedUnselectedCount === 1 ? "entry" : "entries"} (returns, collections, or repayments) not selected will remain in your ledger.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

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
            {visibleAccounts(data).map((a) => (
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
            {visibleCategories(data).map((c) => (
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
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          {selecting ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedIds(new Set(txs.map((tx) => tx.id)))}
              >
                Select All
              </Button>
              {activeSelectedIds.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedIds(new Set())}
                >
                  Clear
                </Button>
              )}
              <span className="text-xs font-medium text-muted-foreground">
                {activeSelectedIds.length} of {txs.length} selected
              </span>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">
              Click any transaction to view or edit details
            </span>
          )}
          <div className="flex items-center gap-2">
            {selecting && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={activeSelectedIds.length === 0}
                onClick={() => setPinOpen(true)}
              >
                <Trash2 className="size-4" /> Delete ({activeSelectedIds.length})
              </Button>
            )}
            <Button
              type="button"
              variant={selecting ? "default" : "outline"}
              size="sm"
              disabled={txs.length === 0 && !selecting}
              onClick={() =>
                setSelecting((value) => {
                  const next = !value;
                  if (!next) setSelectedIds(new Set());
                  return next;
                })
              }
            >
              {selecting ? "Done" : "Select"}
            </Button>
          </div>
        </div>
        {txs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions match.</p>
        ) : (
          <ul className="divide-y divide-border">
            {txs.map((tx) => {
              const accName = tx.accountId
                ? (data.accounts.find((a) => a.id === tx.accountId)?.name ?? "Deleted account")
                : "No linked account";
              const toAccName = tx.toAccountId
                ? (data.accounts.find((a) => a.id === tx.toAccountId)?.name ?? "Deleted account")
                : null;
              const firstSplit = tx.splits.find((s) => !s.isLent);
              const splitCat = firstSplit
                ? data.categories.find((c) => c.id === firstSplit.categoryId)
                : undefined;
              const splitSub =
                splitCat && firstSplit?.subcategoryId
                  ? splitCat.subcategories.find((s) => s.id === firstSplit.subcategoryId)
                  : undefined;
              const cropLoanName = tx.cropLimitId
                ? ((data.cropLimits ?? []).find((c) => c.id === tx.cropLimitId)?.name ??
                  tx.cropLimitName)
                : tx.cropLimitName;
              const arhtiyaLoanName = tx.arhtiyaLoanId
                ? ((data.arhtiyaLoans ?? []).find((l) => l.id === tx.arhtiyaLoanId)?.name ??
                  tx.arhtiyaLoanName)
                : tx.arhtiyaLoanName;

              const categoryText =
                tx.kind === "transfer"
                  ? `Transfer → ${toAccName ?? "Deleted account"}`
                  : tx.kind === "lent"
                    ? `Lent → ${tx.borrower ?? "—"}`
                    : tx.kind === "collection"
                      ? `Collection ← ${tx.borrower ?? "—"}`
                      : tx.cropPaymentType
                        ? cropLoanName || tx.description
                        : tx.arhtiyaPaymentType
                          ? arhtiyaLoanName || tx.description
                          : tx.splits.length > 1
                            ? `Split: ${tx.splits.map((s) => categoryLabel(data, s)).join(", ")}`
                            : tx.splits[0]
                              ? categoryLabel(data, tx.splits[0])
                              : kindLabel(tx.kind, KIND_LABEL[tx.kind]);

              const titleContent = (
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num shrink-0 text-xs text-muted-foreground">
                      {formatTxDateTime(tx.date, tx.time)}
                    </span>
                    {tx.cropPaymentType ? (
                      <Sprout className="size-4 shrink-0 text-primary" />
                    ) : (
                      splitCat && (
                        <CategoryIcon
                          icon={splitSub?.icon ?? splitCat.icon}
                          name={splitSub?.name ?? splitCat.name}
                          className="size-4 shrink-0"
                        />
                      )
                    )}
                    <span className="truncate font-medium">{categoryText}</span>
                    {(tx.cropPaymentType || tx.arhtiyaPaymentType) && (
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {tx.cropPaymentType ?? tx.arhtiyaPaymentType}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {accName}
                    {tx.comment ? ` · ${tx.comment}` : ""}
                  </p>
                </div>
              );

              const checked = selectedIds.has(tx.id);
              return (
                <li key={tx.id}>
                  {selecting ? (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleSelected(tx.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleSelected(tx.id);
                        }
                      }}
                      className={`grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-2 py-3 text-left transition-colors ${
                        checked ? "bg-primary/5" : "hover:bg-muted/40"
                      }`}
                    >
                      <Checkbox
                        aria-label={`Select ${tx.description}`}
                        checked={checked}
                        onClick={(e) => e.stopPropagation()}
                        onCheckedChange={() => toggleSelected(tx.id)}
                      />
                      {titleContent}
                      <Amount
                        value={signed(tx)}
                        className={`shrink-0 text-right font-medium ${tx.kind === "income" ? "text-gain" : ""}`}
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Details for ${tx.description}`}
                      onClick={() => setDetailTx(tx)}
                      className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 text-left transition-colors hover:bg-muted/40"
                    >
                      {titleContent}
                      <Amount
                        value={signed(tx)}
                        className={`shrink-0 text-right font-medium ${tx.kind === "income" ? "text-gain" : ""}`}
                      />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <PinVerifyDialog
        open={pinOpen}
        onOpenChange={setPinOpen}
        title="Verify PIN to delete transactions"
        description={txDeleteDesc}
        onVerified={() => {
          const deletedCount = txPreview.selected.length;
          update((d) => bulkDeleteTransactions(d, activeSelectedIds).data);
          setSelectedIds(new Set());
          setSelecting(false);
          toast(
            `Moved ${deletedCount} ${deletedCount === 1 ? "transaction" : "transactions"} to Trashbin`,
          );
        }}
      />
      <TransactionDetailDialog
        tx={detailTx}
        onClose={() => setDetailTx(null)}
        onEdit={(tx) => {
          if (
            tx.cropLimitId &&
            tx.cropLimitPaymentId &&
            (data.cropLimits ?? []).some(
              (c) =>
                c.id === tx.cropLimitId && c.payments.some((p) => p.id === tx.cropLimitPaymentId),
            )
          ) {
            setCropEditTarget({
              limitId: tx.cropLimitId,
              paymentId: tx.cropLimitPaymentId,
            });
            return;
          }
          if (
            tx.arhtiyaLoanId &&
            tx.arhtiyaPaymentId &&
            (data.arhtiyaLoans ?? []).some(
              (l) =>
                l.id === tx.arhtiyaLoanId && l.payments.some((p) => p.id === tx.arhtiyaPaymentId),
            )
          ) {
            setArhtiyaEditTarget({
              loanId: tx.arhtiyaLoanId,
              paymentId: tx.arhtiyaPaymentId,
            });
            return;
          }
          setEditing(tx);
          setOpen(true);
        }}
        onDelete={(tx) => void removeTx(tx)}
        onQuickReturn={(expense, kind) => setQuick({ expense, kind })}
        onCollect={(target) => setCollect(target)}
      />
      <QuickReturnDialog value={quick} onClose={() => setQuick(null)} />
      <CollectionDialog loan={collect} onClose={() => setCollect(null)} />
      <TransactionDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setEditing(undefined);
        }}
        initial={editing}
      />
      <CropLimitPaymentEditDialog target={cropEditTarget} onClose={() => setCropEditTarget(null)} />
      <ArhtiyaPaymentEditDialog
        target={arhtiyaEditTarget}
        onClose={() => setArhtiyaEditTarget(null)}
      />
    </>
  );
}
