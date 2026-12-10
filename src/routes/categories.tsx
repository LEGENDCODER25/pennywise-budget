import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ReorderItems } from "@/components/finance/ReorderItems";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import { CategoryIcon, IconPicker } from "@/lib/account-icons";
import { moveToTrash, uid, type Category } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "Categories — Ledgerly" },
      {
        name: "description",
        content: "Organise spending into parent categories and subcategories.",
      },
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
  const [selected, setSelected] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [viewOverride, setView] = useState<"grid" | "list" | null>(null);
  const view = viewOverride ?? data.settings.defaultView ?? "grid";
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
      <div className="mb-4 flex items-center justify-end gap-3">
        <Label htmlFor="category-grid">List</Label>
        <Switch
          id="category-grid"
          aria-label="Category grid view"
          checked={view === "grid"}
          onCheckedChange={(grid) => setView(grid ? "grid" : "list")}
        />
        <span className="text-sm">Grid</span>
        <Button variant="outline" size="sm" onClick={() => setReordering((value) => !value)}>
          {reordering ? "Done" : "Reorder"}
        </Button>
      </div>
      {reordering ? (
        <ReorderItems
          items={data.categories}
          className={view === "grid" ? "grid grid-cols-2 gap-3 lg:grid-cols-3" : "space-y-2"}
          onChange={(categories) => update((d) => ({ ...d, categories }))}
        >
          {(c) => (
            <div>
              <CategoryIcon icon={c.icon} className="mb-2 size-6 text-primary" />
              <p className="break-words font-medium">{c.name}</p>
            </div>
          )}
        </ReorderItems>
      ) : (
        <ul
          className={
            view === "grid" ? "grid grid-cols-2 gap-3 lg:grid-cols-3" : "divide-y divide-border"
          }
        >
          {data.categories.map((c) => (
            <li key={c.id} className="min-w-0">
              <Button
                variant="ghost"
                className={
                  view === "grid"
                    ? "h-full min-h-28 w-full flex-col items-start justify-start gap-3 whitespace-normal rounded-md border border-border bg-paper p-3 text-left"
                    : "h-auto w-full justify-start gap-3 whitespace-normal py-3 text-left"
                }
                onClick={() => setSelected(c.id)}
              >
                <CategoryIcon icon={c.icon} className="size-6 shrink-0 text-primary" />
                <span className="break-words">{c.name}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Category details</DialogTitle>
          </DialogHeader>
          {data.categories
            .filter((c) => c.id === selected)
            .map((c) => (
              <CategoryCard
                key={c.id}
                onReorderSub={(subcategories) => setCat(c.id, (x) => ({ ...x, subcategories }))}
                cat={c}
                onRename={(n) => setCat(c.id, (x) => ({ ...x, name: n }))}
                onSetIcon={(ic) => setCat(c.id, (x) => ({ ...x, icon: ic }))}
                onRenameSub={(sid, n) =>
                  setCat(c.id, (x) => ({
                    ...x,
                    subcategories: x.subcategories.map((s) =>
                      s.id === sid ? { ...s, name: n } : s,
                    ),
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
                  setSelected(null);
                }}
              />
            ))}
        </DialogContent>
      </Dialog>
    </>
  );
}

function CategoryCard({
  cat,
  onReorderSub,
  onRename,
  onSetIcon,
  onRenameSub,
  onAddSub,
  onRemoveSub,
  onDelete,
}: {
  cat: Category;
  onReorderSub: (items: Category["subcategories"]) => void;
  onRename: (n: string) => void;
  onSetIcon: (ic: string) => void;
  onRenameSub: (id: string, n: string) => void;
  onAddSub: (n: string) => void;
  onRemoveSub: (id: string) => void;
  onDelete: () => void;
}) {
  const { t } = useT();
  const [reordering, setReordering] = useState(false);
  const [sub, setSub] = useState("");
  const [pickingIcon, setPickingIcon] = useState(false);

  return (
    <div>
      <div className="mb-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          type="button"
          onClick={() => setPickingIcon((v) => !v)}
          title="Change category icon"
          aria-label={`Change icon for ${cat.name}`}
          className="flex size-8 items-center justify-center rounded-full bg-secondary text-primary hover:bg-secondary/80"
        >
          <CategoryIcon icon={cat.icon} className="size-4" />
        </Button>
        <div className="min-w-0 font-display text-xl font-semibold">
          <InlineRename value={cat.name} ariaLabel="Category name" onRename={onRename} />
        </div>
        <div className="flex items-center gap-0.5">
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
      <div className="mb-3 flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setReordering((value) => !value)}>
          {reordering ? "Done" : "Reorder"}
        </Button>
      </div>
      {reordering ? (
        <ReorderItems items={cat.subcategories} className="mb-3 space-y-2" onChange={onReorderSub}>
          {(s) => <span>{s.name}</span>}
        </ReorderItems>
      ) : (
        <ul className="mb-3 flex flex-wrap gap-1.5">
          {cat.subcategories.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-0.5 rounded-full bg-secondary py-0.5 pl-2 pr-1 text-sm"
            >
              <InlineRename
                value={s.name}
                ariaLabel={`Subcategory ${s.name}`}
                onRename={(n) => onRenameSub(s.id, n)}
                className="px-1"
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                aria-label={`Remove ${s.name}`}
                onClick={() => onRemoveSub(s.id)}
                className="rounded-full p-0.5 hover:bg-muted"
              >
                <X className="size-3.5" />
              </Button>
            </li>
          ))}
          {cat.subcategories.length === 0 && (
            <li className="text-xs text-muted-foreground">No subcategories</li>
          )}
        </ul>
      )}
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
    </div>
  );
}
