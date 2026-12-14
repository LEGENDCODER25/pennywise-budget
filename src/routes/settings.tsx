import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  FileUp,
  FolderOpen,
  Lock,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { InlineRename } from "@/components/finance/InlineRename";
import { NativeSelect } from "@/components/finance/NativeSelect";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import { clearBackupFolderHandle, pickBackupFolder, supportsFolderPicker } from "@/lib/auto-backup";
import { exportExcel } from "@/lib/excel";
import { downloadFullReportBundle } from "@/lib/pdf";
import {
  applyDefaultSetup,
  buildBackupPayload,
  CURRENCIES,
  currencyInfo,
  effectiveSetupMode,
  hashPin,
  importCsv,
  importGenericJson,
  isBackupLike,
  isPin,
  KIND_LABEL,
  mergeBackup,
  money,
  moveToTrash,
  normalizeData,
  visibleAccounts,
  type AutoBackupFrequency,
  type CurrencyCode,
  type Language,
  type SetupMode,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Ledgerly" },
      {
        name: "description",
        content: "Language, security, backup and restore all your Ledgerly data.",
      },
      { property: "og:title", content: "Settings — Ledgerly" },
      {
        property: "og:description",
        content: "Language, security, backup and restore all your Ledgerly data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});

const LANG_OPTIONS: { value: Language; label: string }[] = [
  { value: "en", label: "English only" },
  { value: "pa", label: "ਪੰਜਾਬੀ only (Punjabi)" },
  { value: "both", label: "English & ਪੰਜਾਬੀ (Side-by-side)" },
];

function Settings() {
  const { data, restore, update } = useFinance();
  const { t, lang } = useT();
  const ask = useConfirm();
  const [purpose, setPurpose] = useState("");
  const shownAccounts = visibleAccounts(data);
  const [fallbackAccountId, setFallbackAccountId] = useState(shownAccounts[0]?.id ?? "");
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const [canPickFolder, setCanPickFolder] = useState(false);

  useEffect(() => {
    setCanPickFolder(supportsFolderPicker());
  }, []);

  const autoBackup = data.settings.autoBackup ?? {
    enabled: false,
    frequency: "daily" as AutoBackupFrequency,
  };

  const updateAutoBackup = (patch: Partial<typeof autoBackup>) =>
    update((d) => ({
      ...d,
      settings: {
        ...d.settings,
        autoBackup: {
          enabled: d.settings.autoBackup?.enabled ?? false,
          frequency: d.settings.autoBackup?.frequency ?? "daily",
          ...(d.settings.autoBackup?.lastBackupAt
            ? { lastBackupAt: d.settings.autoBackup.lastBackupAt }
            : {}),
          ...(d.settings.autoBackup?.folderName
            ? { folderName: d.settings.autoBackup.folderName }
            : {}),
          ...patch,
        },
      },
    }));

  const chooseFolder = async () => {
    try {
      const res = await pickBackupFolder();
      if (res) {
        updateAutoBackup({ folderName: res.name });
        toast.success(`Auto-backup folder set to "${res.name}"`);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error(
        "Folder selection isn't allowed in this browser or frame. Backups will download automatically instead.",
      );
    }
  };

  const clearFolder = async () => {
    await clearBackupFolderHandle();
    update((d) => {
      const current = d.settings.autoBackup ?? { enabled: false, frequency: "daily" as const };
      const { folderName: _removed, ...rest } = current;
      return {
        ...d,
        settings: { ...d.settings, autoBackup: rest },
      };
    });
    toast("Switched auto-backup destination to browser downloads");
  };

  const addPurpose = () => {
    const p = purpose.trim();
    if (!p) return;
    if (data.purposes.some((x) => x.toLowerCase() === p.toLowerCase())) {
      toast.error("That purpose already exists.");
      return;
    }
    update((d) => ({ ...d, purposes: [...d.purposes, p] }));
    setPurpose("");
  };

  const backup = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const body = buildBackupPayload(data);
    const url = URL.createObjectURL(new Blob([body], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgerly-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const onRestoreFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const parsed: unknown = JSON.parse(await f.text());
      if (!isBackupLike(parsed)) throw new Error("bad");
      const { app: _a, exportedAt: _e, ...rest } = parsed as Record<string, unknown>;
      if (
        !(await ask({
          title: "Replace everything in this browser with this backup?",
          action: "Restore",
        }))
      )
        return;
      restore(normalizeData(rest));
      toast.success("Backup restored.");
    } catch {
      toast.error("That file isn't a Ledgerly backup.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onImportOtherApp = async (f: File | undefined) => {
    if (!f) return;
    try {
      const text = await f.text();
      const targetAcc = fallbackAccountId || shownAccounts[0]?.id || data.accounts[0]?.id || "";
      if (
        f.name.toLowerCase().endsWith(".json") ||
        text.trim().startsWith("{") ||
        text.trim().startsWith("[")
      ) {
        const parsed: unknown = JSON.parse(text);
        if (isBackupLike(parsed)) {
          const { app: _a, exportedAt: _e, ...rest } = parsed as Record<string, unknown>;
          const normalized = normalizeData(rest);
          update((d) => mergeBackup(d, normalized));
          toast.success("Merged Ledgerly backup into your existing books.");
        } else {
          const res = importGenericJson(data, parsed, targetAcc);
          update(() => res.data);
          toast.success(
            `Imported ${res.added} transaction${res.added === 1 ? "" : "s"}${res.skipped ? ` (${res.skipped} skipped)` : ""}.`,
          );
        }
      } else {
        const res = importCsv(data, text, targetAcc);
        update(() => res.data);
        toast.success(
          `Imported ${res.added} transaction${res.added === 1 ? "" : "s"}${res.skipped ? ` (${res.skipped} skipped)` : ""}.`,
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not import that file.");
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };

  const savePin = async () => {
    if (!isPin(newPin)) {
      toast.error("Enter a 4-digit PIN.");
      return;
    }
    if (data.settings.pinHash) {
      const check = await hashPin(oldPin);
      if (check !== data.settings.pinHash) {
        toast.error("Current PIN is incorrect.");
        return;
      }
    }
    const hashed = await hashPin(newPin);
    update((d) => ({ ...d, settings: { ...d.settings, pinHash: hashed } }));
    setOldPin("");
    setNewPin("");
    toast.success("Trashbin PIN updated.");
  };

  const currentCurrency = currencyInfo(data.settings.currency);

  return (
    <>
      <PageTitle title={t("settingsTitle")} sub={t("settingsSub")} />

      <Panel title="Default currency" className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">
          Set your primary currency for the entire app. Switching currency updates symbols and
          number formatting everywhere without changing your existing numeric amounts.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-full max-w-xs space-y-1.5">
            <Label htmlFor="settings-currency">Primary currency</Label>
            <NativeSelect
              id="settings-currency"
              aria-label="Default currency"
              value={currentCurrency.code}
              onChange={(e) => {
                const next = e.target.value as CurrencyCode;
                const info = currencyInfo(next);
                update((d) => ({
                  ...d,
                  settings: { ...d.settings, currency: info.code },
                }));
                toast.success(`Default currency set to ${info.code} (${info.symbol})`);
              }}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) — {c.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="rounded-lg border border-border bg-muted/30 px-3.5 py-2 text-sm">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Format preview
            </p>
            <p className="num mt-0.5 font-semibold" data-testid="currency-preview">
              {money(123456.78, currentCurrency.code)}
            </p>
          </div>
        </div>
      </Panel>

      <Panel title="Setup: Default vs. Custom accounts & categories" className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">
          Choose whether to show Default Only (pre-loaded accounts, categories, and subcategories),
          Custom Only (user-created items only), or Both together. All items remain fully editable,
          renamable, and deletable.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Accounts and categories preset mode"
            className="grid w-full max-w-md grid-cols-3 gap-1 rounded-md bg-muted p-1"
          >
            {(
              [
                { value: "default", label: "Default Only" },
                { value: "custom", label: "Custom Only" },
                { value: "both", label: "Both" },
              ] as { value: SetupMode; label: string }[]
            ).map((opt) => {
              const active = effectiveSetupMode(data) === opt.value;
              return (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "ghost"}
                  aria-pressed={active}
                  onClick={() => {
                    if (opt.value === "custom") {
                      update((d) => ({
                        ...d,
                        settings: { ...d.settings, setupMode: "custom" },
                      }));
                      toast("Showing Custom Only accounts and categories");
                    } else {
                      const nextMode = opt.value;
                      update((d) => applyDefaultSetup(d, nextMode));
                      toast.success(
                        nextMode === "default"
                          ? "Showing Default Only accounts and categories"
                          : "Showing Both Default and Custom accounts and categories",
                      );
                    }
                  }}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
          {(effectiveSetupMode(data) === "default" || effectiveSetupMode(data) === "both") && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const mode = effectiveSetupMode(data) === "both" ? "both" : "default";
                update((d) => applyDefaultSetup(d, mode));
                toast.success("Missing default accounts and categories populated");
              }}
            >
              Populate missing defaults
            </Button>
          )}
        </div>
      </Panel>

      <Panel title="Default account & category view" className="mb-6">
        <div className="flex items-center gap-3">
          <Label htmlFor="default-grid">List</Label>
          <Switch
            id="default-grid"
            aria-label="Default grid view"
            checked={(data.settings.defaultView ?? "grid") === "grid"}
            onCheckedChange={(grid) =>
              update((d) => ({
                ...d,
                settings: { ...d.settings, defaultView: grid ? "grid" : "list" },
              }))
            }
          />
          <span className="text-sm">Grid</span>
        </div>
      </Panel>
      <Panel title={t("languageTitle")} className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">{t("languageDesc")}</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {LANG_OPTIONS.map((opt) => (
            <Button
              key={opt.value}
              type="button"
              variant={lang === opt.value ? "default" : "outline"}
              aria-pressed={lang === opt.value}
              onClick={() =>
                update((d) => ({ ...d, settings: { ...d.settings, language: opt.value } }))
              }
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </Panel>

      <Panel title={t("trashTitle")} className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-sm text-muted-foreground">
            {t("trashSub")} ({data.trash.length} item{data.trash.length === 1 ? "" : "s"} in trash)
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/trash">
              <Lock className="size-4" /> Open Trashbin
            </Link>
          </Button>
        </div>
        <form
          className="grid gap-3 sm:grid-cols-3 sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void savePin();
          }}
        >
          {data.settings.pinHash && (
            <div className="space-y-1.5">
              <FieldLabel htmlFor="settings-old-pin" required>
                Current 4-digit PIN
              </FieldLabel>
              <Input
                id="settings-old-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                className="num"
                value={oldPin}
                onChange={(e) => setOldPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                placeholder="••••"
              />
            </div>
          )}
          <div className="space-y-1.5">
            <FieldLabel htmlFor="settings-new-pin" required>
              {data.settings.pinHash ? "New 4-digit PIN" : "Set 4-digit PIN"}
            </FieldLabel>
            <Input
              id="settings-new-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              className="num"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="••••"
            />
          </div>
          <div>
            <Button type="submit" variant="outline" disabled={!isPin(newPin)}>
              {data.settings.pinHash ? "Change PIN" : "Set PIN"}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title="Purpose options" className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">
          These appear in the Purpose dropdown on every transaction.
        </p>
        <ul className="mb-3 flex flex-wrap gap-1.5">
          {data.purposes.map((p) => (
            <li
              key={p}
              className="flex items-center gap-1 rounded-full bg-secondary py-0.5 pl-3 pr-1 text-sm"
            >
              <InlineRename
                value={p}
                ariaLabel={`Rename purpose ${p}`}
                onRename={(next) => {
                  if (
                    data.purposes.some((x) => x !== p && x.toLowerCase() === next.toLowerCase())
                  ) {
                    toast.error("That purpose already exists.");
                    return;
                  }
                  update((d) => ({
                    ...d,
                    purposes: d.purposes.map((x) => (x === p ? next : x)),
                    transactions: d.transactions.map((tx) =>
                      tx.purpose === p ? { ...tx, purpose: next } : tx,
                    ),
                    recurring: d.recurring.map((r) =>
                      r.template.purpose === p
                        ? { ...r, template: { ...r.template, purpose: next } }
                        : r,
                    ),
                  }));
                }}
              />
              <button
                aria-label={`Remove ${p}`}
                className="rounded-full p-0.5 hover:bg-muted"
                onClick={async () => {
                  if (
                    !(await ask({
                      title: `Remove "${p}"?`,
                      description:
                        "It will stay in the Trashbin for 15 days. Transactions already using it keep their purpose.",
                      action: "Remove",
                    }))
                  )
                    return;
                  update((d) => moveToTrash(d, "purpose", p));
                  toast("Purpose moved to Trashbin");
                }}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
          {data.purposes.length === 0 && (
            <li className="text-xs text-muted-foreground">No options yet</li>
          )}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addPurpose();
          }}
        >
          <Input
            aria-label="New purpose"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Add a purpose, e.g. Travel"
            className="h-9"
          />
          <Button type="submit" variant="outline" disabled={!purpose.trim()}>
            {t("add")}
          </Button>
        </form>
      </Panel>

      <Panel title="Recurring payments" className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">
          Created when you pick "Repeat" on a new transaction. Due entries are added automatically
          each time you open the app.
        </p>
        {data.recurring.length === 0 ? (
          <p className="text-xs text-muted-foreground">No recurring payments yet</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.recurring.map((r) => (
              <li
                key={r.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.template.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {KIND_LABEL[r.template.kind]} ·{" "}
                    <span className="num">{money(r.template.amount)}</span> ·{" "}
                    {r.frequency === "weekly" ? "every week" : "every month"} · next{" "}
                    <span className="num">{r.nextDate}</span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Stop ${r.template.description}`}
                  onClick={async () => {
                    if (
                      !(await ask({
                        title: `Stop "${r.template.description}"?`,
                        description:
                          "It will stay in the Trashbin for 15 days. Entries already created stay in your books.",
                        action: "Stop",
                      }))
                    )
                      return;
                    update((d) => moveToTrash(d, "recurring", r.id));
                    toast("Recurring payment moved to Trashbin");
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={t("backupRestore")}>
        <p className="mb-4 text-sm text-muted-foreground">
          The backup includes accounts, categories, sub-categories, tags, transactions, debts and
          loans, money lent and borrowed, budgets, recurring payments, trash, settings, and stock
          items.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={backup}>
            <Download className="size-4" /> Download Full Backup (.json)
          </Button>
          <Button variant="outline" onClick={() => void exportExcel(data)}>
            <FileSpreadsheet className="size-4" /> {t("exportExcel")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void downloadFullReportBundle(data)}
          >
            <Download className="size-4" /> Download Full Report (PDF &amp; Excel)
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> Restore From Backup (.json)
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            data-testid="restore-input"
            onChange={(e) => void onRestoreFile(e.target.files?.[0])}
          />
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold">Auto-Backup</h3>
              <p className="text-xs text-muted-foreground">
                Automatically save a full JSON backup on a schedule or whenever your books change.
              </p>
            </div>
            <Switch
              id="auto-backup-toggle"
              aria-label="Enable Auto-Backup"
              checked={autoBackup.enabled}
              onCheckedChange={(enabled) => updateAutoBackup({ enabled })}
            />
          </div>
          {autoBackup.enabled && (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="auto-backup-freq">Frequency</Label>
                <NativeSelect
                  id="auto-backup-freq"
                  value={autoBackup.frequency}
                  onChange={(e) =>
                    updateAutoBackup({ frequency: e.target.value as AutoBackupFrequency })
                  }
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="on_change">On Change</option>
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label>Save destination</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {canPickFolder ? (
                    <>
                      <Button type="button" variant="outline" size="sm" onClick={chooseFolder}>
                        <FolderOpen className="size-4" />{" "}
                        {autoBackup.folderName
                          ? `Folder: ${autoBackup.folderName}`
                          : "Choose folder"}
                      </Button>
                      {autoBackup.folderName && (
                        <Button type="button" variant="ghost" size="sm" onClick={clearFolder}>
                          Use Downloads
                        </Button>
                      )}
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">Browser Downloads (.json)</span>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-2">
                {autoBackup.lastBackupAt
                  ? `Last auto-backup: ${new Date(autoBackup.lastBackupAt).toLocaleString()}`
                  : "No auto-backup recorded yet."}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <h3 className="text-base font-semibold">{t("importOtherApp")}</h3>
          <p className="mt-1 mb-3 text-xs text-muted-foreground">
            Import a CSV (with Date, Description, Amount columns; optional Category, Subcategory,
            Account, Notes) or a JSON file from another budgeting app without wiping your current
            books.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full max-w-xs space-y-1.5">
              <Label htmlFor="import-fallback-acc">Default account (when file omits Account)</Label>
              <NativeSelect
                id="import-fallback-acc"
                value={
                  shownAccounts.some((a) => a.id === fallbackAccountId)
                    ? fallbackAccountId
                    : (shownAccounts[0]?.id ?? "")
                }
                onChange={(e) => setFallbackAccountId(e.target.value)}
              >
                {shownAccounts.length === 0 ? (
                  <option value="">Account column required</option>
                ) : (
                  shownAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))
                )}
              </NativeSelect>
            </div>
            <Button variant="outline" onClick={() => importRef.current?.click()}>
              <FileUp className="size-4" /> Import CSV / JSON
            </Button>
            <input
              ref={importRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              data-testid="import-other-input"
              onChange={(e) => void onImportOtherApp(e.target.files?.[0])}
            />
          </div>
        </div>
      </Panel>
    </>
  );
}
