import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { BudgetBars } from "@/components/finance/BudgetBars";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { MoneyInput, formatMoneyInput, parseMoneyValue } from "@/components/finance/MoneyInput";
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

interface EditBudgetState {
  originalCategoryId: string;
  categoryId: string;
  amount: string;
  note: string;
}

function Budgets() {
  const { data, update } = useFinance();
  const { t, tf } = useT();
  const ask = useConfirm();
  const [month, setMonth] = useState(today().slice(0, 7));
  const [categoryId, setCategory] = useState("");
  const [amount, setAmount] = useState("0");
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<EditBudgetState | null>(null);

  const parsedAmount = parseMoneyValue(amount);
  const valid = !!categoryId && parsedAmount > 0;
  const save = () => {
    if (!valid) return;
    const cleanNote = note.trim();
    update((d) => ({
      ...d,
      budgets: [
        ...d.budgets.filter((b) => b.categoryId !== categoryId),
        {
          categoryId,
          amount: Math.round(parsedAmount * 100) / 100,
          ...(cleanNote ? { note: cleanNote } : {}),
        },
      ],
    }));
    toast.success(t("budgetSavedToast"));
    setCategory("");
    setAmount("0");
    setNote("");
  };

  const editAmountNum = editing ? parseMoneyValue(editing.amount) : 0;
  const editValid = !!editing && !!editing.categoryId && editAmountNum > 0;
  const saveEdit = () => {
    if (!editing || !editValid) return;
    const cleanNote = editing.note.trim();
    update((d) => ({
      ...d,
      budgets: [
        ...d.budgets.filter(
          (b) => b.categoryId !== editing.originalCategoryId && b.categoryId !== editing.categoryId,
        ),
        {
          categoryId: editing.categoryId,
          amount: Math.round(editAmountNum * 100) / 100,
          ...(cleanNote ? { note: cleanNote } : {}),
        },
      ],
    }));
    toast.success(t("budgetUpdatedToast"));
    setEditing(null);
  };

  const cats = visibleCategories(data);

  return (
    <>
      <PageTitle title={t("budgetsTitle")} sub={t("budgetsSub")} />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">{t("progressTitle")}</h2>
            <Input
              aria-label={t("monthAria")}
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-9 w-40"
            />
          </div>
          <BudgetBars
            month={month}
            action={(b) => (
              <span className="flex shrink-0 items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Edit ${b.name} budget`}
                  onClick={() =>
                    setEditing({
                      originalCategoryId: b.categoryId,
                      categoryId: b.categoryId,
                      amount: formatMoneyInput(b.budget),
                      note: b.note ?? "",
                    })
                  }
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${b.name} budget`}
                  onClick={async () => {
                    if (
                      !(await ask({
                        title: tf("deleteBudgetTitle", { name: b.name }),
                        description: t("staysInTrash15Days"),
                        action: t("delete"),
                      }))
                    )
                      return;
                    update((d) => moveToTrash(d, "budget", b.categoryId));
                    toast(t("budgetMovedTrashToast"));
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </span>
            )}
          />
        </Panel>
        <Panel title={t("setBudgetTitle")}>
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
                  setAmount(b ? formatMoneyInput(b.amount) : "0");
                  setNote(b?.note ?? "");
                }}
              >
                <option value="">{t("chooseCategoryOpt")}</option>
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="budget-amount" required>
                {t("monthlyBudgetLabel")}
              </FieldLabel>
              <MoneyInput id="budget-amount" min="0" value={amount} onValueChange={setAmount} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="budget-note">{t("budgetNoteLabel")}</Label>
              <Input
                id="budget-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("budgetNotePlaceholder")}
              />
            </div>
            <Button onClick={save} disabled={!valid}>
              {t("saveBudgetBtn")}
            </Button>
          </div>
        </Panel>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("editBudgetTitle")}</DialogTitle>
          </DialogHeader>
          {editing && (
            <>
              <DialogBody className="space-y-3">
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="edit-budget-cat" required>
                    {t("category")}
                  </FieldLabel>
                  <NativeSelect
                    id="edit-budget-cat"
                    value={editing.categoryId}
                    onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  >
                    <option value="">{t("chooseCategoryOpt")}</option>
                    {cats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="edit-budget-amount" required>
                    {t("monthlyBudgetLabel")}
                  </FieldLabel>
                  <MoneyInput
                    id="edit-budget-amount"
                    autoFocus
                    min="0"
                    step="0.01"
                    value={editing.amount}
                    onValueChange={(v) => setEditing({ ...editing, amount: v })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-budget-note">{t("budgetNoteLabel")}</Label>
                  <Input
                    id="edit-budget-note"
                    value={editing.note}
                    onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                    placeholder={t("budgetNotePlaceholder")}
                  />
                </div>
              </DialogBody>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  {t("cancel")}
                </Button>
                <Button type="button" onClick={saveEdit} disabled={!editValid}>
                  {t("save")}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
