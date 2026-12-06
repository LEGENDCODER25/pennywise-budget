import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "./NativeSelect";
import { useFinance } from "@/lib/finance-store";
import { lentRemaining, money, uid, validateCollection, type Transaction } from "@/lib/finance";

export function CollectionDialog({
  loan,
  onClose,
}: {
  loan: Transaction | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!loan}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record Collection</DialogTitle>
        </DialogHeader>
        {loan && <CollectionForm key={loan.id} loan={loan} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function CollectionForm({ loan, onClose }: { loan: Transaction; onClose: () => void }) {
  const { data, update } = useFinance();
  const pending = lentRemaining(data, loan.id);
  const [to, setTo] = useState(loan.accountId);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState(String(pending));
  const error = !date ? "Choose a date." : validateCollection(data, loan.id, to, Number(amount));
  return (
    <div className="space-y-4">
      <p className="font-medium">
        {loan.borrower ?? "Borrower"} · <span className="num">{money(pending)}</span> pending
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="collection-date">Date</Label>
        <Input
          id="collection-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="collection-amount">Amount</Label>
        <Input
          id="collection-amount"
          className="num"
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="collection-to">Receiving account</Label>
        <NativeSelect id="collection-to" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">Choose account</option>
          {data.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      {error && <p className="text-sm text-loss">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!!error}
          onClick={() => {
            if (error) return;
            update((d) => ({
              ...d,
              transactions: [
                ...d.transactions,
                {
                  id: uid(),
                  accountId: to,
                  date,
                  description: `Collection — ${loan.borrower ?? loan.description}`,
                  kind: "collection",
                  amount: Number(amount),
                  splits: [],
                  tags: [],
                  lentId: loan.id,
                  ...(loan.borrower ? { borrower: loan.borrower } : {}),
                  includeInTotal: loan.includeInTotal !== false,
                },
              ],
            }));
            toast.success("Collection recorded");
            onClose();
          }}
        >
          Record Collection
        </Button>
      </div>
    </div>
  );
}
