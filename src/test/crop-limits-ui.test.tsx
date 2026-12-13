import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { Route as DebtsRoute } from "@/routes/debts";
import { Route as SettingsRoute } from "@/routes/settings";
import { Route as TransactionsRoute } from "@/routes/transactions";
import { FinanceProvider } from "@/lib/finance-store";
import { emptyData, setActiveCurrency } from "@/lib/finance";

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
TransactionsRoute.useSearch = (() => ({ account: "", category: "", tag: "" })) as never;
TransactionsRoute.useNavigate = (() => () => undefined) as never;

describe("DebtsPage Crop Limit / Revolving Loan UI", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(emptyData()));
  });

  it("renders Crop Limit / Revolving Loan, clears balance to 0 on Settle, restores original limit on Re-issue without doubling, and supports Settle & Renew", async () => {
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const cropTab = await screen.findByRole("tab", { name: /Crop Limit \/ Revolving Loan/i });
    expect(cropTab).toBeInTheDocument();
    fireEvent.click(cropTab);

    // Form fields present
    fireEvent.change(screen.getByLabelText(/Limit Name/i), {
      target: { value: "Rabi KCC" },
    });
    const principalInput = screen.getByLabelText(/Principal Limit/i);
    // ATM cents-first: typing 1000000 -> 10000.00
    fireEvent.change(principalInput, { target: { value: "1000000" } });
    fireEvent.change(screen.getByLabelText(/Start Date/i), {
      target: { value: "2026-01-01" },
    });
    // Toggle include in Total Cash/Balance ON
    fireEvent.click(screen.getByLabelText(/Include limit amount in Total Cash\/Balance/i));

    fireEvent.click(screen.getByRole("button", { name: /Add Crop Limit/i }));

    expect(await screen.findByText("Rabi KCC")).toBeInTheDocument();
    expect(screen.getAllByText("$10,000.00").length).toBeGreaterThan(0);

    // Open Pay Interest Only dialog with blank APR -> implied APR auto-calculates
    fireEvent.click(screen.getByRole("button", { name: /Pay Interest Only/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), {
      target: { value: "2026-07-01" },
    });
    // ATM cents-first: 45000 -> 450.00 (6 months on 10,000 -> 9.00% p.a.)
    fireEvent.change(screen.getByLabelText(/Interest Payment Amount/i), {
      target: { value: "45000" },
    });
    expect(screen.getByText("9.00% p.a.")).toBeInTheDocument();

    const submitInterestButtons = screen.getAllByRole("button", { name: /Pay Interest Only/i });
    fireEvent.click(submitInterestButtons[submitInterestButtons.length - 1]!);

    expect((await screen.findAllByText(/9\.00%/)).length).toBeGreaterThan(0);
    expect(screen.getByText(/Reset start → 2026-07-01/)).toBeInTheDocument();

    // 1) Settle Limit -> clears balance down to $0.00
    fireEvent.click(screen.getByRole("button", { name: /Settle & Renew Limit/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Settle Limit$/i }));

    expect(await screen.findByText("Remaining Balance")).toBeInTheDocument();
    expect(screen.getAllByText("$0.00").length).toBeGreaterThanOrEqual(3); // Active Limits, Included in Cash, Remaining Balance
    expect(screen.getByText("Sanctioned $10,000.00")).toBeInTheDocument();

    // 2) Re-issue Limit -> restores balance from $0.00 back to $10,000.00 (never doubling)
    fireEvent.click(screen.getByRole("button", { name: /Re-issue Limit/i }));
    expect(await screen.findByText("Cycle #2")).toBeInTheDocument();
    expect(screen.getAllByText("$10,000.00").length).toBeGreaterThan(0);
    expect(screen.queryByText("$20,000.00")).not.toBeInTheDocument();

    // 3) Settle & Renew Limit -> settles + re-issues Cycle #3 while keeping active balance at $10,000.00
    fireEvent.click(screen.getByRole("button", { name: /Settle & Renew Limit/i }));
    const settleRenewButtons = screen.getAllByRole("button", { name: /Settle & Renew Limit/i });
    fireEvent.click(settleRenewButtons[settleRenewButtons.length - 1]!);

    expect(await screen.findByText("Cycle #3")).toBeInTheDocument();
    expect(screen.queryByText("$20,000.00")).not.toBeInTheDocument();
  });

  it("logs separate individual transactions in the main Transactions list on Pay Interest Only and Settle & Renew Limit", async () => {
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

    // 1st Interest Only payment (linked to Farm Checking)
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
    fireEvent.change(screen.getByLabelText(/Linked Cash \/ Bank Account/i), {
      target: { value: "bank-1" },
    });
    const payButtons1 = screen.getAllByRole("button", { name: /Pay Interest Only/i });
    fireEvent.click(payButtons1[payButtons1.length - 1]!);

    // 2nd Interest Only payment (without linked account)
    fireEvent.click(screen.getByRole("button", { name: /Pay Interest Only/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-07-02" } });
    fireEvent.change(screen.getByLabelText(/Payment Time/i), { target: { value: "11:45" } });
    fireEvent.change(screen.getByLabelText(/Interest Payment Amount/i), {
      target: { value: "12000" },
    });
    const payButtons2 = screen.getAllByRole("button", { name: /Pay Interest Only/i });
    fireEvent.click(payButtons2[payButtons2.length - 1]!);

    // Full Settle & Renew (linked to Farm Checking)
    fireEvent.click(screen.getByRole("button", { name: /Settle & Renew Limit/i }));
    fireEvent.change(screen.getByLabelText(/Payment Date/i), { target: { value: "2026-12-31" } });
    fireEvent.change(screen.getByLabelText(/Payment Time/i), { target: { value: "16:20" } });
    fireEvent.change(screen.getByLabelText(/Remaining Interest Amount/i), {
      target: { value: "30000" },
    });
    fireEvent.change(screen.getByLabelText(/Linked Cash \/ Bank Account/i), {
      target: { value: "bank-1" },
    });
    const settleButtons = screen.getAllByRole("button", { name: /Settle & Renew Limit/i });
    fireEvent.click(settleButtons[settleButtons.length - 1]!);

    // Verify all 3 separate entries appear in Transactions list
    expect(await screen.findByText("3 of 3 shown")).toBeInTheDocument();
    expect(screen.getAllByText("Crop Limit Interest")).toHaveLength(2);
    expect(screen.getByText("Crop Limit Settlement")).toBeInTheDocument();
    expect(screen.getByText("2026-07-01 · 09:15")).toBeInTheDocument();
    expect(screen.getByText("2026-07-02 · 11:45")).toBeInTheDocument();
    expect(screen.getByText("2026-12-31 · 16:20")).toBeInTheDocument();
    expect(screen.getAllByText("Farm Checking").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("No linked account")).toBeInTheDocument();
    expect(screen.getByText("-$450.00")).toBeInTheDocument();
    expect(screen.getByText("-$120.00")).toBeInTheDocument();
    expect(screen.getByText("-$10,300.00")).toBeInTheDocument();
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
});
