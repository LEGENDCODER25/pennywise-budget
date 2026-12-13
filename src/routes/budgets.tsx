import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { BudgetBars } from "@/components/finance/BudgetBars";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import { moveToTrash, visibleCategories } from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/budgets")({
  head: () => ({
    meta: [
      { title: "Budgets — Ledgerly" },
      { name: "description", content: "Monthly spending budgets per category with progress bars." },
      { property: "og:title", content: "Budgets — Ledgerly" },
      {
        property: "og:description",
        content: "Monthly spending budgets per category with progress bars.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Budgets,
});

function Budgets() {
  const { data, update } = useFinance();
  const { t } = useT();
  const ask = useConfirm();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [categoryId, setCategory] = useState("");
  const [amount, setAmount] = useState("0.00");
  const valid = !!categoryId && Number(amount) > 0;
  const save = () => {
    if (!valid) return;
    update((d) => ({
      ...d,
      budgets: [
        ...d.budgets.filter((b) => b.categoryId !== categoryId),
        { categoryId, amount: Math.round(Number(amount) * 100) / 100 },
      ],
    }));
    toast.success("Budget saved");
    setCategory("");
    setAmount("0.00");
  };
  return (
    <>
      <PageTitle
        title={t("budgetsTitle")}
        sub="Monthly spending limits per category. Refunds and reimbursements count against spending."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Progress</h2>
            <Input
              aria-label="Month"
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-9 w-40"
            />
          </div>
          <BudgetBars
            month={month}
            action={(b) => (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete ${b.name} budget`}
                onClick={async () => {
                  if (
                    !(await ask({
                      title: `Delete the ${b.name} budget?`,
                      description: "It will stay in the Trashbin for 15 days.",
                      action: "Delete",
                    }))
                  )
                    return;
                  update((d) => moveToTrash(d, "budget", b.categoryId));
                  toast("Budget moved to Trashbin");
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          />
        </Panel>
        <Panel title="Set a budget">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="budget-cat" required>
                {t("category")}
              </FieldLabel>
              <NativeSelect
                id="budget-cat"
                value={categoryId}
                onChange={(e) => {
                  setCategory(e.target.value);
                  const b = data.budgets.find((x) => x.categoryId === e.target.value);
                  setAmount(b ? formatMoneyInput(b.amount) : "0.00");
                }}
              >
                <option value="">Choose category</option>
                {visibleCategories(data).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="budget-amount" required>
                Monthly budget
              </FieldLabel>
              <MoneyInput id="budget-amount" min="0" value={amount} onValueChange={setAmount} />
            </div>
            <Button onClick={save} disabled={!valid}>
              Save budget
            </Button>
          </div>
        </Panel>
      </div>
    </>
  );
}
