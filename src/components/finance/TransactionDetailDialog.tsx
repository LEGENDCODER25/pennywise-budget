import { useState } from "react";
import { HandCoins, Pencil, Receipt, Trash2, Undo2, ArrowUpRight } from "lucide-react";
import { CategoryIcon } from "@/lib/account-icons";
import { originalTransaction, relatedTransactions } from "@/lib/transaction-links";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  canReturn,
  categoryLabel,
  formatTxDateTime,
  KIND_LABEL,
  lentEntries,
  lentRemaining,
  money,
  returnedAmount,
  runningBalances,
  signed,
  splitLentId,
  statementPeriodLabelForTx,
  type Transaction,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { Amount } from "./AppShell";
import type { CollectTarget } from "./CollectionDialog";
import { ReceiptViewerDialog } from "./ReceiptViewerDialog";

export function TransactionDetailDialog({
  tx: initialTx,
  onClose,
  onEdit,
  onDelete,
  onQuickReturn,
  onCollect,
}: {
  tx: Transaction | null;
  onClose: () => void;
  onEdit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
  onQuickReturn?: (tx: Transaction, kind: "refund" | "reimbursement") => void;
  onCollect?: (target: CollectTarget) => void;
}) {
  const { data } = useFinance();
  const { t, tf, kindLabel, loanPaymentBadge } = useT();
  const [linkedId, setLinkedId] = useState<string | null>(null);
  const [receiptViewerOpen, setReceiptViewerOpen] = useState(false);
  const tx = data.transactions.find((entry) => entry.id === linkedId) ?? initialTx;
  const close = () => {
    setLinkedId(null);
    setReceiptViewerOpen(false);
    onClose();
  };

  if (!tx) return null;
  const original = originalTransaction(data, tx);
  const related = relatedTransactions(data, tx);

  const acc = tx.accountId
    ? (data.accounts.find((a) => a.id === tx.accountId)?.name ?? t("deletedAccount"))
    : tx.kind === "borrow"
      ? t("borrowNoneAccountOpt")
      : t("noLinkedAccount");
  const toAcc = tx.toAccountId
    ? (data.accounts.find((a) => a.id === tx.toAccountId)?.name ?? t("deletedAccount"))
    : null;
  const debt = tx.debtId ? data.debts.find((d) => d.id === tx.debtId)?.name : null;
  const arhtiyaLoan = tx.arhtiyaLoanId
    ? (data.arhtiyaLoans ?? []).find((l) => l.id === tx.arhtiyaLoanId)
    : undefined;
  const cropLimit = tx.cropLimitId
    ? (data.cropLimits ?? []).find((c) => c.id === tx.cropLimitId)
    : undefined;
  const cropPayment =
    cropLimit && tx.cropLimitPaymentId
      ? cropLimit.payments.find((p) => p.id === tx.cropLimitPaymentId)
      : undefined;
  const returned = tx.kind === "expense" ? returnedAmount(data, tx.id) : 0;
  const lentLeft = tx.kind === "lent" ? lentRemaining(data, tx.id) : 0;
  const splitLentEntries = lentEntries(data).filter((e) => e.fromSplit && e.txId === tx.id);
  const afterBal = tx.accountId ? runningBalances(data, tx.accountId).get(tx.id) : undefined;
  const toAfterBal = tx.toAccountId ? runningBalances(data, tx.toAccountId).get(tx.id) : undefined;
  const statementLabel = statementPeriodLabelForTx(data, tx);

  return (
    <Dialog open={!!initialTx} onOpenChange={(o) => !o && close()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl break-words whitespace-normal">
            {tx.description}
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-paper p-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("transactionDetails")}</p>
              <p className="num text-xs text-muted-foreground">
                {formatTxDateTime(tx.date, tx.time)}
              </p>
            </div>
            <Amount
              value={signed(tx)}
              className={`text-2xl font-medium ${tx.kind === "income" ? "text-gain" : ""}`}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{kindLabel(tx.kind, KIND_LABEL[tx.kind])}</Badge>
            {tx.accountSplits && tx.accountSplits.length > 1 && (
              <Badge variant="outline">{t("splitAccountBadge")}</Badge>
            )}
            {statementLabel && (
              <Badge variant="outline">
                {t("statementPeriod")}: {statementLabel}
              </Badge>
            )}
            {tx.cropPaymentType && (
              <Badge variant="outline">{loanPaymentBadge(tx.cropPaymentType)}</Badge>
            )}
            {tx.arhtiyaPaymentType && (
              <Badge variant="outline">{loanPaymentBadge(tx.arhtiyaPaymentType)}</Badge>
            )}
            {tx.direction && (
              <Badge variant="outline">
                {tx.direction === "credit" ? t("creditPlus") : t("debitMinus")}
              </Badge>
            )}
            {tx.purpose && <Badge variant="outline">{tx.purpose}</Badge>}
            {tx.includeInTotal === false && <Badge variant="outline">{t("excluded")}</Badge>}
            {tx.recurringId && <Badge variant="outline">{t("recurringBadge")}</Badge>}
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-md border border-border p-3">
            {tx.accountSplits && tx.accountSplits.length > 1 ? (
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">{t("accountBreakdown")}</dt>
                <dd className="mt-1 space-y-1">
                  {tx.accountSplits.map((s, idx) => {
                    const splitAccName =
                      data.accounts.find((a) => a.id === s.accountId)?.name ?? t("deletedAccount");
                    const splitBal = runningBalances(data, s.accountId).get(tx.id);
                    return (
                      <div
                        key={`${s.accountId}-${idx}`}
                        className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                      >
                        <span className="font-medium">
                          {splitAccName}
                          {s.percentage !== undefined ? ` (${s.percentage}%)` : ""}
                        </span>
                        <span className="num text-right">
                          {money(s.amount)}
                          {splitBal !== undefined && (
                            <span className="ml-2 text-xs text-muted-foreground">
                              · {t("balanceAfter")}: {money(splitBal)}
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </dd>
              </div>
            ) : (
              <div>
                <dt className="text-xs text-muted-foreground">
                  {tx.kind === "transfer" ? t("fromAccount") : t("account")}
                </dt>
                <dd className="font-medium">{acc}</dd>
              </div>
            )}
            {toAcc && (
              <div>
                <dt className="text-xs text-muted-foreground">{t("toAccount")}</dt>
                <dd className="font-medium">{toAcc}</dd>
              </div>
            )}
            {tx.borrower && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  {tx.kind === "collection"
                    ? t("collectedFromLabel")
                    : tx.kind === "borrow"
                      ? t("lenderPersonLabel")
                      : t("borrowerLabel")}
                </dt>
                <dd className="font-medium">{tx.borrower}</dd>
              </div>
            )}
            {debt && (
              <div>
                <dt className="text-xs text-muted-foreground">{t("linkedDebtLabel")}</dt>
                <dd className="font-medium">{debt}</dd>
              </div>
            )}
            {(cropLimit || tx.cropLimitName) && (
              <div>
                <dt className="text-xs text-muted-foreground">{t("cropLimitLoanLabel")}</dt>
                <dd className="font-medium">{cropLimit?.name ?? tx.cropLimitName}</dd>
              </div>
            )}
            {(arhtiyaLoan || tx.arhtiyaLoanName) && (
              <div>
                <dt className="text-xs text-muted-foreground">{t("arhtiyaLoanLabel")}</dt>
                <dd className="font-medium">{arhtiyaLoan?.name ?? tx.arhtiyaLoanName}</dd>
              </div>
            )}
            {cropPayment && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  {cropPayment.type === "transfer" ? t("transferBreakdown") : t("paymentBreakdown")}
                </dt>
                <dd className="num font-medium">
                  {cropPayment.type === "transfer"
                    ? tf("transferredToAccText", { amount: money(cropPayment.principalPaid) })
                    : cropPayment.principalPaid > 0
                      ? tf("principalPlusInterestText", {
                          principal: money(cropPayment.principalPaid),
                          interest: money(cropPayment.interestPaid),
                        })
                      : tf("interestAmountOnlyText", {
                          interest: money(cropPayment.interestPaid),
                        })}
                </dd>
              </div>
            )}
            {original && (
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">{t("originalTxLabel")}</dt>
                <dd>
                  <Button
                    variant="link"
                    className="h-auto max-w-full whitespace-normal p-0 text-left"
                    onClick={() => setLinkedId(original.id)}
                  >
                    {formatTxDateTime(original.date, original.time)} · {original.description} (
                    {money(original.amount)}) <ArrowUpRight className="size-4 shrink-0" />
                  </Button>
                </dd>
              </div>
            )}
            {tx.kind === "expense" && returned > 0 && (
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">{t("returnedSoFar")}</dt>
                <dd className="num font-medium">{money(returned)}</dd>
              </div>
            )}
            {tx.kind === "lent" && (
              <div>
                <dt className="text-xs text-muted-foreground">{t("pendingToCollect")}</dt>
                <dd className={`num font-medium ${lentLeft === 0 ? "text-gain" : ""}`}>
                  {lentLeft > 0 ? money(lentLeft) : t("settledWord")}
                </dd>
              </div>
            )}
            {!(tx.accountSplits && tx.accountSplits.length > 1) && afterBal !== undefined && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  {acc} {t("balanceAfter").toLowerCase()}
                </dt>
                <dd className="num font-medium">{money(afterBal)}</dd>
              </div>
            )}
            {toAfterBal !== undefined && toAcc && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  {toAcc} {t("balanceAfter").toLowerCase()}
                </dt>
                <dd className="num font-medium">{money(toAfterBal)}</dd>
              </div>
            )}
            {tx.comment && (
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">{t("comments")}</dt>
                <dd className="whitespace-pre-wrap break-words">{tx.comment}</dd>
              </div>
            )}
            {tx.receiptImage && (
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">{t("receiptWord")}</dt>
                <dd className="mt-1.5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setReceiptViewerOpen(true)}
                    className="overflow-hidden rounded-md border border-border bg-muted/30"
                    aria-label={t("viewReceiptBtn")}
                  >
                    <img
                      src={tx.receiptImage}
                      alt={t("receiptWord")}
                      className="h-16 w-16 object-cover"
                    />
                  </button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setReceiptViewerOpen(true)}
                  >
                    <Receipt className="size-4" /> {t("viewReceiptBtn")}
                  </Button>
                </dd>
              </div>
            )}
          </dl>

          {related.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                {t("relatedTransactions")}
              </p>
              <ul className="divide-y divide-border">
                {related.map((entry) => (
                  <li key={entry.id}>
                    <Button
                      variant="link"
                      className="h-auto w-full justify-start whitespace-normal px-0 py-2 text-left"
                      onClick={() => setLinkedId(entry.id)}
                    >
                      {formatTxDateTime(entry.date, entry.time)} · {entry.description} ·{" "}
                      {money(entry.amount)} <ArrowUpRight className="size-4 shrink-0" />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tx.splits.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {t("splitBreakdown")}
              </p>
              <ul className="divide-y divide-border rounded-md border border-border">
                {tx.splits.map((s, i) => {
                  const splitLentRem = s.isLent ? lentRemaining(data, splitLentId(tx.id, i, s)) : 0;
                  const splitEntry = s.isLent
                    ? splitLentEntries.find((e) => e.splitIndex === i)
                    : undefined;
                  const splitCat = !s.isLent
                    ? data.categories.find((c) => c.id === s.categoryId)
                    : undefined;
                  const splitSub =
                    splitCat && s.subcategoryId
                      ? splitCat.subcategories.find((sub) => sub.id === s.subcategoryId)
                      : undefined;
                  return (
                    <li key={i} className="flex items-start justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {splitCat && (
                            <CategoryIcon
                              icon={splitSub?.icon ?? splitCat.icon}
                              name={splitSub?.name ?? splitCat.name}
                              className="size-4 shrink-0"
                            />
                          )}
                          <p className="font-medium">{categoryLabel(data, s)}</p>
                          {s.isLent && (
                            <Badge variant={splitLentRem > 0 ? "secondary" : "outline"}>
                              {splitLentRem > 0
                                ? tf("pendingWithAmount", { amount: money(splitLentRem) })
                                : t("settledWord")}
                            </Badge>
                          )}
                        </div>
                        {s.tags && s.tags.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {s.tags.map((g) => (
                              <Badge key={g} variant="outline">
                                #{g}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {onCollect && splitEntry && splitLentRem > 0 && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              close();
                              onCollect(splitEntry);
                            }}
                          >
                            <HandCoins className="size-3.5" /> {t("recordCollection")}
                          </Button>
                        )}
                        <span className="num font-medium">{money(s.amount)}</span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {tx.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {tx.tags.map((g) => (
                <Badge key={g} variant="outline">
                  #{g}
                </Badge>
              ))}
            </div>
          )}

          {tx.kind === "expense" && !canReturn(tx) && (
            <p className="text-xs text-muted-foreground">{t("creditNoReturn")}</p>
          )}
        </DialogBody>
        <DialogFooter>
          {onQuickReturn &&
            canReturn(tx) &&
            (!tx.splits.length || tx.splits.some((s) => !s.isLent)) && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    close();
                    onQuickReturn(tx, "refund");
                  }}
                >
                  <Undo2 className="size-4" /> {t("markAsRefund")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    close();
                    onQuickReturn(tx, "reimbursement");
                  }}
                >
                  <HandCoins className="size-4" /> {t("recordReimbursement")}
                </Button>
              </>
            )}
          {onCollect && tx.kind === "lent" && lentLeft > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                close();
                onCollect(tx);
              }}
            >
              <HandCoins className="size-4" /> {t("recordCollection")}
            </Button>
          )}
          {onEdit && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                close();
                onEdit(tx);
              }}
            >
              <Pencil className="size-4" /> {t("edit")}
            </Button>
          )}
          {onDelete && (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                close();
                onDelete(tx);
              }}
            >
              <Trash2 className="size-4" /> {t("delete")}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={close}>
            {t("close")}
          </Button>
        </DialogFooter>
      </DialogContent>
      <ReceiptViewerDialog
        open={receiptViewerOpen}
        onOpenChange={setReceiptViewerOpen}
        receiptImage={tx.receiptImage}
        title={tx.description}
      />
    </Dialog>
  );
}
