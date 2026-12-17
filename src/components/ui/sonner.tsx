import { useEffect, useState } from "react";
import { Toaster as Sonner, toast, useSonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const [mounted, setMounted] = useState(false);
  const { toasts } = useSonner();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const handleToastClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("button, a, [data-button], [data-cancel]")) return;
      const toastEl = target.closest<HTMLElement>("[data-sonner-toast]");
      if (!toastEl) return;
      const idxAttr = toastEl.getAttribute("data-index");
      const idx = idxAttr !== null ? Number(idxAttr) : -1;
      const matched = idx >= 0 ? toasts[idx] : undefined;
      if (matched?.id !== undefined) {
        toast.dismiss(matched.id);
      } else {
        toast.dismiss();
      }
    };
    document.addEventListener("click", handleToastClick);
    return () => document.removeEventListener("click", handleToastClick);
  }, [mounted, toasts]);

  if (!mounted) return null;

  return (
    <Sonner
      className="toaster group"
      duration={2000}
      toastOptions={{
        duration: 2000,
        classNames: {
          toast:
            "group toast cursor-pointer group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
