import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { AppShell } from "@/components/finance/AppShell";
import { emptyData, setActiveCurrency, type FinanceData } from "@/lib/finance";
import { FinanceProvider } from "@/lib/finance-store";
import {
  applyThemeCssVars,
  DEFAULT_THEME_COLOR,
  getThemeSurfaceTokens,
  isLightThemeColor,
  THEME_PRESETS,
  THEME_STORAGE_KEY,
} from "@/lib/theme-colors";
import { Route as SettingsRoute } from "@/routes/settings";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    Link: ({
      to,
      children,
      activeProps: _activeProps,
      activeOptions: _activeOptions,
      ...rest
    }: {
      to?: string;
      children?: ReactNode;
      activeProps?: unknown;
      activeOptions?: unknown;
    }) => (
      <a href={to ?? "#"} {...rest}>
        {children}
      </a>
    ),
    useMatches: () => [],
    useNavigate: () => () => undefined,
  };
});

const SettingsPage = SettingsRoute.options.component as ComponentType;

function seedSettingsData(language: "en" | "pa" | "both" = "en"): FinanceData {
  return {
    ...emptyData(),
    settings: { ...emptyData().settings, language, currency: "USD" },
  };
}

describe("Customizable Theme Colors, Global Persistence & Auto Contrast", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("style");
    delete document.documentElement.dataset["themeContrastDashboard"];
    delete document.documentElement.dataset["themeContrastTab"];
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("computes crisp automatic foreground text & icon contrast for dark vs light colors", () => {
    for (const preset of THEME_PRESETS) {
      expect(isLightThemeColor(preset.color)).toBe(false);
      expect(getThemeSurfaceTokens(preset.color).fg).toBe("#ffffff");
    }
    expect(isLightThemeColor("#fde047")).toBe(true);
    expect(getThemeSurfaceTokens("#fde047").fg).toBe("#09090b");
    expect(isLightThemeColor("#e2e8f0")).toBe(true);
    expect(getThemeSurfaceTokens("#e2e8f0").fg).toBe("#09090b");
    expect(isLightThemeColor("#38bdf8")).toBe(true);
    expect(getThemeSurfaceTokens("#38bdf8").fg).toBe("#09090b");
  });

  it("renders all preset swatches and custom color picker, applies CSS vars live, and persists linked colors in localStorage", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedSettingsData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AppShell>
            <SettingsPage />
          </AppShell>
        </ConfirmProvider>
      </FinanceProvider>,
    );

    expect(await screen.findByText(/Theme & Colors/i)).toBeInTheDocument();

    // All 6 preset swatches exist
    expect(screen.getByRole("button", { name: "Emerald Green" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Charcoal Black" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Deep Navy" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Royal Purple" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Slate Gray" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crimson" })).toBeInTheDocument();

    // Clicking Deep Navy updates CSS variables immediately
    fireEvent.click(screen.getByRole("button", { name: "Deep Navy" }));
    expect(document.documentElement.style.getPropertyValue("--primary-theme-color")).toBe(
      "#1e3a8a",
    );
    expect(document.documentElement.style.getPropertyValue("--dashboard-card-bg")).toBe("#1e3a8a");
    expect(document.documentElement.style.getPropertyValue("--selected-tab-bg")).toBe("#1e3a8a");
    expect(document.documentElement.style.getPropertyValue("--dashboard-card-fg")).toBe("#ffffff");
    expect(document.documentElement.style.getPropertyValue("--selected-tab-fg")).toBe("#ffffff");

    // Picking a light custom color (#fde047) automatically switches contrast to dark text (#09090b)
    const picker = screen.getByLabelText(/Primary Theme Color — Custom Color/i) as HTMLInputElement;
    fireEvent.change(picker, { target: { value: "#fde047" } });
    expect(document.documentElement.style.getPropertyValue("--primary-theme-color")).toBe(
      "#fde047",
    );
    expect(document.documentElement.style.getPropertyValue("--dashboard-card-bg")).toBe("#fde047");
    expect(document.documentElement.style.getPropertyValue("--dashboard-card-fg")).toBe("#09090b");
    expect(document.documentElement.style.getPropertyValue("--selected-tab-fg")).toBe("#09090b");
    expect(document.documentElement.dataset["themeContrastDashboard"]).toBe("light");
    expect(document.documentElement.dataset["themeContrastTab"]).toBe("light");
    expect(screen.getByText(/Auto contrast: Dark text/i)).toBeInTheDocument();

    // Saved to localStorage (both standalone theme key and main finance settings)
    const storedTheme = JSON.parse(localStorage.getItem(THEME_STORAGE_KEY) || "{}");
    expect(storedTheme.primaryColor).toBe("#fde047");
    const storedData = JSON.parse(localStorage.getItem("ledgerly:data:v1") || "{}") as FinanceData;
    expect(storedData.settings.themeColor).toBe("#fde047");

    // Re-mounting AppShell restores saved theme automatically
    cleanup();
    document.documentElement.removeAttribute("style");
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AppShell>
            <SettingsPage />
          </AppShell>
        </ConfirmProvider>
      </FinanceProvider>,
    );
    await screen.findByText(/Theme & Colors/i);
    expect(document.documentElement.style.getPropertyValue("--primary-theme-color")).toBe(
      "#fde047",
    );
    expect(document.documentElement.style.getPropertyValue("--dashboard-card-fg")).toBe("#09090b");
  });

  it("supports separate Main Dashboard Box and Selected Tab colors, resets to default, and translates cleanly to Punjabi", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedSettingsData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AppShell>
            <SettingsPage />
          </AppShell>
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const separateSwitch = await screen.findByRole("switch", {
      name: /Customize Dashboard Box & Selected Tab separately/i,
    });
    fireEvent.click(separateSwitch);

    const dashPicker = screen.getByLabelText(/Main Dashboard Box — Custom Color/i);
    const tabPicker = screen.getByLabelText(/Selected Navigation Tab — Custom Color/i);
    fireEvent.change(dashPicker, { target: { value: "#991b1b" } });
    fireEvent.change(tabPicker, { target: { value: "#e2e8f0" } });

    expect(document.documentElement.style.getPropertyValue("--dashboard-card-bg")).toBe("#991b1b");
    expect(document.documentElement.style.getPropertyValue("--dashboard-card-fg")).toBe("#ffffff");
    expect(document.documentElement.style.getPropertyValue("--selected-tab-bg")).toBe("#e2e8f0");
    expect(document.documentElement.style.getPropertyValue("--selected-tab-fg")).toBe("#09090b");

    // Reset restores default Emerald Green
    fireEvent.click(screen.getByRole("button", { name: /Reset to Default/i }));
    expect(document.documentElement.style.getPropertyValue("--primary-theme-color")).toBe(
      DEFAULT_THEME_COLOR,
    );
    expect(document.documentElement.style.getPropertyValue("--dashboard-card-bg")).toBe(
      DEFAULT_THEME_COLOR,
    );
    expect(document.documentElement.style.getPropertyValue("--selected-tab-bg")).toBe(
      DEFAULT_THEME_COLOR,
    );

    // Punjabi mode translates Theme & Colors cleanly
    cleanup();
    applyThemeCssVars({
      primaryColor: DEFAULT_THEME_COLOR,
      separate: false,
      dashboardCardColor: DEFAULT_THEME_COLOR,
      selectedTabColor: DEFAULT_THEME_COLOR,
    });
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedSettingsData("pa")));
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AppShell>
            <SettingsPage />
          </AppShell>
        </ConfirmProvider>
      </FinanceProvider>,
    );
    expect(await screen.findByText(/ਥੀਮ ਅਤੇ ਰੰਗ/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ਪੰਨਾ ਹਰਾ/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ਗੂੜ੍ਹਾ ਨੀਲਾ/i })).toBeInTheDocument();
  });
});
