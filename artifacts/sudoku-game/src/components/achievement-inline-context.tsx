import { createContext, useContext } from "react";
import type { AchievementMeta } from "@/lib/achievement-utils";

export interface AchievementInlineValue {
  items: AchievementMeta[];
  dismiss: () => void;
}

export const AchievementInlineContext = createContext<AchievementInlineValue | null>(null);

export function useAchievementInline() {
  return useContext(AchievementInlineContext);
}
