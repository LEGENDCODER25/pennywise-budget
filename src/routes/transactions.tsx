import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Receipt, Sprout, Trash2 } from "lucide-react";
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
import {
  StandardLoanPaymentEditDialog,
  type StandardPaymentEditTarget,
} from "@/components/finance/StandardLoanPaymentEditDialog";
import { ReceiptViewerDialog } from "@/components/finance/ReceiptViewerDialog";
import { TransactionDetailDialog } from "@/components/finance/TransactionDetailDialog";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import { CategoryIcon } from "@/lib/account-icons";
import { findLinkedCropPayment, resolveLoanEditTarget } from "@/lib/transaction-links";
import {
  accountEffect,
  allTags,
  bulkDeleteTransactions,
  canDeleteCropLimitPayment,
  categoryLabel,
  filterTransactions,
  formatTxDateTime,
  KIND_LABEL,
  money,
  moveToTrash,
  previewBulkDeleteTransactions,
  searchAll,
  signed,
  statementPeriodLabelForTx,
  visibleAccounts,
  visibleCategories,
  type Transaction,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { formatLang, useT } from "@/lib/i18n";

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
  const { t, tf, lang, kindLabel, loanPaymentBadge } = useT();
  const ask = useConfirm();
  const f = Route.useSearch();
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [cropEditTarget, setCropEditTarget] = useState<CropLimitPaymentEditTarget | null>(null);
  const [arhtiyaEditTarget, setArhtiyaEditTarget] = useState<ArhtiyaPaymentEditTarget | null>(null);
  const [stdEditTarget, setStdEditTarget] = useState<StandardPaymentEditTarget | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [quick, setQuick] = useState<QuickReturn | null>(null);
  const [collect, setCollect] = useState<CollectTarget | null>(null);
  const [q, setQ] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [pinOpen, setPinOpen] = useState(false);
  const [receiptPreviewTx, setReceiptPreviewTx] = useState<Transaction | null>(null);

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
  const selCount = txPreview.selected.length;
  const linkedCount = txPreview.linkedUnselectedCount;
  const txDeleteDesc = [
    formatLang(
      `Move ${selCount} ${selCount === 1 ? "transaction" : "transactions"} to the Trashbin (kept for 15 days). Affected account, debt, and lending balances will recalculate automatically.`,
      `${selCount} ਲੈਣ-ਦੇਣ ਨੂੰ ਰੱਦੀ ਵਿੱਚ ਭੇਜੋ (15 ਦਿਨਾਂ ਲਈ ਰੱਖੇ ਜਾਣਗੇ)। ਖਾਤੇ, ਕਰਜ਼ੇ ਅਤੇ ਉਧਾਰ ਬਕਾਏ ਆਪਣੇ ਆਪ ਮੁੜ ਗਣੇ ਜਾਣਗੇ।`,
      lang,
    ),
    linkedCount > 0
      ? formatLang(
          `${linkedCount} related follow-up ${linkedCount === 1 ? "entry" : "entries"} (returns, collections, or repayments) not selected will remain in your ledger.`,
          `${linkedCount} ਸੰਬੰਧਿਤ ਐਂਟਰੀਆਂ (ਵਾਪਸੀ, ਵਸੂਲੀ ਜਾਂ ਭੁਗਤਾਨ) ਜੋ ਚੁਣੀਆਂ ਨਹੀਂ ਗਈਆਂ, ਤੁਹਾਡੇ ਖਾਤੇ ਵਿੱਚ ਰਹਿਣਗੀਆਂ।`,
          lang,
        )
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const setF = (patch: Partial<typeof f>) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }) });

  const removeTx = async (tx: Transaction) => {
    const linkedCrop = findLinkedCropPayment(data, tx);
    if (linkedCrop && !canDeleteCropLimitPayment(linkedCrop.limit, linkedCrop.payment.id)) {
      toast.error(t("cropPaymentDeleteBlockedErr"));
      return;
    }
    const loanTarget = resolveLoanEditTarget(data, tx);
    if (
      !(await ask({
        title: tf("deleteNamedTitle", { name: tx.description }),
        description: loanTarget ? t("loanTxDeleteSyncDesc") : t("staysInTrash15Days"),
      }))
    )
      return;
    update((d) => moveToTrash(d, "transaction", tx.id));
    toast(t("txMovedToTrash"));
  };

  return (
    <>
      <PageTitle
        title={t("transactionsTitle")}
        sub={tf("txShownSub", { n: txs.length, total: data.transactions.length })}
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
            aria-label={t("filterByTextAria")}
            placeholder={t("searchPlaceholder")}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <NativeSelect
            aria-label={t("filterByAccountAria")}
            value={f.account}
            onChange={(e) => setF({ account: e.target.value })}
          >
            <option value="">{t("allAccountsOpt")}</option>
            {visibleAccounts(data).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label={t("filterByCategoryAria")}
            value={f.category}
            onChange={(e) => setF({ category: e.target.value })}
          >
            <option value="">{t("allCategoriesOpt")}</option>
            {visibleCategories(data).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label={t("filterByTagAria")}
            value={f.tag}
            onChange={(e) => setF({ tag: e.target.value })}
          >
            <option value="">{t("allTagsOpt")}</option>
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
                {t("selectAll")}
              </Button>
              {activeSelectedIds.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedIds(new Set())}
                >
                  {t("clear")}
                </Button>
              )}
              <span className="text-xs font-medium text-muted-foreground">
                {tf("selectedCountOfTotal", { n: activeSelectedIds.length, total: txs.length })}
              </span>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">{t("clickTxHint")}</span>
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
                <Trash2 className="size-4" />{" "}
                {tf("deleteWithCount", { n: activeSelectedIds.length })}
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
              {selecting ? t("done") : t("select")}
            </Button>
          </div>
        </div>
        {txs.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noTxMatch")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {txs.map((tx) => {
              const isSplitAccount = !!(tx.accountSplits && tx.accountSplits.length > 1);
              const accName = isSplitAccount
                ? tx
                    .accountSplits!.map((s) => {
                      const n =
                        data.accounts.find((a) => a.id === s.accountId)?.name ??
                        t("deletedAccount");
                      return `${n} (${money(s.amount)}${s.percentage !== undefined ? ` · ${s.percentage}%` : ""})`;
                    })
                    .join(" · ")
                : tx.accountId
                  ? (data.accounts.find((a) => a.id === tx.accountId)?.name ?? t("deletedAccount"))
                  : tx.kind === "borrow"
                    ? t("borrowNoneAccountOpt")
                    : t("noLinkedAccount");
              const displayAmount =
                f.account && isSplitAccount ? accountEffect(tx, f.account) : signed(tx);
              const toAccName = tx.toAccountId
                ? (data.accounts.find((a) => a.id === tx.toAccountId)?.name ?? t("deletedAccount"))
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
                  ? tf("transferToPrefix", { name: toAccName ?? t("deletedAccount") })
                  : tx.kind === "lent"
                    ? tf("lentPrefix", { name: tx.borrower ?? "—" })
                    : tx.kind === "borrow"
                      ? tf("borrowPrefix", { name: tx.borrower ?? "—" })
                      : tx.kind === "collection"
                        ? tf("collectionPrefix", { name: tx.borrower ?? "—" })
                        : tx.cropPaymentType
                          ? cropLoanName || tx.description
                          : tx.arhtiyaPaymentType
                            ? arhtiyaLoanName || tx.description
                            : tx.splits.length > 1
                              ? tf("splitPrefix", {
                                  items: tx.splits.map((s) => categoryLabel(data, s)).join(", "),
                                })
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
                    {isSplitAccount && (
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {t("splitAccountBadge")}
                      </Badge>
                    )}
                    {tx.statementPeriodId && (
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {t("statementPeriod")}: {statementPeriodLabelForTx(data, tx)}
                      </Badge>
                    )}
                    {(tx.cropPaymentType || tx.arhtiyaPaymentType) && (
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {loanPaymentBadge(tx.cropPaymentType ?? tx.arhtiyaPaymentType ?? "")}
                      </Badge>
                    )}
                    {selecting && tx.receiptImage && (
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        <Receipt className="mr-1 size-3" />
                        {t("receiptWord")}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 break-words text-xs text-muted-foreground">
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
                        value={displayAmount}
                        className={`shrink-0 text-right font-medium ${tx.kind === "income" || (tx.kind === "borrow" && tx.accountId) ? "text-gain" : ""}`}
                      />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 py-3">
                      <button
                        type="button"
                        aria-label={`Details for ${tx.description}`}
                        onClick={() => setDetailTx(tx)}
                        className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded text-left transition-colors hover:bg-muted/40"
                      >
                        {titleContent}
                        <Amount
                          value={displayAmount}
                          className={`shrink-0 text-right font-medium ${tx.kind === "income" || (tx.kind === "borrow" && tx.accountId) ? "text-gain" : ""}`}
                        />
                      </button>
                      {tx.receiptImage && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 shrink-0 px-2 text-xs"
                          aria-label={tf("viewReceiptForAria", { name: tx.description })}
                          onClick={() => setReceiptPreviewTx(tx)}
                        >
                          <Receipt className="size-3.5" />
                          <span className="hidden sm:inline">{t("receiptWord")}</span>
                        </Button>
                      )}
                    </div>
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
        title={t("verifyPinDeleteTx")}
        description={txDeleteDesc}
        onVerified={() => {
          const deletedCount = txPreview.selected.length;
          update((d) => bulkDeleteTransactions(d, activeSelectedIds).data);
          setSelectedIds(new Set());
          setSelecting(false);
          toast(
            deletedCount === 1
              ? t("bulkTxMovedOneToTrash")
              : tf("bulkTxMovedToTrash", { n: deletedCount }),
          );
        }}
      />
      <TransactionDetailDialog
        tx={detailTx}
        onClose={() => setDetailTx(null)}
        onEdit={(tx) => {
          const target = resolveLoanEditTarget(data, tx);
          if (target?.kind === "cropPayment") {
            setCropEditTarget({ limitId: target.limitId, paymentId: target.paymentId });
            return;
          }
          if (target?.kind === "arhtiyaPayment") {
            setArhtiyaEditTarget({ loanId: target.loanId, paymentId: target.paymentId });
            return;
          }
          if (target?.kind === "standardPayment") {
            setStdEditTarget({ debtId: target.debtId, txId: target.txId });
            return;
          }
          if (target?.kind === "arhtiyaLoan") {
            navigate({
              to: "/debts",
              search: { tab: "arhtiya", editDebt: "", editArhtiya: target.loanId },
            });
            return;
          }
          if (target?.kind === "standardDebt") {
            navigate({
              to: "/debts",
              search: { tab: "standard", editDebt: target.debtId, editArhtiya: "" },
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
      <StandardLoanPaymentEditDialog
        target={stdEditTarget}
        onClose={() => setStdEditTarget(null)}
      />
      <ReceiptViewerDialog
        open={!!receiptPreviewTx}
        onOpenChange={(o) => !o && setReceiptPreviewTx(null)}
        receiptImage={receiptPreviewTx?.receiptImage}
        title={receiptPreviewTx?.description}
      />
    </>
  );
}
