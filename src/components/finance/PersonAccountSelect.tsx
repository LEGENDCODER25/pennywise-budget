import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { personAccountOptions, uid } from "@/lib/finance";
import { useFinance } from "@/lib/finance-store";
import { useT } from "@/lib/i18n";
import { NativeSelect } from "./NativeSelect";

export interface PersonSelection {
  key: string;
  personId?: string;
  name: string;
}

export function PersonAccountSelect({
  id,
  ariaLabel,
  value,
  onChange,
  placeholder,
}: {
  id?: string;
  ariaLabel?: string;
  value: string;
  onChange: (next: PersonSelection) => void;
  placeholder?: string;
}) {
  const { data, update } = useFinance();
  const { t, tf } = useT();
  const effectivePlaceholder = placeholder ?? t("choosePersonPlaceholder");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const options = personAccountOptions(data);

  const createPerson = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const existing = options.find((o) => o.name.trim().toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      if (!existing.personId) {
        const created = { id: uid(), name: trimmed };
        update((d) => ({ ...d, personAccounts: [...d.personAccounts, created] }));
        onChange({ key: created.id, personId: created.id, name: created.name });
      } else {
        onChange({ key: existing.key, personId: existing.personId, name: existing.name });
      }
      setNewName("");
      setAdding(false);
      return;
    }
    const created = { id: uid(), name: trimmed };
    update((d) => ({ ...d, personAccounts: [...d.personAccounts, created] }));
    onChange({ key: created.id, personId: created.id, name: created.name });
    toast.success(tf("personCreatedToast", { name: created.name }));
    setNewName("");
    setAdding(false);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <NativeSelect
          id={id}
          aria-label={ariaLabel}
          className="min-w-0 flex-1"
          value={value}
          onChange={(e) => {
            const key = e.target.value;
            if (!key) {
              onChange({ key: "", name: "" });
              return;
            }
            const opt = options.find((o) => o.key === key);
            if (!opt) {
              onChange({ key: "", name: "" });
              return;
            }
            onChange({
              key: opt.key,
              ...(opt.personId ? { personId: opt.personId } : {}),
              name: opt.name,
            });
          }}
        >
          <option value="">{effectivePlaceholder}</option>
          {options.map((o) => (
            <option key={o.key} value={o.key}>
              {o.name}
            </option>
          ))}
        </NativeSelect>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("newPersonAccount")}
          title={t("newPersonAccount")}
          onClick={() => setAdding((v) => !v)}
        >
          <Plus className="size-4" />
        </Button>
      </div>
      {adding && (
        <div className="flex flex-wrap items-center gap-1.5">
          <Input
            className="min-w-24 flex-1"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t("personNamePlaceholder")}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                createPerson();
              }
            }}
          />
          <Button type="button" size="sm" onClick={createPerson} disabled={!newName.trim()}>
            {t("add")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setAdding(false);
              setNewName("");
            }}
          >
            {t("cancel")}
          </Button>
        </div>
      )}
    </div>
  );
}
