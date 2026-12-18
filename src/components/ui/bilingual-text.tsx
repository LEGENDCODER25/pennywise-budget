import * as React from "react";
import { splitBilingual } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Renders English + Punjabi ("en · pa") text so it wraps cleanly or stacks
 * Punjabi underneath English for longer strings, preventing horizontal
 * overflow and keeping Gurmukhi line-height generous.
 */
export function BilingualText({
  text,
  stack,
  className,
  paClassName,
}: {
  text: string;
  stack?: boolean;
  className?: string;
  paClassName?: string;
}) {
  const pair = splitBilingual(text);
  if (!pair) return <>{text}</>;
  const shouldStack = stack ?? text.length > 20;
  if (!shouldStack) {
    return (
      <span className={cn("whitespace-normal break-words leading-normal", className)}>
        {pair.en} · {pair.pa}
      </span>
    );
  }
  return (
    <span className={cn("inline-flex min-w-0 max-w-full flex-col leading-snug", className)}>
      <span className="break-words">{pair.en}</span>{" "}
      <span className={cn("break-words leading-normal", paClassName)}>{pair.pa}</span>
    </span>
  );
}

/**
 * Converts any plain string children that are English + Gurmukhi bilingual pairs
 * into wrapped/stacked BilingualText nodes while leaving non-bilingual text untouched.
 */
export function renderBilingualChildren(
  children: React.ReactNode,
  opts?: { stack?: boolean; className?: string; paClassName?: string },
): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (typeof child !== "string") return child;
    const pair = splitBilingual(child);
    if (!pair) return child;
    return (
      <BilingualText
        text={child}
        {...(opts?.stack !== undefined ? { stack: opts.stack } : {})}
        {...(opts?.className ? { className: opts.className } : {})}
        {...(opts?.paClassName ? { paClassName: opts.paClassName } : {})}
      />
    );
  });
}
