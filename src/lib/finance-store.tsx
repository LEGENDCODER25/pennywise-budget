import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type Context,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { runAutoBackup } from "./auto-backup";
import {
  applyRecurring,
  emptyData,
  isAutoBackupDue,
  normalizeData,
  purgeTrash,
  sampleData,
  setActiveCurrency,
  type FinanceData,
} from "./finance";

/** Local calendar date, YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString("en-CA");

// Never rename this key: it holds the user's saved books across app versions.
const KEY = "ledgerly:data:v1";
const SAFETY_KEY = "ledgerly:data:v1:previous";

function contentSignature(d: FinanceData): string {
  const { autoBackup: _ab, ...restSettings } = d.settings;
  return JSON.stringify({ ...d, settings: restSettings });
}

interface Store {
  data: FinanceData;
  ready: boolean;
  update: (fn: (d: FinanceData) => FinanceData) => void;
  reset: (to: "empty" | "sample") => void;
  restore: (d: FinanceData) => void;
}

const CTX_SYM = Symbol.for("ledgerly.finance.ctx");
const globalStore = globalThis as Record<symbol, Context<Store | null> | undefined>;
const Ctx: Context<Store | null> =
  globalStore[CTX_SYM] ?? (globalStore[CTX_SYM] = createContext<Store | null>(null));

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<FinanceData>(emptyData);
  const [ready, setReady] = useState(false);
  const [canSave, setCanSave] = useState(false);
  const dataRef = useRef<FinanceData>(data);
  const lastSigRef = useRef<string>("");
  const backingUpRef = useRef(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  dataRef.current = data;
  setActiveCurrency(data.settings.currency);

  const triggerAutoBackup = useCallback(async () => {
    if (backingUpRef.current) return;
    const snapshot = dataRef.current;
    if (!snapshot.settings.autoBackup?.enabled) return;
    backingUpRef.current = true;
    try {
      const now = new Date();
      const res = await runAutoBackup(snapshot, now);
      const stamp = now.toISOString();
      setData((prev) =>
        prev.settings.autoBackup?.enabled
          ? {
              ...prev,
              settings: {
                ...prev.settings,
                autoBackup: { ...prev.settings.autoBackup, lastBackupAt: stamp },
              },
            }
          : prev,
      );
      toast.success(
        res.method === "folder"
          ? `Auto-backup saved to "${res.folderName}"`
          : "Auto-backup downloaded",
      );
    } catch {
      // Ignore transient download/filesystem errors during automatic runs.
    } finally {
      backingUpRef.current = false;
    }
  }, []);

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (raw === null) {
      const initial = sampleData();
      lastSigRef.current = contentSignature(initial);
      setData(initial);
      setCanSave(true);
    } else {
      try {
        const initial = purgeTrash(applyRecurring(normalizeData(JSON.parse(raw)), today()));
        lastSigRef.current = contentSignature(initial);
        setData(initial);
        // Keep a copy of what was there before this version touched it.
        localStorage.setItem(SAFETY_KEY, raw);
        setCanSave(true);
      } catch {
        // Unreadable data: never overwrite it. Park a copy and keep it untouched.
        localStorage.setItem(`${KEY}:unreadable:${Date.now()}`, raw);
        setCanSave(false);
      }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !canSave) return;
    localStorage.setItem(KEY, JSON.stringify(data));
    const sig = contentSignature(data);
    if (sig !== lastSigRef.current) {
      lastSigRef.current = sig;
      if (data.settings.autoBackup?.enabled && data.settings.autoBackup.frequency === "on_change") {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
          void triggerAutoBackup();
        }, 1200);
      }
    }
  }, [data, ready, canSave, triggerAutoBackup]);

  const abEnabled = data.settings.autoBackup?.enabled ?? false;
  const abFrequency = data.settings.autoBackup?.frequency ?? "daily";

  useEffect(() => {
    if (!ready || !canSave || !abEnabled || abFrequency === "on_change") return;
    const check = () => {
      if (isAutoBackupDue(dataRef.current.settings.autoBackup, new Date())) {
        void triggerAutoBackup();
      }
    };
    check();
    const timer = setInterval(check, 60_000);
    return () => clearInterval(timer);
  }, [ready, canSave, abEnabled, abFrequency, triggerAutoBackup]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return (
    <Ctx.Provider
      value={{
        data,
        ready,
        update: (fn) => setData((d) => purgeTrash(applyRecurring(fn(d), today()))),
        reset: (to) => {
          setCanSave(true);
          setData(to === "sample" ? sampleData() : emptyData());
        },
        restore: (d) => {
          setCanSave(true);
          setData(purgeTrash(normalizeData(d)));
        },
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useFinance() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useFinance must be inside FinanceProvider");
  return s;
}
