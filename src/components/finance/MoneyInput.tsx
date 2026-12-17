import { useRef, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function formatMoneyInput(value: number | string | undefined): string {
  if (value === undefined || value === "") return "0";
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) return "0";
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

function sanitizeMoneyEntry(raw: string, allowNegative: boolean): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const isNeg = allowNegative && trimmed.startsWith("-");
  const body = trimmed.replace(/[^0-9.]/g, "");
  const dotIdx = body.indexOf(".");
  let normalized = body;
  if (dotIdx >= 0) {
    const intPart = body.slice(0, dotIdx);
    const fracPart = body
      .slice(dotIdx + 1)
      .replace(/\./g, "")
      .slice(0, 2);
    normalized = `${intPart}.${fracPart}`;
  }
  if (normalized.length > 1 && normalized.startsWith("0") && !normalized.startsWith("0.")) {
    normalized = normalized.replace(/^0+/, "") || "0";
  }
  if (!normalized && isNeg) return "-";
  return `${isNeg ? "-" : ""}${normalized}`;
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

  return (
    <Input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="0"
      {...props}
      className={cn("num text-right", className)}
      value={value}
      onChange={(e) => {
        onValueChange(sanitizeMoneyEntry(e.target.value, allowNegative));
      }}
      onKeyDown={(e) => {
        if (e.key === "-" && allowNegative) {
          e.preventDefault();
          const current = value || "0";
          const toggled = current.startsWith("-") ? current.slice(1) : `-${current}`;
          onValueChange(toggled);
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
        onValueChange(formatMoneyInput(e.currentTarget.value));
        onBlur?.(e);
      }}
    />
  );
}
