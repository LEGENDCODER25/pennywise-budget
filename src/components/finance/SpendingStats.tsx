import { useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Pencil, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/lib/account-icons";
import {
  formatTxDateTime,
  money,
  spendingBreakdown,
  subcategoryTransactions,
  tagBreakdown,
  type FinanceData,
  type Transaction,
} from "@/lib/finance";
import { downloadCategoryPdf } from "@/lib/pdf";
import { useT } from "@/lib/i18n";
import { TransactionDialog } from "./TransactionForm";

export function SpendingStats({
  data,
  txs,
  onEditTransaction,
}: {
  data: FinanceData;
  txs: Transaction[];
  onEditTransaction?: ((tx: Transaction) => void) | undefined;
}) {
  const { t, tf } = useT();
  const [categoryId, setCategory] = useState<string | null>(null);
  const [subId, setSub] = useState<string | null>(null);
  const [expandedSubs, setExpandedSubs] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [editOpen, setEditOpen] = useState(false);

  const breakdown = spendingBreakdown(data, txs);
  const cat = breakdown.find((c) => c.categoryId === categoryId);
  const sub = cat?.subs.find((s) => s.id === subId);
  const level = cat ? (sub ? t("levelTags") : t("levelSubcategories")) : t("levelCategories");
  const rows = cat
    ? sub
      ? tagBreakdown(data, cat.categoryId, sub.id, txs).map((t) => ({ id: t.name, ...t }))
      : cat.subs
    : breakdown.map((c) => ({ id: c.categoryId, name: c.name, total: c.total }));
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.total)));

  const handleEdit = (tx: Transaction) => {
    if (onEditTransaction) {
      onEditTransaction(tx);
    } else {
      setEditing(tx);
      setEditOpen(true);
    }
  };

  return (
    <div>
      <div className="mb-3 flex items-center gap-2 text-sm">
        {cat && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("backToSpendingTotals")}
            onClick={() => (sub ? setSub(null) : setCategory(null))}
          >
            <ArrowLeft className="size-4" />
          </Button>
        )}
        <span className="min-w-0 break-words font-medium">
          {cat ? `${cat.name}${sub ? ` › ${sub.name}` : ""} · ${level}` : level}
        </span>
        {cat &&
          (() => {
            const fullCat = data.categories.find((c) => c.id === cat.categoryId);
            if (!fullCat) return null;
            return (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="ml-auto shrink-0"
                onClick={() => void downloadCategoryPdf(data, fullCat)}
              >
                <Printer className="size-3.5" /> {t("printDownloadPdf")}
              </Button>
            );
          })()}
      </div>
      {!rows.length ? (
        <p className="text-sm text-muted-foreground">{t("noSpendingInPeriod")}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => {
            const isSubRow = !!cat && !sub;
            const isExpanded = isSubRow && !!expandedSubs[r.id];
            const subTxs =
              isExpanded && cat ? subcategoryTransactions(data, cat.categoryId, r.id, txs) : [];
            return (
              <li key={r.id}>
                <Button
                  variant="ghost"
                  className="h-auto w-full justify-between gap-2 whitespace-normal px-0 text-left"
                  aria-expanded={isSubRow ? isExpanded : undefined}
                  onClick={() => {
                    if (!cat) {
                      setCategory(r.id);
                      setSub(null);
                      setExpandedSubs({});
                    } else if (!sub) {
                      setExpandedSubs((prev) => ({ ...prev, [r.id]: !prev[r.id] }));
                    }
                  }}
                  disabled={!!sub}
                >
                  <span className="flex min-w-0 items-center gap-2 break-words">
                    {!cat && (
                      <CategoryIcon
                        icon={data.categories.find((c) => c.id === r.id)?.icon}
                        name={r.name}
                        className="size-4 shrink-0 text-primary"
                      />
                    )}
                    {isSubRow && cat && (
                      <CategoryIcon
                        icon={
                          data.categories
                            .find((c) => c.id === cat.categoryId)
                            ?.subcategories.find((s) => s.id === r.id)?.icon
                        }
                        name={r.name}
                        className="size-4 shrink-0 text-primary"
                      />
                    )}
                    <span className="min-w-0 break-words">{r.name}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className={`num ${r.total < 0 ? "text-gain" : ""}`}>
                      {money(r.total)}
                    </span>
                    {!sub &&
                      (isExpanded ? (
                        <ChevronDown className="size-4" />
                      ) : (
                        <ChevronRight className="size-4" />
                      ))}
                  </span>
                </Button>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full ${r.total < 0 ? "bg-gain" : "bg-gradient-to-r from-slate-800 via-blue-900 to-sky-800"}`}
                    style={{ width: `${(Math.abs(r.total) / max) * 100}%` }}
                  />
                </div>
                {isExpanded && cat && (
                  <div className="mt-2 rounded-md border border-border bg-paper/70 p-2">
                    <div className="mb-1.5 flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground">
                      <span>
                        {subTxs.length === 1
                          ? tf("txCountOne", { n: subTxs.length })
                          : tf("txCountLabel", { n: subTxs.length })}
                      </span>
                      <button
                        type="button"
                        className="font-medium text-primary hover:underline"
                        onClick={() => setSub(r.id)}
                      >
                        {t("viewTags")}
                      </button>
                    </div>
                    {subTxs.length === 0 ? (
                      <p className="px-1 py-1 text-xs text-muted-foreground">
                        {t("noTxInSubcategory")}
                      </p>
                    ) : (
                      <ul className="divide-y divide-border/70">
                        {subTxs.map(({ tx, spentAmount }) => {
                          const accName = tx.accountId
                            ? (data.accounts.find((a) => a.id === tx.accountId)?.name ??
                              t("deletedAccount"))
                            : t("noLinkedAccount");
                          return (
                            <li key={tx.id}>
                              <button
                                type="button"
                                aria-label={`Edit ${tx.description}`}
                                onClick={() => handleEdit(tx)}
                                className="group flex w-full items-start justify-between gap-2 rounded px-1.5 py-1.5 text-left text-xs transition-colors hover:bg-muted"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-baseline gap-1.5">
                                    <span className="num shrink-0 text-muted-foreground">
                                      {formatTxDateTime(tx.date, tx.time)}
                                    </span>
                                    <span className="min-w-0 break-words whitespace-normal font-medium">
                                      {tx.description}
                                    </span>
                                  </div>
                                  <p className="min-w-0 break-words whitespace-normal text-[11px] text-muted-foreground">
                                    {accName}
                                    {tx.comment ? ` · ${tx.comment}` : ""}
                                  </p>
                                </div>
                                <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                                  <span
                                    className={`num font-medium ${spentAmount < 0 ? "text-gain" : ""}`}
                                  >
                                    {money(spentAmount)}
                                  </span>
                                  <Pencil className="size-3.5 text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100" />
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {!onEditTransaction && (
        <TransactionDialog
          open={editOpen}
          onOpenChange={(o) => {
            setEditOpen(o);
            if (!o) setEditing(undefined);
          }}
          initial={editing}
        />
      )}
    </div>
  );
}
