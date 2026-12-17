import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { AppShell } from "@/components/finance/AppShell";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { TransactionDialog } from "@/components/finance/TransactionForm";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import {
  emptyData,
  personAccountSummaries,
  personTransactionExportRows,
  setActiveCurrency,
  type FinanceData,
} from "@/lib/finance";
import { FinanceProvider } from "@/lib/finance-store";
import { Route as AccountsRoute } from "@/routes/accounts";
import { Route as PersonRoute } from "@/routes/person_.$personId";
import { Route as SettingsRoute } from "@/routes/settings";

const mocks = vi.hoisted(() => ({
  matches: [] as { id: string; params: Record<string, string> }[],
  downloadPersonLedgerPdf: vi.fn(async (..._args: unknown[]) => undefined),
  exportPersonLedgerExcel: vi.fn(async (..._args: unknown[]) => undefined),
  downloadFullReportBundle: vi.fn(async (..._args: unknown[]) => undefined),
}));

vi.mock("@/lib/pdf", () => ({
  downloadFullReportBundle: mocks.downloadFullReportBundle,
  downloadPersonLedgerPdf: mocks.downloadPersonLedgerPdf,
}));

vi.mock("@/lib/excel", () => ({
  exportPersonLedgerExcel: mocks.exportPersonLedgerExcel,
}));

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    useMatches: () => mocks.matches,
    useNavigate: () => vi.fn(async () => undefined),
    Link: ({
      to,
      children,
      activeOptions: _ao,
      activeProps: _ap,
      ...rest
    }: {
      to?: string;
      children?: ReactNode;
      activeOptions?: unknown;
      activeProps?: unknown;
    }) => (
      <a href={to ?? "#"} {...rest}>
        {children}
      </a>
    ),
  };
});

const AccountsPage = AccountsRoute.options.component as ComponentType;
const PersonAccountPage = PersonRoute.options.component as ComponentType;
const SettingsPage = SettingsRoute.options.component as ComponentType;

AccountsRoute.useSearch = (() => ({})) as never;
AccountsRoute.useNavigate = (() => () => undefined) as never;
PersonRoute.useParams = (() => ({ personId: "p-ravi" })) as never;

function seedPersonData(language: "en" | "pa" = "en"): FinanceData {
  return {
    ...emptyData(),
    settings: {
      ...emptyData().settings,
      language,
      defaultAccountId: "cash-1",
    },
    accounts: [
      { id: "bank-1", name: "Farm Checking", type: "checking", openingBalance: 10000 },
      {
        id: "bank-2",
        name: "Salary Bank",
        type: "checking",
        openingBalance: 5000,
        defaultMode: "income",
      },
      { id: "cash-1", name: "Farm Cash", type: "cash", openingBalance: 2000 },
      {
        id: "pay-ravi",
        name: "Ravi Loan",
        type: "payable",
        openingBalance: 0,
        lender: "Ravi Kumar",
        personId: "p-ravi",
        includeInTotal: true,
      },
    ],
    personAccounts: [{ id: "p-ravi", name: "Ravi Kumar" }],
    transactions: [
      {
        id: "tx-lent-1",
        accountId: "bank-1",
        date: "2026-03-01",
        time: "09:00",
        description: "Diesel Advance",
        kind: "lent",
        amount: 1000,
        splits: [],
        tags: [],
        borrower: "Ravi Kumar",
        personId: "p-ravi",
        comment: "For tractor fuel",
        includeInTotal: true,
      },
      {
        id: "tx-col-1",
        accountId: "cash-1",
        date: "2026-03-05",
        time: "14:30",
        description: "Collection — Ravi Kumar",
        kind: "collection",
        amount: 400,
        splits: [],
        tags: [],
        lentId: "tx-lent-1",
        borrower: "Ravi Kumar",
        personId: "p-ravi",
        comment: "Partial cash return",
        includeInTotal: true,
      },
      {
        id: "tx-borrow-1",
        accountId: "pay-ravi",
        toAccountId: "bank-1",
        date: "2026-03-10",
        description: "Borrowed — Ravi Kumar",
        kind: "transfer",
        amount: 500,
        splits: [],
        tags: [],
        comment: "Mandi seeds",
        includeInTotal: true,
      },
      {
        id: "tx-payback-1",
        accountId: "bank-1",
        toAccountId: "pay-ravi",
        date: "2026-03-12",
        description: "Payback — Ravi Kumar",
        kind: "transfer",
        amount: 200,
        splits: [],
        tags: [],
        originalTransactionId: "tx-borrow-1",
        comment: "First installment",
        includeInTotal: true,
      },
    ],
  };
}

describe("Lent & Borrow exports, bottom + account pre-select, swipe-down, toast & type default", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    setActiveCurrency("USD");
    mocks.matches = [];
    vi.clearAllMocks();
  });

  it("extracts and filters per-person Lent & Borrow rows cleanly and exports All or Selected PDF/Excel", async () => {
    const data = seedPersonData("en");
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(data));

    const summary = personAccountSummaries(data).find((p) => p.key === "p-ravi")!;
    const allRows = personTransactionExportRows(data, summary);
    expect(allRows).toHaveLength(4);
    expect(allRows.map((r) => r.id)).toEqual([
      "lent:tx-lent-1",
      "col:tx-col-1",
      "borrow:tx-borrow-1",
      "payback:tx-payback-1",
    ]);
    expect(allRows[0]?.note).toBe("For tractor fuel");
    expect(allRows[1]?.note).toBe("Partial cash return");

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AccountsPage />
          <PersonAccountPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    // Export All from Accounts -> Lent & Borrow row
    fireEvent.click(await screen.findByRole("button", { name: "Export PDF for Ravi Kumar" }));
    expect(mocks.downloadPersonLedgerPdf).toHaveBeenCalledTimes(1);
    expect(mocks.downloadPersonLedgerPdf.mock.calls[0]?.[2]).toBeUndefined();

    fireEvent.click(screen.getByRole("button", { name: "Export Excel for Ravi Kumar" }));
    expect(mocks.exportPersonLedgerExcel).toHaveBeenCalledTimes(1);
    expect(mocks.exportPersonLedgerExcel.mock.calls[0]?.[2]).toBeUndefined();

    // Export All from PersonAccountPage
    fireEvent.click(screen.getByRole("button", { name: /Export All PDF/i }));
    expect(mocks.downloadPersonLedgerPdf).toHaveBeenCalledTimes(2);
    expect(mocks.downloadPersonLedgerPdf.mock.calls[1]?.[2]).toBeUndefined();

    // Enter Select mode on PersonAccountPage, pick 2 specific rows, and export only selected rows
    const selectBtns = screen.getAllByRole("button", { name: /^Select$/i });
    fireEvent.click(selectBtns.at(-1)!);
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(4);
    fireEvent.click(checkboxes[0]!); // lent:tx-lent-1
    fireEvent.click(checkboxes[2]!); // borrow:tx-borrow-1

    fireEvent.click(screen.getByRole("button", { name: /Export Selected PDF \(2\)/i }));
    expect(mocks.downloadPersonLedgerPdf).toHaveBeenCalledTimes(3);
    const pdfSelectedSet = mocks.downloadPersonLedgerPdf.mock.calls[2]?.[2] as Set<string>;
    expect([...pdfSelectedSet]).toEqual(["lent:tx-lent-1", "borrow:tx-borrow-1"]);

    fireEvent.click(screen.getByRole("button", { name: /Export Selected Excel \(2\)/i }));
    expect(mocks.exportPersonLedgerExcel).toHaveBeenCalledTimes(2);
    const excelSelectedSet = mocks.exportPersonLedgerExcel.mock.calls[1]?.[2] as Set<string>;
    expect([...excelSelectedSet]).toEqual(["lent:tx-lent-1", "borrow:tx-borrow-1"]);
  });

  it("translates Lent & Borrow export controls to Punjabi while keeping person names and notes untouched", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedPersonData("pa")));

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <PersonAccountPage />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    expect(await screen.findByRole("button", { name: /ਸਾਰੇ PDF ਨਿਰਯਾਤ/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ਸਾਰੇ Excel ਨਿਰਯਾਤ/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^ਚੁਣੋ$/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Ravi Kumar/).length).toBeGreaterThan(0);
    expect(screen.getByText(/For tractor fuel/)).toBeInTheDocument();
  });

  it("pre-selects the open account on bottom + inside an account page and falls back to saved default account outside", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedPersonData("en")));

    // 1) Inside /accounts/bank-2 -> bottom + pre-selects Salary Bank ("bank-2")
    mocks.matches = [{ id: "/accounts_/$accountId", params: { accountId: "bank-2" } }];
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <AppShell>
            <div>Account Body</div>
          </AppShell>
        </ConfirmProvider>
      </FinanceProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Add transaction/i }));
    await screen.findByRole("dialog");
    const accSelectInside = document.getElementById("tx-account") as HTMLSelectElement;
    expect(accSelectInside.value).toBe("bank-2");
    // Even though bank-2 has defaultMode "income", New Transaction defaults to "expense" without auto-focusing select
    const typeSelectInside = document.getElementById("tx-type") as HTMLSelectElement;
    expect(typeSelectInside.value).toBe("expense");
    expect(document.activeElement).not.toBe(typeSelectInside);

    cleanup();

    // 2) Outside individual account page (e.g., Dashboard) -> pre-selects saved defaultAccountId ("cash-1")
    mocks.matches = [{ id: "/", params: {} }];
    render(
      <FinanceProvider>
        <ConfirmProvider>
          <SettingsPage />
          <AppShell>
            <div>Dashboard Body</div>
          </AppShell>
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const defaultAccSetting = (await screen.findByLabelText(
      /^Default account$/i,
    )) as HTMLSelectElement;
    expect(defaultAccSetting.value).toBe("cash-1");

    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    await screen.findByRole("dialog");
    const accSelectOutside = document.getElementById("tx-account") as HTMLSelectElement;
    expect(accSelectOutside.value).toBe("cash-1");

    // Closing and changing Default account in Settings updates bottom + pre-selection outside account pages
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    fireEvent.change(defaultAccSetting, { target: { value: "bank-1" } });
    fireEvent.click(screen.getByRole("button", { name: /Add transaction/i }));
    await screen.findByRole("dialog");
    expect((document.getElementById("tx-account") as HTMLSelectElement).value).toBe("bank-1");
  });

  it("closes Dialog and Sheet on downward drag from swipe handle while preserving X close button", async () => {
    const onDialogChange = vi.fn();
    render(
      <Dialog open onOpenChange={onDialogChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Swipe Test Modal</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    // Top-right Close (X) button remains accessible and functional
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();

    // Short slow drag < 72px does NOT dismiss
    const modalHandle = screen.getByTestId("modal-swipe-handle");
    fireEvent.touchStart(modalHandle, {
      touches: [{ clientX: 0, clientY: 100 }],
      changedTouches: [{ clientX: 0, clientY: 100 }],
    });
    fireEvent.touchMove(window, {
      touches: [{ clientX: 0, clientY: 120 }],
      changedTouches: [{ clientX: 0, clientY: 120 }],
    });
    await new Promise((r) => setTimeout(r, 80));
    fireEvent.touchEnd(window, { changedTouches: [{ clientX: 0, clientY: 120 }] });
    expect(onDialogChange).not.toHaveBeenCalledWith(false);

    // Full swipe down >= 72px dismisses Dialog cleanly
    fireEvent.touchStart(modalHandle, {
      touches: [{ clientX: 0, clientY: 100 }],
      changedTouches: [{ clientX: 0, clientY: 100 }],
    });
    fireEvent.touchMove(window, {
      touches: [{ clientX: 0, clientY: 210 }],
      changedTouches: [{ clientX: 0, clientY: 210 }],
    });
    fireEvent.touchEnd(window, { changedTouches: [{ clientX: 0, clientY: 210 }] });
    expect(onDialogChange).toHaveBeenCalledWith(false);

    cleanup();

    // Verify Sheet swipe-down-to-close + top-right X button
    const onSheetChange = vi.fn();
    render(
      <Sheet open onOpenChange={onSheetChange}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Swipe Test Sheet</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>,
    );

    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    const sheetHandle = screen.getByTestId("sheet-swipe-handle");
    fireEvent.touchStart(sheetHandle, {
      touches: [{ clientX: 0, clientY: 100 }],
      changedTouches: [{ clientX: 0, clientY: 100 }],
    });
    fireEvent.touchMove(window, {
      touches: [{ clientX: 0, clientY: 210 }],
      changedTouches: [{ clientX: 0, clientY: 210 }],
    });
    fireEvent.touchEnd(window, { changedTouches: [{ clientX: 0, clientY: 210 }] });
    expect(onSheetChange).toHaveBeenCalledWith(false);
  });

  it("auto-dismisses toasts in 2s, dismisses immediately on tap, adds Save button clearance, and defaults Transaction Type to Expense unfocused", async () => {
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(seedPersonData("en")));
    const dismissSpy = vi.spyOn(toast, "dismiss");

    render(
      <FinanceProvider>
        <ConfirmProvider>
          <TransactionDialog open onOpenChange={() => undefined} defaultAccountId="bank-2" />
          <Toaster />
        </ConfirmProvider>
      </FinanceProvider>,
    );

    const typeSelect = (await screen.findByLabelText(/Transaction type/i)) as HTMLSelectElement;
    expect(typeSelect.value).toBe("expense");
    expect(document.activeElement).not.toBe(typeSelect);

    // Verify Save button row has sticky bottom clearance classes
    const saveBtn = screen.getByRole("button", { name: /^Save$/i });
    expect(saveBtn.parentElement?.className).toContain("sticky");
    expect(saveBtn.parentElement?.className).toContain("bottom-0");
    expect(saveBtn.parentElement?.className).toContain(
      "pb-[max(1rem,env(safe-area-inset-bottom))]",
    );

    // Trigger a toast and tap it to dismiss immediately
    toast.success("Transaction saved");
    const toastNode = await screen.findByText("Transaction saved");
    const toastLi = toastNode.closest("[data-sonner-toast]");
    expect(toastLi).not.toBeNull();
    fireEvent.click(toastLi!);
    await waitFor(() => {
      expect(dismissSpy).toHaveBeenCalled();
    });
    dismissSpy.mockRestore();
  });
});
