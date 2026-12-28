import { Router, type IRouter } from "express";
import {
  getFestiveEvent,
  festivePhase,
  festivePeriod,
  fetchFestiveLeaderboard,
  maybeAwardFestiveBadges,
  type FestiveEvent,
} from "../utils/festive-event";

const router: IRouter = Router();

function publicEvent(event: FestiveEvent) {
  return {
    name: event.name,
    startDate: event.startIso,
    endDate: event.endIso,
    gems: event.gems,
    frameImageUrl: event.frameImageUrl,
    backgroundImageUrl: event.backgroundImageUrl,
  };
}

// Public: current festive event status. The leaderboard UI polls this to know
// whether to show the event tab and when it ends.
router.get("/festive/status", async (_req, res): Promise<void> => {
  const event = await getFestiveEvent();
  const phase = festivePhase(event);
  res.json({
    configured: event !== null,
    phase,
    event: event ? publicEvent(event) : null,
    serverTime: new Date().toISOString(),
  });
});

// Public: festive leaderboard entries for the configured event window.
router.get("/festive/leaderboard", async (_req, res): Promise<void> => {
  const event = await getFestiveEvent();
  const phase = festivePhase(event);

  if (!event || phase === "disabled" || phase === "upcoming") {
    res.json({ phase, event: event ? publicEvent(event) : null, entries: [] });
    return;
  }

  // If the event just ended, make sure prizes are awarded before serving.
  if (phase === "ended") {
    await maybeAwardFestiveBadges().catch(() => {});
  }

  const entries = await fetchFestiveLeaderboard(event);
  res.json({
    phase,
    event: publicEvent(event),
    period: festivePeriod(event),
    periodLabel: `${event.name} · ${new Date(event.startIso).toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${new Date(event.endIso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`,
    endsAt: event.endIso,
    entries,
  });
});

export default router;
