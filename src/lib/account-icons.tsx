import { useRef, useState, type ReactNode } from "react";
import {
  ArrowLeftRight,
  BadgeDollarSign,
  Banknote,
  Building2,
  Calculator,
  CircleDollarSign,
  CreditCard,
  Globe,
  HandCoins,
  ImagePlus,
  Landmark,
  Percent,
  PiggyBank,
  ReceiptText,
  Scale,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { AccountType } from "./finance";
import { useT, type DictKey } from "./i18n";

export interface IconOption {
  key: string;
  label: string;
  group: "financial" | "bank" | "category" | "emoji";
  icon?: LucideIcon;
  svg?: (className?: string) => ReactNode;
  badge?: { text: string; bg: string; fg: string };
  emoji?: string;
  keywords?: string;
  hiddenInPicker?: boolean;
}

// ---------- Original Copyright-Safe Bank & Card SVG Badges ----------
const renderBlueOctagonSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon points="7.5,2 16.5,2 22,7.5 22,16.5 16.5,22 7.5,22 2,16.5 2,7.5" fill="#1155cc" />
    <polygon
      points="9,5.5 15,5.5 18.5,9 18.5,15 15,18.5 9,18.5 5.5,15 5.5,9"
      fill="none"
      stroke="#ffffff"
      strokeWidth="1.6"
    />
    <rect x="9.5" y="9.5" width="5" height="5" rx="0.8" fill="#ffffff" />
  </svg>
);

const renderRedBlueStripesSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="2"
      y="3"
      width="20"
      height="18"
      rx="4"
      fill="#f8fafc"
      stroke="#cbd5e1"
      strokeWidth="1"
    />
    <path d="M5 7.5 L12.5 5 L19 7.5 L11.5 10 Z" fill="#dc2626" />
    <path d="M5 12 L12.5 9.5 L19 12 L11.5 14.5 Z" fill="#1d4ed8" />
    <path d="M5 16.5 L12.5 14 L19 16.5 L11.5 19 Z" fill="#dc2626" />
  </svg>
);

const renderRedGoldVaultSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4" fill="#b91c1c" />
    <rect x="2" y="18" width="20" height="4" rx="1" fill="#eab308" />
    <path d="M7 16 V11 A5 5 0 0 1 17 11 V16 Z" fill="#fef08a" />
    <circle cx="12" cy="11.5" r="2" fill="#b91c1c" />
    <rect x="11.2" y="12.8" width="1.6" height="3.2" fill="#b91c1c" />
  </svg>
);

const renderBlueArchCardSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="1.5" y="4" width="21" height="16" rx="3" fill="#1e3a8a" />
    <path d="M2 15 Q12 6 22 11 V16 Q12 11 2 18 Z" fill="#38bdf8" opacity="0.9" />
    <path d="M2 8.5 H9.5 L7.5 11.5 H2 Z" fill="#f59e0b" />
    <rect x="15" y="14.5" width="5" height="2.4" rx="0.8" fill="#ffffff" opacity="0.9" />
  </svg>
);

const renderDualCirclesSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="1.5" y="4" width="21" height="16" rx="3" fill="#18181b" />
    <circle cx="9.8" cy="12" r="4.6" fill="#ef4444" />
    <circle cx="14.2" cy="12" r="4.6" fill="#f59e0b" opacity="0.9" />
  </svg>
);

const renderTealCashSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#0d9488" />
    <path d="M4 17 Q12 13 20 17" stroke="#5eead4" strokeWidth="1.5" fill="none" />
    <text
      x="12"
      y="15.5"
      textAnchor="middle"
      fontSize="12"
      fontWeight="800"
      fill="#ffffff"
      fontFamily="system-ui, sans-serif"
    >
      $
    </text>
  </svg>
);

const renderTitaniumCardSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="ledgerly-titanium" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f4f4f5" />
        <stop offset="55%" stopColor="#d4d4d8" />
        <stop offset="100%" stopColor="#a1a1aa" />
      </linearGradient>
    </defs>
    <rect
      x="1.5"
      y="4"
      width="21"
      height="16"
      rx="3"
      fill="url(#ledgerly-titanium)"
      stroke="#71717a"
      strokeWidth="0.8"
    />
    <rect x="4.5" y="9" width="4" height="3" rx="0.7" fill="#71717a" opacity="0.65" />
    <line
      x1="4.5"
      y1="15.5"
      x2="13"
      y2="15.5"
      stroke="#52525b"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </svg>
);

const renderGoldShieldSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2 L20 5 V11.5 C20 16.5 16.5 20.2 12 22 C7.5 20.2 4 16.5 4 11.5 V5 Z"
      fill="#1e3a8a"
      stroke="#eab308"
      strokeWidth="1.6"
    />
    <path d="M8.5 12 L12 8 L15.5 12 L12 16 Z" fill="#facc15" />
  </svg>
);

const renderGreenNoteSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="1.5" y="5" width="21" height="14" rx="2.5" fill="#15803d" />
    <rect
      x="3.2"
      y="6.7"
      width="17.6"
      height="10.6"
      rx="1.5"
      fill="#dcfce7"
      stroke="#166534"
      strokeWidth="0.9"
    />
    <circle cx="12" cy="12" r="3.4" fill="#16a34a" />
    <text
      x="12"
      y="13.8"
      textAnchor="middle"
      fontSize="5.4"
      fontWeight="700"
      fill="#ffffff"
      fontFamily="system-ui, sans-serif"
    >
      $
    </text>
  </svg>
);

const renderAzureCrestCardSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="1.5" y="4" width="21" height="16" rx="3" fill="#0284c7" />
    <rect
      x="3.2"
      y="5.7"
      width="17.6"
      height="12.6"
      rx="1.8"
      fill="none"
      stroke="#bae6fd"
      strokeWidth="1"
    />
    <path
      d="M12 7 L16.2 9.2 V12.5 C16.2 14.9 14.4 16.5 12 17.3 C9.6 16.5 7.8 14.9 7.8 12.5 V9.2 Z"
      fill="#ffffff"
    />
    <polygon points="12,8.8 14.2,12 12,15.2 9.8,12" fill="#0369a1" />
  </svg>
);

const renderAmberHorizonCardSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="1.5" y="4" width="21" height="16" rx="3" fill="#1e293b" />
    <path d="M12 20 Q17 13 22.5 11.5 V17 C22.5 18.7 21.2 20 19.5 20 Z" fill="#f97316" />
    <circle cx="11" cy="12" r="4.2" fill="#fb923c" />
    <rect x="4" y="8" width="3.5" height="2.4" rx="0.6" fill="#cbd5e1" opacity="0.85" />
  </svg>
);

const renderTriArrowCardSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="1.5"
      y="4"
      width="21"
      height="16"
      rx="3"
      fill="#f8fafc"
      stroke="#cbd5e1"
      strokeWidth="1"
    />
    <rect x="1.5" y="4" width="21" height="4.2" rx="1.5" fill="#1e3a8a" />
    <polygon points="8.5,10 14,13.5 8.5,17 10.5,13.5" fill="#f97316" />
    <polygon points="13,10 18.5,13.5 13,17 15,13.5" fill="#16a34a" />
  </svg>
);

const renderCobaltSplitCircleSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="1.5" y="4" width="21" height="16" rx="3" fill="#1d4ed8" />
    <circle cx="12" cy="12" r="5.5" fill="#ffffff" />
    <path d="M10.8 8.2 A3.8 3.8 0 0 0 10.8 15.8 Z" fill="#1d4ed8" />
    <path d="M13.2 8.2 A3.8 3.8 0 0 1 13.2 15.8 Z" fill="#38bdf8" />
  </svg>
);

const renderObsidianMetalCardSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="1.5"
      y="4"
      width="21"
      height="16"
      rx="3"
      fill="#18181b"
      stroke="#52525b"
      strokeWidth="0.9"
    />
    <rect x="4" y="9.5" width="4.4" height="3.4" rx="0.7" fill="#eab308" />
    <line x1="6.2" y1="9.5" x2="6.2" y2="12.9" stroke="#713f12" strokeWidth="0.6" />
    <path d="M15.2 10.5 A3 3 0 0 1 15.2 14.5" stroke="#e4e4e7" strokeWidth="1.2" fill="none" />
    <path d="M17.3 9 A5 5 0 0 1 17.3 16" stroke="#a1a1aa" strokeWidth="1.2" fill="none" />
  </svg>
);

const renderBlueDomeHorizonSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="3" width="20" height="18" rx="4" fill="#0369a1" />
    <path
      d="M5.5 11.5 A7 6.5 0 0 1 18.5 11.5"
      fill="none"
      stroke="#ef4444"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <rect x="5.5" y="13.5" width="13" height="2" rx="1" fill="#ffffff" />
    <rect x="7" y="16.8" width="10" height="1.6" rx="0.8" fill="#bae6fd" />
  </svg>
);

const renderCrimsonSwoopSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="3" width="20" height="18" rx="4" fill="#0f172a" />
    <path d="M4.5 17 C9.5 14 14.5 9.5 19.5 7 C15.5 12 10.5 16 4.5 18.5 Z" fill="#dc2626" />
    <circle cx="8.5" cy="9" r="2.2" fill="#38bdf8" />
    <rect x="13" y="15" width="6.5" height="2.2" rx="1" fill="#ffffff" opacity="0.9" />
  </svg>
);

const renderEmeraldSquareBankSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4" fill="#15803d" />
    <rect
      x="4.5"
      y="4.5"
      width="15"
      height="15"
      rx="2.5"
      fill="none"
      stroke="#86efac"
      strokeWidth="1"
    />
    <path d="M6.5 8 H17.5 V10.5 H13.3 V16.5 H10.7 V10.5 H6.5 Z" fill="#ffffff" />
  </svg>
);

const renderCobaltRoundelSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#1d4ed8" />
    <circle cx="12" cy="12" r="7.4" fill="#dc2626" />
    <path
      d="M7.5 15.5 V9 L12 13 L16.5 9 V15.5"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const renderScarletGlobeSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#b91c1c" />
    <circle cx="12.5" cy="12" r="4.6" fill="none" stroke="#ffffff" strokeWidth="1.6" />
    <ellipse cx="12.5" cy="12" rx="2.2" ry="4.6" fill="none" stroke="#ffffff" strokeWidth="1.2" />
    <line x1="7.9" y1="12" x2="17.1" y2="12" stroke="#ffffff" strokeWidth="1.2" />
    <path
      d="M7.2 6.8 A7 7 0 0 0 7.2 17.2"
      fill="none"
      stroke="#fde047"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const renderBurgundyChevronsSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4" fill="#9f1239" />
    <polygon points="7,7.5 12,12 7,16.5 9.8,16.5 14.8,12 9.8,7.5" fill="#ffffff" />
    <polygon points="12.2,7.5 17.2,12 12.2,16.5 14.8,16.5 19.2,12 14.8,7.5" fill="#fcd34d" />
  </svg>
);

const renderCitrusSliceSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#f97316" />
    <path d="M6.5 13 A5.8 5.8 0 0 0 17.5 13 Z" fill="#ffffff" />
    <circle cx="12" cy="8.5" r="2" fill="#fed7aa" />
  </svg>
);

const renderCoralArcSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#e11d48" />
    <circle cx="8.5" cy="9.2" r="1.5" fill="#ffffff" />
    <circle cx="15.5" cy="9.2" r="1.5" fill="#ffffff" />
    <path
      d="M7 14 Q12 18.5 17 14"
      stroke="#ffffff"
      strokeWidth="2.2"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);

const renderScarletBowtieHexSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="2"
      y="3"
      width="20"
      height="18"
      rx="3.5"
      fill="#f8fafc"
      stroke="#cbd5e1"
      strokeWidth="1"
    />
    <polygon points="4.5,12 9.5,7 9.5,17" fill="#dc2626" />
    <polygon points="19.5,12 14.5,7 14.5,17" fill="#dc2626" />
    <polygon points="9.5,7 14.5,7 12,12" fill="#b91c1c" />
    <polygon points="9.5,17 14.5,17 12,12" fill="#b91c1c" />
  </svg>
);

const renderCyanDotMatrixSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" fill="#0e7490" />
    <circle cx="8" cy="8.5" r="2.1" fill="#ffffff" />
    <circle cx="16" cy="8.5" r="2.1" fill="#67e8f9" />
    <circle cx="8" cy="15.5" r="2.1" fill="#67e8f9" />
    <circle cx="16" cy="15.5" r="2.1" fill="#ffffff" />
    <circle cx="12" cy="12" r="1.8" fill="#ffffff" />
  </svg>
);

const renderForestSunburstSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4" fill="#166534" />
    <circle cx="12" cy="9.5" r="3" fill="#facc15" />
    <path
      d="M12 4.5 V5.8 M7.5 6.5 L8.6 7.4 M16.5 6.5 L15.4 7.4 M5.8 10.5 H7.2 M16.8 10.5 H18.2"
      stroke="#fde047"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <polygon points="5.5,18.5 12,10.5 18.5,18.5" fill="#ffffff" />
  </svg>
);

const renderSkyGridSquareSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4" fill="#0284c7" />
    <rect x="5" y="6" width="14" height="3" rx="1" fill="#ffffff" />
    <rect x="5" y="10.8" width="9" height="2.6" rx="1" fill="#bae6fd" />
    <rect x="5" y="15.2" width="14" height="2.8" rx="1" fill="#ffffff" />
  </svg>
);

const renderMaroonSailSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#881337" />
    <polygon points="7,15.5 11.5,5.5 11.5,15.5" fill="#ffffff" />
    <polygon points="12.5,15.5 16.5,8 17,15.5" fill="#fecdd3" />
    <path d="M5 17 H19 L17 19 H7 Z" fill="#fbbf24" />
  </svg>
);

const renderAzureKeyholeBankSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#0284c7" />
    <circle cx="12" cy="11.2" r="3.4" fill="#ffffff" />
    <rect x="10.8" y="13.5" width="2.4" height="8.4" fill="#ffffff" />
  </svg>
);

const renderCrimsonGridBankSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="3.5" fill="#dc2626" />
    <rect x="5.5" y="5.5" width="13" height="13" rx="1.2" fill="#ffffff" />
    <rect x="10.4" y="2" width="3.2" height="20" fill="#ffffff" opacity="0.25" />
    <rect x="2" y="10.4" width="20" height="3.2" fill="#ffffff" opacity="0.25" />
    <rect x="8.3" y="8.3" width="7.4" height="7.4" rx="1" fill="#1e3a8a" />
  </svg>
);

const renderSaffronTorchBankSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#9a3412" />
    <path d="M12.5 5.2 C16 8.5 16.5 12.8 12.5 16.2 C9 13.5 9.2 9 12.5 5.2 Z" fill="#fb923c" />
    <path
      d="M6.5 16.5 Q12 19.5 17.5 15.5"
      stroke="#ffffff"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);

const renderBurgundySpireBankSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4" fill="#881337" />
    <polygon points="12,5 18.5,18 14.5,18 12,12.5 9.5,18 5.5,18" fill="#ffffff" />
    <polygon points="12,13.5 14.2,18 9.8,18" fill="#fda4af" />
  </svg>
);

const renderCrimsonLoopBankSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#dc2626" />
    <circle cx="8.8" cy="12" r="3.4" fill="none" stroke="#ffffff" strokeWidth="2.1" />
    <circle cx="15.2" cy="12" r="3.4" fill="none" stroke="#bfdbfe" strokeWidth="2.1" />
  </svg>
);

const renderMaroonGoldRaysSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#7f1d1d" stroke="#f59e0b" strokeWidth="1.6" />
    <polygon
      points="12,5 13.8,9.8 18.8,10.2 14.9,13.4 16.2,18.2 12,15.5 7.8,18.2 9.1,13.4 5.2,10.2 10.2,9.8"
      fill="#fbbf24"
    />
  </svg>
);

const renderEmeraldWheatBankSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#15803d" />
    <path d="M12 5.5 V18.5" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
    <path
      d="M8.5 9.5 L12 12 L15.5 9.5 M8 13 L12 15.5 L16 13"
      stroke="#fde047"
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const renderDualBlueRibbonsSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="2"
      y="2"
      width="20"
      height="20"
      rx="4.5"
      fill="#eff6ff"
      stroke="#bfdbfe"
      strokeWidth="1"
    />
    <path d="M7.5 6.5 H14.5 C16.5 6.5 17 9.5 14.5 11.5 H10.5 L9 16.5 H6 Z" fill="#1e3a8a" />
    <path
      d="M10.5 9.5 H16.5 C18.2 9.5 18.5 12.5 16.5 14.2 H13 L11.8 18 H9 Z"
      fill="#0ea5e9"
      opacity="0.92"
    />
  </svg>
);

const renderGoldCheckSquareSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4" fill="#eab308" />
    <path d="M14 5 H19 V10" fill="none" stroke="#18181b" strokeWidth="2.2" strokeLinecap="round" />
    <rect x="5.5" y="10.5" width="9" height="2.2" rx="1" fill="#18181b" />
    <rect x="5.5" y="14.5" width="12.5" height="2.2" rx="1" fill="#18181b" />
  </svg>
);

const renderSkySwoopSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#0ea5e9" />
    <path d="M6.5 7 L11 17.5 H13.5 L18 7 H14.8 L12.2 13.5 L9.8 7 Z" fill="#ffffff" />
  </svg>
);

const renderVioletZArchSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#6d28d9" />
    <path
      d="M7.5 7.5 H16.5 L8 16.5 H16.5"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <line x1="12" y1="5" x2="12" y2="7.5" stroke="#ddd6fe" strokeWidth="2" strokeLinecap="round" />
    <line
      x1="12"
      y1="16.5"
      x2="12"
      y2="19"
      stroke="#ddd6fe"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const renderLimeFlagSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#84cc16" />
    <polygon points="6,7 17,7 14,10.5 18,14 9,14 7,17.5 5,17.5 8,7" fill="#14532d" />
  </svg>
);

const renderObsidianArchSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#171717" />
    <path
      d="M8 18 V6.5 H13.5 C16.5 6.5 16.5 11.8 13.5 11.8 H9.5 L16.2 18"
      fill="none"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const renderContactlessPaySvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="1.5" y="4" width="21" height="16" rx="3.5" fill="#18181b" />
    <path
      d="M8.5 10 A3.5 3.5 0 0 1 8.5 14"
      stroke="#ffffff"
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M11.5 8 A6.2 6.2 0 0 1 11.5 16"
      stroke="#38bdf8"
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M14.5 6.2 A9 9 0 0 1 14.5 17.8"
      stroke="#bae6fd"
      strokeWidth="1.8"
      fill="none"
      strokeLinecap="round"
    />
  </svg>
);

const renderFastArrowsPaySvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="2"
      y="3"
      width="20"
      height="18"
      rx="4"
      fill="#f8fafc"
      stroke="#cbd5e1"
      strokeWidth="1"
    />
    <polygon points="6.5,7.5 14,12 6.5,16.5 9.2,12" fill="#f97316" />
    <polygon points="11.5,7.5 19,12 11.5,16.5 14.2,12" fill="#16a34a" />
  </svg>
);

const renderUsBankShieldSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M4 3.5 H20 V12 C20 17 12 21.5 12 21.5 C12 21.5 4 17 4 12 Z" fill="#0c2340" />
    <path d="M5.5 5 H18.5 V11.5 C18.5 15.5 12 19.3 12 19.3 Z" fill="#cf142b" />
    <rect x="7" y="7" width="10" height="2.4" rx="1" fill="#ffffff" />
    <rect x="8.5" y="10.8" width="7" height="2.2" rx="1" fill="#ffffff" />
  </svg>
);

const renderPncOrangeCornerSvg = (className = "size-5") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="4.5" fill="#f36f21" />
    <path d="M12 2 H22 V12 L15.5 12 A3.5 3.5 0 0 1 12 8.5 Z" fill="#0f2942" />
    <circle cx="9.5" cy="14.5" r="3.2" fill="#ffffff" />
    <path d="M14.5 11.5 H18.5 V17.5 H14.5 Z" rx="1" fill="#ffffff" />
  </svg>
);

// ---------- Colorful 19-Icon Category & Subcategory Set ----------
const renderHouseSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="5"
      y="11"
      width="14"
      height="10"
      rx="1.5"
      fill="#fed7aa"
      stroke="#ea580c"
      strokeWidth="1.4"
    />
    <path
      d="M2.5 12 L12 3.5 L21.5 12"
      fill="none"
      stroke="#dc2626"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="10" y="15" width="4" height="6" rx="0.8" fill="#ea580c" />
  </svg>
);

const renderForkKnifeSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#ffedd5" />
    <path
      d="M7.5 5 V11 M9.5 5 V11 M5.5 5 V11 C5.5 12.6 9.5 12.6 9.5 11 M7.5 12.5 V19"
      stroke="#ea580c"
      strokeWidth="1.7"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M16 5 V19 M16 5 C18.2 5 18.5 8.5 18.5 11 H16"
      stroke="#c2410c"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="#fdba74"
    />
  </svg>
);

const renderGroceryCartSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3 5 H5.8 L8 15 H18.5 L20.5 8 H6.8"
      fill="#bbf7d0"
      stroke="#16a34a"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="9.2" cy="18.5" r="1.7" fill="#15803d" />
    <circle cx="17.5" cy="18.5" r="1.7" fill="#15803d" />
    <circle cx="11.5" cy="10.5" r="1.4" fill="#ef4444" />
    <circle cx="15" cy="10.5" r="1.4" fill="#f59e0b" />
  </svg>
);

const renderFuelPumpSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="4"
      y="4"
      width="10"
      height="16"
      rx="1.8"
      fill="#fecaca"
      stroke="#dc2626"
      strokeWidth="1.6"
    />
    <rect
      x="6"
      y="6.5"
      width="6"
      height="4"
      rx="0.8"
      fill="#fef08a"
      stroke="#b91c1c"
      strokeWidth="1"
    />
    <path
      d="M14 9 H16.5 A1.5 1.5 0 0 1 18 10.5 V16.5 A1.5 1.5 0 0 0 21 16.5 V9.5 L18.5 6.5"
      fill="none"
      stroke="#b91c1c"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <line x1="3" y1="20" x2="15" y2="20" stroke="#991b1b" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const renderCarSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M5.5 11 L7.5 6.5 H16.5 L18.5 11 Z"
      fill="#bfdbfe"
      stroke="#2563eb"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <rect x="3" y="11" width="18" height="6" rx="2" fill="#3b82f6" />
    <circle cx="7" cy="17.5" r="2" fill="#1e293b" stroke="#e2e8f0" strokeWidth="0.9" />
    <circle cx="17" cy="17.5" r="2" fill="#1e293b" stroke="#e2e8f0" strokeWidth="0.9" />
    <rect x="5" y="13" width="2.2" height="1.3" rx="0.4" fill="#fef08a" />
    <rect x="16.8" y="13" width="2.2" height="1.3" rx="0.4" fill="#fef08a" />
  </svg>
);

const renderLightningBoltSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#fef9c3" />
    <polygon
      points="13,3 6,13.5 11.5,13.5 10.5,21 18,10.5 12.5,10.5"
      fill="#f59e0b"
      stroke="#d97706"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

const renderWaterDropSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 3 C12 3 5.5 10.5 5.5 14.8 A6.5 6.5 0 0 0 18.5 14.8 C18.5 10.5 12 3 12 3 Z"
      fill="#0ea5e9"
      stroke="#0284c7"
      strokeWidth="1.4"
    />
    <path
      d="M9.2 14.5 A2.8 2.8 0 0 0 11.5 17.5"
      fill="none"
      stroke="#e0f2fe"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const renderShoppingBagSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M9 8 V6.5 A3 3 0 0 1 15 6.5 V8"
      fill="none"
      stroke="#be185d"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <rect x="4.5" y="8" width="15" height="12.5" rx="2.5" fill="#f43f5e" />
    <rect x="7" y="10.5" width="10" height="2" rx="1" fill="#fda4af" />
  </svg>
);

const renderMedicalCrossSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="3"
      y="3"
      width="18"
      height="18"
      rx="4.5"
      fill="#fee2e2"
      stroke="#ef4444"
      strokeWidth="1.3"
    />
    <path d="M10 6.5 H14 V10 H17.5 V14 H14 V17.5 H10 V14 H6.5 V10 H10 Z" fill="#dc2626" />
  </svg>
);

const renderMovieClapperSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="3.5" y="9" width="17" height="11" rx="2" fill="#312e81" />
    <path d="M3.5 9 L5 4.5 L19.5 4.5 L20.5 9 Z" fill="#6366f1" />
    <path d="M7.5 4.5 L9.5 9 M12 4.5 L14 9 M16.5 4.5 L18.5 9" stroke="#ffffff" strokeWidth="1.6" />
    <polygon points="10.5,12 10.5,17 15,14.5" fill="#fde047" />
  </svg>
);

const renderGraduationCapSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon points="12,4 2,9.5 12,15 22,9.5" fill="#4f46e5" />
    <path d="M6.5 12 V16.5 C6.5 18.5 17.5 18.5 17.5 16.5 V12" fill="#818cf8" />
    <line
      x1="20"
      y1="10.5"
      x2="20"
      y2="16.5"
      stroke="#f59e0b"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <circle cx="20" cy="17" r="1.3" fill="#f59e0b" />
  </svg>
);

const renderAirplaneSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#e0f2fe" />
    <path
      d="M20 4 L14.5 10.5 L18.5 18 L16.2 19.2 L11.5 13 L8 15.5 L8.5 18.5 L6.8 19.5 L5.2 15.8 L1.5 14.2 L2.5 12.5 L5.5 13 L8 9.5 L1.8 4.8 L3 2.5 L10.5 6.5 L17 2.5 Z"
      fill="#0284c7"
      transform="translate(2, 1.5) scale(0.85)"
    />
  </svg>
);

const renderScissorsSpaSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#fae8ff" />
    <circle cx="7.5" cy="16.5" r="2.3" fill="none" stroke="#c026d3" strokeWidth="1.7" />
    <circle cx="7.5" cy="7.5" r="2.3" fill="none" stroke="#c026d3" strokeWidth="1.7" />
    <line
      x1="9.2"
      y1="9"
      x2="18.5"
      y2="16.5"
      stroke="#a21caf"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <line
      x1="9.2"
      y1="15"
      x2="18.5"
      y2="7.5"
      stroke="#a21caf"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const renderBabyStrollerSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M4 7 H6.5 L8.5 13.5 H17.5 C19 13.5 19.5 9.5 16.5 7.5 L12.5 7.5 V13.5"
      fill="#99f6e4"
      stroke="#0d9488"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12.5 7.5 A4.5 4.5 0 0 1 17 12" fill="#2dd4bf" />
    <circle cx="9.5" cy="18" r="2" fill="#0f766e" />
    <circle cx="16.8" cy="18" r="2" fill="#0f766e" />
  </svg>
);

const renderShieldSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M12 2.5 L19.5 5.5 V11.5 C19.5 16.2 16.2 19.8 12 21.5 C7.8 19.8 4.5 16.2 4.5 11.5 V5.5 Z"
      fill="#10b981"
      stroke="#047857"
      strokeWidth="1.4"
    />
    <path
      d="M9 12.2 L11.2 14.5 L15.5 9.5"
      fill="none"
      stroke="#fef08a"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const renderPawPrintSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <ellipse cx="12" cy="15.5" rx="4.5" ry="3.5" fill="#d97706" />
    <circle cx="6.5" cy="10.5" r="1.8" fill="#f59e0b" />
    <circle cx="10" cy="7.2" r="1.8" fill="#f59e0b" />
    <circle cx="14" cy="7.2" r="1.8" fill="#f59e0b" />
    <circle cx="17.5" cy="10.5" r="1.8" fill="#f59e0b" />
  </svg>
);

const renderGiftBoxSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="4" y="10" width="16" height="10.5" rx="1.8" fill="#f43f5e" />
    <rect x="3" y="7" width="18" height="3.5" rx="1" fill="#e11d48" />
    <rect x="10.7" y="7" width="2.6" height="13.5" fill="#fde047" />
    <path d="M12 7 C9.5 7 8 4 10 3.5 C11.5 3.2 12 5.5 12 7 Z" fill="#facc15" />
    <path d="M12 7 C14.5 7 16 4 14 3.5 C12.5 3.2 12 5.5 12 7 Z" fill="#facc15" />
  </svg>
);

const renderBriefcaseSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M9 7 V5.5 A1.5 1.5 0 0 1 10.5 4 H13.5 A1.5 1.5 0 0 1 15 5.5 V7"
      fill="none"
      stroke="#78350f"
      strokeWidth="1.7"
    />
    <rect x="3" y="7" width="18" height="13" rx="2.5" fill="#b45309" />
    <path d="M3 12.5 H21" stroke="#fcd34d" strokeWidth="1.4" />
    <rect x="10.5" y="11.2" width="3" height="2.8" rx="0.6" fill="#fde047" />
  </svg>
);

const renderCoinsSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <ellipse cx="9.5" cy="8.5" rx="6" ry="2.8" fill="#fde047" stroke="#ca8a04" strokeWidth="1.3" />
    <path
      d="M3.5 8.5 V12.5 C3.5 14 6.2 15.3 9.5 15.3 C12.8 15.3 15.5 14 15.5 12.5 V8.5"
      fill="#facc15"
      stroke="#ca8a04"
      strokeWidth="1.3"
    />
    <ellipse
      cx="14.5"
      cy="13.5"
      rx="6"
      ry="2.8"
      fill="#fef08a"
      stroke="#b45309"
      strokeWidth="1.3"
    />
    <path
      d="M8.5 13.5 V17.5 C8.5 19 11.2 20.3 14.5 20.3 C17.8 20.3 20.5 19 20.5 17.5 V13.5"
      fill="#eab308"
      stroke="#b45309"
      strokeWidth="1.3"
    />
  </svg>
);

const renderCoffeeSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M5 10 H16 V15.5 A5.5 5.5 0 0 1 5 15.5 Z"
      fill="#fef3c7"
      stroke="#92400e"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M16 11.2 H18 A2.3 2.3 0 0 1 18 15.8 H16"
      fill="none"
      stroke="#92400e"
      strokeWidth="1.6"
    />
    <path d="M6.5 11.5 H14.5 V14.5 A4 4 0 0 1 6.5 14.5 Z" fill="#78350f" />
    <path
      d="M8.5 5.5 Q9.5 7 8.5 8.2 M12.5 5 Q13.5 6.8 12.5 8.2"
      fill="none"
      stroke="#d97706"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const renderBusSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect
      x="4.5"
      y="4"
      width="15"
      height="14.5"
      rx="3"
      fill="#f59e0b"
      stroke="#b45309"
      strokeWidth="1.3"
    />
    <rect x="6.5" y="6.5" width="11" height="5.5" rx="1" fill="#e0f2fe" />
    <circle cx="8" cy="15.2" r="1.2" fill="#fef08a" />
    <circle cx="16" cy="15.2" r="1.2" fill="#fef08a" />
    <rect x="6.5" y="18.5" width="2.5" height="2" rx="0.7" fill="#1e293b" />
    <rect x="15" y="18.5" width="2.5" height="2" rx="0.7" fill="#1e293b" />
  </svg>
);

const renderDumbbellSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="6.5" y="10.8" width="11" height="2.4" rx="1" fill="#64748b" />
    <rect x="3" y="8" width="2.5" height="8" rx="1" fill="#0ea5e9" />
    <rect x="5.5" y="6.5" width="2.5" height="11" rx="1" fill="#0284c7" />
    <rect x="16" y="6.5" width="2.5" height="11" rx="1" fill="#0284c7" />
    <rect x="18.5" y="8" width="2.5" height="8" rx="1" fill="#0ea5e9" />
  </svg>
);

const renderBookOpenSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3 6.5 C6 5.5 9.5 6 12 8 V19 C9.5 17.5 6 17 3 18 Z"
      fill="#bfdbfe"
      stroke="#2563eb"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <path
      d="M21 6.5 C18 5.5 14.5 6 12 8 V19 C14.5 17.5 18 17 21 18 Z"
      fill="#dbeafe"
      stroke="#2563eb"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

const renderSmartphoneSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" fill="#1e293b" />
    <rect x="8" y="4.8" width="8" height="13" rx="1" fill="#38bdf8" />
    <circle cx="12" cy="19.5" r="0.9" fill="#94a3b8" />
  </svg>
);

const renderReceiptSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M5 3.5 H19 V20.5 L16.5 18.8 L14 20.5 L12 18.8 L10 20.5 L7.5 18.8 L5 20.5 Z"
      fill="#f8fafc"
      stroke="#475569"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <line x1="8" y1="8" x2="16" y2="8" stroke="#0284c7" strokeWidth="1.6" strokeLinecap="round" />
    <line
      x1="8"
      y1="11.5"
      x2="16"
      y2="11.5"
      stroke="#64748b"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <line x1="8" y1="15" x2="13" y2="15" stroke="#16a34a" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

const renderWrenchSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M14.7 6.3 A4.5 4.5 0 0 0 9.4 11.6 L4.2 16.8 A1.8 1.8 0 0 0 6.8 19.4 L12 14.2 A4.5 4.5 0 0 0 17.7 9.3 L15 12 L12 9 Z"
      fill="#94a3b8"
      stroke="#334155"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

const renderPackageSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <polygon
      points="12,3 20.5,7.5 12,12 3.5,7.5"
      fill="#fde68a"
      stroke="#b45309"
      strokeWidth="1.2"
    />
    <polygon
      points="3.5,7.5 12,12 12,21 3.5,16.5"
      fill="#f59e0b"
      stroke="#b45309"
      strokeWidth="1.2"
    />
    <polygon
      points="20.5,7.5 12,12 12,21 20.5,16.5"
      fill="#d97706"
      stroke="#b45309"
      strokeWidth="1.2"
    />
  </svg>
);

const renderShirtSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M8.5 4.5 L4 7 L6 11 L8 10 V19.5 H16 V10 L18 11 L20 7 L15.5 4.5 C14.5 6 9.5 6 8.5 4.5 Z"
      fill="#8b5cf6"
      stroke="#5b21b6"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

const renderMusicSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#fce7f3" />
    <path
      d="M10 15.5 V7 L17 5.5 V14"
      fill="none"
      stroke="#db2777"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="16" r="2.2" fill="#be185d" />
    <circle cx="15" cy="14.5" r="2.2" fill="#be185d" />
  </svg>
);

const renderTagSvg = (className = "size-4") => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M3.5 12.2 V5.5 A2 2 0 0 1 5.5 3.5 H12.2 L20.2 11.5 A2 2 0 0 1 20.2 14.3 L14.3 20.2 A2 2 0 0 1 11.5 20.2 Z"
      fill="#38bdf8"
      stroke="#0284c7"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <circle cx="8" cy="8" r="1.5" fill="#ffffff" />
  </svg>
);

export const ALL_ICONS: IconOption[] = [
  // Financial & account icons
  { key: "landmark", label: "Bank", group: "financial", icon: Landmark },
  { key: "building-2", label: "Branch", group: "financial", icon: Building2 },
  { key: "piggy-bank", label: "Savings", group: "financial", icon: PiggyBank },
  { key: "credit-card", label: "Card", group: "financial", icon: CreditCard },
  { key: "wallet", label: "Wallet", group: "financial", icon: Wallet },
  { key: "banknote", label: "Cash", group: "financial", icon: Banknote },
  { key: "coins", label: "Coins", group: "financial", svg: renderCoinsSvg },
  { key: "circle-dollar-sign", label: "Currency", group: "financial", icon: CircleDollarSign },
  { key: "badge-dollar-sign", label: "Dollar", group: "financial", icon: BadgeDollarSign },
  { key: "hand-coins", label: "Loan", group: "financial", icon: HandCoins },
  { key: "trending-up", label: "Invest", group: "financial", icon: TrendingUp },
  { key: "shield", label: "Vault", group: "financial", svg: renderShieldSvg },
  { key: "globe", label: "Online Bank", group: "financial", icon: Globe },
  { key: "percent", label: "APR / Rate", group: "financial", icon: Percent },
  { key: "calculator", label: "Budget", group: "financial", icon: Calculator },
  { key: "receipt-text", label: "Statement", group: "financial", icon: ReceiptText },
  { key: "arrow-left-right", label: "Transfer", group: "financial", icon: ArrowLeftRight },
  { key: "scale", label: "Balance", group: "financial", icon: Scale },

  // Stylized look-alike bank, card & payment SVG symbols (copyright-safe)
  {
    key: "svg-blue-octagon",
    label: "Blue Octagon Bank",
    group: "bank",
    svg: renderBlueOctagonSvg,
    keywords: "chase octagon blue bank",
  },
  {
    key: "svg-red-blue-stripes",
    label: "Red & Blue Stripes",
    group: "bank",
    svg: renderRedBlueStripesSvg,
    keywords: "bofa america stripes flag bank",
  },
  {
    key: "svg-red-gold-vault",
    label: "Red & Gold Vault",
    group: "bank",
    svg: renderRedGoldVaultSvg,
    keywords: "wells fargo red gold vault bank",
  },
  {
    key: "svg-blue-arch-card",
    label: "Blue Arch Card",
    group: "bank",
    svg: renderBlueArchCardSvg,
    keywords: "visa blue gold arch card",
  },
  {
    key: "svg-dual-circles",
    label: "Dual Circles Card",
    group: "bank",
    svg: renderDualCirclesSvg,
    keywords: "mastercard red orange circles card",
  },
  {
    key: "card-amex",
    label: "Azure Crest Card",
    group: "bank",
    svg: renderAzureCrestCardSvg,
    keywords: "amex express blue shield card",
  },
  {
    key: "card-discover",
    label: "Amber Horizon Card",
    group: "bank",
    svg: renderAmberHorizonCardSvg,
    keywords: "discover orange sun card",
  },
  {
    key: "svg-rupay-arrow",
    label: "Tri-Color Arrow Card",
    group: "bank",
    svg: renderTriArrowCardSvg,
    keywords: "rupay india chevron debit credit card",
  },
  {
    key: "svg-diners-split",
    label: "Cobalt Split-Circle Card",
    group: "bank",
    svg: renderCobaltSplitCircleSvg,
    keywords: "diners club cobalt circle card",
  },
  {
    key: "svg-titanium-card",
    label: "Silver Titanium Card",
    group: "bank",
    svg: renderTitaniumCardSvg,
    keywords: "apple titanium silver card chip",
  },
  {
    key: "svg-black-metal-card",
    label: "Obsidian Metal Card",
    group: "bank",
    svg: renderObsidianMetalCardSvg,
    keywords: "black metal gold chip contactless card",
  },
  {
    key: "svg-sbi-keyhole",
    label: "Azure Keyhole Bank",
    group: "bank",
    svg: renderAzureKeyholeBankSvg,
    keywords: "sbi state bank india blue keyhole",
  },
  {
    key: "svg-hdfc-grid",
    label: "Crimson & Navy Grid Bank",
    group: "bank",
    svg: renderCrimsonGridBankSvg,
    keywords: "hdfc india red blue square bank",
  },
  {
    key: "svg-icici-flame",
    label: "Saffron & Maroon Crest",
    group: "bank",
    svg: renderSaffronTorchBankSvg,
    keywords: "icici india orange maroon bank",
  },
  {
    key: "svg-axis-crest",
    label: "Burgundy Triangle Spire",
    group: "bank",
    svg: renderBurgundySpireBankSvg,
    keywords: "axis india burgundy triangle bank",
  },
  {
    key: "svg-kotak-infinity",
    label: "Crimson Twin-Loop Bank",
    group: "bank",
    svg: renderCrimsonLoopBankSvg,
    keywords: "kotak mahindra red loop bank",
  },
  {
    key: "svg-pnb-sun",
    label: "Maroon & Gold Star Seal",
    group: "bank",
    svg: renderMaroonGoldRaysSvg,
    keywords: "pnb punjab national maroon gold bank",
  },
  {
    key: "svg-coop-grain",
    label: "Emerald Co-op Harvest Bank",
    group: "bank",
    svg: renderEmeraldWheatBankSvg,
    keywords: "punjab cooperative farm wheat agri bank",
  },
  {
    key: "svg-gold-shield",
    label: "Gold Shield Bank",
    group: "bank",
    svg: renderGoldShieldSvg,
    keywords: "rbc royal shield gold blue bank",
  },
  {
    key: "bank-citi",
    label: "Blue Dome Horizon",
    group: "bank",
    svg: renderBlueDomeHorizonSvg,
    keywords: "citi red arc dome bank",
  },
  {
    key: "bank-cap1",
    label: "Crimson Swoop Bank",
    group: "bank",
    svg: renderCrimsonSwoopSvg,
    keywords: "capital one swoop navy red bank",
  },
  {
    key: "bank-td",
    label: "Emerald Pillar Square",
    group: "bank",
    svg: renderEmeraldSquareBankSvg,
    keywords: "td emerald green bank",
  },
  {
    key: "bank-usbank",
    label: "Crimson & Cobalt Crest",
    group: "bank",
    svg: renderUsBankShieldSvg,
    keywords: "us bank usbank u.s. bank union shield",
  },
  {
    key: "bank-pnc",
    label: "Tangerine Ribbon Bank",
    group: "bank",
    svg: renderPncOrangeCornerSvg,
    keywords: "pnc orange bank",
  },
  {
    key: "bank-bmo",
    label: "Crimson & Cobalt Medallion",
    group: "bank",
    svg: renderCobaltRoundelSvg,
    keywords: "bmo roundel m blue red bank",
  },
  {
    key: "bank-scotia",
    label: "Scarlet Meridian Globe",
    group: "bank",
    svg: renderScarletGlobeSvg,
    keywords: "scotiabank scotia globe red bank",
  },
  {
    key: "bank-cibc",
    label: "Ruby Twin-Chevrons",
    group: "bank",
    svg: renderBurgundyChevronsSvg,
    keywords: "cibc ruby red chevron bank",
  },
  {
    key: "bank-tangerine",
    label: "Citrus Peel Circle",
    group: "bank",
    svg: renderCitrusSliceSvg,
    keywords: "tangerine orange bank",
  },
  {
    key: "bank-simplii",
    label: "Coral Smile Bank",
    group: "bank",
    svg: renderCoralArcSvg,
    keywords: "simplii coral rose smile bank",
  },
  {
    key: "bank-hsbc",
    label: "Scarlet Bowtie Hexagon",
    group: "bank",
    svg: renderScarletBowtieHexSvg,
    keywords: "hsbc hexagon triangle bowtie red bank",
  },
  {
    key: "bank-sofi",
    label: "Cyan Dot-Matrix Bank",
    group: "bank",
    svg: renderCyanDotMatrixSvg,
    keywords: "sofi cyan teal dots bank",
  },
  {
    key: "bank-fidelity",
    label: "Forest Sunburst Pyramid",
    group: "bank",
    svg: renderForestSunburstSvg,
    keywords: "fidelity green sunburst pyramid invest",
  },
  {
    key: "bank-schwab",
    label: "Sky Horizon Frame",
    group: "bank",
    svg: renderSkyGridSquareSvg,
    keywords: "charles schwab sky blue invest",
  },
  {
    key: "bank-vanguard",
    label: "Maroon Twin-Sail",
    group: "bank",
    svg: renderMaroonSailSvg,
    keywords: "vanguard maroon ship sail invest",
  },
  {
    key: "svg-upi-arrows",
    label: "Saffron & Green Fast Pay",
    group: "bank",
    svg: renderFastArrowsPaySvg,
    keywords: "upi gpay phonepe paytm instant pay",
  },
  {
    key: "pay-paypal",
    label: "Dual Blue Ribbons Pay",
    group: "bank",
    svg: renderDualBlueRibbonsSvg,
    keywords: "paypal blue p ribbons pay",
  },
  {
    key: "pay-interac",
    label: "Gold Corner Transfer",
    group: "bank",
    svg: renderGoldCheckSquareSvg,
    keywords: "interac e-transfer gold pay",
  },
  {
    key: "pay-venmo",
    label: "Sky Swoop Pay",
    group: "bank",
    svg: renderSkySwoopSvg,
    keywords: "venmo sky blue v pay",
  },
  {
    key: "pay-cashapp",
    label: "Teal Digital Cash",
    group: "bank",
    svg: renderTealCashSvg,
    keywords: "cashapp teal cash dollar pay",
    hiddenInPicker: true,
  },
  {
    key: "svg-teal-cash",
    label: "Teal Digital Cash",
    group: "bank",
    svg: renderTealCashSvg,
    keywords: "cashapp teal digital cash dollar pay",
  },
  {
    key: "pay-zelle",
    label: "Violet Lightning Arch",
    group: "bank",
    svg: renderVioletZArchSvg,
    keywords: "zelle violet purple z pay",
  },
  {
    key: "pay-wise",
    label: "Lime Swift Banner",
    group: "bank",
    svg: renderLimeFlagSvg,
    keywords: "wise transferwise lime green flag",
  },
  {
    key: "pay-revolut",
    label: "Obsidian Monolith Pay",
    group: "bank",
    svg: renderObsidianArchSvg,
    keywords: "revolut black dark pay",
  },
  {
    key: "pay-apple",
    label: "Contactless Tap Pay",
    group: "bank",
    svg: renderContactlessPaySvg,
    keywords: "apple google tap nfc contactless wallet pay",
  },
  {
    key: "svg-green-note",
    label: "Classic Green Cash Note",
    group: "bank",
    svg: renderGreenNoteSvg,
    keywords: "green cash paper currency note",
  },

  // Legacy bank & card aliases (kept for existing accounts without duplicating picker grid)
  {
    key: "card-visa",
    label: "Blue Arch Card",
    group: "bank",
    svg: renderBlueArchCardSvg,
    hiddenInPicker: true,
  },
  {
    key: "card-mc",
    label: "Dual Circles Card",
    group: "bank",
    svg: renderDualCirclesSvg,
    hiddenInPicker: true,
  },
  {
    key: "card-apple",
    label: "Silver Titanium Card",
    group: "bank",
    svg: renderTitaniumCardSvg,
    hiddenInPicker: true,
  },
  {
    key: "bank-chase",
    label: "Blue Octagon Bank",
    group: "bank",
    svg: renderBlueOctagonSvg,
    hiddenInPicker: true,
  },
  {
    key: "bank-bofa",
    label: "Red & Blue Stripes",
    group: "bank",
    svg: renderRedBlueStripesSvg,
    hiddenInPicker: true,
  },
  {
    key: "bank-wells",
    label: "Red & Gold Vault",
    group: "bank",
    svg: renderRedGoldVaultSvg,
    hiddenInPicker: true,
  },
  {
    key: "bank-rbc",
    label: "Gold Shield Bank",
    group: "bank",
    svg: renderGoldShieldSvg,
    hiddenInPicker: true,
  },

  // Colorful category & subcategory icon set
  { key: "house", label: "House", group: "category", svg: renderHouseSvg },
  { key: "fork-knife", label: "Fork & Knife", group: "category", svg: renderForkKnifeSvg },
  { key: "grocery-cart", label: "Grocery Cart", group: "category", svg: renderGroceryCartSvg },
  { key: "fuel-pump", label: "Fuel Pump", group: "category", svg: renderFuelPumpSvg },
  { key: "car", label: "Car", group: "category", svg: renderCarSvg },
  {
    key: "lightning-bolt",
    label: "Lightning Bolt",
    group: "category",
    svg: renderLightningBoltSvg,
  },
  { key: "water-drop", label: "Water Drop", group: "category", svg: renderWaterDropSvg },
  { key: "shopping-bag", label: "Shopping Bag", group: "category", svg: renderShoppingBagSvg },
  { key: "medical-cross", label: "Medical Cross", group: "category", svg: renderMedicalCrossSvg },
  { key: "movie-clapper", label: "Movie Clapper", group: "category", svg: renderMovieClapperSvg },
  {
    key: "graduation-cap",
    label: "Graduation Cap",
    group: "category",
    svg: renderGraduationCapSvg,
  },
  { key: "airplane", label: "Airplane", group: "category", svg: renderAirplaneSvg },
  { key: "scissors-spa", label: "Scissors / Spa", group: "category", svg: renderScissorsSpaSvg },
  { key: "baby-stroller", label: "Baby Stroller", group: "category", svg: renderBabyStrollerSvg },
  { key: "shield-cat", label: "Shield / Insurance", group: "category", svg: renderShieldSvg },
  { key: "paw-print", label: "Paw Print", group: "category", svg: renderPawPrintSvg },
  { key: "gift-box", label: "Gift Box", group: "category", svg: renderGiftBoxSvg },
  { key: "briefcase", label: "Briefcase", group: "category", svg: renderBriefcaseSvg },
  { key: "coins-cat", label: "Coins", group: "category", svg: renderCoinsSvg },
  // Legacy category icon keys mapped to colorful SVGs or Lucide icons
  { key: "home", label: "Home", group: "category", svg: renderHouseSvg },
  { key: "utensils", label: "Dining", group: "category", svg: renderForkKnifeSvg },
  { key: "fuel", label: "Fuel", group: "category", svg: renderFuelPumpSvg },
  { key: "zap", label: "Electric", group: "category", svg: renderLightningBoltSvg },
  { key: "heart-pulse", label: "Health", group: "category", svg: renderMedicalCrossSvg },
  { key: "film", label: "Movies", group: "category", svg: renderMovieClapperSvg },
  { key: "plane", label: "Travel", group: "category", svg: renderAirplaneSvg },
  { key: "baby", label: "Baby / Family", group: "category", svg: renderBabyStrollerSvg },
  { key: "gift", label: "Gift", group: "category", svg: renderGiftBoxSvg },
  { key: "coffee", label: "Coffee", group: "category", svg: renderCoffeeSvg },
  { key: "bus", label: "Transit", group: "category", svg: renderBusSvg },
  { key: "dumbbell", label: "Fitness", group: "category", svg: renderDumbbellSvg },
  { key: "book-open", label: "Books", group: "category", svg: renderBookOpenSvg },
  { key: "smartphone", label: "Phone", group: "category", svg: renderSmartphoneSvg },
  { key: "receipt", label: "Bills", group: "category", svg: renderReceiptSvg },
  { key: "wrench", label: "Repairs", group: "category", svg: renderWrenchSvg },
  { key: "package", label: "Supplies", group: "category", svg: renderPackageSvg },
  { key: "shirt", label: "Clothing", group: "category", svg: renderShirtSvg },
  { key: "music", label: "Music", group: "category", svg: renderMusicSvg },
  { key: "tag", label: "General", group: "category", svg: renderTagSvg },

  // Custom emoji presets
  { key: "🏦", label: "Bank emoji", group: "emoji", emoji: "🏦" },
  { key: "💳", label: "Card emoji", group: "emoji", emoji: "💳" },
  { key: "💵", label: "Cash emoji", group: "emoji", emoji: "💵" },
  { key: "🪙", label: "Coin emoji", group: "emoji", emoji: "🪙" },
  { key: "💰", label: "Money bag", group: "emoji", emoji: "💰" },
  { key: "💎", label: "Gem emoji", group: "emoji", emoji: "💎" },
  { key: "🤝", label: "Lend / Borrow", group: "emoji", emoji: "🤝" },
  { key: "📈", label: "Growth emoji", group: "emoji", emoji: "📈" },
  { key: "🏠", label: "House emoji", group: "emoji", emoji: "🏠" },
  { key: "🚗", label: "Car emoji", group: "emoji", emoji: "🚗" },
  { key: "⛽", label: "Fuel emoji", group: "emoji", emoji: "⛽" },
  { key: "🚌", label: "Bus emoji", group: "emoji", emoji: "🚌" },
  { key: "🛒", label: "Cart emoji", group: "emoji", emoji: "🛒" },
  { key: "🍔", label: "Food emoji", group: "emoji", emoji: "🍔" },
  { key: "☕", label: "Coffee emoji", group: "emoji", emoji: "☕" },
  { key: "✈️", label: "Plane emoji", group: "emoji", emoji: "✈️" },
  { key: "🏥", label: "Health emoji", group: "emoji", emoji: "🏥" },
  { key: "🎓", label: "School emoji", group: "emoji", emoji: "🎓" },
  { key: "📚", label: "Books emoji", group: "emoji", emoji: "📚" },
  { key: "🎁", label: "Gift emoji", group: "emoji", emoji: "🎁" },
  { key: "⚡", label: "Electric emoji", group: "emoji", emoji: "⚡" },
  { key: "💼", label: "Work emoji", group: "emoji", emoji: "💼" },
  { key: "📱", label: "Phone emoji", group: "emoji", emoji: "📱" },
  { key: "👕", label: "Clothing emoji", group: "emoji", emoji: "👕" },
  { key: "🎬", label: "Movies emoji", group: "emoji", emoji: "🎬" },
  { key: "🎵", label: "Music emoji", group: "emoji", emoji: "🎵" },
  { key: "🐶", label: "Pets emoji", group: "emoji", emoji: "🐶" },
  { key: "🎯", label: "Goal emoji", group: "emoji", emoji: "🎯" },
  { key: "🏆", label: "Reward emoji", group: "emoji", emoji: "🏆" },
  { key: "🧾", label: "Receipt emoji", group: "emoji", emoji: "🧾" },
];

export const ACCOUNT_ICONS = ALL_ICONS;

export function defaultIconForType(type: AccountType): string {
  switch (type) {
    case "savings":
      return "piggy-bank";
    case "credit":
      return "svg-blue-arch-card";
    case "cash":
      return "svg-green-note";
    case "loan":
    case "payable":
    case "receivable":
      return "hand-coins";
    default:
      return "landmark";
  }
}

export function suggestCategoryIcon(name: string): string {
  const s = name.trim().toLowerCase();
  if (!s) return "tag";
  if (/grocer|supermarket|produce|\bmart\b|\bmarket\b/.test(s)) return "grocery-cart";
  if (/dining|restaurant|food|\beat\b|lunch|dinner|breakfast|cafe|meal|pizza|takeout/.test(s))
    return "fork-knife";
  if (/coffee|\btea\b|latte/.test(s)) return "coffee";
  if (/\brent\b|mortgage|housing|\bhome\b|\bhouse\b|apartment|property/.test(s)) return "house";
  if (/fuel|\bgas\b|petrol|diesel|ev charg/.test(s)) return "fuel-pump";
  if (/\bcar\b|\bauto\b|vehicle|parking|toll|uber|lyft|taxi/.test(s)) return "car";
  if (/\bbus\b|train|transit|subway|metro|commute/.test(s)) return "bus";
  if (/electric|power|energy|hydro|utility|utilities/.test(s)) return "lightning-bolt";
  if (/water|sewer|plumbing/.test(s)) return "water-drop";
  if (/shop|store|retail|amazon|mall|clothes|apparel/.test(s)) return "shopping-bag";
  if (/medic|health|doctor|clinic|dental|pharmacy|hospital|\brx\b/.test(s)) return "medical-cross";
  if (/movie|cinema|netflix|stream|entertain|theater|game/.test(s)) return "movie-clapper";
  if (/educat|school|college|tuition|course|class|university/.test(s)) return "graduation-cap";
  if (/travel|flight|airline|vacation|hotel|\btrip\b/.test(s)) return "airplane";
  if (/\bspa\b|salon|hair|barber|beauty|groom/.test(s)) return "scissors-spa";
  if (/baby|child|kid|daycare|diaper|stroller|family/.test(s)) return "baby-stroller";
  if (/insur|security|protect|warranty|loan|debt/.test(s)) return "shield-cat";
  if (/\bpet\b|\bpets\b|\bdog\b|\bcat\b|\bvet\b|animal/.test(s)) return "paw-print";
  if (/gift|present|birthday|wedding|charity|donat/.test(s)) return "gift-box";
  if (/work|office|business|salary|\bjob\b|client|freelance/.test(s)) return "briefcase";
  if (/income|paycheck|wage|bonus|dividend|interest|saving|coin|\bfee\b/.test(s))
    return "coins-cat";
  return "tag";
}

const CUSTOM_PREFIX = "custom:";
const MONOGRAM_PREFIX = "monogram:";
const IMAGE_PREFIX = "data:image/";

const MONOGRAM_COLORS = [
  "#1e3a8a",
  "#1d4ed8",
  "#0f766e",
  "#15803d",
  "#b91c1c",
  "#c2410c",
  "#b45309",
  "#6d28d9",
  "#18181b",
  "#475569",
];

export function contrastTextColor(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "#ffffff";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#09090b" : "#ffffff";
}

export function encodeMonogram(color: string, text: string): string {
  const safeColor = /^#[0-9a-f]{6}$/i.test(color) ? color.toLowerCase() : "#1d4ed8";
  const safeText = text
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9$&+]/g, "")
    .slice(0, 3);
  return safeText ? `${MONOGRAM_PREFIX}${safeColor}:${safeText}` : "";
}

export function parseMonogram(value: string): { color: string; text: string } | null {
  if (!value.startsWith(MONOGRAM_PREFIX)) return null;
  const rest = value.slice(MONOGRAM_PREFIX.length);
  const idx = rest.indexOf(":");
  if (idx < 0) return null;
  const color = rest.slice(0, idx);
  const text = rest.slice(idx + 1);
  if (!text) return null;
  return { color: /^#[0-9a-f]{6}$/i.test(color) ? color : "#1d4ed8", text };
}

function decodeCustomInput(v: string): string {
  return v.startsWith(CUSTOM_PREFIX) ? v.slice(CUSTOM_PREFIX.length) : v;
}

function encodeCustomInput(raw: string): string {
  const t = raw.trim();
  if (!t) return "";
  if (ALL_ICONS.some((x) => x.key === t)) return t;
  return /^[a-z0-9-]+$/i.test(t) ? `${CUSTOM_PREFIX}${t.toUpperCase()}` : t;
}

export async function resizeImageToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
  if (typeof document === "undefined") return rawUrl;
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const size = 96;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      try {
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(rawUrl);
      }
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export async function resizeReceiptToDataUrl(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(new Error("Could not read receipt file."));
    reader.readAsDataURL(file);
  });
  if (typeof document === "undefined") return rawUrl;
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1200;
      const longest = Math.max(img.width, img.height);
      const scale = longest > maxDim ? maxDim / longest : 1;
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      try {
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      } catch {
        resolve(rawUrl);
      }
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

function RenderIconValue({
  keyOrEmoji,
  className = "size-4",
}: {
  keyOrEmoji: string;
  className?: string;
}) {
  if (keyOrEmoji.startsWith(IMAGE_PREFIX)) {
    return (
      <img
        src={keyOrEmoji}
        alt=""
        aria-hidden="true"
        className={cn(className, "rounded-sm object-cover")}
      />
    );
  }
  const mono = parseMonogram(keyOrEmoji);
  if (mono) {
    const fg = contrastTextColor(mono.color);
    const fontSize = mono.text.length >= 3 ? "8.5" : mono.text.length === 2 ? "10.5" : "13";
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill={mono.color} />
        <text
          x="12"
          y="15.5"
          textAnchor="middle"
          fontSize={fontSize}
          fontWeight="700"
          fill={fg}
          fontFamily="system-ui, sans-serif"
        >
          {mono.text}
        </text>
      </svg>
    );
  }
  if (keyOrEmoji.startsWith(CUSTOM_PREFIX)) {
    const label = keyOrEmoji.slice(CUSTOM_PREFIX.length);
    return (
      <span
        className="inline-flex items-center justify-center rounded bg-zinc-800 px-1 py-0.5 text-[9px] font-bold leading-none tracking-tight text-white"
        aria-hidden="true"
      >
        {label}
      </span>
    );
  }
  const found = ALL_ICONS.find((x) => x.key === keyOrEmoji);
  if (found?.svg) {
    return <>{found.svg(className)}</>;
  }
  if (found?.badge) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded px-1 py-0.5 text-[9px] font-bold leading-none tracking-tight ${found.badge.bg} ${found.badge.fg}`}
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
  name,
  className = "size-4",
}: {
  icon?: string | undefined;
  name?: string | undefined;
  className?: string | undefined;
}) {
  const resolved = icon || (name ? suggestCategoryIcon(name) : "tag");
  return <RenderIconValue keyOrEmoji={resolved} className={className} />;
}

type PickerTab = IconOption["group"] | "custom";

const GROUPS: { id: PickerTab; labelKey: DictKey }[] = [
  { id: "financial", labelKey: "iconTabFinancial" },
  { id: "bank", labelKey: "iconTabBank" },
  { id: "category", labelKey: "iconTabCategory" },
  { id: "emoji", labelKey: "iconTabEmoji" },
  { id: "custom", labelKey: "iconTabCustom" },
];

export function IconPicker({
  value,
  onChange,
  defaultTab = "financial",
  compact = false,
}: {
  value: string;
  onChange: (next: string) => void;
  defaultTab?: PickerTab;
  compact?: boolean;
}) {
  const { t } = useT();
  const matched = ALL_ICONS.find((x) => x.key === value);
  const initMono = parseMonogram(value);
  const initialTab: PickerTab =
    initMono || value.startsWith(IMAGE_PREFIX) ? "custom" : (matched?.group ?? defaultTab);
  const [tab, setTab] = useState<PickerTab>(initialTab);
  const [search, setSearch] = useState("");
  const [monoColor, setMonoColor] = useState(initMono?.color ?? MONOGRAM_COLORS[0]!);
  const [monoLetters, setMonoLetters] = useState(initMono?.text ?? "");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [customInput, setCustomInput] = useState(
    value &&
      !matched &&
      !initMono &&
      !value.startsWith(IMAGE_PREFIX) &&
      (!/^[a-z0-9-]+$/i.test(value) || value.startsWith(CUSTOM_PREFIX))
      ? decodeCustomInput(value)
      : "",
  );
  const q = search.trim().toLowerCase();
  const visibleIcons = ALL_ICONS.filter((x) => !x.hiddenInPicker);
  const items = q
    ? visibleIcons.filter(
        (x) =>
          x.label.toLowerCase().includes(q) ||
          x.key.toLowerCase().includes(q) ||
          x.keywords?.toLowerCase().includes(q) ||
          x.badge?.text.toLowerCase().includes(q),
      )
    : tab === "custom"
      ? []
      : visibleIcons.filter((x) => x.group === tab);

  return (
    <div className="space-y-2 rounded-md border border-border bg-paper p-2">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <div className="flex flex-wrap gap-1">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setTab(g.id);
                setSearch("");
              }}
              className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                !q && tab === g.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {t(g.labelKey)}
            </button>
          ))}
        </div>
        <Input
          aria-label="Filter icons"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("findIconPlaceholder")}
          className="h-7 w-24 text-xs sm:w-28"
        />
      </div>
      {!q && tab === "custom" ? (
        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-muted-foreground">{t("monogramTitle")}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {MONOGRAM_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  onClick={() => {
                    setMonoColor(hex);
                    const encoded = encodeMonogram(hex, monoLetters);
                    if (encoded) onChange(encoded);
                  }}
                  className={`size-5 rounded-full border transition-transform ${
                    monoColor === hex
                      ? "scale-110 border-foreground ring-2 ring-primary/40"
                      : "border-border"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
              <input
                type="color"
                aria-label="Custom monogram color"
                value={monoColor}
                onChange={(e) => {
                  const hex = e.target.value;
                  setMonoColor(hex);
                  const encoded = encodeMonogram(hex, monoLetters);
                  if (encoded) onChange(encoded);
                }}
                className="h-5 w-7 cursor-pointer rounded border border-border bg-transparent p-0"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <Input
                aria-label="Monogram letters"
                value={monoLetters}
                maxLength={3}
                onChange={(e) => {
                  const next = e.target.value.toUpperCase();
                  setMonoLetters(next);
                  const encoded = encodeMonogram(monoColor, next);
                  if (encoded) onChange(encoded);
                }}
                placeholder={t("monogramPlaceholder")}
                className="h-8 text-xs uppercase"
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!encodeMonogram(monoColor, monoLetters)}
                onClick={() => {
                  const encoded = encodeMonogram(monoColor, monoLetters);
                  if (encoded) onChange(encoded);
                }}
              >
                {t("applyWord")}
              </Button>
            </div>
          </div>
          <div className="border-t border-border pt-2">
            <p className="mb-1.5 text-xs font-medium text-muted-foreground">
              {t("uploadCustomImageTitle")}
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              aria-label="Upload custom badge image"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (!file.type.startsWith("image/")) {
                  toast.error("Choose an image file (PNG, JPG, WebP, SVG).");
                  return;
                }
                if (file.size > 5 * 1024 * 1024) {
                  toast.error("Image must be under 5 MB.");
                  return;
                }
                try {
                  const dataUrl = await resizeImageToDataUrl(file);
                  onChange(dataUrl);
                  toast.success("Custom image applied");
                } catch {
                  toast.error("Could not load that image.");
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => fileRef.current?.click()}
            >
              <ImagePlus className="size-4" /> {t("uploadImageBtn")}
            </Button>
          </div>
        </div>
      ) : items.length === 0 ? (
        <p className="py-2 text-center text-xs text-muted-foreground">{t("noMatchingIcons")}</p>
      ) : (
        <div
          className={`grid max-h-44 gap-1 overflow-y-auto pr-0.5 ${compact ? "grid-cols-6" : "grid-cols-6"}`}
        >
          {items.map((opt) => {
            const active = value === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                aria-label={`Icon ${opt.label}`}
                aria-pressed={active}
                title={opt.label}
                onClick={() => {
                  setCustomInput("");
                  setMonoLetters("");
                  onChange(opt.key);
                }}
                className={`flex h-9 items-center justify-center rounded-md border transition-colors ${
                  active
                    ? "border-primary bg-primary/15 ring-2 ring-primary/40"
                    : "border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <RenderIconValue keyOrEmoji={opt.key} className="size-5" />
              </button>
            );
          })}
        </div>
      )}
      <div className="flex items-center gap-2 pt-0.5">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-background"
          title="Selected icon"
        >
          <RenderIconValue keyOrEmoji={value || "landmark"} className="size-5" />
        </span>
        <Input
          aria-label="Custom emoji or symbol"
          value={customInput}
          maxLength={4}
          onChange={(e) => {
            const v = e.target.value;
            setCustomInput(v);
            const encoded = encodeCustomInput(v);
            if (encoded) onChange(encoded);
          }}
          placeholder={t("customEmojiPlaceholder")}
          className="h-8 text-xs"
        />
      </div>
    </div>
  );
}
