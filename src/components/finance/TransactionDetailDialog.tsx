import { HandCoins, Pencil, Trash2, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  canReturn,
  categoryLabel,
  KIND_LABEL,
  lentEntries,
  lentRemaining,
  money,
  returnedAmount,
  signed,
  splitLentId,
  type Transaction,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { Amount } from "./AppShell";
import type { CollectTarget } from "./CollectionDialog";

export function TransactionDetailDialog({
  tx,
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
  const { t, kindLabel } = useT();

  if (!tx) return null;

  const acc = data.accounts.find((a) => a.id === tx.accountId)?.name ?? "Deleted account";
  const toAcc = tx.toAccountId
    ? (data.accounts.find((a) => a.id === tx.toAccountId)?.name ?? "Deleted account")
    : null;
  const debt = tx.debtId ? data.debts.find((d) => d.id === tx.debtId)?.name : null;
  const orig = tx.originalExpenseId
    ? data.transactions.find((x) => x.id === tx.originalExpenseId)
    : null;
  const returned = tx.kind === "expense" ? returnedAmount(data, tx.id) : 0;
  const lentLeft = tx.kind === "lent" ? lentRemaining(data, tx.id) : 0;
  const splitLentEntries = lentEntries(data).filter((e) => e.fromSplit && e.txId === tx.id);

  return (
    <Dialog open={!!tx} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{tx.description}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-paper p-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("transactionDetails")}</p>
              <p className="num text-xs text-muted-foreground">{tx.date}</p>
            </div>
            <Amount
              value={signed(tx)}
              className={`text-2xl font-medium ${tx.kind === "income" ? "text-gain" : ""}`}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">{kindLabel(tx.kind, KIND_LABEL[tx.kind])}</Badge>
            {tx.direction && (
              <Badge variant="outline">
                {tx.direction === "credit" ? "Credit (+)" : "Debit (-)"}
              </Badge>
            )}
            {tx.purpose && <Badge variant="outline">{tx.purpose}</Badge>}
            {tx.includeInTotal === false && <Badge variant="outline">{t("excluded")}</Badge>}
            {tx.recurringId && <Badge variant="outline">Recurring</Badge>}
          </div>

          <dl className="grid grid-cols-2 gap-3 rounded-md border border-border p-3">
            <div>
              <dt className="text-xs text-muted-foreground">
                {tx.kind === "transfer" ? t("fromAccount") : t("account")}
              </dt>
              <dd className="font-medium">{acc}</dd>
            </div>
            {toAcc && (
              <div>
                <dt className="text-xs text-muted-foreground">{t("toAccount")}</dt>
                <dd className="font-medium">{toAcc}</dd>
              </div>
            )}
            {tx.borrower && (
              <div>
                <dt className="text-xs text-muted-foreground">
                  {tx.kind === "collection" ? "Collected from" : "Borrower"}
                </dt>
                <dd className="font-medium">{tx.borrower}</dd>
              </div>
            )}
            {debt && (
              <div>
                <dt className="text-xs text-muted-foreground">Linked debt</dt>
                <dd className="font-medium">{debt}</dd>
              </div>
            )}
            {orig && (
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">Linked original expense</dt>
                <dd className="font-medium">
                  {orig.date} · {orig.description} ({money(orig.amount)})
                </dd>
              </div>
            )}
            {tx.kind === "expense" && returned > 0 && (
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">Returned so far</dt>
                <dd className="num font-medium">{money(returned)}</dd>
              </div>
            )}
            {tx.kind === "lent" && (
              <div>
                <dt className="text-xs text-muted-foreground">Pending to collect</dt>
                <dd className={`num font-medium ${lentLeft === 0 ? "text-gain" : ""}`}>
                  {lentLeft > 0 ? money(lentLeft) : "Settled"}
                </dd>
              </div>
            )}
            {tx.comment && (
              <div className="col-span-2">
                <dt className="text-xs text-muted-foreground">{t("comments")}</dt>
                <dd className="whitespace-pre-wrap">{tx.comment}</dd>
              </div>
            )}
          </dl>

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
                  return (
                    <li key={i} className="flex items-start justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-medium">{categoryLabel(data, s)}</p>
                          {s.isLent && (
                            <Badge variant={splitLentRem > 0 ? "secondary" : "outline"}>
                              {splitLentRem > 0 ? `Pending ${money(splitLentRem)}` : "Settled"}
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
                              onClose();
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

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
            {onQuickReturn &&
              canReturn(tx) &&
              (!tx.splits.length || tx.splits.some((s) => !s.isLent)) && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onClose();
                      onQuickReturn(tx, "refund");
                    }}
                  >
                    <Undo2 className="size-4" /> {t("markAsRefund")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onClose();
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
                  onClose();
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
                  onClose();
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
                  onClose();
                  onDelete(tx);
                }}
              >
                <Trash2 className="size-4" /> {t("delete")}
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onClose}>
              {t("close")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
