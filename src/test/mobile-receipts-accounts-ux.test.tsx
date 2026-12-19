import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { CollectTotalDialog } from "@/components/finance/CollectionDialog";
import { MoneyInput } from "@/components/finance/MoneyInput";
import { SpendingStats } from "@/components/finance/SpendingStats";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AccountIcon, ALL_ICONS, contrastTextColor } from "@/lib/account-icons";
import {
  applyAtmMoneyInput,
  emptyData,
  hashPin,
  personAccountSummaries,
  setActiveCurrency,
  type FinanceData,
} from "@/lib/finance";
import { FinanceProvider } from "@/lib/finance-store";
import { Route as IndexRoute } from "@/routes/index";
import { Route as AccountsRoute } from "@/routes/accounts";
import { Route as AccountDetailRoute } from "@/routes/accounts_.$accountId";
import { Route as CategoriesRoute } from "@/routes/categories";
import { Route as DebtsRoute } from "@/routes/debts";
import { Route as ReportsRoute } from "@/routes/reports";
import { Route as TransactionsRoute } from "@/routes/transactions";
import { Route as TrashRoute } from "@/routes/trash";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    Link: ({ to, children, ...rest }: { to?: string; children?: ReactNode }) => (
      <a href={to ?? "#"} {...rest}>
        {children}
      </a>
    ),
  };
});

const DashboardPage = IndexRoute.options.component as ComponentType;
const AccountsPage = AccountsRoute.options.component as ComponentType;
const AccountDetailPage = AccountDetailRoute.options.component as ComponentType;
const CategoriesPage = CategoriesRoute.options.component as ComponentType;
const DebtsPage = DebtsRoute.options.component as ComponentType;
const ReportsPage = ReportsRoute.options.component as ComponentType;
const TransactionsPage = TransactionsRoute.options.component as ComponentType;
const TrashPage = TrashRoute.options.component as ComponentType;

AccountsRoute.useSearch = (() => ({})) as never;
AccountsRoute.useNavigate = (() => () => undefined) as never;
AccountDetailRoute.useParams = (() => ({ accountId: "chk-1" })) as never;
TransactionsRoute.useSearch = (() => ({ account: "", category: "", tag: "" })) as never;
TransactionsRoute.useNavigate = (() => () => undefined) as never;
DebtsRoute.useSearch = (() => ({ tab: "", editDebt: "", editArhtiya: "" })) as never;
DebtsRoute.useNavigate = (() => () => undefined) as never;

const SAMPLE_RECEIPT_DATA_URL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB";

function seedFullUxData(language: "en" | "pa" = "en", pinHash?: string): FinanceData {
  const base = emptyData();
  return {
    ...base,
    settings: {
      ...base.settings,
      language,
      currency: "USD",
      ...(pinHash ? { pinHash } : {}),
    },
    accounts: [
      {
        id: "cash-1",
        name: "Pocket Cash",
        type: "cash",
        openingBalance: 250,
        color: "#0f766e",
        icon: "cash",
      },
      {
        id: "chk-1",
        name: "Primary Checking",
        type: "checking",
        openingBalance: 3000,
        color: "#1e3a8a",
        icon: "bank-usbank",
      },
      {
        id: "sav-1",
        name: "Reserve Savings",
        type: "savings",
        openingBalance: 5000,
        icon: "bank-pnc",
      },
      {
        id: "cc-1",
        name: "Rewards Card",
        type: "credit",
        openingBalance: -400,
        color: "#09090b",
        icon: "card-amex",
      },
      {
        id: "loan-1",
        name: "Tractor Loan",
        type: "loan",
        openingBalance: -1500,
        icon: "landmark",
      },
    ],
    categories: [
      {
        id: "cat-farm",
        name: "Farm Inputs",
        subcategories: [{ id: "sub-fuel", name: "Diesel" }],
        kind: "expense",
        source: "custom",
      },
    ],
    purposes: ["Farming", "Household"],
    transactions: [
      {
        id: "tx-receipt-1",
        accountId: "chk-1",
        date: new Date().toISOString().slice(0, 10),
        time: "10:15",
        description: "Mandi Seed Receipt Purchase",
        kind: "expense",
        amount: 320,
        purpose: "Farming",
        splits: [{ categoryId: "cat-farm", subcategoryId: "sub-fuel", amount: 320 }],
        tags: [],
        receiptImage: SAMPLE_RECEIPT_DATA_URL,
        includeInTotal: true,
      },
    ],
  };
}

describe("Mobile UX, Receipts, Accounts Grouping/Colors/Logos, Header Modals, PIN Erase & Purpose Drill-down", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("uses whole-number MoneyInput formatting without breaking applyAtmMoneyInput", () => {
    expect(applyAtmMoneyInput("5")).toBe("0.05");
    expect(applyAtmMoneyInput("500")).toBe("5.00");

    const onVal = vi.fn();
    render(<MoneyInput aria-label="Test Amount" value="500" onValueChange={onVal} />);
    const input = screen.getByLabelText("Test Amount") as HTMLInputElement;
    expect(input.value).toBe("500");
    expect(input.inputMode).toBe("decimal");
    expect(input.getAttribute("step")).toBe("0.01");

    fireEvent.change(input, { target: { value: "750" } });
    expect(onVal).toHaveBeenLastCalledWith("750");

    fireEvent.blur(input);
    expect(onVal).toHaveBeenLastCalledWith("500");
  });

  it("supports swipe-down anywhere inside Dialog content only when scrollTop <= 0", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Any Area Swipe Dialog</DialogTitle>
          </DialogHeader>
          <div data-testid="body-area">Scrollable body</div>
        </DialogContent>
      </Dialog>,
    );

    const dialog = screen.getByRole("dialog");
    // When scrolled down (scrollTop > 0), downward drag does NOT close modal
    Object.defineProperty(dialog, "scrollTop", { value: 45, configurable: true });
    fireEvent.touchStart(screen.getByTestId("body-area"), {
      touches: [{ clientX: 0, clientY: 100 }],
      changedTouches: [{ clientX: 0, clientY: 100 }],
    });
    fireEvent.touchMove(window, {
      touches: [{ clientX: 0, clientY: 220 }],
      changedTouches: [{ clientX: 0, clientY: 220 }],
    });
    fireEvent.touchEnd(window, { changedTouches: [{ clientX: 0, clientY: 220 }] });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);

    // At scrollTop === 0, downward drag inside content closes Dialog cleanly
    Object.defineProperty(dialog, "scrollTop", { value: 0, configurable: true });
    fireEvent.touchStart(screen.getByTestId("body-area"), {
      touches: [{ clientX: 0, clientY: 100 }],
      changedTouches: [{ clientX: 0, clientY: 100 }],
    });
    fireEvent.touchMove(window, {
      touches: [{ clientX: 0, clientY: 220 }],
      changedTouches: [{ clientX: 0, clientY: 220 }],
    });
    fireEvent.touchEnd(window, { changedTouches: [{ clientX: 0, clientY: 220 }] });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("opens creation forms via header '+' buttons on Accounts, Categories, and Debts without auto-focusing selects", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedFullUxData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountsPage />
          <CategoriesPage />
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Initially no inline creation inputs are shown on Accounts, Categories, or Debts
    expect(screen.queryByLabelText(/^Name/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/New category/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Limit Name/i)).not.toBeInTheDocument();

    // Header '+' opens Accounts dialog with Card Color & Upload Picture & bank SVG options
    fireEvent.click(await screen.findByRole("button", { name: /^Add account$/i }));
    expect(await screen.findByLabelText(/Card Color 1/i).catch(() => null)).toBeNull();
    expect(screen.getByLabelText(/Custom card color/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Upload Picture/i })).toBeInTheDocument();
    expect(document.activeElement?.tagName).not.toBe("SELECT");
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Header '+' opens Categories modal
    fireEvent.click(screen.getByRole("button", { name: /^Add Category$/i }));
    expect(await screen.findByPlaceholderText(/New category/i)).toBeInTheDocument();
    expect(document.activeElement?.tagName).not.toBe("SELECT");
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Section '+' opens Debts (Crop Limit) modal
    fireEvent.click(screen.getAllByRole("button", { name: /^Add Crop Limit$/i })[0]!);
    expect(await screen.findByLabelText(/Limit Name/i)).toBeInTheDocument();
    expect(document.activeElement?.tagName).not.toBe("SELECT");
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Check Standard Debt '+' button
    fireEvent.click(screen.getByRole("tab", { name: /Standard Debt \/ Loan/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /^Add Standard Loan$/i })[0]!);
    expect(await screen.findByLabelText(/Original principal/i)).toBeInTheDocument();
    expect(document.activeElement?.tagName).not.toBe("SELECT");
  });

  it("groups Accounts into 5 sections, applies Card Colors & bold balances, and supports US Bank/PNC SVGs", async () => {
    expect(contrastTextColor("#1e3a8a")).toBe("#ffffff");
    expect(contrastTextColor("#f8fafc")).toBe("#09090b");
    expect(ALL_ICONS.some((b) => b.key === "bank-usbank")).toBe(true);
    expect(ALL_ICONS.some((b) => b.key === "bank-pnc")).toBe(true);

    const { container } = render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountIcon icon="bank-usbank" type="checking" />
          <AccountIcon icon="bank-pnc" type="checking" />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(2);
    cleanup();

    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedFullUxData("en")));
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountsPage />
          <DashboardPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    expect(await screen.findByTestId("account-group-cash")).toBeInTheDocument();
    expect(screen.getByTestId("account-group-checking")).toBeInTheDocument();
    expect(screen.getByTestId("account-group-savings")).toBeInTheDocument();
    expect(screen.getByTestId("account-group-credit")).toBeInTheDocument();
    expect(screen.getByTestId("account-group-loan")).toBeInTheDocument();

    // Bold balance styling on card balances
    const checkingLink = screen.getAllByRole("link", { name: /Primary Checking/i })[0]!;
    expect(checkingLink).toHaveStyle({ backgroundColor: "#1e3a8a", color: "#ffffff" });
    expect(within(checkingLink).getByText("$2,680.00").className).toContain("font-bold");
  });

  it("renders receipt preview badges, opens zoomable ReceiptViewerDialog, and allows removing receipts", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedFullUxData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
          <AccountDetailPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const receiptBtns = await screen.findAllByRole("button", {
      name: /View receipt for Mandi Seed Receipt Purchase/i,
    });
    expect(receiptBtns.length).toBeGreaterThanOrEqual(2); // Transactions list + Account ledger
    fireEvent.click(receiptBtns[0]!);

    expect(await screen.findByRole("button", { name: /Zoom in/i })).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Zoom in/i }));
    expect(screen.getByText("125%")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Download Receipt/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    // Removing receipt from TransactionDialog
    const data = seedFullUxData("en");
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionDialog open onOpenChange={() => undefined} initial={data.transactions[0]!} />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    expect(await screen.findByRole("button", { name: /Remove Receipt/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Remove Receipt/i }));
    expect(screen.queryByRole("button", { name: /Remove Receipt/i })).not.toBeInTheDocument();
  });

  it("wraps long descriptions and notes cleanly in CollectionDialog and SpendingStats", async () => {
    const longText = "Very long mandi diesel & seed purchase memo that must wrap without clipping";
    const data = seedFullUxData("en");
    data.transactions[0]!.description = longText;

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <SpendingStats data={data} txs={data.transactions} />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Drill down in SpendingStats -> Farm Inputs -> Diesel
    fireEvent.click(screen.getByRole("button", { name: /Farm Inputs/i }));
    fireEvent.click(screen.getByRole("button", { name: /Diesel/i }));
    const txDescEl = screen.getByText(longText);
    expect(txDescEl.className).toContain("whitespace-normal");
    expect(txDescEl.className).toContain("break-words");
    expect(txDescEl.className).not.toContain("truncate");

    cleanup();
    const lentTx = {
      id: "lent-1",
      accountId: "chk-1",
      date: "2026-04-01",
      description: longText,
      kind: "lent" as const,
      amount: 200,
      splits: [],
      tags: [],
      borrower: "Harpreet",
    };
    const dataWithLent: FinanceData = {
      ...data,
      transactions: [...data.transactions, lentTx],
    };
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(dataWithLent));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <CollectTotalDialog
            person={personAccountSummaries(dataWithLent)[0]!}
            onClose={() => undefined}
          />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Check CollectTotalDialog summary wrapping
    const summaryDesc = await screen.findByText((content) => content.includes(longText));
    expect(summaryDesc.className).toContain("break-words");
    expect(summaryDesc.className).toContain("whitespace-normal");
  });

  it("protects Dashboard Erase All Data with PIN before moving to Trash, and drills down Reports by Purpose", async () => {
    const pinHash = await hashPin("1234");
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedFullUxData("en", pinHash)));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <ReportsPage />
          <DashboardPage />
          <TrashPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // 1. Reports -> By Purpose clickable row opens Transactions modal
    fireEvent.click(await screen.findByRole("button", { name: /Farming/i }));
    expect(await screen.findByText(/Farming — Transactions/i)).toBeInTheDocument();
    expect(screen.getAllByText("Mandi Seed Receipt Purchase").length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getAllByRole("button", { name: "Close" }).at(-1)!);

    // 2. Dashboard -> Erase All Data opens PIN verification dialog
    fireEvent.click(screen.getByRole("button", { name: /Erase all data/i }));
    const pinDialog = await screen.findByRole("dialog");
    const pinInput = within(pinDialog).getByLabelText(/^4-digit PIN/i);
    fireEvent.change(pinInput, { target: { value: "0000" } });
    fireEvent.click(within(pinDialog).getByRole("button", { name: /Move to Trashbin/i }));
    expect(await within(pinDialog).findByText(/Incorrect PIN/i)).toBeInTheDocument();

    // Correct PIN moves all items to Trashbin
    fireEvent.change(pinInput, { target: { value: "1234" } });
    fireEvent.click(within(pinDialog).getByRole("button", { name: /Move to Trashbin/i }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
      expect(saved.accounts).toHaveLength(0);
      expect(saved.trash.length).toBeGreaterThan(0);
    });
  });

  it("translates new receipt, card color, category button, and purpose drill-down strings to Punjabi", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedFullUxData("pa")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <CategoriesPage />
          <AccountsPage />
          <ReportsPage />
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    expect(await screen.findByRole("button", { name: /ਸ਼੍ਰੇਣੀ ਸ਼ਾਮਲ ਕਰੋ/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /ਖਾਤਾ ਸ਼ਾਮਲ ਕਰੋ/i }));
    expect(await screen.findByText(/ਕਾਰਡ ਦਾ ਰੰਗ/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ਤਸਵੀਰ ਅੱਪਲੋਡ ਕਰੋ/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^ਰੱਦ ਕਰੋ$/i }));

    fireEvent.click(screen.getByRole("button", { name: /Farming/i }));
    expect(await screen.findByText(/Farming — ਲੈਣ-ਦੇਣ/i)).toBeInTheDocument();
    expect(screen.getAllByText(/ਰਸੀਦ/).length).toBeGreaterThan(0);
  });

  it("pins sticky modal footer and blocks swipe-down when inner DialogBody is scrolled", async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Scrollable Modal</DialogTitle>
          </DialogHeader>
          <DialogBody data-testid="inner-scroll-body">
            <div style={{ height: 1200 }}>Long content</div>
          </DialogBody>
          <DialogFooter data-testid="pinned-modal-footer">
            <button type="button">Cancel</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>,
    );

    const dialog = screen.getByRole("dialog");
    const scrollBody = screen.getByTestId("inner-scroll-body");
    const footer = screen.getByTestId("pinned-modal-footer");
    expect(dialog.className).toContain("max-h-[85dvh]");
    expect(dialog.className).toContain("flex-col");
    expect(dialog.className).toContain("overflow-hidden");
    expect(scrollBody.className).toContain("overflow-y-auto");
    expect(footer.className).toContain("sticky");
    expect(footer.className).toContain("bottom-0");

    // Swipe down inside inner body while scrollTop > 0 must NOT close modal
    Object.defineProperty(scrollBody, "scrollTop", { value: 80, configurable: true });
    fireEvent.touchStart(scrollBody, {
      touches: [{ clientX: 0, clientY: 100 }],
      changedTouches: [{ clientX: 0, clientY: 100 }],
    });
    fireEvent.touchMove(window, {
      touches: [{ clientX: 0, clientY: 220 }],
      changedTouches: [{ clientX: 0, clientY: 220 }],
    });
    fireEvent.touchEnd(window, { changedTouches: [{ clientX: 0, clientY: 220 }] });
    expect(onOpenChange).not.toHaveBeenCalledWith(false);

    // Swipe down when scrollTop === 0 closes modal
    Object.defineProperty(scrollBody, "scrollTop", { value: 0, configurable: true });
    fireEvent.touchStart(scrollBody, {
      touches: [{ clientX: 0, clientY: 100 }],
      changedTouches: [{ clientX: 0, clientY: 100 }],
    });
    fireEvent.touchMove(window, {
      touches: [{ clientX: 0, clientY: 220 }],
      changedTouches: [{ clientX: 0, clientY: 220 }],
    });
    fireEvent.touchEnd(window, { changedTouches: [{ clientX: 0, clientY: 220 }] });
    expect(onOpenChange).toHaveBeenCalledWith(false);

    cleanup();
    // CollectTotalDialog with many long descriptions still renders sticky footer & scrollable body
    const data = seedFullUxData("en");
    const lentEntries = Array.from({ length: 12 }, (_, idx) => ({
      id: `lent-many-${idx}`,
      accountId: "chk-1",
      date: "2026-04-01",
      description: `Very long lent entry memo #${idx} that wraps onto multiple lines inside the collect modal`,
      kind: "lent" as const,
      amount: 100,
      splits: [],
      tags: [],
      borrower: "Harpreet",
    }));
    const dataMany: FinanceData = { ...data, transactions: [...data.transactions, ...lentEntries] };
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(dataMany));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <CollectTotalDialog
            person={personAccountSummaries(dataMany)[0]!}
            onClose={() => undefined}
          />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const collectFooter = await screen.findByTestId("collect-total-modal-footer");
    expect(collectFooter.className).toContain("sticky");
    expect(collectFooter.className).toContain("bottom-0");
    expect(within(collectFooter).getByRole("button", { name: /^Cancel$/i })).toBeInTheDocument();
    expect(within(collectFooter).getByRole("button", { name: /Collect/i })).toBeInTheDocument();
  });

  it("syncs Full Names toggle between Dashboard and Accounts and keeps account balances bold", async () => {
    const data = seedFullUxData("en");
    data.accounts[1]!.name = "Primary Farm & Household Joint Checking Account 2026";
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(data));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DashboardPage />
          <AccountsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const allSwitches = await screen.findAllByRole("switch", { name: /Full Names/i });
    expect(allSwitches).toHaveLength(2);
    expect(allSwitches[0]).toHaveAttribute("aria-checked", "false");

    const nameElsBefore = screen.getAllByText(
      "Primary Farm & Household Joint Checking Account 2026",
    );
    expect(nameElsBefore.length).toBeGreaterThanOrEqual(2);
    for (const el of nameElsBefore) {
      expect(el.className).toContain("truncate");
      expect(el.className).not.toContain("whitespace-normal");
    }

    // Turn ON Full Names from Dashboard toggle -> syncs Accounts toggle & localStorage
    fireEvent.click(allSwitches[0]!);
    expect(localStorage.getItem("ledgerly:ui:full-account-names:v1")).toBe("true");
    for (const sw of screen.getAllByRole("switch", { name: /Full Names/i })) {
      expect(sw).toHaveAttribute("aria-checked", "true");
    }
    const nameElsAfter = screen.getAllByText(
      "Primary Farm & Household Joint Checking Account 2026",
    );
    for (const el of nameElsAfter) {
      expect(el.className).toContain("whitespace-normal");
      expect(el.className).toContain("break-words");
      expect(el.className).not.toContain("truncate");
    }

    // Check bold account balances on both Dashboard & Accounts
    const checkingLinks = screen.getAllByRole("link", {
      name: /Primary Farm & Household Joint Checking Account 2026/i,
    });
    for (const link of checkingLinks) {
      expect(within(link).getByText("$2,680.00").className).toContain("font-bold");
    }
  });

  it("renders Debts & Loans segmented tabs with dynamic section Add buttons and Punjabi translations", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedFullUxData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const heading = await screen.findByRole("heading", { name: /^Debts & Loans$/i });
    const titleContainer = heading.closest("div")?.parentElement;
    expect(titleContainer && within(titleContainer).queryByRole("button")).toBeNull();

    const sectionHeader = screen.getByTestId("debts-section-header");
    expect(
      within(sectionHeader).getByRole("button", { name: /^Add Crop Limit$/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Standard Debt \/ Loan \(0\)/i }));
    expect(
      within(screen.getByTestId("debts-section-header")).getByRole("button", {
        name: /^Add Standard Loan$/i,
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Merchant \/ Arhtiya Loan \(0\)/i }));
    expect(
      within(screen.getByTestId("debts-section-header")).getByRole("button", {
        name: /^Add Merchant \/ Arhtiya Loan$/i,
      }),
    ).toBeInTheDocument();

    cleanup();
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedFullUxData("pa")));
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DashboardPage />
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    expect(await screen.findByRole("switch", { name: /ਪੂਰੇ ਨਾਮ/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /ਫਸਲ ਲਿਮਿਟ \/ ਰਿਵਾਲਵਿੰਗ \(0\)/i })).toBeInTheDocument();
    expect(
      within(screen.getByTestId("debts-section-header")).getByRole("button", {
        name: /ਫਸਲ ਲਿਮਿਟ ਸ਼ਾਮਲ ਕਰੋ/i,
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /ਆਮ ਕਰਜ਼ਾ \/ ਲੋਨ \(0\)/i }));
    expect(
      within(screen.getByTestId("debts-section-header")).getByRole("button", {
        name: /ਆਮ ਕਰਜ਼ਾ ਸ਼ਾਮਲ ਕਰੋ/i,
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /ਵਪਾਰੀ \/ ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ \(0\)/i }));
    expect(
      within(screen.getByTestId("debts-section-header")).getByRole("button", {
        name: /ਵਪਾਰੀ \/ ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ ਸ਼ਾਮਲ ਕਰੋ/i,
      }),
    ).toBeInTheDocument();
  });
});
