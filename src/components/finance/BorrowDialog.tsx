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
import { NativeSelect } from "./NativeSelect";
import { MoneyInput, parseMoneyValue } from "./MoneyInput";
import { PersonAccountSelect } from "./PersonAccountSelect";
import { FieldLabel } from "./RequiredLabel";
import { today, useFinance } from "@/lib/finance-store";
import {
  isLongTermDebt,
  nowTime,
  personAccountOptions,
  uid,
  visibleAccounts,
  type Account,
} from "@/lib/finance";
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
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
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
  const { t, translateErr } = useT();
  const amountRef = useRef<HTMLInputElement>(null);
  const payables = data.accounts.filter((a) => a.type === "payable");
  const liquidAccounts = visibleAccounts(data).filter((a) => !isLongTermDebt(a));
  const options = personAccountOptions(data);
  const firstOpt = options[0];
  const [personKey, setPersonKey] = useState(firstOpt?.key ?? "");
  const [personId, setPersonId] = useState(firstOpt?.personId ?? "");
  const [lenderName, setLenderName] = useState(firstOpt?.name ?? "");
  const [toAccountId, setToAccountId] = useState(liquidAccounts[0]?.id ?? "");
  const [date, setDate] = useState(today());
  const [time, setTime] = useState(nowTime());
  const [amount, setAmount] = useState("0");
  const [comment, setComment] = useState("");

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      amountRef.current?.focus?.({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const numAmount = parseMoneyValue(amount);
  const error = !date
    ? "Choose a date."
    : !lenderName.trim()
      ? "Choose or create a person account."
      : !toAccountId
        ? "Choose the receiving account."
        : !Number.isFinite(numAmount) || numAmount <= 0
          ? "Enter an amount greater than zero."
          : null;

  const save = () => {
    if (error) return;
    const cleanName = lenderName.trim();
    const existingPayable = payables.find(
      (p) =>
        (personId && p.personId === personId) ||
        (p.lender || p.name).trim().toLowerCase() === cleanName.toLowerCase(),
    );
    const targetPayableId = existingPayable?.id ?? uid();
    const newPayable: Account | null = existingPayable
      ? null
      : {
          id: targetPayableId,
          name: `${cleanName} Loan`,
          type: "payable",
          openingBalance: 0,
          lender: cleanName,
          ...(personId ? { personId } : {}),
          includeInTotal: true,
          source: "custom",
        };

    update((d) => ({
      ...d,
      accounts: newPayable
        ? [...d.accounts, newPayable]
        : personId && existingPayable && !existingPayable.personId
          ? d.accounts.map((a) => (a.id === existingPayable.id ? { ...a, personId } : a))
          : d.accounts,
      transactions: [
        ...d.transactions,
        {
          id: uid(),
          accountId: targetPayableId,
          toAccountId,
          date,
          ...(time ? { time } : {}),
          description: `Borrowed — ${cleanName}`,
          kind: "transfer",
          amount: numAmount,
          splits: [],
          tags: [],
          includeInTotal: true,
          createdAt: new Date().toISOString(),
          ...(comment.trim() ? { comment: comment.trim() } : {}),
        },
      ],
    }));
    toast.success(t("borrowedRecorded"));
    onDone();
  };

  return (
    <>
      <DialogBody className="space-y-4">
        <div
          className="flex flex-col items-center border-0 bg-transparent p-0 py-1 text-center shadow-none"
          data-testid="borrow-amount-section"
        >
          <FieldLabel
            htmlFor="borrow-amount"
            required
            className="justify-center text-xs font-medium uppercase tracking-wider text-muted-foreground"
          >
            {t("amount")}
          </FieldLabel>
          <MoneyInput
            ref={amountRef}
            id="borrow-amount"
            autoFocus
            min="0"
            step="0.01"
            value={amount}
            onValueChange={setAmount}
            className="mt-1 h-auto w-full border-0 bg-transparent px-0 py-1 text-center text-4xl font-bold tracking-tight shadow-none ring-0 focus-visible:ring-0 focus-visible:outline-hidden sm:text-5xl"
          />
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="borrow-person" required>
            {t("personAccount")}
          </FieldLabel>
          <PersonAccountSelect
            id="borrow-person"
            value={personKey}
            onChange={(sel) => {
              setPersonKey(sel.key);
              setPersonId(sel.personId ?? "");
              setLenderName(sel.name);
            }}
            placeholder={t("choosePersonPlaceholder")}
          />
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="borrow-to" required>
            {t("depositIntoAccount")}
          </FieldLabel>
          <NativeSelect
            id="borrow-to"
            value={toAccountId}
            onChange={(e) => setToAccountId(e.target.value)}
          >
            <option value="">{t("chooseAccountOpt")}</option>
            {liquidAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-row flex-wrap items-end gap-3.5">
          <div className="min-w-0 max-w-full space-y-1.5">
            <FieldLabel htmlFor="borrow-date" required>
              {t("date")}
            </FieldLabel>
            <Input
              id="borrow-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
            />
          </div>
          <div className="min-w-0 max-w-full space-y-1.5">
            <Label htmlFor="borrow-time">{t("time")}</Label>
            <Input
              id="borrow-time"
              type="time"
              step={60}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="borrow-comment">{t("comments")}</FieldLabel>
          <Input
            id="borrow-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t("optionalNotePlaceholder")}
          />
        </div>
        {error && <p className="text-sm text-loss">{translateErr(error)}</p>}
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {t("cancel")}
        </Button>
        <Button onClick={save} disabled={!!error}>
          {t("borrowMoney")}
        </Button>
      </DialogFooter>
    </>
  );
}
