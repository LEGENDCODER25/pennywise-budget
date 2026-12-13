import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { hashPin, isPin } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { FieldLabel } from "./RequiredLabel";

export function PinVerifyDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Move to Trashbin",
  onVerified,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string | undefined;
  confirmLabel?: string | undefined;
  onVerified: () => void;
}) {
  const { data, update } = useFinance();
  const { t } = useT();
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [err, setErr] = useState("");

  const hasPin = !!data.settings.pinHash;

  const resetFields = () => {
    setPin("");
    setConfirmPin("");
    setErr("");
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) resetFields();
    onOpenChange(next);
  };

  const submit = async () => {
    if (!hasPin) {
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
      resetFields();
      toast.success("PIN set");
      onOpenChange(false);
      onVerified();
      return;
    }

    if (!isPin(pin)) {
      setErr("Enter your 4-digit PIN.");
      return;
    }
    const hashed = await hashPin(pin);
    if (hashed !== data.settings.pinHash) {
      setErr("Incorrect PIN.");
      return;
    }
    resetFields();
    onOpenChange(false);
    onVerified();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 shrink-0 text-primary" />
            <span>{hasPin ? title : "Set a 4-digit PIN to continue"}</span>
          </DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {!hasPin && (
            <p className="text-sm text-muted-foreground">
              Set your 4-digit Trashbin PIN to authorize moving multiple items to the Trashbin.
            </p>
          )}
          <div className="space-y-1.5">
            <FieldLabel htmlFor="bulk-pin" required>
              4-digit PIN
            </FieldLabel>
            <Input
              id="bulk-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              pattern="\d{4}"
              className="num"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (err) setErr("");
              }}
              placeholder="••••"
            />
          </div>
          {!hasPin && (
            <div className="space-y-1.5">
              <FieldLabel htmlFor="bulk-confirm-pin" required>
                Confirm 4-digit PIN
              </FieldLabel>
              <Input
                id="bulk-confirm-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                pattern="\d{4}"
                className="num"
                value={confirmPin}
                onChange={(e) => {
                  setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                  if (err) setErr("");
                }}
                placeholder="••••"
              />
            </div>
          )}
          {err && <p className="text-sm text-loss">{err}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!isPin(pin) || (!hasPin && !isPin(confirmPin))}
            >
              {hasPin ? confirmLabel : `Set PIN & ${confirmLabel}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
