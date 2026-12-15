import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  CalendarClock,
  Pencil,
  Percent,
  Printer,
  RefreshCw,
  Sprout,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import {
  CropLimitPaymentEditDialog,
  type CropLimitPaymentEditTarget,
} from "@/components/finance/CropLimitPaymentEditDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import {
  addYearsYmd,
  calculateCropAccruedInterest,
  calculateImpliedAnnualRate,
  canDeleteCropLimitPayment,
  cents,
  cropLimitAvailableLimit,
  cropLimitDisplayRate,
  cropLimitExpiryDate,
  cropLimitNextInterestDueDate,
  cropLimitSanctionedLimit,
  cropLimitTimeframe,
  cropLimitUsedPrincipal,
  DEFAULT_CROP_REVOLVING_YEARS,
  deleteCropLimitPayment,
  formatTxDateTime,
  isLongTermDebt,
  money,
  moveToTrash,
  nowTime,
  payCropLimitInterest,
  renewCropLimit,
  settleCropLimit,
  transferCropLimitToAccount,
  uid,
  visibleAccounts,
  type CropCycleMonths,
  type CropLimit,
} from "@/lib/finance";
import { downloadCropLimitPdf } from "@/lib/pdf";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

interface CropForm {
  name: string;
  lender: string;
  principalLimit: string;
  revolvingYears: string;
  cycleMonths: CropCycleMonths;
  startDate: string;
  expiryDate: string;
  annualInterestRate: string;
}

const makeBlankForm = (): CropForm => {
  const start = today();
  return {
    name: "",
    lender: "",
    principalLimit: "0.00",
    revolvingYears: String(DEFAULT_CROP_REVOLVING_YEARS),
    cycleMonths: 12,
    startDate: start,
    expiryDate: addYearsYmd(start, DEFAULT_CROP_REVOLVING_YEARS),
    annualInterestRate: "",
  };
};

type ActionModal =
  | { kind: "transfer"; limit: CropLimit }
  | { kind: "interest"; limit: CropLimit }
  | { kind: "settle"; limit: CropLimit }
  | null;

export function CropLimitsSection() {
  const { data, update } = useFinance();
  const { t } = useT();
  const ask = useConfirm();
  const [form, setForm] = useState<CropForm>(() => makeBlankForm());
  const [editId, setEditId] = useState<string | null>(null);
  const [modal, setModal] = useState<ActionModal>(null);
  const [editPayment, setEditPayment] = useState<CropLimitPaymentEditTarget | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const limits = data.cropLimits ?? [];
  const activeLimits = limits.filter((c) => c.status === "active");
  const settledLimits = limits.filter((c) => c.status === "settled");
  const orderedLimits = [...activeLimits, ...settledLimits];

  const totalSanctioned = limits.reduce((s, c) => s + cents(cropLimitSanctionedLimit(c)), 0) / 100;
  const totalUsedPrincipal = limits.reduce((s, c) => s + cents(cropLimitUsedPrincipal(c)), 0) / 100;
  const totalAvailableLimit =
    limits.reduce((s, c) => s + cents(cropLimitAvailableLimit(c)), 0) / 100;

  const parsedPrincipal = Math.round((Number(form.principalLimit) || 0) * 100) / 100;
  const parsedYearsRaw = Number(form.revolvingYears);
  const parsedYears =
    Number.isFinite(parsedYearsRaw) && parsedYearsRaw > 0
      ? Math.round(parsedYearsRaw)
      : DEFAULT_CROP_REVOLVING_YEARS;
  const parsedRateRaw = form.annualInterestRate.trim();
  const parsedRate = parsedRateRaw === "" ? undefined : Number(parsedRateRaw);
  const rateValid = parsedRate === undefined || (Number.isFinite(parsedRate) && parsedRate >= 0);
  const editingLimit = editId ? limits.find((c) => c.id === editId) : undefined;
  const editingUsedPrincipal = editingLimit ? cropLimitUsedPrincipal(editingLimit) : 0;
  const sanctionedBelowUsed =
    !!editingLimit && cents(parsedPrincipal) < cents(editingUsedPrincipal);
  const datesValid = !!form.startDate && (!form.expiryDate || form.expiryDate >= form.startDate);

  const save = () => {
    if (!(parsedPrincipal > 0) || !datesValid || !rateValid || sanctionedBelowUsed) return;
    const cleanName = form.name.trim() || "Crop Limit";
    const cleanLender = form.lender.trim();
    const existing = editingLimit;
    const preservedUsed = existing ? cropLimitUsedPrincipal(existing) : 0;
    const computedExpiry =
      form.expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(form.expiryDate)
        ? form.expiryDate
        : addYearsYmd(form.startDate, parsedYears);
    const nextItem: CropLimit = {
      id: existing?.id ?? uid(),
      name: cleanName,
      ...(cleanLender ? { lender: cleanLender } : {}),
      sanctionedLimit: parsedPrincipal,
      usedPrincipal: preservedUsed,
      principalLimit: preservedUsed,
      ...(existing?.legacyOpeningUsed !== undefined
        ? { legacyOpeningUsed: existing.legacyOpeningUsed }
        : {}),
      revolvingYears: parsedYears,
      expiryDate: computedExpiry,
      cycleMonths: form.cycleMonths,
      startDate: form.startDate,
      interestStartDate: existing
        ? existing.startDate === form.startDate
          ? existing.interestStartDate
          : form.startDate
        : form.startDate,
      ...(parsedRate !== undefined && Number.isFinite(parsedRate)
        ? { annualInterestRate: Math.round(parsedRate * 100) / 100 }
        : {}),
      includeInTotal: false,
      status: existing?.status ?? "active",
      ...(existing?.settledDate ? { settledDate: existing.settledDate } : {}),
      ...(existing?.cycleNumber ? { cycleNumber: existing.cycleNumber } : { cycleNumber: 1 }),
      ...(existing?.renewedFromId ? { renewedFromId: existing.renewedFromId } : {}),
      payments: existing?.payments ?? [],
    };
    update((d) => ({
      ...d,
      cropLimits: editId
        ? (d.cropLimits ?? []).map((c) => (c.id === editId ? nextItem : c))
        : [...(d.cropLimits ?? []), nextItem],
    }));
    toast.success(editId ? "Crop limit updated" : "Crop limit added");
    setEditId(null);
    setForm(makeBlankForm());
  };

  const todayStr = today();

  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Panel className="py-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Total Sanctioned Limits
          </p>
          <p className="num mt-1 text-xl font-semibold">{money(totalSanctioned)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {activeLimits.length} active · {settledLimits.length} settled
          </p>
        </Panel>
        <Panel className="py-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Used Crop Principal
          </p>
          <p className="num mt-1 text-xl font-semibold">{money(totalUsedPrincipal)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {money(totalAvailableLimit)} available remaining
          </p>
        </Panel>
        <Panel className="py-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            10-Year Revolving Term
          </p>
          <p className="mt-1 text-sm font-semibold text-primary">
            Available: <span className="num">{money(totalAvailableLimit)}</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Draw to bank, pay 6m/12m interest, settle &amp; re-issue
          </p>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-4">
          {orderedLimits.length === 0 && (
            <Panel>
              <div className="flex items-start gap-3">
                <Sprout className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">No crop limits or revolving agricultural loans yet.</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Add a 10-year revolving crop limit on the right. Leave the annual interest rate
                    blank if you want Ledgerly to auto-calculate the implied rate when you record an
                    interest payment.
                  </p>
                </div>
              </div>
            </Panel>
          )}

          {orderedLimits.map((cl) => {
            const sanctioned = cropLimitSanctionedLimit(cl);
            const usedPrincipal = cropLimitUsedPrincipal(cl);
            const availableLimit = cropLimitAvailableLimit(cl);
            const revolvingYears = cl.revolvingYears ?? DEFAULT_CROP_REVOLVING_YEARS;
            const expiryDate = cropLimitExpiryDate(cl);
            const isSettled = cl.status === "settled" && usedPrincipal <= 0;
            const nextInterestDue = cropLimitNextInterestDueDate(cl);
            const rateInfo = cropLimitDisplayRate(cl);
            const estAccrued =
              usedPrincipal > 0 && rateInfo
                ? calculateCropAccruedInterest(
                    usedPrincipal,
                    rateInfo.rate,
                    cl.interestStartDate,
                    todayStr,
                  )
                : 0;
            const totalInterestPaid =
              cl.payments.reduce((s, p) => s + Math.round(p.interestPaid * 100), 0) / 100;

            return (
              <Panel key={cl.id}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-xl font-semibold">
                        <InlineRename
                          value={cl.name}
                          onRename={(next) =>
                            update((d) => ({
                              ...d,
                              cropLimits: (d.cropLimits ?? []).map((x) =>
                                x.id === cl.id ? { ...x, name: next } : x,
                              ),
                            }))
                          }
                        />
                      </h2>
                      <Badge variant="secondary">{revolvingYears}-Year Revolving</Badge>
                      <Badge variant="outline">{cl.cycleMonths}-Mo Interest Cycle</Badge>
                      {(cl.cycleNumber ?? 1) > 1 && (
                        <Badge variant="outline">Cycle #{cl.cycleNumber}</Badge>
                      )}
                      <Badge
                        variant={!isSettled ? "default" : "secondary"}
                        className={isSettled ? "opacity-80" : ""}
                      >
                        {!isSettled ? "Active" : "Settled"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {cl.lender ? `${cl.lender} · ` : ""}
                      {isSettled && cl.settledDate ? (
                        <>
                          Settled <span className="num">{cl.settledDate}</span> · Valid until{" "}
                          <span className="num">{expiryDate}</span>
                        </>
                      ) : (
                        <>
                          Started <span className="num">{cl.startDate}</span> · Expires{" "}
                          <span className="num">{expiryDate}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">
                      Used Principal
                    </p>
                    <p
                      className={`num text-2xl font-semibold ${
                        usedPrincipal <= 0 ? "text-muted-foreground" : ""
                      }`}
                    >
                      {money(usedPrincipal)}
                    </p>
                    <p className="num text-[11px] text-muted-foreground">
                      Available {money(availableLimit)} / {money(sanctioned)}
                    </p>
                  </div>
                </div>

                <section
                  aria-label="Limit Summary"
                  className="mt-4 overflow-hidden rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-card"
                >
                  <div className="-mx-4 -mt-4 mb-3 border-b border-slate-200 bg-slate-100/80 px-4 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      Limit Summary
                    </h3>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs text-muted-foreground">Total Sanctioned Limit</dt>
                      <dd className="num font-semibold">{money(sanctioned)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Used Principal</dt>
                      <dd className="num font-semibold">{money(usedPrincipal)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Available Remaining Limit</dt>
                      <dd className="num font-semibold text-primary">{money(availableLimit)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        {revolvingYears}-Year Revolving Term
                      </dt>
                      <dd className="num text-xs font-semibold">
                        {cl.startDate} → {expiryDate}
                      </dd>
                    </div>
                  </dl>
                  <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-200/80 pt-3 text-sm sm:grid-cols-4 dark:border-slate-700/80">
                    <div>
                      <dt className="text-xs text-muted-foreground">Annual Rate</dt>
                      <dd className="num font-medium">
                        {rateInfo ? (
                          <>
                            {rateInfo.rate.toFixed(2)}%{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              ({rateInfo.source === "implied" ? "implied" : "stated"})
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-normal text-muted-foreground">
                            Auto on payment
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Interest Start</dt>
                      <dd className="num font-medium">{cl.interestStartDate}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Next 6-Mo Due</dt>
                      <dd className="num font-medium">
                        {usedPrincipal > 0 ? nextInterestDue : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        {usedPrincipal > 0 && rateInfo ? "Est. Accrued Int." : "Interest Paid"}
                      </dt>
                      <dd className="num font-medium">
                        {usedPrincipal > 0 && rateInfo
                          ? money(estAccrued)
                          : money(totalInterestPaid)}
                      </dd>
                    </div>
                  </dl>
                </section>

                <section
                  aria-label="Action Controls"
                  className="mt-4 overflow-hidden rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-card"
                >
                  <div className="-mx-4 -mt-4 mb-3 border-b border-slate-200 bg-slate-100/80 px-4 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      Action Controls
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={availableLimit <= 0}
                      onClick={() => setModal({ kind: "transfer", limit: cl })}
                    >
                      <ArrowDownToLine className="size-4" /> Transfer to Account
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={usedPrincipal <= 0}
                      onClick={() => setModal({ kind: "interest", limit: cl })}
                    >
                      <CalendarClock className="size-4" /> Pay Interest Only
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={usedPrincipal <= 0 ? "outline" : "default"}
                      disabled={usedPrincipal <= 0}
                      onClick={() => setModal({ kind: "settle", limit: cl })}
                    >
                      Settle Limit
                    </Button>
                    {isSettled && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          update((d) => renewCropLimit(d, cl.id, todayStr));
                          toast.success(
                            `Re-issued "${cl.name}" (${money(sanctioned)}) for next ${revolvingYears}-year revolving term`,
                          );
                        }}
                      >
                        <RefreshCw className="size-4" /> Re-issue
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void downloadCropLimitPdf(data, cl)}
                    >
                      <Printer className="size-4" /> Print / Download PDF
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditId(cl.id);
                        setForm({
                          name: cl.name,
                          lender: cl.lender ?? "",
                          principalLimit: formatMoneyInput(sanctioned),
                          revolvingYears: String(revolvingYears),
                          cycleMonths: cl.cycleMonths,
                          startDate: cl.startDate,
                          expiryDate,
                          annualInterestRate:
                            cl.annualInterestRate !== undefined
                              ? String(cl.annualInterestRate)
                              : "",
                        });
                        requestAnimationFrame(() => {
                          const container = formRef.current;
                          if (!container) return;
                          container.scrollIntoView?.({ behavior: "smooth", block: "center" });
                          const firstInput = container.querySelector<HTMLElement>(
                            "input:not([disabled]):not([type='hidden']), select:not([disabled])",
                          );
                          firstInput?.focus?.({ preventScroll: true });
                        });
                      }}
                    >
                      {t("edit")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={async () => {
                        if (
                          !(await ask({
                            title: `Delete "${cl.name}"?`,
                            description: "It will stay in the Trashbin for 15 days.",
                          }))
                        )
                          return;
                        update((d) => moveToTrash(d, "cropLimit", cl.id));
                        if (editId === cl.id) {
                          setEditId(null);
                          setForm(makeBlankForm());
                        }
                        toast("Crop limit moved to Trashbin");
                      }}
                    >
                      {t("delete")}
                    </Button>
                  </div>
                </section>

                <section
                  aria-label="Individual Transaction History"
                  className="mt-4 overflow-hidden rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-card"
                >
                  <div className="-mx-4 -mt-4 mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/80 px-4 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      Individual Transaction History
                    </h3>
                    <span className="num text-xs text-muted-foreground">
                      {cl.payments.length} {cl.payments.length === 1 ? "entry" : "entries"} ·{" "}
                      {money(totalInterestPaid)} interest paid
                    </span>
                  </div>
                  {cl.payments.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No transfers, interest payments, or settlements recorded yet.
                    </p>
                  ) : (
                    <ul>
                      {[...cl.payments].reverse().map((p) => {
                        const accName =
                          data.accounts.find((a) => a.id === p.accountId)?.name ??
                          "Deleted account";
                        return (
                          <li
                            key={p.id}
                            className="mb-2 last:mb-0 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-300 bg-slate-50/50 p-3 text-xs dark:border-slate-700 dark:bg-slate-900/40"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="outline" className="text-[10px] font-semibold">
                                  {p.type === "transfer"
                                    ? "Transferred to Account"
                                    : p.type === "interest_only"
                                      ? "Interest Only"
                                      : "Settled"}
                                </Badge>
                                <span className="num font-medium text-muted-foreground">
                                  {formatTxDateTime(p.date, p.time)}
                                </span>
                                {p.impliedAnnualRate !== undefined && (
                                  <span className="num font-medium text-primary">
                                    · {p.impliedAnnualRate.toFixed(2)}% APR
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-muted-foreground">
                                {p.accountId && (
                                  <span>
                                    {p.type === "transfer" ? "Deposited to" : "Paid via"}{" "}
                                    <span className="font-medium text-foreground">{accName}</span>
                                  </span>
                                )}
                                {p.nextInterestStartDate && (
                                  <span>· Reset start → {p.nextInterestStartDate}</span>
                                )}
                                {p.note && <span>· {p.note}</span>}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className="num text-sm font-semibold">
                                {p.type === "transfer"
                                  ? `+${money(p.principalPaid)} drawn`
                                  : p.principalPaid > 0
                                    ? `${money(p.totalPaid)} (${money(p.principalPaid)} + ${money(p.interestPaid)} int)`
                                    : `${money(p.interestPaid)} int`}
                              </span>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs"
                                aria-label={`Edit payment ${p.date}`}
                                onClick={() => setEditPayment({ limitId: cl.id, paymentId: p.id })}
                              >
                                <Pencil className="size-3" /> Edit
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs text-destructive"
                                aria-label={`Delete payment ${p.date}`}
                                onClick={async () => {
                                  if (!canDeleteCropLimitPayment(cl, p.id)) {
                                    toast.error(
                                      "Settlements in this cycle depend on this transfer. Delete or adjust those settlements first.",
                                    );
                                    return;
                                  }
                                  if (
                                    !(await ask({
                                      title:
                                        p.type === "transfer"
                                          ? "Delete crop limit transfer?"
                                          : "Delete crop loan payment?",
                                      description:
                                        p.type === "transfer"
                                          ? `This removes the transfer from ${cl.name}, deletes its linked deposit transaction from Transactions, and removes ${money(p.totalPaid)} from the linked account.`
                                          : `This removes the payment from ${cl.name}, deletes its linked transaction from Transactions, and restores ${money(p.totalPaid)} to the linked account.`,
                                    }))
                                  )
                                    return;
                                  update((d) => deleteCropLimitPayment(d, cl.id, p.id));
                                  toast.success(
                                    p.type === "transfer"
                                      ? "Crop limit transfer deleted and account balance adjusted"
                                      : "Crop loan payment deleted and account balance restored",
                                  );
                                }}
                              >
                                <Trash2 className="size-3" /> Delete
                              </Button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </Panel>
            );
          })}
        </div>

        <div ref={formRef} className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <Panel
            title={editId ? "Edit crop limit" : "New crop limit"}
            className="lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto"
          >
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="crop-name">Limit Name</Label>
                <Input
                  id="crop-name"
                  placeholder="e.g. KCC Crop Limit"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="crop-lender">Bank / Lender (optional)</Label>
                <Input
                  id="crop-lender"
                  placeholder="e.g. Agri Bank"
                  value={form.lender}
                  onChange={(e) => setForm({ ...form, lender: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-principal" required>
                  Total Sanctioned Limit
                </FieldLabel>
                <MoneyInput
                  id="crop-principal"
                  min="0.01"
                  value={form.principalLimit}
                  onValueChange={(val) => setForm({ ...form, principalLimit: val })}
                />
                {sanctionedBelowUsed && (
                  <p className="text-xs text-loss">
                    Sanctioned limit cannot be less than currently used principal (
                    {money(editingUsedPrincipal)}).
                  </p>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="crop-start" required>
                    Start Date
                  </FieldLabel>
                  <Input
                    id="crop-start"
                    type="date"
                    value={form.startDate}
                    onChange={(e) => {
                      const nextStart = e.target.value;
                      setForm({
                        ...form,
                        startDate: nextStart,
                        expiryDate: nextStart
                          ? addYearsYmd(nextStart, parsedYears)
                          : form.expiryDate,
                      });
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="crop-years">Revolving Term (Years)</Label>
                  <Input
                    id="crop-years"
                    type="number"
                    min="1"
                    max="30"
                    className="num"
                    value={form.revolvingYears}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      const n = Number(nextVal);
                      const years = Number.isFinite(n) && n > 0 ? Math.round(n) : 10;
                      setForm({
                        ...form,
                        revolvingYears: nextVal,
                        expiryDate: form.startDate
                          ? addYearsYmd(form.startDate, years)
                          : form.expiryDate,
                      });
                    }}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-expiry" required>
                  Expiry / Renewal Date
                </FieldLabel>
                <Input
                  id="crop-expiry"
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Defaults to Start Date + 10 years; adjust manually if your bank sets another date.
                </p>
                {!datesValid && (
                  <p className="text-xs text-loss">Expiry date must be on or after Start Date.</p>
                )}
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-cycle" required>
                  Interest Billing Cycle
                </FieldLabel>
                <div
                  id="crop-cycle"
                  className="grid grid-cols-2 gap-2 rounded-lg border border-slate-300 bg-slate-100 p-1.5 dark:border-slate-700 dark:bg-slate-900/70"
                >
                  {([6, 12] as const).map((months) => (
                    <button
                      key={months}
                      type="button"
                      onClick={() => setForm({ ...form, cycleMonths: months })}
                      className={`rounded-md border-2 px-3 py-1.5 text-sm font-semibold transition ${
                        form.cycleMonths === months
                          ? "border-transparent bg-gradient-to-r from-slate-800 via-blue-900 to-sky-900 text-white shadow-sm"
                          : "border-slate-600 bg-slate-200 text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                      }`}
                    >
                      {months} Months
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="crop-rate">Annual Interest Rate (% — optional)</Label>
                <Input
                  id="crop-rate"
                  type="number"
                  step="0.01"
                  min="0"
                  className="num"
                  placeholder="Leave blank to auto-calculate"
                  value={form.annualInterestRate}
                  onChange={(e) => setForm({ ...form, annualInterestRate: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  Leave blank to auto-calculate and display the implied annual rate when you enter
                  an interest payment.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 lg:sticky lg:bottom-0 lg:-mx-5 lg:-mb-5 lg:mt-2 lg:border-t lg:border-border lg:bg-card/95 lg:px-5 lg:py-3 lg:backdrop-blur">
                <Button
                  onClick={save}
                  disabled={
                    !(parsedPrincipal > 0) || !datesValid || !rateValid || sanctionedBelowUsed
                  }
                >
                  {editId ? t("save") : "Add Crop Limit"}
                </Button>
                {editId && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditId(null);
                      setForm(makeBlankForm());
                    }}
                  >
                    {t("cancel")}
                  </Button>
                )}
              </div>
            </div>
          </Panel>
        </div>
      </div>

      <CropLimitActionDialog modal={modal} onClose={() => setModal(null)} />
      <CropLimitPaymentEditDialog target={editPayment} onClose={() => setEditPayment(null)} />
    </>
  );
}

function CropLimitActionDialog({ modal, onClose }: { modal: ActionModal; onClose: () => void }) {
  return (
    <Dialog
      open={!!modal}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="block max-h-[85vh] supports-[height:100dvh]:max-h-[85dvh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto overscroll-contain p-0">
        <DialogHeader className="border-b border-border px-5 py-4 pr-12 text-left">
          <DialogTitle>
            {modal?.kind === "transfer"
              ? "Transfer to Account"
              : modal?.kind === "interest"
                ? "Pay Interest Only"
                : "Settle Limit"}
          </DialogTitle>
        </DialogHeader>
        {modal && (
          <CropLimitActionForm
            key={`${modal.kind}-${modal.limit.id}`}
            kind={modal.kind}
            limit={modal.limit}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CropLimitActionForm({
  kind,
  limit,
  onClose,
}: {
  kind: "transfer" | "interest" | "settle";
  limit: CropLimit;
  onClose: () => void;
}) {
  const { data, update } = useFinance();
  const { t } = useT();
  const initDate = today();
  const paymentAccounts = visibleAccounts(data).filter(
    (a) => !isLongTermDebt(a) && a.type !== "receivable",
  );
  const sanctioned = cropLimitSanctionedLimit(limit);
  const usedPrincipal = cropLimitUsedPrincipal(limit);
  const availableLimit = cropLimitAvailableLimit(limit);
  const knownRate = cropLimitDisplayRate(limit)?.rate;
  const defaultInterest =
    kind !== "transfer" && knownRate
      ? calculateCropAccruedInterest(usedPrincipal, knownRate, limit.interestStartDate, initDate)
      : 0;

  const [paymentDate, setPaymentDate] = useState(initDate);
  const [paymentTime, setPaymentTime] = useState(() => nowTime());
  const [accountId, setAccountId] = useState("");
  const [principalAmount, setPrincipalAmount] = useState(() =>
    kind === "transfer" ? formatMoneyInput(availableLimit) : formatMoneyInput(usedPrincipal),
  );
  const [interestAmount, setInterestAmount] = useState(
    defaultInterest > 0 ? formatMoneyInput(defaultInterest) : "0.00",
  );
  const [timeframeMode, setTimeframeMode] = useState<"auto" | "6" | "12">("auto");
  const [note, setNote] = useState("");
  const submittedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const container = containerRef.current;
      if (!container) return;
      container.scrollIntoView?.({ behavior: "smooth", block: "center" });
      const firstInput = container.querySelector<HTMLElement>(
        "input:not([disabled]):not([type='hidden']), select:not([disabled])",
      );
      firstInput?.focus?.({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const parsedPrincipal = Math.round((Number(principalAmount) || 0) * 100) / 100;
  const parsedInterest = Math.round((Number(interestAmount) || 0) * 100) / 100;
  const parsedPrincipalCents = cents(parsedPrincipal);
  const usedPrincipalCents = cents(usedPrincipal);
  const availableLimitCents = cents(availableLimit);
  const sanctionedCents = cents(sanctioned);

  const fallbackMonths = kind === "interest" ? 6 : limit.cycleMonths;
  const overrideMonths = timeframeMode === "auto" ? undefined : Number(timeframeMode);
  const tf = cropLimitTimeframe(limit.interestStartDate, paymentDate, fallbackMonths);
  const impliedRate =
    kind === "transfer"
      ? null
      : calculateImpliedAnnualRate({
          principalLimit: usedPrincipal,
          interestAmount: parsedInterest,
          startDate: limit.interestStartDate,
          endDate: paymentDate,
          fallbackMonths,
          ...(overrideMonths ? { overrideMonths } : {}),
        });

  const handleDateChange = (nextDate: string) => {
    setPaymentDate(nextDate);
    if (kind !== "transfer" && knownRate && nextDate) {
      const recalc = calculateCropAccruedInterest(
        usedPrincipal,
        knownRate,
        limit.interestStartDate,
        nextDate,
      );
      if (recalc > 0) setInterestAmount(formatMoneyInput(recalc));
    }
  };

  const nextCycleDue = paymentDate
    ? cropLimitNextInterestDueDate({ interestStartDate: paymentDate })
    : "—";

  const transferValid =
    kind !== "transfer" ||
    (parsedPrincipalCents > 0 && parsedPrincipalCents <= availableLimitCents);
  const principalAmountValid =
    kind !== "settle" || (parsedPrincipalCents > 0 && parsedPrincipalCents <= usedPrincipalCents);
  const accountValid = !!accountId && data.accounts.some((a) => a.id === accountId);

  const usedAfterTransfer =
    Math.min(sanctionedCents, usedPrincipalCents + Math.max(0, parsedPrincipalCents)) / 100;
  const availableAfterTransfer =
    Math.max(0, availableLimitCents - Math.max(0, parsedPrincipalCents)) / 100;

  const totalSettleAmount =
    (Math.max(0, parsedPrincipalCents) + cents(Math.max(0, parsedInterest))) / 100;
  const remainingAfterSettle =
    Math.max(0, usedPrincipalCents - Math.max(0, parsedPrincipalCents)) / 100;
  const availableAfterSettle =
    Math.min(sanctionedCents, availableLimitCents + Math.max(0, parsedPrincipalCents)) / 100;

  return (
    <div ref={containerRef}>
      <div data-testid="crop-modal-scroll-body" className="space-y-4 px-5 py-4">
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{limit.name}</span>
            <span className="num font-semibold">
              {kind === "transfer"
                ? `Available: ${money(availableLimit)}`
                : `Used: ${money(usedPrincipal)}`}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Sanctioned <span className="num">{money(sanctioned)}</span> · Used{" "}
            <span className="num">{money(usedPrincipal)}</span> · Available{" "}
            <span className="num">{money(availableLimit)}</span>
          </p>
        </div>

        {kind === "transfer" ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-date" required>
                  Transfer Date
                </FieldLabel>
                <Input
                  id="crop-action-date"
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="crop-action-time">Transfer Time</Label>
                <Input
                  id="crop-action-time"
                  type="time"
                  className="num"
                  value={paymentTime}
                  onChange={(e) => setPaymentTime(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-transfer-amount" required>
                  Transfer Amount
                </FieldLabel>
                <MoneyInput
                  id="crop-action-transfer-amount"
                  min="0.01"
                  max={formatMoneyInput(availableLimit)}
                  value={principalAmount}
                  onValueChange={setPrincipalAmount}
                />
                <p className="text-xs text-muted-foreground">
                  Max available limit:{" "}
                  <span className="num font-medium">{money(availableLimit)}</span>
                </p>
                {!transferValid && (
                  <p className="text-xs text-loss">
                    Amount must be greater than zero and cannot exceed {money(availableLimit)}.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-account" required>
                  Deposit To Account
                </FieldLabel>
                <NativeSelect
                  id="crop-action-account"
                  required
                  aria-required="true"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                >
                  <option value="">Select account…</option>
                  {paymentAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </NativeSelect>
                {!accountValid && (
                  <p className="text-xs text-loss">
                    {paymentAccounts.length === 0
                      ? "Add a bank, cash, or card account first."
                      : "Deposit To Account is required."}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
              <p className="text-xs text-muted-foreground">
                After transfer · Used Principal:{" "}
                <span className="num font-medium text-foreground">{money(usedAfterTransfer)}</span>{" "}
                · Available Remaining Limit:{" "}
                <span className="num font-medium text-primary">
                  {money(availableAfterTransfer)}
                </span>
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-date" required>
                  Payment Date
                </FieldLabel>
                <Input
                  id="crop-action-date"
                  type="date"
                  value={paymentDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="crop-action-time">Payment Time</Label>
                <Input
                  id="crop-action-time"
                  type="time"
                  className="num"
                  value={paymentTime}
                  onChange={(e) => setPaymentTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="crop-action-tf">Timeframe Basis</Label>
                <NativeSelect
                  id="crop-action-tf"
                  value={timeframeMode}
                  onChange={(e) => setTimeframeMode(e.target.value as "auto" | "6" | "12")}
                >
                  <option value="auto">
                    Auto (
                    {tf.days > 0
                      ? `${tf.days} days / ${tf.months} mo`
                      : `${fallbackMonths} mo cycle`}
                    )
                  </option>
                  <option value="6">6 Months</option>
                  <option value="12">12 Months</option>
                </NativeSelect>
              </div>
            </div>

            {kind === "settle" && (
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-principal" required>
                  Settle Principal Amount
                </FieldLabel>
                <MoneyInput
                  id="crop-action-principal"
                  min="0.01"
                  max={formatMoneyInput(usedPrincipal)}
                  value={principalAmount}
                  onValueChange={setPrincipalAmount}
                />
                <p className="text-xs text-muted-foreground">
                  Enter a partial installment or full used principal (max{" "}
                  <span className="num font-medium">{money(usedPrincipal)}</span>).
                </p>
                {!principalAmountValid && (
                  <p className="text-xs text-loss">
                    Amount must be greater than zero and cannot exceed {money(usedPrincipal)}.
                  </p>
                )}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-interest" required={kind === "interest"}>
                  {kind === "interest" ? "Interest Payment Amount" : "Remaining Interest Amount"}
                </FieldLabel>
                <MoneyInput
                  id="crop-action-interest"
                  min={kind === "interest" ? "0.01" : "0"}
                  value={interestAmount}
                  onValueChange={setInterestAmount}
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-account" required>
                  Pay From Account
                </FieldLabel>
                <NativeSelect
                  id="crop-action-account"
                  required
                  aria-required="true"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                >
                  <option value="">Select account…</option>
                  {paymentAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </NativeSelect>
                {!accountValid && (
                  <p className="text-xs text-loss">
                    {paymentAccounts.length === 0
                      ? "Add a bank, cash, or card account first."
                      : "Pay From Account is required."}
                  </p>
                )}
              </div>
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
              {kind === "interest" ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  Used principal remains{" "}
                  <span className="num font-medium">{money(usedPrincipal)}</span>. Interest start
                  date resets to <span className="num font-medium">{paymentDate || "—"}</span> (next
                  6-month due: <span className="num font-medium">{nextCycleDue}</span>).
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">
                  Payment total:{" "}
                  <span className="num font-medium">
                    {money(Math.max(0, parsedPrincipal))} principal +{" "}
                    {money(Math.max(0, parsedInterest))} interest = {money(totalSettleAmount)}
                  </span>{" "}
                  · Remaining used principal:{" "}
                  <span className="num font-medium">{money(remainingAfterSettle)}</span> · Available
                  limit: <span className="num font-medium">{money(availableAfterSettle)}</span>
                </p>
              )}
            </div>
          </>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="crop-action-note">Note (optional)</Label>
          <Input
            id="crop-action-note"
            placeholder="Receipt ref, bank transfer, or cycle note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      <div
        data-testid="crop-modal-footer"
        className="sticky bottom-0 z-10 border-t border-border bg-background/95 px-5 py-3.5 backdrop-blur"
      >
        {kind === "transfer" ? (
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={!paymentDate || !transferValid || !accountValid}
              onClick={() => {
                if (submittedRef.current) return;
                if (!paymentDate || !transferValid || !accountValid) return;
                submittedRef.current = true;
                update((d) =>
                  transferCropLimitToAccount(d, {
                    limitId: limit.id,
                    date: paymentDate,
                    ...(paymentTime ? { time: paymentTime } : {}),
                    amount: parsedPrincipal,
                    accountId,
                    ...(note.trim() ? { note: note.trim() } : {}),
                  }),
                );
                toast.success(
                  `Transferred ${money(parsedPrincipal)} from ${limit.name} (${money(availableAfterTransfer)} available remaining)`,
                );
                onClose();
              }}
            >
              Transfer to Account
            </Button>
          </div>
        ) : kind === "interest" ? (
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={!paymentDate || !(parsedInterest > 0) || !accountValid}
              onClick={() => {
                if (submittedRef.current) return;
                if (!paymentDate || !(parsedInterest > 0) || !accountValid) return;
                submittedRef.current = true;
                update((d) =>
                  payCropLimitInterest(d, {
                    limitId: limit.id,
                    date: paymentDate,
                    ...(paymentTime ? { time: paymentTime } : {}),
                    interestAmount: parsedInterest,
                    accountId,
                    ...(overrideMonths ? { overrideMonths } : {}),
                    ...(note.trim() ? { note: note.trim() } : {}),
                  }),
                );
                toast.success(
                  "Interest recorded, transaction logged, and next 6-month cycle reset",
                );
                onClose();
              }}
            >
              Pay Interest Only
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={
                !paymentDate || !principalAmountValid || parsedInterest < 0 || !accountValid
              }
              onClick={() => {
                if (submittedRef.current) return;
                if (!paymentDate || !principalAmountValid || parsedInterest < 0 || !accountValid)
                  return;
                submittedRef.current = true;
                update((d) =>
                  settleCropLimit(d, {
                    limitId: limit.id,
                    date: paymentDate,
                    ...(paymentTime ? { time: paymentTime } : {}),
                    principalAmount: parsedPrincipal,
                    interestAmount: Math.max(0, parsedInterest),
                    accountId,
                    ...(overrideMonths ? { overrideMonths } : {}),
                    ...(note.trim() ? { note: note.trim() } : {}),
                  }),
                );
                toast.success(
                  remainingAfterSettle === 0
                    ? `Settled ${limit.name} (${money(totalSettleAmount)}) — used principal cleared to ${money(0)}`
                    : `Recorded ${money(totalSettleAmount)} installment on ${limit.name} (${money(remainingAfterSettle)} used remaining)`,
                );
                onClose();
              }}
            >
              Settle Limit
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
