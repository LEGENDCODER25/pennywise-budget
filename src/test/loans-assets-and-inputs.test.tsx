import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState, type ComponentType, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  accountBalance,
  deleteCropLimit,
  emptyData,
  netWorth,
  recordStandardLoanPayment,
  saveStandardDebt,
  setActiveCurrency,
  transferCropLimitToAccount,
  type CropLimit,
  type FinanceData,
} from "../lib/finance";
import { FinanceProvider } from "../lib/finance-store";
import { ConfirmProvider } from "../components/finance/ConfirmDialog";
import { AppShell } from "../components/finance/AppShell";
import { MoneyInput, parseMoneyValue, sanitizeMoneyEntry } from "../components/finance/MoneyInput";
import { TransactionDialog } from "../components/finance/TransactionForm";
import { BorrowDialog } from "../components/finance/BorrowDialog";
import { CropLimitsSection } from "../components/finance/CropLimitsSection";
import { Route as DebtsRoute } from "../routes/debts";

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
DebtsRoute.useSearch = (() => ({ tab: "", editDebt: "", editArhtiya: "" })) as never;
DebtsRoute.useNavigate = (() => () => undefined) as never;
const STORAGE_KEY = "ledgerly:data:v1";

function seedData(): FinanceData {
  const base = emptyData();
  return {
    ...base,
    settings: { ...base.settings, language: "en" },
    accounts: [
      {
        id: "acc-bank",
        name: "Main Checking",
        type: "checking",
        openingBalance: 1000,
        includeInTotal: true,
        color: "#0f766e",
      },
      {
        id: "acc-loan",
        name: "Car Loan Account",
        type: "loan",
        openingBalance: -500,
        includeInTotal: true,
        color: "#dc2626",
      },
      {
        id: "acc-positive-loan",
        name: "Overpaid Loan",
        type: "loan",
        openingBalance: 250,
        includeInTotal: true,
        color: "#dc2626",
      },
      {
        id: "acc-positive-credit",
        name: "Credit Card With Credit",
        type: "credit",
        openingBalance: 100,
        includeInTotal: true,
        color: "#2563eb",
      },
    ],
    categories: [
      {
        id: "cat-gen",
        name: "General",
        kind: "expense",
        subcategories: [{ id: "sub-misc", name: "Misc" }],
      },
      {
        id: "cat-inc",
        name: "Income",
        kind: "income",
        subcategories: [],
      },
    ],
  };
}

function renderWithFinance(data: FinanceData, element: ReactNode) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return render(
    <FinanceProvider>
      <ConfirmProvider>{element}</ConfirmProvider>
    </FinanceProvider>,
  );
}

describe("Debts Excluded from Assets, Crop Limit Transfers/Cascade, Standard Loans & Decimal Auto-Focus", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("excludes loan, payable, and credit accounts from Total Assets even when balance is positive", () => {
    const data = seedData();
    const nw = netWorth(data);
    // Only Main Checking ($1,000) counts in Assets; positive loan ($250) and credit ($100) are strictly excluded.
    expect(nw.assets).toBe(1000);
    // Only negative loan (-$500) counts in Liabilities.
    expect(nw.liabilities).toBe(500);
    expect(nw.net).toBe(500);
  });

  it("excludes credit card & loan transfers from Total Assets and ignores deposits into excluded accounts", () => {
    const base = emptyData();
    const data: FinanceData = {
      ...base,
      accounts: [
        {
          id: "chk-1",
          name: "Checking",
          type: "checking",
          openingBalance: 1000,
          includeInTotal: true,
        },
        {
          id: "chk-ex",
          name: "Excluded",
          type: "checking",
          openingBalance: 500,
          includeInTotal: false,
        },
        { id: "cc-1", name: "Card", type: "credit", openingBalance: 0, includeInTotal: true },
        { id: "ln-1", name: "Loan Acct", type: "loan", openingBalance: 0, includeInTotal: true },
      ],
      transactions: [
        // $400 cash advance from credit card -> Checking
        {
          id: "t-cc-adv",
          kind: "transfer",
          accountId: "cc-1",
          toAccountId: "chk-1",
          date: "2026-03-01",
          description: "Card advance",
          amount: 400,
          splits: [],
          tags: [],
          includeInTotal: true,
        },
        // $600 transfer from loan account -> Checking
        {
          id: "t-ln-adv",
          kind: "transfer",
          accountId: "ln-1",
          toAccountId: "chk-1",
          date: "2026-03-02",
          description: "Loan draw",
          amount: 600,
          splits: [],
          tags: [],
          includeInTotal: true,
        },
        // $300 standard loan deposited into an excluded account (must NOT reduce Checking's owned $1,000)
        {
          id: "t-ex-loan",
          kind: "income",
          accountId: "chk-ex",
          date: "2026-03-03",
          description: "Excluded loan deposit",
          amount: 300,
          splits: [],
          tags: [],
          includeInTotal: true,
          loanDisbursementDebtId: "d-ex",
        },
      ],
      debts: [
        {
          id: "d-ex",
          name: "External Loan",
          lender: "Bank",
          principal: 300,
          startingBalance: 300,
          interestRate: 5,
          minimumPayment: 50,
          depositAccountId: "chk-ex",
          disbursementTxId: "t-ex-loan",
        },
      ],
    };

    const nw = netWorth(data);
    // Owned Checking is strictly $1,000; $400 card advance + $600 loan draw + $300 excluded deposit are not in Total Assets.
    expect(nw.assets).toBe(1000);
    // Debt / Borrowed calculation unchanged: $400 (cc-1) + $600 (ln-1) + $300 (d-ex) = $1,300
    expect(nw.liabilities).toBe(1300);
    expect(nw.net).toBe(700);
  });

  it("keeps Net Worth unchanged and excludes transferred Crop Limit funds from Total Assets while adding to Available Cash and Debt", () => {
    const base = seedData();
    const limit: CropLimit = {
      id: "cl-1",
      name: "KCC Limit",
      lender: "Punjab Bank",
      principalLimit: 0,
      sanctionedLimit: 10000,
      usedPrincipal: 0,
      cycleMonths: 6,
      startDate: "2026-01-01",
      expiryDate: "2036-01-01",
      interestStartDate: "2026-01-01",
      annualInterestRate: 7,
      status: "active",
      cycleNumber: 1,
      payments: [],
    };
    const data: FinanceData = {
      ...base,
      accounts: base.accounts.filter((a) => a.id === "acc-bank"),
      cropLimits: [limit],
    };

    const before = netWorth(data);
    expect(before).toEqual({ assets: 1000, liabilities: 0, net: 1000 });

    const transferred = transferCropLimitToAccount(data, {
      limitId: "cl-1",
      accountId: "acc-bank",
      amount: 3000.5,
      date: "2026-02-01",
      note: "Seed purchase",
    });

    // Available cash in bank increased by $3,000.50
    expect(accountBalance(transferred, "acc-bank", true)).toBe(4000.5);
    const after = netWorth(transferred);
    // Transferred crop limit money is added to Debt/Borrowed and NOT to Total Assets
    expect(after.assets).toBe(1000);
    expect(after.liabilities).toBe(3000.5);
    expect(after.net).toBe(1000);

    // Deleting the Crop Limit cascades and removes all linked transactions
    const afterDelete = deleteCropLimit(transferred, "cl-1");
    expect(afterDelete.cropLimits).toHaveLength(0);
    expect(afterDelete.transactions.filter((t) => t.cropLimitId === "cl-1")).toHaveLength(0);
    expect(accountBalance(afterDelete, "acc-bank", true)).toBe(1000);
    expect(netWorth(afterDelete)).toEqual({ assets: 1000, liabilities: 0, net: 1000 });
  });

  it("handles Standard Loan disbursement with zero net worth change and direct inline payment", () => {
    let data = seedData();
    data.accounts = data.accounts.filter((a) => a.id === "acc-bank");
    const before = netWorth(data);
    expect(before).toEqual({ assets: 1000, liabilities: 0, net: 1000 });

    data = saveStandardDebt(data, {
      name: "Tractor Loan",
      lender: "HDFC",
      principal: 2500.75,
      startingBalance: 2500.75,
      interestRate: 9.5,
      minimumPayment: 200,
      depositAccountId: "acc-bank",
      date: "2026-03-01",
    });

    expect(accountBalance(data, "acc-bank", true)).toBe(3500.75);
    const afterTake = netWorth(data);
    expect(afterTake.assets).toBe(1000);
    expect(afterTake.liabilities).toBe(2500.75);
    expect(afterTake.net).toBe(1000);

    const debtId = data.debts[0]!.id;
    data = recordStandardLoanPayment(data, {
      debtId,
      accountId: "acc-bank",
      amount: 500.25,
      date: "2026-03-15",
      note: "First installment",
    });

    expect(accountBalance(data, "acc-bank", true)).toBe(3000.5);
    const afterPay = netWorth(data);
    expect(afterPay.assets).toBe(1000);
    expect(afterPay.liabilities).toBe(2000.5);
    expect(afterPay.net).toBe(1000);
  });

  it("allows decimals in MoneyInput sanitizer/parser and renders decimal keypad props", () => {
    expect(sanitizeMoneyEntry("123.45", false)).toBe("123.45");
    expect(sanitizeMoneyEntry("12.3.4", false)).toBe("12.34");
    expect(sanitizeMoneyEntry(".5", false)).toBe("0.5");
    expect(parseMoneyValue("250.75")).toBe(250.75);
    expect(parseMoneyValue(".5")).toBe(0.5);

    const onChange = vi.fn();
    render(<MoneyInput aria-label="Decimal Amount" value="" onValueChange={onChange} autoFocus />);
    const input = screen.getByLabelText("Decimal Amount") as HTMLInputElement;
    expect(input.inputMode).toBe("decimal");
    expect(input.getAttribute("step")).toBe("0.01");
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: "42.50" } });
    expect(onChange).toHaveBeenLastCalledWith("42.50");
  });

  it("auto-focuses TransactionDialog amount on both Add and Edit and renders borderless top Amount header", async () => {
    const data = seedData();
    const tx = {
      id: "tx-1",
      accountId: "acc-bank",
      date: "2026-04-01",
      time: "10:00",
      description: "Groceries",
      kind: "expense" as const,
      amount: 75.25,
      splits: [{ id: "s1", categoryId: "cat-gen", amount: 75.25 }],
      tags: [],
      includeInTotal: true,
    };

    const { unmount } = renderWithFinance(data, <TransactionDialog open onOpenChange={() => {}} />);
    const addAmount = await screen.findByLabelText(/Amount/i);
    await waitFor(() => expect(document.activeElement).toBe(addAmount));
    expect(screen.getByTestId("tx-amount-section")).toBeTruthy();
    expect((addAmount as HTMLInputElement).inputMode).toBe("decimal");
    unmount();

    renderWithFinance(data, <TransactionDialog open onOpenChange={() => {}} initial={tx} />);
    const editAmount = await screen.findByLabelText(/Amount/i);
    await waitFor(() => expect(document.activeElement).toBe(editAmount));
    expect((editAmount as HTMLInputElement).value).toBe("75.25");
  });

  it("supports inline immediate transfer on new Crop Limit, bold dark outlines on action buttons, and borderless top Amount headers on Borrow and Crop Limit forms", async () => {
    const data = seedData();
    data.accounts = data.accounts.filter((a) => a.id === "acc-bank");

    const { unmount: unmountBorrow } = renderWithFinance(
      data,
      <BorrowDialog open onOpenChange={() => {}} />,
    );
    expect(await screen.findByTestId("borrow-amount-section")).toBeTruthy();
    unmountBorrow();

    function StatefulCropLimits() {
      const [open, setOpen] = useState(true);
      return <CropLimitsSection createOpen={open} onCreateOpenChange={setOpen} />;
    }

    const { unmount: unmountCrop } = renderWithFinance(data, <StatefulCropLimits />);
    expect(await screen.findByTestId("crop-amount-section")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(/Total Sanctioned Limit/i), {
      target: { value: "5000" },
    });
    const immediateSelect = document.getElementById("crop-immediate-account") as HTMLSelectElement;
    expect(immediateSelect).toBeTruthy();
    fireEvent.change(immediateSelect, { target: { value: "acc-bank" } });
    fireEvent.change(document.getElementById("crop-immediate-amount") as HTMLInputElement, {
      target: { value: "1500.50" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^Add Crop Limit$/i }));

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as FinanceData;
      expect(saved.cropLimits).toHaveLength(1);
      expect(accountBalance(saved, "acc-bank", true)).toBe(2500.5);
      expect(netWorth(saved).assets).toBe(1000);
      expect(netWorth(saved).liabilities).toBe(1500.5);
      expect(netWorth(saved).net).toBe(1000);
    });

    // Verify Crop Limit action buttons have bold border-2 dark outline
    const transferBtn = screen.getByRole("button", { name: /Transfer to Account/i });
    expect(transferBtn.className).toContain("border-2");
    unmountCrop();
  });

  it("opens inline Record Payment modal on Standard Loans and displays Arhtiya borderless top Amount header", async () => {
    let data = seedData();
    data.accounts = data.accounts.filter((a) => a.id === "acc-bank");
    data = saveStandardDebt(data, {
      name: "Equipment Loan",
      lender: "SBI",
      principal: 2000,
      startingBalance: 2000,
      interestRate: 8,
      minimumPayment: 100,
      depositAccountId: "acc-bank",
      date: "2026-03-01",
    });

    renderWithFinance(data, <DebtsPage />);
    // Arhtiya top amount header
    fireEvent.click(await screen.findByRole("tab", { name: /Arhtiya|Merchant/i }));
    const addArhtiyaBtns = await screen.findAllByRole("button", {
      name: /Merchant.*Loan|Arhtiya Loan/i,
    });
    fireEvent.click(addArhtiyaBtns[0]!);
    expect(await screen.findByTestId("arhtiya-amount-section")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Standard Loan top amount header & deposit account
    fireEvent.click(await screen.findByRole("tab", { name: /Standard Debt/i }));
    const addLoanBtn = await screen.findByRole("button", {
      name: /Add Standard Loan|Add Loan|Add Debt/i,
    });
    fireEvent.click(addLoanBtn);
    expect(await screen.findByTestId("debt-amount-section")).toBeTruthy();
    expect(document.getElementById("debt-deposit-account")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Inline Record Payment modal
    const payBtn = await screen.findByRole("button", { name: /Record Payment/i });
    fireEvent.click(payBtn);

    const amtInput = (await screen.findByLabelText(/Payment Amount/i)) as HTMLInputElement;
    expect(amtInput.inputMode).toBe("decimal");
    fireEvent.change(amtInput, { target: { value: "250.50" } });
    const payAccount = document.getElementById("loan-pay-account") as HTMLSelectElement;
    fireEvent.change(payAccount, { target: { value: "acc-bank" } });

    const submitButtons = screen.getAllByRole("button", { name: /Record Payment/i });
    fireEvent.click(submitButtons[submitButtons.length - 1]!);

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") as FinanceData;
      expect(accountBalance(saved, "acc-bank", true)).toBe(2749.5);
      expect(netWorth(saved).liabilities).toBe(1749.5);
      expect(netWorth(saved).net).toBe(1000);
    });
  });

  it("adds extra safe-area bottom padding on BottomNav and stacks Punjabi under English", async () => {
    const data = seedData();
    data.settings.language = "both";
    renderWithFinance(
      data,
      <AppShell>
        <div>Body</div>
      </AppShell>,
    );

    const nav = await screen.findByRole("navigation", { name: /Bottom navigation/i });
    expect(nav.className).toContain("pb-[calc(1rem+env(safe-area-inset-bottom))]");

    const dashboardTab = within(nav)
      .getAllByRole("link")
      .find((a) => a.textContent?.includes("Dashboard"));
    expect(dashboardTab).toBeTruthy();
    expect(dashboardTab?.innerHTML).toContain("flex-col");
    expect(dashboardTab?.textContent).toContain("ਮੁੱਖ ਪੰਨਾ");
  });
});
