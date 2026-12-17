import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Printer, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ReorderItems } from "@/components/finance/ReorderItems";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { PinVerifyDialog } from "@/components/finance/PinVerifyDialog";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import { CategoryIcon, IconPicker, suggestCategoryIcon } from "@/lib/account-icons";
import {
  bulkDeleteCategories,
  effectiveSetupMode,
  mergeVisibleOrder,
  moveToTrash,
  previewBulkDeleteCategories,
  uid,
  visibleCategories,
  type Category,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { formatLang, useT } from "@/lib/i18n";
import { downloadCategoryPdf } from "@/lib/pdf";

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
  const { t, tf, lang } = useT();
  const [selected, setSelected] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [pinOpen, setPinOpen] = useState(false);
  const [viewOverride, setView] = useState<"grid" | "list" | null>(null);
  const view = viewOverride ?? data.settings.defaultView ?? "grid";
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("tag");
  const [iconTouched, setIconTouched] = useState(false);
  const shownCategories = visibleCategories(data);
  const activeSelectedIds = shownCategories.filter((c) => selectedIds.has(c.id)).map((c) => c.id);
  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const catPreview = previewBulkDeleteCategories(data, activeSelectedIds);
  const catDeleteDesc = [
    formatLang(
      `Move ${catPreview.eligible.length} ${catPreview.eligible.length === 1 ? "category" : "categories"} to the Trashbin (kept for 15 days).`,
      `${catPreview.eligible.length} ${catPreview.eligible.length === 1 ? "ਸ਼੍ਰੇਣੀ" : "ਸ਼੍ਰੇਣੀਆਂ"} ਰੱਦੀ ਵਿੱਚ ਭੇਜੋ (15 ਦਿਨਾਂ ਲਈ ਸੁਰੱਖਿਅਤ)।`,
      lang,
    ),
    catPreview.blocked.length > 0
      ? formatLang(
          `${catPreview.blocked.length} selected ${catPreview.blocked.length === 1 ? "category is" : "categories are"} used by existing transactions and will be skipped.`,
          `${catPreview.blocked.length} ਚੁਣੀਆਂ ਸ਼੍ਰੇਣੀਆਂ ਮੌਜੂਦਾ ਲੈਣ-ਦੇਣ ਵਿੱਚ ਵਰਤੀਆਂ ਜਾ ਰਹੀਆਂ ਹਨ ਅਤੇ ਛੱਡੀਆਂ ਜਾਣਗੀਆਂ।`,
          lang,
        )
      : "",
    catPreview.linkedBudgetCategoryIds.length > 0 || catPreview.linkedRecurringIds.length > 0
      ? formatLang(
          `Linked budgets (${catPreview.linkedBudgetCategoryIds.length}) and recurring rules (${catPreview.linkedRecurringIds.length}) will also move to the Trashbin.`,
          `ਜੁੜੇ ਬਜਟ (${catPreview.linkedBudgetCategoryIds.length}) ਅਤੇ ਦੁਹਰਾਏ ਭੁਗਤਾਨ (${catPreview.linkedRecurringIds.length}) ਵੀ ਰੱਦੀ ਵਿੱਚ ਜਾਣਗੇ।`,
          lang,
        )
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const used = (pred: (s: { categoryId: string; subcategoryId?: string }) => boolean) =>
    data.transactions.some((tx) => tx.splits.some(pred));
  const setCat = (id: string, fn: (c: Category) => Category) =>
    update((d) => ({ ...d, categories: d.categories.map((c) => (c.id === id ? fn(c) : c)) }));

  return (
    <>
      <PageTitle
        title={t("categoriesTitle")}
        sub={t("categoriesSub")}
        action={
          <Button type="button" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" /> {t("addCategoryBtn")}
          </Button>
        }
      />
      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) {
            setName("");
            setIcon("tag");
            setIconTouched(false);
          }
        }}
      >
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{t("addCategoryBtn")}</DialogTitle>
          </DialogHeader>
          <form
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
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
                toast.success(t("categoryAddedSwitched"));
              }
              setName("");
              setIcon("tag");
              setIconTouched(false);
              setAddOpen(false);
            }}
          >
            <DialogBody className="space-y-3">
              <div className="space-y-2">
                <FieldLabel htmlFor="new-category-name" required>
                  {t("category")}
                </FieldLabel>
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
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={!name.trim()}>
                <Plus className="size-4" /> {t("add")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2 sm:gap-3">
        <Label htmlFor="category-grid">{t("listWord")}</Label>
        <Switch
          id="category-grid"
          aria-label="Category grid view"
          checked={view === "grid"}
          onCheckedChange={(grid) => setView(grid ? "grid" : "list")}
        />
        <span className="text-sm">{t("gridWord")}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setReordering((value) => {
              const next = !value;
              if (next) {
                setSelecting(false);
                setSelectedIds(new Set());
              }
              return next;
            })
          }
        >
          {reordering ? t("done") : t("reorder")}
        </Button>
        <Button
          type="button"
          variant={selecting ? "default" : "outline"}
          size="sm"
          disabled={shownCategories.length === 0 && !selecting}
          onClick={() =>
            setSelecting((value) => {
              const next = !value;
              if (next) setReordering(false);
              else setSelectedIds(new Set());
              return next;
            })
          }
        >
          {selecting ? t("done") : t("select")}
        </Button>
      </div>
      {selecting && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-paper px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedIds(new Set(shownCategories.map((c) => c.id)))}
            >
              {t("selectAll")}
            </Button>
            {activeSelectedIds.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds(new Set())}
              >
                {t("clear")}
              </Button>
            )}
            <span className="text-xs font-medium text-muted-foreground">
              {tf("selectedCountOfTotal", {
                n: activeSelectedIds.length,
                total: shownCategories.length,
              })}
            </span>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={activeSelectedIds.length === 0}
            onClick={() => {
              if (catPreview.eligible.length === 0) {
                toast.error(t("selectedCategoriesUsedErr"));
                return;
              }
              setPinOpen(true);
            }}
          >
            <Trash2 className="size-4" /> {tf("deleteWithCount", { n: activeSelectedIds.length })}
          </Button>
        </div>
      )}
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
                {tf(c.subcategories.length === 1 ? "subCountOne" : "subCountMany", {
                  n: c.subcategories.length,
                })}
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
          {shownCategories.map((c) => {
            const checked = selectedIds.has(c.id);
            return (
              <li key={c.id} className="min-w-0">
                {selecting ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleSelected(c.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleSelected(c.id);
                      }
                    }}
                    className={
                      view === "grid"
                        ? `flex h-full min-h-24 w-full cursor-pointer flex-col items-start justify-between gap-2 rounded-md border p-2.5 text-left transition-colors sm:p-3 ${
                            checked
                              ? "border-primary bg-primary/5 ring-1 ring-primary/40"
                              : "border-border bg-paper hover:bg-muted"
                          }`
                        : `flex w-full cursor-pointer items-center justify-between gap-3 px-2 py-3 text-left transition-colors ${
                            checked ? "bg-primary/5" : "hover:bg-muted"
                          }`
                    }
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <Checkbox
                        aria-label={`Select ${c.name}`}
                        checked={checked}
                        className="mt-0.5"
                        onClick={(e) => e.stopPropagation()}
                        onCheckedChange={() => toggleSelected(c.id)}
                      />
                      <CategoryIcon
                        icon={c.icon}
                        name={c.name}
                        className="mt-0.5 size-4 shrink-0 text-primary"
                      />
                      <span className="min-w-0 break-words text-sm font-semibold leading-tight text-foreground sm:text-base">
                        {c.name}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] font-normal text-muted-foreground">
                      {tf(c.subcategories.length === 1 ? "subCountOne" : "subCountMany", {
                        n: c.subcategories.length,
                      })}
                    </span>
                  </div>
                ) : (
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
                      {tf(c.subcategories.length === 1 ? "subCountOne" : "subCountMany", {
                        n: c.subcategories.length,
                      })}
                    </span>
                  </Button>
                )}
              </li>
            );
          })}
          {shownCategories.length === 0 && (
            <li className="col-span-full text-sm text-muted-foreground">
              {t("noCategoriesInMode")}
            </li>
          )}
        </ul>
      )}
      <PinVerifyDialog
        open={pinOpen}
        onOpenChange={setPinOpen}
        title={t("verifyPinDeleteCategories")}
        description={catDeleteDesc}
        onVerified={() => {
          const deletedCount = catPreview.eligible.length;
          const skippedCount = catPreview.blocked.length;
          update((d) => bulkDeleteCategories(d, activeSelectedIds).data);
          setSelectedIds(new Set());
          setSelecting(false);
          toast(
            skippedCount > 0
              ? tf("movedCountSkippedTrashToast", { n: deletedCount, skipped: skippedCount })
              : deletedCount === 1
                ? t("movedOneCatTrashToast")
                : tf("movedCountTrashToast", { n: deletedCount }),
          );
        }}
      />
      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{t("categoryDetailsTitle")}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {data.categories
              .filter((c) => c.id === selected)
              .map((c) => (
                <CategoryCard
                  key={c.id}
                  onReorderSub={(subcategories) => setCat(c.id, (x) => ({ ...x, subcategories }))}
                  cat={c}
                  onPrintPdf={() => void downloadCategoryPdf(data, c)}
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
                      toast.error(t("subUsedErr"));
                      return;
                    }
                    if (
                      !(await ask({
                        title: t("deleteSubTitle"),
                        description: t("staysInTrash15Days"),
                      }))
                    )
                      return;
                    update((d) => moveToTrash(d, "subcategory", sid));
                    toast(t("subMovedToTrash"));
                  }}
                  onDelete={async () => {
                    if (used((s) => s.categoryId === c.id)) {
                      toast.error(t("catUsedErr"));
                      return;
                    }
                    if (
                      !(await ask({
                        title: tf("deleteCategoryTitle", { name: c.name }),
                        description: t("staysInTrash15Days"),
                      }))
                    )
                      return;
                    update((d) => moveToTrash(d, "category", c.id));
                    toast(t("catMovedToTrash"));
                    setSelected(null);
                  }}
                />
              ))}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSelected(null)}>
              {t("close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CategoryCard({
  cat,
  onPrintPdf,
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
  onPrintPdf: () => void;
  onReorderSub: (items: Category["subcategories"]) => void;
  onRename: (n: string) => void;
  onSetIcon: (ic: string) => void;
  onRenameSub: (id: string, n: string) => void;
  onSetSubIcon: (id: string, ic: string) => void;
  onAddSub: (n: string, icon?: string) => void;
  onRemoveSub: (id: string) => void;
  onDelete: () => void;
}) {
  const { t, tf } = useT();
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
          title={t("changeCategoryIconTitle")}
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
      <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onPrintPdf}>
          <Printer className="size-4" /> {t("printDownloadPdf")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => setReordering((value) => !value)}>
          {reordering ? t("done") : t("reorder")}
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
                title={t("changeSubIconTitle")}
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
            <li className="text-xs text-muted-foreground">{t("noSubcategories")}</li>
          )}
        </ul>
      )}
      {editingSub && (
        <div className="mb-3 space-y-1.5 rounded-md border border-border bg-muted/30 p-2">
          <div className="flex items-center justify-between text-xs font-medium">
            <span>{tf("iconForName", { name: editingSub.name })}</span>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setPickingSubId(null)}
            >
              {t("close")}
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
            title={t("chooseSubIconTitle")}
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
            placeholder={t("addSubcategoryPlaceholder")}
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
