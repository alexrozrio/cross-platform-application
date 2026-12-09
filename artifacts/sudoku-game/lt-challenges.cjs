const fs = require("fs");
const path = "src/pages/challenges.tsx";
let s = fs.readFileSync(path, "utf8");
const orig = s;

function lt(text) {
  return text
    .replace(/BOX_PUSH_LEVELS/g, "LIQUID_TUBE_LEVELS")
    .replace(/BoxPushChallengeDetail/g, "LiquidTubeChallengeDetail")
    .replace(/BoxPushDifficulty/g, "LiquidTubeDifficulty")
    .replace(/boxPush/g, "liquidTube")
    .replace(/BoxPush/g, "LiquidTube")
    .replace(/box-push/g, "liquid-tube")
    .replace(/BOX_PUSH/g, "LIQUID_TUBE")
    .replace(/lime-/g, "cyan-")
    .replace(/\{level\.width\}×\{level\.height\} · \{level\.boxes\} boxes · same puzzle/g, "{level.colors} colors · {level.tubes} tubes · same puzzle")
    .replace(/\{LIQUID_TUBE_LEVELS\[level\]\.width\}×\{LIQUID_TUBE_LEVELS\[level\]\.height\} · \{LIQUID_TUBE_LEVELS\[level\]\.boxes\} boxes · same puzzle/g, "{LIQUID_TUBE_LEVELS[level].colors} colors · {LIQUID_TUBE_LEVELS[level].tubes} tubes · same puzzle");
}

function mustReplace(anchor, replacement) {
  if (!s.includes(anchor)) { console.error("MISSING ANCHOR:", anchor.slice(0, 80)); process.exitCode = 1; return; }
  s = s.replace(anchor, replacement);
}

function insertAfter(anchor, addition) {
  mustReplace(anchor, anchor + addition);
}

// 1. import
insertAfter('import { BOX_PUSH_LEVELS, type BoxPushDifficulty } from "@/lib/box-push";',
  '\nimport { LIQUID_TUBE_LEVELS, type LiquidTubeDifficulty } from "@/lib/liquid-tube";');

// 2. GameType union
mustReplace('"box-push" | "odd-images"', '"box-push" | "liquid-tube" | "odd-images"');

// 3. interface clone
{
  const start = s.indexOf("interface BoxPushChallengeDetail {");
  const end = s.indexOf("\n}\n", start) + 3;
  const block = s.slice(start, end);
  insertAfter(block, "\n" + lt(block));
}

// 4. card clone
{
  const start = s.indexOf("function BoxPushChallengeCard(");
  const end = s.indexOf("\n}\n\nfunction LightConnectChallengeCard", start) + 3;
  const block = s.slice(start, end);
  insertAfter(block, "\n" + lt(block));
}

// 5. initialData field
insertAfter("  boxPushDifficulty?: BoxPushDifficulty;",
  "\n  liquidTubeDifficulty?: LiquidTubeDifficulty;");

// 6-8. levels/default/state
insertAfter("  const boxPushLevels = (Object.keys(BOX_PUSH_LEVELS) as BoxPushDifficulty[]).filter((level) => gameMode === \"children\" ? BOX_PUSH_LEVELS[level].mode === \"baby\" : gameMode === \"adult\" ? BOX_PUSH_LEVELS[level].mode === \"adult\" : true);",
  "\n" + lt("  const boxPushLevels = (Object.keys(BOX_PUSH_LEVELS) as BoxPushDifficulty[]).filter((level) => gameMode === \"children\" ? BOX_PUSH_LEVELS[level].mode === \"baby\" : gameMode === \"adult\" ? BOX_PUSH_LEVELS[level].mode === \"adult\" : true);"));
insertAfter("  const defaultBoxPushDifficulty: BoxPushDifficulty = boxPushLevels[0] ?? \"easy\";",
  "\n" + lt("  const defaultBoxPushDifficulty: BoxPushDifficulty = boxPushLevels[0] ?? \"easy\";"));
insertAfter("  const [boxPushDifficulty, setBoxPushDifficulty] = useState<BoxPushDifficulty>(defaultBoxPushDifficulty);",
  "\n" + lt("  const [boxPushDifficulty, setBoxPushDifficulty] = useState<BoxPushDifficulty>(defaultBoxPushDifficulty);"));

// 9. initialData application
insertAfter("      if (initialData.boxPushDifficulty && boxPushLevels.includes(initialData.boxPushDifficulty)) setBoxPushDifficulty(initialData.boxPushDifficulty);",
  "\n" + lt("      if (initialData.boxPushDifficulty && boxPushLevels.includes(initialData.boxPushDifficulty)) setBoxPushDifficulty(initialData.boxPushDifficulty);"));

// 10. create mutation clone (insert before createMahjongMutation)
{
  const start = s.indexOf("  const createBoxPushMutation = useMutation({");
  const end = s.indexOf("  const createMahjongMutation", start);
  const block = s.slice(start, end);
  s = s.slice(0, end) + lt(block) + s.slice(end);
}

// 11. gameType branch clone
{
  const anchor = '    } else if (gameType === "box-push") {\n      const validDifficulty = boxPushLevels.includes(boxPushDifficulty) ? boxPushDifficulty : (boxPushLevels[0] ?? "easy");\n      createBoxPushMutation.mutate({ challengerId: myProfileId, challengedId: selected.id, difficulty: validDifficulty });\n    }';
  insertAfter(anchor, "\n" + lt(anchor.replace(/^    \} else/, "    } else")));
}

// 12. isPending chain
mustReplace("createBoxPushMutation.isPending || createMahjongMutation.isPending",
  "createBoxPushMutation.isPending || createLiquidTubeMutation.isPending || createMahjongMutation.isPending");

// 13. picker tuple
insertAfter('                      ["box-push", "Box Push"],',
  '\n                      ["liquid-tube", "Liquid Tube"],');

// 14. level select JSX clone
{
  const start = s.indexOf('              {gameType === "box-push" && (');
  const end = s.indexOf("              )}\n\n              {gameType === \"mahjong\"", start) + "              )}".length;
  const block = s.slice(start, end);
  s = s.slice(0, end) + "\n\n" + lt(block) + s.slice(end);
}

// 15. tab union
mustReplace('|| tab === "box-push" || tab === "odd-images"',
  '|| tab === "box-push" || tab === "liquid-tube" || tab === "odd-images"');

// 16. useQuery clone
{
  const anchor = `  const { data: boxPushChallenges, isLoading: boxPushLoading } = useQuery<BoxPushChallengeDetail[]>({
    queryKey: ["box-push-challenges", profileId],
    queryFn: () => customFetch<BoxPushChallengeDetail[]>(\`/api/box-push-challenges/for/\${profileId}\`),
    enabled: !!profileId,
    refetchInterval: 10000,
  });`;
  insertAfter(anchor, "\n\n" + lt(anchor));
}

// 17. respond mutation clone (insert before respondMahjongMutation)
{
  const start = s.indexOf("  const respondBoxPushMutation = useMutation({");
  const end = s.indexOf("  const respondMahjongMutation", start);
  const block = s.slice(start, end);
  s = s.slice(0, end) + lt(block) + s.slice(end);
}

// 18. handlers clone (insert before handleMahjongAccept)
{
  const start = s.indexOf("  const handleBoxPushAccept = useCallback(");
  const end = s.indexOf("  const handleMahjongAccept", start);
  const block = s.slice(start, end);
  s = s.slice(0, end) + lt(block) + s.slice(end);
}

// 19. filters clone
{
  const anchor = `  const boxPushPending = boxPushChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengedId === profileId) ?? [];
  const boxPushActive = boxPushChallenges?.filter((challenge) => challenge.status === "accepted") ?? [];
  const boxPushOutgoing = boxPushChallenges?.filter((challenge) => challenge.status === "pending" && challenge.challengerId === profileId) ?? [];
  const boxPushFinished = boxPushChallenges?.filter((challenge) => challenge.status === "completed" || challenge.status === "declined" || challenge.status === "expired") ?? [];`;
  insertAfter(anchor, "\n" + lt(anchor));
}

// 20. alert + totalAlert
insertAfter("  const boxPushAlert = boxPushPending.length + boxPushActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;",
  "\n" + lt("  const boxPushAlert = boxPushPending.length + boxPushActive.filter((challenge) => (challenge.challengerId === profileId ? challenge.challengerPoints : challenge.challengedPoints) == null).length;"));
mustReplace("aptitudeAlert + boxPushAlert + mahjongAlert", "aptitudeAlert + boxPushAlert + liquidTubeAlert + mahjongAlert");

// 21. recentItems
insertAfter('    ...(boxPushChallenges ?? []).map((challenge) => ({ game: "box-push" as const, createdAt: challenge.createdAt, challenge })),',
  '\n    ...(liquidTubeChallenges ?? []).map((challenge) => ({ game: "liquid-tube" as const, createdAt: challenge.createdAt, challenge })),');

// 22. render case
insertAfter('      case "box-push":\n        return <BoxPushChallengeCard key={`box-push-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleBoxPushAccept} onDecline={handleBoxPushDecline} onPlay={handleBoxPushPlay} onRematch={handleBoxPushRematch} isResponding={responding} />;',
  '\n      case "liquid-tube":\n        return <LiquidTubeChallengeCard key={`liquid-tube-${item.challenge.id}`} challenge={item.challenge} myProfileId={profileId} onAccept={handleLiquidTubeAccept} onDecline={handleLiquidTubeDecline} onPlay={handleLiquidTubePlay} onRematch={handleLiquidTubeRematch} isResponding={responding} />;');

// 23. loading chains
mustReplace("boxPushChallenges != null || mahjongChallenges != null",
  "boxPushChallenges != null || liquidTubeChallenges != null || mahjongChallenges != null");
mustReplace("aptitudeLoading || boxPushLoading || mahjongLoading",
  "aptitudeLoading || boxPushLoading || liquidTubeLoading || mahjongLoading");
mustReplace('activeTab === "box-push" ? boxPushLoading : activeTab === "mahjong"',
  'activeTab === "box-push" ? boxPushLoading : activeTab === "liquid-tube" ? liquidTubeLoading : activeTab === "mahjong"');

// 24. alert list
insertAfter('              ["box-push", "Box Push", boxPushAlert],',
  '\n              ["liquid-tube", "Liquid Tube", liquidTubeAlert],');

// 25. tab content branch clone (insert before activeTab === "mahjong")
{
  const start = s.indexOf('      ) : activeTab === "box-push" ? (');
  const end = s.indexOf('      ) : activeTab === "mahjong" ? (', start);
  const block = s.slice(start, end);
  const clone = lt(block);
  s = s.slice(0, end) + clone.replace('activeTab === "box-push"', 'activeTab === "liquid-tube"') + s.slice(end);
}

fs.writeFileSync(path, s);
console.log("done, delta:", s.length - orig.length);
