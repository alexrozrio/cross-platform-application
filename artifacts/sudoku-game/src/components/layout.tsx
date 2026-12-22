import React from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useGetProfile } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { signOut, startGoogleSignIn } from "@/lib/native-auth";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Trophy, User, Home, Palette, LogIn, LogOut, Gem, Swords } from "lucide-react";
import { useFontTheme } from "@/hooks/use-font-theme";
import { useFontSize } from "@/hooks/use-font-size";
import { useChallengeNotifications, usePendingChallengeCount } from "@/hooks/use-challenge-notifications";
import { useLevelUpWatcher } from "@/hooks/use-level-up";
import { useAchievementNotifier } from "@/hooks/use-achievement-notifier";
import { useBadgeNotifier } from "@/hooks/use-badge-notifier";
import { AchievementUnlockModal } from "@/components/achievement-unlock-modal";
import { AchievementInlineContext } from "@/components/achievement-inline-context";
import { useAchievementDisplayMode } from "@/hooks/use-achievement-display";
import { TournamentWinModal } from "@/components/tournament-win-modal";
import { EventModal } from "@/components/event-modal";
import { GameResultVisibilityContext } from "@/components/game-result-visibility-context";
import { GameNavRail } from "@/components/game-nav-rail";
import { useThemeBg } from "@/hooks/use-theme-bg";
import { CONSENT_OPEN_EVENT } from "@/lib/consent";
import { buildLegalHref } from "@/lib/legal-navigation";
import { CachedAvatar } from "@/components/cached-avatar";
import { toast } from "sonner";

export function applyAppTheme(theme: string) {
  document.documentElement.setAttribute("data-theme", theme);
  if (theme === "dark" || theme === "midnight") {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}


function NotifBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1 leading-none shadow-sm">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const search = useSearch();
  // Game routes keep the header/nav chrome visible, just shrunk down, so
  // there's still room to reach Home/Leaderboard/etc. while playing. The
  // extra vertical space needed for the board comes from letting the
  // mobile browser's own address bar collapse (see Game's scroll-nudge).
  const isGameRoute = location.startsWith("/game/");
  const canonicalGameQuery = location.includes("?")
    ? new URLSearchParams(location.split("?")[1]).get("gameId")
    : null;
  const isCanonicalSudokuGame = location.startsWith("/sudoku/") && canonicalGameQuery !== null;
  const isJigsawPage = location === "/jigsaw" || location.startsWith("/jigsaw?");
  const jigsawParams = isJigsawPage && location.includes("?")
    ? new URLSearchParams(location.split("?")[1])
    : new URLSearchParams();
  const isJigsawGamePage = isJigsawPage && (jigsawParams.has("play") || jigsawParams.has("gameId"));
  const isWordSearchGamePage = location.startsWith("/word-search") && new URLSearchParams(location.split("?")[1] ?? "").has("play");
  const isMinesweeperGamePage = location.startsWith("/minesweeper") && new URLSearchParams(location.split("?")[1] ?? "").has("play");
  const isSlidePuzzleGamePage = location.startsWith("/slide-puzzle") && new URLSearchParams(location.split("?")[1] ?? "").has("play");
  const isOddImagesGamePage = location.startsWith("/odd-images") && new URLSearchParams(location.split("?")[1] ?? "").has("play");
  const isMemoryOrderGamePage = location.startsWith("/memory-order") && new URLSearchParams(location.split("?")[1] ?? "").has("play");
  const isMahjongGamePage = location.startsWith("/mahjong") && new URLSearchParams(location.split("?")[1] ?? "").has("play");
  const isGameSetupRoute =
    ["/sudoku", "/memory", "/word-search", "/minesweeper", "/slide-puzzle", "/odd-images", "/memory-order", "/mahjong", "/jigsaw", "/rubiks"].some(
      (path) => location === path || location.startsWith(`${path}?`) || location.startsWith(`${path}/`),
    ) || location === "/quiz" || location.startsWith("/quiz/");
  const isGamePage = isGameRoute || isCanonicalSudokuGame || isJigsawGamePage || isWordSearchGamePage || isMinesweeperGamePage || isSlidePuzzleGamePage || isOddImagesGamePage || isMemoryOrderGamePage || isMahjongGamePage || isGameSetupRoute;
  const isPublicPlayerPage =
    location.startsWith("/player/") || location.startsWith("/players/");
  const isOfflineGame =
    location.startsWith("/game/0") ||
    (isCanonicalSudokuGame && canonicalGameQuery === "0");
  // Left game-category rail uses the empty space beside content on laptop
  // screens. Hidden only on the portal home, which already lists every
  // game by category.
  const showGameNav = location !== "/";
  const { profileId, isSignedIn, replitUser } = useAuth();
  const { data: profile } = useGetProfile(profileId as number);
  const pendingCount = usePendingChallengeCount(profileId);
  const [isGameResultVisible, setGameResultVisible] = React.useState(false);

  // Track the active colour theme; updated immediately on selection (before profile refetch)
  const [activeBgTheme, setActiveBgTheme] = React.useState(profile?.theme ?? 'light');
  React.useEffect(() => {
    if (profile?.theme) setActiveBgTheme(profile.theme);
  }, [profile?.theme]);
  React.useEffect(() => {
    const handler = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      if (id) setActiveBgTheme(id);
    };
    window.addEventListener('brain-games-theme-selected', handler);
    return () => window.removeEventListener('brain-games-theme-selected', handler);
  }, []);

  const { effectiveBg } = useThemeBg(activeBgTheme);

  useFontTheme();
  useFontSize();
  useChallengeNotifications(profileId);
  useLevelUpWatcher(profileId);
  const { pendingBadges, dismissBadge } = useBadgeNotifier(profileId);
  const { newlyUnlocked, dismiss } = useAchievementNotifier(profileId);
  const [achievementDisplayMode] = useAchievementDisplayMode(profileId);

  React.useEffect(() => {
    applyAppTheme(profile?.theme ?? "light");
  }, [profile?.theme]);

  // Wouter keeps the window scroll position across navigations, so a page
  // opened from a scrolled portal would load mid-page. Reset to top on every
  // route change — pathname AND query, since most games start via ?play= /
  // ?start= params on the same path. Hash links (/guides/#...) are skipped so
  // the browser's native anchor scroll still works.
  React.useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0);
  }, [location, search]);

  const navItems = [
    { href: "/", label: "Home", shortLabel: "Home", icon: Home, badge: 0, tooltip: "Play Brain Games — earn XP and climb the ranks",
      iconCls: "text-sky-400", activeIconCls: "text-sky-600 dark:text-sky-400", activeBgCls: "bg-sky-100 dark:bg-sky-900/40" },
    { href: "/leaderboard", label: "Leaderboard", shortLabel: "Ranks", icon: Trophy, badge: 0, tooltip: "See the top players — complete games to rise up the rankings",
      iconCls: "text-amber-400", activeIconCls: "text-amber-600 dark:text-amber-400", activeBgCls: "bg-amber-100 dark:bg-amber-900/40" },
    { href: "/challenges", label: "Challenges", shortLabel: "Duels", icon: Swords, badge: pendingCount, tooltip: "Challenge others to a duel — win for 10 💎 gems; ties award 2 💎 each",
      iconCls: "text-rose-400", activeIconCls: "text-rose-600 dark:text-rose-400", activeBgCls: "bg-rose-100 dark:bg-rose-900/40" },
    { href: "/themes/", label: "Themes", shortLabel: "Themes", icon: Palette, badge: 0, tooltip: "Unlock new board themes and fonts with your gems",
      iconCls: "text-violet-400", activeIconCls: "text-violet-600 dark:text-violet-400", activeBgCls: "bg-violet-100 dark:bg-violet-900/40" },
    { href: "/profile", label: isSignedIn ? (profile?.username || replitUser?.firstName || "Account") : "Profile", shortLabel: isSignedIn ? "Account" : "Profile", icon: User, badge: 0, tooltip: "Your profile, XP rank, badges, and game settings",
      iconCls: "text-emerald-400", activeIconCls: "text-emerald-600 dark:text-emerald-400", activeBgCls: "bg-emerald-100 dark:bg-emerald-900/40" },
  ];

  const isActive = (href: string) =>
    href === "/" ? location === "/" : location.startsWith(href);

  const handleSignInOut = () => {
    const action = isSignedIn ? signOut() : startGoogleSignIn();
    void action.catch((error: unknown) => {
      toast.error(
        error instanceof Error ? error.message : "Could not complete sign-in.",
      );
    });
  };

  return (
    <div className="flex flex-col text-foreground transition-colors duration-200" style={{ minHeight: "100dvh", backgroundColor: effectiveBg ? 'transparent' : 'var(--background)' }}>
      {/* Theme background image layers — fixed behind all content */}
      {effectiveBg && (
        <>
          <div
            aria-hidden
            className="fixed inset-0 bg-cover bg-center bg-no-repeat"
            style={{ zIndex: -2, backgroundImage: `url(${effectiveBg})` }}
          />
          {/* Colour wash — 88% opacity keeps the theme image subtle in the background */}
          <div
            aria-hidden
            className="fixed inset-0"
            style={{ zIndex: -1, background: 'var(--background)', opacity: 0.88 }}
          />
        </>
      )}
      <TournamentWinModal badges={pendingBadges} onDismiss={dismissBadge} nonBlocking={isGameResultVisible} />
      {achievementDisplayMode === "modal" && (
        <AchievementUnlockModal achievements={newlyUnlocked} onDismiss={dismiss} profileId={profileId} />
      )}
      <EventModal nonBlocking={isGameResultVisible} />
      <header className={[
        "app-header border-b bg-card flex items-center justify-between sticky top-0 z-50 isolate shadow-sm",
        isGamePage ? "app-header-game px-3 md:px-6" : "app-header-standard px-6",
      ].join(" ")}>
        <Link href="/" className="flex min-w-0 items-center gap-2">
          <img
            src="/brain-games-logo.webp"
            alt="Play Brain Games . Online"
            className={[
              "app-header-logo shrink-0",
              isGamePage ? "app-header-logo-game" : "",
            ].join(" ")}
          />
          <span className={[
            "app-header-brand min-w-0 truncate font-serif font-bold tracking-tight text-primary",
            isGamePage ? "app-header-brand-game" : "",
          ].join(" ")}>
            Play Brain Games . Online
          </span>
        </Link>

        {/* Gems badge + offline status */}
        {(profileId && profile?.gems !== undefined) || isOfflineGame ? (
          <div className="ml-2 mr-auto flex shrink-0 items-center gap-2">
            {profileId && profile?.gems !== undefined && (
              <div className={[
                "app-header-gems flex items-center font-semibold text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/40 rounded-full border border-cyan-200 dark:border-cyan-800",
                isGamePage ? "app-header-gems-game" : "",
              ].join(" ")}>
                <Gem className="app-header-gem-icon" />
                <span>{profile.gems.toLocaleString()}</span>
              </div>
            )}
            {isOfflineGame && (
              <span className="app-header-offline font-semibold text-amber-700 dark:text-amber-300">
                Offline
              </span>
            )}
          </div>
        ) : null}

        <div className="app-header-nav hidden md:flex items-center gap-1">
          <TooltipProvider delayDuration={400}>
            <nav className="flex items-center gap-1">
              {navItems.map((item) => (
                <Tooltip key={item.href}>
                  <TooltipTrigger asChild>
                    <Link href={item.href}>
                      <Button
                        variant={isActive(item.href) ? "secondary" : "ghost"}
                        size="sm"
                        className="gap-2 relative"
                      >
                        <span className="relative inline-flex">
                          {isSignedIn && item.href === "/profile" && replitUser?.profileImageUrl ? (
                            <CachedAvatar src={replitUser.profileImageUrl} className="h-4 w-4 rounded-full object-cover" />
                          ) : (
                            <item.icon className={`h-4 w-4 ${isActive(item.href) ? item.activeIconCls : item.iconCls}`} />
                          )}
                          <NotifBadge count={item.badge} />
                        </span>
                        {item.label}
                        {item.badge > 0 && (
                          <span className="sr-only">{item.badge} pending</span>
                        )}
                      </Button>
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    {item.tooltip}
                  </TooltipContent>
                </Tooltip>
              ))}
            </nav>

            {!isPublicPlayerPage && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={isSignedIn ? "ghost" : "outline"}
                    size="sm"
                    className="gap-2 ml-1"
                    onClick={handleSignInOut}
                  >
                    {isSignedIn
                      ? <LogOut className="h-4 w-4 text-slate-400" />
                      : <LogIn className="h-4 w-4 text-teal-500" />}
                    <span className={isSignedIn ? "text-muted-foreground" : "text-teal-600 dark:text-teal-400"}>
                      {isSignedIn ? "Sign out" : "Sign in"}
                    </span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  {isSignedIn ? "Sign out of your account" : "Sign in to save progress and earn rewards"}
                </TooltipContent>
              </Tooltip>
            )}
          </TooltipProvider>
        </div>
      </header>

      <div className="flex flex-1 w-full min-w-0">
        {showGameNav && <GameNavRail />}
        <main
          className={[
            "flex-1 w-full min-w-0 mx-auto flex flex-col",
            isJigsawGamePage
              ? "max-w-7xl"
              : isJigsawPage
                ? "max-w-6xl"
                : location === "/"
                  ? "max-w-4xl"
                  : "max-w-4xl lg:max-w-6xl",
            isGamePage
              ? "px-2 py-2 sm:px-4 md:px-8 md:pt-2 md:pb-8"
              : "px-2 pt-2 pb-4 sm:px-4 md:px-8 md:pt-2 md:pb-8",
          ].join(" ")}
          style={{ paddingBottom: "calc(5rem + max(env(safe-area-inset-bottom, 0px), var(--native-safe-area-inset-bottom, 0px)))" }}
        >
          <GameResultVisibilityContext.Provider value={setGameResultVisible}>
            <AchievementInlineContext.Provider
              value={achievementDisplayMode === "inline" ? { items: newlyUnlocked, dismiss } : null}
            >
              {children}
            </AchievementInlineContext.Provider>
          </GameResultVisibilityContext.Provider>
        </main>
      </div>

      <footer className="w-full border-t bg-card/90 px-4 py-4 backdrop-blur-sm pb-[calc(5rem+env(safe-area-inset-bottom,0px))] md:pb-4">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-2 text-center">
          <nav aria-label="Site information" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs">
            <Link href={buildLegalHref("/about", location)} className="text-muted-foreground transition-colors hover:text-foreground">
              About
            </Link>
            <span aria-hidden="true" className="text-border">·</span>
            <Link href="/guides/" className="text-muted-foreground transition-colors hover:text-foreground">
              Guides
            </Link>
            <span aria-hidden="true" className="text-border">·</span>
            <Link href="/articles/" className="text-muted-foreground transition-colors hover:text-foreground">
              Articles
            </Link>
            <span aria-hidden="true" className="text-border">·</span>
            <Link href={buildLegalHref("/privacy", location)} className="text-muted-foreground transition-colors hover:text-foreground">
              Privacy Policy
            </Link>
            <span aria-hidden="true" className="text-border">·</span>
            <Link href={buildLegalHref("/terms", location)} className="text-muted-foreground transition-colors hover:text-foreground">
              Terms
            </Link>
            <span aria-hidden="true" className="text-border">·</span>
            <Link href={buildLegalHref("/contact", location)} className="text-muted-foreground transition-colors hover:text-foreground">
              Contact
            </Link>
            <span aria-hidden="true" className="text-border">·</span>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Privacy choices
            </button>
          </nav>
          <p className="text-[11px] text-muted-foreground/60">
            © {new Date().getFullYear()} Play Brain Games . Online. All rights reserved.
          </p>
        </div>
      </footer>

      <nav className="mobile-bottom-nav md:hidden border-t bg-card pt-2 px-2 flex items-center justify-around fixed bottom-0 left-0 right-0 z-50 isolate shadow-[0_-2px_8px_rgba(0,0,0,0.08)]">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            title={item.tooltip}
            onClick={() => window.requestAnimationFrame(() => window.scrollTo(0, 0))}
            className="flex flex-col items-center gap-0.5 text-xs min-w-[48px] py-1"
          >
            <div className={`relative p-1.5 rounded-xl transition-colors ${isActive(item.href) ? `${item.activeBgCls} ${item.activeIconCls}` : item.iconCls}`}>
              {isSignedIn && item.href === "/profile" && replitUser?.profileImageUrl ? (
                <CachedAvatar src={replitUser.profileImageUrl} className="h-5 w-5 rounded-full object-cover" />
              ) : (
                <item.icon className="h-5 w-5" />
              )}
              <NotifBadge count={item.badge} />
            </div>
            <span className={`text-[10px] transition-colors ${isActive(item.href) ? `font-semibold ${item.activeIconCls}` : item.iconCls}`}>
              {item.shortLabel}
            </span>
          </Link>
        ))}
        {!isPublicPlayerPage && (
          <button
            className="flex flex-col items-center gap-0.5 text-xs min-w-[48px] py-1"
            onClick={handleSignInOut}
          >
            <div className="p-1.5 rounded-xl text-muted-foreground">
              {isSignedIn ? <LogOut className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
            </div>
            <span className="text-[10px] text-muted-foreground">
              {isSignedIn ? "Sign out" : "Sign in"}
            </span>
          </button>
        )}
      </nav>
    </div>
  );
}
