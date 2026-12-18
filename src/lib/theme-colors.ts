import type { AppSettings } from "@/lib/finance";

export const DEFAULT_THEME_COLOR = "#065f46";
export const THEME_STORAGE_KEY = "ledgerly:ui:theme:v1";
const THEME_CHANGE_EVENT = "ledgerly:theme-change";

export interface ThemePreset {
  id: string;
  color: string;
  labelKey:
    | "themeEmeraldGreen"
    | "themeCharcoalBlack"
    | "themeDeepNavy"
    | "themeRoyalPurple"
    | "themeSlateGray"
    | "themeCrimson";
}

export const THEME_PRESETS: readonly ThemePreset[] = [
  { id: "emerald", color: "#065f46", labelKey: "themeEmeraldGreen" },
  { id: "charcoal", color: "#18181b", labelKey: "themeCharcoalBlack" },
  { id: "navy", color: "#1e3a8a", labelKey: "themeDeepNavy" },
  { id: "purple", color: "#581c87", labelKey: "themeRoyalPurple" },
  { id: "slate", color: "#334155", labelKey: "themeSlateGray" },
  { id: "crimson", color: "#991b1b", labelKey: "themeCrimson" },
] as const;

export interface ThemePreference {
  primaryColor: string;
  separate: boolean;
  dashboardCardColor: string;
  selectedTabColor: string;
}

export interface ThemeSurfaceTokens {
  color: string;
  isLight: boolean;
  fg: "#09090b" | "#ffffff";
  mutedFg: string;
  border: string;
  divider: string;
  gradient: string;
  sheen: string;
  topHighlight: string;
}

export function normalizeHexColor(
  input: string | undefined | null,
  fallback = DEFAULT_THEME_COLOR,
): string {
  const raw = (input ?? "").trim();
  const hex = raw.startsWith("#") ? raw.slice(1) : raw;
  if (/^[0-9a-fA-F]{6}$/.test(hex)) return `#${hex.toLowerCase()}`;
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    const expanded = hex
      .split("")
      .map((c) => c + c)
      .join("");
    return `#${expanded.toLowerCase()}`;
  }
  const fb = fallback.startsWith("#") ? fallback.slice(1) : fallback;
  return /^[0-9a-fA-F]{6}$/.test(fb) ? `#${fb.toLowerCase()}` : DEFAULT_THEME_COLOR;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = normalizeHexColor(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Automatically determines whether a chosen color requires dark foreground text (#09090b)
 * or white foreground text (#ffffff) to remain crisp and legible.
 */
export function isLightThemeColor(hex: string): boolean {
  return relativeLuminance(hex) > 0.28;
}

export function getThemeSurfaceTokens(hex: string): ThemeSurfaceTokens {
  const color = normalizeHexColor(hex);
  const isLight = isLightThemeColor(color);
  if (isLight) {
    return {
      color,
      isLight: true,
      fg: "#09090b",
      mutedFg: "rgba(9, 9, 11, 0.74)",
      border: "rgba(9, 9, 11, 0.24)",
      divider: "rgba(9, 9, 11, 0.16)",
      gradient:
        "linear-gradient(135deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0) 60%, rgba(9, 9, 11, 0.06) 100%)",
      sheen: "rgba(255, 255, 255, 0.24)",
      topHighlight: "rgba(9, 9, 11, 0.14)",
    };
  }
  return {
    color,
    isLight: false,
    fg: "#ffffff",
    mutedFg: "rgba(255, 255, 255, 0.84)",
    border: "rgba(255, 255, 255, 0.26)",
    divider: "rgba(255, 255, 255, 0.18)",
    gradient:
      "linear-gradient(135deg, rgba(0, 0, 0, 0.24) 0%, rgba(0, 0, 0, 0) 55%, rgba(255, 255, 255, 0.08) 100%)",
    sheen: "rgba(255, 255, 255, 0.14)",
    topHighlight: "rgba(255, 255, 255, 0.42)",
  };
}

export const DEFAULT_THEME_PREFERENCE: ThemePreference = {
  primaryColor: DEFAULT_THEME_COLOR,
  separate: false,
  dashboardCardColor: DEFAULT_THEME_COLOR,
  selectedTabColor: DEFAULT_THEME_COLOR,
};

export function normalizeThemePreference(raw?: Partial<ThemePreference> | null): ThemePreference {
  const primary = normalizeHexColor(raw?.primaryColor, DEFAULT_THEME_COLOR);
  const separate = raw?.separate === true;
  const dash = separate ? normalizeHexColor(raw?.dashboardCardColor, primary) : primary;
  const tab = separate ? normalizeHexColor(raw?.selectedTabColor, primary) : primary;
  return {
    primaryColor: primary,
    separate,
    dashboardCardColor: dash,
    selectedTabColor: tab,
  };
}

export function readStoredTheme(): ThemePreference {
  if (typeof window === "undefined") return DEFAULT_THEME_PREFERENCE;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_PREFERENCE;
    const parsed = JSON.parse(raw) as Partial<ThemePreference>;
    return normalizeThemePreference(parsed);
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

export function writeStoredTheme(pref: ThemePreference): ThemePreference {
  const normalized = normalizeThemePreference(pref);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage errors in restricted environments.
    }
    window.dispatchEvent(
      new CustomEvent<ThemePreference>(THEME_CHANGE_EVENT, { detail: normalized }),
    );
  }
  return normalized;
}

export function resolveThemeFromSettings(settings?: Partial<AppSettings>): ThemePreference {
  if (
    settings &&
    (settings.themeColor !== undefined ||
      settings.themeSeparate !== undefined ||
      settings.dashboardCardColor !== undefined ||
      settings.selectedTabColor !== undefined)
  ) {
    return normalizeThemePreference({
      primaryColor: settings.themeColor ?? DEFAULT_THEME_COLOR,
      separate: settings.themeSeparate ?? false,
      ...(settings.dashboardCardColor !== undefined
        ? { dashboardCardColor: settings.dashboardCardColor }
        : {}),
      ...(settings.selectedTabColor !== undefined
        ? { selectedTabColor: settings.selectedTabColor }
        : {}),
    });
  }
  return readStoredTheme();
}

export function applyThemeCssVars(
  pref: ThemePreference,
  root: HTMLElement | null = typeof document !== "undefined" ? document.documentElement : null,
): { dashboard: ThemeSurfaceTokens; tab: ThemeSurfaceTokens } {
  const normalized = normalizeThemePreference(pref);
  const dashboard = getThemeSurfaceTokens(normalized.dashboardCardColor);
  const tab = getThemeSurfaceTokens(normalized.selectedTabColor);

  if (root) {
    const s = root.style;
    s.setProperty("--primary-theme-color", normalized.primaryColor);
    s.setProperty("--dashboard-card-bg", dashboard.color);
    s.setProperty("--dashboard-card-gradient", dashboard.gradient);
    s.setProperty("--dashboard-card-fg", dashboard.fg);
    s.setProperty("--dashboard-card-muted", dashboard.mutedFg);
    s.setProperty("--dashboard-card-border", dashboard.border);
    s.setProperty("--dashboard-card-divider", dashboard.divider);
    s.setProperty("--dashboard-card-sheen", dashboard.sheen);
    s.setProperty("--dashboard-card-highlight", dashboard.topHighlight);
    s.setProperty("--selected-tab-bg", tab.color);
    s.setProperty("--selected-tab-gradient", tab.gradient);
    s.setProperty("--selected-tab-fg", tab.fg);
    s.setProperty("--selected-tab-border", tab.border);
    root.dataset["themeContrastDashboard"] = dashboard.isLight ? "light" : "dark";
    root.dataset["themeContrastTab"] = tab.isLight ? "light" : "dark";
  }

  return { dashboard, tab };
}

export function themeEventName(): string {
  return THEME_CHANGE_EVENT;
}
