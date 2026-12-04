import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { money, splitRemaining, uid, validateSplits, type Split, type Transaction, type TxKind } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { NativeSelect } from "./NativeSelect";

interface Row {
  key: string;
  categoryId: string;
  subcategoryId: string;
  amount: string;
}

export function TransactionDialog({
  open,
  onOpenChange,
  initial,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial?: Transaction | undefined;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{initial ? "Edit transaction" : "New transaction"}</DialogTitle>
        </DialogHeader>
        <TxForm initial={initial} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function TxForm({ initial, onDone }: { initial?: Transaction | undefined; onDone: () => void }) {
  const { data, update } = useFinance();
  const [accountId, setAccountId] = useState(initial?.accountId ?? data.accounts[0]?.id ?? "");
  const [date, setDate] = useState(initial?.date ?? new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState(initial?.description ?? "");
  const [kind, setKind] = useState<TxKind>(initial?.kind ?? "expense");
  const [amount, setAmount] = useState(initial ? String(initial.amount) : "");
  const [tags, setTags] = useState(initial?.tags.join(", ") ?? "");
  const [debtId, setDebtId] = useState(initial?.debtId ?? "");
  const [split, setSplit] = useState((initial?.splits.length ?? 0) > 1);
  const toRow = (s?: Split): Row => ({
    key: uid(),
    categoryId: s?.categoryId ?? "",
    subcategoryId: s?.subcategoryId ?? "",
    amount: s ? String(s.amount) : "",
  });
  const [rows, setRows] = useState<Row[]>(
    initial?.splits.length ? initial.splits.map(toRow) : [toRow()],
  );

  const total = Number(amount) || 0;
  const effectiveRows = split ? rows : rows.slice(0, 1);
  const splits: Split[] = effectiveRows.map((r) => ({
    categoryId: r.categoryId,
    ...(r.subcategoryId ? { subcategoryId: r.subcategoryId } : {}),
    amount: split ? Number(r.amount) || 0 : total,
  }));
  const splitError = validateSplits(total, splits);
  const error = !accountId
    ? "Add an account first."
    : !description.trim()
      ? "Add a description."
      : split && rows.length < 2
        ? "A split needs at least two lines."
        : splitError;
  const remaining = splitRemaining(total, splits);

  const setRow = (key: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const toggleSplit = (on: boolean) => {
    setSplit(on);
    if (on) {
      setRows((rs) => {
        const first = { ...(rs[0] ?? toRow()), amount: rs[0]?.amount || amount };
        return rs.length >= 2 ? rs : [first, toRow()];
      });
    }
  };

  const save = () => {
    if (error) return;
    const tx: Transaction = {
      id: initial?.id ?? uid(),
      accountId,
      date,
      description: description.trim(),
      kind,
      amount: total,
      splits,
      tags: [...new Set(tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))],
      ...(kind === "expense" && debtId ? { debtId } : {}),
    };
    update((d) => ({
      ...d,
      transactions: initial ? d.transactions.map((t) => (t.id === tx.id ? tx : t)) : [...d.transactions, tx],
    }));
    toast.success(initial ? "Transaction updated" : "Transaction added");
    onDone();
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
        {(["expense", "income"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={`rounded px-3 py-1.5 text-sm capitalize ${kind === k ? "bg-paper font-medium shadow-xs" : "text-muted-foreground"}`}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tx-account">Account</Label>
          <NativeSelect id="tx-account" value={accountId} onChange={(e) => setAccountId(e.target.value)}>
            {data.accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tx-date">Date</Label>
          <Input id="tx-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tx-desc">Description</Label>
          <Input id="tx-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Weekly groceries" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tx-amount">Total amount</Label>
          <Input id="tx-amount" className="num" type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tx-tags">Tags</Label>
          <Input id="tx-tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="comma separated" />
        </div>
        {kind === "expense" && (
          <div className="space-y-1.5">
            <Label htmlFor="tx-debt">Loan / debt payment</Label>
            <NativeSelect id="tx-debt" value={debtId} onChange={(e) => setDebtId(e.target.value)}>
              <option value="">Not a debt payment</option>
              {data.debts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </NativeSelect>
          </div>
        )}
      </div>

      <div className="rounded-md border border-border p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="text-sm font-medium">Category</span>
          <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-0.5 text-xs">
            <button type="button" onClick={() => toggleSplit(false)} className={`rounded px-2.5 py-1 ${!split ? "bg-paper font-medium" : "text-muted-foreground"}`}>Single</button>
            <button type="button" onClick={() => toggleSplit(true)} className={`rounded px-2.5 py-1 ${split ? "bg-paper font-medium" : "text-muted-foreground"}`}>Split</button>
          </div>
        </div>
        <div className="space-y-2">
          {effectiveRows.map((r, i) => {
            const cat = data.categories.find((c) => c.id === r.categoryId);
            return (
              <div key={r.key} className={`grid gap-2 ${split ? "grid-cols-[1fr_1fr] sm:grid-cols-[1fr_1fr_6rem_auto]" : "grid-cols-2"}`}>
                <NativeSelect aria-label={`Category ${i + 1}`} value={r.categoryId} onChange={(e) => setRow(r.key, { categoryId: e.target.value, subcategoryId: "" })}>
                  <option value="">Category…</option>
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </NativeSelect>
                <NativeSelect aria-label={`Subcategory ${i + 1}`} value={r.subcategoryId} onChange={(e) => setRow(r.key, { subcategoryId: e.target.value })} disabled={!cat?.subcategories.length}>
                  <option value="">{cat ? "General" : "Subcategory…"}</option>
                  {cat?.subcategories.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </NativeSelect>
                {split && (
                  <>
                    <Input aria-label={`Split amount ${i + 1}`} className="num" type="number" min="0" step="0.01" value={r.amount} onChange={(e) => setRow(r.key, { amount: e.target.value })} placeholder="0.00" />
                    <Button type="button" variant="ghost" size="icon" aria-label="Remove line" disabled={rows.length <= 2} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                      <Trash2 className="size-4" />
                    </Button>
                  </>
                )}
              </div>
            );
          })}
        </div>
        {split && (
          <div className="mt-3 flex items-center justify-between gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setRows((rs) => [...rs, { ...toRow(), amount: remaining > 0 ? remaining.toFixed(2) : "" }])}>
              <Plus className="size-4" /> Add line
            </Button>
            <span className={`num text-sm ${remaining === 0 ? "text-gain" : "text-loss"}`}>
              {remaining === 0 ? "Balanced" : `Remaining ${money(remaining)}`}
            </span>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-loss">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button onClick={save} disabled={!!error}>Save transaction</Button>
      </div>
    </div>
  );
}
