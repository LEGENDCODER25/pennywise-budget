import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Handshake, Landmark, Plus, Printer, Sprout } from "lucide-react";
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
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import {
  debtPaid,
  debtRemaining,
  formatTxDateTime,
  money,
  moveToTrash,
  sortTransactionsDesc,
  uid,
  type Debt,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT, type DictKey } from "@/lib/i18n";
import { downloadDebtPdf } from "@/lib/pdf";

export const Route = createFileRoute("/debts")({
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
  ["principal", "debtOriginalPrincipal", "money", false],
  ["startingBalance", "debtBalanceOwedNow", "money", false],
  ["interestRate", "debtAprInput", "number", false],
  ["minimumPayment", "debtMinimumPayment", "money", false],
] as const satisfies readonly (readonly [string, DictKey, string, boolean])[];

type Form = Record<(typeof FIELDS)[number][0], string>;
const blank: Form = {
  name: "",
  lender: "",
  principal: "0",
  startingBalance: "0",
  interestRate: "",
  minimumPayment: "0",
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

  const activeCropCount = (data.cropLimits ?? []).filter((c) => c.status === "active").length;
  const standardCount = data.debts.length;
  const arhtiyaCount = (data.arhtiyaLoans ?? []).length;

  const save = () => {
    if (!form.name.trim()) return;
    const p = Number(form.principal) || 0;
    const sb = Number(form.startingBalance);
    const d: Debt = {
      id: editId ?? uid(),
      name: form.name.trim(),
      lender: form.lender.trim(),
      principal: Math.round(p * 100) / 100,
      startingBalance: Math.round((sb > 0 ? sb : p) * 100) / 100,
      interestRate: Number(form.interestRate) || 0,
      minimumPayment: Math.round((Number(form.minimumPayment) || 0) * 100) / 100,
    };
    update((x) => ({
      ...x,
      debts: editId ? x.debts.map((y) => (y.id === editId ? d : y)) : [...x.debts, d],
    }));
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
        ? "border-transparent bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 text-white shadow-sm"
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
              setForm(blank);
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
                        <ul className="space-y-0.5 text-sm">
                          {payments.slice(0, 5).map((tx) => (
                            <li key={tx.id} className="flex justify-between gap-2">
                              <span>
                                <span className="num text-xs text-muted-foreground">
                                  {formatTxDateTime(tx.date, tx.time)}
                                </span>{" "}
                                {tx.description}
                              </span>
                              <span className="num">{money(tx.amount)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/transactions" search={{ account: "", category: "", tag: "" }}>
                          {t("recordPaymentBtn")}
                        </Link>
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
                              description: t("staysInTrash15Days"),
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
                  {FIELDS.map(([k, labelKey, kind, req]) => (
                    <div key={k} className="space-y-1.5">
                      <FieldLabel htmlFor={`debt-${k}`} required={req}>
                        {t(labelKey)}
                      </FieldLabel>
                      {kind === "money" ? (
                        <MoneyInput
                          id={`debt-${k}`}
                          value={form[k]}
                          onValueChange={(val) => setForm({ ...form, [k]: val })}
                        />
                      ) : (
                        <Input
                          id={`debt-${k}`}
                          type={kind}
                          step={kind === "number" ? "any" : undefined}
                          className={kind === "number" ? "num" : ""}
                          value={form[k]}
                          onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                        />
                      )}
                    </div>
                  ))}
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
                  <Button type="button" onClick={save} disabled={!form.name.trim()}>
                    {editId ? t("save") : t("addStandardLoanBtn")}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    </>
  );
}
