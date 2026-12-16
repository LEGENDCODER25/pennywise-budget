import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { Route as TransactionsRoute } from "@/routes/transactions";
import { emptyData, setActiveCurrency, type FinanceData } from "@/lib/finance";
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
TransactionsRoute.useSearch = (() => ({ account: "", category: "", tag: "" })) as never;
TransactionsRoute.useNavigate = (() => () => undefined) as never;

function seedLayoutData(language: "en" | "pa" = "en"): FinanceData {
  return {
    ...emptyData(),
    settings: { ...emptyData().settings, language, currency: "USD" },
    accounts: [{ id: "chk", name: "Farm Checking", type: "checking", openingBalance: 1000 }],
    categories: [
      {
        id: "cat-exp",
        name: "Inputs",
        subcategories: [{ id: "sub-seeds", name: "Seeds" }],
        kind: "expense",
        source: "custom",
      },
    ],
    debts: [
      {
        id: "debt-1",
        name: "Tractor Loan",
        lender: "Agri Bank",
        principal: 5000,
        interestRate: 8,
        minimumPayment: 200,
        startingBalance: 5000,
      },
    ],
    transactions: [
      {
        id: "tx-plain",
        accountId: "chk",
        date: "2026-04-01",
        description: "Plain Seed Purchase",
        kind: "expense",
        amount: 50,
        splits: [{ categoryId: "cat-exp", amount: 50 }],
        tags: [],
      },
      {
        id: "tx-with-adv",
        accountId: "chk",
        date: "2026-04-02",
        description: "Tagged Seed Purchase",
        kind: "expense",
        amount: 75,
        splits: [{ categoryId: "cat-exp", amount: 75 }],
        tags: ["kharif"],
        purpose: "Farm",
        comment: "Paid at mandi",
      },
    ],
  };
}

describe("Transaction Form Reorder & Collapsible Advanced Options", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("places Amount right under Type, Category & Subcategory before Advanced Options, and collapses Advanced Options on new transactions", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedLayoutData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Add transaction/i }));
    const dialog = await screen.findByRole("dialog");

    const typeSelect = within(dialog).getByLabelText(/Transaction type/i);
    const amountSection = within(dialog).getByTestId("tx-amount-section");
    const coreSection = within(dialog).getByTestId("tx-core-section");
    const catSection = within(dialog).getByTestId("tx-category-section");
    const advSection = within(dialog).getByTestId("advanced-options-section");

    // Verify exact top-to-bottom DOM order: Type -> Amount -> Core -> Category & Subcategory -> Advanced Options
    expect(
      typeSelect.compareDocumentPosition(amountSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      amountSection.compareDocumentPosition(coreSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      coreSection.compareDocumentPosition(catSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      catSection.compareDocumentPosition(advSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(catSection).getByText(/Category & Subcategory/i)).toBeInTheDocument();

    // Collapsed by default when adding a new transaction
    const advBtn = within(advSection).getByRole("button", { name: /Advanced Options/i });
    expect(advBtn).toHaveAttribute("aria-expanded", "false");
    expect(within(dialog).queryByLabelText(/Purpose/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Repeat/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Tags/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Loan \/ debt payment/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Comments \/ Notes/i)).not.toBeInTheDocument();

    // Expand Advanced Options -> houses the exact 5 fields
    fireEvent.click(advBtn);
    expect(advBtn).toHaveAttribute("aria-expanded", "true");
    expect(within(advSection).getByLabelText(/Purpose/i)).toBeInTheDocument();
    expect(within(advSection).getByLabelText(/Repeat/i)).toBeInTheDocument();
    expect(within(advSection).getByLabelText(/Tags/i)).toBeInTheDocument();
    expect(within(advSection).getByLabelText(/Loan \/ debt payment/i)).toBeInTheDocument();
    expect(within(advSection).getByLabelText(/Comments \/ Notes/i)).toBeInTheDocument();
  });

  it("auto-expands Advanced Options when editing a transaction with populated secondary fields and translates to Punjabi", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedLayoutData("en")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // 1. Plain transaction without secondary values -> stays collapsed on Edit
    fireEvent.click(
      await screen.findByRole("button", { name: /Details for Plain Seed Purchase/i }),
    );
    let detailDialog = await screen.findByRole("dialog");
    fireEvent.click(within(detailDialog).getByRole("button", { name: /^Edit$/i }));
    let editDialog = await screen.findByRole("dialog");
    expect(within(editDialog).getByRole("button", { name: /Advanced Options/i })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    fireEvent.click(within(editDialog).getByRole("button", { name: /Cancel/i }));

    // 2. Transaction with tags/purpose/comment -> auto-expands Advanced Options on Edit
    fireEvent.click(
      await screen.findByRole("button", { name: /Details for Tagged Seed Purchase/i }),
    );
    detailDialog = await screen.findByRole("dialog");
    fireEvent.click(within(detailDialog).getByRole("button", { name: /^Edit$/i }));
    editDialog = await screen.findByRole("dialog");
    expect(within(editDialog).getByRole("button", { name: /Advanced Options/i })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect((within(editDialog).getByLabelText(/Tags/i) as HTMLInputElement).value).toBe("kharif");
    expect(
      (within(editDialog).getByLabelText(/Comments \/ Notes/i) as HTMLInputElement).value,
    ).toBe("Paid at mandi");

    // 3. Punjabi (Gurmukhi) translations
    cleanup();
    const paData = seedLayoutData("pa");
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(paData));
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਕਰੋ/i }));
    const paDialog = await screen.findByRole("dialog");
    expect(within(paDialog).getByText(/ਸ਼੍ਰੇਣੀ ਅਤੇ ਉਪ-ਸ਼੍ਰੇਣੀ/i)).toBeInTheDocument();
    const paAdvBtn = within(paDialog).getByRole("button", { name: /ਉੱਨਤ ਵਿਕਲਪ/i });
    expect(paAdvBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(paAdvBtn);
    expect(paAdvBtn).toHaveAttribute("aria-expanded", "true");
    expect(within(paDialog).getByLabelText(/ਟਿੱਪਣੀ \/ ਨੋਟਸ/i)).toBeInTheDocument();
  });
});
