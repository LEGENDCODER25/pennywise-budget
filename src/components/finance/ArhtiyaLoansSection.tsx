import { useState } from "react";
import { Banknote, Handshake, Pencil, Percent, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogBody, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import {
  ArhtiyaPaymentEditDialog,
  ArhtiyaRecordPaymentDialog,
  type ArhtiyaPaymentEditTarget,
} from "@/components/finance/ArhtiyaPaymentEditDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { MoneyInput, formatMoneyInput, parseMoneyValue } from "@/components/finance/MoneyInput";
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
import { formatLang, useT } from "@/lib/i18n";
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
}

export const makeBlankArhtiyaForm = (): ArhtiyaFormState => {
  const start = today();
  return {
    name: "",
    merchantName: "",
    principal: "0",
    startDate: start,
    endDate: addDaysYmd(start, 90),
    annualInterestRate: "",
    interestAmount: "0",
    accountId: "",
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
});

export function ArhtiyaLoanCards({ onEditLoan }: { onEditLoan: (loan: ArhtiyaLoan) => void }) {
  const { data, update } = useFinance();
  const { t, tf, lang } = useT();
  const ask = useConfirm();
  const [payingLoanId, setPayingLoanId] = useState<string | null>(null);
  const [editPayment, setEditPayment] = useState<ArhtiyaPaymentEditTarget | null>(null);

  const loans = data.arhtiyaLoans ?? [];
  const payingLoan = payingLoanId ? (loans.find((l) => l.id === payingLoanId) ?? null) : null;

  if (loans.length === 0) return null;

  const daysText = (d: number) => formatLang(`${d} ${d === 1 ? "day" : "days"}`, `${d} ਦਿਨ`, lang);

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
          data.accounts.find((a) => a.id === loan.accountId)?.name ?? t("deletedAccount");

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
                    <Handshake className="size-3" /> {t("tabArhtiyaLoan")}
                  </Badge>
                  <Badge variant={isPaidOff ? "secondary" : "default"}>
                    {isPaidOff ? t("paidOffWord") : t("activeWord")}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {loan.merchantName ? `${loan.merchantName} · ` : ""}
                  <span className="num">{loan.startDate}</span> →{" "}
                  <span className="num">{loan.endDate}</span> ({daysText(days)}) · {t("account")}:{" "}
                  {linkedAccName}
                  {loan.depositPrincipal ? ` (${t("principalDepositedTag")})` : ""}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-widest text-muted-foreground">
                  {t("totalDueUpper")}
                </p>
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
                <dt className="text-xs text-muted-foreground">{t("principalRemLabel")}</dt>
                <dd className="num font-medium">
                  {money(loan.principal)} ({money(remPrincipal)})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("exactSpanLabel")}</dt>
                <dd className="num font-medium">{daysText(days)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("annualRateLabel")}</dt>
                <dd className="num font-medium">
                  {loan.annualInterestRate !== undefined
                    ? `${loan.annualInterestRate.toFixed(2)}% p.a.`
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t("interestRemLabel")}</dt>
                <dd className="num font-medium">
                  {money(loan.interestAmount)} ({money(remInterest)})
                </dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-border pt-3">
              <p className="mb-1.5 text-xs text-muted-foreground">
                {formatLang(
                  `Payments · ${money(totalPaid)} paid of ${money(totalRepayable)}`,
                  `ਭੁਗਤਾਨ · ${money(totalRepayable)} ਵਿੱਚੋਂ ${money(totalPaid)} ਭਰੇ`,
                  lang,
                )}
              </p>
              {loan.payments.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t("noRepaymentsYet")}</p>
              ) : (
                <ul className="space-y-1 text-xs">
                  {[...loan.payments].reverse().map((p) => (
                    <li
                      key={p.id}
                      className="flex items-start justify-between gap-2 overflow-hidden rounded px-2 py-1.5 odd:bg-muted/30"
                    >
                      <div className="min-w-0 flex-1 break-words leading-snug">
                        <div>
                          <span className="num text-muted-foreground">
                            {formatTxDateTime(p.date, p.time)}
                          </span>{" "}
                          <span className="text-muted-foreground">
                            · {t("paidViaLabel")}{" "}
                            {data.accounts.find((a) => a.id === p.accountId)?.name ??
                              t("deletedAccount")}
                          </span>
                          {p.note && <span className="text-muted-foreground"> · {p.note}</span>}
                        </div>
                        <p className="num mt-0.5 font-medium">
                          {money(p.totalPaid)} ({money(p.principalPaid)} + {money(p.interestPaid)}{" "}
                          {formatLang("int", "ਵਿਆਜ", lang)})
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 shrink-0 px-2 text-xs"
                          aria-label={`Edit Arhtiya payment ${p.date}`}
                          onClick={() => setEditPayment({ loanId: loan.id, paymentId: p.id })}
                        >
                          <Pencil className="size-3 shrink-0" />
                          <span className="hidden sm:inline">{t("edit")}</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 shrink-0 px-2 text-xs text-destructive"
                          aria-label={`Delete Arhtiya payment ${p.date}`}
                          onClick={async () => {
                            if (
                              !(await ask({
                                title: t("deleteArhtiyaPaymentTitle"),
                                description: formatLang(
                                  `This removes the payment from ${loan.name}, deletes its linked transaction from Transactions, and restores ${money(p.totalPaid)} to the linked account.`,
                                  `ਇਹ ${loan.name} ਤੋਂ ਭੁਗਤਾਨ ਹਟਾਉਂਦਾ ਹੈ, ਲੈਣ-ਦੇਣ ਸੂਚੀ ਵਿੱਚੋਂ ਜੁੜਿਆ ਲੈਣ-ਦੇਣ ਮਿਟਾਉਂਦਾ ਹੈ, ਅਤੇ ${money(p.totalPaid)} ਜੁੜੇ ਖਾਤੇ ਵਿੱਚ ਬਹਾਲ ਕਰਦਾ ਹੈ।`,
                                  lang,
                                ),
                              }))
                            )
                              return;
                            update((d) => deleteArhtiyaPayment(d, loan.id, p.id));
                            toast.success(t("arhtiyaPaymentDeletedToast"));
                          }}
                        >
                          <Trash2 className="size-3 shrink-0" />
                          <span className="hidden sm:inline">{t("delete")}</span>
                        </Button>
                      </div>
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
                <Banknote className="size-4" /> {t("recordPaymentTitleBtn")}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void downloadArhtiyaLoanPdf(data, loan)}
              >
                <Printer className="size-4" /> {t("printDownloadPdf")}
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
                    toast.error(t("arhtiyaDeletePaymentsFirstErr"));
                    return;
                  }
                  if (
                    !(await ask({
                      title: tf("deleteNamedTitle", { name: loan.name }),
                      description: t("staysInTrash15Days"),
                    }))
                  )
                    return;
                  update((d) => deleteArhtiyaLoan(d, loan.id));
                  toast(t("arhtiyaMovedTrashToast"));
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
  const { t, lang } = useT();

  const selectableAccounts = visibleAccounts(data).filter(
    (a) => !isLongTermDebt(a) && a.type !== "receivable",
  );
  const parsedPrincipal = parseMoneyValue(form.principal);
  const parsedRateRaw = form.annualInterestRate.trim();
  const parsedRate = parsedRateRaw === "" ? undefined : parseFloat(parsedRateRaw);
  const parsedInterest = Math.max(0, parseMoneyValue(form.interestAmount));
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
    if (rTrim !== "" && r === 0) return "0";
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
      }),
    );
    toast.success(editId ? t("arhtiyaLoanUpdatedToast") : t("arhtiyaLoanAddedToast"));
    if (onCancel) onCancel();
    else onChange(makeBlankArhtiyaForm());
  };

  const totalRepayable = (cents(Math.max(0, parsedPrincipal)) + cents(parsedInterest)) / 100;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <DialogBody className="space-y-3">
        <div
          className="flex flex-col items-center border-0 bg-transparent p-0 py-1 text-center shadow-none"
          data-testid="arhtiya-amount-section"
        >
          <FieldLabel
            htmlFor="arhtiya-principal"
            required
            className="justify-center text-xs font-medium uppercase tracking-wider text-muted-foreground"
          >
            {t("principalAmountLabel")}
          </FieldLabel>
          <MoneyInput
            id="arhtiya-principal"
            autoFocus
            min="0.01"
            step="0.01"
            value={form.principal}
            onValueChange={handlePrincipalChange}
            className="mt-1 h-auto w-full border-0 bg-transparent px-0 py-1 text-center text-4xl font-bold tracking-tight shadow-none ring-0 focus-visible:ring-0 focus-visible:outline-hidden sm:text-5xl"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="arhtiya-name">{t("loanNameLabel")}</Label>
          <Input
            id="arhtiya-name"
            placeholder={t("loanNamePlaceholder")}
            value={form.name}
            onChange={(e) => onChange({ ...form, name: e.target.value })}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="arhtiya-merchant">{t("merchantAgentOptLabel")}</Label>
          <Input
            id="arhtiya-merchant"
            placeholder={t("merchantAgentPlaceholder")}
            value={form.merchantName}
            onChange={(e) => onChange({ ...form, merchantName: e.target.value })}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <FieldLabel htmlFor="arhtiya-start" required>
              {t("startDateLabel")}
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
              {t("endSettlementDateLabel")}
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
          <p className="text-xs text-loss">{t("arhtiyaDateOrderErr")}</p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="arhtiya-rate">{t("annualRatePctLabel")}</Label>
            <Input
              id="arhtiya-rate"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              className="num"
              placeholder={t("optionalOrAutoPlaceholder")}
              value={form.annualInterestRate}
              onChange={(e) => handleRateChange(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="arhtiya-interest">{t("proRataInterestAmountLabel")}</Label>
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
              {formatLang(
                `Exact ${days} ${days === 1 ? "day" : "days"} pro-rata interest`,
                `ਠੀਕ ${days} ਦਿਨਾਂ ਦਾ ਵਿਆਜ`,
                lang,
              )}
            </span>
            <span className="num font-semibold text-primary">{money(parsedInterest)}</span>
          </div>
          <p className="mt-1 text-muted-foreground">
            {formatLang("Total repayable:", "ਕੁੱਲ ਵਾਪਸੀ ਰਕਮ:", lang)}{" "}
            <span className="num font-medium">{money(totalRepayable)}</span>
          </p>
        </div>

        <div className="space-y-1.5">
          <FieldLabel htmlFor="arhtiya-account" required>
            {t("depositPayAccountLabel")}
          </FieldLabel>
          <NativeSelect
            id="arhtiya-account"
            required
            aria-required="true"
            value={form.accountId}
            onChange={(e) => onChange({ ...form, accountId: e.target.value })}
          >
            <option value="">{t("selectAccountOpt")}</option>
            {selectableAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </NativeSelect>
          <p className="text-xs text-muted-foreground">{t("arhtiyaDepositHelp")}</p>
          {!accountValid && <p className="text-xs text-loss">{t("depositPayAccountReqErr")}</p>}
        </div>
      </DialogBody>

      <DialogFooter>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("cancel")}
          </Button>
        )}
        <Button type="button" onClick={save} disabled={!canSave}>
          {editId ? t("save") : t("addMerchantArhtiyaLoanBtn")}
        </Button>
      </DialogFooter>
    </div>
  );
}
