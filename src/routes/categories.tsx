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
import { CategoryIcon, IconPicker, suggestCategoryIcon } from "@/lib/account-icons";
import {
  effectiveSetupMode,
  mergeVisibleOrder,
  moveToTrash,
  uid,
  visibleCategories,
  type Category,
} from "@/lib/finance";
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
  const [iconTouched, setIconTouched] = useState(false);
  const shownCategories = visibleCategories(data);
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
            const switchedToBoth = effectiveSetupMode(data) === "default";
            update((d) => ({
              ...d,
              settings:
                effectiveSetupMode(d) === "default"
                  ? { ...d.settings, setupMode: "both" }
                  : d.settings,
              categories: [
                ...d.categories,
                { id: uid(), name: name.trim(), icon, source: "custom", subcategories: [] },
              ],
            }));
            if (switchedToBoth) {
              toast.success("Category added (switched to Both so custom items appear)");
            }
            setName("");
            setIcon("tag");
            setIconTouched(false);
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
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setName(nextName);
                    if (!iconTouched) setIcon(suggestCategoryIcon(nextName));
                  }}
                  placeholder={t("newCategoryPlaceholder")}
                />
                <Button type="submit" disabled={!name.trim()}>
                  <Plus className="size-4" /> {t("add")}
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>{t("accountIcon")}</Label>
              <IconPicker
                value={icon}
                onChange={(ic) => {
                  setIcon(ic);
                  setIconTouched(true);
                }}
                defaultTab="category"
                compact
              />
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
          items={shownCategories}
          className={view === "grid" ? "grid grid-cols-3 gap-2.5 sm:gap-3" : "space-y-2"}
          onChange={(categories) =>
            update((d) => ({ ...d, categories: mergeVisibleOrder(d.categories, categories) }))
          }
        >
          {(c) => (
            <div className="min-w-0">
              <div className="flex min-w-0 items-start gap-1.5">
                <CategoryIcon
                  icon={c.icon}
                  name={c.name}
                  className="mt-0.5 size-4 shrink-0 text-primary"
                />
                <p className="min-w-0 break-words text-sm font-semibold leading-tight text-foreground sm:text-base">
                  {c.name}
                </p>
              </div>
              <p className="mt-1 text-[11px] font-normal text-muted-foreground">
                {c.subcategories.length} {c.subcategories.length === 1 ? "sub" : "subs"}
              </p>
            </div>
          )}
        </ReorderItems>
      ) : (
        <ul
          className={
            view === "grid" ? "grid grid-cols-3 gap-2.5 sm:gap-3" : "divide-y divide-border"
          }
        >
          {shownCategories.map((c) => (
            <li key={c.id} className="min-w-0">
              <Button
                variant="ghost"
                className={
                  view === "grid"
                    ? "h-full min-h-24 w-full flex-col items-start justify-between gap-2 whitespace-normal rounded-md border border-border bg-paper p-2.5 text-left hover:bg-muted sm:p-3"
                    : "h-auto w-full justify-between gap-3 whitespace-normal py-3 text-left"
                }
                onClick={() => setSelected(c.id)}
              >
                <div className="flex min-w-0 items-start gap-1.5">
                  <CategoryIcon
                    icon={c.icon}
                    name={c.name}
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                  <span className="min-w-0 break-words text-sm font-semibold leading-tight text-foreground sm:text-base">
                    {c.name}
                  </span>
                </div>
                <span className="text-[11px] font-normal text-muted-foreground">
                  {c.subcategories.length} {c.subcategories.length === 1 ? "sub" : "subs"}
                </span>
              </Button>
            </li>
          ))}
          {shownCategories.length === 0 && (
            <li className="col-span-full text-sm text-muted-foreground">
              No categories in this mode yet.
            </li>
          )}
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
                onSetSubIcon={(sid, ic) =>
                  setCat(c.id, (x) => ({
                    ...x,
                    subcategories: x.subcategories.map((s) =>
                      s.id === sid ? { ...s, icon: ic } : s,
                    ),
                  }))
                }
                onAddSub={(n, ic) =>
                  setCat(c.id, (x) => ({
                    ...x,
                    subcategories: [
                      ...x.subcategories,
                      { id: uid(), name: n, ...(ic ? { icon: ic } : {}) },
                    ],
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
  onSetSubIcon,
  onAddSub,
  onRemoveSub,
  onDelete,
}: {
  cat: Category;
  onReorderSub: (items: Category["subcategories"]) => void;
  onRename: (n: string) => void;
  onSetIcon: (ic: string) => void;
  onRenameSub: (id: string, n: string) => void;
  onSetSubIcon: (id: string, ic: string) => void;
  onAddSub: (n: string, icon?: string) => void;
  onRemoveSub: (id: string) => void;
  onDelete: () => void;
}) {
  const { t } = useT();
  const [reordering, setReordering] = useState(false);
  const [sub, setSub] = useState("");
  const [subIcon, setSubIcon] = useState("tag");
  const [subIconTouched, setSubIconTouched] = useState(false);
  const [pickingNewSubIcon, setPickingNewSubIcon] = useState(false);
  const [pickingIcon, setPickingIcon] = useState(false);
  const [pickingSubId, setPickingSubId] = useState<string | null>(null);

  const editingSub = cat.subcategories.find((s) => s.id === pickingSubId);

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
          <CategoryIcon icon={cat.icon} name={cat.name} className="size-5" />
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
            value={cat.icon ?? suggestCategoryIcon(cat.name)}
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
          {(s) => (
            <span className="flex items-center gap-2">
              <CategoryIcon icon={s.icon} name={s.name} className="size-4 shrink-0" />
              <span>{s.name}</span>
            </span>
          )}
        </ReorderItems>
      ) : (
        <ul className="mb-3 flex flex-wrap gap-1.5">
          {cat.subcategories.map((s) => (
            <li
              key={s.id}
              className="flex items-center gap-0.5 rounded-full bg-secondary py-0.5 pl-1.5 pr-1 text-sm"
            >
              <Button
                variant="ghost"
                size="icon"
                type="button"
                aria-label={`Change icon for ${s.name}`}
                title="Change subcategory icon"
                onClick={() => setPickingSubId((cur) => (cur === s.id ? null : s.id))}
                className="size-6 rounded-full hover:bg-muted"
              >
                <CategoryIcon icon={s.icon} name={s.name} className="size-3.5" />
              </Button>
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
                className="size-6 rounded-full p-0.5 hover:bg-muted"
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
      {editingSub && (
        <div className="mb-3 space-y-1.5 rounded-md border border-border bg-muted/30 p-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>Icon for {editingSub.name}</span>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setPickingSubId(null)}
            >
              Close
            </button>
          </div>
          <IconPicker
            value={editingSub.icon ?? suggestCategoryIcon(editingSub.name)}
            onChange={(ic) => {
              onSetSubIcon(editingSub.id, ic);
              setPickingSubId(null);
            }}
            defaultTab="category"
            compact
          />
        </div>
      )}
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (sub.trim()) {
            onAddSub(sub.trim(), subIcon);
            setSub("");
            setSubIcon("tag");
            setSubIconTouched(false);
            setPickingNewSubIcon(false);
          }
        }}
      >
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-8 shrink-0"
            aria-label="Choose new subcategory icon"
            title="Choose subcategory icon"
            onClick={() => setPickingNewSubIcon((v) => !v)}
          >
            <CategoryIcon icon={subIcon} name={sub} className="size-4" />
          </Button>
          <Input
            aria-label={`New subcategory for ${cat.name}`}
            value={sub}
            onChange={(e) => {
              const nextSub = e.target.value;
              setSub(nextSub);
              if (!subIconTouched) setSubIcon(suggestCategoryIcon(nextSub));
            }}
            placeholder="Add subcategory"
            className="h-8"
          />
          <Button type="submit" size="sm" variant="outline" disabled={!sub.trim()}>
            {t("add")}
          </Button>
        </div>
        {pickingNewSubIcon && (
          <IconPicker
            value={subIcon}
            onChange={(ic) => {
              setSubIcon(ic);
              setSubIconTouched(true);
              setPickingNewSubIcon(false);
            }}
            defaultTab="category"
            compact
          />
        )}
      </form>
    </div>
  );
}
