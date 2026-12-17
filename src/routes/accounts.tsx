import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  FileText,
  HandCoins,
  ImagePlus,
  Plus,
  Trash2,
  Volume2,
} from "lucide-react";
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
import {
  AccountIcon,
  contrastTextColor,
  defaultIconForType,
  IconPicker,
  resizeImageToDataUrl,
} from "@/lib/account-icons";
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
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ReorderItems } from "@/components/finance/ReorderItems";
import { useShowFullAccountNames } from "@/lib/account-name-pref";
import { today, useFinance } from "@/lib/finance-store";
import { formatLang, useT } from "@/lib/i18n";
import { downloadFullReportBundle, downloadPersonLedgerPdf } from "@/lib/pdf";
import { exportPersonLedgerExcel } from "@/lib/excel";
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
  const { t, tf, lang, accountType, soundLabel } = useT();
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("checking");
  const [icon, setIcon] = useState<string>(defaultIconForType("checking"));
  const [iconTouched, setIconTouched] = useState(false);
  const [color, setColor] = useState("");
  const [opening, setOpening] = useState("0");
  const [defaultMode, setMode] = useState<"income" | "expense">("expense");
  const [includeInTotal, setInclude] = useState(true);
  const [lender, setLender] = useState("");
  const [depositTo, setDepositTo] = useState("");
  const [statementDay, setStatementDay] = useState("");
  const [dueDay, setDueDay] = useState("");
  const [sound, setSound] = useState<ReminderSound>("chime");
  const [borrowing, setBorrowing] = useState(false);
  const accImgFileRef = useRef<HTMLInputElement | null>(null);
  const shownAccounts = visibleAccounts(data);
  const liquidAccounts = shownAccounts.filter((a) => !isLongTermDebt(a));
  const personAccounts = personAccountSummaries(data);

  const [viewOverride, setView] = useState<"list" | "grid" | null>(null);
  const view = viewOverride ?? data.settings.defaultView ?? "grid";
  const [showFullNames, setShowFullNames] = useShowFullAccountNames();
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
  const eligCount = accPreview.eligible.length;
  const blockedCount = accPreview.blocked.length;
  const recCount = accPreview.linkedRecurringIds.length;
  const accDeleteDesc = [
    formatLang(
      `Move ${eligCount} ${eligCount === 1 ? "account" : "accounts"} to the Trashbin (kept for 15 days) and recalculate balances.`,
      `${eligCount} ਖਾਤੇ ਰੱਦੀ ਵਿੱਚ ਭੇਜੋ (15 ਦਿਨਾਂ ਲਈ ਰੱਖੇ ਜਾਣਗੇ) ਅਤੇ ਬਕਾਏ ਮੁੜ ਗਣੋ।`,
      lang,
    ),
    blockedCount > 0
      ? formatLang(
          `${blockedCount} selected ${blockedCount === 1 ? "account has" : "accounts have"} active transactions and will be skipped.`,
          `${blockedCount} ਚੁਣੇ ਖਾਤਿਆਂ ਵਿੱਚ ਲੈਣ-ਦੇਣ ਮੌਜੂਦ ਹਨ ਅਤੇ ਛੱਡ ਦਿੱਤੇ ਜਾਣਗੇ।`,
          lang,
        )
      : "",
    recCount > 0
      ? formatLang(
          `${recCount} linked recurring ${recCount === 1 ? "rule" : "rules"} will also move to the Trashbin.`,
          `${recCount} ਜੁੜੇ ਦੁਹਰਾਏ ਭੁਗਤਾਨ ਵੀ ਰੱਦੀ ਵਿੱਚ ਜਾਣਗੇ।`,
          lang,
        )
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
    setColor(a.color ?? "");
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
    setAddOpen(false);
    setEditId(null);
    if (edit) void navigate({ search: {} });
    setName("");
    setType("checking");
    setIcon(defaultIconForType("checking"));
    setIconTouched(false);
    setColor("");
    setOpening("0");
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
  const supportsStatementDay =
    type === "credit" || type === "checking" || type === "savings" || type === "cash";
  const statementNum = Number(statementDay);
  const statementOk =
    !supportsStatementDay ||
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
      color: _prevColor,
      ...baseExisting
    } = existing ?? ({} as Partial<Account>);
    const cleanColor = color.trim();
    const acc: Account = {
      ...baseExisting,
      id: accId,
      name: name.trim(),
      type,
      icon,
      ...(cleanColor ? { color: cleanColor } : {}),
      // When borrowing into a liquid account, opening is 0 and a transfer records the inflow + debt.
      openingBalance: shouldDeposit
        ? 0
        : type === "payable"
          ? -borrowedAmt
          : Math.round(rawOpening * 100) / 100,
      defaultMode,
      includeInTotal,
      ...(type === "payable" && lender.trim() ? { lender: lender.trim() } : {}),
      ...(supportsStatementDay && statementDay ? { statementDay: statementNum } : {}),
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
      editId ? t("accountUpdated") : switchedToBoth ? t("accountAddedSwitched") : t("accountAdded"),
    );
    clear();
  };

  const CARD_COLORS = [
    "#1e3a8a",
    "#0f766e",
    "#15803d",
    "#b45309",
    "#b91c1c",
    "#6d28d9",
    "#334155",
    "#09090b",
  ];

  const accountGroups = [
    {
      key: "cash",
      label: accountType("cash", "Cash"),
      items: shownAccounts.filter((a) => a.type === "cash"),
    },
    {
      key: "checking",
      label: accountType("checking", "Checking"),
      items: shownAccounts.filter((a) => a.type === "checking"),
    },
    {
      key: "savings",
      label: accountType("savings", "Savings"),
      items: shownAccounts.filter((a) => a.type === "savings"),
    },
    {
      key: "credit",
      label: accountType("credit", "Credit card"),
      items: shownAccounts.filter((a) => a.type === "credit"),
    },
    {
      key: "loan",
      label: accountType("loan", "Loan"),
      items: shownAccounts.filter(
        (a) => a.type === "loan" || a.type === "payable" || a.type === "receivable",
      ),
    },
  ].filter((g) => g.items.length > 0);

  const accountNameClass = showFullNames
    ? "min-w-0 whitespace-normal break-words text-sm font-semibold leading-snug sm:text-base"
    : "min-w-0 truncate text-sm font-semibold leading-tight sm:text-base";

  const accountForm = (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <DialogBody className="space-y-3">
        <div className="space-y-1.5">
          <FieldLabel htmlFor="acc-name" required>
            {t("accountName")}
          </FieldLabel>
          <Input
            id="acc-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("accountNamePlaceholder")}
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label>{t("accountIcon")}</Label>
            <div className="flex items-center gap-1.5">
              <input
                ref={accImgFileRef}
                type="file"
                accept="image/*"
                aria-label={t("uploadAccountPictureBtn")}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  if (file.type && !file.type.startsWith("image/")) {
                    toast.error(t("receiptInvalidFileErr"));
                    return;
                  }
                  if (file.size > 5 * 1024 * 1024) {
                    toast.error(t("receiptTooLargeErr"));
                    return;
                  }
                  try {
                    const dataUrl = await resizeImageToDataUrl(file);
                    setIcon(dataUrl);
                    setIconTouched(true);
                    toast.success(t("accountPictureAppliedToast"));
                  } catch {
                    toast.error(t("receiptLoadErr"));
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => accImgFileRef.current?.click()}
              >
                <ImagePlus className="size-4" /> {t("uploadAccountPictureBtn")}
              </Button>
              {icon.startsWith("data:image/") && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIcon(defaultIconForType(type));
                    setIconTouched(false);
                  }}
                >
                  {t("clear")}
                </Button>
              )}
            </div>
          </div>
          <IconPicker
            value={icon}
            onChange={(k) => {
              setIcon(k);
              setIconTouched(true);
            }}
            defaultTab="bank"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="acc-color">{t("cardColorLabel")}</Label>
            {color && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setColor("")}>
                {t("defaultOpt")}
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {CARD_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`${t("cardColorLabel")} ${hex}`}
                aria-pressed={color.toLowerCase() === hex}
                onClick={() => setColor(hex)}
                className={`size-6 rounded-full border transition-transform ${
                  color.toLowerCase() === hex
                    ? "scale-110 border-foreground ring-2 ring-primary/40"
                    : "border-border"
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              id="acc-color"
              type="color"
              aria-label={t("customCardColorAria")}
              value={color || "#1e3a8a"}
              onChange={(e) => setColor(e.target.value)}
              className="h-6 w-9 cursor-pointer rounded border border-border bg-transparent p-0"
            />
          </div>
        </div>
        {type === "payable" && (
          <div className="space-y-1.5">
            <Label htmlFor="acc-lender">{t("borrowedFrom")}</Label>
            <Input
              id="acc-lender"
              value={lender}
              onChange={(e) => setLender(e.target.value)}
              placeholder={t("borrowedFromPlaceholder")}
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
              <option value="">{t("openingOnlyOpt")}</option>
              {liquidAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="acc-mode">{t("defaultModeLabel")}</Label>
          <NativeSelect
            id="acc-mode"
            value={defaultMode}
            onChange={(e) => setMode(e.target.value as "income" | "expense")}
          >
            <option value="expense">{t("expensesLabel")}</option>
            <option value="income">{t("income")}</option>
          </NativeSelect>
        </div>
        {supportsStatementDay && (
          <div className="space-y-1.5">
            <Label htmlFor="acc-statement">
              {type === "credit" ? t("statementDateOpt") : t("monthlyStatementDayOpt")}
            </Label>
            <Input
              id="acc-statement"
              className="num"
              type="number"
              min="1"
              max="31"
              value={statementDay}
              onChange={(e) => setStatementDay(e.target.value)}
              placeholder={t("dayPlaceholderStmt")}
            />
            {!statementOk && <p className="text-xs text-loss">{t("enterDay1to31")}</p>}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="acc-due">
            {type === "credit" ? t("dueDateOpt") : t("paymentDueDayOpt")}
          </Label>
          <Input
            id="acc-due"
            className="num"
            type="number"
            min="1"
            max="31"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            placeholder={type === "credit" ? t("dayPlaceholderCredit") : t("dayPlaceholderLoan")}
          />
          {!dueOk && <p className="text-xs text-loss">{t("enterDay1to31")}</p>}
        </div>
        {dueDay && dueOk && (
          <div className="space-y-1.5">
            <Label htmlFor="acc-sound">{t("reminderSound")}</Label>
            <div className="flex gap-2">
              <NativeSelect
                id="acc-sound"
                value={sound}
                onChange={(e) => setSound(e.target.value as ReminderSound)}
              >
                {SOUNDS.map((x) => (
                  <option key={x.value} value={x.value}>
                    {soundLabel(x.value, x.label)}
                  </option>
                ))}
              </NativeSelect>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t("previewSoundAria")}
                disabled={sound === "none"}
                onClick={() => playSound(sound)}
              >
                <Volume2 className="size-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">{t("reminderSoundHint")}</p>
          </div>
        )}
        <div className="flex items-center justify-between">
          <Label htmlFor="acc-include">{t("includeInTotal")}</Label>
          <Switch id="acc-include" checked={includeInTotal} onCheckedChange={setInclude} />
        </div>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={clear}>
          {t("cancel")}
        </Button>
        <Button
          onClick={save}
          disabled={!name.trim() || !Number.isFinite(Number(opening)) || !dueOk || !statementOk}
        >
          {editId ? t("save") : t("addAccount")}
        </Button>
      </DialogFooter>
    </div>
  );

  return (
    <>
      <PageTitle
        title={t("accountsTitle")}
        sub={t("accountsSub")}
        action={
          <>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                clear();
                setAddOpen(true);
              }}
            >
              <Plus className="size-4" /> {t("addAccount")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void downloadFullReportBundle(data)}
            >
              <Download className="size-4" /> {t("downloadFullReportBundle")}
            </Button>
          </>
        }
      />
      <div>
        <Panel>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="flex items-center gap-2">
              <Label
                htmlFor="acc-full-names"
                className="cursor-pointer text-xs font-medium text-muted-foreground sm:text-sm"
              >
                {t("fullNamesToggleLabel")}
              </Label>
              <Switch
                id="acc-full-names"
                aria-label={t("fullNamesToggleLabel")}
                checked={showFullNames}
                onCheckedChange={setShowFullNames}
              />
            </div>
            <div className="flex items-center gap-2">
              <Label
                htmlFor="acc-view"
                className={view === "list" ? "text-foreground" : "text-muted-foreground"}
              >
                {t("listWord")}
              </Label>
              <Switch
                id="acc-view"
                aria-label={t("gridWord")}
                checked={view === "grid"}
                onCheckedChange={(g) => setView(g ? "grid" : "list")}
              />
              <span className={view === "grid" ? "text-foreground" : "text-muted-foreground"}>
                {t("gridWord")}
              </span>
            </div>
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
              {reordering ? t("done") : t("reorder")}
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
              {selecting ? t("done") : t("select")}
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
                    total: shownAccounts.length,
                  })}
                </span>
              </div>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={activeSelectedIds.length === 0}
                onClick={() => {
                  if (accPreview.eligible.length === 0) {
                    toast.error(t("selectedAccountsBlockedErr"));
                    return;
                  }
                  setPinOpen(true);
                }}
              >
                <Trash2 className="size-4" />{" "}
                {tf("deleteWithCount", { n: activeSelectedIds.length })}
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
              {(a) => {
                const cardBg = a.color?.trim();
                const cardFg = cardBg ? contrastTextColor(cardBg) : undefined;
                const isDarkCard = cardFg === "#ffffff";
                return (
                  <div
                    className={`min-w-0 rounded-md ${cardBg ? "p-2" : ""} ${
                      isDarkCard
                        ? "[&_.text-loss]:text-rose-200 [&_.text-gain]:text-emerald-200"
                        : ""
                    }`}
                    style={cardBg ? { backgroundColor: cardBg, color: cardFg } : undefined}
                  >
                    <div className="flex min-w-0 items-start gap-1.5">
                      <AccountIcon
                        icon={a.icon}
                        type={a.type}
                        className={`mt-0.5 size-4 shrink-0 ${cardBg ? "text-current" : "text-primary"}`}
                      />
                      <p className={accountNameClass}>{a.name}</p>
                    </div>
                    <Amount
                      value={accountBalance(data, a.id)}
                      className="mt-1 block text-xs font-bold"
                    />
                  </div>
                );
              }}
            </ReorderItems>
          ) : shownAccounts.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noAccountsInMode")}</p>
          ) : (
            <div className="space-y-5">
              {accountGroups.map((group) => (
                <section
                  key={group.key}
                  data-testid={`account-group-${group.key}`}
                  className="space-y-2"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </h3>
                  <ul
                    className={
                      view === "grid"
                        ? "grid grid-cols-3 gap-2.5 sm:gap-3"
                        : "divide-y divide-border"
                    }
                  >
                    {group.items.map((a) => {
                      const checked = selectedIds.has(a.id);
                      const cardBg = a.color?.trim();
                      const cardFg = cardBg ? contrastTextColor(cardBg) : undefined;
                      const isDarkCard = cardFg === "#ffffff";
                      const coloredStyle = cardBg
                        ? { backgroundColor: cardBg, color: cardFg, borderColor: cardBg }
                        : undefined;
                      const darkContrastFix = isDarkCard
                        ? "[&_.text-loss]:text-rose-200 [&_.text-gain]:text-emerald-200"
                        : "";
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
                              style={coloredStyle}
                              className={
                                view === "grid"
                                  ? `flex h-full min-h-24 cursor-pointer flex-col justify-between gap-2 rounded-md border p-2.5 transition-colors sm:p-3 ${darkContrastFix} ${
                                      checked
                                        ? "border-primary bg-primary/5 ring-2 ring-primary/60"
                                        : cardBg
                                          ? "hover:opacity-95"
                                          : "border-border bg-paper hover:bg-muted"
                                    }`
                                  : `flex cursor-pointer items-center justify-between gap-3 rounded-md px-2 py-3 transition-colors ${darkContrastFix} ${
                                      checked
                                        ? "bg-primary/5 ring-1 ring-primary/50"
                                        : cardBg
                                          ? "hover:opacity-95"
                                          : "hover:bg-muted"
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
                                  className={`mt-0.5 size-4 shrink-0 ${cardBg ? "text-current" : "text-primary"}`}
                                />
                                <span
                                  className={`${accountNameClass} ${cardBg ? "" : "text-foreground"}`}
                                >
                                  {a.name}
                                </span>
                              </div>
                              <Amount
                                value={accountBalance(data, a.id)}
                                className={
                                  view === "grid"
                                    ? "mt-auto block text-xs font-bold"
                                    : "shrink-0 text-xs font-bold sm:text-sm"
                                }
                              />
                            </div>
                          ) : (
                            <Link
                              to="/accounts/$accountId"
                              params={{ accountId: a.id }}
                              style={coloredStyle}
                              className={
                                view === "grid"
                                  ? `flex h-full min-h-24 flex-col justify-between gap-2 rounded-md border p-2.5 transition-opacity sm:p-3 ${darkContrastFix} ${
                                      cardBg
                                        ? "hover:opacity-95"
                                        : "border-border bg-paper hover:bg-muted"
                                    }`
                                  : `flex items-center justify-between gap-3 rounded-md px-2 py-3 transition-opacity ${darkContrastFix} ${
                                      cardBg ? "my-1 hover:opacity-95" : "hover:bg-muted"
                                    }`
                              }
                            >
                              <div className="flex min-w-0 items-start gap-1.5">
                                <AccountIcon
                                  icon={a.icon}
                                  type={a.type}
                                  className={`mt-0.5 size-4 shrink-0 ${cardBg ? "text-current" : "text-primary"}`}
                                />
                                <span
                                  className={`${accountNameClass} ${cardBg ? "" : "text-foreground"}`}
                                >
                                  {a.name}
                                </span>
                              </div>
                              <Amount
                                value={accountBalance(data, a.id)}
                                className={
                                  view === "grid"
                                    ? "mt-auto block text-xs font-bold"
                                    : "shrink-0 text-xs font-bold sm:text-sm"
                                }
                              />
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </Panel>
        <Dialog open={addOpen || !!editId} onOpenChange={(open) => !open && clear()}>
          <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>{editId ? t("editAccount") : t("newAccount")}</DialogTitle>
            </DialogHeader>
            {accountForm}
          </DialogContent>
        </Dialog>
      </div>
      <Panel className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t("lentBorrowTitle")}</h2>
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
          <p className="text-sm text-muted-foreground">{t("noPersonAccountsYet")}</p>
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
                      {p.transactionCount === 1
                        ? tf("txCountOne", { n: p.transactionCount })
                        : tf("txCountLabel", { n: p.transactionCount })}
                      {p.lentTotal > 0 && (
                        <>
                          {" "}
                          · {formatLang("lent", "ਉਧਾਰ ਦਿੱਤਾ", lang)}{" "}
                          <span className="num">{money(p.lentTotal)}</span> ·{" "}
                          {formatLang("collected", "ਵਸੂਲਿਆ", lang)}{" "}
                          <span className="num">{money(p.collectedTotal)}</span>
                        </>
                      )}
                      {p.borrowedTotal > 0 && (
                        <>
                          {" "}
                          · {formatLang("borrowed", "ਉਧਾਰ ਲਿਆ", lang)}{" "}
                          <span className="num">{money(p.borrowedTotal)}</span> ·{" "}
                          {formatLang("paid back", "ਵਾਪਸ ਕੀਤਾ", lang)}{" "}
                          <span className="num">{money(p.paidBackTotal)}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <div className="text-right">
                    {p.netBalance === 0 && p.transactionCount > 0 ? (
                      <span className="text-sm font-medium text-gain">{t("settledWord")}</span>
                    ) : (
                      <Amount value={p.netBalance} className="font-bold" />
                    )}
                  </div>
                </Link>
                <div className="flex items-center gap-1">
                  {p.transactionCount > 0 && (
                    <>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs"
                        aria-label={`Export PDF for ${p.name}`}
                        onClick={() => void downloadPersonLedgerPdf(data, p)}
                      >
                        <FileText className="size-3.5" />
                        <span className="hidden sm:inline">{t("exportPdfBtn")}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-xs"
                        aria-label={`Export Excel for ${p.name}`}
                        onClick={() => void exportPersonLedgerExcel(data, p)}
                      >
                        <FileSpreadsheet className="size-3.5" />
                        <span className="hidden sm:inline">{t("exportExcelBtn")}</span>
                      </Button>
                    </>
                  )}
                  {p.personId && p.transactionCount === 0 && p.payables.length === 0 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete person account ${p.name}`}
                      onClick={async () => {
                        if (
                          !(await ask({
                            title: tf("deleteNamedTitle", { name: p.name }),
                            description: formatLang(
                              "This person has no transactions.",
                              "ਇਸ ਵਿਅਕਤੀ ਦਾ ਕੋਈ ਲੈਣ-ਦੇਣ ਨਹੀਂ ਹੈ।",
                              lang,
                            ),
                          }))
                        )
                          return;
                        update((d) => ({
                          ...d,
                          personAccounts: d.personAccounts.filter((x) => x.id !== p.personId),
                        }));
                        toast(formatLang("Person account removed", "ਵਿਅਕਤੀ ਖਾਤਾ ਹਟਾਇਆ ਗਿਆ", lang));
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <BorrowDialog open={borrowing} onOpenChange={setBorrowing} />
      <PinVerifyDialog
        open={pinOpen}
        onOpenChange={setPinOpen}
        title={t("verifyPinDeleteAccounts")}
        description={accDeleteDesc}
        onVerified={() => {
          const deletedCount = accPreview.eligible.length;
          const skippedCount = accPreview.blocked.length;
          update((d) => bulkDeleteAccounts(d, activeSelectedIds).data);
          setSelectedIds(new Set());
          setSelecting(false);
          toast(
            skippedCount > 0
              ? formatLang(
                  `Moved ${deletedCount} to Trashbin (${skippedCount} with transactions skipped)`,
                  `${deletedCount} ਰੱਦੀ ਵਿੱਚ ਭੇਜੇ ਗਏ (ਲੈਣ-ਦੇਣ ਵਾਲੇ ${skippedCount} ਛੱਡੇ ਗਏ)`,
                  lang,
                )
              : formatLang(
                  `Moved ${deletedCount} ${deletedCount === 1 ? "account" : "accounts"} to Trashbin`,
                  `${deletedCount} ਖਾਤੇ ਰੱਦੀ ਵਿੱਚ ਭੇਜੇ ਗਏ`,
                  lang,
                ),
          );
        }}
      />
    </>
  );
}
