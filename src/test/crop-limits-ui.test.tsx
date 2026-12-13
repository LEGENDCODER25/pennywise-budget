import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, describe, expect, it } from "vitest";
import { ConfirmProvider } from "@/components/finance/ConfirmDialog";
import { Route as DebtsRoute } from "@/routes/debts";
import { FinanceProvider } from "@/lib/finance-store";
import { emptyData } from "@/lib/finance";

const DebtsPage = DebtsRoute.options.component as ComponentType;

describe("DebtsPage Crop Limit / Revolving Loan UI", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("ledgerly:data:v1", JSON.stringify(emptyData()));
  });

  it("renders Crop Limit / Revolving Loan option inside DebtsPage, creates a limit, pays interest only, and settles & renews", async () => {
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

    // Open Settle & Renew Limit dialog and settle & renew in one click
    fireEvent.click(screen.getByRole("button", { name: /Settle & Renew Limit/i }));
    const settleRenewButtons = screen.getAllByRole("button", { name: /Settle & Renew Limit/i });
    fireEvent.click(settleRenewButtons[settleRenewButtons.length - 1]!);

    expect(await screen.findByText("Cycle #2")).toBeInTheDocument();
    expect(screen.getAllByText("Settled").length).toBeGreaterThan(0);
  });
});
