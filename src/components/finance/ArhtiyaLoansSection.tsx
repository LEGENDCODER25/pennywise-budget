import { useState } from "react";
import { Banknote, Handshake, Pencil, Percent, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import {
  ArhtiyaPaymentEditDialog,
  ArhtiyaRecordPaymentDialog,
  type ArhtiyaPaymentEditTarget,
} from "@/components/finance/ArhtiyaPaymentEditDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import {
  addDaysYmd,
  arhtiyaInterestRemaining,
  arhtiyaLoanDays,
  arhtiyaPrincipalRemaining,
  arhtiyaTotalDueRemaining,
  arhtiyaTotalPaid,
  calculateArhtiyaInterest,
  calculateArhtiyaRateFromInterest,
  cents,
  deleteArhtiyaLoan,
  deleteArhtiyaPayment,
  formatTxDateTime,
  isLongTermDebt,
  money,
  saveArhtiyaLoan,
  visibleAccounts,
  type ArhtiyaLoan,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { downloadArhtiyaLoanPdf } from "@/lib/pdf";

export interface ArhtiyaFormState {
  name: string;
  merchantName: string;
  principal: string;
  startDate: string;
  endDate: string;
  annualInterestRate: string;
  interestAmount: string;
  accountId: string;
  depositPrincipal: boolean;
}

export const makeBlankArhtiyaForm = (): ArhtiyaFormState => {
  const start = today();
  return {
    name: "",
    merchantName: "",
    principal: "0.00",
    startDate: start,
    endDate: addDaysYmd(start, 90),
    annualInterestRate: "",
    interestAmount: "0.00",
    accountId: "",
    depositPrincipal: false,
  };
};

export const arhtiyaFormFromLoan = (loan: ArhtiyaLoan): ArhtiyaFormState => ({
  name: loan.name,
  merchantName: loan.merchantName ?? "",
  principal: formatMoneyInput(loan.principal),
  startDate: loan.startDate,
  endDate: loan.endDate,
  annualInterestRate: loan.annualInterestRate !== undefined ? String(loan.annualInterestRate) : "",
  interestAmount: formatMoneyInput(loan.interestAmount),
  accountId: loan.accountId,
  depositPrincipal: !!loan.depositPrincipal,
});

export function ArhtiyaLoanCards({ onEditLoan }: { onEditLoan: (loan: ArhtiyaLoan) => void }) {
  const { data, update } = useFinance();
  const { t } = useT();
  const ask = useConfirm();
  const [payingLoanId, setPayingLoanId] = useState<string | null>(null);
  const [editPayment, setEditPayment] = useState<ArhtiyaPaymentEditTarget | null>(null);

  const loans = data.arhtiyaLoans ?? [];
  const payingLoan = payingLoanId ? (loans.find((l) => l.id === payingLoanId) ?? null) : null;

  if (loans.length === 0) return null;

  return (
    <>
      {loans.map((loan) => {
        const days = arhtiyaLoanDays(loan.startDate, loan.endDate);
        const remPrincipal = arhtiyaPrincipalRemaining(loan);
        const remInterest = arhtiyaInterestRemaining(loan);
        const remTotal = arhtiyaTotalDueRemaining(loan);
        const totalPaid = arhtiyaTotalPaid(loan);
        const totalRepayable = (cents(loan.principal) + cents(loan.interestAmount)) / 100;
        const paidPct =
          totalRepayable > 0
            ? Math.min(100, ((totalRepayable - remTotal) / totalRepayable) * 100)
            : 0;
        const isPaidOff = remTotal <= 0;
        const linkedAccName =
          data.accounts.find((a) => a.id === loan.accountId)?.name ?? "Deleted account";

        return (
          <Panel key={loan.id}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-xl font-semibold">
                    <InlineRename
                      value={loan.name}
                      onRename={(next) =>
                        update((d) => ({
                          ...d,
                          arhtiyaLoans: (d.arhtiyaLoans ?? []).map((x) =>
                            x.id === loan.id ? { ...x, name: next } : x,
                          ),
                        }))
                      }
                    />
                  </h2>
                  <Badge variant="secondary" className="gap-1">
                    <Handshake className="size-3" /> Merchant / Arhtiya Loan
                  </Badge>
                  <Badge variant={isPaidOff ? "secondary" : "default"}>
                    {isPaidOff ? "Paid Off" : "Active"}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {loan.merchantName ? `${loan.merchantName} · ` : ""}
                  <span className="num">{loan.startDate}</span> →{" "}
                  <span className="num">{loan.endDate}</span> ({days} days) · Account:{" "}
                  {linkedAccName}
                  {loan.depositPrincipal ? " (Principal deposited)" : ""}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Total Due</p>
                <p
                  className={`num text-2xl ${isPaidOff ? "text-gain" : "text-loss"}`}
                  data-testid={`arhtiya-remaining-${loan.name}`}
                >
                  {money(remTotal)}
                </p>
              </div>
            </div>

            <Progress value={paidPct} className="my-4 h-2" />

            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-3 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-xs text-muted-foreground">Principal (Rem.)</dt>
                <dd className="num font-medium">
                  {money(loan.principal)} ({money(remPrincipal)})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Exact Span</dt>
                <dd className="num font-medium">{days} days</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Annual Rate</dt>
                <dd className="num font-medium">
                  {loan.annualInterestRate !== undefined
                    ? `${loan.annualInterestRate.toFixed(2)}% p.a.`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Interest (Rem.)</dt>
                <dd className="num font-medium">
                  {money(loan.interestAmount)} ({money(remInterest)})
                </dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-border pt-3">
              <p className="mb-1.5 text-xs text-muted-foreground">
                Payments · {money(totalPaid)} paid of {money(totalRepayable)}
              </p>
              {loan.payments.length === 0 ? (
                <p className="text-xs text-muted-foreground">No repayments recorded yet.</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {[...loan.payments].reverse().map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded px-2 py-1.5 odd:bg-muted/30"
                    >
                      <span className="min-w-0">
                        <span className="num text-muted-foreground">
                          {formatTxDateTime(p.date, p.time)}
                        </span>{" "}
                        <span className="text-muted-foreground">
                          · Paid via{" "}
                          {data.accounts.find((a) => a.id === p.accountId)?.name ??
                            "Deleted account"}
                        </span>
                        {p.note && <span className="text-muted-foreground"> · {p.note}</span>}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="num font-medium">
                          {money(p.totalPaid)} ({money(p.principalPaid)} + {money(p.interestPaid)}{" "}
                          int)
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-xs"
                          aria-label={`Edit Arhtiya payment ${p.date}`}
                          onClick={() => setEditPayment({ loanId: loan.id, paymentId: p.id })}
                        >
                          <Pencil className="size-3" /> Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-xs text-destructive"
                          aria-label={`Delete Arhtiya payment ${p.date}`}
                          onClick={async () => {
                            if (
                              !(await ask({
                                title: "Delete Arhtiya loan payment?",
                                description: `This removes the payment from ${loan.name}, deletes its linked transaction from Transactions, and restores ${money(p.totalPaid)} to the linked account.`,
                              }))
                            )
                              return;
                            update((d) => deleteArhtiyaPayment(d, loan.id, p.id));
                            toast.success("Arhtiya loan payment deleted and balance restored");
                          }}
                        >
                          <Trash2 className="size-3" /> Delete
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                disabled={isPaidOff}
                onClick={() => setPayingLoanId(loan.id)}
              >
                <Banknote className="size-4" /> Record Payment
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void downloadArhtiyaLoanPdf(data, loan)}
              >
                <Printer className="size-4" /> Print / Download PDF
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => onEditLoan(loan)}>
                {t("edit")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={async () => {
                  if (loan.payments.length > 0) {
                    toast.error("Delete its individual payments first.");
                    return;
                  }
                  if (
                    !(await ask({
                      title: `Delete "${loan.name}"?`,
                      description: "It will stay in the Trashbin for 15 days.",
                    }))
                  )
                    return;
                  update((d) => deleteArhtiyaLoan(d, loan.id));
                  toast("Arhtiya loan moved to Trashbin");
                }}
              >
                {t("delete")}
              </Button>
            </div>
          </Panel>
        );
      })}

      <ArhtiyaRecordPaymentDialog loan={payingLoan} onClose={() => setPayingLoanId(null)} />
      <ArhtiyaPaymentEditDialog target={editPayment} onClose={() => setEditPayment(null)} />
    </>
  );
}

export function ArhtiyaLoanFormFields({
  form,
  onChange,
  editId,
  onCancel,
}: {
  form: ArhtiyaFormState;
  onChange: (next: ArhtiyaFormState) => void;
  editId: string | null;
  onCancel?: () => void;
}) {
  const { data, update } = useFinance();
  const { t } = useT();

  const selectableAccounts = visibleAccounts(data).filter(
    (a) => !isLongTermDebt(a) && a.type !== "receivable",
  );
  const parsedPrincipal = Math.round((Number(form.principal) || 0) * 100) / 100;
  const parsedRateRaw = form.annualInterestRate.trim();
  const parsedRate = parsedRateRaw === "" ? undefined : Number(parsedRateRaw);
  const parsedInterest = Math.max(0, Math.round((Number(form.interestAmount) || 0) * 100) / 100);
  const days = arhtiyaLoanDays(form.startDate, form.endDate);

  const recalcFromRate = (
    nextPrincipalStr: string,
    nextStart: string,
    nextEnd: string,
    nextRateStr: string,
    prevInterestStr: string,
  ): string => {
    const p = Math.round((Number(nextPrincipalStr) || 0) * 100) / 100;
    const rTrim = nextRateStr.trim();
    const r = rTrim === "" ? undefined : Number(rTrim);
    if (r !== undefined && Number.isFinite(r) && r > 0 && p > 0 && nextEnd > nextStart) {
      return formatMoneyInput(calculateArhtiyaInterest(p, r, nextStart, nextEnd));
    }
    if (rTrim !== "" && r === 0) return "0.00";
    return prevInterestStr;
  };

  const handlePrincipalChange = (val: string) => {
    const nextInterest = recalcFromRate(
      val,
      form.startDate,
      form.endDate,
      form.annualInterestRate,
      form.interestAmount,
    );
    onChange({ ...form, principal: val, interestAmount: nextInterest });
  };

  const handleStartChange = (val: string) => {
    const nextInterest = recalcFromRate(
      form.principal,
      val,
      form.endDate,
      form.annualInterestRate,
      form.interestAmount,
    );
    onChange({ ...form, startDate: val, interestAmount: nextInterest });
  };

  const handleEndChange = (val: string) => {
    const nextInterest = recalcFromRate(
      form.principal,
      form.startDate,
      val,
      form.annualInterestRate,
      form.interestAmount,
    );
    onChange({ ...form, endDate: val, interestAmount: nextInterest });
  };

  const handleRateChange = (val: string) => {
    const nextInterest = recalcFromRate(
      form.principal,
      form.startDate,
      form.endDate,
      val,
      form.interestAmount,
    );
    onChange({ ...form, annualInterestRate: val, interestAmount: nextInterest });
  };

  const handleInterestAmountChange = (val: string) => {
    const amt = Math.max(0, Math.round((Number(val) || 0) * 100) / 100);
    const derivedRate = calculateArhtiyaRateFromInterest(
      parsedPrincipal,
      amt,
      form.startDate,
      form.endDate,
    );
    onChange({
      ...form,
      interestAmount: val,
      annualInterestRate: derivedRate !== null ? String(derivedRate) : "",
    });
  };

  const rateValid = parsedRate === undefined || (Number.isFinite(parsedRate) && parsedRate >= 0);
  const datesValid = !!form.startDate && !!form.endDate && form.endDate >= form.startDate;
  const accountValid = !!form.accountId && data.accounts.some((a) => a.id === form.accountId);
  const canSave = parsedPrincipal > 0 && datesValid && rateValid && accountValid;

  const save = () => {
    if (!canSave) return;
    update((d) =>
      saveArhtiyaLoan(d, {
        ...(editId ? { id: editId } : {}),
        name: form.name.trim() || "Merchant / Arhtiya Loan",
        merchantName: form.merchantName.trim(),
        principal: parsedPrincipal,
        startDate: form.startDate,
        endDate: form.endDate,
        ...(parsedRate !== undefined && Number.isFinite(parsedRate)
          ? { annualInterestRate: parsedRate }
          : {}),
        interestAmount: parsedInterest,
        accountId: form.accountId,
        depositPrincipal: form.depositPrincipal,
      }),
    );
    toast.success(editId ? "Arhtiya loan updated" : "Arhtiya loan added");
    if (onCancel) onCancel();
    else onChange(makeBlankArhtiyaForm());
  };

  const totalRepayable = (cents(Math.max(0, parsedPrincipal)) + cents(parsedInterest)) / 100;

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="arhtiya-name">Loan Name</Label>
        <Input
          id="arhtiya-name"
          placeholder="e.g. Rabi Arhtiya Advance"
          value={form.name}
          onChange={(e) => onChange({ ...form, name: e.target.value })}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="arhtiya-merchant">Merchant / Commission Agent (optional)</Label>
        <Input
          id="arhtiya-merchant"
          placeholder="e.g. Sharma Commission Agency"
          value={form.merchantName}
          onChange={(e) => onChange({ ...form, merchantName: e.target.value })}
        />
      </div>

      <div className="space-y-1.5">
        <FieldLabel htmlFor="arhtiya-principal" required>
          Principal Amount
        </FieldLabel>
        <MoneyInput
          id="arhtiya-principal"
          min="0.01"
          value={form.principal}
          onValueChange={handlePrincipalChange}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <FieldLabel htmlFor="arhtiya-start" required>
            Start Date
          </FieldLabel>
          <Input
            id="arhtiya-start"
            type="date"
            value={form.startDate}
            onChange={(e) => handleStartChange(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="arhtiya-end" required>
            End / Settlement Date
          </FieldLabel>
          <Input
            id="arhtiya-end"
            type="date"
            value={form.endDate}
            onChange={(e) => handleEndChange(e.target.value)}
          />
        </div>
      </div>
      {!datesValid && form.startDate && form.endDate && (
        <p className="text-xs text-loss">End date must be on or after Start date.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="arhtiya-rate">Annual Interest Rate (%)</Label>
          <Input
            id="arhtiya-rate"
            type="number"
            step="0.01"
            min="0"
            className="num"
            placeholder="Optional or auto"
            value={form.annualInterestRate}
            onChange={(e) => handleRateChange(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="arhtiya-interest">Pro-rata Interest Amount</Label>
          <MoneyInput
            id="arhtiya-interest"
            min="0"
            value={form.interestAmount}
            onValueChange={handleInterestAmountChange}
          />
        </div>
      </div>

      <div className="rounded-lg border border-primary/25 bg-primary/5 p-2.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 font-medium text-muted-foreground">
            <Percent className="size-3.5 text-primary" />
            Exact {days} {days === 1 ? "day" : "days"} pro-rata interest
          </span>
          <span className="num font-semibold text-primary">{money(parsedInterest)}</span>
        </div>
        <p className="mt-1 text-muted-foreground">
          Total repayable: <span className="num font-medium">{money(totalRepayable)}</span>
        </p>
      </div>

      <div className="space-y-1.5">
        <FieldLabel htmlFor="arhtiya-account" required>
          Pay From / Deposit To Account
        </FieldLabel>
        <NativeSelect
          id="arhtiya-account"
          required
          aria-required="true"
          value={form.accountId}
          onChange={(e) => onChange({ ...form, accountId: e.target.value })}
        >
          <option value="">Select account…</option>
          {selectableAccounts.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.name}
            </option>
          ))}
        </NativeSelect>
        {!accountValid && (
          <p className="text-xs text-loss">Pay From / Deposit To Account is required.</p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5">
        <Label htmlFor="arhtiya-deposit" className="cursor-pointer text-xs leading-snug">
          Deposit loan principal into selected account
        </Label>
        <Switch
          id="arhtiya-deposit"
          checked={form.depositPrincipal}
          onCheckedChange={(checked) => onChange({ ...form, depositPrincipal: checked })}
        />
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="button" onClick={save} disabled={!canSave}>
          {editId ? t("save") : "Add Arhtiya Loan"}
        </Button>
        {editId && onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("cancel")}
          </Button>
        )}
      </div>
    </div>
  );
}
