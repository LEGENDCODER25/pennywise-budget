import type { ComponentProps, ReactNode } from "react";
import { Label } from "@/components/ui/label";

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
  ...props
}: ComponentProps<typeof Label> & { children: ReactNode; required?: boolean }) {
  return (
    <Label {...props}>
      {children}
      {required && <RequiredMark />}
    </Label>
  );
}
