import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDown, ArrowUp, CalendarPlus, HandCoins, Pencil, Trash2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { BorrowDialog } from "@/components/finance/BorrowDialog";
import { CollectionDialog, type CollectTarget } from "@/components/finance/CollectionDialog";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { PaybackDialog } from "@/components/finance/PaybackDialog";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import { AccountIcon, defaultIconForType, IconPicker } from "@/lib/account-icons";
import {
  ACCOUNT_TYPES,
  accountBalance,
  accountTypeLabel,
  icsReminder,
  isLongTermDebt,
  lentCollected,
  lentEntries,
  lentRemaining,
  money,
  moveItem,
  moveToTrash,
  nextDueDate,
  payableOwed,
  paybacks,
  uid,
  type Account,
  type AccountType,
  type ReminderSound,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { SOUNDS, downloadFile, playSound } from "@/lib/sounds";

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
  const { t, accountType } = useT();
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("checking");
  const [icon, setIcon] = useState<string>(defaultIconForType("checking"));
  const [iconTouched, setIconTouched] = useState(false);
  const [opening, setOpening] = useState("0.00");
  const [defaultMode, setMode] = useState<"income" | "expense">("expense");
  const [includeInTotal, setInclude] = useState(true);
  const [collect, setCollect] = useState<CollectTarget | null>(null);
  const [lender, setLender] = useState("");
  const [depositTo, setDepositTo] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [sound, setSound] = useState<ReminderSound>("chime");
  const [payback, setPayback] = useState<Account | null>(null);
  const [borrowing, setBorrowing] = useState(false);
  const payables = data.accounts.filter((a) => a.type === "payable");
  const liquidAccounts = data.accounts.filter((a) => !isLongTermDebt(a));
  const loans = lentEntries(data).sort((a, b) => b.date.localeCompare(a.date));

  const [view, setView] = useState<"list" | "grid">("list");
  const ask = useConfirm();

  const renameAccount = (id: string, nextName: string) =>
    update((d) => ({
      ...d,
      accounts: d.accounts.map((x) => (x.id === id ? { ...x, name: nextName } : x)),
    }));

  const reorder = (index: number, dir: -1 | 1) =>
    update((d) => ({ ...d, accounts: moveItem(d.accounts, index, dir) }));

  const actions = (a: Account, index: number) => (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`${t("moveUp")} ${a.name}`}
        title={t("moveUp")}
        disabled={index === 0}
        onClick={() => reorder(index, -1)}
      >
        <ArrowUp className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`${t("moveDown")} ${a.name}`}
        title={t("moveDown")}
        disabled={index === data.accounts.length - 1}
        onClick={() => reorder(index, 1)}
      >
        <ArrowDown className="size-4" />
      </Button>
      {a.dueDay && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Download .ics Calendar Reminder for ${a.name}`}
          title="Download .ics Calendar Reminder"
          onClick={() =>
            downloadFile(
              `${a.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-reminder.ics`,
              icsReminder(a, today()),
              "text/calendar",
            )
          }
        >
          <CalendarPlus className="size-4" />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Edit ${a.name}`}
        onClick={() => {
          setEditId(a.id);
          setName(a.name);
          setType(a.type);
          setIcon(a.icon || defaultIconForType(a.type));
          setIconTouched(true);
          setOpening(formatMoneyInput(a.openingBalance));
          setMode(a.defaultMode ?? "expense");
          setInclude(a.includeInTotal !== false);
          setLender(a.lender ?? "");
          setDepositTo("");
          setDueDay(a.dueDay ? String(a.dueDay) : "");
          setSound(a.reminderSound ?? "chime");
        }}
      >
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={`Delete ${a.name}`}
        onClick={async () => {
          if (data.transactions.some((tx) => tx.accountId === a.id || tx.toAccountId === a.id)) {
            toast.error("This account has transactions. Delete or move them first.");
            return;
          }
          if (
            !(await ask({
              title: `Delete account "${a.name}"?`,
              description: "It will stay in the Trashbin for 15 days.",
            }))
          )
            return;
          update((d) => moveToTrash(d, "account", a.id));
          toast("Account moved to Trashbin");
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
    setIcon(defaultIconForType("checking"));
    setIconTouched(false);
    setOpening("0.00");
    setMode("expense");
    setInclude(true);
    setLender("");
    setDepositTo("");
    setDueDay("");
    setSound("chime");
  };
  const dueNum = Number(dueDay);
  const dueOk = dueDay === "" || (Number.isInteger(dueNum) && dueNum >= 1 && dueNum <= 31);
  const save = () => {
    const rawOpening = Number(opening);
    if (!name.trim() || !Number.isFinite(rawOpening) || !dueOk) return;
    const accId = editId ?? uid();
    const shouldDeposit = !editId && type === "payable" && depositTo && Math.abs(rawOpening) > 0;
    const borrowedAmt = Math.round(Math.abs(rawOpening) * 100) / 100;
    const acc: Account = {
      id: accId,
      name: name.trim(),
      type,
      icon,
      // When borrowing into a liquid account, opening is 0 and a transfer records the inflow + debt.
      openingBalance: shouldDeposit
        ? 0
        : type === "payable"
          ? -borrowedAmt
          : Math.round(rawOpening * 100) / 100,
      defaultMode,
      includeInTotal,
      ...(type === "payable" && lender.trim() ? { lender: lender.trim() } : {}),
      ...(dueDay ? { dueDay: dueNum, reminderSound: sound } : {}),
    };
    update((d) => ({
      ...d,
      accounts: editId ? d.accounts.map((a) => (a.id === editId ? acc : a)) : [...d.accounts, acc],
      transactions: shouldDeposit
        ? [
            ...d.transactions,
            {
              id: uid(),
              accountId: accId,
              toAccountId: depositTo,
              date: today(),
              description: `Borrowed — ${lender.trim() || acc.name}`,
              kind: "transfer",
              amount: borrowedAmt,
              splits: [],
              tags: [],
              includeInTotal: true,
            },
          ]
        : d.transactions,
    }));
    toast.success(editId ? "Account updated" : "Account added");
    clear();
  };

  return (
    <>
      <PageTitle
        title={t("accountsTitle")}
        sub="Opening balance is what the account held when you started tracking. Enter money owed (cards, loans) as a negative number."
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Panel>
          <div className="mb-3 flex items-center justify-end gap-2 text-sm">
            <Label
              htmlFor="acc-view"
              className={view === "list" ? "text-foreground" : "text-muted-foreground"}
            >
              List
            </Label>
            <Switch
              id="acc-view"
              aria-label="Grid view"
              checked={view === "grid"}
              onCheckedChange={(g) => setView(g ? "grid" : "list")}
            />
            <span className={view === "grid" ? "text-foreground" : "text-muted-foreground"}>
              Grid
            </span>
          </div>
          {data.accounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No accounts yet.</p>
          ) : view === "grid" ? (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {data.accounts.map((a, index) => (
                <li key={a.id} className="rounded-lg border border-border bg-paper p-3">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <Link
                      to="/accounts/$accountId"
                      params={{ accountId: a.id }}
                      className="flex min-w-0 items-center gap-2"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <AccountIcon icon={a.icon} type={a.type} className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          <InlineRename
                            value={a.name}
                            stopPropagation
                            onRename={(next) => renameAccount(a.id, next)}
                          />
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {accountType(a.type, accountTypeLabel(a.type))}
                        </p>
                      </div>
                    </Link>
                  </div>
                  <Link to="/accounts/$accountId" params={{ accountId: a.id }} className="block">
                    <Amount value={accountBalance(data, a.id)} className="text-lg" />
                    {a.includeInTotal === false && (
                      <p className="text-xs text-muted-foreground">{t("excluded")}</p>
                    )}
                  </Link>
                  <div className="mt-2 flex flex-wrap justify-end gap-0.5 border-t border-border pt-1.5">
                    {actions(a, index)}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-border">
              {data.accounts.map((a, index) => (
                <li
                  key={a.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3"
                >
                  <Link
                    to="/accounts/$accountId"
                    params={{ accountId: a.id }}
                    className="flex size-9 items-center justify-center rounded-full bg-secondary text-primary"
                    aria-label={`Open ${a.name}`}
                  >
                    <AccountIcon icon={a.icon} type={a.type} className="size-4" />
                  </Link>
                  <div className="min-w-0">
                    <div className="font-medium">
                      <InlineRename value={a.name} onRename={(next) => renameAccount(a.id, next)} />
                    </div>
                    <Link
                      to="/accounts/$accountId"
                      params={{ accountId: a.id }}
                      className="block text-xs text-muted-foreground hover:underline"
                    >
                      {accountType(a.type, accountTypeLabel(a.type))} · opened at{" "}
                      <span className="num">{a.openingBalance.toFixed(2)}</span>
                    </Link>
                    {a.includeInTotal === false && (
                      <p className="text-xs text-muted-foreground">{t("excluded")}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-0.5">
                    <Link to="/accounts/$accountId" params={{ accountId: a.id }} className="mr-2">
                      <Amount value={accountBalance(data, a.id)} className="text-lg" />
                    </Link>
                    {actions(a, index)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={editId ? t("editAccount") : t("newAccount")}>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="acc-name" required>
                {t("accountName")}
              </FieldLabel>
              <Input
                id="acc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Joint Checking"
              />
            </div>
            <div className="space-y-1.5">
              <FieldLabel htmlFor="acc-type" required>
                {t("accountType")}
              </FieldLabel>
              <NativeSelect
                id="acc-type"
                value={type}
                onChange={(e) => {
                  const next = e.target.value as AccountType;
                  setType(next);
                  if (!iconTouched) setIcon(defaultIconForType(next));
                  if (next === "payable" && !depositTo && liquidAccounts[0]) {
                    setDepositTo(liquidAccounts[0].id);
                  }
                }}
              >
                {ACCOUNT_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {accountType(opt.value, opt.label)}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <div className="space-y-1.5">
              <Label>{t("accountIcon")}</Label>
              <IconPicker
                value={icon}
                onChange={(k) => {
                  setIcon(k);
                  setIconTouched(true);
                }}
                defaultTab="financial"
              />
            </div>
            {type === "payable" && (
              <div className="space-y-1.5">
                <Label htmlFor="acc-lender">{t("borrowedFrom")}</Label>
                <Input
                  id="acc-lender"
                  value={lender}
                  onChange={(e) => setLender(e.target.value)}
                  placeholder="e.g. Mom, Alex"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <FieldLabel htmlFor="acc-open" required>
                {type === "payable" ? t("amountBorrowed") : t("openingBalance")}
              </FieldLabel>
              <MoneyInput id="acc-open" value={opening} onValueChange={setOpening} />
            </div>
            {!editId && type === "payable" && liquidAccounts.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="acc-deposit">{t("depositIntoAccount")}</Label>
                <NativeSelect
                  id="acc-deposit"
                  value={depositTo}
                  onChange={(e) => setDepositTo(e.target.value)}
                >
                  <option value="">Opening balance only (no cash deposit)</option>
                  {liquidAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}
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
            <div className="space-y-1.5">
              <Label htmlFor="acc-due">Payment due day (optional)</Label>
              <Input
                id="acc-due"
                className="num"
                type="number"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                placeholder="Day of month, e.g. 15"
              />
              {!dueOk && <p className="text-xs text-loss">Enter a day from 1 to 31.</p>}
            </div>
            {dueDay && dueOk && (
              <div className="space-y-1.5">
                <Label htmlFor="acc-sound">Reminder sound</Label>
                <div className="flex gap-2">
                  <NativeSelect
                    id="acc-sound"
                    value={sound}
                    onChange={(e) => setSound(e.target.value as ReminderSound)}
                  >
                    {SOUNDS.map((x) => (
                      <option key={x.value} value={x.value}>
                        {x.label}
                      </option>
                    ))}
                  </NativeSelect>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Preview sound"
                    disabled={sound === "none"}
                    onClick={() => playSound(sound)}
                  >
                    <Volume2 className="size-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Plays on the Dashboard when a payment is 3 days away. After saving, use the
                  calendar button on the account to add a repeating reminder to your Calendar.
                </p>
              </div>
            )}
            <div className="flex items-center justify-between">
              <Label htmlFor="acc-include">{t("includeInTotal")}</Label>
              <Switch id="acc-include" checked={includeInTotal} onCheckedChange={setInclude} />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={save}
                disabled={!name.trim() || !Number.isFinite(Number(opening)) || !dueOk}
              >
                {editId ? t("save") : t("addAccount")}
              </Button>
              {editId && (
                <Button variant="outline" onClick={clear}>
                  {t("cancel")}
                </Button>
              )}
            </div>
          </div>
        </Panel>
      </div>
      <Panel title={t("moneyLentTitle")} className="mt-6">
        {loans.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing lent yet. Add a transaction with the type "Lent" to track money someone owes
            you.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {loans.map((l) => {
              const pending = lentRemaining(data, l.id);
              const collections = data.transactions.filter(
                (tx) => tx.kind === "collection" && tx.lentId === l.id,
              );
              return (
                <li key={l.id} className="py-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{l.borrower}</p>
                      <p className="text-xs text-muted-foreground">
                        <span className="num">{l.date}</span> · lent{" "}
                        <span className="num">{money(l.amount)}</span> from{" "}
                        {data.accounts.find((a) => a.id === l.accountId)?.name ?? "Deleted account"}
                        {l.fromSplit ? ` (${l.description})` : ""} · collected{" "}
                        <span className="num">{money(lentCollected(data, l.id))}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`num font-medium ${pending > 0 ? "" : "text-gain"}`}>
                        {pending > 0 ? money(pending) : "Settled"}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={pending <= 0}
                        onClick={() => setCollect(l)}
                      >
                        {t("recordCollection")}
                      </Button>
                      {!l.fromSplit && (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete loan to ${l.borrower}`}
                          onClick={async () => {
                            if (collections.length > 0) {
                              toast.error("Delete its collections first.");
                              return;
                            }
                            if (
                              !(await ask({
                                title: `Delete lent record for "${l.borrower}"?`,
                                description: "It will stay in the Trashbin for 15 days.",
                              }))
                            )
                              return;
                            update((d) => moveToTrash(d, "transaction", l.txId));
                            toast("Lent record moved to Trashbin");
                          }}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  {collections.length > 0 && (
                    <ul className="mt-2 space-y-0.5 border-l-2 border-border pl-3 text-xs text-muted-foreground">
                      {collections.map((c) => (
                        <li key={c.id}>
                          <span className="num">{c.date}</span> ·{" "}
                          <span className="num">{money(c.amount)}</span> into{" "}
                          {data.accounts.find((a) => a.id === c.accountId)?.name ??
                            "Deleted account"}
                          {c.comment ? ` — ${c.comment}` : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <CollectionDialog loan={collect} onClose={() => setCollect(null)} />
      <Panel className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t("moneyBorrowedTitle")}</h2>
          <Button
            variant="outline"
            size="sm"
            disabled={liquidAccounts.length === 0}
            onClick={() => setBorrowing(true)}
          >
            <HandCoins className="size-4" /> {t("borrowMoney")}
          </Button>
        </div>
        {payables.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing borrowed. Click "Borrow Money" or add an account with the type "Borrowed / Loan
            Payable" when someone lends you money.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {payables.map((p) => {
              const owed = payableOwed(data, p.id);
              const paid = paybacks(data, p.id);
              const borrowedTotal =
                Math.abs(p.openingBalance) +
                data.transactions
                  .filter((tx) => tx.kind === "transfer" && tx.accountId === p.id)
                  .reduce((s, tx) => s + tx.amount, 0);
              return (
                <li key={p.id} className="py-3">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        <InlineRename
                          value={p.lender || p.name}
                          onRename={(next) =>
                            update((d) => ({
                              ...d,
                              accounts: d.accounts.map((x) =>
                                x.id === p.id
                                  ? p.lender
                                    ? { ...x, lender: next }
                                    : { ...x, name: next }
                                  : x,
                              ),
                            }))
                          }
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        borrowed <span className="num">{money(borrowedTotal)}</span> · paid back{" "}
                        <span className="num">
                          {money(paid.reduce((s, tx) => s + tx.amount, 0))}
                        </span>
                        {p.dueDay ? ` · next due ${nextDueDate(p.dueDay, today())}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`num font-medium ${owed > 0 ? "text-loss" : "text-gain"}`}>
                        {owed > 0 ? money(owed) : "Paid off"}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={owed <= 0}
                        onClick={() => setPayback(p)}
                      >
                        {t("recordPayback")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete borrowed record ${p.lender || p.name}`}
                        onClick={async () => {
                          if (
                            data.transactions.some(
                              (tx) => tx.accountId === p.id || tx.toAccountId === p.id,
                            )
                          ) {
                            toast.error("Delete its linked transactions first.");
                            return;
                          }
                          if (
                            !(await ask({
                              title: `Delete "${p.lender || p.name}"?`,
                              description: "It will stay in the Trashbin for 15 days.",
                            }))
                          )
                            return;
                          update((d) => moveToTrash(d, "account", p.id));
                          toast("Borrowed record moved to Trashbin");
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                  {paid.length > 0 && (
                    <ul className="mt-2 space-y-0.5 border-l-2 border-border pl-3 text-xs text-muted-foreground">
                      {paid.map((tx) => (
                        <li key={tx.id}>
                          <span className="num">{tx.date}</span> ·{" "}
                          <span className="num">{money(tx.amount)}</span> from{" "}
                          {data.accounts.find((a) => a.id === tx.accountId)?.name ??
                            "Deleted account"}
                          {tx.comment ? ` — ${tx.comment}` : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <PaybackDialog payable={payback} onClose={() => setPayback(null)} />
      <BorrowDialog open={borrowing} onOpenChange={setBorrowing} />
    </>
  );
}
