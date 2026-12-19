import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileSpreadsheet,
  Plus,
  Pencil,
  Printer,
  Receipt,
  Trash2,
  CalendarPlus,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { CollectionDialog, type CollectTarget } from "@/components/finance/CollectionDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { PinVerifyDialog } from "@/components/finance/PinVerifyDialog";
import { QuickReturnDialog, type QuickReturn } from "@/components/finance/QuickReturnDialog";
import { FieldLabel } from "@/components/finance/RequiredLabel";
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
import { AccountIcon, CategoryIcon, contrastTextColor } from "@/lib/account-icons";
import { findLinkedCropPayment, resolveLoanEditTarget } from "@/lib/transaction-links";
import {
  icsReminder,
  accountBalance,
  accountEffect,
  accountStatementCycles,
  accountTypeLabel,
  bulkDeleteTransactions,
  canDeleteCropLimitPayment,
  categoryLabel,
  cents,
  daysBetween,
  formatTxDateTime,
  hashPin,
  isPin,
  KIND_LABEL,
  money,
  moveToTrash,
  nextDueDate,
  previewBulkDeleteTransactions,
  runningBalances,
  sortTransactionsDesc,
  statementPeriodLabelForTx,
  transactionTouchesAccount,
  type Transaction,
  type TxKind,
} from "@/lib/finance";
import { exportAccountStatementExcel } from "@/lib/excel";
import { downloadAccountPdf, downloadAccountStatementPdf } from "@/lib/pdf";
import { downloadFile } from "@/lib/sounds";
import { today, useFinance } from "@/lib/finance-store";
import { formatLang, useT } from "@/lib/i18n";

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
  const navigate = Route.useNavigate?.();
  const { data, update } = useFinance();
  const { t, tf, lang, accountType, kindLabel, loanPaymentBadge } = useT();
  const formatUpcomingRelative = (days: number) => {
    if (days === 0) return t("todayWord");
    if (days === 1) return t("tomorrowWord");
    return tf("inDaysWord", { n: days });
  };
  const ask = useConfirm();
  const [txOpen, setTxOpen] = useState(false);
  const [defaultKind, setDefaultKind] = useState<TxKind | undefined>();
  const [defaultToAccountId, setDefaultToAccountId] = useState<string | undefined>();
  const [defaultStatementPeriodId, setDefaultStatementPeriodId] = useState<string | undefined>();
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [cropEditTarget, setCropEditTarget] = useState<CropLimitPaymentEditTarget | null>(null);
  const [arhtiyaEditTarget, setArhtiyaEditTarget] = useState<ArhtiyaPaymentEditTarget | null>(null);
  const [stdEditTarget, setStdEditTarget] = useState<StandardPaymentEditTarget | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [quick, setQuick] = useState<QuickReturn | null>(null);
  const [collect, setCollect] = useState<CollectTarget | null>(null);

  const [openingOpen, setOpeningOpen] = useState(false);
  const [openingUnlocked, setOpeningUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinErr, setPinErr] = useState("");
  const [openingDraft, setOpeningDraft] = useState("0");
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkPinOpen, setBulkPinOpen] = useState(false);
  const [receiptPreviewTx, setReceiptPreviewTx] = useState<Transaction | null>(null);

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
        <p className="text-sm text-muted-foreground">{t("accountNotFound")}</p>
      </>
    );

  const txs = sortTransactionsDesc(
    data.transactions.filter((tx) => transactionTouchesAccount(tx, acc.id)),
    data.transactions,
  );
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
      `Move ${selCount} ${selCount === 1 ? "transaction" : "transactions"} to the Trashbin (kept for 15 days). Account, debt, and lending balances will recalculate automatically.`,
      `${selCount} ਲੈਣ-ਦੇਣ ਨੂੰ ਰੱਦੀ ਵਿੱਚ ਭੇਜੋ (15 ਦਿਨਾਂ ਲਈ ਰੱਖੇ ਜਾਣਗੇ)। ਖਾਤੇ, ਕਰਜ਼ੇ ਅਤੇ ਉਧਾਰ ਬਕਾਏ ਆਪਣੇ ਆਪ ਮੁੜ ਗਣੇ ਜਾਣਗੇ।`,
      lang,
    ),
    linkedCount > 0
      ? formatLang(
          `${linkedCount} related follow-up ${linkedCount === 1 ? "entry" : "entries"} not selected will remain in your ledger.`,
          `${linkedCount} ਸੰਬੰਧਿਤ ਐਂਟਰੀਆਂ ਜੋ ਚੁਣੀਆਂ ਨਹੀਂ ਗਈਆਂ, ਤੁਹਾਡੇ ਖਾਤੇ ਵਿੱਚ ਰਹਿਣਗੀਆਂ।`,
          lang,
        )
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const balances = runningBalances(data, acc.id);
  const statementCycles = acc.statementDay ? accountStatementCycles(data, acc.id) : [];
  const hasStatementGrouping = !!acc.statementDay && statementCycles.length > 0;
  const isCycleExpanded = (cycleId: string, idx: number) =>
    cycleId in expandedMap ? !!expandedMap[cycleId] : idx === 0;
  const expandAllCycles = () =>
    setExpandedMap(Object.fromEntries(statementCycles.map((c) => [c.id, true])));
  const collapseAllCycles = () =>
    setExpandedMap(Object.fromEntries(statementCycles.map((c) => [c.id, false])));
  const name = (id?: string) =>
    id
      ? (data.accounts.find((a) => a.id === id)?.name ?? t("deletedAccount"))
      : t("noLinkedAccount");
  const now = today();
  const upcomingStatement = acc.statementDay ? nextDueDate(acc.statementDay, now) : null;
  const upcomingDue = acc.dueDay ? nextDueDate(acc.dueDay, now) : null;

  const hasPin = !!data.settings.pinHash;

  const openOpeningModal = () => {
    setOpeningUnlocked(false);
    setPin("");
    setConfirmPin("");
    setPinErr("");
    setOpeningDraft(formatMoneyInput(acc.openingBalance));
    setOpeningOpen(true);
  };

  const closeOpeningModal = () => {
    setOpeningOpen(false);
    setOpeningUnlocked(false);
    setPin("");
    setConfirmPin("");
    setPinErr("");
  };

  const setupOpeningPin = async () => {
    if (!isPin(pin)) {
      setPinErr(t("pinInvalidSetup"));
      return;
    }
    if (pin !== confirmPin) {
      setPinErr(t("pinMismatch"));
      return;
    }
    const hashed = await hashPin(pin);
    update((d) => ({ ...d, settings: { ...d.settings, pinHash: hashed } }));
    setPinErr("");
    setPin("");
    setConfirmPin("");
    setOpeningUnlocked(true);
    toast.success(t("pinSetSuccess"));
  };

  const verifyOpeningPin = async () => {
    if (!isPin(pin)) {
      setPinErr(t("pinInvalidEnter"));
      return;
    }
    const hashed = await hashPin(pin);
    if (hashed !== data.settings.pinHash) {
      setPinErr(t("pinIncorrect"));
      return;
    }
    setPinErr("");
    setPin("");
    setOpeningUnlocked(true);
  };

  const currentTotalBalance = accountBalance(data, acc.id);
  const txFlowCents = cents(currentTotalBalance) - cents(acc.openingBalance);
  const parsedDraft = Number(openingDraft);
  const previewCurrentBalance = Number.isFinite(parsedDraft)
    ? (cents(parsedDraft) + txFlowCents) / 100
    : currentTotalBalance;

  const saveOpeningBalance = () => {
    const rawOpening = Number(openingDraft);
    if (!Number.isFinite(rawOpening)) return;
    const nextOpening = Math.round(rawOpening * 100) / 100;
    update((d) => ({
      ...d,
      accounts: d.accounts.map((x) =>
        x.id === acc.id ? { ...x, openingBalance: nextOpening } : x,
      ),
    }));
    toast.success(t("openingBalanceUpdated"));
    closeOpeningModal();
  };

  const txCountText =
    txs.length === 1 ? tf("txCountOne", { n: txs.length }) : tf("txCountLabel", { n: txs.length });

  return (
    <>
      {back}
      <PageTitle
        title={acc.name}
        sub={`${accountType(acc.type, accountTypeLabel(acc.type))} · ${txCountText}`}
        action={
          <>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void downloadAccountPdf(data, acc)}
            >
              <Printer className="size-4" /> {t("printDownloadPdf")}
            </Button>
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
                  toast.error(t("accountHasTxErr"));
                  return;
                }
                if (
                  !(await ask({
                    title: tf("deleteAccountTitle", { name: acc.name }),
                    description: t("staysInTrash15Days"),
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
                <CalendarPlus className="size-4" /> {t("calendarReminder")}
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => {
                setEditing(undefined);
                setDefaultToAccountId(undefined);
                setDefaultStatementPeriodId(undefined);
                setDefaultKind(acc.defaultMode ?? "expense");
                setTxOpen(true);
              }}
            >
              <Plus className="size-4" /> {t("addTransaction")}
            </Button>
            {acc.type === "credit" && (
              <Button
                size="sm"
                variant="outline"
                disabled={data.accounts.length < 2}
                onClick={() => {
                  setEditing(undefined);
                  setDefaultToAccountId(acc.id);
                  setDefaultStatementPeriodId(undefined);
                  setDefaultKind("transfer");
                  setTxOpen(true);
                }}
              >
                <CreditCard className="size-4" /> {t("payCreditCard")}
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              disabled={data.accounts.length < 2}
              onClick={() => {
                setEditing(undefined);
                setDefaultToAccountId(undefined);
                setDefaultStatementPeriodId(undefined);
                setDefaultKind("transfer");
                setTxOpen(true);
              }}
            >
              <ArrowLeftRight className="size-4" /> {t("transfer")}
            </Button>
          </>
        }
      />

      <Panel
        className={`mb-6 ${
          acc.color && contrastTextColor(acc.color) === "#ffffff"
            ? "[&_.text-muted-foreground]:text-white/75 [&_.text-loss]:text-rose-200 [&_.text-gain]:text-emerald-200"
            : ""
        }`}
        style={
          acc.color
            ? {
                backgroundColor: acc.color,
                color: contrastTextColor(acc.color),
                borderColor: acc.color,
              }
            : undefined
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center overflow-hidden rounded-full border border-blue-400/35 bg-gradient-to-br from-slate-800 via-blue-900 to-sky-900 text-white shadow-sm">
              <AccountIcon
                icon={acc.icon}
                type={acc.type}
                className={
                  acc.icon?.startsWith("data:image/")
                    ? "size-11 rounded-full object-cover"
                    : "size-5"
                }
              />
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
              <div className="flex items-center gap-1.5">
                <Amount value={acc.openingBalance} className="text-lg font-medium" />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-6 text-muted-foreground hover:text-foreground"
                  aria-label={t("editOpeningBalanceAria")}
                  onClick={openOpeningModal}
                >
                  <Pencil className="size-3.5" />
                </Button>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("currentBalance")}
            </p>
            <Amount value={currentTotalBalance} className="text-2xl font-bold" />
          </div>
        </div>
        {(upcomingStatement || upcomingDue) && (
          <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 border-t border-border pt-3 text-sm">
            {upcomingStatement && (
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">
                  {t("upcomingStatementDate")}
                </p>
                <p className="mt-0.5">
                  <span className="num font-medium">{upcomingStatement}</span>{" "}
                  <span className="text-xs text-muted-foreground">
                    ({formatUpcomingRelative(daysBetween(now, upcomingStatement))})
                  </span>
                </p>
              </div>
            )}
            {upcomingDue && (
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">
                  {t("upcomingDueDate")}
                </p>
                <p className="mt-0.5">
                  <span className="num font-medium">{upcomingDue}</span>{" "}
                  <span className="text-xs text-muted-foreground">
                    ({formatUpcomingRelative(daysBetween(now, upcomingDue))})
                  </span>
                </p>
              </div>
            )}
          </div>
        )}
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
          <div className="flex flex-wrap items-center gap-2">
            {hasStatementGrouping && (
              <>
                <Button type="button" variant="outline" size="sm" onClick={expandAllCycles}>
                  {t("expandAll")}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={collapseAllCycles}>
                  {t("collapseAll")}
                </Button>
              </>
            )}
            {selecting && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={activeSelectedIds.length === 0}
                onClick={() => setBulkPinOpen(true)}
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
        {(() => {
          const renderTxRow = (tx: Transaction) => {
            const afterBal = balances.get(tx.id);
            const firstSplit = tx.splits.find((s) => !s.isLent);
            const splitCat = firstSplit
              ? data.categories.find((c) => c.id === firstSplit.categoryId)
              : undefined;
            const splitSub =
              splitCat && firstSplit?.subcategoryId
                ? splitCat.subcategories.find((s) => s.id === firstSplit.subcategoryId)
                : undefined;
            const checked = selectedIds.has(tx.id);
            const stmtLabel = statementPeriodLabelForTx(data, tx);
            const body = (
              <>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="num shrink-0 text-xs text-muted-foreground">
                      {formatTxDateTime(tx.date, tx.time)}
                    </span>
                    <span className="truncate font-medium">{tx.description}</span>
                  </div>
                  <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    {splitCat && (
                      <CategoryIcon
                        icon={splitSub?.icon ?? splitCat.icon}
                        name={splitSub?.name ?? splitCat.name}
                        className="size-3.5 shrink-0"
                      />
                    )}
                    <span className="truncate">
                      {tx.kind === "transfer"
                        ? tx.toAccountId === acc.id
                          ? tf("transferFromPrefix", { name: name(tx.accountId) })
                          : tf("transferToAccPrefix", { name: name(tx.toAccountId) })
                        : tx.kind === "lent"
                          ? tf("lentToPrefix", { name: tx.borrower ?? "—" })
                          : tx.kind === "borrow"
                            ? tf("borrowPrefix", { name: tx.borrower ?? "—" })
                            : tx.kind === "collection"
                              ? tf("collectedFromPrefix", { name: tx.borrower ?? "—" })
                              : tx.cropPaymentType
                                ? loanPaymentBadge(tx.cropPaymentType)
                                : tx.arhtiyaPaymentType
                                  ? loanPaymentBadge(tx.arhtiyaPaymentType)
                                  : tx.splits.map((s) => categoryLabel(data, s)).join(", ")}
                    </span>
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge variant="secondary">{kindLabel(tx.kind, KIND_LABEL[tx.kind])}</Badge>
                    {tx.accountSplits && tx.accountSplits.length > 1 && (
                      <>
                        <Badge variant="outline">{t("splitAccountBadge")}</Badge>
                        <Badge variant="outline">
                          {tf("splitOfTotalLabel", {
                            portion: money(Math.abs(accountEffect(tx, acc.id))),
                            total: money(tx.amount),
                          })}
                        </Badge>
                      </>
                    )}
                    {stmtLabel && (
                      <Badge variant="outline">
                        {t("statementPeriod")}: {stmtLabel}
                      </Badge>
                    )}
                    {(tx.cropPaymentType || tx.arhtiyaPaymentType) && (
                      <Badge variant="outline">
                        {loanPaymentBadge(tx.cropPaymentType ?? tx.arhtiyaPaymentType ?? "")}
                      </Badge>
                    )}
                    {tx.purpose && <Badge variant="outline">{tx.purpose}</Badge>}
                    {tx.includeInTotal === false && (
                      <Badge variant="outline">{t("excluded")}</Badge>
                    )}
                    {selecting && tx.receiptImage && (
                      <Badge variant="outline">
                        <Receipt className="mr-1 size-3" />
                        {t("receiptWord")}
                      </Badge>
                    )}
                  </div>
                  {afterBal !== undefined && (
                    <p className="num mt-1 text-xs text-muted-foreground">
                      {t("balanceAfter")}: {money(afterBal)}
                    </p>
                  )}
                </div>
                <Amount value={accountEffect(tx, acc.id)} className="pt-0.5" />
              </>
            );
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
                    className={`grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 px-2 py-3 text-left transition-colors ${
                      checked ? "bg-primary/5" : "hover:bg-muted/30"
                    }`}
                  >
                    <Checkbox
                      aria-label={`Select ${tx.description}`}
                      checked={checked}
                      className="mt-1"
                      onClick={(e) => e.stopPropagation()}
                      onCheckedChange={() => toggleSelected(tx.id)}
                    />
                    {body}
                  </div>
                ) : (
                  <div className="flex items-start gap-2 py-3">
                    <button
                      type="button"
                      onClick={() => setDetailTx(tx)}
                      className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded text-left transition-colors hover:bg-muted/30"
                    >
                      {body}
                    </button>
                    {tx.receiptImage && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="mt-0.5 h-7 shrink-0 px-2 text-xs"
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
          };

          if (txs.length === 0) {
            return <p className="text-sm text-muted-foreground">{t("noTxInAccountYet")}</p>;
          }
          if (!hasStatementGrouping) {
            return <ul className="divide-y divide-border">{txs.map(renderTxRow)}</ul>;
          }
          return (
            <div className="space-y-3" data-testid="statement-cycles-list">
              {statementCycles.map((cycle, idx) => {
                const expanded = isCycleExpanded(cycle.id, idx);
                const periodLabel = `${cycle.startDate} – ${cycle.endDate}`;
                const cycleCountText =
                  cycle.transactions.length === 1
                    ? tf("txCountOne", { n: cycle.transactions.length })
                    : tf("txCountLabel", { n: cycle.transactions.length });
                return (
                  <section
                    key={cycle.id}
                    data-testid={`statement-cycle-${cycle.id}`}
                    className="overflow-hidden rounded-lg border border-border bg-paper"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/40 px-3 py-2.5">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() =>
                          setExpandedMap((prev) => ({ ...prev, [cycle.id]: !expanded }))
                        }
                        className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-left"
                      >
                        {expanded ? (
                          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className="num font-semibold text-foreground">{periodLabel}</span>
                        <Badge variant="secondary" className="text-xs">
                          {cycleCountText}
                        </Badge>
                        {acc.type === "credit" && cycle.statementOwed > 0 && (
                          <Badge
                            variant="outline"
                            className={
                              cycle.paymentStatus === "paid"
                                ? "border-gain/50 text-gain"
                                : cycle.paymentStatus === "partial"
                                  ? "border-amber-500/60 text-amber-700 dark:text-amber-300"
                                  : ""
                            }
                          >
                            {cycle.paymentStatus === "paid"
                              ? t("paidBadge")
                              : cycle.paymentStatus === "partial"
                                ? t("partiallyPaidBadge")
                                : t("unpaidBadge")}
                          </Badge>
                        )}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                          <span>
                            {t("statementNetLabel")}:{" "}
                            <Amount value={cycle.periodNet} className="font-medium" />
                          </span>
                          <span>
                            {t("endingBalanceLabel")}:{" "}
                            <strong className="num font-medium text-foreground">
                              {money(cycle.endingBalance)}
                            </strong>
                          </span>
                          {acc.type === "credit" && cycle.statementOwed > 0 && (
                            <span>
                              {t("remainingStatementBalance")}:{" "}
                              <strong className="num font-medium text-foreground">
                                {money(cycle.remainingStatementBalance)}
                              </strong>
                            </span>
                          )}
                        </div>
                      </button>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {acc.type === "credit" &&
                          cycle.remainingStatementBalance > 0 &&
                          data.accounts.length >= 2 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              onClick={() => {
                                setEditing(undefined);
                                setDefaultToAccountId(acc.id);
                                setDefaultStatementPeriodId(cycle.id);
                                setDefaultKind("transfer");
                                setTxOpen(true);
                              }}
                            >
                              <CreditCard className="size-3.5" /> {t("payStatementBtn")}
                            </Button>
                          )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          aria-label={tf("downloadStatementPdfAria", { period: periodLabel })}
                          onClick={() => void downloadAccountStatementPdf(data, acc, cycle)}
                        >
                          <Printer className="size-3.5" /> {t("pdfShort")}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          aria-label={tf("downloadStatementExcelAria", { period: periodLabel })}
                          onClick={() => void exportAccountStatementExcel(data, acc, cycle)}
                        >
                          <FileSpreadsheet className="size-3.5" /> {t("excelShort")}
                        </Button>
                      </div>
                    </div>
                    {expanded && (
                      <ul className="divide-y divide-border px-3">
                        {cycle.transactions.map(renderTxRow)}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          );
        })()}
      </Panel>
      <PinVerifyDialog
        open={bulkPinOpen}
        onOpenChange={setBulkPinOpen}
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

      <Dialog open={openingOpen} onOpenChange={(open) => !open && closeOpeningModal()}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {openingUnlocked
                ? t("editOpeningBalanceTitle")
                : hasPin
                  ? t("enterPinEditOpeningTitle")
                  : t("setFourDigitPinTitle")}
            </DialogTitle>
          </DialogHeader>
          {!openingUnlocked ? (
            !hasPin ? (
              <form
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
                onSubmit={(e) => {
                  e.preventDefault();
                  void setupOpeningPin();
                }}
              >
                <DialogBody className="space-y-3">
                  <div className="flex items-start gap-2 text-sm text-muted-foreground">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span>{t("openingPinProtectDesc")}</span>
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="open-new-pin" required>
                      {t("fourDigitPin")}
                    </FieldLabel>
                    <Input
                      id="open-new-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      pattern="\d{4}"
                      className="num"
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="••••"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="open-confirm-pin" required>
                      {t("confirmFourDigitPin")}
                    </FieldLabel>
                    <Input
                      id="open-confirm-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      pattern="\d{4}"
                      className="num"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="••••"
                    />
                  </div>
                  {pinErr && <p className="text-sm text-loss">{pinErr}</p>}
                </DialogBody>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={closeOpeningModal}>
                    {t("cancel")}
                  </Button>
                  <Button type="submit" disabled={!isPin(pin) || !isPin(confirmPin)}>
                    {t("setPinAndContinue")}
                  </Button>
                </DialogFooter>
              </form>
            ) : (
              <form
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
                onSubmit={(e) => {
                  e.preventDefault();
                  void verifyOpeningPin();
                }}
              >
                <DialogBody className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {formatLang(
                      "Enter your 4-digit Trashbin PIN to adjust the original opening balance for ",
                      "ਇਸ ਖਾਤੇ ਦਾ ਮੂਲ ਸ਼ੁਰੂਆਤੀ ਬਕਾਇਆ ਬਦਲਣ ਲਈ ਆਪਣਾ 4-ਅੰਕਾਂ ਦਾ ਰੱਦੀ PIN ਦਰਜ ਕਰੋ: ",
                      lang,
                    )}
                    <span className="font-medium text-foreground">{acc.name}</span>.
                  </p>
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="open-pin" required>
                      {t("fourDigitPin")}
                    </FieldLabel>
                    <Input
                      id="open-pin"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      pattern="\d{4}"
                      className="num"
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="••••"
                    />
                  </div>
                  {pinErr && <p className="text-sm text-loss">{pinErr}</p>}
                </DialogBody>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={closeOpeningModal}>
                    {t("cancel")}
                  </Button>
                  <Button type="submit" disabled={!isPin(pin)}>
                    {t("continueWord")}
                  </Button>
                </DialogFooter>
              </form>
            )
          ) : (
            <form
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
              onSubmit={(e) => {
                e.preventDefault();
                saveOpeningBalance();
              }}
            >
              <DialogBody className="space-y-4">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="edit-opening-balance" required>
                    {t("originalOpeningBalance")}
                  </FieldLabel>
                  <MoneyInput
                    id="edit-opening-balance"
                    value={openingDraft}
                    onValueChange={setOpeningDraft}
                  />
                </div>
                <div className="rounded-md bg-muted/50 px-3 py-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{t("recalculatedCurrentBalance")}</span>
                    <Amount value={previewCurrentBalance} className="font-semibold" />
                  </div>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeOpeningModal}>
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={!Number.isFinite(parsedDraft)}>
                  {t("save")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <TransactionDialog
        open={txOpen}
        onOpenChange={(o) => {
          setTxOpen(o);
          if (!o) {
            setEditing(undefined);
            setDefaultToAccountId(undefined);
            setDefaultStatementPeriodId(undefined);
          }
        }}
        initial={editing}
        defaultAccountId={defaultToAccountId ? undefined : acc.id}
        defaultToAccountId={defaultToAccountId}
        defaultKind={defaultKind}
        defaultStatementPeriodId={defaultStatementPeriodId}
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
            navigate?.({
              to: "/debts",
              search: { tab: "arhtiya", editDebt: "", editArhtiya: target.loanId },
            });
            return;
          }
          if (target?.kind === "standardDebt") {
            navigate?.({
              to: "/debts",
              search: { tab: "standard", editDebt: target.debtId, editArhtiya: "" },
            });
            return;
          }
          setEditing(tx);
          setTxOpen(true);
        }}
        onDelete={async (tx) => {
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
          toast(t("movedToTrash"));
        }}
        onQuickReturn={(expense, kind) => setQuick({ expense, kind })}
        onCollect={(target) => setCollect(target)}
      />
      <QuickReturnDialog value={quick} onClose={() => setQuick(null)} />
      <CollectionDialog loan={collect} onClose={() => setCollect(null)} />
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
