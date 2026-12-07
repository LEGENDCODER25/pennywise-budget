import { createFileRoute, Link } from "@tanstack/react-router";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CollectionDialog } from "@/components/finance/CollectionDialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { NativeSelect } from "@/components/finance/NativeSelect";
import {
  ACCOUNT_TYPES,
  accountBalance,
  accountTypeLabel,
  lentCollected,
  lentRemaining,
  money,
  uid,
  type Account,
  type AccountType,
  type Transaction,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";

export const Route = createFileRoute("/accounts")({
  head: () => ({
    meta: [
      { title: "Accounts — Ledgerly" },
      {
        name: "description",
        content: "Manage checking, savings, credit card, cash and loan accounts.",
      },
      { property: "og:title", content: "Accounts — Ledgerly" },
      {
        property: "og:description",
        content: "Manage checking, savings, credit card, cash and loan accounts.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Accounts,
});

function Accounts() {
  const { data, update } = useFinance();
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("checking");
  const [opening, setOpening] = useState("");
  const [defaultMode, setMode] = useState<"income" | "expense">("expense");
  const [includeInTotal, setInclude] = useState(true);
  const [collect, setCollect] = useState<Transaction | null>(null);
  const loans = data.transactions
    .filter((t) => t.kind === "lent")
    .sort((a, b) => b.date.localeCompare(a.date));

  const [view, setView] = useState<"list" | "grid">("list");
  const ask = useConfirm();
  const actions = (a: Account) => (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Edit ${a.name}`}
        onClick={() => {
          setEditId(a.id);
          setName(a.name);
          setType(a.type);
          setOpening(String(a.openingBalance));
          setMode(a.defaultMode ?? "expense");
          setInclude(a.includeInTotal !== false);
        }}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Delete ${a.name}`}
        onClick={async () => {
          if (data.transactions.some((t) => t.accountId === a.id || t.toAccountId === a.id)) {
            toast.error("This account has transactions. Delete or move them first.");
            return;
          }
          if (!(await ask({ title: `Delete account "${a.name}"?` }))) return;
          update((d) => ({ ...d, accounts: d.accounts.filter((x) => x.id !== a.id) }));
          toast("Account deleted");
        }}
      >
        <Trash2 className="size-4" />
      </Button>
    </>
  );

  const clear = () => {
    setEditId(null);
    setName("");
    setType("checking");
    setOpening("");
    setMode("expense");
    setInclude(true);
  };
  const save = () => {
    if (!name.trim() || !Number.isFinite(Number(opening))) return;
    const acc: Account = {
      id: editId ?? uid(),
      name: name.trim(),
      type,
      openingBalance: Number(opening) || 0,
      defaultMode,
      includeInTotal,
    };
    update((d) => ({
      ...d,
      accounts: editId ? d.accounts.map((a) => (a.id === editId ? acc : a)) : [...d.accounts, acc],
    }));
    toast.success(editId ? "Account updated" : "Account added");
    clear();
  };

  return (
    <>
      <PageTitle
        title="Accounts"
        sub="Opening balance is what the account held when you started tracking. Enter money owed (cards, loans) as a negative number."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Panel>
          <div className="mb-3 flex items-center justify-end gap-2 text-sm">
            <Label htmlFor="acc-view" className={view === "list" ? "text-foreground" : "text-muted-foreground"}>List</Label>
            <Switch
              id="acc-view"
              aria-label="Grid view"
              checked={view === "grid"}
              onCheckedChange={(g) => setView(g ? "grid" : "list")}
            />
            <span className={view === "grid" ? "text-foreground" : "text-muted-foreground"}>Grid</span>
          </div>
          {data.accounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No accounts yet.</p>
          ) : view === "grid" ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {data.accounts.map((a) => (
                <li key={a.id} className="relative rounded-lg border border-border bg-paper p-3">
                  <Link
                    to="/accounts/$accountId"
                    params={{ accountId: a.id }}
                    className="block min-w-0"
                  >
                    <span className="mb-2 flex size-9 items-center justify-center rounded-full bg-primary font-display text-lg text-primary-foreground">
                      {a.name.slice(0, 1).toUpperCase()}
                    </span>
                    <p className="truncate font-medium">{a.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{accountTypeLabel(a.type)}</p>
                    <Amount value={accountBalance(data, a.id)} className="mt-1 block text-lg" />
                    {a.includeInTotal === false && (
                      <p className="text-xs text-muted-foreground">Excluded</p>
                    )}
                  </Link>
                  <div className="absolute right-1 top-1 flex">{actions(a)}</div>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-border">
              {data.accounts.map((a) => (
                <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                  <Link to="/accounts/$accountId" params={{ accountId: a.id }} className="min-w-0">
                    <p className="truncate font-medium">{a.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {accountTypeLabel(a.type)} · opened at{" "}
                      <span className="num">{a.openingBalance.toFixed(2)}</span>
                    </p>
                    {a.includeInTotal === false && (
                      <p className="text-xs text-muted-foreground">Excluded from totals</p>
                    )}
                  </Link>
                  <div className="flex items-center justify-end gap-1">
                    <Amount value={accountBalance(data, a.id)} className="mr-2 text-lg" />
                    {actions(a)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={editId ? "Edit account" : "New account"}>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="acc-name">Name</Label>
              <Input
                id="acc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Joint Checking"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-type">Type</Label>
              <NativeSelect
                id="acc-type"
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-open">Opening balance</Label>
              <Input
                id="acc-open"
                className="num"
                type="number"
                step="0.01"
                value={opening}
                onChange={(e) => setOpening(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acc-mode">Default mode</Label>
              <NativeSelect
                id="acc-mode"
                value={defaultMode}
                onChange={(e) => setMode(e.target.value as "income" | "expense")}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </NativeSelect>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="acc-include">Include in Total</Label>
              <Switch id="acc-include" checked={includeInTotal} onCheckedChange={setInclude} />
            </div>
            <div className="flex gap-2">
              <Button onClick={save} disabled={!name.trim() || !Number.isFinite(Number(opening))}>
                {editId ? "Save" : "Add account"}
              </Button>
              {editId && (
                <Button variant="outline" onClick={clear}>
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </Panel>
      </div>
      <Panel title="Money Lent / To Collect" className="mt-6">
        {loans.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing lent yet. Add a transaction with the type "Lent" to track money someone owes
            you.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {loans.map((l) => {
              const pending = lentRemaining(data, l.id);
              return (
                <li
                  key={l.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{l.borrower ?? l.description}</p>
                    <p className="text-xs text-muted-foreground">
                      <span className="num">{l.date}</span> · lent{" "}
                      <span className="num">{money(l.amount)}</span> from{" "}
                      {data.accounts.find((a) => a.id === l.accountId)?.name ?? "Deleted account"} ·
                      collected <span className="num">{money(lentCollected(data, l.id))}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`num font-medium ${pending > 0 ? "" : "text-gain"}`}>
                      {pending > 0 ? money(pending) : "Settled"}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pending <= 0}
                      onClick={() => setCollect(l)}
                    >
                      Record Collection
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <CollectionDialog loan={collect} onClose={() => setCollect(null)} />
    </>
  );
}
