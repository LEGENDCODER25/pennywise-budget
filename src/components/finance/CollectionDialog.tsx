import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "./NativeSelect";
import { useFinance } from "@/lib/finance-store";
import { uid, validateTransfer, type Account } from "@/lib/finance";

export function CollectionDialog({
  account,
  onClose,
}: {
  account: Account | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!account}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record Collection</DialogTitle>
        </DialogHeader>
        {account && <CollectionForm key={account.id} account={account} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
function CollectionForm({ account, onClose }: { account: Account; onClose: () => void }) {
  const { data, update } = useFinance();
  const banks = data.accounts.filter((a) => ["checking", "savings", "cash"].includes(a.type));
  const [to, setTo] = useState(banks[0]?.id ?? "");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState("");
  const error = !date
    ? "Choose a date."
    : validateTransfer(data, account.id, to, Number(amount), true);
  return (
    <div className="space-y-4">
      <p className="font-medium">{account.name}</p>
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
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="collection-to">Deposit into</Label>
        <NativeSelect id="collection-to" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">Choose account</option>
          {banks.map((a) => (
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
                  accountId: account.id,
                  toAccountId: to,
                  date,
                  description: `Collection — ${account.name}`,
                  kind: "transfer",
                  amount: Number(amount),
                  splits: [],
                  tags: [],
                  includeInTotal: true,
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
