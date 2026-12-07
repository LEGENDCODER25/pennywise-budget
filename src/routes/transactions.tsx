import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2, Undo2, HandCoins } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import { QuickReturnDialog, type QuickReturn } from "@/components/finance/QuickReturnDialog";
import {
  allTags,
  categoryLabel,
  KIND_LABEL,
  money,
  returnedAmount,
  filterTransactions,
  signed,
  type Transaction,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useConfirm } from "@/components/finance/ConfirmDialog";

const str = (v: unknown) => (typeof v === "string" ? v : "");

export const Route = createFileRoute("/transactions")({
  validateSearch: (s: Record<string, unknown>) => ({
    account: str(s["account"]),
    category: str(s["category"]),
    tag: str(s["tag"]),
  }),
  head: () => ({
    meta: [
      { title: "Transactions — Ledgerly" },
      {
        name: "description",
        content: "A filterable ledger of every transaction, with split categories and tags.",
      },
      { property: "og:title", content: "Transactions — Ledgerly" },
      {
        property: "og:description",
        content: "A filterable ledger of every transaction, with split categories and tags.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Ledger,
});

function Ledger() {
  const { data, update } = useFinance();
  const ask = useConfirm();
  const f = Route.useSearch();
  const navigate = Route.useNavigate();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [quick, setQuick] = useState<QuickReturn | null>(null);
  const txs = filterTransactions(data, f);
  const setF = (patch: Partial<typeof f>) =>
    navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }) });

  return (
    <>
      <PageTitle
        title="Transactions"
        sub={`${txs.length} of ${data.transactions.length} shown`}
        action={
          <Button
            onClick={() => {
              setEditing(undefined);
              setOpen(true);
            }}
            disabled={!data.accounts.length}
          >
            <Plus className="size-4" /> Add transaction
          </Button>
        }
      />
      <Panel className="mb-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <NativeSelect
            aria-label="Filter by account"
            value={f.account}
            onChange={(e) => setF({ account: e.target.value })}
          >
            <option value="">All accounts</option>
            {data.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label="Filter by category"
            value={f.category}
            onChange={(e) => setF({ category: e.target.value })}
          >
            <option value="">All categories</option>
            {data.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label="Filter by tag"
            value={f.tag}
            onChange={(e) => setF({ tag: e.target.value })}
          >
            <option value="">All tags</option>
            {allTags(data).map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </NativeSelect>
        </div>
      </Panel>

      <Panel>
        {txs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No transactions match.</p>
        ) : (
          <ul className="divide-y divide-border">
            {txs.map((t) => {
              const debt = data.debts.find((d) => d.id === t.debtId);
              return (
                <li key={t.id} className="py-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                    <div
                      className="min-w-0 cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-expanded={expanded === t.id}
                      aria-label={`Details for ${t.description}`}
                      onClick={() => setExpanded(expanded === t.id ? null : t.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setExpanded(expanded === t.id ? null : t.id);
                        }
                      }}
                    >
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="num text-xs text-muted-foreground">{t.date}</span>
                        <span className="truncate font-medium">{t.description}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {data.accounts.find((a) => a.id === t.accountId)?.name ?? "Deleted account"}
                        {" · "}
                        {t.kind === "transfer"
                          ? `Transfer → ${data.accounts.find((a) => a.id === t.toAccountId)?.name ?? "Deleted account"}`
                          : t.kind === "lent"
                            ? `Lent to ${t.borrower ?? "—"}`
                            : t.kind === "collection"
                              ? `Collected from ${t.borrower ?? "—"}`
                              : t.splits.length > 1
                                ? `Split: ${t.splits.map((s) => categoryLabel(data, s)).join(", ")}`
                                : t.splits[0]
                                  ? categoryLabel(data, t.splits[0])
                                  : ""}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge variant="secondary">{KIND_LABEL[t.kind]}</Badge>
                        {t.direction && (
                          <Badge variant="outline">
                            {t.direction === "credit" ? "Credit (+)" : "Debit (-)"}
                          </Badge>
                        )}
                        {t.purpose && <Badge variant="outline">{t.purpose}</Badge>}
                        {t.includeInTotal === false && <Badge variant="outline">Excluded</Badge>}
                        {t.originalExpenseId && (
                          <Badge variant="outline">
                            Linked:{" "}
                            {data.transactions.find((x) => x.id === t.originalExpenseId)
                              ?.description ?? "Deleted expense"}
                          </Badge>
                        )}
                      </div>
                      {(t.tags.length > 0 || debt) && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {debt && <Badge variant="secondary">Pays {debt.name}</Badge>}
                          {t.tags.map((g) => (
                            <Button
                              key={g}
                              variant="ghost"
                              size="sm"
                              className="h-auto p-0"
                              onClick={() => setF({ tag: g })}
                            >
                              <Badge variant="outline">#{g}</Badge>
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-start gap-1">
                      <Amount
                        value={signed(t)}
                        className={`mr-2 pt-1.5 ${t.kind === "income" ? "text-gain" : ""}`}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Edit"
                        onClick={() => {
                          setEditing(t);
                          setOpen(true);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Delete"
                        onClick={async () => {
                          if (!(await ask({ title: `Delete "${t.description}"?` }))) return;
                          update((d) => ({
                            ...d,
                            transactions: d.transactions.filter((x) => x.id !== t.id),
                          }));
                          toast("Transaction deleted");
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                  {expanded === t.id && (
                    <div className="mt-3 rounded-md bg-muted p-3 text-sm">
                      {t.kind === "expense" ? (
                        <>
                          {returnedAmount(data, t.id) > 0 && (
                            <p className="mb-2 text-muted-foreground">
                              Returned so far:{" "}
                              <span className="num">{money(returnedAmount(data, t.id))}</span>
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setQuick({ expense: t, kind: "refund" })}
                            >
                              <Undo2 className="size-4" /> Mark as Refund
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setQuick({ expense: t, kind: "reimbursement" })}
                            >
                              <HandCoins className="size-4" /> Record Reimbursement
                            </Button>
                          </div>
                        </>
                      ) : (
                        <p className="text-muted-foreground">
                          Refunds and reimbursements can be recorded on expenses.
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <QuickReturnDialog value={quick} onClose={() => setQuick(null)} />
      <TransactionDialog open={open} onOpenChange={setOpen} initial={editing} />
    </>
  );
}
