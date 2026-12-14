import { useState } from "react";
import { Percent } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import {
  calculateImpliedAnnualRate,
  cents,
  cropLimitSanctionedLimit,
  cropLimitTimeframe,
  isLongTermDebt,
  money,
  updateCropLimitPayment,
  visibleAccounts,
  type CropLimit,
  type CropLimitPayment,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export interface CropLimitPaymentEditTarget {
  limitId: string;
  paymentId: string;
}

export function CropLimitPaymentEditDialog({
  target,
  onClose,
}: {
  target: CropLimitPaymentEditTarget | null;
  onClose: () => void;
}) {
  const { data } = useFinance();
  const limit = target ? (data.cropLimits ?? []).find((c) => c.id === target.limitId) : undefined;
  const payment =
    limit && target ? limit.payments.find((p) => p.id === target.paymentId) : undefined;

  return (
    <Dialog
      open={!!target && !!limit && !!payment}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="block max-h-[85vh] supports-[height:100dvh]:max-h-[85dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto overscroll-contain p-0">
        <DialogHeader className="border-b border-border px-5 py-4 pr-12 text-left">
          <DialogTitle>
            {payment?.type === "settle"
              ? "Edit Loan Settlement Payment"
              : "Edit Loan Interest Payment"}
          </DialogTitle>
        </DialogHeader>
        {limit && payment && (
          <CropLimitPaymentEditForm
            key={`${limit.id}-${payment.id}`}
            limit={limit}
            payment={payment}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CropLimitPaymentEditForm({
  limit,
  payment,
  onClose,
}: {
  limit: CropLimit;
  payment: CropLimitPayment;
  onClose: () => void;
}) {
  const { data, update } = useFinance();
  const { t } = useT();

  const paymentAccounts = visibleAccounts(data).filter(
    (a) => !isLongTermDebt(a) && a.type !== "receivable",
  );
  const existingLinked = payment.accountId
    ? data.accounts.find((a) => a.id === payment.accountId)
    : undefined;
  const selectableAccounts =
    existingLinked && !paymentAccounts.some((a) => a.id === existingLinked.id)
      ? [existingLinked, ...paymentAccounts]
      : paymentAccounts;

  const sanctioned = cropLimitSanctionedLimit(limit);
  const currentCycle = limit.cycleNumber ?? 1;
  const paymentCycle = payment.cycleNumber ?? currentCycle;
  const otherSettledCents = limit.payments
    .filter(
      (p) =>
        p.id !== payment.id &&
        p.type === "settle" &&
        (p.cycleNumber ?? currentCycle) === paymentCycle,
    )
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const maxAllowedPrincipalCents = Math.max(0, cents(sanctioned) - otherSettledCents);
  const maxAllowedPrincipal = maxAllowedPrincipalCents / 100;

  const linkedTx =
    (payment.transactionId
      ? data.transactions.find((tx) => tx.id === payment.transactionId)
      : undefined) ?? data.transactions.find((tx) => tx.cropLimitPaymentId === payment.id);

  const [paymentDate, setPaymentDate] = useState(payment.date);
  const [paymentTime, setPaymentTime] = useState(payment.time ?? linkedTx?.time ?? "");
  const [accountId, setAccountId] = useState(
    existingLinked ? existingLinked.id : (linkedTx?.accountId ?? ""),
  );
  const [principalAmount, setPrincipalAmount] = useState(
    payment.type === "settle" ? formatMoneyInput(payment.principalPaid) : "0.00",
  );
  const [interestAmount, setInterestAmount] = useState(formatMoneyInput(payment.interestPaid));
  const [timeframeMode, setTimeframeMode] = useState<"auto" | "6" | "12">("auto");
  const [note, setNote] = useState(payment.note ?? "");

  const parsedPrincipal = Math.round((Number(principalAmount) || 0) * 100) / 100;
  const parsedInterest = Math.round((Number(interestAmount) || 0) * 100) / 100;
  const parsedPrincipalCents = cents(parsedPrincipal);

  const fallbackMonths = payment.type === "interest_only" ? 6 : limit.cycleMonths;
  const overrideMonths = timeframeMode === "auto" ? undefined : Number(timeframeMode);
  const tf = cropLimitTimeframe(payment.previousInterestStartDate, paymentDate, fallbackMonths);

  const rateBasePrincipal =
    payment.type === "interest_only"
      ? limit.principalLimit > 0
        ? limit.principalLimit
        : sanctioned
      : Math.max(parsedPrincipal, maxAllowedPrincipal);

  const impliedRate = calculateImpliedAnnualRate({
    principalLimit: rateBasePrincipal,
    interestAmount: parsedInterest,
    startDate: payment.previousInterestStartDate,
    endDate: paymentDate,
    fallbackMonths,
    ...(overrideMonths ? { overrideMonths } : {}),
  });

  const principalValid =
    payment.type === "interest_only" ||
    (parsedPrincipalCents > 0 && parsedPrincipalCents <= maxAllowedPrincipalCents);
  const interestValid = payment.type === "interest_only" ? parsedInterest > 0 : parsedInterest >= 0;
  const accountValid = !!accountId && data.accounts.some((a) => a.id === accountId);

  const totalEditedPaid =
    payment.type === "settle"
      ? (parsedPrincipalCents + cents(Math.max(0, parsedInterest))) / 100
      : Math.max(0, parsedInterest);
  const nextRemainingAfterEdit =
    payment.type === "settle"
      ? Math.max(0, maxAllowedPrincipalCents - parsedPrincipalCents) / 100
      : limit.principalLimit;

  const canSave = !!paymentDate && principalValid && interestValid && accountValid;

  const handleSave = () => {
    if (!canSave) return;
    update((d) =>
      updateCropLimitPayment(d, {
        limitId: limit.id,
        paymentId: payment.id,
        date: paymentDate,
        ...(paymentTime ? { time: paymentTime } : {}),
        ...(payment.type === "settle" ? { principalPaid: parsedPrincipal } : {}),
        interestPaid: Math.max(0, parsedInterest),
        accountId,
        ...(overrideMonths ? { overrideMonths } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    );
    toast.success("Loan transaction updated — balances recalculated");
    onClose();
  };

  return (
    <div>
      <div data-testid="crop-edit-modal-scroll-body" className="space-y-4 px-5 py-4">
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{limit.name}</span>
            <span className="num font-semibold">
              {payment.type === "settle"
                ? `Max settle: ${money(maxAllowedPrincipal)}`
                : money(sanctioned)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {payment.type === "settle" ? "Crop Limit Settlement" : "Crop Limit Interest"} · Cycle #
            {paymentCycle} · Previous interest start{" "}
            <span className="num">{payment.previousInterestStartDate}</span>
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="crop-edit-date" required>
              Payment Date
            </FieldLabel>
            <Input
              id="crop-edit-date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="crop-edit-time">Payment Time</Label>
            <Input
              id="crop-edit-time"
              type="time"
              className="num"
              value={paymentTime}
              onChange={(e) => setPaymentTime(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="crop-edit-tf">Timeframe Basis</Label>
            <NativeSelect
              id="crop-edit-tf"
              value={timeframeMode}
              onChange={(e) => setTimeframeMode(e.target.value as "auto" | "6" | "12")}
            >
              <option value="auto">
                Auto (
                {tf.days > 0 ? `${tf.days} days / ${tf.months} mo` : `${fallbackMonths} mo cycle`})
              </option>
              <option value="6">6 Months</option>
              <option value="12">12 Months</option>
            </NativeSelect>
          </div>
        </div>

        {payment.type === "settle" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="crop-edit-principal" required>
                Settle Principal Amount
              </FieldLabel>
              <MoneyInput
                id="crop-edit-principal"
                min="0.01"
                max={formatMoneyInput(maxAllowedPrincipal)}
                value={principalAmount}
                onValueChange={setPrincipalAmount}
              />
              {!principalValid && (
                <p className="text-xs text-loss">
                  Enter an amount between {money(0.01)} and {money(maxAllowedPrincipal)}.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="crop-edit-interest">Interest Amount</Label>
              <MoneyInput
                id="crop-edit-interest"
                min="0"
                value={interestAmount}
                onValueChange={setInterestAmount}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="crop-edit-interest" required>
              Interest Payment Amount
            </FieldLabel>
            <MoneyInput
              id="crop-edit-interest"
              min="0.01"
              value={interestAmount}
              onValueChange={setInterestAmount}
            />
            {!interestValid && (
              <p className="text-xs text-loss">Enter an interest amount greater than zero.</p>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <FieldLabel htmlFor="crop-edit-account" required>
            Pay From Account
          </FieldLabel>
          <NativeSelect
            id="crop-edit-account"
            required
            aria-required="true"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            <option value="">Select account…</option>
            {selectableAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </NativeSelect>
          {!accountValid && (
            <p className="text-xs text-loss">Choose the account used for this payment.</p>
          )}
        </div>

        <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Percent className="size-3.5 text-primary" />
              Implied Annual Interest Rate
            </span>
            <span className="num text-base font-semibold text-primary">
              {impliedRate !== null ? `${impliedRate.toFixed(2)}% p.a.` : "—"}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Updated total: <span className="num font-medium">{money(totalEditedPaid)}</span>
            {payment.type === "settle" && (
              <>
                {" "}
                · Remaining principal:{" "}
                <span className="num font-medium">{money(nextRemainingAfterEdit)}</span>
              </>
            )}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="crop-edit-note">Note (optional)</Label>
          <Input
            id="crop-edit-note"
            placeholder="Receipt ref, bank transfer, or cycle note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      <div
        data-testid="crop-edit-modal-footer"
        className="sticky bottom-0 z-10 border-t border-border bg-background/95 px-5 py-3.5 backdrop-blur"
      >
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="button" disabled={!canSave} onClick={handleSave}>
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
