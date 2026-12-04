import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { emptyData, sampleData, type FinanceData } from "./finance";

const KEY = "ledgerly:data:v1";

interface Store {
  data: FinanceData;
  ready: boolean;
  update: (fn: (d: FinanceData) => FinanceData) => void;
  reset: (to: "empty" | "sample") => void;
}

const Ctx = createContext<Store | null>(null);

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<FinanceData>(emptyData);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      setData(raw ? { ...emptyData(), ...(JSON.parse(raw) as FinanceData) } : sampleData());
    } catch {
      setData(sampleData());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(data));
  }, [data, ready]);

  return (
    <Ctx.Provider
      value={{
        data,
        ready,
        update: (fn) => setData((d) => fn(d)),
        reset: (to) => setData(to === "sample" ? sampleData() : emptyData()),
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
