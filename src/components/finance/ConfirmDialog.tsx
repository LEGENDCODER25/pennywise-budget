import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type Context,
  type ReactNode,
} from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useT } from "@/lib/i18n";

interface Ask {
  title: string;
  description?: string;
  action?: string;
}
type ConfirmFn = (a: Ask) => Promise<boolean>;
const CONFIRM_SYM = Symbol.for("ledgerly.confirm.ctx");
const globalConfirm = globalThis as Record<symbol, Context<ConfirmFn | null> | undefined>;
const Ctx: Context<ConfirmFn | null> =
  globalConfirm[CONFIRM_SYM] ??
  (globalConfirm[CONFIRM_SYM] = createContext<ConfirmFn | null>(null));

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useT();
  const [ask, setAsk] = useState<Ask | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const confirm = useCallback<ConfirmFn>(
    (a) =>
      new Promise((res) => {
        resolver.current = res;
        setAsk(a);
      }),
    [],
  );
  const finish = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setAsk(null);
  };
  return (
    <Ctx.Provider value={confirm}>
      {children}
      <AlertDialog open={!!ask} onOpenChange={(o) => !o && finish(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{ask?.title}</AlertDialogTitle>
          </AlertDialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
            <AlertDialogDescription>{ask?.description ?? t("cantBeUndone")}</AlertDialogDescription>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel className="mt-0" onClick={() => finish(false)}>
              {t("cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => finish(true)}
            >
              {ask?.action ?? t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Ctx.Provider>
  );
}

export function useConfirm() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useConfirm must be inside ConfirmProvider");
  return c;
}
