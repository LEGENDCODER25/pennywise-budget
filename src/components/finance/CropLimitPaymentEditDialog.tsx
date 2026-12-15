import { useEffect, useRef, useState } from "react";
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
  cropLimitCycleOpeningUsedCents,
  cropLimitSanctionedLimit,
  cropLimitTimeframe,
  cropLimitUsedPrincipal,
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
            {payment?.type === "transfer"
              ? "Edit Crop Limit Transfer"
              : payment?.type === "settle"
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
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const container = formRef.current;
      if (!container) return;
      container.scrollIntoView?.({ behavior: "smooth", block: "center" });
      const firstInput = container.querySelector<HTMLElement>(
        "input:not([disabled]):not([type='hidden']), select:not([disabled])",
      );
      firstInput?.focus?.({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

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
  const sanctionedCents = cents(sanctioned);
  const currentCycle = limit.cycleNumber ?? 1;
  const paymentCycle = payment.cycleNumber ?? currentCycle;
  const openingUsedCents = cropLimitCycleOpeningUsedCents(limit);

  const otherTransfersCents = limit.payments
    .filter(
      (p) =>
        p.id !== payment.id &&
        p.type === "transfer" &&
        (p.cycleNumber ?? currentCycle) === paymentCycle,
    )
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const otherSettledCents = limit.payments
    .filter(
      (p) =>
        p.id !== payment.id &&
        p.type === "settle" &&
        (p.cycleNumber ?? currentCycle) === paymentCycle,
    )
    .reduce((s, p) => s + cents(p.principalPaid), 0);

  const minTransferCents = Math.max(1, otherSettledCents - openingUsedCents - otherTransfersCents);
  const maxTransferCents = Math.max(
    0,
    sanctionedCents - (openingUsedCents + otherTransfersCents - otherSettledCents),
  );
  const maxAllowedPrincipalCents = Math.max(
    0,
    openingUsedCents + otherTransfersCents - otherSettledCents,
  );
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
    payment.type === "settle" || payment.type === "transfer"
      ? formatMoneyInput(payment.principalPaid)
      : "0.00",
  );
  const [interestAmount, setInterestAmount] = useState(formatMoneyInput(payment.interestPaid));
  const [timeframeMode, setTimeframeMode] = useState<"auto" | "6" | "12">("auto");
  const [note, setNote] = useState(payment.note ?? "");

  const parsedPrincipal = Math.round((Number(principalAmount) || 0) * 100) / 100;
  const parsedInterest = Math.round((Number(interestAmount) || 0) * 100) / 100;
  const parsedPrincipalCents = cents(parsedPrincipal);

  const fallbackMonths = payment.type === "interest_only" ? 6 : limit.cycleMonths;
  const overrideMonths = timeframeMode === "auto" ? undefined : Number(timeframeMode);
  const tf =
    payment.type === "transfer"
      ? { days: 0, months: 0 }
      : cropLimitTimeframe(payment.previousInterestStartDate, paymentDate, fallbackMonths);

  const usedPrincipalNow = cropLimitUsedPrincipal(limit);
  const rateBasePrincipal =
    payment.type === "interest_only"
      ? usedPrincipalNow > 0
        ? usedPrincipalNow
        : sanctioned
      : Math.max(parsedPrincipal, maxAllowedPrincipal);

  const impliedRate =
    payment.type === "transfer"
      ? null
      : calculateImpliedAnnualRate({
          principalLimit: rateBasePrincipal,
          interestAmount: parsedInterest,
          startDate: payment.previousInterestStartDate,
          endDate: paymentDate,
          fallbackMonths,
          ...(overrideMonths ? { overrideMonths } : {}),
        });

  const transferValid =
    payment.type !== "transfer" ||
    (parsedPrincipalCents > 0 &&
      parsedPrincipalCents >= minTransferCents &&
      parsedPrincipalCents <= maxTransferCents);
  const principalValid =
    payment.type !== "settle" ||
    (parsedPrincipalCents > 0 && parsedPrincipalCents <= maxAllowedPrincipalCents);
  const interestValid =
    payment.type === "transfer"
      ? true
      : payment.type === "interest_only"
        ? parsedInterest > 0
        : parsedInterest >= 0;
  const accountValid = !!accountId && data.accounts.some((a) => a.id === accountId);

  const totalEditedPaid =
    payment.type === "transfer"
      ? parsedPrincipal
      : payment.type === "settle"
        ? (parsedPrincipalCents + cents(Math.max(0, parsedInterest))) / 100
        : Math.max(0, parsedInterest);

  const nextUsedAfterTransferEdit =
    Math.min(
      sanctionedCents,
      Math.max(
        0,
        openingUsedCents + otherTransfersCents + parsedPrincipalCents - otherSettledCents,
      ),
    ) / 100;
  const nextRemainingAfterEdit =
    payment.type === "settle"
      ? Math.max(0, maxAllowedPrincipalCents - parsedPrincipalCents) / 100
      : usedPrincipalNow;

  const canSave = !!paymentDate && transferValid && principalValid && interestValid && accountValid;

  const handleSave = () => {
    if (!canSave) return;
    update((d) =>
      updateCropLimitPayment(d, {
        limitId: limit.id,
        paymentId: payment.id,
        date: paymentDate,
        ...(paymentTime ? { time: paymentTime } : {}),
        ...(payment.type === "settle" || payment.type === "transfer"
          ? { principalPaid: parsedPrincipal }
          : {}),
        interestPaid: payment.type === "transfer" ? 0 : Math.max(0, parsedInterest),
        accountId,
        ...(overrideMonths ? { overrideMonths } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    );
    toast.success(
      payment.type === "transfer"
        ? "Crop limit transfer updated — balances recalculated"
        : "Loan transaction updated — balances recalculated",
    );
    onClose();
  };

  return (
    <div ref={formRef}>
      <div data-testid="crop-edit-modal-scroll-body" className="space-y-4 px-5 py-4">
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{limit.name}</span>
            <span className="num font-semibold">
              {payment.type === "transfer"
                ? `Max transfer: ${money(maxTransferCents / 100)}`
                : payment.type === "settle"
                  ? `Max settle: ${money(maxAllowedPrincipal)}`
                  : money(sanctioned)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {payment.type === "transfer"
              ? "Crop Limit Transfer"
              : payment.type === "settle"
                ? "Crop Limit Settlement"
                : "Crop Limit Interest"}{" "}
            · Cycle #{paymentCycle}
            {payment.type !== "transfer" && (
              <>
                {" "}
                · Previous interest start{" "}
                <span className="num">{payment.previousInterestStartDate}</span>
              </>
            )}
          </p>
        </div>

        <div
          className={`grid gap-3 ${payment.type === "transfer" ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}
        >
          <div className="space-y-1.5">
            <FieldLabel htmlFor="crop-edit-date" required>
              {payment.type === "transfer" ? "Transfer Date" : "Payment Date"}
            </FieldLabel>
            <Input
              id="crop-edit-date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="crop-edit-time">
              {payment.type === "transfer" ? "Transfer Time" : "Payment Time"}
            </Label>
            <Input
              id="crop-edit-time"
              type="time"
              className="num"
              value={paymentTime}
              onChange={(e) => setPaymentTime(e.target.value)}
            />
          </div>
          {payment.type !== "transfer" && (
            <div className="space-y-1.5">
              <Label htmlFor="crop-edit-tf">Timeframe Basis</Label>
              <NativeSelect
                id="crop-edit-tf"
                value={timeframeMode}
                onChange={(e) => setTimeframeMode(e.target.value as "auto" | "6" | "12")}
              >
                <option value="auto">
                  Auto (
                  {tf.days > 0 ? `${tf.days} days / ${tf.months} mo` : `${fallbackMonths} mo cycle`}
                  )
                </option>
                <option value="6">6 Months</option>
                <option value="12">12 Months</option>
              </NativeSelect>
            </div>
          )}
        </div>

        {payment.type === "transfer" ? (
          <div className="space-y-1.5">
            <FieldLabel htmlFor="crop-edit-transfer-amount" required>
              Transfer Amount
            </FieldLabel>
            <MoneyInput
              id="crop-edit-transfer-amount"
              min={formatMoneyInput(minTransferCents / 100)}
              max={formatMoneyInput(maxTransferCents / 100)}
              value={principalAmount}
              onValueChange={setPrincipalAmount}
            />
            {!transferValid && (
              <p className="text-xs text-loss">
                Enter an amount between {money(minTransferCents / 100)} and{" "}
                {money(maxTransferCents / 100)}.
              </p>
            )}
          </div>
        ) : payment.type === "settle" ? (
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
            {payment.type === "transfer" ? "Deposit To Account" : "Pay From Account"}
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
            <p className="text-xs text-loss">
              {payment.type === "transfer"
                ? "Choose the account receiving this transfer."
                : "Choose the account used for this payment."}
            </p>
          )}
        </div>

        <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
          {payment.type === "transfer" ? (
            <p className="text-xs text-muted-foreground">
              Transfer amount: <span className="num font-medium">{money(totalEditedPaid)}</span> ·
              Updated Used Principal:{" "}
              <span className="num font-medium text-foreground">
                {money(nextUsedAfterTransferEdit)}
              </span>{" "}
              · Available Limit:{" "}
              <span className="num font-medium text-primary">
                {money(Math.max(0, (sanctionedCents - cents(nextUsedAfterTransferEdit)) / 100))}
              </span>
            </p>
          ) : (
            <>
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
                    · Remaining used principal:{" "}
                    <span className="num font-medium">{money(nextRemainingAfterEdit)}</span>
                  </>
                )}
              </p>
            </>
          )}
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
