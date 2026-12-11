import { useRef, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { applyAtmMoneyInput } from "@/lib/finance";
import { cn } from "@/lib/utils";

export function formatMoneyInput(value: number | string | undefined): string {
  if (value === undefined || value === "") return "0.00";
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "0.00";
}

interface MoneyInputProps extends Omit<
  ComponentProps<typeof Input>,
  "type" | "value" | "onChange"
> {
  value: string;
  onValueChange: (val: string) => void;
  min?: string | number;
}

export function MoneyInput({
  value,
  onValueChange,
  className,
  onBlur,
  onFocus,
  onKeyDown,
  min,
  ...props
}: MoneyInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const allowNegative = min === undefined || Number(min) < 0;

  const pinCaretToEnd = () => {
    const el = inputRef.current;
    if (!el || document.activeElement !== el) return;
    requestAnimationFrame(() => {
      if (document.activeElement === el) {
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  };

  return (
    <Input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder="0.00"
      {...props}
      className={cn("num text-right", className)}
      value={value}
      onChange={(e) => {
        const next = applyAtmMoneyInput(e.target.value, allowNegative);
        onValueChange(next);
        pinCaretToEnd();
      }}
      onKeyDown={(e) => {
        if (e.key === "-" && allowNegative) {
          e.preventDefault();
          const current = value || "0.00";
          const toggled = current.startsWith("-") ? current.slice(1) : `-${current}`;
          onValueChange(toggled);
          pinCaretToEnd();
          onKeyDown?.(e);
          return;
        }
        if (
          e.key === "Backspace" &&
          e.currentTarget.selectionStart === e.currentTarget.selectionEnd &&
          e.currentTarget.selectionStart !== null &&
          e.currentTarget.value[e.currentTarget.selectionStart - 1] === "."
        ) {
          e.preventDefault();
          const digits = e.currentTarget.value.replace(/\D/g, "");
          const trimmed = digits.slice(0, -1);
          const isNeg = allowNegative && e.currentTarget.value.startsWith("-");
          onValueChange(applyAtmMoneyInput(isNeg ? `-${trimmed}` : trimmed, allowNegative));
          pinCaretToEnd();
          onKeyDown?.(e);
          return;
        }
        onKeyDown?.(e);
      }}
      onFocus={(e) => {
        e.currentTarget.select();
        onFocus?.(e);
      }}
      onBlur={(e) => {
        const n = Number(e.currentTarget.value);
        if (!Number.isFinite(n) || n === 0) {
          onValueChange("0.00");
        } else {
          onValueChange(n.toFixed(2));
        }
        onBlur?.(e);
      }}
    />
  );
}
