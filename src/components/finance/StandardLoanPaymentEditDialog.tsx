import { useEffect, useRef, useState } from "react";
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
import { MoneyInput, formatMoneyInput, parseMoneyValue } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import {
  debtRemaining,
  isLongTermDebt,
  money,
  moveToTrash,
  nowTime,
  updateStandardLoanPayment,
  visibleAccounts,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export interface StandardPaymentEditTarget {
  debtId: string;
  txId: string;
}

export function StandardLoanPaymentEditDialog({
  target,
  onClose,
}: {
  target: StandardPaymentEditTarget | null;
  onClose: () => void;
}) {
  const { data } = useFinance();
  const { t } = useT();
  const tx = target ? data.transactions.find((x) => x.id === target.txId) : undefined;
  const debt = target ? data.debts.find((d) => d.id === target.debtId) : undefined;

  return (
    <Dialog
      open={!!(target && tx && debt)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t("editStandardLoanPaymentTitle")}</DialogTitle>
        </DialogHeader>
        {target && tx && debt && (
          <StandardLoanPaymentEditForm
            key={tx.id}
            txId={tx.id}
            debtId={debt.id}
            debtName={debt.name}
            initialAccountId={tx.accountId}
            initialAmount={tx.amount}
            initialDate={tx.date}
            initialTime={tx.time ?? ""}
            initialNote={tx.comment ?? ""}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function StandardLoanPaymentEditForm({
  txId,
  debtId,
  debtName,
  initialAccountId,
  initialAmount,
  initialDate,
  initialTime,
  initialNote,
  onClose,
}: {
  txId: string;
  debtId: string;
  debtName: string;
  initialAccountId: string;
  initialAmount: number;
  initialDate: string;
  initialTime: string;
  initialNote: string;
  onClose: () => void;
}) {
  const { data, update } = useFinance();
  const { t, tf } = useT();
  const ask = useConfirm();
  const amountRef = useRef<HTMLInputElement>(null);

  const [accountId, setAccountId] = useState(initialAccountId);
  const [amount, setAmount] = useState(() => formatMoneyInput(initialAmount));
  const [date, setDate] = useState(initialDate);
  const [time, setTime] = useState(() => initialTime || nowTime());
  const [note, setNote] = useState(initialNote);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      amountRef.current?.focus?.({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const paymentAccounts = visibleAccounts(data).filter(
    (a) => !isLongTermDebt(a) && a.type !== "receivable",
  );
  const parsedAmount = parseMoneyValue(amount);
  const canSave = !!accountId && parsedAmount > 0 && !!date;

  const handleSave = () => {
    if (!canSave) return;
    update((d) =>
      updateStandardLoanPayment(d, {
        txId,
        accountId,
        amount: parsedAmount,
        date,
        time,
        note,
      }),
    );
    toast.success(t("standardLoanPaymentUpdatedToast"));
    onClose();
  };

  const handleDelete = async () => {
    if (
      !(await ask({
        title: tf("deleteNamedTitle", { name: `${debtName} Payment` }),
        description: t("loanTxDeleteSyncDesc"),
      }))
    )
      return;
    update((d) => moveToTrash(d, "transaction", txId));
    toast.success(t("standardLoanPaymentDeletedToast"));
    onClose();
  };

  return (
    <>
      <DialogBody className="space-y-3">
        <p className="text-center text-sm font-medium text-muted-foreground">
          {debtName} · <span className="num text-loss">{money(debtRemaining(data, debtId))}</span>
        </p>
        <div
          className="flex flex-col items-center border-0 bg-transparent p-0 py-1 text-center shadow-none"
          data-testid="std-payment-edit-amount-section"
        >
          <FieldLabel
            htmlFor="std-edit-pay-amount"
            required
            className="justify-center text-xs font-medium uppercase tracking-wider text-muted-foreground"
          >
            {t("payAmountLabel")}
          </FieldLabel>
          <MoneyInput
            ref={amountRef}
            id="std-edit-pay-amount"
            autoFocus
            min="0.01"
            step="0.01"
            value={amount}
            onValueChange={setAmount}
            className="mt-1 h-auto w-full border-0 bg-transparent px-0 py-1 text-center text-4xl font-bold tracking-tight shadow-none ring-0 focus-visible:ring-0 focus-visible:outline-hidden sm:text-5xl"
          />
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="std-edit-pay-account" required>
            {t("payFromAccountLabel")}
          </FieldLabel>
          <NativeSelect
            id="std-edit-pay-account"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            <option value="">{t("selectAccountOpt")}</option>
            {(accountId && !paymentAccounts.some((a) => a.id === accountId)
              ? [...paymentAccounts, ...data.accounts.filter((a) => a.id === accountId)]
              : paymentAccounts
            ).map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-row flex-wrap items-end gap-3.5">
          <div className="min-w-0 max-w-full space-y-1.5">
            <FieldLabel htmlFor="std-edit-pay-date" required>
              {t("date")}
            </FieldLabel>
            <Input
              id="std-edit-pay-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
            />
          </div>
          <div className="min-w-0 max-w-full space-y-1.5">
            <Label htmlFor="std-edit-pay-time">{t("time")}</Label>
            <Input
              id="std-edit-pay-time"
              type="time"
              step={60}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="std-edit-pay-note">{t("comments")}</Label>
          <Input
            id="std-edit-pay-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("optionalNotePlaceholder")}
          />
        </div>
      </DialogBody>
      <DialogFooter className="justify-between">
        <Button type="button" variant="destructive" onClick={() => void handleDelete()}>
          {t("delete")}
        </Button>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="button" onClick={handleSave} disabled={!canSave}>
            {t("save")}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
