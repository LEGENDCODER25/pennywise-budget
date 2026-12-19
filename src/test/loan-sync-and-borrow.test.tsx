import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import {
  accountBalance,
  canDeleteCropLimitPayment,
  emptyData,
  KIND_LABEL,
  moveToTrash,
  netWorth,
  recordArhtiyaPayment,
  recordStandardLoanPayment,
  saveArhtiyaLoan,
  saveStandardDebt,
  setActiveCurrency,
  spendingBreakdown,
  subcategoryTransactions,
  totalBalance,
  transferCropLimitToAccount,
  TX_TYPES,
  type CropLimit,
  type FinanceData,
} from "@/lib/finance";
import { FinanceProvider } from "@/lib/finance-store";
import { KIND_LABEL_PA } from "@/lib/i18n";
import { resolveLoanEditTarget } from "@/lib/transaction-links";
import { Route as DebtsRoute } from "@/routes/debts";
import { Route as TransactionsRoute } from "@/routes/transactions";

const navMocks = vi.hoisted(() => ({
  debtsNavigate: vi.fn(),
  txNavigate: vi.fn(),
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

const DebtsPage = DebtsRoute.options.component as ComponentType;
const TransactionsPage = TransactionsRoute.options.component as ComponentType;

DebtsRoute.useSearch = (() => ({ tab: "", editDebt: "", editArhtiya: "" })) as never;
DebtsRoute.useNavigate = (() => navMocks.debtsNavigate) as never;
TransactionsRoute.useSearch = (() => ({ account: "", category: "", tag: "" })) as never;
TransactionsRoute.useNavigate = (() => navMocks.txNavigate) as never;

const STORAGE_KEY = "ledgerly:data:v1";

function baseData(): FinanceData {
  const base = emptyData();
  return {
    ...base,
    settings: { ...base.settings, language: "en", currency: "USD" },
    accounts: [
      {
        id: "chk-1",
        name: "Main Checking",
        type: "checking",
        openingBalance: 1000,
        includeInTotal: true,
      },
      {
        id: "sav-1",
        name: "Reserve Savings",
        type: "savings",
        openingBalance: 500,
        includeInTotal: true,
      },
      {
        id: "cash-1",
        name: "Pocket Cash",
        type: "cash",
        openingBalance: 200,
        includeInTotal: true,
      },
      {
        id: "cc-1",
        name: "Farm Card",
        type: "credit",
        openingBalance: -100,
        includeInTotal: true,
      },
      {
        id: "loan-1",
        name: "Legacy Loan Acct",
        type: "loan",
        openingBalance: -300,
        includeInTotal: true,
      },
    ],
    categories: [
      {
        id: "cat-farm",
        name: "Farm Supplies",
        subcategories: [{ id: "sub-seed", name: "Seeds" }],
      },
    ],
  };
}

describe("Two-way loan sync, mandatory deposit accounts, restricted editing & Borrow type", () => {
  beforeEach(() => {
    localStorage.clear();
    setActiveCurrency("USD");
    vi.clearAllMocks();
  });

  it("handles Standard Loan accounting, mandatory regular deposit account, and two-way synced deletion", () => {
    const start = baseData();
    const startNW = netWorth(start);
    const startCash = totalBalance(start);

    const withLoan = saveStandardDebt(start, {
      name: "Tractor Loan",
      lender: "AgriBank",
      principal: 5000,
      startingBalance: 5000,
      interestRate: 7.5,
      minimumPayment: 200,
      depositAccountId: "chk-1",
      date: "2026-04-01",
    });

    const loan = withLoan.debts[0]!;
    expect(loan.disbursementTxId).toBeTruthy();
    expect(accountBalance(withLoan, "chk-1")).toBe(6000);
    expect(totalBalance(withLoan)).toBe(startCash + 5000);

    const loanNW = netWorth(withLoan);
    expect(loanNW.liabilities).toBe(startNW.liabilities + 5000);
    expect(loanNW.assets).toBe(startNW.assets);
    expect(loanNW.net).toBe(startNW.net);

    // Deleting disbursement tx from Transactions removes BOTH the transaction and the Standard Loan
    const afterTxDelete = moveToTrash(withLoan, "transaction", loan.disbursementTxId!);
    expect(afterTxDelete.debts).toHaveLength(0);
    expect(afterTxDelete.transactions).toHaveLength(0);
    expect(accountBalance(afterTxDelete, "chk-1")).toBe(1000);
    expect(totalBalance(afterTxDelete)).toBe(startCash);
    expect(netWorth(afterTxDelete).net).toBe(startNW.net);

    // Deleting Standard Loan from Debts cascades its disbursement transaction
    const afterDebtDelete = moveToTrash(withLoan, "debt", loan.id);
    expect(afterDebtDelete.debts).toHaveLength(0);
    expect(
      afterDebtDelete.transactions.find((t) => t.id === loan.disbursementTxId),
    ).toBeUndefined();
    expect(accountBalance(afterDebtDelete, "chk-1")).toBe(1000);
    expect(netWorth(afterDebtDelete).net).toBe(startNW.net);
  });

  it("enforces mandatory regular deposit account on Standard Loan and Crop Limit creation UI", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(baseData()));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <DebtsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Switch to Standard Debt / Loan and open Add modal
    fireEvent.click(await screen.findByRole("tab", { name: /Standard Debt \/ Loan/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Add Standard Loan/i })[0]!);

    const debtDeposit = document.getElementById("debt-deposit-account") as HTMLSelectElement;
    expect(debtDeposit).toHaveAttribute("required");
    const debtOptValues = [...debtDeposit.options].map((o) => o.value);
    const debtOptLabels = [...debtDeposit.options].map((o) => o.textContent ?? "");
    expect(debtOptLabels.some((l) => /track debt balance only/i.test(l))).toBe(false);
    expect(debtOptValues).toContain("chk-1");
    expect(debtOptValues).toContain("sav-1");
    expect(debtOptValues).toContain("cash-1");
    expect(debtOptValues).not.toContain("cc-1");
    expect(debtOptValues).not.toContain("loan-1");

    fireEvent.click(screen.getByRole("button", { name: /Cancel/i }));

    // Switch to Crop Limit tab and verify mandatory regular deposit accounts only
    fireEvent.click(screen.getByRole("tab", { name: /Crop Limit \/ Revolving/i }));
    fireEvent.click(screen.getAllByRole("button", { name: /Add Crop Limit/i })[0]!);

    const cropDeposit = document.getElementById("crop-immediate-account") as HTMLSelectElement;
    expect(cropDeposit).toHaveAttribute("required");
    const cropOptValues = [...cropDeposit.options].map((o) => o.value);
    expect(cropOptValues).toContain("chk-1");
    expect(cropOptValues).toContain("sav-1");
    expect(cropOptValues).toContain("cash-1");
    expect(cropOptValues).not.toContain("cc-1");
    expect(cropOptValues).not.toContain("loan-1");
  });

  it("sync-deletes Crop Limit & Arhtiya transactions both ways and respects blocked Crop Limit transfers", () => {
    const start = baseData();
    const limit: CropLimit = {
      id: "crop-1",
      name: "Kharif KCC",
      sanctionedLimit: 10000,
      usedPrincipal: 0,
      principalLimit: 0,
      revolvingYears: 10,
      cycleMonths: 6,
      startDate: "2026-01-01",
      interestStartDate: "2026-01-01",
      includeInTotal: false,
      status: "active",
      payments: [],
    };
    const withCrop = transferCropLimitToAccount(
      { ...start, cropLimits: [limit] },
      {
        limitId: "crop-1",
        date: "2026-02-01",
        amount: 2000,
        accountId: "chk-1",
        note: "Seed draw",
      },
    );
    const transferPayment = withCrop.cropLimits![0]!.payments[0]!;
    const transferTx = withCrop.transactions.find((t) => t.id === transferPayment.transactionId)!;
    expect(canDeleteCropLimitPayment(withCrop.cropLimits![0]!, transferPayment.id)).toBe(true);
    expect(resolveLoanEditTarget(withCrop, transferTx)?.kind).toBe("cropPayment");

    // Deleting the transfer transaction removes it from both transactions and cropLimits
    const afterCropTxDelete = moveToTrash(withCrop, "transaction", transferTx.id);
    expect(afterCropTxDelete.cropLimits![0]!.payments).toHaveLength(0);
    expect(afterCropTxDelete.cropLimits![0]!.usedPrincipal).toBe(0);
    expect(accountBalance(afterCropTxDelete, "chk-1")).toBe(1000);

    // Arhtiya loan creation + repayment + two-way sync delete
    const withArhtiya = saveArhtiyaLoan(start, {
      name: "Wheat Advance",
      merchantName: "Singh Traders",
      principal: 3000,
      startDate: "2026-03-01",
      endDate: "2026-09-01",
      annualInterestRate: 18,
      depositPrincipal: true,
      accountId: "chk-1",
    });
    const aLoan = withArhtiya.arhtiyaLoans![0]!;
    expect(accountBalance(withArhtiya, "chk-1")).toBe(4000);

    // Deleting disbursement with 0 payments removes the entire Arhtiya loan
    const afterArhtiyaDisbDelete = moveToTrash(withArhtiya, "transaction", aLoan.disbursementTxId!);
    expect(afterArhtiyaDisbDelete.arhtiyaLoans).toHaveLength(0);
    expect(accountBalance(afterArhtiyaDisbDelete, "chk-1")).toBe(1000);

    // Deleting repayment removes only the repayment and preserves the loan
    const withArhtiyaPay = recordArhtiyaPayment(withArhtiya, {
      loanId: aLoan.id,
      date: "2026-04-01",
      accountId: "chk-1",
      principalAmount: 500,
      interestAmount: 45,
      note: "Partial payment",
    });
    const aPay = withArhtiyaPay.arhtiyaLoans![0]!.payments[0]!;
    expect(
      resolveLoanEditTarget(
        withArhtiyaPay,
        withArhtiyaPay.transactions.find((t) => t.id === aPay.transactionId)!,
      )?.kind,
    ).toBe("arhtiyaPayment");
    expect(
      resolveLoanEditTarget(
        withArhtiyaPay,
        withArhtiyaPay.transactions.find((t) => t.id === aLoan.disbursementTxId)!,
      )?.kind,
    ).toBe("arhtiyaLoan");

    const afterArhtiyaPayDelete = moveToTrash(withArhtiyaPay, "transaction", aPay.transactionId!);
    expect(afterArhtiyaPayDelete.arhtiyaLoans).toHaveLength(1);
    expect(afterArhtiyaPayDelete.arhtiyaLoans![0]!.payments).toHaveLength(0);
    expect(accountBalance(afterArhtiyaPayDelete, "chk-1")).toBe(4000);

    // Deleting disbursement when repayments already exist keeps loan & clears disbursementTxId
    const afterDisbWithPay = moveToTrash(withArhtiyaPay, "transaction", aLoan.disbursementTxId!);
    expect(afterDisbWithPay.arhtiyaLoans).toHaveLength(1);
    expect(afterDisbWithPay.arhtiyaLoans![0]!.disbursementTxId).toBeUndefined();
    expect(afterDisbWithPay.arhtiyaLoans![0]!.depositPrincipal).toBe(false);
    expect(afterDisbWithPay.arhtiyaLoans![0]!.payments).toHaveLength(1);
  });

  it("opens restricted Standard Loan payment edit dialog and redirects disbursement edits from Transactions", async () => {
    const start = baseData();
    const withLoan = saveStandardDebt(start, {
      name: "Harvester Loan",
      lender: "Kisan Bank",
      principal: 4000,
      startingBalance: 4000,
      interestRate: 6,
      minimumPayment: 250,
      depositAccountId: "chk-1",
      date: "2026-04-01",
    });
    const loan = withLoan.debts[0]!;
    const withPayment = recordStandardLoanPayment(withLoan, {
      debtId: loan.id,
      accountId: "chk-1",
      amount: 250,
      date: "2026-04-15",
      note: "April EMI",
    });
    const paymentTx = withPayment.transactions.find(
      (t) => t.debtId === loan.id && t.kind === "expense",
    )!;
    const disbTx = withPayment.transactions.find((t) => t.id === loan.disbursementTxId)!;
    expect(resolveLoanEditTarget(withPayment, paymentTx)?.kind).toBe("standardPayment");
    expect(resolveLoanEditTarget(withPayment, disbTx)?.kind).toBe("standardDebt");

    localStorage.setItem(STORAGE_KEY, JSON.stringify(withPayment));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionsPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // 1. Clicking Edit on Standard Loan payment opens restricted dialog (not generic TransactionDialog)
    fireEvent.click(
      await screen.findByRole("button", { name: /Details for Harvester Loan Payment/i }),
    );
    let detailDialog = await screen.findByRole("dialog");
    fireEvent.click(within(detailDialog).getByRole("button", { name: /^Edit$/i }));

    const editDialog = await screen.findByRole("dialog");
    expect(within(editDialog).getByText(/Edit Loan Payment/i)).toBeInTheDocument();
    expect(within(editDialog).queryByLabelText(/Transaction type/i)).not.toBeInTheDocument();
    fireEvent.click(within(editDialog).getByRole("button", { name: /Cancel/i }));

    // 2. Clicking Edit on Standard Loan disbursement navigates straight to /debts?tab=standard&editDebt=...
    fireEvent.click(
      await screen.findByRole("button", {
        name: /Details for Loan Disbursement.*Harvester Loan|Details for Harvester Loan(?! Payment)/i,
      }),
    );
    detailDialog = await screen.findByRole("dialog");
    fireEvent.click(within(detailDialog).getByRole("button", { name: /^Edit$/i }));

    await waitFor(() => {
      expect(navMocks.txNavigate).toHaveBeenCalledWith({
        to: "/debts",
        search: { tab: "standard", editDebt: loan.id, editArhtiya: "" },
      });
    });
  });

  it("allows saving a loan payment expense with optional empty category in TransactionDialog", async () => {
    const withLoan = saveStandardDebt(baseData(), {
      name: "Tube Well Loan",
      lender: "Co-op Bank",
      principal: 1000,
      startingBalance: 1000,
      interestRate: 5,
      minimumPayment: 100,
      depositAccountId: "chk-1",
      date: "2026-04-01",
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withLoan));

    const onOpenChange = vi.fn();
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionDialog open={true} onOpenChange={onOpenChange} />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const dialog = await screen.findByRole("dialog");
    const debtSection = within(dialog).getByTestId("tx-debt-payment-section");
    const catSection = within(dialog).getByTestId("tx-category-section");
    expect(
      debtSection.compareDocumentPosition(catSection) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.change(within(dialog).getByLabelText(/Total amount/i), { target: { value: "100" } });
    fireEvent.change(within(dialog).getByLabelText(/Description/i), {
      target: { value: "Tube well EMI" },
    });
    fireEvent.change(within(debtSection).getByLabelText(/Loan \/ debt payment/i), {
      target: { value: withLoan.debts[0]!.id },
    });

    // Save without choosing any category
    fireEvent.click(within(dialog).getByRole("button", { name: /^Save$/i }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as FinanceData;
    const newTx = saved.transactions.find(
      (t) => t.kind === "expense" && t.debtId === withLoan.debts[0]!.id,
    );
    expect(newTx).toBeDefined();
    expect(newTx!.splits).toEqual([]);
  });

  it("supports Borrow transaction type for cash deposit and direct item purchase with optional category", async () => {
    expect(TX_TYPES).toContain("borrow");
    expect(KIND_LABEL.borrow).toBe("Borrow");
    expect(KIND_LABEL_PA.borrow).toBe("ਉਧਾਰ ਲਿਆ");

    const start = baseData();
    const startNW = netWorth(start);
    const startCash = totalBalance(start);

    // 1. Cash Borrow deposited into checking: cash +$400, debt +$400, assets unchanged, net worth unchanged
    const withCashBorrow: FinanceData = {
      ...start,
      transactions: [
        {
          id: "tx-borrow-cash",
          kind: "borrow",
          date: "2026-05-01",
          amount: 400,
          accountId: "chk-1",
          borrower: "Harpreet Singh",
          splits: [],
          tags: [],
          description: "Emergency cash loan",
        },
      ],
    };
    expect(accountBalance(withCashBorrow, "chk-1")).toBe(1400);
    expect(totalBalance(withCashBorrow)).toBe(startCash + 400);
    const cashBorrowNW = netWorth(withCashBorrow);
    expect(cashBorrowNW.liabilities).toBe(startNW.liabilities + 400);
    expect(cashBorrowNW.assets).toBe(startNW.assets);
    expect(cashBorrowNW.net).toBe(startNW.net);

    // 2. Direct-purchase Borrow (no account): no cash change, debt +$150, net worth -$150, shows in spending breakdown & drill-down
    const withDirectBorrow: FinanceData = {
      ...start,
      transactions: [
        {
          id: "tx-borrow-direct",
          kind: "borrow",
          date: "2026-05-02",
          amount: 150,
          accountId: "",
          borrower: "Mandi Supplier",
          splits: [{ categoryId: "cat-farm", subcategoryId: "sub-seed", amount: 150 }],
          tags: [],
          description: "Bought seeds on credit",
        },
      ],
    };
    expect(accountBalance(withDirectBorrow, "chk-1")).toBe(1000);
    expect(totalBalance(withDirectBorrow)).toBe(startCash);
    const directNW = netWorth(withDirectBorrow);
    expect(directNW.liabilities).toBe(startNW.liabilities + 150);
    expect(directNW.net).toBe(startNW.net - 150);

    const breakdown = spendingBreakdown(withDirectBorrow);
    expect(breakdown).toHaveLength(1);
    expect(breakdown[0]!.categoryId).toBe("cat-farm");
    expect(breakdown[0]!.total).toBe(150);
    const drill = subcategoryTransactions(withDirectBorrow, "cat-farm", "sub-seed");
    expect(drill).toHaveLength(1);
    expect(drill[0]!.spentAmount).toBe(150);

    // 3. UI flow: add a direct-purchase Borrow transaction in TransactionDialog
    localStorage.setItem(STORAGE_KEY, JSON.stringify(start));
    const onOpenChange = vi.fn();
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionDialog open={true} onOpenChange={onOpenChange} />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Transaction type/i), {
      target: { value: "borrow" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Total amount/i), { target: { value: "120" } });
    fireEvent.change(within(dialog).getByLabelText(/Description/i), {
      target: { value: "Borrowed seeds" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Deposit To Account/i), {
      target: { value: "" },
    });
    const borrowCatSection = within(dialog).getByTestId("borrow-category-section");
    expect(borrowCatSection).toBeInTheDocument();
    const borrowCatSelects = within(borrowCatSection).getAllByRole("combobox");
    fireEvent.change(borrowCatSelects[0]!, { target: { value: "cat-farm" } });
    const borrowCatSelectsAfter = within(borrowCatSection).getAllByRole("combobox");
    if (borrowCatSelectsAfter[1]) {
      fireEvent.change(borrowCatSelectsAfter[1], { target: { value: "sub-seed" } });
    }
    fireEvent.click(within(dialog).getByRole("button", { name: /New person/i }));
    const personNameInput = within(dialog).getByPlaceholderText(/Person|Name/i);
    fireEvent.change(personNameInput, { target: { value: "Sarpanch Ji" } });
    fireEvent.click(within(dialog).getByRole("button", { name: /^Add$/i }));

    fireEvent.click(within(dialog).getByRole("button", { name: /^Save$/i }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as FinanceData;
    expect(saved.transactions).toHaveLength(1);
    expect(saved.transactions[0]).toMatchObject({
      kind: "borrow",
      amount: 120,
      accountId: "",
      borrower: "Sarpanch Ji",
      splits: [{ categoryId: "cat-farm", subcategoryId: "sub-seed", amount: 120 }],
    });
  });
});
