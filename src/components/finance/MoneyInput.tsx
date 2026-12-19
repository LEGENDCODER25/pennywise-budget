import { useRef, type ComponentProps, type Ref } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function parseMoneyValue(value: number | string | undefined): number {
  if (value === undefined || value === "") return 0;
  const n = typeof value === "number" ? value : parseFloat(String(value).replace(/[^0-9.-]/g, ""));
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

export function formatMoneyInput(value: number | string | undefined): string {
  if (value === undefined || value === "") return "0";
  const n = typeof value === "number" ? value : parseFloat(String(value));
  if (!Number.isFinite(n) || n === 0) return "0";
  const rounded = Math.round(n * 100) / 100;
  return String(rounded);
}

export function sanitizeMoneyEntry(raw: string, allowNegative: boolean): string {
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
    normalized = `${intPart || "0"}.${fracPart}`;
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
  ref?: Ref<HTMLInputElement>;
}

export function MoneyInput({
  value,
  onValueChange,
  className,
  onBlur,
  onFocus,
  onKeyDown,
  min,
  step = "0.01",
  ref,
  ...props
}: MoneyInputProps) {
  const innerRef = useRef<HTMLInputElement | null>(null);
  const allowNegative = min === undefined || Number(min) < 0;

  const setRefs = (el: HTMLInputElement | null) => {
    innerRef.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref && "current" in ref) {
      (ref as { current: HTMLInputElement | null }).current = el;
    }
  };

  return (
    <Input
      ref={setRefs}
      type="text"
      inputMode="decimal"
      step={step}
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
