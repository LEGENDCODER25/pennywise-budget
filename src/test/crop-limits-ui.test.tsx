import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { Route as AccountsRoute } from "@/routes/accounts";
import { Route as AccountDetailRoute } from "@/routes/accounts_.$accountId";
import { Route as CategoriesRoute } from "@/routes/categories";
import { Route as DebtsRoute } from "@/routes/debts";
import { Route as ReportsRoute } from "@/routes/reports";
import { Route as SettingsRoute } from "@/routes/settings";
import { Route as TransactionsRoute } from "@/routes/transactions";
import { FinanceProvider } from "@/lib/finance-store";
import { accountBalance, emptyData, setActiveCurrency, type FinanceData } from "@/lib/finance";

const pdfMocks = vi.hoisted(() => ({
  downloadAccountPdf: vi.fn(async () => undefined),
  downloadCropLimitPdf: vi.fn(async () => undefined),
  downloadDebtPdf: vi.fn(async () => undefined),
  downloadCategoryPdf: vi.fn(async () => undefined),
  downloadFullReportBundle: vi.fn(async () => undefined),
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

const DebtsPage = DebtsRoute.options.component as ComponentType;
const SettingsPage = SettingsRoute.options.component as ComponentType;
const TransactionsPage = TransactionsRoute.options.component as ComponentType;
const AccountsPage = AccountsRoute.options.component as ComponentType;
const AccountDetailPage = AccountDetailRoute.options.component as ComponentType;
const CategoriesPage = CategoriesRoute.options.component as ComponentType;
const ReportsPage = ReportsRoute.options.component as ComponentType;

TransactionsRoute.useSearch = (() => ({ account: "", category: "", tag: "" })) as never;
TransactionsRoute.useNavigate = (() => () => undefined) as never;
AccountsRoute.useSearch = (() => ({})) as never;
AccountsRoute.useNavigate = (() => () => undefined) as never;
AccountDetailRoute.useParams = (() => ({ accountId: "bank-1" })) as never;

describe("DebtsPage Crop Limit / Revolving Loan & PDF/Excel Export UI", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(emptyData()));
    vi.clearAllMocks();
  });

  it("renders standalone Pay Interest Only & Settle Limit with mandatory Pay From Account *, partial installments, post-settlement Re-issue, and loan-only payment Edit", async () => {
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

    const cropTab = await screen.findByRole("tab", { name: /Crop Limit \/ Revolving Loan/i });
    fireEvent.click(cropTab);

    // Add a Crop Limit
    fireEvent.change(screen.getByLabelText(/Limit Name/i), {
      target: { value: "Rabi KCC" },
    });
    fireEvent.change(screen.getByLabelText(/Principal Limit/i), {
      target: { value: "1000000" }, // $10,000.00
    });
    fireEvent.change(screen.getByLabelText(/Start Date/i), {
      target: { value: "2026-01-01" },
    });
    fireEvent.click(screen.getByLabelText(/Include limit amount in Total Cash\/Balance/i));
    fireEvent.click(screen.getByRole("button", { name: /Add Crop Limit/i }));

    expect(await screen.findByText("Rabi KCC")).toBeInTheDocument();

    // Standalone buttons: NO "Settle & Renew Limit", YES "Pay Interest Only" + "Settle Limit", NO "Re-issue" yet
    expect(screen.queryByRole("button", { name: /Settle & Renew Limit/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pay Interest Only/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /^Re-issue$/i })).not.toBeInTheDocument();

    // 1) Pay Interest Only: mandatory Pay From Account * blocks submission until account chosen
    fireEvent.click(screen.getByRole("button", { name: /Pay Interest Only/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-07-01" } });
    fireEvent.change(screen.getByLabelText(/Interest Payment Amount/i), {
      target: { value: "45000" }, // $450.00
    });
    const payButtons = screen.getAllByRole("button", { name: /Pay Interest Only/i });
    const submitInterestBtn = payButtons[payButtons.length - 1]!;
    expect(submitInterestBtn).toBeDisabled(); // blocked when Pay From Account empty
    expect(screen.getByLabelText(/Pay From Account/i)).toHaveAttribute("required");

    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    expect(submitInterestBtn).toBeEnabled();
    fireEvent.click(submitInterestBtn);

    expect((await screen.findAllByText(/9\.00%/)).length).toBeGreaterThan(0);

    // 2) Settle Limit: partial installment ($4,000) capped at remaining $10,000 with mandatory Pay From Account *
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));
    const settlePrincipalInput = screen.getByLabelText(
      /Settle Principal Amount/i,
    ) as HTMLInputElement;
    expect(settlePrincipalInput.value).toBe("10000.00");

    // Exceeding remaining principal blocks submit
    fireEvent.change(settlePrincipalInput, { target: { value: "1200000" } });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    const settleSubmit1 = screen.getAllByRole("button", { name: /^Settle Limit$/i }).at(-1)!;
    expect(settleSubmit1).toBeDisabled();

    // Valid partial installment: $4,000 principal + $100 interest
    fireEvent.change(settlePrincipalInput, { target: { value: "400000" } });
    fireEvent.change(screen.getByLabelText(/Remaining Interest Amount/i), {
      target: { value: "10000" },
    });
    expect(settleSubmit1).toBeEnabled();
    fireEvent.click(settleSubmit1);

    // After partial settlement: remaining balance is $6,000.00, Settle Limit stays enabled, Re-issue stays hidden
    expect((await screen.findAllByText("$6,000.00")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeEnabled();
    expect(screen.queryByRole("button", { name: /^Re-issue$/i })).not.toBeInTheDocument();

    // 3) Edit button on payment row opens loan-only edit dialog (no Category/Merchant fields) & recalculates balances
    const editPaymentBtns = screen.getAllByRole("button", { name: /Edit payment/i });
    expect(editPaymentBtns).toHaveLength(2);
    // Edit the latest settlement payment ($4,000 -> $5,000, move to cash-1)
    fireEvent.click(editPaymentBtns[0]!);
    expect(await screen.findByText(/Edit Loan Settlement Payment/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Category/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Description/i)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Settle Principal Amount/i), {
      target: { value: "500000" }, // $5,000.00
    });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "cash-1" } });
    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));

    // Remaining principal drops to $5,000.00; Farm Checking only has -$450, Farm Cash has -$5,100
    expect((await screen.findAllByText("$5,000.00")).length).toBeGreaterThan(0);
    const afterEditSaved = JSON.parse(
      localStorage.getItem("ledgerly:data:v1") ?? "{}",
    ) as FinanceData;
    expect(accountBalance(afterEditSaved, "bank-1")).toBe(24550);
    expect(accountBalance(afterEditSaved, "cash-1")).toBe(-100);

    // 4) Pay remaining $5,000.00 in full -> Settle Limit disables immediately & Re-issue activates
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));
    const settlePrincipalInput2 = screen.getByLabelText(
      /Settle Principal Amount/i,
    ) as HTMLInputElement;
    expect(settlePrincipalInput2.value).toBe("5000.00");
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /^Settle Limit$/i }).at(-1)!);

    expect(await screen.findByText("Remaining Balance")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Pay Interest Only/i })).toBeDisabled();
    const reissueBtn = screen.getByRole("button", { name: /^Re-issue$/i });
    expect(reissueBtn).toBeEnabled();

    // 5) Re-issue restores principal from 0 back to $10,000.00 (never doubling)
    fireEvent.click(reissueBtn);
    expect(await screen.findByText("Cycle #2")).toBeInTheDocument();
    expect(screen.getAllByText("$10,000.00").length).toBeGreaterThan(0);
    expect(screen.queryByText("$20,000.00")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Re-issue$/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeEnabled();
  });

  it("logs separate individual transactions in Transactions list for each interest & settlement entry", async () => {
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
            principalLimit: 10000,
            sanctionedLimit: 10000,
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

    fireEvent.click(await screen.findByRole("tab", { name: /Crop Limit \/ Revolving Loan/i }));

    // 1st Interest Only payment
    fireEvent.click(screen.getByRole("button", { name: /Pay Interest Only/i }));
    const dialogEl = screen.getByRole("dialog");
    const modalFooter = screen.getByTestId("crop-modal-footer");
    expect(dialogEl.className).toContain("overflow-y-auto");
    expect(dialogEl.className).toContain("max-h-[85vh]");
    expect(modalFooter.className).toContain("sticky");
    expect(modalFooter.className).toContain("bottom-0");
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-07-01" } });
    fireEvent.change(screen.getByLabelText(/Payment Time/i), { target: { value: "09:15" } });
    fireEvent.change(screen.getByLabelText(/Interest Payment Amount/i), {
      target: { value: "45000" },
    });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Pay Interest Only/i }).at(-1)!);

    // 2nd Interest Only payment
    fireEvent.click(screen.getByRole("button", { name: /Pay Interest Only/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-07-02" } });
    fireEvent.change(screen.getByLabelText(/Payment Time/i), { target: { value: "11:45" } });
    fireEvent.change(screen.getByLabelText(/Interest Payment Amount/i), {
      target: { value: "12000" },
    });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /Pay Interest Only/i }).at(-1)!);

    // Full settlement
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-12-31" } });
    fireEvent.change(screen.getByLabelText(/Payment Time/i), { target: { value: "16:20" } });
    fireEvent.change(screen.getByLabelText(/Remaining Interest Amount/i), {
      target: { value: "30000" },
    });
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /^Settle Limit$/i }).at(-1)!);

    // Verify all 3 separate entries appear in Transactions list (and timestamps appear in both Crop Limit history + Transactions)
    expect(await screen.findByText("3 of 3 shown")).toBeInTheDocument();
    expect(screen.getAllByText("Crop Limit Interest")).toHaveLength(2);
    expect(screen.getByText("Crop Limit Settlement")).toBeInTheDocument();
    expect(screen.getAllByText("2026-07-01 · 09:15")).toHaveLength(2);
    expect(screen.getAllByText("2026-07-02 · 11:45")).toHaveLength(2);
    expect(screen.getAllByText("2026-12-31 · 16:20")).toHaveLength(2);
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
            principalLimit: 10000,
            sanctionedLimit: 10000,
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

    // 1) Individual Debt card Print / Download PDF
    const debtPdfBtns = await screen.findAllByRole("button", { name: /Print \/ Download PDF/i });
    expect(debtPdfBtns.length).toBeGreaterThanOrEqual(2); // Account detail + Debt card
    fireEvent.click(debtPdfBtns[0]!); // Account detail
    fireEvent.click(debtPdfBtns[1]!); // Debt card
    expect(pdfMocks.downloadAccountPdf).toHaveBeenCalledTimes(1);
    expect(pdfMocks.downloadDebtPdf).toHaveBeenCalledTimes(1);

    // 2) Crop Limit card Print / Download PDF
    fireEvent.click(screen.getByRole("tab", { name: /Crop Limit \/ Revolving Loan/i }));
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

  it("deducts strictly once on Settle Limit and supports synchronized Delete next to Edit on Crop Loan payments", async () => {
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({
        ...emptyData(),
        accounts: [{ id: "bank-1", name: "Farm Checking", type: "checking", openingBalance: 5000 }],
        cropLimits: [
          {
            id: "cl-del",
            name: "Kharif KCC",
            principalLimit: 1000,
            sanctionedLimit: 1000,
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

    fireEvent.click(await screen.findByRole("tab", { name: /Crop Limit \/ Revolving Loan/i }));

    // Settle full ₹/$1,000 limit from Farm Checking
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));
    fireEvent.change(screen.getByLabelText(/Pay From Account/i), { target: { value: "bank-1" } });
    fireEvent.click(screen.getAllByRole("button", { name: /^Settle Limit$/i }).at(-1)!);

    // Strictly single deduction: 5000 - 1000 = 4000 (not 3000)
    const afterSettle = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterSettle, "bank-1")).toBe(4000);
    expect(afterSettle.transactions).toHaveLength(1);
    expect(screen.getAllByText("$4,000.00").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeDisabled();

    // Edit settlement principal 1000 -> 500: account balance adjusts by 500 once (4000 -> 4500)
    fireEvent.click(screen.getByRole("button", { name: /Edit payment/i }));
    fireEvent.change(screen.getByLabelText(/Settle Principal Amount/i), {
      target: { value: "50000" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Save Changes/i }));
    const afterEdit = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterEdit, "bank-1")).toBe(4500);
    expect(screen.getAllByText("$4,500.00").length).toBeGreaterThan(0);

    // Click Delete button right next to Edit on the payment row, confirm in-app modal
    const delBtn = screen.getByRole("button", { name: /Delete payment/i });
    fireEvent.click(delBtn);
    const confirmModalBtn = await screen.findByRole("button", { name: /^Delete$/i });
    fireEvent.click(confirmModalBtn);

    // Restores Farm Checking back to 5000, deletes tx from Transactions list, re-enables Settle Limit
    expect(await screen.findByText("0 of 0 shown")).toBeInTheDocument();
    const afterDelete = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterDelete, "bank-1")).toBe(5000);
    expect(afterDelete.cropLimits[0]?.principalLimit).toBe(1000);
    expect(screen.getByRole("button", { name: /^Settle Limit$/i })).toBeEnabled();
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

    // Switch to Merchant / Arhtiya Loan inside Debts & Loans tab
    fireEvent.click(await screen.findByRole("button", { name: /Merchant \/ Arhtiya Loan/i }));

    fireEvent.change(screen.getByLabelText(/Loan Name/i), {
      target: { value: "Mandi Advance" },
    });
    fireEvent.change(screen.getByLabelText(/Merchant \/ Commission Agent/i), {
      target: { value: "Gill Traders" },
    });
    fireEvent.change(screen.getByLabelText(/Principal Amount/i), {
      target: { value: "10000000" }, // 100,000.00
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

    // Pro-rata simple interest = 100,000 * 10% * 73/365 = 2,000.00
    expect(screen.getByText(/Exact 73 days pro-rata interest/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/Pro-rata Interest Amount/i) as HTMLInputElement).value).toBe(
      "2000.00",
    );

    // Mandatory Pay From / Deposit To Account * blocks submit until chosen
    const addBtn = screen.getByRole("button", { name: /Add Arhtiya Loan/i });
    expect(addBtn).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Pay From \/ Deposit To Account/i), {
      target: { value: "bank-1" },
    });
    expect(addBtn).toBeEnabled();
    fireEvent.click(addBtn);

    expect(await screen.findByText("Mandi Advance")).toBeInTheDocument();
    expect(screen.getByTestId("arhtiya-remaining-Mandi Advance")).toHaveTextContent("$102,000.00");

    // Record partial repayment of $10,000 principal + $500 interest
    fireEvent.click(screen.getByRole("button", { name: /Record Payment/i }));
    fireEvent.change(screen.getByLabelText(/Principal Payment/i), {
      target: { value: "1000000" },
    });
    fireEvent.change(screen.getByLabelText(/Interest Payment/i), {
      target: { value: "50000" },
    });
    fireEvent.click(screen.getAllByRole("button", { name: /Record Payment/i }).at(-1)!);

    expect(await screen.findByText("1 of 1 shown")).toBeInTheDocument();
    expect(screen.getByTestId("arhtiya-remaining-Mandi Advance")).toHaveTextContent("$91,500.00");
    const afterPay = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterPay, "bank-1")).toBe(39500);

    // Delete Arhtiya payment -> restores account to 50000 and removes from Transactions list
    fireEvent.click(screen.getByRole("button", { name: /Delete Arhtiya payment/i }));
    fireEvent.click(await screen.findByRole("button", { name: /^Delete$/i }));

    expect(await screen.findByText("0 of 0 shown")).toBeInTheDocument();
    expect(screen.getByTestId("arhtiya-remaining-Mandi Advance")).toHaveTextContent("$102,000.00");
    const afterDel = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterDel, "bank-1")).toBe(50000);
  });
});
