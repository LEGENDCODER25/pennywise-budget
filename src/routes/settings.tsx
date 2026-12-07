import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useConfirm } from "@/components/finance/ConfirmDialog";
import { Download, FileSpreadsheet, Trash2, Upload } from "lucide-react";
import { exportExcel } from "@/lib/excel";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageTitle, Panel } from "@/components/finance/AppShell";
import { KIND_LABEL, isBackupLike, money, normalizeData } from "@/lib/finance";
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
  const { data, restore, update } = useFinance();
  const ask = useConfirm();
  const [purpose, setPurpose] = useState("");
  const addPurpose = () => {
    const p = purpose.trim();
    if (!p) return;
    if (data.purposes.some((x) => x.toLowerCase() === p.toLowerCase())) {
      toast.error("That purpose already exists.");
      return;
    }
    update((d) => ({ ...d, purposes: [...d.purposes, p] }));
    setPurpose("");
  };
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
      if (!(await ask({ title: "Replace everything in this browser with this backup?", action: "Restore", destructive: true }))) return;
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
      <Panel title="Purpose options" className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">
          These appear in the Purpose dropdown on every transaction.
        </p>
        <ul className="mb-3 flex flex-wrap gap-1.5">
          {data.purposes.map((p) => (
            <li key={p} className="flex items-center gap-1 rounded-full bg-secondary py-0.5 pl-3 pr-1 text-sm">
              {p}
              <button
                aria-label={`Remove ${p}`}
                className="rounded-full p-0.5 hover:bg-muted"
                onClick={async () => {
                  if (!(await ask({ title: `Remove "${p}"?`, description: "Transactions already using it keep their purpose.", action: "Remove" }))) return;
                  update((d) => ({ ...d, purposes: d.purposes.filter((x) => x !== p) }));
                }}
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
          {data.purposes.length === 0 && <li className="text-xs text-muted-foreground">No options yet</li>}
        </ul>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); addPurpose(); }}>
          <Input aria-label="New purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Add a purpose, e.g. Travel" className="h-9" />
          <Button type="submit" variant="outline" disabled={!purpose.trim()}>Add</Button>
        </form>
      </Panel>
      <Panel title="Recurring payments" className="mb-6">
        <p className="mb-3 text-sm text-muted-foreground">
          Created when you pick "Repeat" on a new transaction. Due entries are added automatically each
          time you open the app.
        </p>
        {data.recurring.length === 0 ? (
          <p className="text-xs text-muted-foreground">No recurring payments yet</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.recurring.map((r) => (
              <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.template.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {KIND_LABEL[r.template.kind]} · <span className="num">{money(r.template.amount)}</span> ·{" "}
                    {r.frequency === "weekly" ? "every week" : "every month"} · next <span className="num">{r.nextDate}</span>
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Stop ${r.template.description}`}
                  onClick={async () => {
                    if (!(await ask({ title: `Stop "${r.template.description}"?`, description: "Entries already created stay in your books.", action: "Stop" }))) return;
                    update((d) => ({ ...d, recurring: d.recurring.filter((x) => x.id !== r.id) }));
                  }}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Backup & restore">
        <p className="mb-4 text-sm text-muted-foreground">
          The backup includes accounts, categories, sub-categories, tags, transactions, debts and
          loans, money lent and borrowed, budgets, recurring payments and stock items. On iPhone, choose "Save to Files" after downloading.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={backup}>
            <Download className="size-4" /> Download Full Backup (.json)
          </Button>
          <Button variant="outline" onClick={() => void exportExcel(data)}>
            <FileSpreadsheet className="size-4" /> Export to Excel (.xlsx)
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
