import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
  confirmLabel,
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
  const { t, tf } = useT();
  const effectiveConfirmLabel = confirmLabel ?? t("moveToTrashAction");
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
        setErr(t("pinInvalidSetup"));
        return;
      }
      if (pin !== confirmPin) {
        setErr(t("pinMismatch"));
        return;
      }
      const hashed = await hashPin(pin);
      update((d) => ({ ...d, settings: { ...d.settings, pinHash: hashed } }));
      resetFields();
      toast.success(t("pinSetSuccess"));
      onOpenChange(false);
      onVerified();
      return;
    }

    if (!isPin(pin)) {
      setErr(t("pinInvalidEnter"));
      return;
    }
    const hashed = await hashPin(pin);
    if (hashed !== data.settings.pinHash) {
      setErr(t("pinIncorrect"));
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
            <span>{hasPin ? title : t("setPinToContinueTitle")}</span>
          </DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <DialogBody className="space-y-3">
            {!hasPin && <p className="text-sm text-muted-foreground">{t("setPinBulkDesc")}</p>}
            <div className="space-y-1.5">
              <FieldLabel htmlFor="bulk-pin" required>
                {t("fourDigitPin")}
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
                  {t("confirmFourDigitPin")}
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
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!isPin(pin) || (!hasPin && !isPin(confirmPin))}
            >
              {hasPin
                ? effectiveConfirmLabel
                : tf("setPinAndPrefix", { action: effectiveConfirmLabel })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
