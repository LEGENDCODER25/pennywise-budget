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
  const { t, tf, kindLabel, accountType, trashTypeLabel } = useT();
  const ask = useConfirm();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [err, setErr] = useState("");

  const hasPin = !!data.settings.pinHash;

  const setupPin = async () => {
    if (!isPin(pin)) {
      setErr(t("pinInvalidSetup"));
      return;
    }
    if (pin !== confirmPin) {
      setErr(t("pinMismatch"));
      return;
    }
    const hashed = await hashPin(pin);
    update((d) => ({ ...d, settings: { ...d.settings, pinHash: hashed } }));
    setErr("");
    setPin("");
    setConfirmPin("");
    setUnlocked(true);
    toast.success(t("trashPinSetToast"));
  };

  const unlock = async () => {
    if (!isPin(pin)) {
      setErr(t("pinInvalidEnter"));
      return;
    }
    const hashed = await hashPin(pin);
    if (hashed !== data.settings.pinHash) {
      setErr(t("pinIncorrect"));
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
          sub: `${tx.date} · ${kindLabel(tx.kind, KIND_LABEL[tx.kind])} · ${money(tx.amount)}`,
        };
      }
      case "account": {
        const acc = entry.item as Account;
        return {
          title: acc.lender ? `${acc.name} (${acc.lender})` : acc.name,
          sub: `${accountType(acc.type, accountTypeLabel(acc.type))} · ${tf("openingLabelPrefix", { amount: money(acc.openingBalance) })}`,
        };
      }
      case "category": {
        const cat = entry.item as Category;
        return {
          title: cat.name,
          sub: tf("subcategoriesCountSub", { n: cat.subcategories.length }),
        };
      }
      case "subcategory": {
        const sub = entry.item as TrashedSubcategory;
        return {
          title: sub.name,
          sub: tf("underPrefix", { name: sub.categoryName || t("category") }),
        };
      }
      case "debt": {
        const debt = entry.item as Debt;
        return {
          title: debt.name,
          sub: `${debt.lender ? `${debt.lender} · ` : ""}${tf("startingBalancePrefix", { amount: money(debt.startingBalance) })}`,
        };
      }
      case "budget": {
        const b = entry.item as TrashedBudget;
        return {
          title: b.name || t("categoryBudgetDefault"),
          sub: tf("perMonthSuffix", { amount: money(b.amount) }),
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
          sub: `${kindLabel(r.template.kind, KIND_LABEL[r.template.kind])} · ${money(r.template.amount)} · ${r.frequency === "weekly" ? t("everyWeekLower") : t("everyMonthLower")}`,
        };
      }
      case "purpose": {
        const p = entry.item as TrashedPurpose;
        return {
          title: p.name,
          sub: t("purposeOptionSub"),
        };
      }
      case "cropLimit": {
        const cl = entry.item as CropLimit;
        return {
          title: cl.name,
          sub: `${cl.lender ? `${cl.lender} · ` : ""}${tf("moCropLimitSub", { months: cl.cycleMonths, amount: money(cropLimitSanctionedLimit(cl)) })}`,
        };
      }
      case "arhtiyaLoan": {
        const al = entry.item as ArhtiyaLoan;
        return {
          title: al.name,
          sub: `${al.merchantName ? `${al.merchantName} · ` : ""}${tf("arhtiyaLoanSub", { amount: money(al.principal) })}`,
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
                        title: t("emptyTrashConfirmTitle"),
                        description: t("emptyTrashConfirmDesc"),
                        action: t("deleteForever"),
                      }))
                    )
                      return;
                    update((d) => ({ ...d, trash: [] }));
                    toast(t("trashEmptiedToast"));
                  }}
                >
                  <Trash2 className="size-4" /> {t("emptyTrashBtn")}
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
              <p className="text-sm text-muted-foreground">{t("trashSetPinDesc")}</p>
              <div className="space-y-1.5">
                <FieldLabel htmlFor="trash-new-pin" required>
                  {t("fourDigitPin")}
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
                  {t("confirmFourDigitPin")}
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
                {t("setPinAndOpenTrash")}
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
                  {t("fourDigitPin")}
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
                          {trashTypeLabel(entry.type)}
                        </Badge>
                        <span className="truncate font-medium">{info.title}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {info.sub} ·{" "}
                        <span className={daysLeft <= 2 ? "font-medium text-loss" : ""}>
                          {daysLeft === 1
                            ? tf("trashDeletedOneDayLeft", {
                                date: entry.deletedAt.slice(0, 10),
                              })
                            : tf("trashDeletedDaysLeft", {
                                date: entry.deletedAt.slice(0, 10),
                                days: daysLeft,
                              })}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          update((d) => restoreFromTrash(d, entry.id));
                          toast.success(t("itemRestoredToast"));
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
                              title: tf("permDeleteTitle", { name: info.title }),
                              description: t("permDeleteDesc"),
                              action: t("deleteForever"),
                            }))
                          )
                            return;
                          update((d) => deleteForever(d, entry.id));
                          toast(t("deletedForeverToast"));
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
