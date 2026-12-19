import { Link, useMatches, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { BarChart3, Home, Plus, Search, Settings, Trash2, Wallet, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { BilingualText } from "@/components/ui/bilingual-text";
import { Input } from "@/components/ui/input";
import {
  formatTxDateTime,
  money,
  moveToTrash,
  searchAll,
  signed,
  visibleAccounts,
  type Transaction,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { DICT, useT, type DictKey } from "@/lib/i18n";
import {
  applyThemeCssVars,
  readStoredTheme,
  resolveThemeFromSettings,
  THEME_STORAGE_KEY,
  themeEventName,
} from "@/lib/theme-colors";
import { toast } from "sonner";
import { CollectionDialog, type CollectTarget } from "./CollectionDialog";
import { useConfirm } from "./ConfirmDialog";
import { QuickReturnDialog, type QuickReturn } from "./QuickReturnDialog";
import { TransactionDetailDialog } from "./TransactionDetailDialog";
import { TransactionDialog } from "./TransactionForm";

const NAV: { to: string; labelKey: DictKey }[] = [
  { to: "/", labelKey: "navDashboard" },
  { to: "/transactions", labelKey: "navTransactions" },
  { to: "/accounts", labelKey: "navAccounts" },
  { to: "/categories", labelKey: "navCategories" },
  { to: "/debts", labelKey: "navDebts" },
  { to: "/budgets", labelKey: "navBudgets" },
  { to: "/reports", labelKey: "navReports" },
  { to: "/stock", labelKey: "navStock" },
  { to: "/trash", labelKey: "navTrash" },
  { to: "/settings", labelKey: "navSettings" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { data, ready, update } = useFinance();
  const { t, tf, lang } = useT();
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset["lang"] = lang;
  }, [lang]);

  const { themeColor, themeSeparate, dashboardCardColor, selectedTabColor } = data.settings;

  useEffect(() => {
    const resolved = ready
      ? resolveThemeFromSettings({
          ...(themeColor !== undefined ? { themeColor } : {}),
          ...(themeSeparate !== undefined ? { themeSeparate } : {}),
          ...(dashboardCardColor !== undefined ? { dashboardCardColor } : {}),
          ...(selectedTabColor !== undefined ? { selectedTabColor } : {}),
        })
      : readStoredTheme();
    applyThemeCssVars(resolved);
  }, [ready, themeColor, themeSeparate, dashboardCardColor, selectedTabColor]);

  useEffect(() => {
    const onThemeChange = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) applyThemeCssVars(detail);
      else applyThemeCssVars(readStoredTheme());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY || e.key === null) {
        applyThemeCssVars(readStoredTheme());
      }
    };
    const ev = themeEventName();
    window.addEventListener(ev, onThemeChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(ev, onThemeChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const matches = useMatches();
  const ask = useConfirm();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [quickReturn, setQuickReturn] = useState<QuickReturn | null>(null);
  const [collect, setCollect] = useState<CollectTarget | null>(null);
  const [query, setQuery] = useState("");

  const routeAccountMatch = matches.find(
    (m) => typeof (m.params as Record<string, unknown> | undefined)?.["accountId"] === "string",
  );
  const routeAccountId = (routeAccountMatch?.params as { accountId?: string } | undefined)
    ?.accountId;
  const currentOpenAccountId =
    routeAccountId &&
    data.accounts.some(
      (a) => a.id === routeAccountId && a.type !== "payable" && a.type !== "receivable",
    )
      ? routeAccountId
      : undefined;
  const shownVisibleAccounts = visibleAccounts(data);
  const savedDefaultAccountId =
    data.settings.defaultAccountId &&
    shownVisibleAccounts.some((a) => a.id === data.settings.defaultAccountId)
      ? data.settings.defaultAccountId
      : shownVisibleAccounts[0]?.id;
  const bottomAddDefaultAccountId = currentOpenAccountId ?? savedDefaultAccountId;

  const results = ready && query.trim() ? searchAll(data, query) : null;
  const hasResults =
    results &&
    (results.accounts.length > 0 ||
      results.categories.length > 0 ||
      results.transactions.length > 0);

  return (
    <div className="min-h-screen" data-lang={lang}>
      <header className="sticky top-0 z-40 border-b border-border bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Link to="/" className="flex items-baseline gap-2">
              <span className="font-display text-2xl font-semibold bg-gradient-to-r from-slate-800 via-blue-800 to-sky-700 bg-clip-text text-transparent dark:from-sky-300 dark:via-blue-300 dark:to-white">
                Ledgerly
              </span>
              <span className="text-xs uppercase tracking-widest text-muted-foreground">
                {t("brandSub")}
              </span>
            </Link>
            <div className="relative w-full md:max-w-sm">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                aria-label={t("searchPlaceholder")}
                placeholder={t("searchPlaceholder")}
                autoComplete="off"
                suppressHydrationWarning
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setQuery("");
                }}
                className="h-9 bg-background pl-8 pr-8"
              />
              {query && (
                <button
                  type="button"
                  aria-label={t("clearSearch")}
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-2 rounded-full p-0.5 text-muted-foreground hover:bg-muted"
                >
                  <X className="size-4" />
                </button>
              )}
              {results && (
                <div
                  role="region"
                  aria-label={t("searchResults")}
                  className="absolute left-0 right-0 top-10 z-50 max-h-96 overflow-y-auto rounded-lg border border-border bg-popover p-3 shadow-lg"
                >
                  {!hasResults ? (
                    <p className="text-sm text-muted-foreground">{t("searchNoResults")}</p>
                  ) : (
                    <div className="space-y-3 text-sm">
                      {results.accounts.length > 0 && (
                        <div>
                          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            {t("searchAccounts")}
                          </p>
                          <ul className="space-y-1">
                            {results.accounts.slice(0, 5).map((a) => (
                              <li key={a.id}>
                                <button
                                  type="button"
                                  className="flex w-full items-center justify-between rounded px-2 py-1 text-left hover:bg-secondary"
                                  onClick={() => {
                                    setQuery("");
                                    void navigate({
                                      to: "/accounts/$accountId",
                                      params: { accountId: a.id },
                                    });
                                  }}
                                >
                                  <span className="truncate font-medium">{a.name}</span>
                                  {a.lender && (
                                    <span className="text-xs text-muted-foreground">
                                      {a.lender}
                                    </span>
                                  )}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {results.categories.length > 0 && (
                        <div>
                          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            {t("searchCategories")}
                          </p>
                          <ul className="space-y-1">
                            {results.categories.slice(0, 5).map((c) => (
                              <li key={c.id}>
                                <button
                                  type="button"
                                  className="flex w-full items-center justify-between rounded px-2 py-1 text-left hover:bg-secondary"
                                  onClick={() => {
                                    setQuery("");
                                    void navigate({
                                      to: "/transactions",
                                      search: { account: "", category: c.id, tag: "" },
                                    });
                                  }}
                                >
                                  <span className="truncate font-medium">{c.name}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {c.subcategories.map((s) => s.name).join(", ")}
                                  </span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {results.transactions.length > 0 && (
                        <div>
                          <p className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            {t("searchTransactions")}
                          </p>
                          <ul className="space-y-1">
                            {results.transactions.slice(0, 8).map((tx) => (
                              <li key={tx.id}>
                                <button
                                  type="button"
                                  className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded px-2 py-1 text-left hover:bg-secondary"
                                  onClick={() => {
                                    setQuery("");
                                    setDetailTx(tx);
                                  }}
                                >
                                  <div className="min-w-0">
                                    <p className="truncate font-medium">
                                      <span className="num mr-1.5 text-xs text-muted-foreground">
                                        {formatTxDateTime(tx.date, tx.time)}
                                      </span>
                                      {tx.description}
                                    </p>
                                    {tx.comment && (
                                      <p className="truncate text-xs text-muted-foreground">
                                        {tx.comment}
                                      </p>
                                    )}
                                  </div>
                                  <Amount value={signed(tx)} className="text-xs" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <nav className="-mx-1 flex gap-1 overflow-x-auto">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to as "/"}
                activeOptions={{ exact: n.to === "/" }}
                className="flex shrink-0 items-center gap-1 rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                activeProps={{
                  className: "theme-selected-tab border font-medium shadow-sm",
                }}
              >
                {n.to === "/trash" && <Trash2 className="size-3.5" />}
                {t(n.labelKey)}
                {n.to === "/trash" && data.trash.length > 0 && (
                  <Badge variant="secondary" className="ml-0.5 px-1.5 py-0 text-[10px]">
                    {data.trash.length}
                  </Badge>
                )}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-32 md:pb-16">
        {ready ? children : <p className="text-sm text-muted-foreground">{t("openingBooks")}</p>}
      </main>
      <BottomNav
        onAdd={() => {
          setEditing(undefined);
          setAdding(true);
        }}
      />
      {ready && (
        <>
          <TransactionDialog
            open={adding}
            onOpenChange={(o) => {
              setAdding(o);
              if (!o) setEditing(undefined);
            }}
            initial={editing}
            defaultAccountId={editing ? undefined : bottomAddDefaultAccountId}
          />
          <TransactionDetailDialog
            tx={detailTx}
            onClose={() => setDetailTx(null)}
            onEdit={(tx) => {
              setEditing(tx);
              setAdding(true);
            }}
            onDelete={async (tx) => {
              if (
                !(await ask({
                  title: tf("deleteNamedTitle", { name: tx.description }),
                  description: t("staysInTrash15Days"),
                }))
              )
                return;
              update((d) => moveToTrash(d, "transaction", tx.id));
              toast(t("movedToTrash"));
            }}
            onQuickReturn={(expense, kind) => setQuickReturn({ expense, kind })}
            onCollect={(target) => setCollect(target)}
          />
          <QuickReturnDialog value={quickReturn} onClose={() => setQuickReturn(null)} />
          <CollectionDialog loan={collect} onClose={() => setCollect(null)} />
        </>
      )}
    </div>
  );
}

const TABS: { to: string; labelKey: DictKey; icon: typeof Home }[] = [
  { to: "/", labelKey: "navDashboard", icon: Home },
  { to: "/accounts", labelKey: "navAccounts", icon: Wallet },
  { to: "/reports", labelKey: "navReports", icon: BarChart3 },
  { to: "/settings", labelKey: "navSettings", icon: Settings },
];

function BottomNav({ onAdd }: { onAdd: () => void }) {
  const { t } = useT();
  const tab = (item: (typeof TABS)[number]) => (
    <Link
      key={item.to}
      to={item.to as "/"}
      activeOptions={{ exact: item.to === "/" }}
      className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 py-1.5 text-[11px] text-muted-foreground transition-colors"
      activeProps={{
        className: "theme-selected-tab mx-0.5 my-1 border font-semibold shadow-sm",
      }}
    >
      <item.icon className="size-5 shrink-0" />
      <span className="max-w-full whitespace-normal break-words text-center leading-tight">
        <BilingualText
          text={`${DICT[item.labelKey].en} · ${DICT[item.labelKey].pa}`}
          stack={true}
          className="items-center text-center"
          paClassName="text-[10px] leading-snug"
        />
      </span>
    </Link>
  );
  return (
    <nav
      aria-label={t("bottomNavLabel")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-paper/95 px-3 pt-1.5 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-1">
        {tab(TABS[0]!)}
        {tab(TABS[1]!)}
        <button
          type="button"
          aria-label={t("addTransaction")}
          onClick={onAdd}
          className="theme-selected-tab mx-auto -mt-5 flex size-14 items-center justify-center rounded-full border shadow-lg"
        >
          <Plus className="size-7" />
        </button>
        {tab(TABS[2]!)}
        {tab(TABS[3]!)}
      </div>
    </nav>
  );
}

export function PageTitle({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string | undefined;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="break-words text-3xl font-semibold leading-snug">
          <BilingualText text={title} />
        </h1>
        {sub && (
          <p className="mt-1 break-words text-sm leading-normal text-muted-foreground">
            <BilingualText text={sub} stack={false} />
          </p>
        )}
      </div>
      {action && <div className="flex min-w-0 shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function Panel({
  title,
  children,
  className = "",
  style,
}: {
  title?: string | undefined;
  children: ReactNode;
  className?: string;
  style?: CSSProperties | undefined;
}) {
  return (
    <section
      data-surface="panel"
      className={`rounded-lg border border-border bg-card p-5 ${className}`}
      style={style}
    >
      {title && (
        <h2 className="mb-4 break-words text-lg font-semibold leading-snug">
          <BilingualText text={title} />
        </h2>
      )}
      {children}
    </section>
  );
}

export function Amount({ value, className = "" }: { value: number; className?: string }) {
  const { data } = useFinance();
  const fmt = money(value, data.settings.currency);
  return <span className={`num ${value < 0 ? "text-loss" : ""} ${className}`}>{fmt}</span>;
}
