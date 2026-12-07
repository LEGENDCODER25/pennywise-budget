import { createFileRoute } from "@tanstack/react-router";
import { useRef } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { isBackupLike, normalizeData } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Ledgerly" },
      { name: "description", content: "Back up and restore all your Ledgerly data." },
      { property: "og:title", content: "Settings — Ledgerly" },
      { property: "og:description", content: "Back up and restore all your Ledgerly data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Settings,
});

function Settings() {
  const { data, restore } = useFinance();
  const fileRef = useRef<HTMLInputElement>(null);

  const backup = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    const body = JSON.stringify({ app: "ledgerly", exportedAt: new Date().toISOString(), ...data }, null, 2);
    const url = URL.createObjectURL(new Blob([body], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ledgerly-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    try {
      const parsed: unknown = JSON.parse(await f.text());
      if (!isBackupLike(parsed)) throw new Error("bad");
      const { app: _a, exportedAt: _e, ...rest } = parsed as Record<string, unknown>;
      if (!confirm("Replace everything in this browser with this backup?")) return;
      restore(normalizeData(rest));
      toast.success("Backup restored.");
    } catch {
      toast.error("That file isn't a Ledgerly backup.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <PageTitle title="Settings" sub="Keep a copy of your books safe." />
      <Panel title="Backup & restore">
        <p className="mb-4 text-sm text-muted-foreground">
          The backup includes accounts, categories, sub-categories, tags, transactions, debts and
          loans, money lent and stock items. On iPhone, choose "Save to Files" after downloading.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={backup}>
            <Download className="size-4" /> Download Full Backup (.json)
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="size-4" /> Restore From Backup (.json)
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            data-testid="restore-input"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </div>
      </Panel>
    </>
  );
}
