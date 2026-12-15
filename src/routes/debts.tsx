import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Printer, Sprout } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import { useT } from "@/lib/i18n";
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
  ["name", "Name", "text", true],
  ["lender", "Lender", "text", false],
  ["principal", "Original principal", "money", false],
  ["startingBalance", "Balance owed now", "money", false],
  ["interestRate", "Interest rate (APR %)", "number", false],
  ["minimumPayment", "Minimum payment", "money", false],
] as const;
type Form = Record<(typeof FIELDS)[number][0], string>;
const blank: Form = {
  name: "",
  lender: "",
  principal: "0.00",
  startingBalance: "0.00",
  interestRate: "",
  minimumPayment: "0.00",
};

function Debts() {
  const { data, update } = useFinance();
  const { t } = useT();
  const ask = useConfirm();
  const [form, setForm] = useState<Form>(blank);
  const [editId, setEditId] = useState<string | null>(null);
  const [loanFormKind, setLoanFormKind] = useState<"standard" | "arhtiya">("standard");
  const [arhtiyaForm, setArhtiyaForm] = useState<ArhtiyaFormState>(() => makeBlankArhtiyaForm());
  const [editArhtiyaId, setEditArhtiyaId] = useState<string | null>(null);
  const [section, setSection] = useState<"debts" | "crop">("debts");
  const loanFormPanelRef = useRef<HTMLDivElement>(null);
  const activeCropCount = (data.cropLimits ?? []).filter((c) => c.status === "active").length;
  const standardAndArhtiyaCount = data.debts.length + (data.arhtiyaLoans ?? []).length;

  const scrollAndFocusForm = () => {
    requestAnimationFrame(() => {
      const container = loanFormPanelRef.current;
      if (!container) return;
      container.scrollIntoView?.({ behavior: "smooth", block: "center" });
      const firstInput = container.querySelector<HTMLElement>(
        "input:not([disabled]):not([type='hidden']), select:not([disabled])",
      );
      firstInput?.focus?.({ preventScroll: true });
    });
  };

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
    toast.success(editId ? "Debt updated" : "Debt added");
    setForm(blank);
    setEditId(null);
  };

  return (
    <>
      <PageTitle
        title={t("debtsTitle")}
        sub={
          section === "debts"
            ? "Link a payment by choosing the debt when you add an expense transaction — it reduces the balance here."
            : "Track 10-year revolving agricultural crop limits, transfers to bank accounts, implied interest rates, and cycle renewals."
        }
        action={
          section === "debts" ? (
            <Button
              variant="outline"
              size="sm"
              className="border-2 border-slate-600 bg-slate-200 font-semibold text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              onClick={() => setSection("crop")}
            >
              <Sprout className="size-4" /> Crop Limit / Revolving Loan ({activeCropCount})
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="border-2 border-slate-600 bg-slate-200 font-semibold text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              onClick={() => setSection("debts")}
            >
              Back to Debts &amp; Loans
            </Button>
          )
        }
      />
      <div
        role="tablist"
        aria-label="Debts & Loans sections"
        className="mb-5 inline-flex flex-wrap gap-2 rounded-lg border border-slate-300 bg-slate-100 p-1.5 dark:border-slate-700 dark:bg-slate-900/70"
      >
        <button
          type="button"
          role="tab"
          aria-selected={section === "debts"}
          onClick={() => setSection("debts")}
          className={`rounded-md border-2 px-3.5 py-1.5 text-sm font-semibold transition ${
            section === "debts"
              ? "border-transparent bg-gradient-to-r from-slate-800 via-blue-900 to-sky-900 text-white shadow-sm"
              : "border-slate-600 bg-slate-200 text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          Debts &amp; Loans ({standardAndArhtiyaCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={section === "crop"}
          onClick={() => setSection("crop")}
          className={`inline-flex items-center gap-1.5 rounded-md border-2 px-3.5 py-1.5 text-sm font-semibold transition ${
            section === "crop"
              ? "border-transparent bg-gradient-to-r from-slate-800 via-blue-900 to-sky-900 text-white shadow-sm"
              : "border-slate-600 bg-slate-200 text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          }`}
        >
          <Sprout className="size-4" /> Crop Limit / Revolving Loan ({activeCropCount})
        </button>
      </div>
      {section === "crop" ? (
        <CropLimitsSection />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-4">
            {standardAndArhtiyaCount === 0 && (
              <Panel>
                <p className="text-sm text-muted-foreground">No debts tracked.</p>
              </Panel>
            )}
            <ArhtiyaLoanCards
              onEditLoan={(loan) => {
                setEditId(null);
                setForm(blank);
                setLoanFormKind("arhtiya");
                setEditArhtiyaId(loan.id);
                setArhtiyaForm(arhtiyaFormFromLoan(loan));
                scrollAndFocusForm();
              }}
            />
            {data.debts.map((d) => {
              const remaining = debtRemaining(data, d.id);
              const paidPct = d.principal > 0 ? ((d.principal - remaining) / d.principal) * 100 : 0;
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
                              debts: x.debts.map((y) => (y.id === d.id ? { ...y, name: next } : y)),
                            }))
                          }
                        />
                      </h2>
                      <div className="text-xs text-muted-foreground">
                        {d.lender ? (
                          <InlineRename
                            value={d.lender}
                            ariaLabel={`Rename lender ${d.lender}`}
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
                        Remaining
                      </p>
                      <p className="num text-2xl text-loss" data-testid={`remaining-${d.name}`}>
                        {money(remaining)}
                      </p>
                    </div>
                  </div>
                  <Progress value={paidPct} className="my-4 h-2" />
                  <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs text-muted-foreground">Principal</dt>
                      <dd className="num">{money(d.principal)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">APR</dt>
                      <dd className="num">{d.interestRate}%</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Min. payment</dt>
                      <dd className="num">{money(d.minimumPayment)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Est. interest / mo</dt>
                      <dd className="num">{money(monthlyInterest)}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 border-t border-border pt-3">
                    <p className="mb-1 text-xs text-muted-foreground">
                      Linked payments · {money(debtPaid(data, d.id))} total
                    </p>
                    {payments.length === 0 ? (
                      <p className="text-xs text-muted-foreground">None yet.</p>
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
                        Record payment
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void downloadDebtPdf(data, d)}
                    >
                      <Printer className="size-4" /> Print / Download PDF
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditArhtiyaId(null);
                        setLoanFormKind("standard");
                        setEditId(d.id);
                        setForm({
                          name: d.name,
                          lender: d.lender,
                          principal: formatMoneyInput(d.principal),
                          startingBalance: formatMoneyInput(d.startingBalance),
                          interestRate: String(d.interestRate),
                          minimumPayment: formatMoneyInput(d.minimumPayment),
                        });
                        scrollAndFocusForm();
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
                          toast.error("Unlink or delete its payments first.");
                          return;
                        }
                        if (
                          !(await ask({
                            title: `Delete "${d.name}"?`,
                            description: "It will stay in the Trashbin for 15 days.",
                          }))
                        )
                          return;
                        update((x) => moveToTrash(x, "debt", d.id));
                        toast("Debt moved to Trashbin");
                      }}
                    >
                      {t("delete")}
                    </Button>
                  </div>
                </Panel>
              );
            })}
          </div>
          <div ref={loanFormPanelRef}>
            <Panel
              title={
                loanFormKind === "arhtiya"
                  ? editArhtiyaId
                    ? "Edit Arhtiya loan"
                    : "New Arhtiya loan"
                  : editId
                    ? "Edit debt"
                    : "New debt or loan"
              }
            >
              <div
                role="group"
                aria-label="Loan type"
                className="mb-4 grid grid-cols-2 gap-2 rounded-lg border border-slate-300 bg-slate-100 p-1.5 dark:border-slate-700 dark:bg-slate-900/70"
              >
                <button
                  type="button"
                  aria-pressed={loanFormKind === "standard"}
                  onClick={() => {
                    setLoanFormKind("standard");
                    setEditArhtiyaId(null);
                  }}
                  className={`rounded-md border-2 px-2.5 py-1.5 text-xs font-semibold transition ${
                    loanFormKind === "standard"
                      ? "border-transparent bg-gradient-to-r from-slate-800 via-blue-900 to-sky-900 text-white shadow-sm"
                      : "border-slate-600 bg-slate-200 text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  }`}
                >
                  Standard Debt / Loan
                </button>
                <button
                  type="button"
                  aria-pressed={loanFormKind === "arhtiya"}
                  onClick={() => {
                    setLoanFormKind("arhtiya");
                    setEditId(null);
                  }}
                  className={`rounded-md border-2 px-2.5 py-1.5 text-xs font-semibold transition ${
                    loanFormKind === "arhtiya"
                      ? "border-transparent bg-gradient-to-r from-slate-800 via-blue-900 to-sky-900 text-white shadow-sm"
                      : "border-slate-600 bg-slate-200 text-slate-900 hover:bg-slate-300 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  }`}
                >
                  Merchant / Arhtiya Loan
                </button>
              </div>
              {loanFormKind === "arhtiya" ? (
                <ArhtiyaLoanFormFields
                  form={arhtiyaForm}
                  onChange={setArhtiyaForm}
                  editId={editArhtiyaId}
                  onCancel={() => {
                    setEditArhtiyaId(null);
                    setArhtiyaForm(makeBlankArhtiyaForm());
                  }}
                />
              ) : (
                <div className="space-y-3">
                  {FIELDS.map(([k, label, kind, req]) => (
                    <div key={k} className="space-y-1.5">
                      <FieldLabel htmlFor={`debt-${k}`} required={req}>
                        {label}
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
                          step="0.01"
                          className={kind === "number" ? "num" : ""}
                          value={form[k]}
                          onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                        />
                      )}
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button onClick={save} disabled={!form.name.trim()}>
                      {editId ? t("save") : "Add debt"}
                    </Button>
                    {editId && (
                      <Button
                        variant="outline"
                        onClick={() => {
                          setEditId(null);
                          setForm(blank);
                        }}
                      >
                        {t("cancel")}
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
