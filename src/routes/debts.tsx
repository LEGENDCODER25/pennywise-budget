import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Banknote,
  Check,
  Handshake,
  Landmark,
  Pencil,
  Plus,
  Printer,
  Sprout,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { BilingualText } from "@/components/ui/bilingual-text";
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
import { Progress } from "@/components/ui/progress";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { CropLimitsSection } from "@/components/finance/CropLimitsSection";
import {
  ArhtiyaLoanCards,
  ArhtiyaLoanFormFields,
  arhtiyaFormFromLoan,
  makeBlankArhtiyaForm,
  type ArhtiyaFormState,
} from "@/components/finance/ArhtiyaLoansSection";
import { InlineRename } from "@/components/finance/InlineRename";
import { MoneyInput, formatMoneyInput, parseMoneyValue } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import {
  debtPaid,
  debtRemaining,
  formatTxDateTime,
  isLongTermDebt,
  money,
  moveToTrash,
  nowTime,
  recordStandardLoanPayment,
  saveStandardDebt,
  sortTransactionsDesc,
  visibleAccounts,
  type Debt,
} from "@/lib/finance";
import {
  StandardLoanPaymentEditDialog,
  type StandardPaymentEditTarget,
} from "@/components/finance/StandardLoanPaymentEditDialog";
import { isRegularDepositAccount } from "@/lib/transaction-links";
import { today, useFinance } from "@/lib/finance-store";
import { useT, type DictKey } from "@/lib/i18n";
import { downloadDebtPdf } from "@/lib/pdf";

const str = (v: unknown) => (typeof v === "string" ? v : "");

export const Route = createFileRoute("/debts")({
  validateSearch: (s: Record<string, unknown>) => ({
    tab: str(s["tab"]),
    editDebt: str(s["editDebt"]),
    editArhtiya: str(s["editArhtiya"]),
  }),
  head: () => ({
    meta: [
      { title: "Debts & Loans — Ledgerly" },
      {
        name: "description",
        content: "Track principal, interest, minimum payments and remaining balances.",
      },
      { property: "og:title", content: "Debts & Loans — Ledgerly" },
      {
        property: "og:description",
        content: "Track principal, interest, minimum payments and remaining balances.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Debts,
});

const FIELDS = [
  ["name", "debtNameLabel", "text", true],
  ["lender", "debtLenderLabel", "text", false],
  ["startingBalance", "debtBalanceOwedNow", "money", false],
  ["interestRate", "debtAprInput", "number", false],
  ["minimumPayment", "debtMinimumPayment", "money", false],
] as const satisfies readonly (readonly [string, DictKey, string, boolean])[];

interface Form {
  name: string;
  lender: string;
  principal: string;
  startingBalance: string;
  interestRate: string;
  minimumPayment: string;
  depositAccountId: string;
}
const blank: Form = {
  name: "",
  lender: "",
  principal: "0",
  startingBalance: "0",
  interestRate: "",
  minimumPayment: "0",
  depositAccountId: "",
};

type DebtTab = "crop" | "standard" | "arhtiya";

const DEBTS_DEFAULT_TAB_KEY = "ledgerly:debts:default-tab:v1";

function readDefaultDebtTab(): DebtTab {
  if (typeof window === "undefined") return "crop";
  try {
    const raw = window.localStorage.getItem(DEBTS_DEFAULT_TAB_KEY);
    if (raw === "crop" || raw === "standard" || raw === "arhtiya") return raw;
  } catch {
    // Ignore storage read failures in restricted environments.
  }
  return "crop";
}

function saveDefaultDebtTab(tab: DebtTab) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEBTS_DEFAULT_TAB_KEY, tab);
  } catch {
    // Ignore storage write failures in restricted environments.
  }
}

function Debts() {
  const { data, update } = useFinance();
  const { t, tf } = useT();
  const ask = useConfirm();
  const [defaultTab, setDefaultTab] = useState<DebtTab>(() => readDefaultDebtTab());
  const [section, setSection] = useState<DebtTab>(() => readDefaultDebtTab());
  const [form, setForm] = useState<Form>(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [stdModalOpen, setStdModalOpen] = useState(false);
  const [cropAddOpen, setCropAddOpen] = useState(false);
  const [arhtiyaForm, setArhtiyaForm] = useState<ArhtiyaFormState>(() => makeBlankArhtiyaForm());
  const [editArhtiyaId, setEditArhtiyaId] = useState<string | null>(null);
  const [arhtiyaModalOpen, setArhtiyaModalOpen] = useState(false);
  const [payingDebt, setPayingDebt] = useState<Debt | null>(null);
  const [editPaymentTarget, setEditPaymentTarget] = useState<StandardPaymentEditTarget | null>(
    null,
  );
  const [payAccountId, setPayAccountId] = useState("");
  const [payAmount, setPayAmount] = useState("0");
  const [payDate, setPayDate] = useState(() => today());
  const [payTime, setPayTime] = useState(() => nowTime());
  const [payNote, setPayNote] = useState("");

  const search = Route.useSearch?.() ?? { tab: "", editDebt: "", editArhtiya: "" };
  const navigate = Route.useNavigate?.();

  const activeCropCount = (data.cropLimits ?? []).filter((c) => c.status === "active").length;
  const standardCount = data.debts.length;
  const arhtiyaCount = (data.arhtiyaLoans ?? []).length;
  const selectableDepositAccounts = visibleAccounts(data).filter(isRegularDepositAccount);
  const selectableCashAccounts = visibleAccounts(data).filter(
    (a) => !isLongTermDebt(a) && a.type !== "receivable",
  );

  useEffect(() => {
    if (search.tab === "crop" || search.tab === "standard" || search.tab === "arhtiya") {
      setSection(search.tab);
    }
    if (search.editDebt) {
      const targetDebt = data.debts.find((d) => d.id === search.editDebt);
      if (targetDebt) {
        setSection("standard");
        setEditId(targetDebt.id);
        setForm({
          name: targetDebt.name,
          lender: targetDebt.lender,
          principal: formatMoneyInput(targetDebt.principal),
          startingBalance: formatMoneyInput(targetDebt.startingBalance),
          interestRate: String(targetDebt.interestRate),
          minimumPayment: formatMoneyInput(targetDebt.minimumPayment),
          depositAccountId: targetDebt.depositAccountId ?? selectableDepositAccounts[0]?.id ?? "",
        });
        setStdModalOpen(true);
        navigate?.({
          to: ".",
          search: { tab: "standard", editDebt: "", editArhtiya: "" },
          replace: true,
        });
      }
    }
    if (search.editArhtiya) {
      const targetLoan = (data.arhtiyaLoans ?? []).find((l) => l.id === search.editArhtiya);
      if (targetLoan) {
        setSection("arhtiya");
        setEditArhtiyaId(targetLoan.id);
        setArhtiyaForm(arhtiyaFormFromLoan(targetLoan));
        setArhtiyaModalOpen(true);
        navigate?.({
          to: ".",
          search: { tab: "arhtiya", editDebt: "", editArhtiya: "" },
          replace: true,
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.tab, search.editDebt, search.editArhtiya]);

  const openPayDebtModal = (debt: Debt) => {
    const rem = debtRemaining(data, debt.id);
    const defaultAmt =
      debt.minimumPayment > 0 ? Math.min(debt.minimumPayment, rem || debt.minimumPayment) : rem;
    setPayingDebt(debt);
    setPayAccountId(selectableCashAccounts[0]?.id ?? "");
    setPayAmount(formatMoneyInput(defaultAmt));
    setPayDate(today());
    setPayTime(nowTime());
    setPayNote("");
  };

  const submitDebtPayment = () => {
    if (!payingDebt) return;
    const amt = parseMoneyValue(payAmount);
    if (!payAccountId) {
      toast.error(t("payFromAccountRequiredErr"));
      return;
    }
    if (!(amt > 0) || !payDate) return;
    update((x) =>
      recordStandardLoanPayment(x, {
        debtId: payingDebt.id,
        accountId: payAccountId,
        amount: amt,
        date: payDate,
        time: payTime,
        note: payNote,
      }),
    );
    toast.success(t("loanPaymentRecordedToast"));
    setPayingDebt(null);
  };

  const save = () => {
    if (!form.name.trim()) return;
    if (
      !form.depositAccountId ||
      !selectableDepositAccounts.some((a) => a.id === form.depositAccountId)
    ) {
      toast.error(t("loanDepositAccountRequiredErr"));
      return;
    }
    const p = parseMoneyValue(form.principal);
    const sb = parseMoneyValue(form.startingBalance);
    const rate = form.interestRate.trim() !== "" ? parseFloat(form.interestRate) : 0;
    const minPay = parseMoneyValue(form.minimumPayment);
    update((x) =>
      saveStandardDebt(x, {
        ...(editId ? { id: editId } : {}),
        name: form.name.trim(),
        lender: form.lender.trim(),
        principal: p,
        startingBalance: sb > 0 ? sb : p,
        interestRate: Number.isFinite(rate) ? rate : 0,
        minimumPayment: minPay,
        depositAccountId: form.depositAccountId,
        date: today(),
      }),
    );
    toast.success(editId ? t("debtUpdatedToast") : t("debtAddedToast"));
    setForm(blank);
    setEditId(null);
    setStdModalOpen(false);
  };

  const subText =
    section === "crop"
      ? t("debtsSubCrop")
      : section === "standard"
        ? t("debtsSubStandard")
        : t("debtsSubArhtiya");

  const tabClass = (active: boolean) =>
    `inline-flex min-w-0 items-center gap-1.5 whitespace-normal break-words text-left leading-snug rounded-md border-2 px-3.5 py-2 text-sm font-semibold transition ${
      active
        ? "theme-selected-tab shadow-sm"
        : "border-slate-600 bg-slate-200 font-semibold text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
    }`;

  const activeTabMeta =
    section === "crop"
      ? {
          icon: <Sprout className="size-4 text-primary" />,
          label: t("tabCropLimit"),
          count: activeCropCount,
          addLabel: t("addCropLimitBtn"),
          onAdd: () => setCropAddOpen(true),
        }
      : section === "standard"
        ? {
            icon: <Landmark className="size-4 text-primary" />,
            label: t("tabStandardDebt"),
            count: standardCount,
            addLabel: t("addStandardLoanBtn"),
            onAdd: () => {
              setEditId(null);
              setForm({
                ...blank,
                depositAccountId: selectableDepositAccounts[0]?.id ?? "",
              });
              setStdModalOpen(true);
            },
          }
        : {
            icon: <Handshake className="size-4 text-primary" />,
            label: t("tabArhtiyaLoan"),
            count: arhtiyaCount,
            addLabel: t("addMerchantArhtiyaLoanBtn"),
            onAdd: () => {
              setEditArhtiyaId(null);
              setArhtiyaForm(makeBlankArhtiyaForm());
              setArhtiyaModalOpen(true);
            },
          };

  return (
    <>
      <PageTitle title={t("debtsTitle")} sub={subText} />
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div
          role="tablist"
          aria-label={t("debtsTabsAria")}
          className="grid w-full grid-cols-1 gap-1.5 rounded-xl border border-slate-300 bg-slate-100 p-1.5 sm:inline-flex sm:w-auto sm:flex-wrap dark:border-slate-700 dark:bg-slate-900/70"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === "crop"}
            onClick={() => setSection("crop")}
            className={tabClass(section === "crop")}
          >
            <Sprout className="size-4 shrink-0" />{" "}
            <span className="min-w-0">
              <BilingualText text={t("tabCropLimit")} /> ({activeCropCount})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === "standard"}
            onClick={() => setSection("standard")}
            className={tabClass(section === "standard")}
          >
            <Landmark className="size-4 shrink-0" />{" "}
            <span className="min-w-0">
              <BilingualText text={t("tabStandardDebt")} /> ({standardCount})
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === "arhtiya"}
            onClick={() => setSection("arhtiya")}
            className={tabClass(section === "arhtiya")}
          >
            <Handshake className="size-4 shrink-0" />{" "}
            <span className="min-w-0">
              <BilingualText text={t("tabArhtiyaLoan")} /> ({arhtiyaCount})
            </span>
          </button>
        </div>
        {section === defaultTab ? (
          <Badge
            variant="secondary"
            data-testid="debts-default-badge"
            className="inline-flex items-center gap-1 border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" /> {t("defaultOpt")}
          </Badge>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              saveDefaultDebtTab(section);
              setDefaultTab(section);
              toast.success(t("defaultTabSavedToast"));
            }}
          >
            {t("setAsDefaultBtn")}
          </Button>
        )}
      </div>

      <div role="tabpanel">
        <div
          data-testid="debts-section-header"
          className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5"
        >
          <div className="flex min-w-0 items-center gap-2 text-sm font-semibold leading-snug">
            <span className="shrink-0">{activeTabMeta.icon}</span>
            <span className="min-w-0 break-words">
              <BilingualText text={activeTabMeta.label} /> ({activeTabMeta.count})
            </span>
          </div>
          <Button type="button" size="sm" onClick={activeTabMeta.onAdd}>
            <Plus className="size-4" /> {activeTabMeta.addLabel}
          </Button>
        </div>

        {section === "crop" ? (
          <CropLimitsSection createOpen={cropAddOpen} onCreateOpenChange={setCropAddOpen} />
        ) : section === "arhtiya" ? (
          <>
            <div className="space-y-4">
              {arhtiyaCount === 0 && (
                <Panel>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">{t("noArhtiyaLoansYet")}</p>
                    <Button type="button" size="sm" onClick={activeTabMeta.onAdd}>
                      <Plus className="size-4" /> {t("addMerchantArhtiyaLoanBtn")}
                    </Button>
                  </div>
                </Panel>
              )}
              <ArhtiyaLoanCards
                onEditLoan={(loan) => {
                  setEditArhtiyaId(loan.id);
                  setArhtiyaForm(arhtiyaFormFromLoan(loan));
                  setArhtiyaModalOpen(true);
                }}
              />
            </div>
            <Dialog
              open={arhtiyaModalOpen || !!editArhtiyaId}
              onOpenChange={(open) => {
                if (!open) {
                  setArhtiyaModalOpen(false);
                  setEditArhtiyaId(null);
                  setArhtiyaForm(makeBlankArhtiyaForm());
                }
              }}
            >
              <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>
                    {editArhtiyaId ? t("editArhtiyaLoanTitle") : t("newArhtiyaLoanTitle")}
                  </DialogTitle>
                </DialogHeader>
                <ArhtiyaLoanFormFields
                  form={arhtiyaForm}
                  onChange={setArhtiyaForm}
                  editId={editArhtiyaId}
                  onCancel={() => {
                    setArhtiyaModalOpen(false);
                    setEditArhtiyaId(null);
                    setArhtiyaForm(makeBlankArhtiyaForm());
                  }}
                />
              </DialogContent>
            </Dialog>
          </>
        ) : (
          <>
            <div className="space-y-4">
              {standardCount === 0 && (
                <Panel>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted-foreground">{t("noDebtsTracked")}</p>
                    <Button type="button" size="sm" onClick={activeTabMeta.onAdd}>
                      <Plus className="size-4" /> {t("addStandardLoanBtn")}
                    </Button>
                  </div>
                </Panel>
              )}
              {data.debts.map((d) => {
                const remaining = debtRemaining(data, d.id);
                const paidPct =
                  d.principal > 0 ? ((d.principal - remaining) / d.principal) * 100 : 0;
                const monthlyInterest = (remaining * d.interestRate) / 100 / 12;
                const payments = sortTransactionsDesc(
                  data.transactions.filter((tx) => tx.debtId === d.id),
                  data.transactions,
                );
                return (
                  <Panel key={d.id}>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-xl font-semibold">
                          <InlineRename
                            value={d.name}
                            onRename={(next) =>
                              update((x) => ({
                                ...x,
                                debts: x.debts.map((y) =>
                                  y.id === d.id ? { ...y, name: next } : y,
                                ),
                              }))
                            }
                          />
                        </h2>
                        <div className="text-xs text-muted-foreground">
                          {d.lender ? (
                            <InlineRename
                              value={d.lender}
                              ariaLabel={`${t("edit")} ${d.lender}`}
                              onRename={(next) =>
                                update((x) => ({
                                  ...x,
                                  debts: x.debts.map((y) =>
                                    y.id === d.id ? { ...y, lender: next } : y,
                                  ),
                                }))
                              }
                            />
                          ) : (
                            "—"
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs uppercase tracking-widest text-muted-foreground">
                          {t("remainingUpper")}
                        </p>
                        <p className="num text-2xl text-loss" data-testid={`remaining-${d.name}`}>
                          {money(remaining)}
                        </p>
                      </div>
                    </div>
                    <Progress value={paidPct} className="my-4 h-2" />
                    <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                      <div>
                        <dt className="text-xs text-muted-foreground">{t("principalWord")}</dt>
                        <dd className="num">{money(d.principal)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">{t("aprWord")}</dt>
                        <dd className="num">{d.interestRate}%</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">{t("minPaymentShort")}</dt>
                        <dd className="num">{money(d.minimumPayment)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">{t("estInterestMo")}</dt>
                        <dd className="num">{money(monthlyInterest)}</dd>
                      </div>
                    </dl>
                    <div className="mt-4 border-t border-border pt-3">
                      <p className="mb-1 text-xs text-muted-foreground">
                        {tf("linkedPaymentsTotal", { amount: money(debtPaid(data, d.id)) })}
                      </p>
                      {payments.length === 0 ? (
                        <p className="text-xs text-muted-foreground">{t("noneYet")}</p>
                      ) : (
                        <ul className="space-y-1 text-sm">
                          {payments.slice(0, 5).map((tx) => (
                            <li
                              key={tx.id}
                              className="flex flex-wrap items-center justify-between gap-2"
                            >
                              <span className="min-w-0">
                                <span className="num text-xs text-muted-foreground">
                                  {formatTxDateTime(tx.date, tx.time)}
                                </span>{" "}
                                {tx.description}
                              </span>
                              <span className="flex shrink-0 items-center gap-1.5">
                                <span className="num font-medium">{money(tx.amount)}</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-1.5 text-xs"
                                  aria-label={`Edit payment ${tx.date}`}
                                  onClick={() =>
                                    setEditPaymentTarget({ debtId: d.id, txId: tx.id })
                                  }
                                >
                                  <Pencil className="size-3" />
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 px-1.5 text-xs text-destructive"
                                  aria-label={`Delete payment ${tx.date}`}
                                  onClick={async () => {
                                    if (
                                      !(await ask({
                                        title: tf("deleteNamedTitle", { name: tx.description }),
                                        description: t("loanTxDeleteSyncDesc"),
                                      }))
                                    )
                                      return;
                                    update((x) => moveToTrash(x, "transaction", tx.id));
                                    toast.success(t("standardLoanPaymentDeletedToast"));
                                  }}
                                >
                                  <Trash2 className="size-3" />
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
                        variant="outline"
                        size="sm"
                        onClick={() => openPayDebtModal(d)}
                      >
                        <Banknote className="size-4" /> {t("recordPaymentBtn")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void downloadDebtPdf(data, d)}
                      >
                        <Printer className="size-4" /> {t("printDownloadPdf")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditId(d.id);
                          setForm({
                            name: d.name,
                            lender: d.lender,
                            principal: formatMoneyInput(d.principal),
                            startingBalance: formatMoneyInput(d.startingBalance),
                            interestRate: String(d.interestRate),
                            minimumPayment: formatMoneyInput(d.minimumPayment),
                            depositAccountId: d.depositAccountId ?? "",
                          });
                          setStdModalOpen(true);
                        }}
                      >
                        {t("edit")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={async () => {
                          if (payments.length) {
                            toast.error(t("unlinkPaymentsFirstErr"));
                            return;
                          }
                          if (
                            !(await ask({
                              title: tf("deleteNamedTitle", { name: d.name }),
                              description: d.disbursementTxId
                                ? t("debtDeleteDisbursementDesc")
                                : t("staysInTrash15Days"),
                            }))
                          )
                            return;
                          update((x) => moveToTrash(x, "debt", d.id));
                          toast(t("debtMovedTrashToast"));
                        }}
                      >
                        {t("delete")}
                      </Button>
                    </div>
                  </Panel>
                );
              })}
            </div>
            <Dialog
              open={stdModalOpen || !!editId}
              onOpenChange={(open) => {
                if (!open) {
                  setStdModalOpen(false);
                  setEditId(null);
                  setForm(blank);
                }
              }}
            >
              <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>{editId ? t("editDebtTitle") : t("newDebtTitle")}</DialogTitle>
                </DialogHeader>
                <DialogBody className="space-y-3">
                  <div
                    className="flex flex-col items-center border-0 bg-transparent p-0 py-1 text-center shadow-none"
                    data-testid="debt-amount-section"
                  >
                    <FieldLabel
                      htmlFor="debt-principal"
                      className="justify-center text-xs font-medium uppercase tracking-wider text-muted-foreground"
                    >
                      {t("debtOriginalPrincipal")}
                    </FieldLabel>
                    <MoneyInput
                      id="debt-principal"
                      autoFocus
                      min="0"
                      step="0.01"
                      value={form.principal}
                      onValueChange={(val) => setForm({ ...form, principal: val })}
                      className="mt-1 h-auto w-full border-0 bg-transparent px-0 py-1 text-center text-4xl font-bold tracking-tight shadow-none ring-0 focus-visible:ring-0 focus-visible:outline-hidden sm:text-5xl"
                    />
                  </div>
                  {FIELDS.map(([k, labelKey, kind, req]) => (
                    <div key={k} className="space-y-1.5">
                      <FieldLabel htmlFor={`debt-${k}`} required={req}>
                        {t(labelKey)}
                      </FieldLabel>
                      {kind === "money" ? (
                        <MoneyInput
                          id={`debt-${k}`}
                          step="0.01"
                          value={form[k]}
                          onValueChange={(val) => setForm({ ...form, [k]: val })}
                        />
                      ) : (
                        <Input
                          id={`debt-${k}`}
                          type={kind}
                          inputMode={kind === "number" ? "decimal" : undefined}
                          step={kind === "number" ? "0.01" : undefined}
                          className={kind === "number" ? "num" : ""}
                          value={form[k]}
                          onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                        />
                      )}
                    </div>
                  ))}
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="debt-deposit-account" required>
                      {t("loanDepositAccountLabel")}
                    </FieldLabel>
                    <NativeSelect
                      id="debt-deposit-account"
                      required
                      aria-required="true"
                      value={form.depositAccountId}
                      onChange={(e) => setForm({ ...form, depositAccountId: e.target.value })}
                    >
                      <option value="">{t("loanDepositNoneOpt")}</option>
                      {selectableDepositAccounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.name}
                        </option>
                      ))}
                    </NativeSelect>
                    {(!form.depositAccountId ||
                      !selectableDepositAccounts.some((a) => a.id === form.depositAccountId)) && (
                      <p className="text-xs text-loss">
                        {selectableDepositAccounts.length === 0
                          ? t("addBankAccountFirstErr")
                          : t("loanDepositAccountRequiredErr")}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">{t("loanDepositAccountHint")}</p>
                  </div>
                </DialogBody>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setStdModalOpen(false);
                      setEditId(null);
                      setForm(blank);
                    }}
                  >
                    {t("cancel")}
                  </Button>
                  <Button
                    type="button"
                    onClick={save}
                    disabled={
                      !form.name.trim() ||
                      !form.depositAccountId ||
                      !selectableDepositAccounts.some((a) => a.id === form.depositAccountId)
                    }
                  >
                    {editId ? t("save") : t("addStandardLoanBtn")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <StandardLoanPaymentEditDialog
              target={editPaymentTarget}
              onClose={() => setEditPaymentTarget(null)}
            />

            <Dialog
              open={!!payingDebt}
              onOpenChange={(open) => {
                if (!open) setPayingDebt(null);
              }}
            >
              <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="max-w-md">
                <DialogHeader>
                  <DialogTitle>{t("recordLoanPaymentTitle")}</DialogTitle>
                </DialogHeader>
                {payingDebt && (
                  <>
                    <DialogBody className="space-y-3">
                      <p className="text-center text-sm font-medium text-muted-foreground">
                        {payingDebt.name} ·{" "}
                        <span className="num text-loss">
                          {money(debtRemaining(data, payingDebt.id))}
                        </span>
                      </p>
                      <div className="flex flex-col items-center border-0 bg-transparent p-0 py-1 text-center shadow-none">
                        <FieldLabel
                          htmlFor="loan-pay-amount"
                          required
                          className="justify-center text-xs font-medium uppercase tracking-wider text-muted-foreground"
                        >
                          {t("payAmountLabel")}
                        </FieldLabel>
                        <MoneyInput
                          id="loan-pay-amount"
                          autoFocus
                          min="0.01"
                          step="0.01"
                          value={payAmount}
                          onValueChange={setPayAmount}
                          className="mt-1 h-auto w-full border-0 bg-transparent px-0 py-1 text-center text-4xl font-bold tracking-tight shadow-none ring-0 focus-visible:ring-0 focus-visible:outline-hidden sm:text-5xl"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <FieldLabel htmlFor="loan-pay-account" required>
                          {t("payFromAccountLabel")}
                        </FieldLabel>
                        <NativeSelect
                          id="loan-pay-account"
                          value={payAccountId}
                          onChange={(e) => setPayAccountId(e.target.value)}
                        >
                          <option value="">{t("selectAccountOpt")}</option>
                          {selectableCashAccounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name}
                            </option>
                          ))}
                        </NativeSelect>
                      </div>
                      <div className="flex flex-row flex-wrap items-end gap-3.5">
                        <div className="min-w-0 max-w-full space-y-1.5">
                          <FieldLabel htmlFor="loan-pay-date" required>
                            {t("date")}
                          </FieldLabel>
                          <Input
                            id="loan-pay-date"
                            type="date"
                            value={payDate}
                            onChange={(e) => setPayDate(e.target.value)}
                            className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
                          />
                        </div>
                        <div className="min-w-0 max-w-full space-y-1.5">
                          <Label htmlFor="loan-pay-time">{t("time")}</Label>
                          <Input
                            id="loan-pay-time"
                            type="time"
                            step={60}
                            value={payTime}
                            onChange={(e) => setPayTime(e.target.value)}
                            className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="loan-pay-note">{t("comments")}</Label>
                        <Input
                          id="loan-pay-note"
                          value={payNote}
                          onChange={(e) => setPayNote(e.target.value)}
                          placeholder={t("optionalNotePlaceholder")}
                        />
                      </div>
                    </DialogBody>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setPayingDebt(null)}>
                        {t("cancel")}
                      </Button>
                      <Button
                        type="button"
                        onClick={submitDebtPayment}
                        disabled={!payAccountId || !(parseMoneyValue(payAmount) > 0) || !payDate}
                      >
                        {t("recordPaymentBtn")}
                      </Button>
                    </DialogFooter>
                  </>
                )}
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    </>
  );
}
