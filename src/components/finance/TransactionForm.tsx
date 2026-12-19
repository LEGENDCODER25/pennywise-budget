import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight, ImagePlus, Plus, Receipt, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { resizeReceiptToDataUrl } from "@/lib/account-icons";
import { BilingualText } from "@/components/ui/bilingual-text";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  accountBalance,
  accountSplitRemaining,
  accountStatementCycles,
  advance,
  canReturn,
  categoryLabel,
  cents,
  isUncategorized,
  KIND_LABEL,
  legacyPersonKey,
  money,
  nowTime,
  personAccountOptions,
  splitLentId,
  splitRemaining,
  TX_TYPES,
  uid,
  validateAccountSplits,
  validateReturn,
  validateSplits,
  validateTransfer,
  visibleAccounts,
  visibleCategories,
  type AccountSplit,
  type Frequency,
  type Recurring,
  type Split,
  type Transaction,
  type TxKind,
} from "@/lib/finance";
import { borrowingTransactions, isRegularDepositAccount } from "@/lib/transaction-links";
import { today, useFinance } from "@/lib/finance-store";
import { DICT, useT } from "@/lib/i18n";
import { MoneyInput, formatMoneyInput, parseMoneyValue } from "./MoneyInput";
import { NativeSelect } from "./NativeSelect";
import { PersonAccountSelect } from "./PersonAccountSelect";
import { ReceiptViewerDialog } from "./ReceiptViewerDialog";
import { FieldLabel, RequiredMark } from "./RequiredLabel";

const parseTags = (s: string) => [
  ...new Set(
    s
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  ),
];

interface Row {
  key: string;
  categoryId: string;
  subcategoryId: string;
  amount: string;
  tags: string;
  isLent: boolean;
  borrower: string;
  personId: string;
  personKey: string;
  lentId: string;
}

interface AccountRow {
  key: string;
  accountId: string;
  amount: string;
  percentage: string;
}

function recalculateAccountRowsForTotal(
  rows: AccountRow[],
  nextTotal: number,
  isIncome: boolean,
): AccountRow[] {
  if (!isIncome) return rows;
  const pctIndexes: number[] = [];
  let sumPct = 0;
  rows.forEach((r, idx) => {
    const raw = r.percentage.trim();
    if (!raw) return;
    const pct = Number(raw);
    if (Number.isFinite(pct) && pct >= 0) {
      pctIndexes.push(idx);
      sumPct += pct;
    }
  });
  if (pctIndexes.length === 0) return rows;
  const totalCents = Math.max(0, cents(nextTotal));
  const exact100 = pctIndexes.length === rows.length && Math.abs(sumPct - 100) < 1e-4;
  let allocatedCents = 0;
  const lastPctIdx = pctIndexes[pctIndexes.length - 1]!;
  return rows.map((r, idx) => {
    if (!pctIndexes.includes(idx)) return r;
    const pct = Number(r.percentage);
    const rowCents =
      exact100 && idx === lastPctIdx
        ? Math.max(0, totalCents - allocatedCents)
        : Math.round((totalCents * pct) / 100);
    allocatedCents += rowCents;
    return { ...r, amount: formatMoneyInput(rowCents / 100) };
  });
}

export function TransactionDialog({
  open,
  onOpenChange,
  initial,
  defaultAccountId,
  defaultToAccountId,
  defaultKind,
  defaultStatementPeriodId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial?: Transaction | undefined;
  defaultAccountId?: string | undefined;
  defaultToAccountId?: string | undefined;
  defaultKind?: TxKind | undefined;
  defaultStatementPeriodId?: string | undefined;
}) {
  const { t } = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {initial ? t("editTransaction") : t("newTransaction")}
          </DialogTitle>
        </DialogHeader>
        {open && (
          <TxForm
            key={`${initial?.id ?? "new"}-${defaultAccountId ?? ""}-${defaultToAccountId ?? ""}-${defaultKind ?? ""}-${defaultStatementPeriodId ?? ""}`}
            initial={initial}
            defaultAccountId={defaultAccountId}
            defaultToAccountId={defaultToAccountId}
            defaultKind={defaultKind}
            defaultStatementPeriodId={defaultStatementPeriodId}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TxForm({
  initial,
  defaultAccountId,
  defaultToAccountId,
  defaultKind,
  defaultStatementPeriodId,
  onDone,
}: {
  initial?: Transaction | undefined;
  defaultAccountId?: string | undefined;
  defaultToAccountId?: string | undefined;
  defaultKind?: TxKind | undefined;
  defaultStatementPeriodId?: string | undefined;
  onDone: () => void;
}) {
  const { data, update } = useFinance();
  const { t, tf, kindLabel, translateErr } = useT();
  const formRef = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      if (initial) {
        formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
      }
      const target = amountRef.current ?? formRef.current?.querySelector<HTMLElement>("#tx-amount");
      target?.focus?.({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [initial]);

  const shownAccounts = visibleAccounts(data);
  const shownCategories = visibleCategories(data);
  const fallbackPayFromAcc = defaultToAccountId
    ? (shownAccounts.find(
        (a) =>
          a.id !== defaultToAccountId &&
          (a.type === "checking" || a.type === "savings" || a.type === "cash"),
      ) ??
      shownAccounts.find((a) => a.id !== defaultToAccountId) ??
      data.accounts.find((a) => a.id !== defaultToAccountId))
    : undefined;
  const savedDefaultAccountId =
    data.settings.defaultAccountId &&
    shownAccounts.some((a) => a.id === data.settings.defaultAccountId)
      ? data.settings.defaultAccountId
      : undefined;
  const initialAccId =
    initial?.accountId ??
    defaultAccountId ??
    fallbackPayFromAcc?.id ??
    savedDefaultAccountId ??
    shownAccounts[0]?.id ??
    data.accounts[0]?.id ??
    "";
  const initialStmtCycle =
    !initial && defaultToAccountId && defaultStatementPeriodId
      ? accountStatementCycles(data, defaultToAccountId).find(
          (c) => c.id === defaultStatementPeriodId,
        )
      : undefined;
  const [accountId, setAccountId] = useState(initialAccId);
  const [date, setDate] = useState(initial?.date ?? today());
  const [time, setTime] = useState(initial ? (initial.time ?? "") : nowTime());
  const [description, setDescription] = useState(
    initial?.description ??
      (defaultToAccountId
        ? `${data.accounts.find((a) => a.id === defaultToAccountId)?.name ?? ""} Payment`.trim()
        : ""),
  );
  const [kind, setKind] = useState<TxKind>(initial?.kind ?? defaultKind ?? "expense");
  const [amount, setAmount] = useState(
    initial
      ? formatMoneyInput(initial.amount)
      : initialStmtCycle
        ? formatMoneyInput(initialStmtCycle.remainingStatementBalance)
        : "0",
  );
  const [receiptImage, setReceiptImage] = useState(initial?.receiptImage ?? "");
  const [receiptViewerOpen, setReceiptViewerOpen] = useState(false);
  const receiptFileRef = useRef<HTMLInputElement | null>(null);
  const [tags, setTags] = useState(initial?.tags.join(", ") ?? "");
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [debtId, setDebtId] = useState(initial?.debtId ?? "");
  const [toAccountId, setToAccount] = useState(initial?.toAccountId ?? defaultToAccountId ?? "");
  const [cardPayMode, setCardPayMode] = useState<"general" | "statement">(
    initial?.statementPeriodId || defaultStatementPeriodId ? "statement" : "general",
  );
  const [statementPeriodId, setStatementPeriodId] = useState(
    initial?.statementPeriodId ?? defaultStatementPeriodId ?? "",
  );
  const [originalBorrowId, setOriginalBorrow] = useState(initial?.originalTransactionId ?? "");
  const [originalExpenseId, setOriginalExpense] = useState(initial?.originalExpenseId ?? "");
  const [direction, setDirection] = useState<"" | "credit" | "debit">(initial?.direction ?? "");
  const [includeInTotal, setInclude] = useState(initial?.includeInTotal !== false);
  const personOpts = personAccountOptions(data);
  const resolvePerson = (pid?: string, name?: string) => {
    if (pid) {
      const byId = personOpts.find((o) => o.personId === pid);
      if (byId) return { key: byId.key, personId: byId.personId ?? "", name: byId.name };
    }
    const trimmed = name?.trim() ?? "";
    if (!trimmed) return { key: "", personId: "", name: "" };
    const byName = personOpts.find((o) => o.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (byName) return { key: byName.key, personId: byName.personId ?? "", name: byName.name };
    return { key: legacyPersonKey(trimmed), personId: "", name: trimmed };
  };

  const initPerson = resolvePerson(initial?.personId, initial?.borrower);
  const [borrower, setBorrower] = useState(initPerson.name);
  const [personId, setPersonId] = useState(initPerson.personId);
  const [personKey, setPersonKey] = useState(initPerson.key);
  const [purpose, setPurpose] = useState(initial?.purpose ?? "");
  const [repeat, setRepeat] = useState<"" | Frequency>("");
  const hasInitialAdvancedValues = Boolean(
    initial && (initial.purpose || initial.tags.length > 0 || initial.comment?.trim()),
  );
  const [advancedOpen, setAdvancedOpen] = useState(hasInitialAdvancedValues);
  const isTransfer = kind === "transfer";
  const isBorrow = kind === "borrow";
  const isDebtPayment = kind === "expense" && !!debtId;
  const noCats = isUncategorized(kind);
  const isReturn = kind === "refund" || kind === "reimbursement";
  const canSplitAccount = kind === "expense" || kind === "income";
  const canLentSplit = kind === "expense" && direction !== "credit";
  const [accountSplit, setAccountSplit] = useState((initial?.accountSplits?.length ?? 0) > 1);
  const makeAccountRow = (accId = "", amt = "0", pct = ""): AccountRow => ({
    key: uid(),
    accountId: accId,
    amount: amt,
    percentage: pct,
  });
  const [accountRows, setAccountRows] = useState<AccountRow[]>(
    initial?.accountSplits?.length
      ? initial.accountSplits.map((s) =>
          makeAccountRow(
            s.accountId,
            formatMoneyInput(s.amount),
            s.percentage !== undefined ? String(s.percentage) : "",
          ),
        )
      : [makeAccountRow(initialAccId, initial ? formatMoneyInput(initial.amount) : "0")],
  );
  const splitAccountPool = shownAccounts.filter(
    (a) =>
      a.type === "cash" || a.type === "checking" || a.type === "savings" || a.type === "credit",
  );
  const [split, setSplit] = useState((initial?.splits.length ?? 0) > 1);
  const toRow = (s?: Split, existingLentId?: string): Row => {
    const p = resolvePerson(s?.personId, s?.borrower);
    return {
      key: uid(),
      categoryId: s?.categoryId ?? "",
      subcategoryId: s?.subcategoryId ?? "",
      amount: s ? formatMoneyInput(s.amount) : "0",
      tags: s?.tags?.join(", ") ?? "",
      isLent: !!s?.isLent,
      borrower: p.name,
      personId: p.personId,
      personKey: p.key,
      lentId: s?.lentId ?? existingLentId ?? "",
    };
  };
  const [rows, setRows] = useState<Row[]>(
    initial?.splits.length
      ? initial.splits.map((s, idx) =>
          toRow(s, s.isLent ? splitLentId(initial.id, idx, s) : undefined),
        )
      : [toRow()],
  );

  const total = parseMoneyValue(amount);
  const buildAccountSplits = (): AccountSplit[] =>
    accountRows.map((r) => {
      const pctNum = r.percentage.trim() !== "" ? parseFloat(r.percentage) : undefined;
      return {
        accountId: r.accountId,
        amount: parseMoneyValue(r.amount),
        ...(kind === "income" && pctNum !== undefined && Number.isFinite(pctNum) && pctNum >= 0
          ? { percentage: Math.round(pctNum * 100) / 100 }
          : {}),
      };
    });
  const accountSplits = canSplitAccount && accountSplit ? buildAccountSplits() : [];
  const accountAllocated = accountSplits.reduce((s, x) => s + cents(x.amount), 0) / 100;
  const accountRemaining = accountSplitRemaining(total, accountSplits);
  const accountSplitError =
    canSplitAccount && accountSplit ? validateAccountSplits(total, accountSplits) : null;
  const effectiveRows = split ? rows : rows.slice(0, 1);
  const buildSplits = (assignNewLentIds: boolean): Split[] =>
    effectiveRows.map((r) => {
      const splitTags = parseTags(r.tags);
      if (kind === "expense" && r.isLent) {
        return {
          categoryId: "",
          amount: split ? Number(r.amount) || 0 : total,
          isLent: true,
          borrower: r.borrower.trim(),
          ...(r.personId ? { personId: r.personId } : {}),
          ...(r.lentId || assignNewLentIds ? { lentId: r.lentId || uid() } : {}),
          ...(splitTags.length ? { tags: splitTags } : {}),
        };
      }
      return {
        categoryId: r.categoryId,
        ...(r.subcategoryId ? { subcategoryId: r.subcategoryId } : {}),
        amount: split ? Number(r.amount) || 0 : total,
        ...(splitTags.length ? { tags: splitTags } : {}),
      };
    });
  const splits = buildSplits(false);
  const hasInvalidCreditLent =
    kind === "expense" && direction === "credit" && effectiveRows.some((r) => r.isLent);
  const linkedExpense =
    isReturn && originalExpenseId
      ? data.transactions.find((x) => x.id === originalExpenseId)
      : undefined;
  const isRepayment =
    isTransfer && data.accounts.some((a) => a.id === toAccountId && a.type === "payable");
  const targetCreditAcc = isTransfer
    ? data.accounts.find((a) => a.id === toAccountId && a.type === "credit")
    : undefined;
  const isCardPayment = !!targetCreditAcc;
  const cardCycles = targetCreditAcc
    ? accountStatementCycles(data, targetCreditAcc.id, initial?.id)
    : [];
  const payableCardCycles = cardCycles.filter(
    (c) => c.statementOwed > 0 || c.id === statementPeriodId,
  );
  const selectorCardCycles = payableCardCycles.length > 0 ? payableCardCycles : cardCycles;
  const selectedCardCycle = selectorCardCycles.find((c) => c.id === statementPeriodId);
  const overallCardBalance = targetCreditAcc ? accountBalance(data, targetCreditAcc.id) : 0;

  const borrows = isRepayment ? borrowingTransactions(data, toAccountId) : [];
  const repaymentOriginal = borrows.some((tx) => tx.id === originalBorrowId)
    ? originalBorrowId
    : borrows.length === 1
      ? (borrows[0]?.id ?? "")
      : "";
  const returnErr =
    isReturn && !originalExpenseId && !initial
      ? "Choose the original expense."
      : linkedExpense && !initial
        ? validateReturn(data, linkedExpense, total)
        : null;
  const regularDepositAccounts = shownAccounts.filter(isRegularDepositAccount);
  const borrowHasOptionalCat = isBorrow && !accountId && !!rows[0]?.categoryId;
  const debtPaymentHasNoCat =
    isDebtPayment && effectiveRows.every((r) => !r.categoryId && !r.isLent);
  const splitError = isTransfer
    ? validateTransfer(data, accountId, toAccountId, total)
    : kind === "lent" && !borrower.trim()
      ? "Enter the borrower's name."
      : isBorrow && !borrower.trim()
        ? "Enter the lender's name."
        : noCats
          ? total > 0
            ? null
            : "Enter a total amount greater than zero."
          : debtPaymentHasNoCat
            ? total > 0
              ? null
              : "Enter a total amount greater than zero."
            : hasInvalidCreditLent
              ? "Credit (+) transactions cannot include a Lent split."
              : validateSplits(total, splits);
  const cardPaymentErr =
    isCardPayment && cardPayMode === "statement" && !statementPeriodId
      ? "Choose a statement period."
      : null;
  const error =
    !isBorrow && !(canSplitAccount && accountSplit) && !accountId
      ? "Add an account first."
      : !date
        ? "Choose a date."
        : !Number.isFinite(total)
          ? "Enter a valid amount."
          : !description.trim()
            ? "Add a description."
            : !noCats && !debtPaymentHasNoCat && split && rows.length < 2
              ? "A split needs at least two lines."
              : isRepayment && borrows.length > 0 && !repaymentOriginal
                ? "Choose the original borrowing."
                : (cardPaymentErr ?? accountSplitError ?? returnErr ?? splitError);
  const remaining = splitRemaining(total, splits);

  const setAccountRow = (key: string, patch: Partial<AccountRow>) =>
    setAccountRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const handleAccountPercentageChange = (key: string, nextPct: string) => {
    setAccountRows((rs) => {
      const updated = rs.map((r) => (r.key === key ? { ...r, percentage: nextPct } : r));
      return recalculateAccountRowsForTotal(updated, total, kind === "income");
    });
  };

  const handleTotalAmountChange = (nextVal: string) => {
    setAmount(nextVal);
    if (canSplitAccount && accountSplit && kind === "income") {
      setAccountRows((rs) => recalculateAccountRowsForTotal(rs, Number(nextVal) || 0, true));
    }
  };

  const toggleAccountSplit = (on: boolean) => {
    setAccountSplit(on);
    if (on) {
      setAccountRows((rs) => {
        const firstAccId = rs[0]?.accountId || accountId;
        const firstAmt = rs[0]?.amount && Number(rs[0].amount) > 0 ? rs[0].amount : amount;
        const first = { ...(rs[0] ?? makeAccountRow()), accountId: firstAccId, amount: firstAmt };
        const second = rs[1] ?? makeAccountRow();
        return rs.length >= 2 ? rs : [first, second];
      });
    }
  };

  const setRow = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const toggleSplit = (on: boolean) => {
    setSplit(on);
    if (on) {
      setRows((rs) => {
        const firstAmt = rs[0]?.amount && Number(rs[0].amount) > 0 ? rs[0].amount : amount;
        const first = { ...(rs[0] ?? toRow()), amount: firstAmt };
        return rs.length >= 2 ? rs : [first, toRow()];
      });
    }
  };

  const save = () => {
    if (error) return;
    const savedSplits: Split[] = isBorrow
      ? borrowHasOptionalCat
        ? [
            {
              categoryId: rows[0]!.categoryId,
              ...(rows[0]!.subcategoryId ? { subcategoryId: rows[0]!.subcategoryId } : {}),
              amount: Math.round(total * 100) / 100,
            },
          ]
        : []
      : noCats || debtPaymentHasNoCat
        ? []
        : buildSplits(true);
    const savedAccountSplits = canSplitAccount && accountSplit ? buildAccountSplits() : undefined;
    const primaryAccountId = isBorrow
      ? accountId
      : (savedAccountSplits?.[0]?.accountId ?? accountId);
    const tx: Transaction = {
      id: initial?.id ?? uid(),
      accountId: primaryAccountId,
      ...(savedAccountSplits ? { accountSplits: savedAccountSplits } : {}),
      date,
      ...(time ? { time } : {}),
      description: description.trim(),
      kind,
      amount: Math.round(total * 100) / 100,
      splits: savedSplits,
      includeInTotal,
      ...(isTransfer
        ? {
            toAccountId,
            ...(isCardPayment && cardPayMode === "statement" && statementPeriodId
              ? { statementPeriodId }
              : {}),
          }
        : !noCats && direction
          ? { direction }
          : {}),
      ...(noCats && kind !== "transfer" && borrower.trim() ? { borrower: borrower.trim() } : {}),
      ...(noCats && kind !== "transfer" && personId ? { personId } : {}),
      ...(kind === "collection" && initial?.lentId ? { lentId: initial.lentId } : {}),
      ...(isReturn && originalExpenseId ? { originalExpenseId } : {}),
      ...(isRepayment && repaymentOriginal ? { originalTransactionId: repaymentOriginal } : {}),
      ...(purpose ? { purpose } : {}),
      ...(comment.trim() ? { comment: comment.trim() } : {}),
      ...(receiptImage ? { receiptImage } : {}),
      tags: [
        ...new Set([
          ...parseTags(tags),
          ...(noCats ? [] : savedSplits.flatMap((s) => s.tags ?? [])),
        ]),
      ],
      ...(kind === "expense" && debtId ? { debtId } : {}),
      createdAt: initial?.createdAt ?? new Date().toISOString(),
    };
    const rule: Recurring | null =
      !initial && repeat
        ? (() => {
            const { id: _i, date: _d, time: _t, createdAt: _c, ...template } = tx;
            return { id: uid(), frequency: repeat, nextDate: advance(date, repeat), template };
          })()
        : null;
    if (rule) tx.recurringId = rule.id;
    update((d) => ({
      ...d,
      recurring: rule ? [...d.recurring, rule] : d.recurring,
      transactions: initial
        ? d.transactions.map((t) => (t.id === tx.id ? tx : t))
        : [...d.transactions, tx],
    }));
    toast.success(initial ? t("txUpdated") : t("txAdded"));
    onDone();
  };

  return (
    <div ref={formRef} className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <DialogBody className="space-y-4">
        <div
          className="flex flex-col items-center border-0 bg-transparent p-0 py-1 text-center shadow-none"
          data-testid="tx-amount-section"
        >
          <FieldLabel
            htmlFor="tx-amount"
            required
            className="justify-center text-xs font-medium uppercase tracking-wider text-muted-foreground"
          >
            {t("totalAmount")}
          </FieldLabel>
          <MoneyInput
            ref={amountRef}
            id="tx-amount"
            autoFocus
            min="0"
            step="0.01"
            value={amount}
            onValueChange={handleTotalAmountChange}
            className="mt-1 h-auto w-full border-0 bg-transparent px-0 py-1 text-center text-4xl font-bold tracking-tight shadow-none ring-0 focus-visible:ring-0 focus-visible:outline-hidden sm:text-5xl"
          />
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="tx-type" required>
            {t("transactionType")}
          </FieldLabel>
          <NativeSelect
            id="tx-type"
            value={kind}
            onChange={(e) => setKind(e.target.value as TxKind)}
          >
            {(initial && !TX_TYPES.includes(initial.kind)
              ? [...TX_TYPES, initial.kind]
              : TX_TYPES
            ).map((k) => (
              <option key={k} value={k}>
                {kindLabel(k, KIND_LABEL[k])}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="grid gap-3 sm:grid-cols-2" data-testid="tx-core-section">
          <div
            className="flex flex-row flex-wrap items-end gap-3.5 sm:col-span-2"
            data-testid="tx-datetime-row"
          >
            <div className="min-w-0 max-w-full space-y-1.5">
              <FieldLabel htmlFor="tx-date" required>
                {t("date")}
              </FieldLabel>
              <Input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
              />
            </div>
            <div className="min-w-0 max-w-full space-y-1.5">
              <Label htmlFor="tx-time">{t("time")}</Label>
              <Input
                id="tx-time"
                type="time"
                step={60}
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
              />
            </div>
          </div>
          <div
            data-testid="account-split-section"
            className={`min-w-0 space-y-1.5 sm:col-span-2 ${canSplitAccount && accountSplit ? "rounded-md border border-border p-3" : ""}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FieldLabel
                htmlFor={canSplitAccount && accountSplit ? undefined : "tx-account"}
                required={!isBorrow}
              >
                {isTransfer
                  ? t("fromAccount")
                  : isBorrow
                    ? t("depositToAccountLabel")
                    : t("account")}
              </FieldLabel>
              {canSplitAccount && (
                <div
                  role="group"
                  aria-label={t("accountSplitModeAria")}
                  className="grid max-w-full grid-cols-2 gap-1 rounded-md bg-muted p-0.5 text-xs"
                >
                  <Button
                    type="button"
                    size="sm"
                    variant={!accountSplit ? "secondary" : "ghost"}
                    onClick={() => toggleAccountSplit(false)}
                  >
                    {t("singleMode")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={accountSplit ? "secondary" : "ghost"}
                    onClick={() => toggleAccountSplit(true)}
                  >
                    {t("splitMode")}
                  </Button>
                </div>
              )}
            </div>
            {!(canSplitAccount && accountSplit) ? (
              <>
                <NativeSelect
                  id="tx-account"
                  value={accountId}
                  onChange={(e) => {
                    setAccountId(e.target.value);
                    if (!initial && (kind === "income" || kind === "expense"))
                      setKind(
                        data.accounts.find((a) => a.id === e.target.value)?.defaultMode ??
                          "expense",
                      );
                  }}
                >
                  {isBorrow && <option value="">{t("borrowNoneAccountOpt")}</option>}
                  {(isBorrow
                    ? accountId && !regularDepositAccounts.some((a) => a.id === accountId)
                      ? [
                          ...regularDepositAccounts,
                          ...data.accounts.filter((a) => a.id === accountId),
                        ]
                      : regularDepositAccounts
                    : accountId && !shownAccounts.some((a) => a.id === accountId)
                      ? [...shownAccounts, ...data.accounts.filter((a) => a.id === accountId)]
                      : shownAccounts
                  ).map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </NativeSelect>
                {isBorrow && (
                  <p className="text-xs text-muted-foreground">
                    {accountId ? t("borrowCashDepositHint") : t("borrowDirectPurchaseHint")}
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="space-y-2">
                  {accountRows.map((r, i) => {
                    const rowAccounts =
                      r.accountId && !splitAccountPool.some((a) => a.id === r.accountId)
                        ? [
                            ...splitAccountPool,
                            ...data.accounts.filter((a) => a.id === r.accountId),
                          ]
                        : splitAccountPool;
                    return (
                      <div
                        key={r.key}
                        className={`grid gap-2 rounded-md border border-border p-2 ${
                          kind === "income"
                            ? "grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_auto] sm:grid-cols-[1fr_4.75rem_7rem_auto]"
                            : "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[1fr_7.5rem_auto]"
                        }`}
                      >
                        <NativeSelect
                          aria-label={`Split account ${i + 1}`}
                          className="col-span-full min-w-0 sm:col-span-1"
                          value={r.accountId}
                          onChange={(e) => setAccountRow(r.key, { accountId: e.target.value })}
                        >
                          <option value="">{t("chooseAccountOpt")}</option>
                          {rowAccounts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </NativeSelect>
                        {kind === "income" && (
                          <div className="relative">
                            <Input
                              aria-label={tf("percentageAria", { n: i + 1 })}
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              inputMode="decimal"
                              className="num pr-6 text-right"
                              placeholder="%"
                              value={r.percentage}
                              onChange={(e) => handleAccountPercentageChange(r.key, e.target.value)}
                            />
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                              %
                            </span>
                          </div>
                        )}
                        <MoneyInput
                          aria-label={`Split account amount ${i + 1}`}
                          min="0"
                          value={r.amount}
                          onValueChange={(val) =>
                            setAccountRow(r.key, { amount: val, percentage: "" })
                          }
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={t("removeAccountRowAria")}
                          disabled={accountRows.length <= 2}
                          onClick={() =>
                            setAccountRows((rs) => {
                              const next = rs.filter((x) => x.key !== r.key);
                              return kind === "income"
                                ? recalculateAccountRowsForTotal(next, total, true)
                                : next;
                            })
                          }
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setAccountRows((rs) => [
                        ...rs,
                        makeAccountRow(
                          "",
                          accountRemaining > 0 ? formatMoneyInput(accountRemaining) : "0",
                        ),
                      ])
                    }
                  >
                    <Plus className="size-4" /> {t("addAccountRow")}
                  </Button>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span className="num text-muted-foreground">
                      {tf("allocatedAmountLabel", { amount: money(accountAllocated) })}
                    </span>
                    <span
                      className={`num font-medium ${accountRemaining === 0 ? "text-gain" : "text-loss"}`}
                    >
                      {accountRemaining === 0
                        ? `${t("balancedWord")} (${money(0)})`
                        : tf("remainingAmountLabel", { amount: money(accountRemaining) })}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
          {isTransfer && (
            <div className="space-y-1.5">
              <FieldLabel htmlFor="tx-to" required>
                {t("toAccount")}
              </FieldLabel>
              <NativeSelect
                id="tx-to"
                value={toAccountId}
                onChange={(e) => {
                  const nextTo = e.target.value;
                  setToAccount(nextTo);
                  const nextCard = data.accounts.find(
                    (a) => a.id === nextTo && a.type === "credit",
                  );
                  if (!nextCard) {
                    setCardPayMode("general");
                    setStatementPeriodId("");
                  } else {
                    const cycles = accountStatementCycles(data, nextCard.id, initial?.id);
                    const eligible = cycles.filter((c) => c.statementOwed > 0);
                    const firstUnpaid =
                      eligible.find((c) => c.remainingStatementBalance > 0) ??
                      eligible[0] ??
                      cycles[0];
                    if (cardPayMode === "statement") {
                      setStatementPeriodId(firstUnpaid?.id ?? "");
                      if (firstUnpaid && firstUnpaid.remainingStatementBalance > 0) {
                        setAmount(formatMoneyInput(firstUnpaid.remainingStatementBalance));
                      }
                    } else {
                      setStatementPeriodId("");
                    }
                  }
                }}
              >
                <option value="">{t("chooseAccountOpt")}</option>
                {(toAccountId && !shownAccounts.some((a) => a.id === toAccountId)
                  ? [...shownAccounts, ...data.accounts.filter((a) => a.id === toAccountId)]
                  : shownAccounts
                )
                  .filter((a) => a.id !== accountId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </NativeSelect>
            </div>
          )}
          {isCardPayment && (
            <div
              data-testid="card-payment-section"
              className="space-y-2.5 rounded-md border border-border bg-muted/30 p-3 sm:col-span-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium">{t("creditCardPaymentLabel")}</span>
                <div
                  role="group"
                  aria-label={t("creditCardPaymentModeAria")}
                  className="grid w-full grid-cols-1 gap-1 rounded-md bg-muted p-0.5 text-xs sm:w-auto sm:grid-cols-2"
                >
                  <Button
                    type="button"
                    size="sm"
                    variant={cardPayMode === "statement" ? "secondary" : "ghost"}
                    onClick={() => {
                      setCardPayMode("statement");
                      const fallbackCycle =
                        selectorCardCycles.find((c) => c.remainingStatementBalance > 0) ??
                        selectorCardCycles[0];
                      const nextId = selectedCardCycle?.id ?? fallbackCycle?.id ?? "";
                      setStatementPeriodId(nextId);
                      const targetCycle = selectorCardCycles.find((c) => c.id === nextId);
                      if (targetCycle) {
                        setAmount(formatMoneyInput(targetCycle.remainingStatementBalance));
                      }
                    }}
                  >
                    {t("paySpecificStatement")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={cardPayMode === "general" ? "secondary" : "ghost"}
                    onClick={() => {
                      setCardPayMode("general");
                      setStatementPeriodId("");
                    }}
                  >
                    {t("generalPayment")}
                  </Button>
                </div>
              </div>
              {cardPayMode === "statement" ? (
                selectorCardCycles.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t("noCardStatementsHint")}</p>
                ) : (
                  <div className="space-y-2">
                    <div className="space-y-1.5">
                      <FieldLabel htmlFor="tx-statement-period" required>
                        {t("statementPeriod")}
                      </FieldLabel>
                      <NativeSelect
                        id="tx-statement-period"
                        value={statementPeriodId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setStatementPeriodId(nextId);
                          const chosen = selectorCardCycles.find((c) => c.id === nextId);
                          if (chosen) {
                            setAmount(formatMoneyInput(chosen.remainingStatementBalance));
                          }
                        }}
                      >
                        <option value="">{t("chooseStatementOpt")}</option>
                        {selectorCardCycles.map((c) => {
                          const statusLabel =
                            c.paymentStatus === "paid"
                              ? t("paidBadge")
                              : c.paymentStatus === "partial"
                                ? t("partiallyPaidBadge")
                                : t("unpaidBadge");
                          return (
                            <option key={c.id} value={c.id}>
                              {c.startDate} – {c.endDate} · {money(c.remainingStatementBalance)} (
                              {statusLabel})
                            </option>
                          );
                        })}
                      </NativeSelect>
                    </div>
                    {selectedCardCycle && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                          {t("statementTotalLabel")}:{" "}
                          <strong className="num text-foreground">
                            {money(selectedCardCycle.statementOwed)}
                          </strong>
                        </span>
                        <span>
                          {t("remainingStatementBalance")}:{" "}
                          <strong className="num text-foreground">
                            {money(selectedCardCycle.remainingStatementBalance)}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>
                )
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>{t("generalPaymentHint")}</span>
                  <span>
                    {t("overallCardBalanceLabel")}:{" "}
                    <strong className="num text-foreground">{money(overallCardBalance)}</strong>
                  </span>
                </div>
              )}
            </div>
          )}
          {isRepayment && borrows.length > 0 && (
            <div className="space-y-1.5">
              <FieldLabel htmlFor="tx-borrow-original" required>
                {t("originalBorrowing")}
              </FieldLabel>
              <NativeSelect
                id="tx-borrow-original"
                value={repaymentOriginal}
                onChange={(event) => setOriginalBorrow(event.target.value)}
              >
                <option value="">{t("chooseBorrowing")}</option>
                {borrows.map((tx) => (
                  <option key={tx.id} value={tx.id}>
                    {tx.date} · {tx.description} · {money(tx.amount)}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
          {(kind === "lent" || isBorrow) && (
            <div className="space-y-1.5">
              <FieldLabel htmlFor="tx-borrower" required>
                {isBorrow ? t("lenderPersonLabel") : t("personAccount")}
              </FieldLabel>
              <PersonAccountSelect
                id="tx-borrower"
                value={personKey}
                onChange={(sel) => {
                  setPersonKey(sel.key);
                  setPersonId(sel.personId ?? "");
                  setBorrower(sel.name);
                }}
                placeholder={t("choosePersonPlaceholder")}
              />
            </div>
          )}
          {isReturn && (
            <div className="space-y-1.5">
              <FieldLabel htmlFor="tx-original" required>
                {t("originalExpense")}
              </FieldLabel>
              <NativeSelect
                id="tx-original"
                value={originalExpenseId}
                onChange={(e) => {
                  setOriginalExpense(e.target.value);
                  const expense = data.transactions.find((x) => x.id === e.target.value);
                  if (expense) {
                    setSplit(false);
                    const firstNonLent = expense.splits.find((s) => !s.isLent);
                    if (firstNonLent) {
                      setRows([toRow({ ...firstNonLent, amount: Number(amount) || 0 })]);
                    }
                    setTags(expense.tags.join(", "));
                  }
                }}
              >
                <option value="">{t("chooseOriginalExpense")}</option>
                {data.transactions
                  .filter((x) => canReturn(x) && x.id !== initial?.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.date} · {x.description} · {money(x.amount)}
                    </option>
                  ))}
              </NativeSelect>
              {linkedExpense && linkedExpense.splits.filter((s) => !s.isLent).length > 1 && (
                <div className="mt-2 rounded-md border border-border bg-muted/40 p-2">
                  <p className="mb-1.5 text-xs font-medium">{t("selectSplitReturn")}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {linkedExpense.splits
                      .filter((s) => !s.isLent)
                      .map((s, idx) => (
                        <Button
                          key={`${s.categoryId}-${s.subcategoryId ?? ""}-${idx}`}
                          type="button"
                          size="sm"
                          variant={
                            !split &&
                            rows[0]?.categoryId === s.categoryId &&
                            (rows[0]?.subcategoryId ?? "") === (s.subcategoryId ?? "")
                              ? "default"
                              : "outline"
                          }
                          onClick={() => {
                            setSplit(false);
                            setRows([toRow({ ...s, amount: Number(amount) || 0 })]);
                          }}
                        >
                          {categoryLabel(data, s)} ({money(s.amount)})
                        </Button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
          <div className="space-y-1.5 sm:col-span-2">
            <FieldLabel htmlFor="tx-desc" required>
              {t("description")}
            </FieldLabel>
            <Input
              id="tx-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("descPlaceholder")}
            />
          </div>
          {!noCats && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label>{t("directionOverride")}</Label>
              <div
                className="grid grid-cols-3 gap-1 rounded-md bg-muted p-1"
                data-testid="direction-override-group"
              >
                {(["", "credit", "debit"] as const).map((d) => {
                  const key =
                    d === "" ? "defaultOpt" : d === "credit" ? "creditPlus" : "debitMinus";
                  return (
                    <Button
                      key={d}
                      type="button"
                      size="sm"
                      variant={direction === d ? "secondary" : "ghost"}
                      aria-pressed={direction === d}
                      className="h-auto min-w-0 px-1.5 py-1.5 text-center leading-tight"
                      onClick={() => setDirection(d)}
                    >
                      <BilingualText
                        text={`${DICT[key].en} · ${DICT[key].pa}`}
                        stack={true}
                        className="items-center text-center leading-tight"
                        paClassName="text-[10px] font-normal leading-snug opacity-85"
                      />
                    </Button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex items-center justify-between gap-2 sm:col-span-2">
            <Label htmlFor="tx-include">{t("includeInTotal")}</Label>
            <Switch id="tx-include" checked={includeInTotal} onCheckedChange={setInclude} />
          </div>
        </div>

        {kind === "expense" && (
          <div className="border-t border-border pt-3" data-testid="tx-debt-payment-section">
            <div className="space-y-1.5">
              <Label htmlFor="tx-debt">{t("loanDebtPayment")}</Label>
              <NativeSelect id="tx-debt" value={debtId} onChange={(e) => setDebtId(e.target.value)}>
                <option value="">{t("notDebtPayment")}</option>
                {data.debts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </NativeSelect>
              {isDebtPayment && (
                <p className="text-xs text-muted-foreground">
                  {t("debtPaymentCategoryOptionalHint")}
                </p>
              )}
            </div>
          </div>
        )}

        {isBorrow && !accountId && (
          <div className="border-t border-border pt-3" data-testid="borrow-category-section">
            <div className="mb-2">
              <span className="min-w-0 text-sm font-medium leading-normal">
                <BilingualText text={t("optionalCategoryLabel")} />
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <NativeSelect
                aria-label="Borrow Category"
                value={rows[0]?.categoryId ?? ""}
                onChange={(e) =>
                  setRows((rs) => {
                    const first = rs[0] ?? toRow();
                    return [
                      { ...first, categoryId: e.target.value, subcategoryId: "" },
                      ...rs.slice(1),
                    ];
                  })
                }
              >
                <option value="">{t("categoryPlaceholderOpt")}</option>
                {shownCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
              <NativeSelect
                aria-label="Borrow Subcategory"
                value={rows[0]?.subcategoryId ?? ""}
                disabled={
                  !data.categories.find((c) => c.id === rows[0]?.categoryId)?.subcategories.length
                }
                onChange={(e) =>
                  setRows((rs) => {
                    const first = rs[0] ?? toRow();
                    return [{ ...first, subcategoryId: e.target.value }, ...rs.slice(1)];
                  })
                }
              >
                <option value="">
                  {rows[0]?.categoryId ? t("generalOpt") : t("subcategoryPlaceholderOpt")}
                </option>
                {data.categories
                  .find((c) => c.id === rows[0]?.categoryId)
                  ?.subcategories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </NativeSelect>
            </div>
          </div>
        )}

        {!noCats && (
          <div className="border-t border-border pt-3" data-testid="tx-category-section">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 text-sm font-medium leading-normal">
                <BilingualText
                  text={isDebtPayment ? t("optionalCategoryLabel") : t("categoryAndSubcategory")}
                />
                {!isDebtPayment && <RequiredMark />}
              </span>
              <div className="grid max-w-full grid-cols-2 gap-1 rounded-md bg-muted p-0.5 text-xs">
                <Button
                  type="button"
                  size="sm"
                  variant={!split ? "secondary" : "ghost"}
                  onClick={() => toggleSplit(false)}
                >
                  {t("singleMode")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={split ? "secondary" : "ghost"}
                  onClick={() => toggleSplit(true)}
                >
                  {t("splitMode")}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              {effectiveRows.map((r, i) => {
                const cat = data.categories.find((c) => c.id === r.categoryId);
                const showLentControls = canLentSplit && split;
                const isLentLine = canLentSplit && r.isLent;
                return (
                  <div
                    key={r.key}
                    className={`grid gap-2 rounded-md ${split ? "grid-cols-[1fr_1fr] border border-border p-2 sm:grid-cols-[1fr_1fr_6.5rem_auto]" : "grid-cols-2"}`}
                  >
                    {showLentControls && (
                      <div className="col-span-full flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          {tf("lineNumber", { n: i + 1 })}
                        </span>
                        <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-0.5 text-xs">
                          <Button
                            type="button"
                            size="sm"
                            variant={!isLentLine ? "secondary" : "ghost"}
                            className="h-6 px-2 text-xs"
                            onClick={() => setRow(r.key, { isLent: false })}
                          >
                            {t("category")}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={isLentLine ? "secondary" : "ghost"}
                            className="h-6 px-2 text-xs"
                            onClick={() =>
                              setRow(r.key, { isLent: true, categoryId: "", subcategoryId: "" })
                            }
                          >
                            {t("markSplitAsLent")}
                          </Button>
                        </div>
                      </div>
                    )}
                    <NativeSelect
                      aria-label={`Category ${i + 1}`}
                      value={isLentLine ? "__lent__" : r.categoryId}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "__lent__") {
                          setRow(r.key, { isLent: true, categoryId: "", subcategoryId: "" });
                        } else {
                          setRow(r.key, { isLent: false, categoryId: val, subcategoryId: "" });
                        }
                      }}
                    >
                      <option value="">{t("categoryPlaceholderOpt")}</option>
                      {canLentSplit && <option value="__lent__">{t("markSplitAsLent")}</option>}
                      {(r.categoryId && !shownCategories.some((c) => c.id === r.categoryId)
                        ? [
                            ...shownCategories,
                            ...data.categories.filter((c) => c.id === r.categoryId),
                          ]
                        : shownCategories
                      ).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </NativeSelect>
                    {isLentLine ? (
                      <PersonAccountSelect
                        ariaLabel={`Person account for line ${i + 1}`}
                        value={r.personKey}
                        onChange={(sel) =>
                          setRow(r.key, {
                            personKey: sel.key,
                            personId: sel.personId ?? "",
                            borrower: sel.name,
                          })
                        }
                        placeholder={t("choosePersonPlaceholder")}
                      />
                    ) : (
                      <NativeSelect
                        aria-label={`Subcategory ${i + 1}`}
                        value={r.subcategoryId}
                        onChange={(e) => setRow(r.key, { subcategoryId: e.target.value })}
                        disabled={!cat?.subcategories.length}
                      >
                        <option value="">
                          {cat ? t("generalOpt") : t("subcategoryPlaceholderOpt")}
                        </option>
                        {cat?.subcategories.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </NativeSelect>
                    )}
                    {split && (
                      <>
                        <MoneyInput
                          aria-label={`Split amount ${i + 1}`}
                          min="0"
                          value={r.amount}
                          onValueChange={(val) => setRow(r.key, { amount: val })}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Remove line"
                          disabled={rows.length <= 2}
                          onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                        <Input
                          aria-label={`Split tags ${i + 1}`}
                          className="col-span-full"
                          value={r.tags}
                          onChange={(e) => setRow(r.key, { tags: e.target.value })}
                          placeholder={t("splitTagsPlaceholder")}
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            {split && (
              <div className="mt-3 flex items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setRows((rs) => [
                      ...rs,
                      { ...toRow(), amount: remaining > 0 ? formatMoneyInput(remaining) : "0" },
                    ])
                  }
                >
                  <Plus className="size-4" /> {t("addLine")}
                </Button>
                <span className={`num text-sm ${remaining === 0 ? "text-gain" : "text-loss"}`}>
                  {remaining === 0
                    ? t("balancedWord")
                    : tf("remainingAmountLabel", { amount: money(remaining) })}
                </span>
              </div>
            )}
          </div>
        )}

        <div className="border-t border-border pt-3" data-testid="tx-receipt-section">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="tx-receipt-input">{t("attachReceiptLabel")}</Label>
            <input
              id="tx-receipt-input"
              ref={receiptFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (file.type && !file.type.startsWith("image/")) {
                  toast.error(t("receiptInvalidFileErr"));
                  return;
                }
                if (file.size > 10 * 1024 * 1024) {
                  toast.error(t("receiptTooLargeErr"));
                  return;
                }
                try {
                  const dataUrl = await resizeReceiptToDataUrl(file);
                  setReceiptImage(dataUrl);
                  toast.success(t("receiptAttachedToast"));
                } catch {
                  toast.error(t("receiptLoadErr"));
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => receiptFileRef.current?.click()}
            >
              <ImagePlus className="size-4" />{" "}
              {receiptImage ? t("replaceReceiptBtn") : t("uploadReceiptBtn")}
            </Button>
          </div>
          {receiptImage && (
            <div className="mt-2 flex flex-wrap items-center gap-3 rounded-md border border-border bg-muted/30 p-2">
              <button
                type="button"
                onClick={() => setReceiptViewerOpen(true)}
                className="group relative overflow-hidden rounded border border-border bg-background"
                aria-label={t("viewReceiptBtn")}
              >
                <img
                  src={receiptImage}
                  alt={t("receiptWord")}
                  className="h-14 w-14 object-cover transition-transform group-hover:scale-105"
                />
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setReceiptViewerOpen(true)}
                >
                  <Receipt className="size-4" /> {t("viewReceiptBtn")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-loss hover:text-loss"
                  onClick={() => setReceiptImage("")}
                >
                  <Trash2 className="size-4" /> {t("removeReceiptBtn")}
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-border pt-3" data-testid="advanced-options-section">
          <button
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((o) => !o)}
            className="flex w-full items-center justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-left text-sm font-medium leading-normal transition-colors hover:bg-muted/70"
          >
            <span className="min-w-0 break-words">
              <BilingualText text={t("advancedOptions")} />
            </span>
            {advancedOpen ? (
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            )}
          </button>
          {advancedOpen && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tx-purpose">{t("purpose")}</Label>
                <NativeSelect
                  id="tx-purpose"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                >
                  <option value="">{t("noPurpose")}</option>
                  {[...new Set([...data.purposes, ...(purpose ? [purpose] : [])])].map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              {!initial && kind !== "lent" && !isBorrow && (
                <div className="space-y-1.5">
                  <Label htmlFor="tx-repeat">{t("repeatLabel")}</Label>
                  <NativeSelect
                    id="tx-repeat"
                    value={repeat}
                    onChange={(e) => setRepeat(e.target.value as "" | Frequency)}
                  >
                    <option value="">{t("doesNotRepeat")}</option>
                    <option value="weekly">{t("everyWeek")}</option>
                    <option value="monthly">{t("everyMonth")}</option>
                  </NativeSelect>
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="tx-tags">{t("tags")}</Label>
                <Input
                  id="tx-tags"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder={t("tagsPlaceholder")}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="tx-comment">{t("comments")}</Label>
                <Input
                  id="tx-comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t("commentPlaceholder")}
                />
              </div>
            </div>
          )}
        </div>

        {error && <p className="text-sm text-loss">{translateErr(error)}</p>}
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onDone}>
          {t("cancel")}
        </Button>
        <Button onClick={save} disabled={!!error}>
          {t("save")}
        </Button>
      </DialogFooter>
      <ReceiptViewerDialog
        open={receiptViewerOpen}
        onOpenChange={setReceiptViewerOpen}
        receiptImage={receiptImage}
        title={description.trim() || t("receiptViewerTitle")}
      />
    </div>
  );
}
