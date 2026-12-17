import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, FileSpreadsheet, FileText, HandCoins, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  personTransactionExportRows,
  sortTransactionsDesc,
  type Account,
  type Transaction,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { formatLang, useT } from "@/lib/i18n";
import { exportPersonLedgerExcel } from "@/lib/excel";
import { downloadPersonLedgerPdf } from "@/lib/pdf";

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
  const { t, tf, lang } = useT();
  const ask = useConfirm();
  const [collect, setCollect] = useState<CollectTarget | null>(null);
  const [settlingAll, setSettlingAll] = useState(false);
  const [payback, setPayback] = useState<Account | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [txOpen, setTxOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(() => new Set());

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
        <p className="text-sm text-muted-foreground">{t("personNotFound")}</p>
      </>
    );
  }

  const accName = (id?: string) =>
    data.accounts.find((a) => a.id === id)?.name ?? t("deletedAccount");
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

  const personTxText =
    summary.transactionCount === 1
      ? tf("txCountOne", { n: summary.transactionCount })
      : tf("txCountLabel", { n: summary.transactionCount });
  const allExportRows = personTransactionExportRows(data, summary);
  const activeSelectedIds = new Set(
    allExportRows.filter((r) => selectedRowIds.has(r.id)).map((r) => r.id),
  );
  const toggleRow = (rowId: string) =>
    setSelectedRowIds((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });

  return (
    <>
      {back}
      <PageTitle
        title={summary.name}
        sub={`${t("personAccountLabel")} · ${personTxText}`}
        action={
          <>
            {summary.lentRemaining > 0 && (
              <Button size="sm" onClick={() => setSettlingAll(true)}>
                <HandCoins className="size-4" /> {t("collectTotalTitle")}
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
                  {t("lent")}{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.lentTotal)}
                  </span>{" "}
                  · {t("collectedWord")}{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.collectedTotal)}
                  </span>{" "}
                  · {t("pendingWord")}{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.lentRemaining)}
                  </span>
                </span>
              )}
              {summary.borrowedTotal > 0 && (
                <span>
                  {formatLang("Borrowed", "ਉਧਾਰ ਲਿਆ", lang)}{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.borrowedTotal)}
                  </span>{" "}
                  · {formatLang("Paid back", "ਵਾਪਸ ਕੀਤਾ", lang)}{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.paidBackTotal)}
                  </span>{" "}
                  · {t("owedWord")}{" "}
                  <span className="num font-medium text-foreground">
                    {money(summary.borrowedRemaining)}
                  </span>
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {t("netBalanceLabel")}
            </p>
            {summary.netBalance === 0 && summary.transactionCount > 0 ? (
              <p className="text-xl font-semibold text-gain">{t("settledWord")}</p>
            ) : (
              <Amount value={summary.netBalance} className="text-2xl font-semibold" />
            )}
          </div>
        </div>
      </Panel>

      <Panel title={t("individualTransactions")}>
        {allExportRows.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={selecting ? "default" : "outline"}
                onClick={() => {
                  setSelecting((prev) => {
                    if (prev) setSelectedRowIds(new Set());
                    return !prev;
                  });
                }}
              >
                {selecting ? t("doneSelectingBtn") : t("selectTransactionsBtn")}
              </Button>
              {selecting && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedRowIds(new Set(allExportRows.map((r) => r.id)))}
                  >
                    {t("selectAll")}
                  </Button>
                  {activeSelectedIds.size > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setSelectedRowIds(new Set())}
                    >
                      {t("clear")}
                    </Button>
                  )}
                  <span className="text-xs font-medium text-muted-foreground">
                    {tf("selectedCountOfTotal", {
                      n: activeSelectedIds.size,
                      total: allExportRows.length,
                    })}
                  </span>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={selecting && activeSelectedIds.size === 0}
                onClick={() =>
                  void downloadPersonLedgerPdf(
                    data,
                    summary,
                    selecting ? activeSelectedIds : undefined,
                  )
                }
              >
                <FileText className="size-4" />{" "}
                {selecting
                  ? tf("exportSelectedPdfCount", { n: activeSelectedIds.size })
                  : t("exportAllPdfBtn")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={selecting && activeSelectedIds.size === 0}
                onClick={() =>
                  void exportPersonLedgerExcel(
                    data,
                    summary,
                    selecting ? activeSelectedIds : undefined,
                  )
                }
              >
                <FileSpreadsheet className="size-4" />{" "}
                {selecting
                  ? tf("exportSelectedExcelCount", { n: activeSelectedIds.size })
                  : t("exportAllExcelBtn")}
              </Button>
            </div>
          </div>
        )}
        {summary.lentEntries.length === 0 && summary.payables.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {formatLang(
              `No transactions for ${summary.name} yet.`,
              `${summary.name} ਲਈ ਅਜੇ ਕੋਈ ਲੈਣ-ਦੇਣ ਨਹੀਂ ਹੈ।`,
              lang,
            )}
          </p>
        ) : (
          <div className="space-y-6">
            {summary.lentEntries.length > 0 && (
              <div>
                {summary.payables.length > 0 && (
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    {t("moneyLentHeading")}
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
                    const lentRowId = `lent:${l.id}`;
                    const lentChecked = activeSelectedIds.has(lentRowId);
                    return (
                      <li key={l.id} className="py-3">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            {selecting && (
                              <Checkbox
                                aria-label={`Select lent ${l.description} ${l.date}`}
                                checked={lentChecked}
                                className="mt-1 shrink-0"
                                onCheckedChange={() => toggleRow(lentRowId)}
                              />
                            )}
                            <button
                              type="button"
                              className="min-w-0 flex-1 text-left transition-colors hover:opacity-80"
                              onClick={() => {
                                if (selecting) toggleRow(lentRowId);
                                else if (sourceTx) setDetailTx(sourceTx);
                              }}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="num text-xs text-muted-foreground">
                                  {formatTxDateTime(l.date, l.time)}
                                </span>
                                <span className="truncate font-medium">{l.description}</span>
                                {l.fromSplit && <Badge variant="outline">{t("splitBadge")}</Badge>}
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {t("lent")} <span className="num">{money(l.amount)}</span>{" "}
                                {formatLang("from", "ਤੋਂ", lang)} {accName(l.accountId)} ·{" "}
                                {t("collectedWord")} <span className="num">{money(collected)}</span>
                                {sourceTx?.comment ? ` — ${sourceTx.comment}` : ""}
                              </p>
                            </button>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className={`num font-medium ${pending > 0 ? "" : "text-gain"}`}>
                              {pending > 0 ? money(pending) : t("settledWord")}
                            </span>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={pending <= 0}
                              onClick={() => setCollect(l)}
                            >
                              {t("collectBtn")}
                            </Button>
                            {!l.fromSplit && (
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete lent transaction ${l.description}`}
                                onClick={async () => {
                                  if (collections.length > 0) {
                                    toast.error(
                                      formatLang(
                                        "Delete its collections first.",
                                        "ਪਹਿਲਾਂ ਇਸ ਦੀਆਂ ਵਸੂਲੀਆਂ ਮਿਟਾਓ।",
                                        lang,
                                      ),
                                    );
                                    return;
                                  }
                                  if (
                                    !(await ask({
                                      title: tf("deleteNamedTitle", { name: l.description }),
                                      description: t("staysInTrash15Days"),
                                    }))
                                  )
                                    return;
                                  update((d) => moveToTrash(d, "transaction", l.txId));
                                  toast(t("movedToTrash"));
                                }}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                        {collections.length > 0 && (
                          <ul className="mt-2 space-y-1 border-l-2 border-border pl-3 text-xs text-muted-foreground">
                            {collections.map((c) => {
                              const colRowId = `col:${c.id}`;
                              return (
                                <li key={c.id} className="flex items-center gap-2">
                                  {selecting && (
                                    <Checkbox
                                      aria-label={`Select collection ${c.date} ${money(c.amount)}`}
                                      checked={activeSelectedIds.has(colRowId)}
                                      onCheckedChange={() => toggleRow(colRowId)}
                                    />
                                  )}
                                  <button
                                    type="button"
                                    className="text-left hover:underline"
                                    onClick={() => {
                                      if (selecting) toggleRow(colRowId);
                                      else setDetailTx(c);
                                    }}
                                  >
                                    <span className="num">{formatTxDateTime(c.date, c.time)}</span>{" "}
                                    · <span className="num">{money(c.amount)}</span>{" "}
                                    {formatLang("into", "ਵਿੱਚ", lang)} {accName(c.accountId)}
                                    {c.comment ? ` — ${c.comment}` : ""}
                                  </button>
                                </li>
                              );
                            })}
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
                    {t("moneyBorrowedHeading")}
                  </h3>
                )}
                <ul className="divide-y divide-border">
                  {summary.payables.map((p) => {
                    const owed = payableOwed(data, p.id);
                    const paid = sortTransactionsDesc(paybacks(data, p.id), data.transactions);
                    const borrows = sortTransactionsDesc(
                      data.transactions.filter(
                        (tx) => tx.kind === "transfer" && tx.accountId === p.id,
                      ),
                      data.transactions,
                    );
                    const borrowedTotal =
                      Math.abs(p.openingBalance) + borrows.reduce((s, tx) => s + tx.amount, 0);
                    const openingRowId = `opening:${p.id}`;
                    const showOpeningCheckbox =
                      selecting && p.openingBalance !== 0 && borrows.length === 0;
                    return (
                      <li key={p.id} className="py-3">
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                          <div className="flex min-w-0 items-start gap-2.5">
                            {showOpeningCheckbox && (
                              <Checkbox
                                aria-label={`Select opening borrowed ${p.name}`}
                                checked={activeSelectedIds.has(openingRowId)}
                                className="mt-1 shrink-0"
                                onCheckedChange={() => toggleRow(openingRowId)}
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-medium">{p.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {formatLang("Borrowed", "ਉਧਾਰ ਲਿਆ", lang)}{" "}
                                <span className="num">{money(borrowedTotal)}</span> ·{" "}
                                {formatLang("paid back", "ਵਾਪਸ ਕੀਤਾ", lang)}{" "}
                                <span className="num">
                                  {money(paid.reduce((s, tx) => s + tx.amount, 0))}
                                </span>
                                {p.dueDay
                                  ? ` · ${formatLang("next due", "ਅਗਲਾ ਭੁਗਤਾਨ", lang)} ${nextDueDate(p.dueDay, today())}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`num font-medium ${owed > 0 ? "text-loss" : "text-gain"}`}
                            >
                              {owed > 0 ? money(owed) : t("paidOffWord")}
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
                                  toast.error(
                                    formatLang(
                                      "Delete its linked transactions first.",
                                      "ਪਹਿਲਾਂ ਇਸਦੇ ਜੁੜੇ ਲੈਣ-ਦੇਣ ਮਿਟਾਓ।",
                                      lang,
                                    ),
                                  );
                                  return;
                                }
                                if (
                                  !(await ask({
                                    title: tf("deleteNamedTitle", { name: p.lender || p.name }),
                                    description: t("staysInTrash15Days"),
                                  }))
                                )
                                  return;
                                update((d) => moveToTrash(d, "account", p.id));
                                toast(t("movedToTrash"));
                              }}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </div>
                        {(borrows.length > 0 || paid.length > 0) && (
                          <ul className="mt-2 space-y-1 border-l-2 border-border pl-3 text-xs text-muted-foreground">
                            {borrows.map((tx) => {
                              const borrowRowId = `borrow:${tx.id}`;
                              return (
                                <li key={tx.id} className="flex items-center gap-2">
                                  {selecting && (
                                    <Checkbox
                                      aria-label={`Select borrowed ${tx.date} ${money(tx.amount)}`}
                                      checked={activeSelectedIds.has(borrowRowId)}
                                      onCheckedChange={() => toggleRow(borrowRowId)}
                                    />
                                  )}
                                  <button
                                    type="button"
                                    className="text-left hover:underline"
                                    onClick={() => {
                                      if (selecting) toggleRow(borrowRowId);
                                      else setDetailTx(tx);
                                    }}
                                  >
                                    <span className="num">
                                      {formatTxDateTime(tx.date, tx.time)}
                                    </span>{" "}
                                    · {formatLang("Borrowed", "ਉਧਾਰ ਲਿਆ", lang)}{" "}
                                    <span className="num">{money(tx.amount)}</span>{" "}
                                    {formatLang("into", "ਵਿੱਚ", lang)} {accName(tx.toAccountId)}
                                    {tx.comment ? ` — ${tx.comment}` : ""}
                                  </button>
                                </li>
                              );
                            })}
                            {paid.map((tx) => {
                              const paybackRowId = `payback:${tx.id}`;
                              return (
                                <li key={tx.id} className="flex items-center gap-2">
                                  {selecting && (
                                    <Checkbox
                                      aria-label={`Select payback ${tx.date} ${money(tx.amount)}`}
                                      checked={activeSelectedIds.has(paybackRowId)}
                                      onCheckedChange={() => toggleRow(paybackRowId)}
                                    />
                                  )}
                                  <button
                                    type="button"
                                    className="text-left hover:underline"
                                    onClick={() => {
                                      if (selecting) toggleRow(paybackRowId);
                                      else setDetailTx(tx);
                                    }}
                                  >
                                    <span className="num">
                                      {formatTxDateTime(tx.date, tx.time)}
                                    </span>{" "}
                                    · {formatLang("Paid back", "ਵਾਪਸ ਕੀਤਾ", lang)}{" "}
                                    <span className="num">{money(tx.amount)}</span>{" "}
                                    {formatLang("from", "ਤੋਂ", lang)} {accName(tx.accountId)}
                                    {tx.comment ? ` — ${tx.comment}` : ""}
                                  </button>
                                </li>
                              );
                            })}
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
              title: tf("deleteNamedTitle", { name: tx.description }),
              description: t("staysInTrash15Days"),
            }))
          )
            return;
          update((d) => moveToTrash(d, "transaction", tx.id));
          toast(t("movedToTrash"));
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
