import {
  Banknote,
  Briefcase,
  Car,
  Coins,
  CreditCard,
  HandCoins,
  Home,
  Landmark,
  PiggyBank,
  Smartphone,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { AccountType } from "./finance";

export interface AccountIconOption {
  key: string;
  label: string;
  icon: LucideIcon;
}

export const ACCOUNT_ICONS: AccountIconOption[] = [
  { key: "landmark", label: "Bank", icon: Landmark },
  { key: "piggy-bank", label: "Savings", icon: PiggyBank },
  { key: "credit-card", label: "Card", icon: CreditCard },
  { key: "wallet", label: "Wallet", icon: Wallet },
  { key: "banknote", label: "Cash", icon: Banknote },
  { key: "car", label: "Auto", icon: Car },
  { key: "home", label: "Home", icon: Home },
  { key: "briefcase", label: "Work", icon: Briefcase },
  { key: "coins", label: "Coins", icon: Coins },
  { key: "hand-coins", label: "Loan", icon: HandCoins },
  { key: "smartphone", label: "Digital", icon: Smartphone },
  { key: "trending-up", label: "Invest", icon: TrendingUp },
];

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
  const found = ACCOUNT_ICONS.find((x) => x.key === key) ?? ACCOUNT_ICONS[0]!;
  const Icon = found.icon;
  return <Icon className={className} aria-hidden="true" />;
}
