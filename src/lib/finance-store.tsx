import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Context,
  type ReactNode,
} from "react";
import {
  applyRecurring,
  emptyData,
  normalizeData,
  purgeTrash,
  sampleData,
  type FinanceData,
} from "./finance";

/** Local calendar date, YYYY-MM-DD. */
export const today = () => new Date().toLocaleDateString("en-CA");

// Never rename this key: it holds the user's saved books across app versions.
const KEY = "ledgerly:data:v1";
const SAFETY_KEY = "ledgerly:data:v1:previous";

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

  useEffect(() => {
    const raw = localStorage.getItem(KEY);
    if (raw === null) {
      setData(sampleData());
      setCanSave(true);
    } else {
      try {
        setData(purgeTrash(applyRecurring(normalizeData(JSON.parse(raw)), today())));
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
    if (ready && canSave) localStorage.setItem(KEY, JSON.stringify(data));
  }, [data, ready, canSave]);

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
