import type { ReactNode } from "react";
import { CategoryIcon } from "@/lib/account-icons";
import { budgetProgress, money } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

type Row = ReturnType<typeof budgetProgress>[number];

export function BudgetBars({ month, action }: { month: string; action?: (b: Row) => ReactNode }) {
  const { data } = useFinance();
  const { t, tf } = useT();
  const rows = budgetProgress(data, month);
  if (!rows.length) return <p className="text-sm text-muted-foreground">{t("noBudgetsYet")}</p>;
  return (
    <ul className="space-y-4">
      {rows.map((b) => {
        const over = b.left < 0;
        return (
          <li key={b.categoryId}>
            <div className="mb-1 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
              <span className="flex min-w-0 items-center gap-2 font-medium">
                <CategoryIcon
                  icon={data.categories.find((c) => c.id === b.categoryId)?.icon}
                  name={b.name}
                  className="size-4 shrink-0 text-primary"
                />
                <span className="truncate">{b.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <span className="num">
                  {money(b.spent)} / {money(b.budget)}
                </span>
                {action?.(b)}
              </span>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label={tf("budgetUsedAria", { name: b.name })}
              aria-valuenow={b.pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className={`h-full rounded-full ${over ? "bg-loss" : b.pct >= 80 ? "bg-chart-1" : "bg-gradient-to-r from-slate-800 via-blue-900 to-sky-800"}`}
                style={{ width: `${Math.min(100, Math.max(0, b.pct))}%` }}
              />
            </div>
            <p className={`mt-1 text-xs ${over ? "text-loss" : "text-muted-foreground"}`}>
              {over
                ? tf("overBudget", { amount: money(-b.left) })
                : tf("budgetLeft", { amount: money(b.left) })}{" "}
              · {b.pct}%{b.note ? ` · ${b.note}` : ""}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
