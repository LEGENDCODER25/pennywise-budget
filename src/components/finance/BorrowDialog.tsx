import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "./NativeSelect";
import { MoneyInput } from "./MoneyInput";
import { FieldLabel } from "./RequiredLabel";
import { today, useFinance } from "@/lib/finance-store";
import { isLongTermDebt, uid, type Account } from "@/lib/finance";
import { useT } from "@/lib/i18n";

export function BorrowDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t } = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("borrowMoney")}</DialogTitle>
        </DialogHeader>
        {open && <BorrowForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function BorrowForm({ onDone }: { onDone: () => void }) {
  const { data, update } = useFinance();
  const { t } = useT();
  const payables = data.accounts.filter((a) => a.type === "payable");
  const liquidAccounts = data.accounts.filter((a) => !isLongTermDebt(a));
  const [payableId, setPayableId] = useState(payables[0]?.id ?? "__new__");
  const [lender, setLender] = useState("");
  const [toAccountId, setToAccountId] = useState(liquidAccounts[0]?.id ?? "");
  const [date, setDate] = useState(today());
  const [amount, setAmount] = useState("0.00");
  const [comment, setComment] = useState("");

  const creatingNew = payableId === "__new__" || payables.length === 0;
  const numAmount = Number(amount);
  const error = !date
    ? "Choose a date."
    : creatingNew && !lender.trim()
      ? "Enter who lent the money."
      : !toAccountId
        ? "Choose the receiving account."
        : !Number.isFinite(numAmount) || numAmount <= 0
          ? "Enter an amount greater than zero."
          : null;

  const save = () => {
    if (error) return;
    const targetPayableId = creatingNew ? uid() : payableId;
    const lenderName = creatingNew
      ? lender.trim()
      : (payables.find((p) => p.id === payableId)?.lender ??
        payables.find((p) => p.id === payableId)?.name ??
        "Loan");
    const newPayable: Account | null = creatingNew
      ? {
          id: targetPayableId,
          name: `${lenderName} Loan`,
          type: "payable",
          openingBalance: 0,
          lender: lenderName,
          includeInTotal: true,
        }
      : null;

    update((d) => ({
      ...d,
      accounts: newPayable ? [...d.accounts, newPayable] : d.accounts,
      transactions: [
        ...d.transactions,
        {
          id: uid(),
          accountId: targetPayableId,
          toAccountId,
          date,
          description: `Borrowed — ${lenderName}`,
          kind: "transfer",
          amount: Math.round(numAmount * 100) / 100,
          splits: [],
          tags: [],
          includeInTotal: true,
          ...(comment.trim() ? { comment: comment.trim() } : {}),
        },
      ],
    }));
    toast.success("Borrowed funds recorded");
    onDone();
  };

  return (
    <div className="space-y-4">
      {payables.length > 0 && (
        <div className="space-y-1.5">
          <FieldLabel htmlFor="borrow-payable" required>
            {t("borrowedFrom")}
          </FieldLabel>
          <NativeSelect
            id="borrow-payable"
            value={payableId}
            onChange={(e) => setPayableId(e.target.value)}
          >
            {payables.map((p) => (
              <option key={p.id} value={p.id}>
                {p.lender || p.name}
              </option>
            ))}
            <option value="__new__">+ New lender…</option>
          </NativeSelect>
        </div>
      )}
      {creatingNew && (
        <div className="space-y-1.5">
          <FieldLabel htmlFor="borrow-lender" required>
            {t("borrowedFrom")}
          </FieldLabel>
          <Input
            id="borrow-lender"
            value={lender}
            onChange={(e) => setLender(e.target.value)}
            placeholder="e.g. Mom, Alex"
          />
        </div>
      )}
      <div className="space-y-1.5">
        <FieldLabel htmlFor="borrow-to" required>
          {t("depositIntoAccount")}
        </FieldLabel>
        <NativeSelect
          id="borrow-to"
          value={toAccountId}
          onChange={(e) => setToAccountId(e.target.value)}
        >
          <option value="">Choose account</option>
          {liquidAccounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <FieldLabel htmlFor="borrow-date" required>
            {t("date")}
          </FieldLabel>
          <Input
            id="borrow-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="borrow-amount" required>
            {t("amount")}
          </FieldLabel>
          <MoneyInput id="borrow-amount" value={amount} onValueChange={setAmount} />
        </div>
      </div>
      <div className="space-y-1.5">
        <FieldLabel htmlFor="borrow-comment">{t("comments")}</FieldLabel>
        <Input
          id="borrow-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional note"
        />
      </div>
      {error && <p className="text-sm text-loss">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          {t("cancel")}
        </Button>
        <Button onClick={save} disabled={!!error}>
          {t("borrowMoney")}
        </Button>
      </div>
    </div>
  );
}
