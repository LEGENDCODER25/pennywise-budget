import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, HandCoins, Trash2, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Amount, PageTitle, Panel } from "@/components/finance/AppShell";
import { BorrowDialog } from "@/components/finance/BorrowDialog";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { MoneyInput, formatMoneyInput } from "@/components/finance/MoneyInput";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { PinVerifyDialog } from "@/components/finance/PinVerifyDialog";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import { AccountIcon, defaultIconForType, IconPicker } from "@/lib/account-icons";
import {
  ACCOUNT_TYPES,
  accountBalance,
  bulkDeleteAccounts,
  effectiveSetupMode,
  isLongTermDebt,
  mergeVisibleOrder,
  money,
  personAccountSummaries,
  previewBulkDeleteAccounts,
  uid,
  visibleAccounts,
  type Account,
  type AccountType,
  type ReminderSound,
} from "@/lib/finance";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ReorderItems } from "@/components/finance/ReorderItems";
import { today, useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { downloadFullReportBundle } from "@/lib/pdf";
import { SOUNDS, playSound } from "@/lib/sounds";

export const Route = createFileRoute("/accounts")({
  validateSearch: (search: Record<string, unknown>): { edit?: string } =>
    typeof search["edit"] === "string" ? { edit: search["edit"] } : {},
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
  const { data, update, ready } = useFinance();
  const { edit } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { t, accountType } = useT();
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("checking");
  const [icon, setIcon] = useState<string>(defaultIconForType("checking"));
  const [iconTouched, setIconTouched] = useState(false);
  const [opening, setOpening] = useState("0.00");
  const [defaultMode, setMode] = useState<"income" | "expense">("expense");
  const [includeInTotal, setInclude] = useState(true);
  const [lender, setLender] = useState("");
  const [depositTo, setDepositTo] = useState("");
  const [statementDay, setStatementDay] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [sound, setSound] = useState<ReminderSound>("chime");
  const [borrowing, setBorrowing] = useState(false);
  const shownAccounts = visibleAccounts(data);
  const liquidAccounts = shownAccounts.filter((a) => !isLongTermDebt(a));
  const personAccounts = personAccountSummaries(data);

  const [viewOverride, setView] = useState<"list" | "grid" | null>(null);
  const view = viewOverride ?? data.settings.defaultView ?? "grid";
  const [reordering, setReordering] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [pinOpen, setPinOpen] = useState(false);
  const ask = useConfirm();
  const activeSelectedIds = shownAccounts.filter((a) => selectedIds.has(a.id)).map((a) => a.id);
  const toggleSelected = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const accPreview = previewBulkDeleteAccounts(data, activeSelectedIds);
  const accDeleteDesc = [
    `Move ${accPreview.eligible.length} ${accPreview.eligible.length === 1 ? "account" : "accounts"} to the Trashbin (kept for 15 days) and recalculate balances.`,
    accPreview.blocked.length > 0
      ? `${accPreview.blocked.length} selected ${accPreview.blocked.length === 1 ? "account has" : "accounts have"} active transactions and will be skipped.`
      : "",
    accPreview.linkedRecurringIds.length > 0
      ? `${accPreview.linkedRecurringIds.length} linked recurring ${accPreview.linkedRecurringIds.length === 1 ? "rule" : "rules"} will also move to the Trashbin.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  useEffect(() => {
    if (!ready || !edit) return;
    const a = data.accounts.find((item) => item.id === edit);
    if (!a) return;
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
    setStatementDay(a.statementDay ? String(a.statementDay) : "");
    setDueDay(a.dueDay ? String(a.dueDay) : "");
    setSound(a.reminderSound ?? "chime");
  }, [edit, ready]);

  const clear = () => {
    setEditId(null);
    if (edit) void navigate({ search: {} });
    setName("");
    setType("checking");
    setIcon(defaultIconForType("checking"));
    setIconTouched(false);
    setOpening("0.00");
    setMode("expense");
    setInclude(true);
    setLender("");
    setDepositTo("");
    setStatementDay("");
    setDueDay("");
    setSound("chime");
  };
  const dueNum = Number(dueDay);
  const dueOk = dueDay === "" || (Number.isInteger(dueNum) && dueNum >= 1 && dueNum <= 31);
  const statementNum = Number(statementDay);
  const statementOk =
    type !== "credit" ||
    statementDay === "" ||
    (Number.isInteger(statementNum) && statementNum >= 1 && statementNum <= 31);
  const save = () => {
    const rawOpening = Number(opening);
    if (!name.trim() || !Number.isFinite(rawOpening) || !dueOk || !statementOk) return;
    const accId = editId ?? uid();
    const shouldDeposit = !editId && type === "payable" && depositTo && Math.abs(rawOpening) > 0;
    const borrowedAmt = Math.round(Math.abs(rawOpening) * 100) / 100;
    const existing = data.accounts.find((a) => a.id === editId);
    const {
      dueDay: _prevDue,
      statementDay: _prevStatement,
      reminderSound: _prevSound,
      lender: _prevLender,
      ...baseExisting
    } = existing ?? ({} as Partial<Account>);
    const acc: Account = {
      ...baseExisting,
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
      ...(type === "credit" && statementDay ? { statementDay: statementNum } : {}),
      ...(dueDay ? { dueDay: dueNum, reminderSound: sound } : {}),
      ...(!editId ? { source: "custom" as const } : {}),
    };
    const switchedToBoth = !editId && effectiveSetupMode(data) === "default";
    update((d) => ({
      ...d,
      settings:
        !editId && effectiveSetupMode(d) === "default"
          ? { ...d.settings, setupMode: "both" }
          : d.settings,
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
    toast.success(
      editId
        ? "Account updated"
        : switchedToBoth
          ? "Account added (switched to Both so custom items appear)"
          : "Account added",
    );
    clear();
  };

  const accountForm = (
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
        {type === "credit" && (
          <div className="space-y-1.5">
            <Label htmlFor="acc-statement">Statement Date (optional)</Label>
            <Input
              id="acc-statement"
              className="num"
              type="number"
              min="1"
              max="31"
              value={statementDay}
              onChange={(e) => setStatementDay(e.target.value)}
              placeholder="Day of month (1–31), e.g. 5"
            />
            {!statementOk && <p className="text-xs text-loss">Enter a day from 1 to 31.</p>}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="acc-due">
            {type === "credit" ? "Due Date (optional)" : "Payment due day (optional)"}
          </Label>
          <Input
            id="acc-due"
            className="num"
            type="number"
            min="1"
            max="31"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            placeholder={
              type === "credit" ? "Day of month (1–31), e.g. 25" : "Day of month, e.g. 15"
            }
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
              Plays on the Dashboard when a payment is 3 days away. After saving, use the calendar
              button on the account to add a repeating reminder to your Calendar.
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
            disabled={!name.trim() || !Number.isFinite(Number(opening)) || !dueOk || !statementOk}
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
  );

  return (
    <>
      <PageTitle
        title={t("accountsTitle")}
        sub="Opening balance is what the account held when you started tracking. Enter money owed (cards, loans) as a negative number."
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void downloadFullReportBundle(data)}
          >
            <Download className="size-4" /> Download Full Report (PDF &amp; Excel)
          </Button>
        }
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
          <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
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
              {reordering ? "Done" : "Reorder"}
            </Button>
            <Button
              type="button"
              variant={selecting ? "default" : "outline"}
              size="sm"
              disabled={shownAccounts.length === 0 && !selecting}
              onClick={() =>
                setSelecting((value) => {
                  const next = !value;
                  if (next) setReordering(false);
                  else setSelectedIds(new Set());
                  return next;
                })
              }
            >
              {selecting ? "Done" : "Select"}
            </Button>
          </div>
          {selecting && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-paper px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedIds(new Set(shownAccounts.map((a) => a.id)))}
                >
                  Select All
                </Button>
                {activeSelectedIds.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedIds(new Set())}
                  >
                    Clear
                  </Button>
                )}
                <span className="text-xs font-medium text-muted-foreground">
                  {activeSelectedIds.length} of {shownAccounts.length} selected
                </span>
              </div>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={activeSelectedIds.length === 0}
                onClick={() => {
                  if (accPreview.eligible.length === 0) {
                    toast.error(
                      "Selected accounts still have transactions. Delete or move their transactions first.",
                    );
                    return;
                  }
                  setPinOpen(true);
                }}
              >
                <Trash2 className="size-4" /> Delete ({activeSelectedIds.length})
              </Button>
            </div>
          )}
          {reordering ? (
            <ReorderItems
              items={shownAccounts}
              className={view === "grid" ? "grid grid-cols-3 gap-2.5 sm:gap-3" : "space-y-2"}
              onChange={(accounts) =>
                update((d) => ({ ...d, accounts: mergeVisibleOrder(d.accounts, accounts) }))
              }
            >
              {(a) => (
                <div className="min-w-0">
                  <div className="flex min-w-0 items-start gap-1.5">
                    <AccountIcon
                      icon={a.icon}
                      type={a.type}
                      className="mt-0.5 size-4 shrink-0 text-primary"
                    />
                    <p className="min-w-0 break-words text-sm font-semibold leading-tight text-foreground sm:text-base">
                      {a.name}
                    </p>
                  </div>
                  <Amount
                    value={accountBalance(data, a.id)}
                    className="mt-1 block text-xs font-medium"
                  />
                </div>
              )}
            </ReorderItems>
          ) : (
            <ul
              className={
                view === "grid" ? "grid grid-cols-3 gap-2.5 sm:gap-3" : "divide-y divide-border"
              }
            >
              {shownAccounts.map((a) => {
                const checked = selectedIds.has(a.id);
                return (
                  <li key={a.id} className="min-w-0">
                    {selecting ? (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => toggleSelected(a.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleSelected(a.id);
                          }
                        }}
                        className={
                          view === "grid"
                            ? `flex h-full min-h-24 cursor-pointer flex-col justify-between gap-2 rounded-md border p-2.5 transition-colors sm:p-3 ${
                                checked
                                  ? "border-primary bg-primary/5 ring-1 ring-primary/40"
                                  : "border-border bg-paper hover:bg-muted"
                              }`
                            : `flex cursor-pointer items-center justify-between gap-3 px-2 py-3 transition-colors ${
                                checked ? "bg-primary/5" : "hover:bg-muted"
                              }`
                        }
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <Checkbox
                            aria-label={`Select ${a.name}`}
                            checked={checked}
                            className="mt-0.5"
                            onClick={(e) => e.stopPropagation()}
                            onCheckedChange={() => toggleSelected(a.id)}
                          />
                          <AccountIcon
                            icon={a.icon}
                            type={a.type}
                            className="mt-0.5 size-4 shrink-0 text-primary"
                          />
                          <span className="min-w-0 break-words text-sm font-semibold leading-tight text-foreground sm:text-base">
                            {a.name}
                          </span>
                        </div>
                        <Amount
                          value={accountBalance(data, a.id)}
                          className={
                            view === "grid"
                              ? "mt-auto block text-xs font-medium"
                              : "shrink-0 text-xs font-medium sm:text-sm"
                          }
                        />
                      </div>
                    ) : (
                      <Link
                        to="/accounts/$accountId"
                        params={{ accountId: a.id }}
                        className={
                          view === "grid"
                            ? "flex h-full min-h-24 flex-col justify-between gap-2 rounded-md border border-border bg-paper p-2.5 hover:bg-muted sm:p-3"
                            : "flex items-center justify-between gap-3 py-3 hover:bg-muted"
                        }
                      >
                        <div className="flex min-w-0 items-start gap-1.5">
                          <AccountIcon
                            icon={a.icon}
                            type={a.type}
                            className="mt-0.5 size-4 shrink-0 text-primary"
                          />
                          <span className="min-w-0 break-words text-sm font-semibold leading-tight text-foreground sm:text-base">
                            {a.name}
                          </span>
                        </div>
                        <Amount
                          value={accountBalance(data, a.id)}
                          className={
                            view === "grid"
                              ? "mt-auto block text-xs font-medium"
                              : "shrink-0 text-xs font-medium sm:text-sm"
                          }
                        />
                      </Link>
                    )}
                  </li>
                );
              })}
              {shownAccounts.length === 0 && (
                <li className="col-span-full text-sm text-muted-foreground">
                  No accounts in this mode yet.
                </li>
              )}
            </ul>
          )}
        </Panel>
        {editId ? (
          <Dialog open onOpenChange={(open) => !open && clear()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("editAccount")}</DialogTitle>
              </DialogHeader>
              {accountForm}
            </DialogContent>
          </Dialog>
        ) : (
          accountForm
        )}
      </div>
      <Panel className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Lent / Borrow</h2>
          <Button
            variant="outline"
            size="sm"
            disabled={liquidAccounts.length === 0}
            onClick={() => setBorrowing(true)}
          >
            <HandCoins className="size-4" /> {t("borrowMoney")}
          </Button>
        </div>
        {personAccounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No person accounts yet. Add a "Lent" or "Lent money" transaction, or click "Borrow
            Money" to track money lent to or borrowed from someone.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {personAccounts.map((p) => (
              <li
                key={p.key}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-1"
              >
                <Link
                  to="/person/$personId"
                  params={{ personId: p.key }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.transactionCount} transaction{p.transactionCount === 1 ? "" : "s"}
                      {p.lentTotal > 0 && (
                        <>
                          {" "}
                          · lent <span className="num">{money(p.lentTotal)}</span> · collected{" "}
                          <span className="num">{money(p.collectedTotal)}</span>
                        </>
                      )}
                      {p.borrowedTotal > 0 && (
                        <>
                          {" "}
                          · borrowed <span className="num">{money(p.borrowedTotal)}</span> · paid
                          back <span className="num">{money(p.paidBackTotal)}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    {p.netBalance === 0 && p.transactionCount > 0 ? (
                      <span className="text-sm font-medium text-gain">Settled</span>
                    ) : (
                      <Amount value={p.netBalance} className="font-medium" />
                    )}
                  </div>
                </Link>
                {p.personId && p.transactionCount === 0 && p.payables.length === 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete person account ${p.name}`}
                    onClick={async () => {
                      if (
                        !(await ask({
                          title: `Delete person account "${p.name}"?`,
                          description: "This person has no transactions.",
                        }))
                      )
                        return;
                      update((d) => ({
                        ...d,
                        personAccounts: d.personAccounts.filter((x) => x.id !== p.personId),
                      }));
                      toast("Person account removed");
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <BorrowDialog open={borrowing} onOpenChange={setBorrowing} />
      <PinVerifyDialog
        open={pinOpen}
        onOpenChange={setPinOpen}
        title="Verify PIN to delete accounts"
        description={accDeleteDesc}
        onVerified={() => {
          const deletedCount = accPreview.eligible.length;
          const skippedCount = accPreview.blocked.length;
          update((d) => bulkDeleteAccounts(d, activeSelectedIds).data);
          setSelectedIds(new Set());
          setSelecting(false);
          toast(
            skippedCount > 0
              ? `Moved ${deletedCount} to Trashbin (${skippedCount} with transactions skipped)`
              : `Moved ${deletedCount} ${deletedCount === 1 ? "account" : "accounts"} to Trashbin`,
          );
        }}
      />
    </>
  );
}
