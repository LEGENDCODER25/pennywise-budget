import { useEffect, useState } from "react";
import { Download, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useT } from "@/lib/i18n";

export function ReceiptViewerDialog({
  open,
  onOpenChange,
  receiptImage,
  title,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  receiptImage?: string | undefined;
  title?: string | undefined;
}) {
  const { t } = useT();
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (open) setZoom(1);
  }, [open, receiptImage]);

  if (!receiptImage) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="max-w-4xl bg-zinc-950 text-zinc-50 border-zinc-800"
      >
        <DialogHeader className="border-zinc-800">
          <DialogTitle className="text-zinc-50 break-words whitespace-normal">
            {title || t("receiptViewerTitle")}
          </DialogTitle>
        </DialogHeader>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-5 py-2.5 sm:px-6">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label={t("zoomOutWord")}
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            >
              <ZoomOut className="size-4" />
            </Button>
            <span className="min-w-[3.2rem] text-center text-xs font-medium tabular-nums text-zinc-300">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-label={t("zoomInWord")}
              onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
            >
              <ZoomIn className="size-4" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-800"
              aria-label={t("resetZoomWord")}
              onClick={() => setZoom(1)}
            >
              <RotateCcw className="size-3.5" />
            </Button>
          </div>
          <Button asChild size="sm" variant="secondary">
            <a href={receiptImage} download="receipt.jpg">
              <Download className="size-4" /> {t("downloadReceiptBtn")}
            </a>
          </Button>
        </div>
        <div
          data-modal-scroll-body=""
          className="min-h-0 flex-1 overflow-auto overscroll-contain bg-black/70 p-3 sm:p-5"
        >
          <div className="flex min-h-[260px] items-center justify-center">
            <img
              src={receiptImage}
              alt={title || t("receiptWord")}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "center center",
                transition: "transform 150ms ease-out",
              }}
              className="max-h-[60dvh] max-w-full rounded object-contain select-none"
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
