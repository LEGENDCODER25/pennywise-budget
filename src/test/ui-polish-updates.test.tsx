import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/finance/AppShell";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import {
  emptyData,
  saveArhtiyaLoan,
  recordArhtiyaPayment,
  setActiveCurrency,
  type FinanceData,
} from "@/lib/finance";
import { FinanceProvider } from "@/lib/finance-store";
import { Route as BudgetsRoute } from "@/routes/budgets";
import { Route as DebtsRoute } from "@/routes/debts";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    Link: ({ to, children, ...rest }: { to?: string; children?: ReactNode }) => (
      <a href={to ?? "#"} {...rest}>
        {children}
      </a>
    ),
    useRouterState: () => ({ location: { pathname: "/" } }),
    useMatches: () => [],
    useNavigate: () => () => undefined,
  };
});

const DebtsPage = DebtsRoute.options.component as ComponentType;
const BudgetsPage = BudgetsRoute.options.component as ComponentType;
DebtsRoute.useSearch = (() => ({ tab: "", editDebt: "", editArhtiya: "" })) as never;
DebtsRoute.useNavigate = (() => () => undefined) as never;

const STORAGE_KEY = "ledgerly:data:v1";

function seedBase(): FinanceData {
  const base = emptyData();
  return {
    ...base,
    settings: { ...base.settings, language: "en", currency: "USD" },
    accounts: [
      {
        id: "chk-1",
        name: "Main Checking Account With Long Name",
        type: "checking",
        openingBalance: 5000,
        includeInTotal: true,
      },
    ],
    categories: [
      { id: "cat-food", name: "Groceries", subcategories: [] },
      { id: "cat-fuel", name: "Diesel", subcategories: [] },
    ],
  };
}

describe("Direction Override, BottomNav, Duplicate Loan Buttons, Arhtiya Row & Active Budget Edit", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("lays out Direction Override options horizontally in one row with Punjabi stacked underneath English", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedBase()));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionDialog open={true} onOpenChange={() => undefined} />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const group = await screen.findByTestId("direction-override-group");
    expect(group.className).toContain("grid-cols-3");
    expect(group.className).not.toContain("grid-cols-1");

    const buttons = within(group).getAllByRole("button");
    expect(buttons).toHaveLength(3);
    expect(buttons[0]!.textContent).toContain("Default");
    expect(buttons[0]!.textContent).toContain("ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ");
    expect(buttons[1]!.textContent).toContain("Credit (+)");
    expect(buttons[1]!.textContent).toContain("ਕ੍ਰੈਡਿਟ (+)");
    expect(buttons[2]!.textContent).toContain("Debit (-)");
    expect(buttons[2]!.textContent).toContain("ਡੈਬਿਟ (-)");
    for (const btn of buttons) {
      expect(btn.innerHTML).toContain("flex-col");
    }
  });

  it("always shows two-line English + Punjabi labels and extra safe-area spacing on BottomNav even in English mode", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedBase()));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AppShell>
            <div>Content</div>
          </AppShell>
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const nav = await screen.findByRole("navigation", { name: /Bottom navigation/i });
    expect(nav.className).toContain("pb-[calc(1rem+env(safe-area-inset-bottom))]");

    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(4);
    expect(links[0]!.textContent).toContain("Dashboard");
    expect(links[0]!.textContent).toContain("ਮੁੱਖ ਪੰਨਾ");
    expect(links[1]!.textContent).toContain("Accounts");
    expect(links[1]!.textContent).toContain("ਖਾਤੇ");
    expect(links[2]!.textContent).toContain("Reports");
    expect(links[2]!.textContent).toContain("ਰਿਪੋਰਟਾਂ");
    expect(links[3]!.textContent).toContain("Settings");
    expect(links[3]!.textContent).toContain("ਸੈਟਿੰਗਾਂ");
  });

  it("shows only one primary Add button per loan tab when empty (no duplicate bottom buttons)", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedBase()));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Crop Limit tab
    fireEvent.click(await screen.findByRole("tab", { name: /Crop Limit/i }));
    expect(screen.getAllByRole("button", { name: /^Add Crop Limit$/i })).toHaveLength(1);

    // Standard Debt / Loan tab
    fireEvent.click(screen.getByRole("tab", { name: /Standard Debt/i }));
    expect(screen.getAllByRole("button", { name: /^Add Standard Loan$/i })).toHaveLength(1);

    // Merchant / Arhtiya Loan tab
    fireEvent.click(screen.getByRole("tab", { name: /Arhtiya/i }));
    expect(screen.getAllByRole("button", { name: /^Add Merchant \/ Arhtiya Loan$/i })).toHaveLength(
      1,
    );
  });

  it("keeps Arhtiya payment Delete button constrained inside card boundaries via flex-1 min-w-0 and shrink-0", async () => {
    let data = saveArhtiyaLoan(seedBase(), {
      name: "Wheat Crop Advance",
      merchantName: "Singh Traders Commission Agent",
      principal: 3000,
      startDate: "2026-03-01",
      endDate: "2026-09-01",
      annualInterestRate: 18,
      depositPrincipal: true,
      accountId: "chk-1",
    });
    const loanId = data.arhtiyaLoans![0]!.id;
    data = recordArhtiyaPayment(data, {
      loanId,
      date: "2026-04-01",
      accountId: "chk-1",
      principalAmount: 1000,
      interestAmount: 90,
      note: "Very long repayment description note that must wrap safely without pushing the delete button out",
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("tab", { name: /Arhtiya/i }));
    const deleteBtn = await screen.findByRole("button", {
      name: /Delete Arhtiya payment 2026-04-01/i,
    });
    expect(deleteBtn.className).toContain("shrink-0");
    expect(deleteBtn.parentElement?.className).toContain("shrink-0");

    const row = deleteBtn.closest("li")!;
    expect(row.className).toContain("overflow-hidden");
    const textContainer = row.firstElementChild!;
    expect(textContainer.className).toContain("flex-1");
    expect(textContainer.className).toContain("min-w-0");
  });

  it("allows editing an active in-progress budget's amount, category, and optional note", async () => {
    const data: FinanceData = {
      ...seedBase(),
      budgets: [{ categoryId: "cat-food", amount: 400, note: "Monthly kitchen" }],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <BudgetsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const editBtn = await screen.findByRole("button", { name: /Edit Groceries budget/i });
    fireEvent.click(editBtn);

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/Edit budget/i)).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText(/^Category/i), {
      target: { value: "cat-fuel" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Monthly budget/i), {
      target: { value: "650" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Note \/ details/i), {
      target: { value: "Tractor season fuel" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: /^Save$/i }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as FinanceData;
    expect(saved.budgets).toEqual([
      { categoryId: "cat-fuel", amount: 650, note: "Tractor season fuel" },
    ]);
    expect(await screen.findByText(/Tractor season fuel/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Edit Diesel budget/i })).toBeInTheDocument();
  });
});
