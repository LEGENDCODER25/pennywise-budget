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
  canReturn,
  categoryLabel,
  cents,
  money,
  nowTime,
  returnOneSplit,
  returnSplits,
  returnedAmount,
  returnedOnSplit,
  uid,
  validateReturn,
  type Transaction,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { MoneyInput, formatMoneyInput } from "./MoneyInput";
import { NativeSelect } from "./NativeSelect";
import { FieldLabel } from "./RequiredLabel";

export type QuickReturn = { expense: Transaction; kind: "refund" | "reimbursement" };

export function QuickReturnDialog({
  value,
  onClose,
}: {
  value: QuickReturn | null;
  onClose: () => void;
}) {
  const { t } = useT();
  return (
    <Dialog open={!!value} onOpenChange={(o) => !o && onClose()}>
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>
            {value?.kind === "refund" ? t("markAsRefund") : t("recordReimbursement")}
          </DialogTitle>
        </DialogHeader>
        {value && <Form key={value.expense.id + value.kind} {...value} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function Form({ expense, kind, onClose }: QuickReturn & { onClose: () => void }) {
  const { data, update } = useFinance();
  const { t, tf, translateErr } = useT();
  const returnableSplits = expense.splits
    .map((s, idx) => ({ s, idx }))
    .filter(({ s }) => !s.isLent);
  const isSplit = expense.splits.length > 1 && returnableSplits.length > 0;
  const splitRemainingList = expense.splits.map((s, i) =>
    s.isLent ? 0 : Math.max(0, cents(s.amount) - cents(returnedOnSplit(data, expense, i))) / 100,
  );
  const firstOpenIdx =
    returnableSplits.find(({ idx }) => (splitRemainingList[idx] ?? 0) > 0)?.idx ??
    returnableSplits[0]?.idx ??
    0;
  const [splitIndex, setSplitIndex] = useState(firstOpenIdx);

  const nonLentTotalCents = expense.splits.length
    ? returnableSplits.reduce((sum, { s }) => sum + cents(s.amount), 0)
    : cents(expense.amount);
  const leftTotal = Math.max(
    0,
    (nonLentTotalCents - cents(returnedAmount(data, expense.id))) / 100,
  );
  const initialAmount = isSplit ? (splitRemainingList[splitIndex] ?? 0) : leftTotal;
  const [amount, setAmount] = useState(formatMoneyInput(initialAmount));
  const [date, setDate] = useState(today());
  const [time, setTime] = useState(nowTime());
  const [comment, setComment] = useState("");

  const blocked = !canReturn(expense) || nonLentTotalCents <= 0;
  const error = blocked
    ? t("creditNoReturn")
    : !date
      ? "Choose a date."
      : validateReturn(data, expense, Number(amount), isSplit ? splitIndex : undefined);

  return (
    <>
      <DialogBody className="space-y-4">
        <p className="text-sm text-muted-foreground">
          {expense.description} · <span className="num">{money(expense.amount)}</span> ·{" "}
          {tf("leftToReturn", { amount: money(leftTotal) })}
        </p>
        {isSplit && (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="return-split" required>
              {t("selectSplitReturn")}
            </FieldLabel>
            <NativeSelect
              id="return-split"
              value={String(splitIndex)}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setSplitIndex(idx);
                setAmount(formatMoneyInput(splitRemainingList[idx] ?? 0));
              }}
            >
              {returnableSplits.map(({ s, idx }) => (
                <option key={`${s.categoryId}-${s.subcategoryId ?? ""}-${idx}`} value={idx}>
                  {categoryLabel(data, s)} · {money(s.amount)} (
                  {money(splitRemainingList[idx] ?? 0)} {t("leftSuffix")})
                </option>
              ))}
            </NativeSelect>
          </div>
        )}
        <div className="space-y-1.5">
          <FieldLabel htmlFor="return-amount" required>
            {t("returnedAmountLabel")}
          </FieldLabel>
          <MoneyInput id="return-amount" min="0.01" value={amount} onValueChange={setAmount} />
        </div>
        <div className="flex flex-row flex-wrap items-end gap-3.5">
          <div className="min-w-0 max-w-full space-y-1.5">
            <FieldLabel htmlFor="return-date" required>
              {t("date")}
            </FieldLabel>
            <Input
              id="return-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
            />
          </div>
          <div className="min-w-0 max-w-full space-y-1.5">
            <Label htmlFor="return-time">{t("time")}</Label>
            <Input
              id="return-time"
              type="time"
              step={60}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="return-comment">{t("comments")}</Label>
          <Input
            id="return-comment"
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
            const amt = Math.round(Number(amount) * 100) / 100;
            const splits = isSplit
              ? returnOneSplit(expense, splitIndex, amt)
              : returnSplits(expense, amt);
            update((d) => ({
              ...d,
              transactions: [
                ...d.transactions,
                {
                  id: uid(),
                  accountId: expense.accountId,
                  date,
                  ...(time ? { time } : {}),
                  description: `${kind === "refund" ? "Refund" : "Reimbursement"} — ${expense.description}`,
                  kind,
                  amount: amt,
                  splits,
                  tags: expense.tags,
                  originalExpenseId: expense.id,
                  includeInTotal: expense.includeInTotal !== false,
                  createdAt: new Date().toISOString(),
                  ...(comment.trim() ? { comment: comment.trim() } : {}),
                },
              ],
            }));
            toast.success(kind === "refund" ? t("refundRecorded") : t("reimbursementRecorded"));
            onClose();
          }}
        >
          {t("save")}
        </Button>
      </DialogFooter>
    </>
  );
}
