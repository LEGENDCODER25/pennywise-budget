import { useState } from "react";
import { CalendarClock, Percent, RefreshCw, Sprout } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import {
  calculateCropAccruedInterest,
  calculateImpliedAnnualRate,
  cropLimitDisplayRate,
  cropLimitIncludedTotal,
  cropLimitMaturityDate,
  cropLimitNextInterestDueDate,
  cropLimitTimeframe,
  money,
  moveToTrash,
  payCropLimitInterest,
  renewCropLimit,
  settleCropLimit,
  uid,
  type CropCycleMonths,
  type CropLimit,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

interface CropForm {
  name: string;
  lender: string;
  principalLimit: string;
  cycleMonths: CropCycleMonths;
  startDate: string;
  annualInterestRate: string;
  includeInTotal: boolean;
}

const makeBlankForm = (): CropForm => ({
  name: "",
  lender: "",
  principalLimit: "0.00",
  cycleMonths: 12,
  startDate: today(),
  annualInterestRate: "",
  includeInTotal: false,
});

type ActionModal =
  { kind: "interest"; limit: CropLimit } | { kind: "settle"; limit: CropLimit } | null;

export function CropLimitsSection() {
  const { data, update } = useFinance();
  const { t } = useT();
  const ask = useConfirm();
  const [form, setForm] = useState<CropForm>(() => makeBlankForm());
  const [editId, setEditId] = useState<string | null>(null);
  const [modal, setModal] = useState<ActionModal>(null);

  const limits = data.cropLimits ?? [];
  const activeLimits = limits.filter((c) => c.status === "active");
  const settledLimits = limits.filter((c) => c.status === "settled");
  const orderedLimits = [...activeLimits, ...settledLimits];

  const totalActiveLimit = activeLimits.reduce((s, c) => s + c.principalLimit, 0);
  const includedTotal = cropLimitIncludedTotal(data);

  const parsedPrincipal = Math.round((Number(form.principalLimit) || 0) * 100) / 100;
  const parsedRateRaw = form.annualInterestRate.trim();
  const parsedRate = parsedRateRaw === "" ? undefined : Number(parsedRateRaw);
  const rateValid = parsedRate === undefined || (Number.isFinite(parsedRate) && parsedRate >= 0);

  const save = () => {
    if (!(parsedPrincipal > 0) || !form.startDate || !rateValid) return;
    const cleanName = form.name.trim() || "Crop Limit";
    const cleanLender = form.lender.trim();
    const existing = editId ? limits.find((c) => c.id === editId) : undefined;
    const nextItem: CropLimit = {
      id: existing?.id ?? uid(),
      name: cleanName,
      ...(cleanLender ? { lender: cleanLender } : {}),
      principalLimit: parsedPrincipal,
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
      includeInTotal: form.includeInTotal,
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
            Active Crop Limits
          </p>
          <p className="num mt-1 text-xl font-semibold">{money(totalActiveLimit)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {activeLimits.length} active · {settledLimits.length} settled
          </p>
        </Panel>
        <Panel className="py-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Included in Total Cash
          </p>
          <p className="num mt-1 text-xl font-semibold text-primary">{money(includedTotal)}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {activeLimits.filter((c) => c.includeInTotal).length} limit(s) toggled on
          </p>
        </Panel>
        <Panel className="py-3">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Revolving Cycle Options
          </p>
          <p className="mt-1 text-sm font-medium">6-Month &amp; 12-Month Cycles</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Interest-only resets next 6-month cycle without reducing principal
          </p>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_21rem]">
        <div className="space-y-4">
          {orderedLimits.length === 0 && (
            <Panel>
              <div className="flex items-start gap-3">
                <Sprout className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">No crop limits or revolving agricultural loans yet.</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Add a 6-month or 12-month crop limit on the right. Leave the annual interest
                    rate blank if you want Ledgerly to auto-calculate the implied rate when you
                    record an interest payment.
                  </p>
                </div>
              </div>
            </Panel>
          )}

          {orderedLimits.map((cl) => {
            const maturityDate = cropLimitMaturityDate(cl);
            const nextInterestDue = cropLimitNextInterestDueDate(cl);
            const rateInfo = cropLimitDisplayRate(cl);
            const estAccrued =
              cl.status === "active" && rateInfo
                ? calculateCropAccruedInterest(
                    cl.principalLimit,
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
                              cropLimits: d.cropLimits.map((x) =>
                                x.id === cl.id ? { ...x, name: next } : x,
                              ),
                            }))
                          }
                        />
                      </h2>
                      <Badge variant="secondary">{cl.cycleMonths}-Month Cycle</Badge>
                      {(cl.cycleNumber ?? 1) > 1 && (
                        <Badge variant="outline">Cycle #{cl.cycleNumber}</Badge>
                      )}
                      <Badge
                        variant={cl.status === "active" ? "default" : "secondary"}
                        className={cl.status === "settled" ? "opacity-80" : ""}
                      >
                        {cl.status === "active" ? "Active" : "Settled"}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {cl.lender ? `${cl.lender} · ` : ""}
                      Started <span className="num">{cl.startDate}</span> · Matures{" "}
                      <span className="num">{maturityDate}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">
                      Principal Limit
                    </p>
                    <p className="num text-2xl font-semibold">{money(cl.principalLimit)}</p>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-border bg-muted/30 p-3 text-sm sm:grid-cols-4">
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
                      {cl.status === "active" ? nextInterestDue : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {cl.status === "active" && rateInfo ? "Est. Accrued Int." : "Interest Paid"}
                    </dt>
                    <dd className="num font-medium">
                      {cl.status === "active" && rateInfo
                        ? money(estAccrued)
                        : money(totalInterestPaid)}
                    </dd>
                  </div>
                </dl>

                {cl.status === "active" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/80 px-3 py-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Switch
                        id={`crop-include-${cl.id}`}
                        checked={cl.includeInTotal}
                        onCheckedChange={(checked) => {
                          update((d) => ({
                            ...d,
                            cropLimits: (d.cropLimits ?? []).map((x) =>
                              x.id === cl.id ? { ...x, includeInTotal: checked } : x,
                            ),
                          }));
                          toast(
                            checked
                              ? "Included in Total Cash/Balance"
                              : "Excluded from Total Cash/Balance",
                          );
                        }}
                      />
                      <Label htmlFor={`crop-include-${cl.id}`} className="cursor-pointer text-xs">
                        Include limit in Total Cash/Balance
                      </Label>
                    </div>
                    <span className="text-muted-foreground">
                      {cl.includeInTotal ? "Counted in available cash" : "Excluded from total cash"}
                    </span>
                  </div>
                )}

                {cl.payments.length > 0 && (
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                      Cycle &amp; Repayment History · {money(totalInterestPaid)} interest paid
                    </p>
                    <ul className="space-y-1 text-xs">
                      {[...cl.payments].reverse().map((p) => (
                        <li
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded px-2 py-1 odd:bg-muted/30"
                        >
                          <span className="min-w-0">
                            <span className="num text-muted-foreground">{p.date}</span>{" "}
                            <Badge variant="outline" className="mx-1 text-[10px]">
                              {p.type === "interest_only" ? "Interest Only" : "Settled"}
                            </Badge>
                            {p.impliedAnnualRate !== undefined && (
                              <span className="num text-primary">
                                {p.impliedAnnualRate.toFixed(2)}% APR
                              </span>
                            )}
                            {p.nextInterestStartDate && (
                              <span className="text-muted-foreground">
                                {" "}
                                · Reset start → {p.nextInterestStartDate}
                              </span>
                            )}
                            {p.note && <span className="text-muted-foreground"> · {p.note}</span>}
                          </span>
                          <span className="num shrink-0 font-medium">
                            {p.principalPaid > 0
                              ? `${money(p.totalPaid)} (${money(p.principalPaid)} + ${money(p.interestPaid)} int)`
                              : `${money(p.interestPaid)} int`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap gap-2">
                  {cl.status === "active" ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setModal({ kind: "interest", limit: cl })}
                      >
                        <CalendarClock className="size-4" /> Pay Interest Only
                      </Button>
                      <Button size="sm" onClick={() => setModal({ kind: "settle", limit: cl })}>
                        <RefreshCw className="size-4" /> Settle &amp; Renew Limit
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => {
                        update((d) => renewCropLimit(d, cl.id, todayStr));
                        toast.success(
                          `Re-issued "${cl.name}" for next ${cl.cycleMonths}-month cycle`,
                        );
                      }}
                    >
                      <RefreshCw className="size-4" /> Re-issue / Renew Limit
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditId(cl.id);
                      setForm({
                        name: cl.name,
                        lender: cl.lender ?? "",
                        principalLimit: formatMoneyInput(cl.principalLimit),
                        cycleMonths: cl.cycleMonths,
                        startDate: cl.startDate,
                        annualInterestRate:
                          cl.annualInterestRate !== undefined ? String(cl.annualInterestRate) : "",
                        includeInTotal: cl.includeInTotal,
                      });
                    }}
                  >
                    {t("edit")}
                  </Button>
                  <Button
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
              </Panel>
            );
          })}
        </div>

        <Panel title={editId ? "Edit crop limit" : "New crop limit"}>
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
                Principal Limit
              </FieldLabel>
              <MoneyInput
                id="crop-principal"
                min="0.01"
                value={form.principalLimit}
                onValueChange={(val) => setForm({ ...form, principalLimit: val })}
              />
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="crop-cycle" required>
                Credit Cycle
              </FieldLabel>
              <div
                id="crop-cycle"
                className="grid grid-cols-2 gap-1.5 rounded-lg border border-border bg-muted/40 p-1"
              >
                {([6, 12] as const).map((months) => (
                  <button
                    key={months}
                    type="button"
                    onClick={() => setForm({ ...form, cycleMonths: months })}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                      form.cycleMonths === months
                        ? "bg-gradient-to-r from-slate-800 via-blue-900 to-sky-900 text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {months} Months
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="crop-start" required>
                Start Date
              </FieldLabel>
              <Input
                id="crop-start"
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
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
                Leave blank to auto-calculate and display the implied annual rate when you enter an
                interest payment.
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-border p-2.5">
              <Label htmlFor="crop-include-form" className="cursor-pointer text-xs leading-snug">
                Include limit amount in Total Cash/Balance
              </Label>
              <Switch
                id="crop-include-form"
                checked={form.includeInTotal}
                onCheckedChange={(checked) => setForm({ ...form, includeInTotal: checked })}
              />
            </div>
            <div className="flex gap-2 pt-1">
              <Button
                onClick={save}
                disabled={!(parsedPrincipal > 0) || !form.startDate || !rateValid}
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

      <CropLimitActionDialog modal={modal} onClose={() => setModal(null)} />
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {modal?.kind === "interest" ? "Pay Interest Only" : "Settle & Renew Limit"}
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
  kind: "interest" | "settle";
  limit: CropLimit;
  onClose: () => void;
}) {
  const { update } = useFinance();
  const { t } = useT();
  const initDate = today();
  const knownRate = cropLimitDisplayRate(limit)?.rate;
  const defaultInterest = knownRate
    ? calculateCropAccruedInterest(
        limit.principalLimit,
        knownRate,
        limit.interestStartDate,
        initDate,
      )
    : 0;

  const [paymentDate, setPaymentDate] = useState(initDate);
  const [interestAmount, setInterestAmount] = useState(
    defaultInterest > 0 ? formatMoneyInput(defaultInterest) : "0.00",
  );
  const [timeframeMode, setTimeframeMode] = useState<"auto" | "6" | "12">("auto");
  const [note, setNote] = useState("");

  const parsedInterest = Math.round((Number(interestAmount) || 0) * 100) / 100;
  const fallbackMonths = kind === "interest" ? 6 : limit.cycleMonths;
  const overrideMonths = timeframeMode === "auto" ? undefined : Number(timeframeMode);
  const tf = cropLimitTimeframe(limit.interestStartDate, paymentDate, fallbackMonths);
  const impliedRate = calculateImpliedAnnualRate({
    principalLimit: limit.principalLimit,
    interestAmount: parsedInterest,
    startDate: limit.interestStartDate,
    endDate: paymentDate,
    fallbackMonths,
    ...(overrideMonths ? { overrideMonths } : {}),
  });

  const handleDateChange = (nextDate: string) => {
    setPaymentDate(nextDate);
    if (knownRate && nextDate) {
      const recalc = calculateCropAccruedInterest(
        limit.principalLimit,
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
  const totalSettleAmount = limit.principalLimit + Math.max(0, parsedInterest);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium">{limit.name}</span>
          <span className="num font-semibold">{money(limit.principalLimit)}</span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Interest cycle started <span className="num">{limit.interestStartDate}</span> ·{" "}
          {limit.annualInterestRate !== undefined
            ? `Stated rate: ${limit.annualInterestRate.toFixed(2)}% p.a.`
            : "Rate blank — auto-calculating implied annual rate"}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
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
          <Label htmlFor="crop-action-tf">Timeframe Basis</Label>
          <NativeSelect
            id="crop-action-tf"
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
            Principal remains <span className="num font-medium">{money(limit.principalLimit)}</span>
            . Interest start date resets to{" "}
            <span className="num font-medium">{paymentDate || "—"}</span> (next 6-month due:{" "}
            <span className="num font-medium">{nextCycleDue}</span>).
          </p>
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">
            Total settlement:{" "}
            <span className="num font-medium">
              {money(limit.principalLimit)} principal + {money(Math.max(0, parsedInterest))}{" "}
              interest = {money(totalSettleAmount)}
            </span>
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="crop-action-note">Note (optional)</Label>
        <Input
          id="crop-action-note"
          placeholder="Receipt ref, bank transfer, or cycle note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      {kind === "interest" ? (
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            disabled={!paymentDate || !(parsedInterest > 0)}
            onClick={() => {
              update((d) =>
                payCropLimitInterest(d, {
                  limitId: limit.id,
                  date: paymentDate,
                  interestAmount: parsedInterest,
                  ...(overrideMonths ? { overrideMonths } : {}),
                  ...(note.trim() ? { note: note.trim() } : {}),
                }),
              );
              toast.success("Interest recorded and next 6-month cycle reset");
              onClose();
            }}
          >
            Pay Interest Only
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button
            variant="secondary"
            disabled={!paymentDate || parsedInterest < 0}
            onClick={() => {
              update((d) =>
                settleCropLimit(d, {
                  limitId: limit.id,
                  date: paymentDate,
                  interestAmount: Math.max(0, parsedInterest),
                  renew: false,
                  ...(overrideMonths ? { overrideMonths } : {}),
                  ...(note.trim() ? { note: note.trim() } : {}),
                }),
              );
              toast.success(`Settled ${limit.name} (${money(totalSettleAmount)})`);
              onClose();
            }}
          >
            Settle Only
          </Button>
          <Button
            disabled={!paymentDate || parsedInterest < 0}
            onClick={() => {
              update((d) =>
                settleCropLimit(d, {
                  limitId: limit.id,
                  date: paymentDate,
                  interestAmount: Math.max(0, parsedInterest),
                  renew: true,
                  ...(overrideMonths ? { overrideMonths } : {}),
                  ...(note.trim() ? { note: note.trim() } : {}),
                }),
              );
              toast.success(
                `Settled ${money(totalSettleAmount)} & renewed ${limit.name} for next ${limit.cycleMonths}-month cycle`,
              );
              onClose();
            }}
          >
            <RefreshCw className="size-4" /> Settle &amp; Renew Limit
          </Button>
        </div>
      )}
    </div>
  );
}
