import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { Route as AccountDetailRoute } from "@/routes/accounts_.$accountId";
import { Route as TransactionsRoute } from "@/routes/transactions";
import { accountBalance, emptyData, setActiveCurrency, type FinanceData } from "@/lib/finance";
import { FinanceProvider } from "@/lib/finance-store";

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

const TransactionsPage = TransactionsRoute.options.component as ComponentType;
const AccountDetailPage = AccountDetailRoute.options.component as ComponentType;

TransactionsRoute.useSearch = (() => ({ account: "", category: "", tag: "" })) as never;
TransactionsRoute.useNavigate = (() => () => undefined) as never;

function seedSplitAccountsData(language: "en" | "pa" = "en"): FinanceData {
  return {
    ...emptyData(),
    settings: { ...emptyData().settings, language, currency: "USD" },
    accounts: [
      { id: "chk", name: "Farm Checking", type: "checking", openingBalance: 1000 },
      { id: "sav", name: "Farm Savings", type: "savings", openingBalance: 500 },
      { id: "cash", name: "Farm Cash", type: "cash", openingBalance: 200 },
      { id: "cc", name: "Agri Card", type: "credit", openingBalance: -100 },
    ],
    categories: [
      { id: "cat-exp", name: "Inputs", subcategories: [], kind: "expense", source: "custom" },
      { id: "cat-inc", name: "Crop Sales", subcategories: [], kind: "income", source: "custom" },
    ],
  };
}

describe("Single / Split Account Transaction UI", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("supports Split Account for Expenses with live Allocated vs Remaining validation, single balance deduction, ledger breakdown, edit, and delete", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedSplitAccountsData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Add transaction/i }));
    const accountSection = screen.getByTestId("account-split-section");

    // Default is Single mode
    expect(within(accountSection).getByRole("combobox")).toBeInTheDocument();

    // Switch Account to Split (2+)
    fireEvent.click(within(accountSection).getByRole("button", { name: /Split \(2\+\)/i }));
    expect(screen.getByLabelText("Split account 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Split account 2")).toBeInTheDocument();

    // Fill description, total amount ($100.00), and category
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: "Split Expense Seeds" },
    });
    fireEvent.change(screen.getByLabelText(/Total amount/i), {
      target: { value: "10000" }, // $100.00
    });
    fireEvent.change(screen.getByLabelText("Category 1"), { target: { value: "cat-exp" } });

    // Split across 3 accounts: Farm Checking ($50.00), Farm Cash ($30.00), Agri Card ($20.00)
    fireEvent.change(screen.getByLabelText("Split account 1"), { target: { value: "chk" } });
    fireEvent.change(screen.getByLabelText("Split account amount 1"), {
      target: { value: "5000" }, // $50.00
    });
    fireEvent.change(screen.getByLabelText("Split account 2"), { target: { value: "cash" } });
    fireEvent.change(screen.getByLabelText("Split account amount 2"), {
      target: { value: "3000" }, // $30.00
    });

    // Unbalanced ($80 allocated, $20 remaining) blocks Save
    expect(within(accountSection).getByText(/Allocated \$80\.00/i)).toBeInTheDocument();
    expect(within(accountSection).getByText(/Remaining \$20\.00/i)).toBeInTheDocument();
    const saveBtn = screen.getByRole("button", { name: /^Save$/i });
    expect(saveBtn).toBeDisabled();

    // Add 3rd account row -> auto-fills remaining $20.00
    fireEvent.click(within(accountSection).getByRole("button", { name: /Add account/i }));
    expect((screen.getByLabelText("Split account amount 3") as HTMLInputElement).value).toBe(
      "20.00",
    );
    fireEvent.change(screen.getByLabelText("Split account 3"), { target: { value: "cc" } });
    expect(within(accountSection).getByText(/Allocated \$100\.00/i)).toBeInTheDocument();
    expect(within(accountSection).getByText(/Balanced \(\$0\.00\)/i)).toBeInTheDocument();
    expect(saveBtn).toBeEnabled();

    fireEvent.click(saveBtn);

    // Ledger displays Split Account badge and breakdown
    expect(await screen.findByText("Split Account")).toBeInTheDocument();
    expect(
      screen.getByText(
        /Farm Checking \(\$50\.00\) · Farm Cash \(\$30\.00\) · Agri Card \(\$20\.00\)/,
      ),
    ).toBeInTheDocument();

    // Verify each account deducted strictly once
    const afterCreate = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterCreate, "chk")).toBe(950);
    expect(accountBalance(afterCreate, "cash")).toBe(170);
    expect(accountBalance(afterCreate, "cc")).toBe(-120);

    // Individual Account detail view for "cash" shows only -$30.00 and "Split Account" + "$30.00 of $100.00"
    cleanup();
    AccountDetailRoute.useParams = (() => ({ accountId: "cash" })) as never;
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountDetailPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    expect(await screen.findByText("Split Expense Seeds")).toBeInTheDocument();
    expect(screen.getByText("Split Account")).toBeInTheDocument();
    expect(screen.getByText("$30.00 of $100.00")).toBeInTheDocument();
    expect(screen.getByText("-$30.00")).toBeInTheDocument();
    expect(screen.getByText("Balance: $170.00")).toBeInTheDocument();

    // Edit transaction via detail dialog -> remove 3rd row, adjust to 60/40
    fireEvent.click(screen.getByText("Split Expense Seeds").closest("button")!);
    const editDetailDialog = await screen.findByRole("dialog");
    expect(within(editDetailDialog).getByText("Account breakdown")).toBeInTheDocument();
    fireEvent.click(within(editDetailDialog).getByRole("button", { name: /^Edit$/i }));
    const removeBtns = await screen.findAllByRole("button", { name: /Remove account row/i });
    fireEvent.click(removeBtns[2]!); // remove cc ($20)
    fireEvent.change(screen.getByLabelText("Split account amount 1"), {
      target: { value: "6000" }, // $60
    });
    fireEvent.change(screen.getByLabelText("Split account amount 2"), {
      target: { value: "4000" }, // $40
    });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));

    const afterEdit = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterEdit, "chk")).toBe(940);
    expect(accountBalance(afterEdit, "cash")).toBe(160);
    expect(accountBalance(afterEdit, "cc")).toBe(-100); // cleanly restored

    // Delete transaction -> confirm dialog -> reverses split accounts back to opening balances
    fireEvent.click(screen.getByText("Split Expense Seeds").closest("button")!);
    const deleteDetailDialog = await screen.findByRole("dialog");
    fireEvent.click(within(deleteDetailDialog).getByRole("button", { name: /^Delete$/i }));
    const confirmAlert = await screen.findByRole("alertdialog");
    fireEvent.click(within(confirmAlert).getByRole("button", { name: /^Delete$/i }));
    expect(await screen.findByText(/No transactions in this account yet/i)).toBeInTheDocument();
    const afterDelete = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterDelete, "chk")).toBe(1000);
    expect(accountBalance(afterDelete, "cash")).toBe(200);
    expect(accountBalance(afterDelete, "cc")).toBe(-100);
  });

  it("supports Income Split Account percentage auto-calculation (e.g. 80% / 20%) and Punjabi translations", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedSplitAccountsData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Add transaction/i }));
    fireEvent.change(screen.getByLabelText(/Transaction type/i), { target: { value: "income" } });
    fireEvent.change(screen.getByLabelText(/Description/i), { target: { value: "Wheat Crop" } });
    fireEvent.change(screen.getByLabelText(/Total amount/i), { target: { value: "100000" } }); // $1,000.00
    fireEvent.change(screen.getByLabelText("Category 1"), { target: { value: "cat-inc" } });

    const accountSection = screen.getByTestId("account-split-section");
    fireEvent.click(within(accountSection).getByRole("button", { name: /Split \(2\+\)/i }));

    fireEvent.change(screen.getByLabelText("Split account 1"), { target: { value: "chk" } });
    fireEvent.change(screen.getByLabelText("Split account 2"), { target: { value: "sav" } });

    // Enter 80% and 20% -> auto-calculates $800.00 and $200.00
    fireEvent.change(screen.getByLabelText("Percentage for account 1"), {
      target: { value: "80" },
    });
    fireEvent.change(screen.getByLabelText("Percentage for account 2"), {
      target: { value: "20" },
    });
    expect((screen.getByLabelText("Split account amount 1") as HTMLInputElement).value).toBe(
      "800.00",
    );
    expect((screen.getByLabelText("Split account amount 2") as HTMLInputElement).value).toBe(
      "200.00",
    );

    // Changing Total Amount to $10.01 recalculates 80% / 20% cleanly to exact cents ($8.01 + $2.00)
    fireEvent.change(screen.getByLabelText(/Total amount/i), { target: { value: "1001" } });
    expect((screen.getByLabelText("Split account amount 1") as HTMLInputElement).value).toBe(
      "8.01",
    );
    expect((screen.getByLabelText("Split account amount 2") as HTMLInputElement).value).toBe(
      "2.00",
    );

    // Restore $1,000.00 and save
    fireEvent.change(screen.getByLabelText(/Total amount/i), { target: { value: "100000" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));

    expect(await screen.findByText("Split Account")).toBeInTheDocument();
    expect(
      screen.getByText(/Farm Checking \(\$800\.00 · 80%\) · Farm Savings \(\$200\.00 · 20%\)/),
    ).toBeInTheDocument();

    const afterSave = JSON.parse(localStorage.getItem("ledgerly:data:v1") ?? "{}") as FinanceData;
    expect(accountBalance(afterSave, "chk")).toBe(1800);
    expect(accountBalance(afterSave, "sav")).toBe(700);

    // Verify Punjabi UI labels, validation message, and badge
    cleanup();
    localStorage.setItem(
      "ledgerly:data:v1",
      JSON.stringify({ ...afterSave, settings: { ...afterSave.settings, language: "pa" } }),
    );
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    expect(await screen.findByText("ਵੰਡਿਆ ਖਾਤਾ")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਕਰੋ/i }));
    const paAccountSection = screen.getByTestId("account-split-section");
    fireEvent.click(within(paAccountSection).getByRole("button", { name: /ਵੰਡ \(2\+\)/i }));
    expect(
      within(paAccountSection).getByRole("button", { name: /ਖਾਤਾ ਸ਼ਾਮਲ ਕਰੋ/i }),
    ).toBeInTheDocument();
    expect(within(paAccountSection).getByText(/ਵੰਡੀ/i)).toBeInTheDocument();
    expect(within(paAccountSection).getByText(/ਸੰਤੁਲਿਤ/i)).toBeInTheDocument();
  });
});
