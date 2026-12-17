import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { Route as AccountsRoute } from "@/routes/accounts";
import { Route as AccountDetailRoute } from "@/routes/accounts_.$accountId";
import { Route as TransactionsRoute } from "@/routes/transactions";
import { accountBalance, emptyData, setActiveCurrency, type FinanceData } from "@/lib/finance";
import { FinanceProvider } from "@/lib/finance-store";

const exportMocks = vi.hoisted(() => ({
  downloadAccountPdf: vi.fn(async (..._args: unknown[]) => undefined),
  downloadAccountStatementPdf: vi.fn(async (..._args: unknown[]) => undefined),
  downloadFullReportBundle: vi.fn(async (..._args: unknown[]) => undefined),
  downloadPersonLedgerPdf: vi.fn(async (..._args: unknown[]) => undefined),
  exportAccountStatementExcel: vi.fn(async (..._args: unknown[]) => undefined),
  exportPersonLedgerExcel: vi.fn(async (..._args: unknown[]) => undefined),
}));

vi.mock("@/lib/pdf", () => ({
  downloadAccountPdf: exportMocks.downloadAccountPdf,
  downloadAccountStatementPdf: exportMocks.downloadAccountStatementPdf,
  downloadFullReportBundle: exportMocks.downloadFullReportBundle,
  downloadPersonLedgerPdf: exportMocks.downloadPersonLedgerPdf,
}));

vi.mock("@/lib/excel", () => ({
  exportAccountStatementExcel: exportMocks.exportAccountStatementExcel,
  exportPersonLedgerExcel: exportMocks.exportPersonLedgerExcel,
}));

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

const AccountsPage = AccountsRoute.options.component as ComponentType;
const AccountDetailPage = AccountDetailRoute.options.component as ComponentType;
const TransactionsPage = TransactionsRoute.options.component as ComponentType;

AccountsRoute.useSearch = (() => ({})) as never;
AccountsRoute.useNavigate = (() => () => undefined) as never;
TransactionsRoute.useSearch = (() => ({ account: "", category: "", tag: "" })) as never;
TransactionsRoute.useNavigate = (() => () => undefined) as never;

function seedStatementData(language: "en" | "pa" = "en"): FinanceData {
  return {
    ...emptyData(),
    settings: { ...emptyData().settings, language, currency: "USD" },
    accounts: [
      {
        id: "chk",
        name: "Farm Checking",
        type: "checking",
        openingBalance: 2000,
        statementDay: 15,
      },
      {
        id: "cash-flat",
        name: "Petty Cash",
        type: "cash",
        openingBalance: 300,
      },
      {
        id: "cc",
        name: "Agri Card",
        type: "credit",
        openingBalance: 0,
        statementDay: 15,
      },
    ],
    categories: [
      { id: "cat-exp", name: "Inputs", subcategories: [], kind: "expense", source: "custom" },
      { id: "cat-inc", name: "Crop Sales", subcategories: [], kind: "income", source: "custom" },
    ],
    transactions: [
      {
        id: "chk-old",
        accountId: "chk",
        date: "2026-02-10",
        description: "Old Tractor Fuel",
        kind: "expense",
        amount: 100,
        splits: [{ categoryId: "cat-exp", amount: 100 }],
        tags: [],
      },
      {
        id: "chk-new",
        accountId: "chk",
        date: "2026-03-05",
        description: "New Farm Supplies",
        kind: "expense",
        amount: 250,
        splits: [{ categoryId: "cat-exp", amount: 250 }],
        tags: [],
      },
      {
        id: "cash-1",
        accountId: "cash-flat",
        date: "2026-03-05",
        description: "Loose Cash Spend",
        kind: "expense",
        amount: 40,
        splits: [{ categoryId: "cat-exp", amount: 40 }],
        tags: [],
      },
      {
        id: "cc-c1-a",
        accountId: "cc",
        date: "2026-02-20",
        description: "Card Seeds",
        kind: "expense",
        amount: 300,
        splits: [{ categoryId: "cat-exp", amount: 300 }],
        tags: [],
      },
      {
        id: "cc-c1-b",
        accountId: "cc",
        date: "2026-03-10",
        description: "Card Fertilizer",
        kind: "expense",
        amount: 200,
        splits: [{ categoryId: "cat-exp", amount: 200 }],
        tags: [],
      },
      {
        id: "cc-c2-a",
        accountId: "cc",
        date: "2026-03-20",
        description: "Card Diesel",
        kind: "expense",
        amount: 120,
        splits: [{ categoryId: "cat-exp", amount: 120 }],
        tags: [],
      },
    ],
  };
}

describe("Monthly Statement Grouping, Exports, and Credit Card Statement Payments", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("adds Monthly Statement Day (1–31) to bank/cash accounts, groups statements with Expand/Collapse All, exports per-statement PDF/Excel, and keeps accounts without statement day flat", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedStatementData("en")));

    // 1. AccountsPage shows "Monthly Statement Day (1–31)" for Checking / Savings / Cash
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /^Add account$/i }));
    const stmtInput = await screen.findByLabelText(/Monthly Statement Day \(1–31\)/i);
    fireEvent.change(screen.getByLabelText(/^Name/i), { target: { value: "Cash Box" } });
    fireEvent.change(screen.getByLabelText(/^Type/i), { target: { value: "cash" } });
    expect(screen.getByLabelText(/Monthly Statement Day \(1–31\)/i)).toBeInTheDocument();
    fireEvent.change(stmtInput, { target: { value: "31" } });
    fireEvent.click(screen.getAllByRole("button", { name: /^Add account$/i }).at(-1)!);

    const savedAfterAcc = JSON.parse(
      localStorage.getItem("ledgerly:data:v1") ?? "{}",
    ) as FinanceData;
    expect(savedAfterAcc.accounts.find((a) => a.name === "Cash Box")?.statementDay).toBe(31);

    // 2. Account WITHOUT statementDay keeps flat list without statement headers or Expand/Collapse All
    cleanup();
    AccountDetailRoute.useParams = (() => ({ accountId: "cash-flat" })) as never;
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountDetailPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    expect(await screen.findByText("Loose Cash Spend")).toBeInTheDocument();
    expect(screen.queryByTestId("statement-cycles-list")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Expand All/i })).not.toBeInTheDocument();

    // 3. Bank account WITH statementDay groups cycles (newest expanded, older collapsed) + Expand/Collapse All + PDF/Excel exports
    cleanup();
    AccountDetailRoute.useParams = (() => ({ accountId: "chk" })) as never;
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountDetailPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const cyclesContainer = await screen.findByTestId("statement-cycles-list");
    expect(within(cyclesContainer).getByText("2026-02-16 – 2026-03-15")).toBeInTheDocument();
    expect(within(cyclesContainer).getByText("2026-01-16 – 2026-02-15")).toBeInTheDocument();

    // Newest cycle expanded by default, older collapsed by default
    expect(screen.getByText("New Farm Supplies")).toBeInTheDocument();
    expect(screen.queryByText("Old Tractor Fuel")).not.toBeInTheDocument();

    // Expand All opens older cycle
    fireEvent.click(screen.getByRole("button", { name: /Expand All/i }));
    expect(screen.getByText("Old Tractor Fuel")).toBeInTheDocument();

    // Collapse All hides both cycles
    fireEvent.click(screen.getByRole("button", { name: /Collapse All/i }));
    expect(screen.queryByText("New Farm Supplies")).not.toBeInTheDocument();
    expect(screen.queryByText("Old Tractor Fuel")).not.toBeInTheDocument();

    // Per-statement PDF & Excel buttons inside statement header
    fireEvent.click(
      screen.getByRole("button", {
        name: /Download statement PDF for 2026-02-16 – 2026-03-15/i,
      }),
    );
    expect(exportMocks.downloadAccountStatementPdf).toHaveBeenCalledTimes(1);
    expect(exportMocks.downloadAccountStatementPdf.mock.calls[0]?.[2]).toMatchObject({
      startDate: "2026-02-16",
      endDate: "2026-03-15",
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: /Download statement Excel for 2026-02-16 – 2026-03-15/i,
      }),
    );
    expect(exportMocks.exportAccountStatementExcel).toHaveBeenCalledTimes(1);
    expect(exportMocks.exportAccountStatementExcel.mock.calls[0]?.[2]).toMatchObject({
      startDate: "2026-02-16",
      endDate: "2026-03-15",
    });
  });

  it("supports Credit Card Pay Specific Statement (Partially Paid -> Paid) vs General Payment and Punjabi translations", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedStatementData("en")));

    // 1. Open Credit Card detail page and record a Partial Specific Statement payment ($200 of $500)
    AccountDetailRoute.useParams = (() => ({ accountId: "cc" })) as never;
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountDetailPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Pay Card/i }));
    const cardSection = screen.getByTestId("card-payment-section");
    fireEvent.click(within(cardSection).getByRole("button", { name: /Pay Specific Statement/i }));

    const stmtSelect = screen.getByLabelText(/Statement Period/i) as HTMLSelectElement;
    fireEvent.change(stmtSelect, { target: { value: "2026-03-15" } });
    // Auto-fills remaining balance 500
    expect((screen.getByLabelText(/Total amount/i) as HTMLInputElement).value).toBe("500");

    // Change to partial payment ($200)
    fireEvent.change(screen.getByLabelText(/Total amount/i), { target: { value: "200" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));

    // Verify cycle 2026-02-16 – 2026-03-15 shows Partially Paid and $300 remaining
    const marchCycle = await screen.findByTestId("statement-cycle-2026-03-15");
    expect(within(marchCycle).getByText("Partially Paid")).toBeInTheDocument();
    const afterPartial = JSON.parse(
      localStorage.getItem("ledgerly:data:v1") ?? "{}",
    ) as FinanceData;
    expect(accountBalance(afterPartial, "chk")).toBe(1450); // 1650 - 200 (strictly once)
    expect(accountBalance(afterPartial, "cc")).toBe(-420); // -620 + 200 (strictly once)

    // Pay remaining $300 using Pay Statement shortcut on the statement header
    fireEvent.click(within(marchCycle).getByRole("button", { name: /Pay Statement/i }));
    expect((screen.getByLabelText(/Total amount/i) as HTMLInputElement).value).toBe("300");
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));

    expect(
      await within(screen.getByTestId("statement-cycle-2026-03-15")).findByText("Paid"),
    ).toBeInTheDocument();
    const afterFull = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterFull, "chk")).toBe(1150);
    expect(accountBalance(afterFull, "cc")).toBe(-120);

    // 2. Record a General Payment ($50.00) via Transactions transfer form (leaving user values untouched)
    cleanup();
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText(/Transaction type/i), { target: { value: "transfer" } });
    fireEvent.change(screen.getByLabelText(/From Account/i), { target: { value: "chk" } });
    fireEvent.change(screen.getByLabelText(/To Account/i), { target: { value: "cc" } });
    const txCardSection = screen.getByTestId("card-payment-section");
    fireEvent.click(within(txCardSection).getByRole("button", { name: /General Payment/i }));
    fireEvent.change(screen.getByLabelText(/Description/i), { target: { value: "Extra Pay" } });
    fireEvent.change(screen.getByLabelText(/Total amount/i), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));

    const afterGen = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterGen, "chk")).toBe(1100);
    expect(accountBalance(afterGen, "cc")).toBe(-70);

    // 3. Verify Punjabi (Gurmukhi) translations on Credit Card statement view & payment form
    cleanup();
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({ ...afterGen, settings: { ...afterGen.settings, language: "pa" } }),
    );
    AccountDetailRoute.useParams = (() => ({ accountId: "cc" })) as never;
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountDetailPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    expect(await screen.findByRole("button", { name: /ਸਭ ਖੋਲ੍ਹੋ/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ਸਭ ਬੰਦ ਕਰੋ/i })).toBeInTheDocument();
    expect(screen.getByText("ਭੁਗਤਾਨ ਹੋਇਆ")).toBeInTheDocument();
    expect(screen.getByText("Extra Pay")).toBeInTheDocument(); // user-entered description untouched
    fireEvent.click(screen.getByRole("button", { name: /ਸਭ ਖੋਲ੍ਹੋ/i }));
    expect(screen.getByText("Card Diesel")).toBeInTheDocument(); // user-entered description untouched

    fireEvent.click(screen.getByRole("button", { name: /ਕਾਰਡ ਭੁਗਤਾਨ/i }));
    const paCardSection = screen.getByTestId("card-payment-section");
    expect(within(paCardSection).getByText("ਖ਼ਾਸ ਸਟੇਟਮੈਂਟ ਭਰੋ")).toBeInTheDocument();
    expect(within(paCardSection).getByText("ਆਮ ਭੁਗਤਾਨ")).toBeInTheDocument();
  });
});
