import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { Route as IndexRoute } from "@/routes/index";
import { Route as AccountsRoute } from "@/routes/accounts";
import { Route as AccountDetailRoute } from "@/routes/accounts_.$accountId";
import { Route as BudgetsRoute } from "@/routes/budgets";
import { Route as CategoriesRoute } from "@/routes/categories";
import { Route as DebtsRoute } from "@/routes/debts";
import { Route as ReportsRoute } from "@/routes/reports";
import { Route as SettingsRoute } from "@/routes/settings";
import { Route as StockRoute } from "@/routes/stock";
import { Route as TransactionsRoute } from "@/routes/transactions";
import { Route as TrashRoute } from "@/routes/trash";
import { FinanceProvider } from "@/lib/finance-store";
import { accountBalance, emptyData, setActiveCurrency, type FinanceData } from "@/lib/finance";

const pdfMocks = vi.hoisted(() => ({
  downloadAccountPdf: vi.fn(async () => undefined),
  downloadCropLimitPdf: vi.fn(async () => undefined),
  downloadDebtPdf: vi.fn(async () => undefined),
  downloadCategoryPdf: vi.fn(async () => undefined),
  downloadFullReportBundle: vi.fn(async () => undefined),
  downloadPersonLedgerPdf: vi.fn(async () => undefined),
}));

vi.mock("@/lib/pdf", () => pdfMocks);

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
const DebtsPage = DebtsRoute.options.component as ComponentType;
const SettingsPage = SettingsRoute.options.component as ComponentType;
const TransactionsPage = TransactionsRoute.options.component as ComponentType;
const AccountsPage = AccountsRoute.options.component as ComponentType;
const AccountDetailPage = AccountDetailRoute.options.component as ComponentType;
const CategoriesPage = CategoriesRoute.options.component as ComponentType;
const BudgetsPage = BudgetsRoute.options.component as ComponentType;
const ReportsPage = ReportsRoute.options.component as ComponentType;
const StockPage = StockRoute.options.component as ComponentType;
const TrashPage = TrashRoute.options.component as ComponentType;

TransactionsRoute.useSearch = (() => ({ account: "", category: "", tag: "" })) as never;
TransactionsRoute.useNavigate = (() => () => undefined) as never;
AccountsRoute.useSearch = (() => ({})) as never;
AccountsRoute.useNavigate = (() => () => undefined) as never;
AccountDetailRoute.useParams = (() => ({ accountId: "bank-1" })) as never;
DebtsRoute.useSearch = (() => ({ tab: "", editDebt: "", editArhtiya: "" })) as never;
DebtsRoute.useNavigate = (() => () => undefined) as never;

describe("DebtsPage Crop Limit / Revolving Loan & PDF/Excel Export UI", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(emptyData()));
    vi.clearAllMocks();
  });

  it("renders Transfer to Account, Pay Interest Only & Settle Limit with mandatory accounts *, Used vs Available tracking, post-settlement Re-issue, and loan-only Edit", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        accounts: [
          { id: "bank-1", name: "Farm Checking", type: "checking", openingBalance: 25000 },
          { id: "cash-1", name: "Farm Cash", type: "cash", openingBalance: 5000 },
        ],
      }),
    );

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const cropTab = await screen.findByRole("tab", { name: /Crop Limit \/ Revolving/i });
    fireEvent.click(cropTab);

    // Open New Crop Limit modal via section "+" button
    fireEvent.click(screen.getAllByRole("button", { name: /Add Crop Limit/i })[0]!);

    // Verify Cash toggle was removed and 10-year revolving term defaults automatically
    expect(screen.queryByLabelText(/Include available limit in Total Cash\/Balance/i)).toBeNull();
    expect((screen.getByLabelText(/Revolving Term \(Years\)/i) as HTMLInputElement).value).toBe(
      "10",
    );

    // Add a Crop Limit
    fireEvent.change(screen.getByLabelText(/Limit Name/i), {
      target: { value: "Rabi KCC" },
    });
    fireEvent.change(screen.getByLabelText(/Total Sanctioned Limit/i), {
      target: { value: "10000" }, // $10,000
    });
    fireEvent.change(screen.getByLabelText(/Start Date/i), {
      target: { value: "2026-01-01" },
    });
    expect((screen.getByLabelText(/Expiry \/ Renewal Date/i) as HTMLInputElement).value).toBe(
      "2036-01-01",
    );
    const depositSelect = document.getElementById("crop-immediate-account") as HTMLSelectElement;
    expect(depositSelect).toHaveAttribute("required");
    fireEvent.change(depositSelect, { target: { value: "bank-1" } });
    fireEvent.change(document.getElementById("crop-immediate-amount")!, {
      target: { value: "0" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: /Add Crop Limit/i }).at(-1)!);

    expect(await screen.findByText("Rabi KCC")).toBeInTheDocument();
    expect(screen.getByText("10-Year Revolving")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Limit Summary" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Action Controls" })).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Individual Transaction History" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Total Sanctioned Limit").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Available Remaining Limit").length).toBeGreaterThan(0);

    // Fresh limit has Used = 0, Available = $10,000 -> Transfer enabled, Pay Interest & Settle disabled, Re-issue hidden
    expect(screen.queryByRole("button", { name: /Settle & Renew Limit/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Transfer to Account/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Pay Interest Only/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeDisabled();
    expect(screen.queryByRole("button", { name: /^Re-issue$/i })).not.toBeInTheDocument();

    // 1) Transfer to Account ($10,000) with mandatory Deposit To Account *
    fireEvent.click(screen.getByRole("button", { name: /Transfer to Account/i }));
    const transferSubmit = screen.getAllByRole("button", { name: /Transfer to Account/i }).at(-1)!;
    expect(transferSubmit).toBeDisabled(); // blocked when Deposit To Account * empty
    expect(screen.getByLabelText(/Deposit To Account/i)).toHaveAttribute("required");

    // Exceeding available limit blocks submit
    fireEvent.change(screen.getByLabelText(/Transfer Amount/i), { target: { value: "12000" } });
    fireEvent.change(screen.getByLabelText(/Deposit To Account/i), { target: { value: "bank-1" } });
    expect(transferSubmit).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Transfer Amount/i), { target: { value: "10000" } });
    expect(transferSubmit).toBeEnabled();
    fireEvent.click(transferSubmit);

    // After transferring $10,000 -> Farm Checking 25k -> 35k, Transfer disabled, Pay Interest & Settle enabled
    expect(await screen.findByText("Transferred to Account")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Transfer to Account/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Pay Interest Only/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeEnabled();

    // 2) Pay Interest Only: mandatory Pay From Account * blocks submission until account chosen
    fireEvent.click(screen.getByRole("button", { name: /Pay Interest Only/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-07-01" } });
    fireEvent.change(screen.getByLabelText(/Interest Payment Amount/i), {
      target: { value: "450" }, // $450
    });
    const payButtons = screen.getAllByRole("button", { name: /Pay Interest Only/i });
    const submitInterestBtn = payButtons[payButtons.length - 1]!;
    expect(submitInterestBtn).toBeDisabled(); // blocked when Pay From Account empty
    expect(screen.getByLabelText(/Pay From Account/i)).toHaveAttribute("required");

    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    expect(submitInterestBtn).toBeEnabled();
    fireEvent.click(submitInterestBtn);

    expect((await screen.findAllByText(/9\.00%/)).length).toBeGreaterThan(0);

    // 3) Settle Limit: partial installment ($4,000) capped at used $10,000 with mandatory Pay From Account *
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));
    const settlePrincipalInput = screen.getByLabelText(
      /Settle Principal Amount/i,
    ) as HTMLInputElement;
    expect(settlePrincipalInput.value).toBe("10000");

    // Exceeding used principal blocks submit
    fireEvent.change(settlePrincipalInput, { target: { value: "12000" } });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    const settleSubmit1 = screen.getAllByRole("button", { name: /^Settle Limit$/i }).at(-1)!;
    expect(settleSubmit1).toBeDisabled();

    // Valid partial installment: $4,000 principal + $100 interest
    fireEvent.change(settlePrincipalInput, { target: { value: "4000" } });
    fireEvent.change(screen.getByLabelText(/Remaining Interest Amount/i), {
      target: { value: "100" },
    });
    expect(settleSubmit1).toBeEnabled();
    fireEvent.click(settleSubmit1);

    // After partial settlement: used is $6,000.00, Settle Limit & Transfer stay enabled, Re-issue hidden
    expect((await screen.findAllByText("$6,000.00")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Transfer to Account/i })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /^Re-issue$/i })).not.toBeInTheDocument();

    // 4) Edit button on payment row opens loan-only edit dialog (no Category/Merchant fields) & recalculates balances
    const editPaymentBtns = screen.getAllByRole("button", { name: /Edit payment/i });
    expect(editPaymentBtns).toHaveLength(3);
    // Edit the latest settlement payment ($4,000 -> $5,000, move to cash-1)
    fireEvent.click(editPaymentBtns[0]!);
    expect(await screen.findByText(/Edit Loan Settlement Payment/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Category/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Description/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Settle Principal Amount/i), {
      target: { value: "5000" }, // $5,000
    });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "cash-1" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));

    // Used principal drops to $5,000.00; Farm Checking has +10k -450 = 34550, Farm Cash has -100
    expect((await screen.findAllByText("$5,000.00")).length).toBeGreaterThan(0);
    const afterEditSaved = JSON.parse(
      localStorage.getItem("ledgerly:data:v1") ?? "{}",
    ) as FinanceData;
    expect(accountBalance(afterEditSaved, "bank-1")).toBe(34550);
    expect(accountBalance(afterEditSaved, "cash-1")).toBe(-100);

    // 5) Pay remaining $5,000 in full -> Settle Limit & Pay Interest Only disable & Re-issue activates
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));
    const settlePrincipalInput2 = screen.getByLabelText(
      /Settle Principal Amount/i,
    ) as HTMLInputElement;
    expect(settlePrincipalInput2.value).toBe("5000");
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /^Settle Limit$/i }).at(-1)!);

    expect((await screen.findAllByText("Settled")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Pay Interest Only/i })).toBeDisabled();
    const reissueBtn = screen.getByRole("button", { name: /^Re-issue$/i });
    expect(reissueBtn).toBeEnabled();

    // 6) Re-issue starts Cycle #2 with Used $0.00 and Available $10,000.00
    fireEvent.click(reissueBtn);
    expect(await screen.findByText("Cycle #2")).toBeInTheDocument();
    expect(screen.getAllByText("$10,000.00").length).toBeGreaterThan(0);
    expect(screen.queryByText("$20,000.00")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Re-issue$/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Transfer to Account/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeDisabled();
  });

  it("logs separate individual transactions in Transactions list for transfer, interest, and settlement entries", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        accounts: [
          { id: "bank-1", name: "Farm Checking", type: "checking", openingBalance: 25000 },
        ],
        cropLimits: [
          {
            id: "cl-ui",
            name: "Kharif KCC",
            sanctionedLimit: 10000,
            usedPrincipal: 0,
            principalLimit: 0,
            cycleMonths: 12,
            startDate: "2026-01-01",
            interestStartDate: "2026-01-01",
            includeInTotal: false,
            status: "active",
            cycleNumber: 1,
            payments: [],
          },
        ],
      }),
    );

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("tab", { name: /Crop Limit \/ Revolving/i }));

    // 0) Transfer $10,000 to Farm Checking
    fireEvent.click(screen.getByRole("button", { name: /Transfer to Account/i }));
    const dialogEl = screen.getByRole("dialog");
    const modalFooter = screen.getByTestId("crop-modal-footer");
    expect(dialogEl.className).toContain("overflow-hidden");
    expect(dialogEl.className).toContain("max-h-[85dvh]");
    expect(screen.getByTestId("crop-modal-scroll-body").className).toContain("overflow-y-auto");
    expect(modalFooter.className).toContain("sticky");
    expect(modalFooter.className).toContain("bottom-0");
    fireEvent.change(screen.getByLabelText(/Transfer Date/i), { target: { value: "2026-01-05" } });
    fireEvent.change(screen.getByLabelText(/Transfer Time/i), { target: { value: "08:30" } });
    fireEvent.change(screen.getByLabelText(/Deposit To Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Transfer to Account/i }).at(-1)!);

    // 1st Interest Only payment
    fireEvent.click(screen.getByRole("button", { name: /Pay Interest Only/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-07-01" } });
    fireEvent.change(screen.getByLabelText(/Payment Time/i), { target: { value: "09:15" } });
    fireEvent.change(screen.getByLabelText(/Interest Payment Amount/i), {
      target: { value: "450" },
    });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Pay Interest Only/i }).at(-1)!);

    // 2nd Interest Only payment
    fireEvent.click(screen.getByRole("button", { name: /Pay Interest Only/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-07-02" } });
    fireEvent.change(screen.getByLabelText(/Payment Time/i), { target: { value: "11:45" } });
    fireEvent.change(screen.getByLabelText(/Interest Payment Amount/i), {
      target: { value: "120" },
    });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Pay Interest Only/i }).at(-1)!);

    // Full settlement
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-12-31" } });
    fireEvent.change(screen.getByLabelText(/Payment Time/i), { target: { value: "16:20" } });
    fireEvent.change(screen.getByLabelText(/Remaining Interest Amount/i), {
      target: { value: "300" },
    });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /^Settle Limit$/i }).at(-1)!);

    // Verify all 4 separate entries appear in Transactions list
    expect(await screen.findByText("4 of 4 shown")).toBeInTheDocument();
    expect(screen.getByText("Crop Limit Transfer")).toBeInTheDocument();
    expect(screen.getAllByText("Crop Limit Interest")).toHaveLength(2);
    expect(screen.getByText("Crop Limit Settlement")).toBeInTheDocument();
    expect(screen.getAllByText("2026-01-05 · 08:30")).toHaveLength(2);
    expect(screen.getAllByText("2026-07-01 · 09:15")).toHaveLength(2);
    expect(screen.getAllByText("2026-07-02 · 11:45")).toHaveLength(2);
    expect(screen.getAllByText("2026-12-31 · 16:20")).toHaveLength(2);
    expect(screen.getAllByText("$10,000.00").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("+$10,000.00 drawn")).toBeInTheDocument();
    expect(screen.getByText("-$450.00")).toBeInTheDocument();
    expect(screen.getByText("-$120.00")).toBeInTheDocument();
    expect(screen.getByText("-$10,300.00")).toBeInTheDocument();
  });

  it("provides Print / Download PDF in loan, account, and category views and Download Full Report (PDF & Excel) in Accounts, Reports, and Settings", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        accounts: [
          { id: "bank-1", name: "Farm Checking", type: "checking", openingBalance: 12000 },
        ],
        categories: [
          { id: "cat-1", name: "Seeds & Fertilizer", subcategories: [], source: "custom" },
        ],
        debts: [
          {
            id: "d-1",
            name: "Tractor Loan",
            lender: "Agri Bank",
            principal: 50000,
            startingBalance: 25000,
            interestRate: 7.5,
            minimumPayment: 1000,
          },
        ],
        cropLimits: [
          {
            id: "cl-1",
            name: "Kharif KCC",
            sanctionedLimit: 10000,
            usedPrincipal: 0,
            principalLimit: 0,
            cycleMonths: 12,
            startDate: "2026-01-01",
            interestStartDate: "2026-01-01",
            includeInTotal: false,
            status: "active",
            cycleNumber: 1,
            payments: [],
          },
        ],
      }),
    );

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountsPage />
          <AccountDetailPage />
          <CategoriesPage />
          <DebtsPage />
          <ReportsPage />
          <SettingsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // 1) Individual Debt card Print / Download PDF (switch to Standard Debt tab first)
    fireEvent.click(await screen.findByRole("tab", { name: /Standard Debt \/ Loan/i }));
    const debtPdfBtns = await screen.findAllByRole("button", { name: /Print \/ Download PDF/i });
    expect(debtPdfBtns.length).toBeGreaterThanOrEqual(2); // Account detail + Debt card
    fireEvent.click(debtPdfBtns[0]!); // Account detail
    fireEvent.click(debtPdfBtns[1]!); // Debt card
    expect(pdfMocks.downloadAccountPdf).toHaveBeenCalledTimes(1);
    expect(pdfMocks.downloadDebtPdf).toHaveBeenCalledTimes(1);

    // 2) Crop Limit card Print / Download PDF
    fireEvent.click(screen.getByRole("tab", { name: /Crop Limit \/ Revolving/i }));
    const cropPdfBtn = await screen
      .findAllByRole("button", { name: /Print \/ Download PDF/i })
      .then((btns) => btns.at(-1)!);
    fireEvent.click(cropPdfBtn);
    expect(pdfMocks.downloadCropLimitPdf).toHaveBeenCalledTimes(1);

    // 3) Category detail view Print / Download PDF
    fireEvent.click(screen.getByRole("button", { name: /Seeds & Fertilizer/i }));
    const allPdfBtns = await screen.findAllByRole("button", { name: /Print \/ Download PDF/i });
    fireEvent.click(allPdfBtns.at(-1)!);
    expect(pdfMocks.downloadCategoryPdf).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });

    // 4) Download Full Report (PDF & Excel) in Accounts, Reports, and Settings
    const bundleBtns = await screen.findAllByRole("button", {
      name: /Download Full Report \(PDF & Excel\)/i,
    });
    expect(bundleBtns).toHaveLength(3);
    bundleBtns.forEach((btn) => fireEvent.click(btn));
    expect(pdfMocks.downloadFullReportBundle).toHaveBeenCalledTimes(3);
  });

  it("allows changing default currency in Settings, updates formatted values globally, and persists choice", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        debts: [
          {
            id: "d1",
            name: "Tractor Loan",
            lender: "Bank",
            principal: 100000,
            startingBalance: 50000,
            interestRate: 8,
            minimumPayment: 2000,
          },
        ],
      }),
    );

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <SettingsPage />
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("tab", { name: /Standard Debt \/ Loan/i }));
    const select = await screen.findByLabelText(/Default currency/i);
    expect((select as HTMLSelectElement).value).toBe("USD");
    expect(screen.getByTestId("currency-preview")).toHaveTextContent("$123,456.78");
    expect(screen.getByTestId("remaining-Tractor Loan")).toHaveTextContent("$50,000.00");

    // Switch to INR
    fireEvent.change(select, { target: { value: "INR" } });
    expect(screen.getByTestId("currency-preview")).toHaveTextContent("₹1,23,456.78");
    expect(screen.getByTestId("remaining-Tractor Loan")).toHaveTextContent("₹50,000.00");

    // Switch to EUR
    fireEvent.change(select, { target: { value: "EUR" } });
    expect(screen.getByTestId("currency-preview")).toHaveTextContent("€123,456.78");
    expect(screen.getByTestId("remaining-Tractor Loan")).toHaveTextContent("€50,000.00");

    const persisted = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as {
      settings?: { currency?: string };
      debts?: { startingBalance: number }[];
    };
    expect(persisted.settings?.currency).toBe("EUR");
    expect(persisted.debts?.[0]?.startingBalance).toBe(50000);
  });

  it("deducts strictly once on Settle Limit and supports synchronized Delete next to Edit on Crop Loan transfers & payments", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        accounts: [{ id: "bank-1", name: "Farm Checking", type: "checking", openingBalance: 5000 }],
        cropLimits: [
          {
            id: "cl-del",
            name: "Kharif KCC",
            sanctionedLimit: 1000,
            usedPrincipal: 0,
            principalLimit: 0,
            cycleMonths: 6,
            startDate: "2026-01-01",
            interestStartDate: "2026-01-01",
            includeInTotal: false,
            status: "active",
            cycleNumber: 1,
            payments: [],
          },
        ],
      }),
    );

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
          <TransactionsPage />
          <AccountDetailPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("tab", { name: /Crop Limit \/ Revolving/i }));

    // Transfer 1,000 into Farm Checking (5000 -> 6000)
    fireEvent.click(screen.getByRole("button", { name: /Transfer to Account/i }));
    fireEvent.change(screen.getByLabelText(/Deposit To Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Transfer to Account/i }).at(-1)!);

    // Settle full $1,000 used principal from Farm Checking -> deducts strictly once (6000 -> 5000)
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /^Settle Limit$/i }).at(-1)!);

    const afterSettle = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterSettle, "bank-1")).toBe(5000);
    expect(afterSettle.transactions).toHaveLength(2);
    expect(screen.getAllByText("$5,000.00").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeDisabled();

    // Edit settlement principal 1000 -> 500: account balance adjusts by 500 once (5000 -> 5500)
    fireEvent.click(screen.getAllByRole("button", { name: /Edit payment/i })[0]!);
    fireEvent.change(screen.getByLabelText(/Settle Principal Amount/i), {
      target: { value: "500" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));
    const afterEdit = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterEdit, "bank-1")).toBe(5500);
    expect(screen.getAllByText("$5,500.00").length).toBeGreaterThan(0);

    // Delete settlement row -> restores Farm Checking back to 6000, removes settlement tx, re-enables Settle Limit
    fireEvent.click(screen.getAllByRole("button", { name: /Delete payment/i })[0]!);
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/i }));

    expect(await screen.findByText("1 of 1 shown")).toBeInTheDocument();
    const afterDeleteSettle = JSON.parse(
      localStorage.getItem("ledgerly:data:v1") ?? "{}",
    ) as FinanceData;
    expect(accountBalance(afterDeleteSettle, "bank-1")).toBe(6000);
    expect(afterDeleteSettle.cropLimits[0]?.usedPrincipal).toBe(1000);
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeEnabled();

    // Delete transfer row -> restores Farm Checking back to 5000, resets used principal to 0, 0 transactions left
    fireEvent.click(screen.getByRole("button", { name: /Delete payment/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/i }));
    expect(await screen.findByText("0 of 0 shown")).toBeInTheDocument();
    const afterDeleteTransfer = JSON.parse(
      localStorage.getItem("ledgerly:data:v1") ?? "{}",
    ) as FinanceData;
    expect(accountBalance(afterDeleteTransfer, "bank-1")).toBe(5000);
    expect(afterDeleteTransfer.cropLimits[0]?.usedPrincipal).toBe(0);
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeDisabled();
  });

  it("supports Merchant / Commission Agent (Arhtiya) Loan creation, pro-rata interest calc, editing, repayments, and synced delete under Debts & Loans", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        accounts: [
          { id: "bank-1", name: "Farm Checking", type: "checking", openingBalance: 50000 },
        ],
      }),
    );

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Switch to Merchant / Arhtiya Loan inside Debts & Loans tab and click section '+' button
    fireEvent.click(await screen.findByRole("tab", { name: /Merchant \/ Arhtiya Loan/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Add Merchant \/ Arhtiya Loan/i })[0]!);

    fireEvent.change(screen.getByLabelText(/Loan Name/i), {
      target: { value: "Mandi Advance" },
    });
    fireEvent.change(screen.getByLabelText(/Merchant \/ Commission Agent/i), {
      target: { value: "Gill Traders" },
    });
    fireEvent.change(screen.getByLabelText(/Principal Amount/i), {
      target: { value: "100000" }, // $100,000
    });
    fireEvent.change(screen.getByLabelText(/Start Date/i), {
      target: { value: "2026-01-01" },
    });
    fireEvent.change(screen.getByLabelText(/End \/ Settlement Date/i), {
      target: { value: "2026-03-15" }, // exact 73 days
    });
    fireEvent.change(screen.getByLabelText(/Annual Interest Rate/i), {
      target: { value: "10" },
    });

    // Pro-rata simple interest = 100,000 * 10% * 73/365 = 2,000
    expect(screen.getByText(/Exact 73 days pro-rata interest/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/Pro-rata Interest Amount/i) as HTMLInputElement).value).toBe(
      "2000",
    );

    // Verify principal deposit toggle was removed and account dropdown is mandatory *
    expect(screen.queryByLabelText(/Deposit loan principal into selected account/i)).toBeNull();
    const addBtn = screen.getAllByRole("button", { name: /Add Merchant \/ Arhtiya Loan/i }).at(-1)!;
    expect(addBtn).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Deposit To \/ Pay From Account/i), {
      target: { value: "bank-1" },
    });
    expect(addBtn).toBeEnabled();
    fireEvent.click(addBtn);

    expect((await screen.findAllByText("Mandi Advance")).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId("arhtiya-remaining-Mandi Advance")).toHaveTextContent("$102,000.00");
    // Auto-deposited principal once: 50,000 + 100,000 = 150,000
    expect(await screen.findByText("1 of 1 shown")).toBeInTheDocument();
    const afterCreate = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterCreate, "bank-1")).toBe(150000);

    // Record partial repayment of $10,000 principal + $500 interest
    fireEvent.click(screen.getByRole("button", { name: /Record Payment/i }));
    fireEvent.change(screen.getByLabelText(/Principal Payment/i), {
      target: { value: "10000" },
    });
    fireEvent.change(screen.getByLabelText(/Interest Payment/i), {
      target: { value: "500" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: /Record Payment/i }).at(-1)!);

    expect(await screen.findByText("2 of 2 shown")).toBeInTheDocument();
    expect(screen.getByTestId("arhtiya-remaining-Mandi Advance")).toHaveTextContent("$91,500.00");
    const afterPay = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterPay, "bank-1")).toBe(139500);

    // Delete Arhtiya payment -> restores account to 150000 and removes repayment from Transactions list (leaving disbursement)
    fireEvent.click(screen.getByRole("button", { name: /Delete Arhtiya payment/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/i }));

    expect(await screen.findByText("1 of 1 shown")).toBeInTheDocument();
    expect(screen.getByTestId("arhtiya-remaining-Mandi Advance")).toHaveTextContent("$102,000.00");
    const afterDel = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterDel, "bank-1")).toBe(150000);
  });

  it("applies high-visibility unselected tab styling and opens clean non-autofocused Edit modals", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        accounts: [
          { id: "bank-1", name: "Farm Checking", type: "checking", openingBalance: 25000 },
        ],
        debts: [
          {
            id: "d-1",
            name: "Tractor Loan",
            lender: "Agri Bank",
            principal: 50000,
            startingBalance: 25000,
            interestRate: 7.5,
            minimumPayment: 1000,
          },
        ],
        arhtiyaLoans: [
          {
            id: "ar-1",
            name: "Mandi Advance",
            merchantName: "Singh Traders",
            principal: 20000,
            startDate: "2026-01-01",
            endDate: "2026-03-15",
            annualInterestRate: 10,
            interestAmount: 400,
            accountId: "bank-1",
            depositPrincipal: false,
            payments: [],
          },
        ],
        cropLimits: [
          {
            id: "cl-1",
            name: "Kharif KCC",
            sanctionedLimit: 10000,
            usedPrincipal: 0,
            principalLimit: 0,
            cycleMonths: 12,
            startDate: "2026-01-01",
            interestStartDate: "2026-01-01",
            includeInTotal: false,
            status: "active",
            cycleNumber: 1,
            payments: [],
          },
        ],
        transactions: [
          {
            id: "tx-1",
            accountId: "bank-1",
            date: "2026-02-01",
            description: "Diesel purchase",
            kind: "expense",
            amount: 250,
            splits: [],
            tags: [],
            includeInTotal: true,
          },
        ],
      }),
    );

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Unified 3-tab selector defaults to Crop Limit, and unselected tabs have high-visibility dark borders
    const cropTab = await screen.findByRole("tab", { name: /Crop Limit \/ Revolving/i });
    const standardTab = screen.getByRole("tab", { name: /Standard Debt \/ Loan/i });
    const arhtiyaTab = screen.getByRole("tab", { name: /Merchant \/ Arhtiya Loan/i });
    expect(cropTab).toHaveAttribute("aria-selected", "true");
    for (const tab of [standardTab, arhtiyaTab]) {
      expect(tab).toHaveAttribute("aria-selected", "false");
      expect(tab.className).toContain("border-2");
      expect(tab.className).toContain("border-slate-600");
      expect(tab.className).toContain("bg-slate-200");
      expect(tab.className).toContain("text-slate-900");
      expect(tab.className).toContain("font-semibold");
    }

    // Edit Crop Limit -> opens pre-filled modal without auto-focusing select/input
    fireEvent.click(screen.getAllByRole("button", { name: /^Edit$/i })[0]!);
    expect(((await screen.findByLabelText(/Limit Name/i)) as HTMLInputElement).value).toBe(
      "Kharif KCC",
    );
    expect(document.activeElement?.tagName).not.toBe("SELECT");
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Switch to Merchant / Arhtiya Loan tab & Edit -> opens pre-filled modal without select autofocus
    fireEvent.click(arhtiyaTab);
    fireEvent.click(screen.getAllByRole("button", { name: /^Edit$/i })[0]!);
    expect(((await screen.findByLabelText(/Loan Name/i)) as HTMLInputElement).value).toBe(
      "Mandi Advance",
    );
    expect(document.activeElement?.tagName).not.toBe("SELECT");
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Switch to Standard Debt tab & Edit -> opens pre-filled modal without select autofocus
    fireEvent.click(standardTab);
    fireEvent.click(screen.getAllByRole("button", { name: /^Edit$/i })[0]!);
    expect(((await screen.findByLabelText(/^Name/i)) as HTMLInputElement).value).toBe(
      "Tractor Loan",
    );
    expect(document.activeElement?.tagName).not.toBe("SELECT");
    fireEvent.click(screen.getByRole("button", { name: /^Cancel$/i }));

    // Edit regular Transaction -> click row to open details, click Edit -> opens modal without select autofocus
    fireEvent.click(screen.getByText(/Farm Checking/i, { selector: "p" }).closest("button")!);
    const dialogEditBtn = await screen.findByRole("button", { name: /^Edit$/i });
    fireEvent.click(dialogEditBtn);
    await screen.findByLabelText(/Transaction type/i);
    expect(document.activeElement?.tagName).not.toBe("SELECT");
  });

  it("supports Set as Default on Debts & Loans tabs using ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ in Punjabi", async () => {
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const cropTab = await screen.findByRole("tab", { name: /Crop Limit \/ Revolving/i });
    expect(cropTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("debts-default-badge")).toHaveTextContent("Default");

    // Switch to Standard Debt / Loan -> shows Set as Default button -> save & remount
    fireEvent.click(screen.getByRole("tab", { name: /Standard Debt \/ Loan/i }));
    const setDefaultBtn = screen.getByRole("button", { name: /Set as Default/i });
    fireEvent.click(setDefaultBtn);
    expect(localStorage.getItem("ledgerly:debts:default-tab:v1")).toBe("standard");
    expect(screen.getByTestId("debts-default-badge")).toHaveTextContent("Default");

    cleanup();
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    expect(await screen.findByRole("tab", { name: /Standard Debt \/ Loan/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByTestId("debts-default-badge")).toHaveTextContent("Default");

    // Switch to Punjabi and set Arhtiya Loan as default using ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ
    cleanup();
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        settings: { ...emptyData().settings, language: "pa" },
      }),
    );
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    expect(screen.getByTestId("debts-default-badge")).toHaveTextContent("ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ");
    fireEvent.click(screen.getByRole("tab", { name: /ਵਪਾਰੀ \/ ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ/i }));
    fireEvent.click(screen.getByRole("button", { name: /ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ ਵਜੋਂ ਸੈੱਟ ਕਰੋ/i }));
    expect(localStorage.getItem("ledgerly:debts:default-tab:v1")).toBe("arhtiya");
    expect(screen.getByTestId("debts-default-badge")).toHaveTextContent("ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ");
  });

  it("renders complete Punjabi UI across all pages with ਮੁੱਖ ਪੰਨਾ for Dashboard and leaves user-entered values untouched", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        settings: { ...emptyData().settings, language: "pa" },
        accounts: [{ id: "bank-1", name: "HDFC Kisan", type: "checking", openingBalance: 15000 }],
        categories: [{ id: "cat-1", name: "Custom Seeds", subcategories: [], source: "custom" }],
        stock: [{ id: "st-1", name: "Urea 50kg", unit: "bags", quantity: 12 }],
        cropLimits: [
          {
            id: "cl-pa",
            name: "Kharif KCC",
            sanctionedLimit: 10000,
            usedPrincipal: 2000,
            principalLimit: 2000,
            cycleMonths: 12,
            startDate: "2026-01-01",
            interestStartDate: "2026-01-01",
            includeInTotal: false,
            status: "active",
            cycleNumber: 1,
            payments: [],
          },
        ],
        arhtiyaLoans: [
          {
            id: "ar-1",
            name: "Mandi Advance",
            merchantName: "Gill Commission Agents",
            principal: 20000,
            startDate: "2026-01-01",
            endDate: "2026-03-15",
            annualInterestRate: 10,
            interestAmount: 400,
            accountId: "bank-1",
            depositPrincipal: false,
            payments: [],
          },
        ],
        transactions: [
          {
            id: "tx-1",
            accountId: "bank-1",
            date: "2026-03-01",
            description: "Bought urea bags",
            comment: "Bought urea bags",
            kind: "expense",
            amount: 500,
            splits: [{ categoryId: "cat-1", amount: 500 }],
            tags: [],
            includeInTotal: true,
          },
        ],
      }),
    );

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DashboardPage />
          <CategoriesPage />
          <DebtsPage />
          <BudgetsPage />
          <ReportsPage />
          <StockPage />
          <TrashPage />
          <SettingsPage />
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Dashboard uses ਮੁੱਖ ਪੰਨਾ; all 6 remaining routes + Debts use Punjabi UI strings
    expect(await screen.findByRole("heading", { name: "ਮੁੱਖ ਪੰਨਾ" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ਸ਼੍ਰੇਣੀਆਂ" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ਬਜਟ" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ਰਿਪੋਰਟਾਂ" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "ਸਟਾਕ" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { name: "ਰੱਦੀ" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("heading", { name: "ਸੈਟਿੰਗਾਂ" })).toBeInTheDocument();
    expect(screen.getAllByText(/10-ਸਾਲਾ ਰਿਵਾਲਵਿੰਗ ਮਿਆਦ/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("tab", { name: /ਫਸਲ ਲਿਮਿਟ \/ ਰਿਵਾਲਵਿੰਗ/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /ਆਮ ਕਰਜ਼ਾ \/ ਲੋਨ/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /ਵਪਾਰੀ \/ ਆੜ੍ਹਤੀਆ ਕਰਜ਼ਾ/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ਖਾਤੇ ਵਿੱਚ ਟ੍ਰਾਂਸਫਰ ਕਰੋ/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ਸਿਰਫ਼ ਵਿਆਜ ਭਰੋ/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ਲਿਮਿਟ ਨਿਪਟਾਓ/i })).toBeInTheDocument();
    expect(screen.getAllByText("ਪਹਿਲਾਂ ਤੋਂ ਚੁਣਿਆ").length).toBeGreaterThan(0);

    // Ensure "ਡਿਫਾਲਟ" never appears anywhere
    expect(document.body.textContent).not.toContain("ਡਿਫਾਲਟ");

    // Ensure user-entered strings remain untouched
    expect(screen.getAllByText("HDFC Kisan").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Custom Seeds").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Urea 50kg").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Kharif KCC").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Bought urea bags/).length).toBeGreaterThan(0);
  });
});
