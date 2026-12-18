import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, badgesTable, profilesTable } from "@workspace/db";
import { ensureTournamentAwards } from "../utils/awards";

const router: IRouter = Router();

router.get("/badges/share/:token", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      id: badgesTable.id,
      badgeType: badgesTable.badgeType,
      tournamentPeriod: badgesTable.tournamentPeriod,
      totalPoints: badgesTable.totalPoints,
      shareToken: badgesTable.shareToken,
      awardedAt: badgesTable.awardedAt,
      username: profilesTable.username,
      avatar: profilesTable.avatar,
    })
    .from(badgesTable)
    .innerJoin(profilesTable, eq(badgesTable.profileId, profilesTable.id))
    .where(and(
      eq(badgesTable.shareToken, req.params.token),
      eq(profilesTable.isTester, false),
    ));

  if (rows.length === 0) {
    res.status(404).json({ error: "Badge not found" });
    return;
  }

  const badge = rows[0];
  res.json({ ...badge, awardedAt: badge.awardedAt.toISOString() });
});

router.get("/badges/:profileId", async (req, res): Promise<void> => {
  const profileId = parseInt(req.params.profileId);
  if (isNaN(profileId)) {
    res.status(400).json({ error: "Invalid profileId" });
    return;
  }

  await ensureTournamentAwards();

  const badges = await db
    .select({
      id: badgesTable.id,
      profileId: badgesTable.profileId,
      badgeType: badgesTable.badgeType,
      tournamentPeriod: badgesTable.tournamentPeriod,
      totalPoints: badgesTable.totalPoints,
      shareToken: badgesTable.shareToken,
      awardedAt: badgesTable.awardedAt,
    })
    .from(badgesTable)
    .innerJoin(profilesTable, eq(badgesTable.profileId, profilesTable.id))
    .where(and(
      eq(badgesTable.profileId, profileId),
      eq(profilesTable.isTester, false),
    ))
    .orderBy(desc(badgesTable.awardedAt));

  res.json(
    badges.map((b) => ({ ...b, awardedAt: b.awardedAt.toISOString() })),
  );
});

export default router;
