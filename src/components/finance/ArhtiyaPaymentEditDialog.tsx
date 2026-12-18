import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import {
  arhtiyaInterestRemaining,
  arhtiyaLoanDays,
  arhtiyaPrincipalRemaining,
  cents,
  isLongTermDebt,
  money,
  nowTime,
  recordArhtiyaPayment,
  updateArhtiyaPayment,
  visibleAccounts,
  type ArhtiyaLoan,
  type ArhtiyaLoanPayment,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { formatLang, useT } from "@/lib/i18n";

export interface ArhtiyaPaymentEditTarget {
  loanId: string;
  paymentId: string;
}

export function ArhtiyaRecordPaymentDialog({
  loan,
  onClose,
}: {
  loan: ArhtiyaLoan | null;
  onClose: () => void;
}) {
  const { t } = useT();
  return (
    <Dialog
      open={!!loan}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("arhtiyaRecordPaymentTitle")}</DialogTitle>
        </DialogHeader>
        {loan && <ArhtiyaRecordPaymentForm key={loan.id} loan={loan} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function ArhtiyaRecordPaymentForm({ loan, onClose }: { loan: ArhtiyaLoan; onClose: () => void }) {
  const { data, update } = useFinance();
  const { t, lang } = useT();
  const submittedRef = useRef(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const container = formRef.current;
      if (!container) return;
      container.scrollIntoView?.({ behavior: "smooth", block: "center" });
      const firstInput = container.querySelector<HTMLElement>(
        "input:not([disabled]):not([type='hidden'])",
      );
      firstInput?.focus?.({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const paymentAccounts = visibleAccounts(data).filter(
    (a) => !isLongTermDebt(a) && a.type !== "receivable",
  );
  const defaultAccountId = paymentAccounts.some((a) => a.id === loan.accountId)
    ? loan.accountId
    : "";

  const remPrincipal = arhtiyaPrincipalRemaining(loan);
  const remInterest = arhtiyaInterestRemaining(loan);
  const days = arhtiyaLoanDays(loan.startDate, loan.endDate);

  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentTime, setPaymentTime] = useState(() => nowTime());
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [principalAmount, setPrincipalAmount] = useState(() => formatMoneyInput(remPrincipal));
  const [interestAmount, setInterestAmount] = useState(() => formatMoneyInput(remInterest));
  const [note, setNote] = useState("");

  const parsedPrincipal = Math.max(0, Math.round((Number(principalAmount) || 0) * 100) / 100);
  const parsedInterest = Math.max(0, Math.round((Number(interestAmount) || 0) * 100) / 100);
  const principalCents = cents(parsedPrincipal);
  const remPrincipalCents = cents(remPrincipal);
  const totalPay = (principalCents + cents(parsedInterest)) / 100;

  const principalValid = principalCents <= remPrincipalCents;
  const totalValid = totalPay > 0;
  const accountValid = !!accountId && data.accounts.some((a) => a.id === accountId);
  const canSave = !!paymentDate && principalValid && totalValid && accountValid;

  const handleSave = () => {
    if (submittedRef.current || !canSave) return;
    submittedRef.current = true;
    update((d) =>
      recordArhtiyaPayment(d, {
        loanId: loan.id,
        date: paymentDate,
        ...(paymentTime ? { time: paymentTime } : {}),
        principalAmount: parsedPrincipal,
        interestAmount: parsedInterest,
        accountId,
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    );
    toast.success(
      formatLang(
        `Recorded ${money(totalPay)} payment for ${loan.name}`,
        `${loan.name} ਲਈ ${money(totalPay)} ਭੁਗਤਾਨ ਦਰਜ ਹੋ ਗਿਆ`,
        lang,
      ),
    );
    onClose();
  };

  return (
    <div ref={formRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        data-modal-scroll-body=""
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6"
      >
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{loan.name}</span>
            <span className="num font-semibold">
              {money((remPrincipalCents + cents(remInterest)) / 100)}{" "}
              {formatLang("due", "ਬਕਾਇਆ", lang)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {loan.startDate} → {loan.endDate} ({formatLang(`${days} days`, `${days} ਦਿਨ`, lang)}) ·{" "}
            {formatLang("Remaining principal", "ਬਾਕੀ ਮੂਲ", lang)}{" "}
            <span className="num">{money(remPrincipal)}</span> ·{" "}
            {formatLang("Remaining interest", "ਬਾਕੀ ਵਿਆਜ", lang)}{" "}
            <span className="num">{money(remInterest)}</span>
          </p>
        </div>

        <div className="flex flex-row flex-wrap items-end gap-3.5">
          <div className="min-w-0 max-w-full space-y-1.5">
            <FieldLabel htmlFor="arhtiya-pay-date" required>
              {t("paymentDateLabel")}
            </FieldLabel>
            <Input
              id="arhtiya-pay-date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
            />
          </div>
          <div className="min-w-0 max-w-full space-y-1.5">
            <Label htmlFor="arhtiya-pay-time">{t("paymentTimeLabel")}</Label>
            <Input
              id="arhtiya-pay-time"
              type="time"
              className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
              value={paymentTime}
              onChange={(e) => setPaymentTime(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="arhtiya-pay-principal">{t("principalPaymentLabel")}</Label>
            <MoneyInput
              id="arhtiya-pay-principal"
              min="0"
              max={formatMoneyInput(remPrincipal)}
              value={principalAmount}
              onValueChange={setPrincipalAmount}
            />
            {!principalValid && (
              <p className="text-xs text-loss">
                {formatLang(
                  `Principal cannot exceed remaining ${money(remPrincipal)}.`,
                  `ਮੂਲ ਰਕਮ ਬਾਕੀ ${money(remPrincipal)} ਤੋਂ ਵੱਧ ਨਹੀਂ ਹੋ ਸਕਦੀ।`,
                  lang,
                )}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="arhtiya-pay-interest">{t("interestPaymentLabel")}</Label>
            <MoneyInput
              id="arhtiya-pay-interest"
              min="0"
              value={interestAmount}
              onValueChange={setInterestAmount}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="arhtiya-pay-account" required>
            {t("payFromAccountLabel")}
          </FieldLabel>
          <NativeSelect
            id="arhtiya-pay-account"
            required
            aria-required="true"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            <option value="">{t("selectAccountOpt")}</option>
            {paymentAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </NativeSelect>
          {!accountValid && <p className="text-xs text-loss">{t("payFromAccountReqErr")}</p>}
        </div>

        <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {t("paymentTotalLabel")}
            </span>
            <span className="num text-base font-semibold text-primary">{money(totalPay)}</span>
          </div>
          {!totalValid && <p className="mt-1 text-xs text-loss">{t("enterAmountAboveZeroErr")}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="arhtiya-pay-note">{t("noteOptional")}</Label>
          <Input
            id="arhtiya-pay-note"
            placeholder={t("arhtiyaNotePlaceholder")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      <div className="shrink-0 sticky bottom-0 z-10 border-t border-border bg-background/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-6">
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="button" disabled={!canSave} onClick={handleSave}>
            {t("recordPaymentTitleBtn")}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ArhtiyaPaymentEditDialog({
  target,
  onClose,
}: {
  target: ArhtiyaPaymentEditTarget | null;
  onClose: () => void;
}) {
  const { data } = useFinance();
  const { t } = useT();
  const loan = target ? (data.arhtiyaLoans ?? []).find((l) => l.id === target.loanId) : undefined;
  const payment = loan && target ? loan.payments.find((p) => p.id === target.paymentId) : undefined;

  return (
    <Dialog
      open={!!target && !!loan && !!payment}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("arhtiyaEditPaymentTitle")}</DialogTitle>
        </DialogHeader>
        {loan && payment && (
          <ArhtiyaPaymentEditForm
            key={`${loan.id}-${payment.id}`}
            loan={loan}
            payment={payment}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ArhtiyaPaymentEditForm({
  loan,
  payment,
  onClose,
}: {
  loan: ArhtiyaLoan;
  payment: ArhtiyaLoanPayment;
  onClose: () => void;
}) {
  const { data, update } = useFinance();
  const { t, lang } = useT();
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const container = formRef.current;
      if (!container) return;
      container.scrollIntoView?.({ behavior: "smooth", block: "center" });
      const firstInput = container.querySelector<HTMLElement>(
        "input:not([disabled]):not([type='hidden'])",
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

  const otherPrincipalCents = loan.payments
    .filter((p) => p.id !== payment.id)
    .reduce((s, p) => s + cents(p.principalPaid), 0);
  const maxAllowedPrincipalCents = Math.max(0, cents(loan.principal) - otherPrincipalCents);
  const maxAllowedPrincipal = maxAllowedPrincipalCents / 100;

  const linkedTx =
    (payment.transactionId
      ? data.transactions.find((tx) => tx.id === payment.transactionId)
      : undefined) ?? data.transactions.find((tx) => tx.arhtiyaPaymentId === payment.id);

  const [paymentDate, setPaymentDate] = useState(payment.date);
  const [paymentTime, setPaymentTime] = useState(payment.time ?? linkedTx?.time ?? "");
  const [accountId, setAccountId] = useState(
    existingLinked ? existingLinked.id : (linkedTx?.accountId ?? loan.accountId),
  );
  const [principalAmount, setPrincipalAmount] = useState(formatMoneyInput(payment.principalPaid));
  const [interestAmount, setInterestAmount] = useState(formatMoneyInput(payment.interestPaid));
  const [note, setNote] = useState(payment.note ?? "");

  const parsedPrincipal = Math.max(0, Math.round((Number(principalAmount) || 0) * 100) / 100);
  const parsedInterest = Math.max(0, Math.round((Number(interestAmount) || 0) * 100) / 100);
  const principalCents = cents(parsedPrincipal);
  const totalPay = (principalCents + cents(parsedInterest)) / 100;

  const principalValid = principalCents <= maxAllowedPrincipalCents;
  const totalValid = totalPay > 0;
  const accountValid = !!accountId && data.accounts.some((a) => a.id === accountId);
  const canSave = !!paymentDate && principalValid && totalValid && accountValid;

  const handleSave = () => {
    if (!canSave) return;
    update((d) =>
      updateArhtiyaPayment(d, {
        loanId: loan.id,
        paymentId: payment.id,
        date: paymentDate,
        ...(paymentTime ? { time: paymentTime } : {}),
        principalPaid: parsedPrincipal,
        interestPaid: parsedInterest,
        accountId,
        ...(note.trim() ? { note: note.trim() } : {}),
      }),
    );
    toast.success(t("arhtiyaPaymentUpdatedToast"));
    onClose();
  };

  return (
    <div ref={formRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        data-modal-scroll-body=""
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6"
      >
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{loan.name}</span>
            <span className="num font-semibold">
              {formatLang("Max principal:", "ਵੱਧ ਤੋਂ ਵੱਧ ਮੂਲ:", lang)} {money(maxAllowedPrincipal)}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {loan.merchantName ? `${loan.merchantName} · ` : ""}
            {formatLang("Loan principal", "ਕਰਜ਼ਾ ਮੂਲ", lang)} {money(loan.principal)}
          </p>
        </div>

        <div className="flex flex-row flex-wrap items-end gap-3.5">
          <div className="min-w-0 max-w-full space-y-1.5">
            <FieldLabel htmlFor="arhtiya-edit-date" required>
              {t("paymentDateLabel")}
            </FieldLabel>
            <Input
              id="arhtiya-edit-date"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
            />
          </div>
          <div className="min-w-0 max-w-full space-y-1.5">
            <Label htmlFor="arhtiya-edit-time">{t("paymentTimeLabel")}</Label>
            <Input
              id="arhtiya-edit-time"
              type="time"
              className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
              value={paymentTime}
              onChange={(e) => setPaymentTime(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="arhtiya-edit-principal">{t("principalPaidLabel")}</Label>
            <MoneyInput
              id="arhtiya-edit-principal"
              min="0"
              max={formatMoneyInput(maxAllowedPrincipal)}
              value={principalAmount}
              onValueChange={setPrincipalAmount}
            />
            {!principalValid && (
              <p className="text-xs text-loss">
                {formatLang(
                  `Principal cannot exceed ${money(maxAllowedPrincipal)}.`,
                  `ਮੂਲ ${money(maxAllowedPrincipal)} ਤੋਂ ਵੱਧ ਨਹੀਂ ਹੋ ਸਕਦਾ।`,
                  lang,
                )}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="arhtiya-edit-interest">{t("interestPaidEditLabel")}</Label>
            <MoneyInput
              id="arhtiya-edit-interest"
              min="0"
              value={interestAmount}
              onValueChange={setInterestAmount}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="arhtiya-edit-account" required>
            {t("payFromAccountLabel")}
          </FieldLabel>
          <NativeSelect
            id="arhtiya-edit-account"
            required
            aria-required="true"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            <option value="">{t("selectAccountOpt")}</option>
            {selectableAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </NativeSelect>
          {!accountValid && <p className="text-xs text-loss">{t("payFromAccountReqErr")}</p>}
        </div>

        <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {t("updatedPaymentTotalLabel")}
            </span>
            <span className="num text-base font-semibold text-primary">{money(totalPay)}</span>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="arhtiya-edit-note">{t("noteOptional")}</Label>
          <Input
            id="arhtiya-edit-note"
            placeholder={t("arhtiyaNotePlaceholder")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      <div className="shrink-0 sticky bottom-0 z-10 border-t border-border bg-background/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-6">
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="button" disabled={!canSave} onClick={handleSave}>
            {t("saveChanges")}
          </Button>
        </div>
      </div>
    </div>
  );
}
