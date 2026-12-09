import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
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
}

export function MoneyInput({
  value,
  onValueChange,
  className,
  onBlur,
  onFocus,
  ...props
}: MoneyInputProps) {
  return (
    <Input
      type="number"
      step="0.01"
      placeholder="0.00"
      {...props}
      className={cn("num", className)}
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      onFocus={(e) => {
        if (e.currentTarget.value === "0.00" || e.currentTarget.value === "0") {
          e.currentTarget.select();
        }
        onFocus?.(e);
      }}
      onBlur={(e) => {
        const raw = e.currentTarget.value.trim();
        if (raw === "") {
          onValueChange("0.00");
        } else {
          const n = Number(raw);
          if (Number.isFinite(n)) onValueChange(n.toFixed(2));
        }
        onBlur?.(e);
      }}
    />
  );
}
