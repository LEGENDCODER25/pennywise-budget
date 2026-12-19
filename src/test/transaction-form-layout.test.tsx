import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { BilingualText } from "@/components/ui/bilingual-text";
import { Button } from "@/components/ui/button";
import { Route as TransactionsRoute } from "@/routes/transactions";
import { emptyData, setActiveCurrency, type FinanceData } from "@/lib/finance";
import { FinanceProvider } from "@/lib/finance-store";
import { splitBilingual } from "@/lib/i18n";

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

function seedLayoutData(language: "en" | "pa" | "both" = "en"): FinanceData {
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

describe("Transaction Form Layout, Border Hierarchy & Bilingual Wrapping", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("places borderless bold Amount at the very top, side-by-side Date & Time, Category & Subcategory before Advanced Options, and collapses Advanced Options on new transactions", async () => {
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

    const amountSection = within(dialog).getByTestId("tx-amount-section");
    const amountInput = within(dialog).getByLabelText(/Total amount/i);
    const typeSelect = within(dialog).getByLabelText(/Transaction type/i);
    const dateTimeRow = within(dialog).getByTestId("tx-datetime-row");
    const dateInput = within(dialog).getByLabelText(/^Date/i);
    const timeInput = within(dialog).getByLabelText(/^Time$/i);
    const coreSection = within(dialog).getByTestId("tx-core-section");
    const debtSection = within(dialog).getByTestId("tx-debt-payment-section");
    const catSection = within(dialog).getByTestId("tx-category-section");
    const advSection = within(dialog).getByTestId("advanced-options-section");

    // Verify exact top-to-bottom DOM order: Amount (top) -> Type -> Core -> Loan / Debt Payment -> Category & Subcategory -> Advanced Options
    expect(
      amountSection.compareDocumentPosition(typeSelect) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      typeSelect.compareDocumentPosition(coreSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      coreSection.compareDocumentPosition(debtSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      debtSection.compareDocumentPosition(catSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      catSection.compareDocumentPosition(advSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(within(debtSection).getByLabelText(/Loan \/ debt payment/i)).toBeInTheDocument();
    expect(within(catSection).getByText(/Category & Subcategory/i)).toBeInTheDocument();

    // Amount section & input are borderless, transparent, and bold
    expect(amountSection.className).toContain("border-0");
    expect(amountSection.className).toContain("bg-transparent");
    expect(amountSection.className).toContain("shadow-none");
    expect(amountInput.className).toContain("border-0");
    expect(amountInput.className).toContain("bg-transparent");
    expect(amountInput.className).toContain("font-bold");
    expect(amountInput.className).toContain("text-4xl");

    // Date & Time inputs sit side-by-side compactly (w-fit, px-2, text-sm, min-w-0) with clear gap
    expect(dateTimeRow.className).toContain("flex-row");
    expect(dateTimeRow.className).toContain("gap-3.5");
    expect(dateInput.parentElement?.className).toContain("min-w-0");
    expect(dateInput.parentElement?.className).not.toContain("flex-1");
    expect(timeInput.parentElement?.className).toContain("min-w-0");
    expect(timeInput.parentElement?.className).not.toContain("flex-1");
    expect(dateInput.className).toContain("w-fit");
    expect(dateInput.className).toContain("min-w-0");
    expect(dateInput.className).toContain("px-2");
    expect(dateInput.className).toContain("text-sm");
    expect(timeInput.className).toContain("w-fit");
    expect(timeInput.className).toContain("min-w-0");
    expect(timeInput.className).toContain("px-2");
    expect(timeInput.className).toContain("text-sm");

    // Collapsed by default when adding a new transaction
    const advBtn = within(advSection).getByRole("button", { name: /Advanced Options/i });
    expect(advBtn).toHaveAttribute("aria-expanded", "false");
    expect(within(dialog).queryByLabelText(/Purpose/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Repeat/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Tags/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByLabelText(/Comments \/ Notes/i)).not.toBeInTheDocument();

    // Expand Advanced Options -> houses the 4 secondary fields
    fireEvent.click(advBtn);
    expect(advBtn).toHaveAttribute("aria-expanded", "true");
    expect(within(advSection).getByLabelText(/Purpose/i)).toBeInTheDocument();
    expect(within(advSection).getByLabelText(/Repeat/i)).toBeInTheDocument();
    expect(within(advSection).getByLabelText(/Tags/i)).toBeInTheDocument();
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

  it("wraps and stacks English + Punjabi bilingual labels cleanly without overflowing or clipping", async () => {
    expect(splitBilingual("Checking · 2 transactions")).toBeNull();
    expect(splitBilingual("Add transaction · ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਕਰੋ")).toEqual({
      en: "Add transaction",
      pa: "ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਕਰੋ",
    });

    const { container } = render(
      <div>
        <Button type="button">Add transaction · ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਕਰੋ</Button>
        <BilingualText text="Category & Subcategory · ਸ਼੍ਰੇਣੀ ਅਤੇ ਉਪ-ਸ਼੍ਰੇਣੀ" />
      </div>,
    );

    const btn = within(container).getByRole("button", { name: /Add transaction/i });
    expect(btn.className).toContain("whitespace-normal");
    expect(btn.className).toContain("break-words");
    expect(btn.className).not.toContain("whitespace-nowrap");

    // Longer bilingual labels stack Punjabi cleanly underneath English
    const stackedEn = within(container).getByText("Add transaction");
    const stackedPa = within(container).getByText("ਲੈਣ-ਦੇਣ ਸ਼ਾਮਲ ਕਰੋ");
    expect(stackedEn.parentElement?.className).toContain("flex-col");
    expect(stackedEn.className).toContain("break-words");
    expect(stackedPa.className).toContain("break-words");
    expect(stackedPa.className).toContain("leading-normal");

    // Both mode in TransactionForm renders wrap-friendly labels and sets data-lang
    cleanup();
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedLayoutData("both")));
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: /Add transaction/i }));
    const bothDialog = await screen.findByRole("dialog");
    expect(within(bothDialog).getByText("Category & Subcategory")).toBeInTheDocument();
    expect(within(bothDialog).getByText("ਸ਼੍ਰੇਣੀ ਅਤੇ ਉਪ-ਸ਼੍ਰੇਣੀ")).toBeInTheDocument();
  });

  it("defines darker outer borders, lighter nested borders, and compact date/time rules in global CSS", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
    expect(css).toContain("--border: oklch(0.54 0.03 250);");
    expect(css).toContain("--border-nested: oklch(0.72 0.022 248);");
    expect(css).toContain("--border-nested-deep: oklch(0.81 0.016 248);");
    expect(css).toContain(
      ':is([data-surface="panel"], [role="dialog"], [role="alertdialog"], .border)',
    );
    expect(css).toContain("--color-border: var(--border-nested);");
    expect(css).toContain("--color-border: var(--border-nested-deep);");
    expect(css).toContain('input[type="date"]::-webkit-date-and-time-value');
  });

  it("uses dynamic CSS theme variables with emerald green defaults on the Dashboard summary card and active navigation tab indicators", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
    const dashboardSrc = readFileSync(resolve(process.cwd(), "src/routes/index.tsx"), "utf8");
    const appShellSrc = readFileSync(
      resolve(process.cwd(), "src/components/finance/AppShell.tsx"),
      "utf8",
    );
    expect(css).toContain("--primary-theme-color: #065f46;");
    expect(css).toContain("--dashboard-card-bg: #065f46;");
    expect(css).toContain("--selected-tab-bg: #065f46;");
    expect(dashboardSrc).toContain("theme-dashboard-card");
    expect(appShellSrc).toContain("theme-selected-tab");
  });
});
