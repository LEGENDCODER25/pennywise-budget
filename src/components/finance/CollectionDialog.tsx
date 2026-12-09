import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  lentRemaining,
  money,
  uid,
  validateCollection,
  type LentEntry,
  type Transaction,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { MoneyInput, formatMoneyInput } from "./MoneyInput";
import { NativeSelect } from "./NativeSelect";
import { FieldLabel } from "./RequiredLabel";

export type CollectTarget = LentEntry | Transaction;

function normalizeCollectTarget(loan: CollectTarget): {
  id: string;
  accountId: string;
  borrower: string;
  description: string;
  includeInTotal: boolean;
} {
  if ("txId" in loan) {
    return {
      id: loan.id,
      accountId: loan.accountId,
      borrower: loan.borrower,
      description: loan.description,
      includeInTotal: loan.includeInTotal,
    };
  }
  return {
    id: loan.id,
    accountId: loan.accountId,
    borrower: loan.borrower ?? loan.description,
    description: loan.description,
    includeInTotal: loan.includeInTotal !== false,
  };
}

export function CollectionDialog({
  loan,
  onClose,
}: {
  loan: CollectTarget | null;
  onClose: () => void;
}) {
  const { t } = useT();
  return (
    <Dialog
      open={!!loan}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("recordCollection")}</DialogTitle>
        </DialogHeader>
        {loan && <CollectionForm key={loan.id} loan={loan} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function CollectionForm({ loan, onClose }: { loan: CollectTarget; onClose: () => void }) {
  const { data, update } = useFinance();
  const { t } = useT();
  const target = normalizeCollectTarget(loan);
  const pending = lentRemaining(data, target.id);
  const [to, setTo] = useState(target.accountId);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState(formatMoneyInput(pending));
  const [comment, setComment] = useState("");
  const error = !date ? "Choose a date." : validateCollection(data, target.id, to, Number(amount));
  return (
    <div className="space-y-4">
      <p className="font-medium">
        {target.borrower} · <span className="num">{money(pending)}</span> pending
      </p>
      <div className="space-y-1.5">
        <FieldLabel htmlFor="collection-date" required>
          {t("date")}
        </FieldLabel>
        <Input
          id="collection-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <FieldLabel htmlFor="collection-amount" required>
          {t("amount")}
        </FieldLabel>
        <MoneyInput id="collection-amount" min="0.01" value={amount} onValueChange={setAmount} />
      </div>
      <div className="space-y-1.5">
        <FieldLabel htmlFor="collection-to" required>
          Receiving account
        </FieldLabel>
        <NativeSelect id="collection-to" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">Choose account</option>
          {data.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="collection-comment">{t("comments")}</Label>
        <Input
          id="collection-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional note about this collection"
        />
      </div>
      {error && <p className="text-sm text-loss">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          {t("cancel")}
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
                  description: `Collection — ${target.borrower}`,
                  kind: "collection",
                  amount: Math.round(Number(amount) * 100) / 100,
                  splits: [],
                  tags: [],
                  lentId: target.id,
                  borrower: target.borrower,
                  ...(comment.trim() ? { comment: comment.trim() } : {}),
                  includeInTotal: target.includeInTotal,
                },
              ],
            }));
            toast.success("Collection recorded");
            onClose();
          }}
        >
          {t("recordCollection")}
        </Button>
      </div>
    </div>
  );
}
