import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  Download,
  FileSpreadsheet,
  FileUp,
  FolderOpen,
  Home,
  Lock,
  Palette,
  RotateCcw,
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
import {
  applyThemeCssVars,
  DEFAULT_THEME_PREFERENCE,
  getThemeSurfaceTokens,
  isLightThemeColor,
  normalizeHexColor,
  resolveThemeFromSettings,
  THEME_PRESETS,
  writeStoredTheme,
  type ThemePreference,
} from "@/lib/theme-colors";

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
  const { t, tf, lang, kindLabel } = useT();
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
        toast.success(tf("autoBackupFolderSetToast", { name: res.name }));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      toast.error(t("autoBackupFolderNotAllowedErr"));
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
    toast(t("autoBackupSwitchedDownloadsToast"));
  };

  const addPurpose = () => {
    const p = purpose.trim();
    if (!p) return;
    if (data.purposes.some((x) => x.toLowerCase() === p.toLowerCase())) {
      toast.error(t("purposeExistsErr"));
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
          title: t("restoreConfirmTitle"),
          action: t("restore"),
        }))
      )
        return;
      restore(normalizeData(rest));
      toast.success(t("backupRestoredToast"));
    } catch {
      toast.error(t("badBackupErr"));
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
          toast.success(t("mergedBackupToast"));
        } else {
          const res = importGenericJson(data, parsed, targetAcc);
          update(() => res.data);
          toast.success(
            res.skipped
              ? tf("importedTxSkippedToast", { added: res.added, skipped: res.skipped })
              : tf("importedTxToast", { added: res.added }),
          );
        }
      } else {
        const res = importCsv(data, text, targetAcc);
        update(() => res.data);
        toast.success(
          res.skipped
            ? tf("importedTxSkippedToast", { added: res.added, skipped: res.skipped })
            : tf("importedTxToast", { added: res.added }),
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("couldNotImportErr"));
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };

  const savePin = async () => {
    if (!isPin(newPin)) {
      toast.error(t("pinInvalidEnter"));
      return;
    }
    if (data.settings.pinHash) {
      const check = await hashPin(oldPin);
      if (check !== data.settings.pinHash) {
        toast.error(t("currentPinIncorrectErr"));
        return;
      }
    }
    const hashed = await hashPin(newPin);
    update((d) => ({ ...d, settings: { ...d.settings, pinHash: hashed } }));
    setOldPin("");
    setNewPin("");
    toast.success(t("trashPinUpdatedToast"));
  };

  const currentCurrency = currencyInfo(data.settings.currency);
  const currentTheme = resolveThemeFromSettings(data.settings);

  const commitTheme = (next: ThemePreference) => {
    const saved = writeStoredTheme(next);
    applyThemeCssVars(saved);
    update((d) => ({
      ...d,
      settings: {
        ...d.settings,
        themeColor: saved.primaryColor,
        themeSeparate: saved.separate,
        dashboardCardColor: saved.dashboardCardColor,
        selectedTabColor: saved.selectedTabColor,
      },
    }));
  };

  const resetTheme = () => {
    writeStoredTheme(DEFAULT_THEME_PREFERENCE);
    applyThemeCssVars(DEFAULT_THEME_PREFERENCE);
    update((d) => {
      const {
        themeColor: _tc,
        themeSeparate: _ts,
        dashboardCardColor: _dc,
        selectedTabColor: _sc,
        ...rest
      } = d.settings;
      return { ...d, settings: rest };
    });
    toast.success(t("themeResetToast"));
  };

  const renderColorSelector = ({
    id,
    label,
    value,
    onChange,
  }: {
    id: string;
    label: string;
    value: string;
    onChange: (hex: string) => void;
  }) => {
    const normalized = normalizeHexColor(value);
    const lightContrast = isLightThemeColor(normalized);
    return (
      <div className="space-y-2.5 rounded-lg border border-border bg-muted/25 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor={id} className="text-sm font-semibold">
            {label}
          </Label>
          <span className="text-xs text-muted-foreground">
            {lightContrast ? t("themeAutoContrastDark") : t("themeAutoContrastLight")}
          </span>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
          {THEME_PRESETS.map((preset) => {
            const active = normalized === preset.color;
            const tokens = getThemeSurfaceTokens(preset.color);
            return (
              <button
                key={preset.id}
                type="button"
                aria-label={t(preset.labelKey)}
                aria-pressed={active}
                onClick={() => onChange(preset.color)}
                className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "border-foreground bg-card ring-2 ring-foreground/20"
                    : "border-border bg-card hover:bg-muted/60"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="flex size-4 shrink-0 items-center justify-center rounded-sm border border-black/20"
                  style={{ backgroundColor: preset.color, color: tokens.fg }}
                >
                  {active && <Check className="size-3 stroke-[3]" />}
                </span>
                <span>{t(preset.labelKey)}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <label
            htmlFor={id}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium hover:bg-muted/60"
          >
            <Palette className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span>{t("themeCustomPickerLabel")}</span>
            <input
              id={id}
              type="color"
              aria-label={`${label} — ${t("themeCustomPickerLabel")}`}
              value={normalized}
              onChange={(e) => onChange(normalizeHexColor(e.target.value))}
              className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent p-0"
            />
          </label>
          <span className="num rounded-md border border-border bg-card px-2 py-1 text-xs font-medium uppercase">
            {normalized}
          </span>
        </div>
      </div>
    );
  };

  return (
    <>
      <PageTitle title={t("settingsTitle")} sub={t("settingsSub")} />

      <Panel title={t("defaultCurrencyTitle")} className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">{t("defaultCurrencyDesc")}</p>
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-full max-w-xs space-y-1.5">
            <Label htmlFor="settings-currency">{t("primaryCurrencyLabel")}</Label>
            <NativeSelect
              id="settings-currency"
              aria-label={t("defaultCurrencyTitle")}
              value={currentCurrency.code}
              onChange={(e) => {
                const next = e.target.value as CurrencyCode;
                const info = currencyInfo(next);
                update((d) => ({
                  ...d,
                  settings: { ...d.settings, currency: info.code },
                }));
                toast.success(tf("currencyChangedToast", { code: info.code, symbol: info.symbol }));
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
              {t("formatPreviewLabel")}
            </p>
            <p className="num mt-0.5 font-semibold" data-testid="currency-preview">
              {money(123456.78, currentCurrency.code)}
            </p>
          </div>
        </div>
      </Panel>

      <Panel title={t("defaultAccountTitle")} className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">{t("defaultAccountDesc")}</p>
        <div className="w-full max-w-xs space-y-1.5">
          <Label htmlFor="settings-default-account">{t("primaryAccountLabel")}</Label>
          <NativeSelect
            id="settings-default-account"
            value={
              data.settings.defaultAccountId &&
              shownAccounts.some((a) => a.id === data.settings.defaultAccountId)
                ? data.settings.defaultAccountId
                : ""
            }
            onChange={(e) => {
              const nextId = e.target.value;
              const acc = shownAccounts.find((a) => a.id === nextId);
              update((d) => {
                const { defaultAccountId: _removed, ...restSettings } = d.settings;
                return {
                  ...d,
                  settings: nextId ? { ...restSettings, defaultAccountId: nextId } : restSettings,
                };
              });
              toast.success(
                tf("defaultAccountUpdatedToast", {
                  name: acc?.name ?? t("firstVisibleFallbackOpt"),
                }),
              );
            }}
          >
            <option value="">{t("firstVisibleFallbackOpt")}</option>
            {shownAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
        </div>
      </Panel>

      <Panel title={t("themeColorsTitle")} className="mb-6">
        <p className="mb-4 text-sm text-muted-foreground">{t("themeColorsDesc")}</p>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Switch
                id="settings-theme-separate"
                aria-label={t("themeCustomizeSeparately")}
                checked={currentTheme.separate}
                onCheckedChange={(separate) =>
                  commitTheme({
                    primaryColor: currentTheme.primaryColor,
                    separate,
                    dashboardCardColor: separate
                      ? currentTheme.dashboardCardColor
                      : currentTheme.primaryColor,
                    selectedTabColor: separate
                      ? currentTheme.selectedTabColor
                      : currentTheme.primaryColor,
                  })
                }
              />
              <Label htmlFor="settings-theme-separate" className="cursor-pointer text-sm">
                {t("themeCustomizeSeparately")}
              </Label>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={resetTheme}>
              <RotateCcw className="size-3.5" /> {t("themeResetDefaultBtn")}
            </Button>
          </div>

          {!currentTheme.separate ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">{t("themeLinkedHint")}</p>
              {renderColorSelector({
                id: "settings-primary-theme-color",
                label: t("themePrimaryColorLabel"),
                value: currentTheme.primaryColor,
                onChange: (hex) =>
                  commitTheme({
                    primaryColor: hex,
                    separate: false,
                    dashboardCardColor: hex,
                    selectedTabColor: hex,
                  }),
              })}
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {renderColorSelector({
                id: "settings-dashboard-card-color",
                label: t("themeDashboardBoxLabel"),
                value: currentTheme.dashboardCardColor,
                onChange: (hex) =>
                  commitTheme({
                    ...currentTheme,
                    separate: true,
                    dashboardCardColor: hex,
                  }),
              })}
              {renderColorSelector({
                id: "settings-selected-tab-color",
                label: t("themeSelectedTabLabel"),
                value: currentTheme.selectedTabColor,
                onChange: (hex) =>
                  commitTheme({
                    ...currentTheme,
                    separate: true,
                    selectedTabColor: hex,
                  }),
              })}
            </div>
          )}

          <div
            data-testid="theme-live-preview"
            className="space-y-2.5 rounded-lg border border-border bg-muted/20 p-3.5"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("themePreviewTitle")}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
              <div
                data-testid="theme-preview-dashboard"
                className="theme-dashboard-card rounded-lg border px-3.5 py-2.5 shadow-sm"
              >
                <p className="theme-dashboard-muted text-[10px] font-semibold uppercase tracking-widest">
                  {t("availableCash")}
                </p>
                <p className="num mt-0.5 text-lg font-bold">{money(12450, currentCurrency.code)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  data-testid="theme-preview-tab"
                  className="theme-selected-tab inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium shadow-sm"
                >
                  <Home className="size-4 shrink-0" aria-hidden="true" />
                  <span>{t("navDashboard")}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-muted-foreground">
                  <span>{t("navAccounts")}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </Panel>

      <Panel title={t("setupModeTitle")} className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">{t("setupModeDesc")}</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Accounts and categories preset mode"
            className="grid w-full max-w-lg grid-cols-1 gap-1 rounded-md bg-muted p-1 sm:grid-cols-3"
          >
            {(
              [
                { value: "default", label: t("defaultOnlyOpt") },
                { value: "custom", label: t("customOnlyOpt") },
                { value: "both", label: t("bothOpt") },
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
                      toast(t("showingCustomOnlyToast"));
                    } else {
                      const nextMode = opt.value;
                      update((d) => applyDefaultSetup(d, nextMode));
                      toast.success(
                        nextMode === "default"
                          ? t("showingDefaultOnlyToast")
                          : t("showingBothToast"),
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
                toast.success(t("populatedDefaultsToast"));
              }}
            >
              {t("populateDefaultsBtn")}
            </Button>
          )}
        </div>
      </Panel>

      <Panel title={t("defaultViewTitle")} className="mb-6">
        <div className="flex items-center gap-3">
          <Label htmlFor="default-grid">{t("listWord")}</Label>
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
          <span className="text-sm">{t("gridWord")}</span>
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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {t("trashSub")} (
            {data.trash.length === 1
              ? t("itemsInTrashOne")
              : tf("itemsInTrashCount", { n: data.trash.length })}
            )
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/trash">
              <Lock className="size-4" /> {t("openTrashbinBtn")}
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
                {t("currentPinLabel")}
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
              {data.settings.pinHash ? t("newPinLabel") : t("setPinLabel")}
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
              {data.settings.pinHash ? t("changePinBtn") : t("setPinBtn")}
            </Button>
          </div>
        </form>
      </Panel>

      <Panel title={t("purposeOptionsTitle")} className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">{t("purposeOptionsDesc")}</p>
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
                    toast.error(t("purposeExistsErr"));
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
                      title: tf("removePurposeTitle", { name: p }),
                      description: t("removePurposeDesc"),
                      action: t("remove"),
                    }))
                  )
                    return;
                  update((d) => moveToTrash(d, "purpose", p));
                  toast(t("purposeMovedTrashToast"));
                }}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
          {data.purposes.length === 0 && (
            <li className="text-xs text-muted-foreground">{t("noOptionsYet")}</li>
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
            placeholder={t("addPurposePlaceholder")}
            className="h-9"
          />
          <Button type="submit" variant="outline" disabled={!purpose.trim()}>
            {t("add")}
          </Button>
        </form>
      </Panel>

      <Panel title={t("recurringPaymentsTitle")} className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">{t("recurringPaymentsDesc")}</p>
        {data.recurring.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("noRecurringYet")}</p>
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
                    {kindLabel(r.template.kind, KIND_LABEL[r.template.kind])} ·{" "}
                    <span className="num">{money(r.template.amount)}</span> ·{" "}
                    {r.frequency === "weekly" ? t("everyWeekLower") : t("everyMonthLower")} ·{" "}
                    {t("nextWord")} <span className="num">{r.nextDate}</span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Stop ${r.template.description}`}
                  onClick={async () => {
                    if (
                      !(await ask({
                        title: tf("stopRecurringTitle", { name: r.template.description }),
                        description: t("stopRecurringDesc"),
                        action: t("stop"),
                      }))
                    )
                      return;
                    update((d) => moveToTrash(d, "recurring", r.id));
                    toast(t("recurringMovedTrashToast"));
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
        <p className="mb-4 text-sm text-muted-foreground">{t("backupDesc")}</p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={backup}>
            <Download className="size-4" /> {t("downloadFullBackupBtn")}
          </Button>
          <Button variant="outline" onClick={() => void exportExcel(data)}>
            <FileSpreadsheet className="size-4" /> {t("exportExcel")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void downloadFullReportBundle(data)}
          >
            <Download className="size-4" /> {t("downloadFullReportBundle")}
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> {t("restoreBackupBtn")}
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
              <h3 className="text-base font-semibold">{t("autoBackupTitle")}</h3>
              <p className="text-xs text-muted-foreground">{t("autoBackupDesc")}</p>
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
                <Label htmlFor="auto-backup-freq">{t("frequencyLabel")}</Label>
                <NativeSelect
                  id="auto-backup-freq"
                  value={autoBackup.frequency}
                  onChange={(e) =>
                    updateAutoBackup({ frequency: e.target.value as AutoBackupFrequency })
                  }
                >
                  <option value="daily">{t("freqDaily")}</option>
                  <option value="weekly">{t("freqWeekly")}</option>
                  <option value="on_change">{t("freqOnChange")}</option>
                </NativeSelect>
              </div>
              <div className="space-y-1.5">
                <Label>{t("saveDestinationLabel")}</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {canPickFolder ? (
                    <>
                      <Button type="button" variant="outline" size="sm" onClick={chooseFolder}>
                        <FolderOpen className="size-4" />{" "}
                        {autoBackup.folderName
                          ? tf("folderPrefix", { name: autoBackup.folderName })
                          : t("chooseFolderBtn")}
                      </Button>
                      {autoBackup.folderName && (
                        <Button type="button" variant="ghost" size="sm" onClick={clearFolder}>
                          {t("useDownloadsBtn")}
                        </Button>
                      )}
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {t("browserDownloadsJson")}
                    </span>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-2">
                {autoBackup.lastBackupAt
                  ? tf("lastAutoBackupLabel", {
                      date: new Date(autoBackup.lastBackupAt).toLocaleString(),
                    })
                  : t("noAutoBackupYet")}
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 border-t border-border pt-5">
          <h3 className="text-base font-semibold">{t("importOtherApp")}</h3>
          <p className="mt-1 mb-3 text-xs text-muted-foreground">{t("importOtherAppDesc")}</p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-full max-w-xs space-y-1.5">
              <Label htmlFor="import-fallback-acc">{t("fallbackAccountLabel")}</Label>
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
                  <option value="">{t("accountColRequired")}</option>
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
              <FileUp className="size-4" /> {t("importCsvJsonBtn")}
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
