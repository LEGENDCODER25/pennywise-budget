import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Click-to-rename inline text control: clicking the label opens a compact text field,
 * and pressing Enter or blurring commits the trimmed non-empty name (Escape cancels).
 */
export function InlineRename({
  value,
  onRename,
  className,
  inputClassName,
  ariaLabel,
  stopPropagation = false,
  title,
}: {
  value: string;
  onRename: (next: string) => void;
  className?: string | undefined;
  inputClassName?: string | undefined;
  ariaLabel?: string | undefined;
  stopPropagation?: boolean | undefined;
  title?: string | undefined;
}) {
  const { t } = useT();
  const effectiveTitle = title ?? t("clickToRename");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) {
      onRename(trimmed);
    } else {
      setDraft(value);
    }
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        aria-label={ariaLabel ?? `Rename ${value}`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onClick={(e) => {
          if (stopPropagation) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            setDraft(value);
            setEditing(false);
          }
        }}
        className={cn(
          "min-w-0 max-w-full rounded border border-primary bg-background px-1.5 py-0.5 text-inherit font-inherit outline-hidden",
          inputClassName,
        )}
      />
    );
  }

  return (
    <button
      type="button"
      title={effectiveTitle}
      aria-label={ariaLabel ?? `Rename ${value}`}
      onClick={(e) => {
        if (stopPropagation) {
          e.preventDefault();
          e.stopPropagation();
        }
        setDraft(value);
        setEditing(true);
      }}
      className={cn(
        "group inline-flex min-w-0 max-w-full items-center gap-1 rounded px-0.5 text-left transition-colors hover:bg-muted/70 focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-primary",
        className,
      )}
    >
      <span className="truncate">{value}</span>
      <Pencil className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-70" />
    </button>
  );
}
