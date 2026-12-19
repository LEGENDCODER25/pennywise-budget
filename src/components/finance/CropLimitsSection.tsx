import { useRef, useState } from "react";
import {
  ArrowDownToLine,
  CalendarClock,
  Pencil,
  Percent,
  Plus,
  Printer,
  RefreshCw,
  Sprout,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import { Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import {
  CropLimitPaymentEditDialog,
  type CropLimitPaymentEditTarget,
} from "@/components/finance/CropLimitPaymentEditDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { MoneyInput, formatMoneyInput, parseMoneyValue } from "@/components/finance/MoneyInput";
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
  deleteCropLimit,
  deleteCropLimitPayment,
  formatTxDateTime,
  isLongTermDebt,
  money,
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
import { formatLang, useT } from "@/lib/i18n";
import { isRegularDepositAccount } from "@/lib/transaction-links";

interface CropForm {
  name: string;
  lender: string;
  principalLimit: string;
  revolvingYears: string;
  cycleMonths: CropCycleMonths;
  startDate: string;
  expiryDate: string;
  annualInterestRate: string;
  transferAccountId: string;
  transferAmount: string;
}

const makeBlankForm = (): CropForm => {
  const start = today();
  return {
    name: "",
    lender: "",
    principalLimit: "0",
    revolvingYears: String(DEFAULT_CROP_REVOLVING_YEARS),
    cycleMonths: 12,
    startDate: start,
    expiryDate: addYearsYmd(start, DEFAULT_CROP_REVOLVING_YEARS),
    annualInterestRate: "",
    transferAccountId: "",
    transferAmount: "",
  };
};

type ActionModal =
  | { kind: "transfer"; limit: CropLimit }
  | { kind: "interest"; limit: CropLimit }
  | { kind: "settle"; limit: CropLimit }
  | null;

export function CropLimitsSection({
  createOpen,
  onCreateOpenChange,
}: {
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
} = {}) {
  const { data, update } = useFinance();
  const { t, tf, lang } = useT();
  const ask = useConfirm();
  const [form, setForm] = useState<CropForm>(() => makeBlankForm());
  const [editId, setEditId] = useState<string | null>(null);
  const [internalCreateOpen, setInternalCreateOpen] = useState(false);
  const isCreateOpen = onCreateOpenChange ? !!createOpen : internalCreateOpen;
  const setCreateOpen = (open: boolean) => {
    if (onCreateOpenChange) onCreateOpenChange(open);
    else setInternalCreateOpen(open);
  };
  const [modal, setModal] = useState<ActionModal>(null);
  const [editPayment, setEditPayment] = useState<CropLimitPaymentEditTarget | null>(null);

  const limits = data.cropLimits ?? [];
  const activeLimits = limits.filter((c) => c.status === "active");
  const settledLimits = limits.filter((c) => c.status === "settled");
  const orderedLimits = [...activeLimits, ...settledLimits];

  const totalSanctioned = limits.reduce((s, c) => s + cents(cropLimitSanctionedLimit(c)), 0) / 100;
  const totalUsedPrincipal = limits.reduce((s, c) => s + cents(cropLimitUsedPrincipal(c)), 0) / 100;
  const totalAvailableLimit =
    limits.reduce((s, c) => s + cents(cropLimitAvailableLimit(c)), 0) / 100;

  const transferAccountOptions = visibleAccounts(data).filter(isRegularDepositAccount);
  const parsedPrincipal = parseMoneyValue(form.principalLimit);
  const parsedYearsRaw = parseFloat(form.revolvingYears);
  const parsedYears =
    Number.isFinite(parsedYearsRaw) && parsedYearsRaw > 0
      ? Math.round(parsedYearsRaw)
      : DEFAULT_CROP_REVOLVING_YEARS;
  const parsedRateRaw = form.annualInterestRate.trim();
  const parsedRate = parsedRateRaw === "" ? undefined : parseFloat(parsedRateRaw);
  const rateValid = parsedRate === undefined || (Number.isFinite(parsedRate) && parsedRate >= 0);
  const editingLimit = editId ? limits.find((c) => c.id === editId) : undefined;
  const editingUsedPrincipal = editingLimit ? cropLimitUsedPrincipal(editingLimit) : 0;
  const sanctionedBelowUsed =
    !!editingLimit && cents(parsedPrincipal) < cents(editingUsedPrincipal);
  const datesValid = !!form.startDate && (!form.expiryDate || form.expiryDate >= form.startDate);
  const effectiveTransferAccountId = form.transferAccountId;
  const requireDepositAccount = !editId;
  const depositAccountValid =
    !requireDepositAccount ||
    (!!effectiveTransferAccountId &&
      transferAccountOptions.some((a) => a.id === effectiveTransferAccountId));
  const immediateTransferSelected = !editId && !!effectiveTransferAccountId;
  const rawImmediateTransferStr =
    form.transferAmount.trim() !== "" ? form.transferAmount : form.principalLimit;
  const parsedImmediateTransfer = immediateTransferSelected
    ? parseMoneyValue(rawImmediateTransferStr)
    : 0;
  const immediateTransferValid =
    !immediateTransferSelected ||
    (parsedImmediateTransfer >= 0 && cents(parsedImmediateTransfer) <= cents(parsedPrincipal));

  const save = () => {
    if (
      !(parsedPrincipal > 0) ||
      !datesValid ||
      !rateValid ||
      sanctionedBelowUsed ||
      !depositAccountValid ||
      !immediateTransferValid
    )
      return;
    const cleanName = form.name.trim() || "Crop Limit";
    const cleanLender = form.lender.trim();
    const existing = editingLimit;
    const preservedUsed = existing ? cropLimitUsedPrincipal(existing) : 0;
    const computedExpiry =
      form.expiryDate && /^\d{4}-\d{2}-\d{2}$/.test(form.expiryDate)
        ? form.expiryDate
        : addYearsYmd(form.startDate, parsedYears);
    const nextId = existing?.id ?? uid();
    const nextItem: CropLimit = {
      id: nextId,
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
    update((d) => {
      const withLimit = {
        ...d,
        cropLimits: editId
          ? (d.cropLimits ?? []).map((c) => (c.id === editId ? nextItem : c))
          : [...(d.cropLimits ?? []), nextItem],
      };
      if (immediateTransferSelected && effectiveTransferAccountId && parsedImmediateTransfer > 0) {
        return transferCropLimitToAccount(withLimit, {
          limitId: nextId,
          date: form.startDate,
          amount: parsedImmediateTransfer,
          accountId: effectiveTransferAccountId,
          note: "Initial crop limit transfer",
        });
      }
      return withLimit;
    });
    toast.success(editId ? t("cropLimitUpdatedToast") : t("cropLimitAddedToast"));
    setEditId(null);
    setForm(makeBlankForm());
    setCreateOpen(false);
  };

  const todayStr = today();

  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Panel className="py-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("totalSanctionedLimits")}
          </p>
          <p className="num mt-1 text-xl font-semibold">{money(totalSanctioned)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {tf("activeSettledSummary", {
              active: activeLimits.length,
              settled: settledLimits.length,
            })}
          </p>
        </Panel>
        <Panel className="py-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("usedCropPrincipal")}
          </p>
          <p className="num mt-1 text-xl font-semibold">{money(totalUsedPrincipal)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {tf("availableRemainingShort", { amount: money(totalAvailableLimit) })}
          </p>
        </Panel>
        <Panel className="py-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {t("tenYearRevolvingTerm")}
          </p>
          <p className="mt-1 text-sm font-semibold text-primary">
            {t("availableInline")} <span className="num">{money(totalAvailableLimit)}</span>
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{t("cropBannerHint")}</p>
        </Panel>
      </div>

      <div className="min-w-0 space-y-4">
        {orderedLimits.length === 0 && (
          <Panel>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <Sprout className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">{t("noCropLimitsYet")}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{t("noCropLimitsDesc")}</p>
                </div>
              </div>
              <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" /> {t("addCropLimitBtn")}
              </Button>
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
                    <Badge variant="secondary">
                      {tf("nYearRevolvingBadge", { years: revolvingYears })}
                    </Badge>
                    <Badge variant="outline">
                      {tf("nMoInterestCycleBadge", { months: cl.cycleMonths })}
                    </Badge>
                    {(cl.cycleNumber ?? 1) > 1 && (
                      <Badge variant="outline">
                        {tf("cycleNumBadge", { n: cl.cycleNumber ?? 1 })}
                      </Badge>
                    )}
                    <Badge
                      variant={!isSettled ? "default" : "secondary"}
                      className={isSettled ? "opacity-80" : ""}
                    >
                      {!isSettled ? t("activeWord") : t("settledWord")}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {cl.lender ? `${cl.lender} · ` : ""}
                    {isSettled && cl.settledDate ? (
                      <>
                        {formatLang("Settled", "ਨਿਪਟਾਰਾ", lang)}{" "}
                        <span className="num">{cl.settledDate}</span> ·{" "}
                        {formatLang("Valid until", "ਮਿਆਦ", lang)}{" "}
                        <span className="num">{expiryDate}</span>
                      </>
                    ) : (
                      <>
                        {formatLang("Started", "ਸ਼ੁਰੂ", lang)}{" "}
                        <span className="num">{cl.startDate}</span> ·{" "}
                        {formatLang("Expires", "ਮਿਆਦ", lang)}{" "}
                        <span className="num">{expiryDate}</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">
                    {t("usedPrincipalLabel")}
                  </p>
                  <p
                    className={`num text-2xl font-semibold ${
                      usedPrincipal <= 0 ? "text-muted-foreground" : ""
                    }`}
                  >
                    {money(usedPrincipal)}
                  </p>
                  <p className="num text-[11px] text-muted-foreground">
                    {formatLang("Available", "ਉਪਲਬਧ", lang)} {money(availableLimit)} /{" "}
                    {money(sanctioned)}
                  </p>
                </div>
              </div>

              <section
                aria-label={t("limitSummaryTitle")}
                className="mt-4 overflow-hidden rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-card"
              >
                <div className="-mx-4 -mt-4 mb-3 border-b border-slate-200 bg-slate-100/80 px-4 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    {t("limitSummaryTitle")}
                  </h3>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("totalSanctionedLimit")}</dt>
                    <dd className="num font-semibold">{money(sanctioned)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("usedPrincipalLabel")}</dt>
                    <dd className="num font-semibold">{money(usedPrincipal)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t("availableRemainingLimit")}
                    </dt>
                    <dd className="num font-semibold text-primary">{money(availableLimit)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {tf("nYearRevolvingTerm", { years: revolvingYears })}
                    </dt>
                    <dd className="num text-xs font-semibold">
                      {cl.startDate} → {expiryDate}
                    </dd>
                  </div>
                </dl>
                <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-200/80 pt-3 text-sm sm:grid-cols-4 dark:border-slate-700/80">
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("annualRateLabel")}</dt>
                    <dd className="num font-medium">
                      {rateInfo ? (
                        <>
                          {rateInfo.rate.toFixed(2)}%{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            ({rateInfo.source === "implied" ? t("impliedLabel") : t("statedLabel")})
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-normal text-muted-foreground">
                          {t("autoOnPayment")}
                        </span>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("interestStartLabel")}</dt>
                    <dd className="num font-medium">{cl.interestStartDate}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("next6MoDueLabel")}</dt>
                    <dd className="num font-medium">{usedPrincipal > 0 ? nextInterestDue : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {usedPrincipal > 0 && rateInfo
                        ? t("estAccruedIntLabel")
                        : t("interestPaidLabel")}
                    </dt>
                    <dd className="num font-medium">
                      {usedPrincipal > 0 && rateInfo ? money(estAccrued) : money(totalInterestPaid)}
                    </dd>
                  </div>
                </dl>
              </section>

              <section
                aria-label={t("actionControlsTitle")}
                className="mt-4 overflow-hidden rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-card"
              >
                <div className="-mx-4 -mt-4 mb-3 border-b border-slate-200 bg-slate-100/80 px-4 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    {t("actionControlsTitle")}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-2 border-slate-700 font-semibold dark:border-slate-300"
                    disabled={availableLimit <= 0}
                    onClick={() => setModal({ kind: "transfer", limit: cl })}
                  >
                    <ArrowDownToLine className="size-4" /> {t("transferToAccount")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-2 border-slate-700 font-semibold dark:border-slate-300"
                    disabled={usedPrincipal <= 0}
                    onClick={() => setModal({ kind: "interest", limit: cl })}
                  >
                    <CalendarClock className="size-4" /> {t("payInterestOnly")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={usedPrincipal <= 0 ? "outline" : "default"}
                    className="border-2 border-slate-800 font-semibold dark:border-slate-200"
                    disabled={usedPrincipal <= 0}
                    onClick={() => setModal({ kind: "settle", limit: cl })}
                  >
                    {t("settleLimit")}
                  </Button>
                  {isSettled && (
                    <Button
                      type="button"
                      size="sm"
                      className="border-2 border-slate-800 font-semibold dark:border-slate-200"
                      onClick={() => {
                        update((d) => renewCropLimit(d, cl.id, todayStr));
                        toast.success(
                          formatLang(
                            `Re-issued "${cl.name}" (${money(sanctioned)}) for next ${revolvingYears}-year revolving term`,
                            `"${cl.name}" (${money(sanctioned)}) ਅਗਲੀ ${revolvingYears}-ਸਾਲਾ ਰਿਵਾਲਵਿੰਗ ਮਿਆਦ ਲਈ ਮੁੜ-ਜਾਰੀ ਕੀਤਾ ਗਿਆ`,
                            lang,
                          ),
                        );
                      }}
                    >
                      <RefreshCw className="size-4" /> {t("reIssueBtn")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-2 border-slate-700 font-semibold dark:border-slate-300"
                    onClick={() => void downloadCropLimitPdf(data, cl)}
                  >
                    <Printer className="size-4" /> {t("printDownloadPdf")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-2 border-slate-700 font-semibold dark:border-slate-300"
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
                          cl.annualInterestRate !== undefined ? String(cl.annualInterestRate) : "",
                        transferAccountId: "",
                        transferAmount: "",
                      });
                    }}
                  >
                    {t("edit")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-2 border-destructive font-semibold text-destructive hover:bg-destructive/10"
                    onClick={async () => {
                      if (
                        !(await ask({
                          title: tf("deleteNamedTitle", { name: cl.name }),
                          description: t("cropDeleteCascadeDesc"),
                        }))
                      )
                        return;
                      update((d) => deleteCropLimit(d, cl.id));
                      if (editId === cl.id) {
                        setEditId(null);
                        setForm(makeBlankForm());
                      }
                      toast(t("cropLimitMovedTrashToast"));
                    }}
                  >
                    {t("delete")}
                  </Button>
                </div>
              </section>

              <section
                aria-label={t("individualTxHistoryTitle")}
                className="mt-4 overflow-hidden rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-card"
              >
                <div className="-mx-4 -mt-4 mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-100/80 px-4 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                    {t("individualTxHistoryTitle")}
                  </h3>
                  <span className="num text-xs text-muted-foreground">
                    {formatLang(
                      `${cl.payments.length} ${cl.payments.length === 1 ? "entry" : "entries"} · ${money(totalInterestPaid)} interest paid`,
                      `${cl.payments.length} ਐਂਟਰੀਆਂ · ${money(totalInterestPaid)} ਵਿਆਜ ਭਰਿਆ`,
                      lang,
                    )}
                  </span>
                </div>
                {cl.payments.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t("noCropEntriesYet")}</p>
                ) : (
                  <ul>
                    {[...cl.payments].reverse().map((p) => {
                      const accName =
                        data.accounts.find((a) => a.id === p.accountId)?.name ??
                        t("deletedAccount");
                      return (
                        <li
                          key={p.id}
                          className="mb-2 last:mb-0 flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-300 bg-slate-50/50 p-3 text-xs dark:border-slate-700 dark:bg-slate-900/40"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="outline" className="text-[10px] font-semibold">
                                {p.type === "transfer"
                                  ? t("cropBadgeTransfer")
                                  : p.type === "interest_only"
                                    ? t("cropBadgeInterestOnly")
                                    : t("cropBadgeSettled")}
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
                                  {p.type === "transfer"
                                    ? t("depositedToLabel")
                                    : t("paidViaLabel")}{" "}
                                  <span className="font-medium text-foreground">{accName}</span>
                                </span>
                              )}
                              {p.nextInterestStartDate && (
                                <span>
                                  {tf("resetStartPrefix", { date: p.nextInterestStartDate })}
                                </span>
                              )}
                              {p.note && <span>· {p.note}</span>}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="num text-sm font-semibold">
                              {p.type === "transfer"
                                ? tf("drawnAmount", { amount: money(p.principalPaid) })
                                : p.principalPaid > 0
                                  ? `${money(p.totalPaid)} (${money(p.principalPaid)} + ${money(p.interestPaid)} ${formatLang("int", "ਵਿਆਜ", lang)})`
                                  : `${money(p.interestPaid)} ${formatLang("int", "ਵਿਆਜ", lang)}`}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs"
                              aria-label={`Edit payment ${p.date}`}
                              onClick={() => setEditPayment({ limitId: cl.id, paymentId: p.id })}
                            >
                              <Pencil className="size-3" /> {t("edit")}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs text-destructive"
                              aria-label={`Delete payment ${p.date}`}
                              onClick={async () => {
                                if (!canDeleteCropLimitPayment(cl, p.id)) {
                                  toast.error(t("cropPaymentDeleteBlockedErr"));
                                  return;
                                }
                                if (
                                  !(await ask({
                                    title:
                                      p.type === "transfer"
                                        ? t("deleteCropTransferTitle")
                                        : t("deleteCropPaymentTitle"),
                                    description:
                                      p.type === "transfer"
                                        ? formatLang(
                                            `This removes the transfer from ${cl.name}, deletes its linked deposit transaction from Transactions, and removes ${money(p.totalPaid)} from the linked account.`,
                                            `ਇਹ ${cl.name} ਤੋਂ ਟ੍ਰਾਂਸਫਰ ਹਟਾਉਂਦਾ ਹੈ, ਲੈਣ-ਦੇਣ ਸੂਚੀ ਵਿੱਚੋਂ ਜੁੜਿਆ ਜਮ੍ਹਾ ਲੈਣ-ਦੇਣ ਮਿਟਾਉਂਦਾ ਹੈ, ਅਤੇ ਜੁੜੇ ਖਾਤੇ ਵਿੱਚੋਂ ${money(p.totalPaid)} ਘਟਾਉਂਦਾ ਹੈ।`,
                                            lang,
                                          )
                                        : formatLang(
                                            `This removes the payment from ${cl.name}, deletes its linked transaction from Transactions, and restores ${money(p.totalPaid)} to the linked account.`,
                                            `ਇਹ ${cl.name} ਤੋਂ ਭੁਗਤਾਨ ਹਟਾਉਂਦਾ ਹੈ, ਲੈਣ-ਦੇਣ ਸੂਚੀ ਵਿੱਚੋਂ ਜੁੜਿਆ ਲੈਣ-ਦੇਣ ਮਿਟਾਉਂਦਾ ਹੈ, ਅਤੇ ${money(p.totalPaid)} ਜੁੜੇ ਖਾਤੇ ਵਿੱਚ ਬਹਾਲ ਕਰਦਾ ਹੈ।`,
                                            lang,
                                          ),
                                  }))
                                )
                                  return;
                                update((d) => deleteCropLimitPayment(d, cl.id, p.id));
                                toast.success(
                                  p.type === "transfer"
                                    ? t("cropTransferDeletedToast")
                                    : t("cropPaymentDeletedToast"),
                                );
                              }}
                            >
                              <Trash2 className="size-3" /> {t("delete")}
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

      <Dialog
        open={isCreateOpen || !!editId}
        onOpenChange={(open) => {
          if (!open) {
            setEditId(null);
            setForm(makeBlankForm());
            setCreateOpen(false);
          }
        }}
      >
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editId ? t("editCropLimitTitle") : t("newCropLimitTitle")}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-3">
            <div
              className="flex flex-col items-center border-0 bg-transparent p-0 py-1 text-center shadow-none"
              data-testid="crop-amount-section"
            >
              <FieldLabel
                htmlFor="crop-principal"
                required
                className="justify-center text-xs font-medium uppercase tracking-wider text-muted-foreground"
              >
                {t("totalSanctionedLimit")}
              </FieldLabel>
              <MoneyInput
                id="crop-principal"
                autoFocus
                min="0.01"
                step="0.01"
                value={form.principalLimit}
                onValueChange={(val) =>
                  setForm({
                    ...form,
                    principalLimit: val,
                    ...(form.transferAccountId &&
                    (!form.transferAmount || form.transferAmount === form.principalLimit)
                      ? { transferAmount: val }
                      : {}),
                  })
                }
                className="mt-1 h-auto w-full border-0 bg-transparent px-0 py-1 text-center text-4xl font-bold tracking-tight shadow-none ring-0 focus-visible:ring-0 focus-visible:outline-hidden sm:text-5xl"
              />
              {sanctionedBelowUsed && (
                <p className="mt-1 text-xs text-loss">
                  {tf("sanctionedBelowUsedErr", { amount: money(editingUsedPrincipal) })}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="crop-name">{t("limitNameLabel")}</Label>
              <Input
                id="crop-name"
                placeholder={t("limitNamePlaceholder")}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="crop-lender">{t("bankLenderOptLabel")}</Label>
              <Input
                id="crop-lender"
                placeholder={t("bankLenderPlaceholder")}
                value={form.lender}
                onChange={(e) => setForm({ ...form, lender: e.target.value })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-start" required>
                  {t("startDateLabel")}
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
                      expiryDate: nextStart ? addYearsYmd(nextStart, parsedYears) : form.expiryDate,
                    });
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="crop-years">{t("revolvingTermYearsLabel")}</Label>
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
                {t("expiryRenewalDateLabel")}
              </FieldLabel>
              <Input
                id="crop-expiry"
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">{t("expiryHelperText")}</p>
              {!datesValid && <p className="text-xs text-loss">{t("expiryBeforeStartErr")}</p>}
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="crop-cycle" required>
                {t("interestBillingCycleLabel")}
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
                        ? "theme-selected-tab shadow-sm"
                        : "border-slate-600 bg-slate-200 text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                    }`}
                  >
                    {tf("monthsCountOpt", { months })}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="crop-rate">{t("annualRateOptLabel")}</Label>
              <Input
                id="crop-rate"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                className="num"
                placeholder={t("leaveBlankAutoCalcPlaceholder")}
                value={form.annualInterestRate}
                onChange={(e) => setForm({ ...form, annualInterestRate: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">{t("annualRateHelperText")}</p>
            </div>
            {!editId && (
              <div className="space-y-2.5 rounded-lg border-2 border-slate-300 bg-muted/30 p-3 dark:border-slate-600">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="crop-immediate-account" required>
                    {t("cropImmediateTransferLabel")}
                  </FieldLabel>
                  <NativeSelect
                    id="crop-immediate-account"
                    required
                    aria-required="true"
                    value={form.transferAccountId}
                    onChange={(e) => {
                      const nextAcc = e.target.value;
                      setForm({
                        ...form,
                        transferAccountId: nextAcc,
                        transferAmount:
                          nextAcc && form.transferAmount.trim() === ""
                            ? form.principalLimit
                            : form.transferAmount,
                      });
                    }}
                  >
                    <option value="">{t("cropImmediateTransferNoneOpt")}</option>
                    {transferAccountOptions.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </NativeSelect>
                  {!depositAccountValid && (
                    <p className="text-xs text-loss">
                      {transferAccountOptions.length === 0
                        ? t("addBankAccountFirstErr")
                        : t("depositToAccountReqErr")}
                    </p>
                  )}
                </div>
                {form.transferAccountId && (
                  <div className="space-y-1.5">
                    <Label htmlFor="crop-immediate-amount">
                      {t("cropImmediateTransferAmountLabel")}
                    </Label>
                    <MoneyInput
                      id="crop-immediate-amount"
                      min="0"
                      step="0.01"
                      max={formatMoneyInput(parsedPrincipal)}
                      value={
                        form.transferAmount.trim() !== ""
                          ? form.transferAmount
                          : form.principalLimit
                      }
                      onValueChange={(val) => setForm({ ...form, transferAmount: val })}
                    />
                    {!immediateTransferValid && (
                      <p className="text-xs text-loss">
                        {formatLang(
                          `Amount must be between 0 and ${money(parsedPrincipal)}.`,
                          `ਰਕਮ 0 ਅਤੇ ${money(parsedPrincipal)} ਦੇ ਵਿਚਕਾਰ ਹੋਣੀ ਚਾਹੀਦੀ ਹੈ।`,
                          lang,
                        )}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {t("cropImmediateTransferHint")}
                    </p>
                  </div>
                )}
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditId(null);
                setForm(makeBlankForm());
                setCreateOpen(false);
              }}
            >
              {t("cancel")}
            </Button>
            <Button
              type="button"
              onClick={save}
              disabled={
                !(parsedPrincipal > 0) ||
                !datesValid ||
                !rateValid ||
                sanctionedBelowUsed ||
                !depositAccountValid ||
                !immediateTransferValid
              }
            >
              {editId ? t("save") : t("addCropLimitBtn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CropLimitActionDialog modal={modal} onClose={() => setModal(null)} />
      <CropLimitPaymentEditDialog target={editPayment} onClose={() => setEditPayment(null)} />
    </>
  );
}

function CropLimitActionDialog({ modal, onClose }: { modal: ActionModal; onClose: () => void }) {
  const { t } = useT();
  return (
    <Dialog
      open={!!modal}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {modal?.kind === "transfer"
              ? t("transferToAccount")
              : modal?.kind === "interest"
                ? t("payInterestOnly")
                : t("settleLimit")}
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
  const { t, tf, lang } = useT();
  const initDate = today();
  const paymentAccounts = visibleAccounts(data).filter((a) =>
    kind === "transfer"
      ? isRegularDepositAccount(a)
      : !isLongTermDebt(a) && a.type !== "receivable",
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
    defaultInterest > 0 ? formatMoneyInput(defaultInterest) : "0",
  );
  const [timeframeMode, setTimeframeMode] = useState<"auto" | "6" | "12">("auto");
  const [note, setNote] = useState("");
  const submittedRef = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const parsedPrincipal = parseMoneyValue(principalAmount);
  const parsedInterest = parseMoneyValue(interestAmount);
  const parsedPrincipalCents = cents(parsedPrincipal);
  const usedPrincipalCents = cents(usedPrincipal);
  const availableLimitCents = cents(availableLimit);
  const sanctionedCents = cents(sanctioned);

  const fallbackMonths = kind === "interest" ? 6 : limit.cycleMonths;
  const overrideMonths = timeframeMode === "auto" ? undefined : Number(timeframeMode);
  const tfData = cropLimitTimeframe(limit.interestStartDate, paymentDate, fallbackMonths);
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
    <div ref={containerRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        data-testid="crop-modal-scroll-body"
        data-modal-scroll-body=""
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6"
      >
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{limit.name}</span>
            <span className="num font-semibold">
              {kind === "transfer"
                ? `${t("availableInline")} ${money(availableLimit)}`
                : `${formatLang("Used:", "ਵਰਤਿਆ:", lang)} ${money(usedPrincipal)}`}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatLang("Sanctioned", "ਮਨਜ਼ੂਰਸ਼ੁਦਾ", lang)}{" "}
            <span className="num">{money(sanctioned)}</span> · {formatLang("Used", "ਵਰਤਿਆ", lang)}{" "}
            <span className="num">{money(usedPrincipal)}</span> ·{" "}
            {formatLang("Available", "ਉਪਲਬਧ", lang)}{" "}
            <span className="num">{money(availableLimit)}</span>
          </p>
        </div>

        {kind === "transfer" ? (
          <>
            <div className="flex flex-row flex-wrap items-end gap-3.5">
              <div className="min-w-0 max-w-full space-y-1.5">
                <FieldLabel htmlFor="crop-action-date" required>
                  {t("cropTransferDateLabel")}
                </FieldLabel>
                <Input
                  id="crop-action-date"
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
                />
              </div>
              <div className="min-w-0 max-w-full space-y-1.5">
                <Label htmlFor="crop-action-time">{t("cropTransferTimeLabel")}</Label>
                <Input
                  id="crop-action-time"
                  type="time"
                  className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
                  value={paymentTime}
                  onChange={(e) => setPaymentTime(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-transfer-amount" required>
                  {t("cropTransferAmountLabel")}
                </FieldLabel>
                <MoneyInput
                  id="crop-action-transfer-amount"
                  min="0.01"
                  max={formatMoneyInput(availableLimit)}
                  value={principalAmount}
                  onValueChange={setPrincipalAmount}
                />
                <p className="text-xs text-muted-foreground">
                  {formatLang("Max available limit:", "ਵੱਧ ਤੋਂ ਵੱਧ ਉਪਲਬਧ ਲਿਮਿਟ:", lang)}{" "}
                  <span className="num font-medium">{money(availableLimit)}</span>
                </p>
                {!transferValid && (
                  <p className="text-xs text-loss">
                    {formatLang(
                      `Amount must be greater than zero and cannot exceed ${money(availableLimit)}.`,
                      `ਰਕਮ ਜ਼ੀਰੋ ਤੋਂ ਵੱਧ ਹੋਣੀ ਚਾਹੀਦੀ ਹੈ ਅਤੇ ${money(availableLimit)} ਤੋਂ ਵੱਧ ਨਹੀਂ ਹੋ ਸਕਦੀ।`,
                      lang,
                    )}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-account" required>
                  {t("depositToAccountLabel")}
                </FieldLabel>
                <NativeSelect
                  id="crop-action-account"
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
                {!accountValid && (
                  <p className="text-xs text-loss">
                    {paymentAccounts.length === 0
                      ? t("addBankAccountFirstErr")
                      : t("depositToAccountReqErr")}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
              <p className="text-xs text-muted-foreground">
                {formatLang("After transfer · Used Principal:", "ਟ੍ਰਾਂਸਫਰ ਤੋਂ ਬਾਅਦ · ਵਰਤਿਆ ਮੂਲ:", lang)}{" "}
                <span className="num font-medium text-foreground">{money(usedAfterTransfer)}</span>{" "}
                · {t("availableRemainingLimit")}:{" "}
                <span className="num font-medium text-primary">
                  {money(availableAfterTransfer)}
                </span>
              </p>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-3">
              <div className="flex flex-row flex-wrap items-end gap-3.5">
                <div className="min-w-0 max-w-full space-y-1.5">
                  <FieldLabel htmlFor="crop-action-date" required>
                    {t("paymentDateLabel")}
                  </FieldLabel>
                  <Input
                    id="crop-action-date"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
                  />
                </div>
                <div className="min-w-0 max-w-full space-y-1.5">
                  <Label htmlFor="crop-action-time">{t("paymentTimeLabel")}</Label>
                  <Input
                    id="crop-action-time"
                    type="time"
                    className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
                    value={paymentTime}
                    onChange={(e) => setPaymentTime(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="crop-action-tf">{t("timeframeBasisLabel")}</Label>
                <NativeSelect
                  id="crop-action-tf"
                  value={timeframeMode}
                  onChange={(e) => setTimeframeMode(e.target.value as "auto" | "6" | "12")}
                >
                  <option value="auto">
                    {formatLang(
                      `Auto (${tfData.days > 0 ? `${tfData.days} days / ${tfData.months} mo` : `${fallbackMonths} mo cycle`})`,
                      `ਆਪਣੇ ਆਪ (${tfData.days > 0 ? `${tfData.days} ਦਿਨ / ${tfData.months} ਮਹੀਨੇ` : `${fallbackMonths} ਮਹੀਨੇ ਚੱਕਰ`})`,
                      lang,
                    )}
                  </option>
                  <option value="6">{tf("monthsCountOpt", { months: 6 })}</option>
                  <option value="12">{tf("monthsCountOpt", { months: 12 })}</option>
                </NativeSelect>
              </div>
            </div>

            {kind === "settle" && (
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-principal" required>
                  {t("settlePrincipalAmountLabel")}
                </FieldLabel>
                <MoneyInput
                  id="crop-action-principal"
                  min="0.01"
                  max={formatMoneyInput(usedPrincipal)}
                  value={principalAmount}
                  onValueChange={setPrincipalAmount}
                />
                <p className="text-xs text-muted-foreground">
                  {formatLang(
                    "Enter a partial installment or full used principal (max",
                    "ਅੰਸ਼ਕ ਕਿਸ਼ਤ ਜਾਂ ਪੂਰਾ ਵਰਤਿਆ ਮੂਲ ਦਰਜ ਕਰੋ (ਵੱਧ ਤੋਂ ਵੱਧ",
                    lang,
                  )}{" "}
                  <span className="num font-medium">{money(usedPrincipal)}</span>).
                </p>
                {!principalAmountValid && (
                  <p className="text-xs text-loss">
                    {formatLang(
                      `Amount must be greater than zero and cannot exceed ${money(usedPrincipal)}.`,
                      `ਰਕਮ ਜ਼ੀਰੋ ਤੋਂ ਵੱਧ ਹੋਣੀ ਚਾਹੀਦੀ ਹੈ ਅਤੇ ${money(usedPrincipal)} ਤੋਂ ਵੱਧ ਨਹੀਂ ਹੋ ਸਕਦੀ।`,
                      lang,
                    )}
                  </p>
                )}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="crop-action-interest" required={kind === "interest"}>
                  {kind === "interest"
                    ? t("interestPaymentAmountLabel")
                    : t("remainingInterestAmountLabel")}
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
                  {t("payFromAccountLabel")}
                </FieldLabel>
                <NativeSelect
                  id="crop-action-account"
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
                {!accountValid && (
                  <p className="text-xs text-loss">
                    {paymentAccounts.length === 0
                      ? t("addBankAccountFirstErr")
                      : t("payFromAccountReqErr")}
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <Percent className="size-3.5 text-primary" />
                  {t("impliedAnnualInterestRateLabel")}
                </span>
                <span className="num text-base font-semibold text-primary">
                  {impliedRate !== null ? `${impliedRate.toFixed(2)}% p.a.` : "—"}
                </span>
              </div>
              {kind === "interest" ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatLang("Used principal remains", "ਵਰਤਿਆ ਮੂਲ ਬਾਕੀ", lang)}{" "}
                  <span className="num font-medium">{money(usedPrincipal)}</span>.{" "}
                  {formatLang("Interest start date resets to", "ਵਿਆਜ ਸ਼ੁਰੂ ਤਾਰੀਖ਼ ਬਦਲ ਕੇ", lang)}{" "}
                  <span className="num font-medium">{paymentDate || "—"}</span> (
                  {formatLang("next 6-month due:", "ਅਗਲਾ 6-ਮਹੀਨਾ ਭੁਗਤਾਨ:", lang)}{" "}
                  <span className="num font-medium">{nextCycleDue}</span>).
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatLang("Payment total:", "ਕੁੱਲ ਭੁਗਤਾਨ:", lang)}{" "}
                  <span className="num font-medium">
                    {money(Math.max(0, parsedPrincipal))} {formatLang("principal", "ਮੂਲ", lang)} +{" "}
                    {money(Math.max(0, parsedInterest))} {formatLang("interest", "ਵਿਆਜ", lang)} ={" "}
                    {money(totalSettleAmount)}
                  </span>{" "}
                  · {formatLang("Remaining used principal:", "ਬਾਕੀ ਵਰਤਿਆ ਮੂਲ:", lang)}{" "}
                  <span className="num font-medium">{money(remainingAfterSettle)}</span> ·{" "}
                  {formatLang("Available limit:", "ਉਪਲਬਧ ਲਿਮਿਟ:", lang)}{" "}
                  <span className="num font-medium">{money(availableAfterSettle)}</span>
                </p>
              )}
            </div>
          </>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="crop-action-note">{t("noteOptional")}</Label>
          <Input
            id="crop-action-note"
            placeholder={t("cropNotePlaceholder")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>

      <div
        data-testid="crop-modal-footer"
        className="shrink-0 sticky bottom-0 z-10 border-t border-border bg-background/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-6"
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
                  formatLang(
                    `Transferred ${money(parsedPrincipal)} from ${limit.name} (${money(availableAfterTransfer)} available remaining)`,
                    `${limit.name} ਤੋਂ ${money(parsedPrincipal)} ਟ੍ਰਾਂਸਫਰ ਕੀਤੇ ਗਏ (${money(availableAfterTransfer)} ਉਪਲਬਧ ਬਾਕੀ)`,
                    lang,
                  ),
                );
                onClose();
              }}
            >
              {t("transferToAccount")}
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
                  formatLang(
                    "Interest recorded, transaction logged, and next 6-month cycle reset",
                    "ਵਿਆਜ ਦਰਜ ਹੋ ਗਿਆ, ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਹੋਇਆ, ਅਤੇ ਅਗਲਾ 6-ਮਹੀਨੇ ਚੱਕਰ ਰੀਸੈੱਟ ਹੋ ਗਿਆ",
                    lang,
                  ),
                );
                onClose();
              }}
            >
              {t("payInterestOnly")}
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
                    ? formatLang(
                        `Settled ${limit.name} (${money(totalSettleAmount)}) — used principal cleared to ${money(0)}`,
                        `${limit.name} (${money(totalSettleAmount)}) ਦਾ ਨਿਪਟਾਰਾ ਹੋ ਗਿਆ — ਵਰਤਿਆ ਮੂਲ ${money(0)} ਹੋ ਗਿਆ`,
                        lang,
                      )
                    : formatLang(
                        `Recorded ${money(totalSettleAmount)} installment on ${limit.name} (${money(remainingAfterSettle)} used remaining)`,
                        `${limit.name} 'ਤੇ ${money(totalSettleAmount)} ਦੀ ਕਿਸ਼ਤ ਦਰਜ ਹੋ ਗਈ (${money(remainingAfterSettle)} ਵਰਤਿਆ ਬਾਕੀ)`,
                        lang,
                      ),
                );
                onClose();
              }}
            >
              {t("settleLimit")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
