import { useState } from "react";
import {
  Banknote,
  Briefcase,
  Building2,
  Car,
  CircleDollarSign,
  Coins,
  CreditCard,
  Gift,
  Globe,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  Landmark,
  Package,
  PiggyBank,
  Plane,
  Receipt,
  Shield,
  ShoppingBag,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import type { AccountType } from "./finance";

export interface IconOption {
  key: string;
  label: string;
  group: "financial" | "bank" | "category" | "emoji";
  icon?: LucideIcon;
  badge?: { text: string; bg: string; fg: string };
  emoji?: string;
}

export const ALL_ICONS: IconOption[] = [
  // Financial & account icons
  { key: "landmark", label: "Bank", group: "financial", icon: Landmark },
  { key: "building-2", label: "Branch", group: "financial", icon: Building2 },
  { key: "piggy-bank", label: "Savings", group: "financial", icon: PiggyBank },
  { key: "credit-card", label: "Card", group: "financial", icon: CreditCard },
  { key: "wallet", label: "Wallet", group: "financial", icon: Wallet },
  { key: "banknote", label: "Cash", group: "financial", icon: Banknote },
  { key: "coins", label: "Coins", group: "financial", icon: Coins },
  { key: "circle-dollar-sign", label: "Currency", group: "financial", icon: CircleDollarSign },
  { key: "hand-coins", label: "Loan", group: "financial", icon: HandCoins },
  { key: "trending-up", label: "Invest", group: "financial", icon: TrendingUp },
  { key: "shield", label: "Vault", group: "financial", icon: Shield },
  { key: "globe", label: "Online Bank", group: "financial", icon: Globe },

  // Recognizable bank & card symbols
  {
    key: "card-visa",
    label: "Visa",
    group: "bank",
    badge: { text: "VISA", bg: "bg-blue-700", fg: "text-white" },
  },
  {
    key: "card-mc",
    label: "Mastercard",
    group: "bank",
    badge: { text: "MC", bg: "bg-orange-600", fg: "text-white" },
  },
  {
    key: "card-amex",
    label: "Amex",
    group: "bank",
    badge: { text: "AMEX", bg: "bg-sky-700", fg: "text-white" },
  },
  {
    key: "bank-chase",
    label: "Chase",
    group: "bank",
    badge: { text: "CHS", bg: "bg-blue-800", fg: "text-white" },
  },
  {
    key: "bank-bofa",
    label: "BofA",
    group: "bank",
    badge: { text: "BOA", bg: "bg-red-700", fg: "text-white" },
  },
  {
    key: "bank-wells",
    label: "Wells",
    group: "bank",
    badge: { text: "WF", bg: "bg-amber-600", fg: "text-white" },
  },
  {
    key: "bank-citi",
    label: "Citi",
    group: "bank",
    badge: { text: "CITI", bg: "bg-sky-600", fg: "text-white" },
  },
  {
    key: "pay-paypal",
    label: "PayPal",
    group: "bank",
    badge: { text: "PP", bg: "bg-indigo-700", fg: "text-white" },
  },
  {
    key: "bank-rbc",
    label: "RBC",
    group: "bank",
    badge: { text: "RBC", bg: "bg-blue-900", fg: "text-amber-300" },
  },
  {
    key: "bank-td",
    label: "TD Bank",
    group: "bank",
    badge: { text: "TD", bg: "bg-emerald-700", fg: "text-white" },
  },
  {
    key: "pay-interac",
    label: "Interac",
    group: "bank",
    badge: { text: "INT", bg: "bg-yellow-500", fg: "text-black" },
  },
  {
    key: "pay-apple",
    label: "Digital Pay",
    group: "bank",
    badge: { text: "PAY", bg: "bg-zinc-900", fg: "text-white" },
  },

  // Category & everyday icons
  { key: "utensils", label: "Food", group: "category", icon: Utensils },
  { key: "shopping-bag", label: "Shopping", group: "category", icon: ShoppingBag },
  { key: "home", label: "Home", group: "category", icon: Home },
  { key: "car", label: "Auto", group: "category", icon: Car },
  { key: "plane", label: "Travel", group: "category", icon: Plane },
  { key: "heart-pulse", label: "Health", group: "category", icon: HeartPulse },
  { key: "graduation-cap", label: "Education", group: "category", icon: GraduationCap },
  { key: "briefcase", label: "Work", group: "category", icon: Briefcase },
  { key: "gift", label: "Gift", group: "category", icon: Gift },
  { key: "zap", label: "Utilities", group: "category", icon: Zap },
  { key: "smartphone", label: "Phone", group: "category", icon: Smartphone },
  { key: "receipt", label: "Bills", group: "category", icon: Receipt },
  { key: "wrench", label: "Repairs", group: "category", icon: Wrench },
  { key: "package", label: "Supplies", group: "category", icon: Package },
  { key: "tag", label: "General", group: "category", icon: Tag },

  // Custom emoji presets
  { key: "🏦", label: "Bank emoji", group: "emoji", emoji: "🏦" },
  { key: "💳", label: "Card emoji", group: "emoji", emoji: "💳" },
  { key: "💵", label: "Cash emoji", group: "emoji", emoji: "💵" },
  { key: "🪙", label: "Coin emoji", group: "emoji", emoji: "🪙" },
  { key: "💰", label: "Money bag", group: "emoji", emoji: "💰" },
  { key: "🤝", label: "Lend / Borrow", group: "emoji", emoji: "🤝" },
  { key: "🏠", label: "House emoji", group: "emoji", emoji: "🏠" },
  { key: "🚗", label: "Car emoji", group: "emoji", emoji: "🚗" },
  { key: "🛒", label: "Cart emoji", group: "emoji", emoji: "🛒" },
  { key: "🍔", label: "Food emoji", group: "emoji", emoji: "🍔" },
  { key: "✈️", label: "Plane emoji", group: "emoji", emoji: "✈️" },
  { key: "🏥", label: "Health emoji", group: "emoji", emoji: "🏥" },
  { key: "🎓", label: "School emoji", group: "emoji", emoji: "🎓" },
  { key: "🎁", label: "Gift emoji", group: "emoji", emoji: "🎁" },
  { key: "⚡", label: "Electric emoji", group: "emoji", emoji: "⚡" },
  { key: "💼", label: "Work emoji", group: "emoji", emoji: "💼" },
  { key: "📱", label: "Phone emoji", group: "emoji", emoji: "📱" },
  { key: "📈", label: "Growth emoji", group: "emoji", emoji: "📈" },
];

export const ACCOUNT_ICONS = ALL_ICONS;

export function defaultIconForType(type: AccountType): string {
  switch (type) {
    case "savings":
      return "piggy-bank";
    case "credit":
      return "credit-card";
    case "cash":
      return "wallet";
    case "loan":
    case "payable":
    case "receivable":
      return "hand-coins";
    default:
      return "landmark";
  }
}

function RenderIconValue({ keyOrEmoji, className = "size-4" }: { keyOrEmoji: string; className?: string }) {
  const found = ALL_ICONS.find((x) => x.key === keyOrEmoji);
  if (found?.badge) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded px-1 py-0.5 text-[9px] font-bold tracking-tight leading-none ${found.badge.bg} ${found.badge.fg}`}
        aria-hidden="true"
      >
        {found.badge.text}
      </span>
    );
  }
  if (found?.emoji) {
    return (
      <span className="text-base leading-none" aria-hidden="true">
        {found.emoji}
      </span>
    );
  }
  if (found?.icon) {
    const Icon = found.icon;
    return <Icon className={className} aria-hidden="true" />;
  }
  // Custom typed emoji or short symbol (not matching any built-in key)
  if (keyOrEmoji && !/^[a-z0-9-]+$/i.test(keyOrEmoji)) {
    return (
      <span className="text-base leading-none" aria-hidden="true">
        {keyOrEmoji}
      </span>
    );
  }
  return <Landmark className={className} aria-hidden="true" />;
}

export function AccountIcon({
  icon,
  type,
  className = "size-4",
}: {
  icon?: string | undefined;
  type: AccountType;
  className?: string | undefined;
}) {
  const key = icon || defaultIconForType(type);
  return <RenderIconValue keyOrEmoji={key} className={className} />;
}

export function CategoryIcon({
  icon,
  className = "size-4",
}: {
  icon?: string | undefined;
  className?: string | undefined;
}) {
  return <RenderIconValue keyOrEmoji={icon || "tag"} className={className} />;
}

const GROUPS: { id: IconOption["group"]; label: string }[] = [
  { id: "financial", label: "Icons" },
  { id: "bank", label: "Banks & Cards" },
  { id: "category", label: "Categories" },
  { id: "emoji", label: "Emoji" },
];

export function IconPicker({
  value,
  onChange,
  defaultTab = "financial",
  compact = false,
}: {
  value: string;
  onChange: (next: string) => void;
  defaultTab?: IconOption["group"];
  compact?: boolean;
}) {
  const matched = ALL_ICONS.find((x) => x.key === value);
  const [tab, setTab] = useState<IconOption["group"]>(matched?.group ?? defaultTab);
  const [customEmoji, setCustomEmoji] = useState(
    value && !matched && !/^[a-z0-9-]+$/i.test(value) ? value : "",
  );
  const items = ALL_ICONS.filter((x) => x.group === tab);

  return (
    <div className="space-y-2 rounded-md border border-border bg-paper p-2">
      <div className="flex flex-wrap gap-1">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setTab(g.id)}
            className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
              tab === g.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>
      <div className={`grid gap-1 ${compact ? "grid-cols-6" : "grid-cols-6"}`}>
        {items.map((opt) => {
          const active = value === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              aria-label={`Icon ${opt.label}`}
              aria-pressed={active}
              title={opt.label}
              onClick={() => onChange(opt.key)}
              className={`flex h-9 items-center justify-center rounded-md border transition-colors ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <RenderIconValue keyOrEmoji={opt.key} className="size-4" />
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2 pt-0.5">
        <Input
          aria-label="Custom emoji or symbol"
          value={customEmoji}
          maxLength={4}
          onChange={(e) => {
            const v = e.target.value;
            setCustomEmoji(v);
            if (v.trim()) onChange(v.trim());
          }}
          placeholder="Custom emoji (e.g. 💎)"
          className="h-8 text-xs"
        />
      </div>
    </div>
  );
}
