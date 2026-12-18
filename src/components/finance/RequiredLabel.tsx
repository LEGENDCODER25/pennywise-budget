import type { ComponentProps, ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { renderBilingualChildren } from "@/components/ui/bilingual-text";
import { cn } from "@/lib/utils";

export function RequiredMark() {
  return (
    <span className="ml-0.5 font-semibold text-destructive" aria-hidden="true">
      *
    </span>
  );
}

export function FieldLabel({
  children,
  required,
  className,
  ...props
}: ComponentProps<typeof Label> & { children: ReactNode; required?: boolean }) {
  return (
    <Label className={cn("inline-flex flex-wrap items-baseline gap-x-0.5", className)} {...props}>
      {renderBilingualChildren(children)}
      {required && <RequiredMark />}
    </Label>
  );
}
