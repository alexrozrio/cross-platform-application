import {
  GiMedal,
  GiTrophy,
  GiLaurelCrown,
  GiImperialCrown,
} from "react-icons/gi";
import type { IconType } from "react-icons";

export type LevelTier = "easy" | "medium" | "hard" | "expert";

/** Uniform tier icons used on every game's level-select buttons. */
export const LEVEL_TIER_ICONS: Record<LevelTier, IconType> = {
  easy: GiMedal,
  medium: GiTrophy,
  hard: GiLaurelCrown,
  expert: GiImperialCrown,
};

const TIER_EMOJI: Record<LevelTier, string> = {
  easy: "🥉",
  medium: "🥈",
  hard: "🥇",
  expert: "👑",
};

const TIER_BY_LABEL: Record<string, LevelTier> = {
  easy: "easy",
  medium: "medium",
  hard: "hard",
  expert: "expert",
};

/** All games display the canonical labels Easy / Medium / Hard / Expert. */
export function levelTierForLabel(label: string | null | undefined): LevelTier {
  return TIER_BY_LABEL[(label ?? "").trim().toLowerCase()] ?? "easy";
}

export function levelTierEmoji(tier: LevelTier): string {
  return TIER_EMOJI[tier];
}

type LevelTierIconProps = {
  /** Canonical level label (e.g. "Easy") — used when `tier` is omitted. */
  label?: string | null;
  /** Explicit tier — wins over `label`. */
  tier?: LevelTier;
  className?: string;
};

export function LevelTierIcon({ label, tier, className }: LevelTierIconProps) {
  const Icon = LEVEL_TIER_ICONS[tier ?? levelTierForLabel(label)];
  return <Icon className={className ?? "h-5 w-5"} />;
}
