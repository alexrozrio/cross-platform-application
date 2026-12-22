import { useCallback, useEffect, useState } from "react";
import {
  ACHIEVEMENT_DISPLAY_EVENT,
  getAchievementDisplayMode,
  setAchievementDisplayMode,
  type AchievementDisplayMode,
} from "@/lib/device-preferences";

export function useAchievementDisplayMode(profileId: number | null | undefined) {
  const [mode, setMode] = useState<AchievementDisplayMode>(() => getAchievementDisplayMode(profileId));

  useEffect(() => {
    const sync = () => setMode(getAchievementDisplayMode(profileId));
    sync();
    window.addEventListener(ACHIEVEMENT_DISPLAY_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(ACHIEVEMENT_DISPLAY_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [profileId]);

  const update = useCallback(
    (next: AchievementDisplayMode) => setAchievementDisplayMode(profileId, next),
    [profileId],
  );

  return [mode, update] as const;
}
