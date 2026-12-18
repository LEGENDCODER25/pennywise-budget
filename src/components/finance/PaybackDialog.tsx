import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  money,
  nowTime,
  payableOwed,
  uid,
  validatePayback,
  visibleAccounts,
  type Account,
} from "@/lib/finance";
import { borrowingTransactions } from "@/lib/transaction-links";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { MoneyInput, formatMoneyInput } from "./MoneyInput";
import { NativeSelect } from "./NativeSelect";
import { FieldLabel } from "./RequiredLabel";

export function PaybackDialog({
  payable,
  onClose,
}: {
  payable: Account | null;
  onClose: () => void;
}) {
  const { t } = useT();
  return (
    <Dialog open={!!payable} onOpenChange={(o) => !o && onClose()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t("recordPayback")}</DialogTitle>
        </DialogHeader>
        {payable && <PaybackForm key={payable.id} payable={payable} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function PaybackForm({ payable, onClose }: { payable: Account; onClose: () => void }) {
  const { data, update } = useFinance();
  const { t, translateErr } = useT();
  const owed = payableOwed(data, payable.id);
  const sources = visibleAccounts(data).filter((a) => a.id !== payable.id && a.type !== "payable");
  const borrows = borrowingTransactions(data, payable.id);
  const [originalId, setOriginalId] = useState(borrows.length === 1 ? (borrows[0]?.id ?? "") : "");
  const [from, setFrom] = useState(sources[0]?.id ?? "");
  const [date, setDate] = useState(today());
  const [time, setTime] = useState(nowTime());
  const [amount, setAmount] = useState(formatMoneyInput(owed));
  const [comment, setComment] = useState("");
  const error = !date
    ? "Choose a date."
    : borrows.length > 0 && !originalId
      ? "Choose the original borrowing."
      : validatePayback(data, payable.id, from, Number(amount));
  return (
    <>
      <DialogBody className="space-y-4">
        <p className="font-medium">
          {payable.lender || payable.name} · <span className="num">{money(owed)}</span>{" "}
          {t("owedWord")}
        </p>
        {borrows.length > 0 ? (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="payback-original" required>
              {t("originalBorrowing")}
            </FieldLabel>
            <NativeSelect
              id="payback-original"
              value={originalId}
              onChange={(event) => setOriginalId(event.target.value)}
            >
              <option value="">{t("chooseBorrowing")}</option>
              {borrows.map((tx) => (
                <option key={tx.id} value={tx.id}>
                  {tx.date} · {tx.description} · {money(tx.amount)}
                </option>
              ))}
            </NativeSelect>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{t("paybackOpeningNotice")}</p>
        )}
        <div className="flex flex-row flex-wrap items-end gap-3.5">
          <div className="min-w-0 max-w-full space-y-1.5">
            <FieldLabel htmlFor="payback-date" required>
              {t("date")}
            </FieldLabel>
            <Input
              id="payback-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
            />
          </div>
          <div className="min-w-0 max-w-full space-y-1.5">
            <Label htmlFor="payback-time">{t("time")}</Label>
            <Input
              id="payback-time"
              type="time"
              step={60}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="payback-amount" required>
            {t("amount")}
          </FieldLabel>
          <MoneyInput id="payback-amount" min="0.01" value={amount} onValueChange={setAmount} />
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="payback-from" required>
            {t("paidFromAccountLower")}
          </FieldLabel>
          <NativeSelect id="payback-from" value={from} onChange={(e) => setFrom(e.target.value)}>
            <option value="">{t("chooseAccountOpt")}</option>
            {sources.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="payback-comment">{t("comments")}</Label>
          <Input
            id="payback-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t("optionalNotePlaceholder")}
          />
        </div>
        {error && <p className="text-sm text-loss">{translateErr(error)}</p>}
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button
          disabled={!!error}
          onClick={() => {
            if (error) return;
            update((d) => ({
              ...d,
              transactions: [
                ...d.transactions,
                {
                  id: uid(),
                  accountId: from,
                  toAccountId: payable.id,
                  date,
                  ...(time ? { time } : {}),
                  description: `Payback — ${payable.lender || payable.name}`,
                  kind: "transfer",
                  amount: Math.round(Number(amount) * 100) / 100,
                  splits: [],
                  tags: [],
                  includeInTotal: true,
                  createdAt: new Date().toISOString(),
                  ...(originalId ? { originalTransactionId: originalId } : {}),
                  ...(comment.trim() ? { comment: comment.trim() } : {}),
                },
              ],
            }));
            toast.success(t("paybackRecorded"));
            onClose();
          }}
        >
          {t("recordPayback")}
        </Button>
      </DialogFooter>
    </>
  );
}
