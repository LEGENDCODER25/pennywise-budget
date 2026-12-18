import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  isLongTermDebt,
  lentRemaining,
  money,
  nowTime,
  uid,
  validateCollection,
  visibleAccounts,
  type LentEntry,
  type PersonAccountSummary,
  type Transaction,
} from "@/lib/finance";
import { today, useFinance } from "@/lib/finance-store";
import { formatLang, useT } from "@/lib/i18n";
import { MoneyInput, formatMoneyInput } from "./MoneyInput";
import { NativeSelect } from "./NativeSelect";
import { FieldLabel } from "./RequiredLabel";

export type CollectTarget = LentEntry | Transaction;

function normalizeCollectTarget(loan: CollectTarget): {
  id: string;
  accountId: string;
  borrower: string;
  personId?: string;
  description: string;
  includeInTotal: boolean;
} {
  if ("txId" in loan) {
    return {
      id: loan.id,
      accountId: loan.accountId,
      borrower: loan.borrower,
      ...(loan.personId ? { personId: loan.personId } : {}),
      description: loan.description,
      includeInTotal: loan.includeInTotal,
    };
  }
  return {
    id: loan.id,
    accountId: loan.accountId,
    borrower: loan.borrower ?? loan.description,
    ...(loan.personId ? { personId: loan.personId } : {}),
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
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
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
  const { t, translateErr } = useT();
  const target = normalizeCollectTarget(loan);
  const pending = lentRemaining(data, target.id);
  const [to, setTo] = useState(target.accountId);
  const [date, setDate] = useState(today());
  const [time, setTime] = useState(nowTime());
  const [amount, setAmount] = useState(formatMoneyInput(pending));
  const [comment, setComment] = useState("");
  const error = !date ? "Choose a date." : validateCollection(data, target.id, to, Number(amount));
  return (
    <>
      <DialogBody className="space-y-4">
        <p className="font-medium">
          {target.borrower} · <span className="num">{money(pending)}</span> {t("pendingWord")}
        </p>
        <div className="flex flex-row flex-wrap items-end gap-3.5">
          <div className="min-w-0 max-w-full space-y-1.5">
            <FieldLabel htmlFor="collection-date" required>
              {t("date")}
            </FieldLabel>
            <Input
              id="collection-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
            />
          </div>
          <div className="min-w-0 max-w-full space-y-1.5">
            <Label htmlFor="collection-time">{t("time")}</Label>
            <Input
              id="collection-time"
              type="time"
              step={60}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="collection-amount" required>
            {t("amount")}
          </FieldLabel>
          <MoneyInput id="collection-amount" min="0.01" value={amount} onValueChange={setAmount} />
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="collection-to" required>
            {t("receivingAccount")}
          </FieldLabel>
          <NativeSelect id="collection-to" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">{t("chooseAccountOpt")}</option>
            {(to && !visibleAccounts(data).some((a) => a.id === to)
              ? [...visibleAccounts(data), ...data.accounts.filter((a) => a.id === to)]
              : visibleAccounts(data)
            ).map((a) => (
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
            placeholder={t("collectionNotePlaceholder")}
          />
        </div>
        {error && <p className="text-sm text-loss">{translateErr(error)}</p>}
      </DialogBody>
      <DialogFooter data-testid="collection-modal-footer">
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
                  ...(time ? { time } : {}),
                  description: `Collection — ${target.borrower}`,
                  kind: "collection",
                  amount: Math.round(Number(amount) * 100) / 100,
                  splits: [],
                  tags: [],
                  lentId: target.id,
                  borrower: target.borrower,
                  ...(target.personId ? { personId: target.personId } : {}),
                  ...(comment.trim() ? { comment: comment.trim() } : {}),
                  includeInTotal: target.includeInTotal,
                  createdAt: new Date().toISOString(),
                },
              ],
            }));
            toast.success(t("collectionRecorded"));
            onClose();
          }}
        >
          {t("recordCollection")}
        </Button>
      </DialogFooter>
    </>
  );
}

export function CollectTotalDialog({
  person,
  onClose,
}: {
  person: PersonAccountSummary | null;
  onClose: () => void;
}) {
  const { t } = useT();
  return (
    <Dialog
      open={!!person}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t("collectTotalTitle")}</DialogTitle>
        </DialogHeader>
        {person && <CollectTotalForm key={person.key} person={person} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function CollectTotalForm({
  person,
  onClose,
}: {
  person: PersonAccountSummary;
  onClose: () => void;
}) {
  const { data, update } = useFinance();
  const { t, tf, lang, translateErr } = useT();
  const unsettled = person.lentEntries
    .map((entry) => ({ entry, remaining: lentRemaining(data, entry.id) }))
    .filter((x) => x.remaining > 0);
  const shownAccounts = visibleAccounts(data);
  const liquid = shownAccounts.filter((a) => !isLongTermDebt(a));
  const defaultTo = unsettled[0]?.entry.accountId || liquid[0]?.id || shownAccounts[0]?.id || "";
  const [to, setTo] = useState(defaultTo);
  const [date, setDate] = useState(today());
  const [time, setTime] = useState(nowTime());
  const [comment, setComment] = useState("");
  const totalRemaining = person.lentRemaining;
  const error = !date
    ? "Choose a date."
    : !data.accounts.some((a) => a.id === to)
      ? "Choose the receiving account."
      : unsettled.length === 0 || totalRemaining <= 0
        ? "Nothing pending to collect."
        : null;

  return (
    <>
      <DialogBody className="space-y-4">
        <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
          <p className="font-medium">
            {person.name} · <span className="num text-gain">{money(totalRemaining)}</span>{" "}
            {t("totalWord")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatLang(
              `Settles ${unsettled.length} pending transaction${unsettled.length === 1 ? "" : "s"} and links back to each original transaction:`,
              `${unsettled.length} ਬਕਾਇਆ ਲੈਣ-ਦੇਣ ਦਾ ਨਿਪਟਾਰਾ ਕਰਦਾ ਹੈ ਅਤੇ ਹਰੇਕ ਮੂਲ ਲੈਣ-ਦੇਣ ਨਾਲ ਜੁੜਦਾ ਹੈ:`,
              lang,
            )}
          </p>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {unsettled.map(({ entry, remaining }) => (
              <li key={entry.id} className="flex items-start justify-between gap-2">
                <span className="min-w-0 break-words whitespace-normal">
                  <span className="num">{entry.date}</span> · {entry.description}
                </span>
                <span className="num shrink-0 font-medium text-foreground">{money(remaining)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          className="flex flex-row flex-wrap items-end gap-3.5"
          data-testid="collect-all-datetime-row"
        >
          <div className="min-w-0 max-w-full space-y-1.5">
            <FieldLabel htmlFor="collect-all-date" required>
              {t("date")}
            </FieldLabel>
            <Input
              id="collect-all-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-fit min-w-0 max-w-[9.5rem] px-2 text-sm"
            />
          </div>
          <div className="min-w-0 max-w-full space-y-1.5">
            <Label htmlFor="collect-all-time">{t("time")}</Label>
            <Input
              id="collect-all-time"
              type="time"
              step={60}
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="num w-fit min-w-0 max-w-[8rem] px-2 text-sm"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <FieldLabel htmlFor="collect-all-to" required>
            {t("receivingAccount")}
          </FieldLabel>
          <NativeSelect id="collect-all-to" value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">{t("chooseAccountOpt")}</option>
            {(to && !shownAccounts.some((a) => a.id === to)
              ? [...shownAccounts, ...data.accounts.filter((a) => a.id === to)]
              : shownAccounts
            ).map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="collect-all-comment">{t("comments")}</Label>
          <Input
            id="collect-all-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t("settlementNotePlaceholder")}
          />
        </div>
        {error && <p className="text-sm text-loss">{translateErr(error)}</p>}
      </DialogBody>
      <DialogFooter data-testid="collect-total-modal-footer">
        <Button variant="outline" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button
          disabled={!!error}
          onClick={() => {
            if (error) return;
            const trimmedComment = comment.trim();
            update((d) => ({
              ...d,
              transactions: [
                ...d.transactions,
                ...unsettled.map(({ entry, remaining }) => ({
                  id: uid(),
                  accountId: to,
                  date,
                  ...(time ? { time } : {}),
                  description: `Collection — ${person.name}`,
                  kind: "collection" as const,
                  amount: remaining,
                  splits: [],
                  tags: [],
                  lentId: entry.id,
                  borrower: person.name,
                  ...(person.personId ? { personId: person.personId } : {}),
                  ...(trimmedComment ? { comment: trimmedComment } : {}),
                  includeInTotal: entry.includeInTotal,
                  createdAt: new Date().toISOString(),
                })),
              ],
            }));
            toast.success(
              tf("collectedTotalToastEn", {
                amount: money(totalRemaining),
                name: person.name,
              }),
            );
            onClose();
          }}
        >
          {tf("collectTotalButton", { amount: money(totalRemaining) })}
        </Button>
      </DialogFooter>
    </>
  );
}
