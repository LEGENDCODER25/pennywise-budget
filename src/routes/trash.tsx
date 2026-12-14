import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Lock, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { FieldLabel } from "@/components/finance/RequiredLabel";
import {
  accountTypeLabel,
  cropLimitSanctionedLimit,
  deleteForever,
  hashPin,
  isPin,
  KIND_LABEL,
  money,
  restoreFromTrash,
  trashDaysLeft,
  type Account,
  type ArhtiyaLoan,
  type Category,
  type CropLimit,
  type Debt,
  type Recurring,
  type StockItem,
  type Transaction,
  type TrashedBudget,
  type TrashedPurpose,
  type TrashedSubcategory,
  type TrashItem,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/trash")({
  head: () => ({
    meta: [
      { title: "Trashbin — Ledgerly" },
      { name: "description", content: "PIN-protected trashbin with 15-day restore window." },
      { property: "og:title", content: "Trashbin — Ledgerly" },
      {
        property: "og:description",
        content: "PIN-protected trashbin with 15-day restore window.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrashPage,
});

function TrashPage() {
  const { data, update } = useFinance();
  const { t } = useT();
  const ask = useConfirm();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [err, setErr] = useState("");

  const hasPin = !!data.settings.pinHash;

  const setupPin = async () => {
    if (!isPin(pin)) {
      setErr("Enter a 4-digit PIN (0000–9999).");
      return;
    }
    if (pin !== confirmPin) {
      setErr("PINs do not match.");
      return;
    }
    const hashed = await hashPin(pin);
    update((d) => ({ ...d, settings: { ...d.settings, pinHash: hashed } }));
    setErr("");
    setPin("");
    setConfirmPin("");
    setUnlocked(true);
    toast.success("Trashbin PIN set");
  };

  const unlock = async () => {
    if (!isPin(pin)) {
      setErr("Enter your 4-digit PIN.");
      return;
    }
    const hashed = await hashPin(pin);
    if (hashed !== data.settings.pinHash) {
      setErr("Incorrect PIN.");
      return;
    }
    setErr("");
    setPin("");
    setUnlocked(true);
  };

  const describeItem = (entry: TrashItem) => {
    switch (entry.type) {
      case "transaction": {
        const tx = entry.item as Transaction;
        return {
          title: tx.description,
          sub: `${tx.date} · ${KIND_LABEL[tx.kind]} · ${money(tx.amount)}`,
        };
      }
      case "account": {
        const acc = entry.item as Account;
        return {
          title: acc.lender ? `${acc.name} (${acc.lender})` : acc.name,
          sub: `${accountTypeLabel(acc.type)} · Opening ${money(acc.openingBalance)}`,
        };
      }
      case "category": {
        const cat = entry.item as Category;
        return {
          title: cat.name,
          sub: `${cat.subcategories.length} subcategor${cat.subcategories.length === 1 ? "y" : "ies"}`,
        };
      }
      case "subcategory": {
        const sub = entry.item as TrashedSubcategory;
        return {
          title: sub.name,
          sub: `Under ${sub.categoryName || "Category"}`,
        };
      }
      case "debt": {
        const debt = entry.item as Debt;
        return {
          title: debt.name,
          sub: `${debt.lender ? `${debt.lender} · ` : ""}Starting balance ${money(debt.startingBalance)}`,
        };
      }
      case "budget": {
        const b = entry.item as TrashedBudget;
        return {
          title: b.name || "Category budget",
          sub: `${money(b.amount)} / month`,
        };
      }
      case "stock": {
        const s = entry.item as StockItem;
        return {
          title: s.name,
          sub: `${s.quantity} ${s.unit}`,
        };
      }
      case "recurring": {
        const r = entry.item as Recurring;
        return {
          title: r.template.description,
          sub: `${KIND_LABEL[r.template.kind]} · ${money(r.template.amount)} · ${r.frequency}`,
        };
      }
      case "purpose": {
        const p = entry.item as TrashedPurpose;
        return {
          title: p.name,
          sub: "Purpose option",
        };
      }
      case "cropLimit": {
        const cl = entry.item as CropLimit;
        return {
          title: cl.name,
          sub: `${cl.lender ? `${cl.lender} · ` : ""}${cl.cycleMonths}-mo Crop Limit · ${money(cropLimitSanctionedLimit(cl))}`,
        };
      }
      case "arhtiyaLoan": {
        const al = entry.item as ArhtiyaLoan;
        return {
          title: al.name,
          sub: `${al.merchantName ? `${al.merchantName} · ` : ""}Merchant / Arhtiya Loan · ${money(al.principal)}`,
        };
      }
    }
  };

  const sortedTrash = [...data.trash].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));

  return (
    <>
      <PageTitle
        title={t("trashTitle")}
        sub={t("trashSub")}
        action={
          unlocked ? (
            <div className="flex gap-2">
              {sortedTrash.length > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={async () => {
                    if (
                      !(await ask({
                        title: "Empty Trashbin?",
                        description: "All items in the Trashbin will be permanently deleted.",
                        action: t("deleteForever"),
                      }))
                    )
                      return;
                    update((d) => ({ ...d, trash: [] }));
                    toast("Trashbin emptied");
                  }}
                >
                  <Trash2 className="size-4" /> Empty Trash
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setUnlocked(false)}>
                <Lock className="size-4" /> {t("trashLock")}
              </Button>
            </div>
          ) : undefined
        }
      />

      {!unlocked ? (
        <Panel className="mx-auto max-w-md">
          <div className="mb-4 flex items-center gap-2 text-primary">
            <ShieldCheck className="size-5" />
            <h2 className="text-lg font-semibold">
              {hasPin ? t("trashUnlockTitle") : t("trashSetPinTitle")}
            </h2>
          </div>
          {!hasPin ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void setupPin();
              }}
            >
              <p className="text-sm text-muted-foreground">
                Set a 4-digit PIN to protect your Trashbin. You only need this PIN when opening the
                Trashbin.
              </p>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="trash-new-pin" required>
                  4-digit PIN
                </FieldLabel>
                <Input
                  id="trash-new-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  className="num"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="••••"
                />
              </div>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="trash-confirm-pin" required>
                  Confirm 4-digit PIN
                </FieldLabel>
                <Input
                  id="trash-confirm-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  className="num"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="••••"
                />
              </div>
              {err && <p className="text-sm text-loss">{err}</p>}
              <Button type="submit" disabled={!isPin(pin) || !isPin(confirmPin)}>
                Set PIN &amp; Open Trashbin
              </Button>
            </form>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void unlock();
              }}
            >
              <div className="space-y-1.5">
                <FieldLabel htmlFor="trash-pin" required>
                  4-digit PIN
                </FieldLabel>
                <Input
                  id="trash-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  pattern="\d{4}"
                  className="num"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="••••"
                />
              </div>
              {err && <p className="text-sm text-loss">{err}</p>}
              <Button type="submit" disabled={!isPin(pin)}>
                {t("trashUnlock")}
              </Button>
            </form>
          )}
        </Panel>
      ) : (
        <Panel>
          {sortedTrash.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("trashEmpty")}</p>
          ) : (
            <ul className="divide-y divide-border">
              {sortedTrash.map((entry) => {
                const info = describeItem(entry);
                const daysLeft = trashDaysLeft(entry);
                return (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="capitalize">
                          {entry.type}
                        </Badge>
                        <span className="truncate font-medium">{info.title}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {info.sub} · Deleted{" "}
                        <span className="num">{entry.deletedAt.slice(0, 10)}</span> ·{" "}
                        <span className={daysLeft <= 2 ? "font-medium text-loss" : ""}>
                          {daysLeft} day{daysLeft === 1 ? "" : "s"} left
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          update((d) => restoreFromTrash(d, entry.id));
                          toast.success("Item restored");
                        }}
                      >
                        <RotateCcw className="size-4" /> {t("restore")}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={async () => {
                          if (
                            !(await ask({
                              title: `Permanently delete "${info.title}"?`,
                              description: "This item will be removed permanently.",
                              action: t("deleteForever"),
                            }))
                          )
                            return;
                          update((d) => deleteForever(d, entry.id));
                          toast("Deleted permanently");
                        }}
                      >
                        <Trash2 className="size-4" /> {t("deleteForever")}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      )}
    </>
  );
}
