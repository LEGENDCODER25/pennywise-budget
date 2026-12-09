import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import { CategoryIcon, IconPicker } from "@/lib/account-icons";
import { moveItem, moveToTrash, uid, type Category } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "Categories — Ledgerly" },
      { name: "description", content: "Organise spending into parent categories and subcategories." },
      { property: "og:title", content: "Categories — Ledgerly" },
      {
        property: "og:description",
        content: "Organise spending into parent categories and subcategories.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Categories,
});

function Categories() {
  const ask = useConfirm();
  const { data, update } = useFinance();
  const { t } = useT();
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("tag");
  const used = (pred: (s: { categoryId: string; subcategoryId?: string }) => boolean) =>
    data.transactions.some((tx) => tx.splits.some(pred));
  const setCat = (id: string, fn: (c: Category) => Category) =>
    update((d) => ({ ...d, categories: d.categories.map((c) => (c.id === id ? fn(c) : c)) }));

  return (
    <>
      <PageTitle title={t("categoriesTitle")} sub={t("categoriesSub")} />
      <Panel className="mb-6">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            update((d) => ({
              ...d,
              categories: [
                ...d.categories,
                { id: uid(), name: name.trim(), icon, subcategories: [] },
              ],
            }));
            setName("");
            setIcon("tag");
          }}
        >
          <div className="grid gap-3 md:grid-cols-[1fr_20rem]">
            <div className="space-y-2">
              <FieldLabel htmlFor="new-category-name" required>
                {t("category")}
              </FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="new-category-name"
                  aria-label="New category name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("newCategoryPlaceholder")}
                />
                <Button type="submit" disabled={!name.trim()}>
                  <Plus className="size-4" /> {t("add")}
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t("accountIcon")}</Label>
              <IconPicker value={icon} onChange={setIcon} defaultTab="category" compact />
            </div>
          </div>
        </form>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.categories.map((c, index) => (
          <CategoryCard
            key={c.id}
            cat={c}
            canMoveUp={index > 0}
            canMoveDown={index < data.categories.length - 1}
            onMove={(dir) => update((d) => ({ ...d, categories: moveItem(d.categories, index, dir) }))}
            onMoveSub={(subIndex, dir) =>
              setCat(c.id, (x) => ({
                ...x,
                subcategories: moveItem(x.subcategories, subIndex, dir),
              }))
            }
            onRename={(n) => setCat(c.id, (x) => ({ ...x, name: n }))}
            onSetIcon={(ic) => setCat(c.id, (x) => ({ ...x, icon: ic }))}
            onRenameSub={(sid, n) =>
              setCat(c.id, (x) => ({
                ...x,
                subcategories: x.subcategories.map((s) => (s.id === sid ? { ...s, name: n } : s)),
              }))
            }
            onAddSub={(n) =>
              setCat(c.id, (x) => ({
                ...x,
                subcategories: [...x.subcategories, { id: uid(), name: n }],
              }))
            }
            onRemoveSub={async (sid) => {
              if (used((s) => s.subcategoryId === sid)) {
                toast.error("Transactions use this subcategory.");
                return;
              }
              if (
                !(await ask({
                  title: "Delete this subcategory?",
                  description: "It will stay in the Trashbin for 15 days.",
                }))
              )
                return;
              update((d) => moveToTrash(d, "subcategory", sid));
              toast("Subcategory moved to Trashbin");
            }}
            onDelete={async () => {
              if (used((s) => s.categoryId === c.id)) {
                toast.error("Transactions use this category.");
                return;
              }
              if (
                !(await ask({
                  title: `Delete category "${c.name}"?`,
                  description: "It will stay in the Trashbin for 15 days.",
                }))
              )
                return;
              update((d) => moveToTrash(d, "category", c.id));
              toast("Category moved to Trashbin");
            }}
          />
        ))}
      </div>
    </>
  );
}

function CategoryCard({
  cat,
  canMoveUp,
  canMoveDown,
  onMove,
  onMoveSub,
  onRename,
  onSetIcon,
  onRenameSub,
  onAddSub,
  onRemoveSub,
  onDelete,
}: {
  cat: Category;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (dir: -1 | 1) => void;
  onMoveSub: (index: number, dir: -1 | 1) => void;
  onRename: (n: string) => void;
  onSetIcon: (ic: string) => void;
  onRenameSub: (id: string, n: string) => void;
  onAddSub: (n: string) => void;
  onRemoveSub: (id: string) => void;
  onDelete: () => void;
}) {
  const { t } = useT();
  const [sub, setSub] = useState("");
  const [pickingIcon, setPickingIcon] = useState(false);

  return (
    <Panel>
      <div className="mb-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <button
          type="button"
          onClick={() => setPickingIcon((v) => !v)}
          title="Change category icon"
          aria-label={`Change icon for ${cat.name}`}
          className="flex size-8 items-center justify-center rounded-full bg-secondary text-primary hover:bg-secondary/80"
        >
          <CategoryIcon icon={cat.icon} className="size-4" />
        </button>
        <div className="min-w-0 font-display text-xl font-semibold">
          <InlineRename value={cat.name} ariaLabel="Category name" onRename={onRename} />
        </div>
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${t("moveUp")} ${cat.name}`}
            title={t("moveUp")}
            disabled={!canMoveUp}
            onClick={() => onMove(-1)}
          >
            <ArrowUp className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${t("moveDown")} ${cat.name}`}
            title={t("moveDown")}
            disabled={!canMoveDown}
            onClick={() => onMove(1)}
          >
            <ArrowDown className="size-4" />
          </Button>
          <Button variant="ghost" size="sm" className="text-destructive" onClick={onDelete}>
            {t("delete")}
          </Button>
        </div>
      </div>
      {pickingIcon && (
        <div className="mb-3">
          <IconPicker
            value={cat.icon ?? "tag"}
            onChange={(ic) => {
              onSetIcon(ic);
              setPickingIcon(false);
            }}
            defaultTab="category"
            compact
          />
        </div>
      )}
      <ul className="mb-3 flex flex-wrap gap-1.5">
        {cat.subcategories.map((s, subIdx) => (
          <li
            key={s.id}
            className="flex items-center gap-0.5 rounded-full bg-secondary py-0.5 pl-2 pr-1 text-sm"
          >
            <button
              type="button"
              aria-label={`Move ${s.name} up`}
              disabled={subIdx === 0}
              onClick={() => onMoveSub(subIdx, -1)}
              className="rounded-full p-0.5 text-muted-foreground hover:bg-muted disabled:opacity-30"
            >
              <ArrowLeft className="size-3" />
            </button>
            <InlineRename
              value={s.name}
              ariaLabel={`Subcategory ${s.name}`}
              onRename={(n) => onRenameSub(s.id, n)}
              className="px-1"
            />
            <button
              type="button"
              aria-label={`Move ${s.name} down`}
              disabled={subIdx === cat.subcategories.length - 1}
              onClick={() => onMoveSub(subIdx, 1)}
              className="rounded-full p-0.5 text-muted-foreground hover:bg-muted disabled:opacity-30"
            >
              <ArrowRight className="size-3" />
            </button>
            <button
              type="button"
              aria-label={`Remove ${s.name}`}
              onClick={() => onRemoveSub(s.id)}
              className="rounded-full p-0.5 hover:bg-muted"
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
        {cat.subcategories.length === 0 && (
          <li className="text-xs text-muted-foreground">No subcategories</li>
        )}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (sub.trim()) {
            onAddSub(sub.trim());
            setSub("");
          }
        }}
      >
        <Input
          aria-label={`New subcategory for ${cat.name}`}
          value={sub}
          onChange={(e) => setSub(e.target.value)}
          placeholder="Add subcategory"
          className="h-8"
        />
        <Button type="submit" size="sm" variant="outline" disabled={!sub.trim()}>
          {t("add")}
        </Button>
      </form>
    </Panel>
  );
}

