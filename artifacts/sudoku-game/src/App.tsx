import React, { Suspense, lazy } from "react";
import { Switch, Route, Router as WouterRouter, useLocation, useSearch } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as CapacitorApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { useLoginReward } from "@/hooks/use-login-reward";
import { LoginRewardModal } from "@/components/login-reward-modal";
import { canShowRewardedAds, showAdToDoubleLoginReward } from "@/lib/rewarded-ads";
import { useAdsConfiguration } from "@/lib/ad-configuration";
import { Layout } from "@/components/layout";
import { GameLandingGuide } from "@/components/game-landing-guide";
import { PageLoader } from "@/components/page-loader";
import { ErrorBoundary } from "@/components/error-boundary";
import { ConsentManager } from "@/components/consent-manager";
import { AndroidAppUpdatePrompt } from "@/components/android-app-update-prompt";
import { SignInPromptModal } from "@/components/sign-in-prompt-modal";
import { modeFromQuery } from "@/lib/sudoku-routes";
import { shouldNoindexPath } from "@/lib/seo-indexing";
import { GAME_BOOKMARK_GAMES, QUIZ_BOOKMARK_LEVELS, bookmarkUrlFor } from "@/lib/game-bookmarks";
import {
  appOpenPathFromUrl,
  appPathFromAppUrl,
  nativeSchemeUrlForPath,
  nativeAuthCallbackFromAppUrl,
  PUBLIC_SITE_ORIGIN,
  PLAY_STORE_URL,
} from "@/lib/app-links";
import { maybeRequestStoreReview } from "@/lib/review-prompt";
import {
  cancelNativeGoogleSignIn,
  completeNativeGoogleSignIn,
} from "@/lib/native-auth";
import { toast } from "sonner";

// Pages — lazy-loaded so each route only ships the JS it needs, instead of
// one large bundle that has to load before the app becomes interactive.
const Portal = lazy(() => import("@/pages/portal"));
const SudokuHome = lazy(() => import("@/pages/sudoku"));
const Guides = lazy(() => import("@/pages/guides"));
const Articles = lazy(() => import("@/pages/articles"));
const ArticlePage = lazy(() => import("@/pages/article"));
const Contact = lazy(() => import("@/pages/contact"));
const Game = lazy(() => import("@/pages/sudoku-game"));
function ArticleRoute({ params }: { params: { slug: string } }) {
  return <ArticlePage slug={params.slug} />;
}
function SudokuBookmarkRoute({ params }: { params: { grid: string; difficulty: string } }) {
  const search = useSearch();
  const urlParams = new URLSearchParams(search);
  const gameIdParam = urlParams.get("gameId");
  const gameId = gameIdParam !== null ? Number(gameIdParam) : NaN;

  if (Number.isInteger(gameId) && gameId >= 0) {
    return <Game key={`${params.grid}:${params.difficulty}:${search}`} id={String(gameId)} />;
  }
  return (
    <SudokuHome
      gridSlug={params.grid}
      difficultySlug={params.difficulty}
      modeSlug={modeFromQuery(urlParams.get("mode")) ?? undefined}
      autoStartFromBookmark
    />
  );
}
const Profile = lazy(() => import("@/pages/profile"));
const Leaderboard = lazy(() => import("@/pages/leaderboard"));
function StatsRedirect() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  React.useEffect(() => {
    setLocation(`/profile${search ? `?${search}` : ""}`);
  }, [search, setLocation]);
  return null;
}

// /<game>/<level> bookmarks redirect into the query-param auto-start flow
// each game page already implements (?start=1&difficulty=…, ?level=…,
// ?gridSize=…, ?puzzle=…). Invalid level slugs land on the game page.
function GameBookmarkRedirect({ game, level }: { game: string; level: string }) {
  const [, setLocation] = useLocation();
  const target = bookmarkUrlFor(game, level);
  React.useEffect(() => {
    setLocation(target);
  }, [target, setLocation]);
  return <PageLoader />;
}

function QuizLevelBookmarkRoute({ params }: { params: { subject: string; level: string } }) {
  const [, setLocation] = useLocation();
  const level = QUIZ_BOOKMARK_LEVELS[params.level.toLowerCase()];
  React.useEffect(() => {
    setLocation(level ? `/quiz/${params.subject}?start=1&level=${level}` : `/quiz/${params.subject}`);
  }, [level, params.subject, setLocation]);
  return <PageLoader />;
}

function SudokuGameRoute({ params }: { params: { id: string } }) {
  const [location] = useLocation();
  const query = location.split("?")[1] ?? "";

  // Offline games reuse id 0. Include the query string in the React key so
  // "Play again", difficulty changes, and result-screen grid changes remount
  // the game instead of leaving the completed board mounted.
  return <Game key={`${params.id}:${query}`} id={params.id} />;
}

const Themes = lazy(() => import("@/pages/themes"));
const BadgeSharePage = lazy(() => import("@/pages/badge-share"));
const DailyChallenge = lazy(() => import("@/pages/sudoku-challenge"));
const DailyChallengesPage = lazy(() => import("@/pages/daily-challenges"));
const Admin = lazy(() => import("@/pages/admin"));
const Challenges = lazy(() => import("@/pages/challenges"));
const About = lazy(() => import("@/pages/about"));
const PrivacyPolicy = lazy(() => import("@/pages/privacy-policy"));
const AccountDeletion = lazy(() => import("@/pages/account-deletion"));
const TermsOfService = lazy(() => import("@/pages/terms-of-service"));
const MemoryMatch = lazy(() => import("@/pages/memory"));
const WordSearch = lazy(() => import("@/pages/word-search"));
const WordSearchDailyChallengePage = lazy(() => import("@/pages/word-search-challenge"));
const Minesweeper = lazy(() => import("@/pages/minesweeper"));
const MinesweeperDailyChallengePage = lazy(() => import("@/pages/minesweeper-challenge"));
const SlidePuzzle = lazy(() => import("@/pages/slide-puzzle"));
const SlidePuzzleDailyChallengePage = lazy(() => import("@/pages/slide-puzzle-challenge"));
const Game2048 = lazy(() => import("@/pages/game-2048"));
const Game2048DailyChallengePage = lazy(() => import("@/pages/game-2048-challenge"));
const JumbleWords = lazy(() => import("@/pages/jumble"));
const JumbleDailyChallengePage = lazy(() => import("@/pages/jumble-challenge"));
const SnakeGame = lazy(() => import("@/pages/snake"));
const SnakeDailyChallengePage = lazy(() => import("@/pages/snake-challenge"));
const BallRollGame = lazy(() => import("@/pages/ball-roll"));
const BallRollDailyChallengePage = lazy(() => import("@/pages/ball-roll-challenge"));
const MazeGame = lazy(() => import("@/pages/maze"));
const MazeDailyChallengePage = lazy(() => import("@/pages/maze-challenge"));
const PipeConnectGame = lazy(() => import("@/pages/pipe-connect"));
const PipeConnectDailyChallengePage = lazy(() => import("@/pages/pipe-connect-challenge"));
const MathsOperatorGame = lazy(() => import("@/pages/maths-operator"));
const MathsOperatorDailyChallengePage = lazy(() => import("@/pages/maths-operator-challenge"));
const AptitudeGame = lazy(() => import("@/pages/aptitude"));
const AptitudeDailyChallengePage = lazy(() => import("@/pages/aptitude-challenge"));
const BoxPushGame = lazy(() => import("@/pages/box-push"));
const BoxPushDailyChallengePage = lazy(() => import("@/pages/box-push-challenge"));
const LiquidTubeGame = lazy(() => import("@/pages/liquid-tube"));
const LiquidTubeDailyChallengePage = lazy(() => import("@/pages/liquid-tube-challenge"));
const BallSortGame = lazy(() => import("@/pages/ball-sort"));
const BallSortDailyChallengePage = lazy(() => import("@/pages/ball-sort-challenge"));
const NumberSumsGame = lazy(() => import("@/pages/number-sums"));
const NumberSumsDailyChallengePage = lazy(() => import("@/pages/number-sums-challenge"));
const NonogramGame = lazy(() => import("@/pages/nonogram"));
const NonogramDailyChallengePage = lazy(() => import("@/pages/nonogram-challenge"));
const FindNumberGame = lazy(() => import("@/pages/find-number"));
const FindNumberDailyChallengePage = lazy(() => import("@/pages/find-number-challenge"));
const SolitaireGame = lazy(() => import("@/pages/solitaire"));
const SolitaireDailyChallengePage = lazy(() => import("@/pages/solitaire-challenge"));
const SpiderGame = lazy(() => import("@/pages/spider"));
const SpiderDailyChallengePage = lazy(() => import("@/pages/spider-challenge"));
const FreecellGame = lazy(() => import("@/pages/freecell"));
const FreecellDailyChallengePage = lazy(() => import("@/pages/freecell-challenge"));
const PyramidGame = lazy(() => import("@/pages/pyramid"));
const PyramidDailyChallengePage = lazy(() => import("@/pages/pyramid-challenge"));
const TripeaksGame = lazy(() => import("@/pages/tripeaks"));
const TripeaksDailyChallengePage = lazy(() => import("@/pages/tripeaks-challenge"));
const CrescentGame = lazy(() => import("@/pages/crescent"));
const CrescentDailyChallengePage = lazy(() => import("@/pages/crescent-challenge"));
const ColorLoopsGame = lazy(() => import("@/pages/color-loops"));
const ColorLoopsDailyChallengePage = lazy(() => import("@/pages/color-loops-challenge"));
const ColorFillGame = lazy(() => import("@/pages/color-fill"));
const ColorFillDailyChallengePage = lazy(() => import("@/pages/color-fill-challenge"));
const ColorBallsGame = lazy(() => import("@/pages/color-balls"));
const ColorBallsDailyChallengePage = lazy(() => import("@/pages/color-balls-challenge"));
const TensGame = lazy(() => import("@/pages/tens"));
const TensDailyChallengePage = lazy(() => import("@/pages/tens-challenge"));
const CrosswordGame = lazy(() => import("@/pages/crossword"));
const CrosswordDailyChallengePage = lazy(() => import("@/pages/crossword-challenge"));
const NumberSearchGame = lazy(() => import("@/pages/number-search"));
const NumberSearchDailyChallengePage = lazy(() => import("@/pages/number-search-challenge"));
const NumberPathGame = lazy(() => import("@/pages/number-path"));
const NumberPathDailyChallengePage = lazy(() => import("@/pages/number-path-challenge"));
const ColorConnectGame = lazy(() => import("@/pages/color-connect"));
const ColorConnectDailyChallengePage = lazy(() => import("@/pages/color-connect-challenge"));
const MastermindGame = lazy(() => import("@/pages/mastermind"));
const MastermindDailyChallengePage = lazy(() => import("@/pages/mastermind-challenge"));
const TypingRushGame = lazy(() => import("@/pages/typing-rush"));
const TypingRushDailyChallengePage = lazy(() => import("@/pages/typing-rush-challenge"));
const ShikakuGame = lazy(() => import("@/pages/shikaku"));
const ShikakuDailyChallengePage = lazy(() => import("@/pages/shikaku-challenge"));
const RingSortGame = lazy(() => import("@/pages/ring-sort"));
const RingSortDailyChallengePage = lazy(() => import("@/pages/ring-sort-challenge"));
const BoltSortGame = lazy(() => import("@/pages/bolt-sort"));
const BoltSortDailyChallengePage = lazy(() => import("@/pages/bolt-sort-challenge"));
const TrafficJamGame = lazy(() => import("@/pages/traffic-jam"));
const TrafficJamDailyChallengePage = lazy(() => import("@/pages/traffic-jam-challenge"));
const ParkingLotGame = lazy(() => import("@/pages/parking-lot"));
const ParkingLotDailyChallengePage = lazy(() => import("@/pages/parking-lot-challenge"));
const AnimalEscapeGame = lazy(() => import("@/pages/animal-escape"));
const AnimalEscapeDailyChallengePage = lazy(() => import("@/pages/animal-escape-challenge"));
const LightConnectGame = lazy(() => import("@/pages/light-connect"));
const LightConnectDailyChallengePage = lazy(() => import("@/pages/light-connect-challenge"));
const QuizPage = lazy(() => import("@/pages/quiz"));
const QuizDailyChallengePage = lazy(() => import("@/pages/quiz-challenge"));
function MemoryBookmarkRoute({ params }: { params: { difficulty: string } }) {
  return <MemoryMatch difficultySlug={params.difficulty} />;
}
function QuizDailyChallengeRoute({ params }: { params: { subject: string } }) {
  return <QuizDailyChallengePage subject={params.subject} />;
}
const MemoryChallengePage = lazy(() => import("@/pages/memory-challenge"));
const JigsawPage = lazy(() => import("@/pages/jigsaw"));
const JigsawDailyChallengePage = lazy(() => import("@/pages/jigsaw-challenge"));
const JigsawChallengesPage = lazy(() => import("@/pages/jigsaw-challenges"));
const JigsawInvitePage = lazy(() => import("@/pages/jigsaw-invite"));
const RubiksPage = lazy(() => import("@/pages/rubiks"));
const OddImagesPage = lazy(() => import("@/pages/odd-images"));
const OddImagesDailyChallengePage = lazy(() => import("@/pages/odd-images-challenge"));
const MemoryOrderPage = lazy(() => import("@/pages/memory-order"));
const MemoryOrderDailyChallengePage = lazy(() => import("@/pages/memory-order-challenge"));
const MahjongPage = lazy(() => import("@/pages/mahjong"));
const MahjongDailyChallengePage = lazy(() => import("@/pages/mahjong-challenge"));
function JigsawInviteRoute({ params }: { params: { token: string } }) {
  return <JigsawInvitePage token={params.token} />;
}
const PublicProfilePage = lazy(() => import("@/pages/public-profile"));
const ChallengeInvitePage = lazy(() => import("@/pages/challenge-invite"));
const NotFound = lazy(() => import("@/pages/not-found"));

function OpenAppRoute() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const destination =
    appOpenPathFromUrl(`${PUBLIC_SITE_ORIGIN}/open${search ? `?${search}` : ""}`) ?? "/";

  React.useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      setLocation(destination);
      return;
    }

    // Custom-scheme handoff covers installs where HTTPS App Links / Universal
    // Links are not verified by the OS yet. When the app opens, this page is
    // hidden and the fallback timer is skipped; otherwise the user continues
    // on the web (iOS/desktop) or is sent to the Play Store (Android).
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isAndroid = /Android/.test(navigator.userAgent);
    if (isIOS || isAndroid) {
      window.location.href = nativeSchemeUrlForPath(destination);
    }

    const fallback = window.setTimeout(() => {
      if (document.hidden) return;
      if (isAndroid) {
        window.location.href = PLAY_STORE_URL;
      } else {
        setLocation(destination);
      }
    }, isIOS ? 1400 : isAndroid ? 2000 : 0);
    return () => window.clearTimeout(fallback);
  }, [destination, setLocation]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
      <p>Opening your challenge…</p>
      <a className="text-primary underline" href={destination}>Continue to the challenge</a>
      <a className="text-sm text-muted-foreground underline" href={PLAY_STORE_URL}>
        Get the Android app
      </a>
    </main>
  );
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function Router() {
  const { rewardState, claimReward, dismissReward } = useLoginReward();
  const adsConfiguration = useAdsConfiguration();
  const [location, setLocation] = useLocation();
  const search = useSearch();

  React.useEffect(() => {
    const content = shouldNoindexPath(location) ? "noindex, follow" : "index, follow";
    let meta = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = content;
  }, [location]);

  React.useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let disposed = false;
    let listener: { remove: () => Promise<void> } | undefined;
    const openAppUrl = (url: string) => {
      const authCallback = nativeAuthCallbackFromAppUrl(url);
      if (authCallback) {
        if (authCallback.code) {
          void completeNativeGoogleSignIn(authCallback.code).catch(
            (error: unknown) => {
              void cancelNativeGoogleSignIn();
              toast.error(
                error instanceof Error
                  ? error.message
                  : "Google sign-in failed. Please try again.",
              );
            },
          );
        } else {
          void cancelNativeGoogleSignIn();
          toast.error(
            authCallback.error === "cancelled"
              ? "Google sign-in was cancelled."
              : "Google sign-in failed. Please try again.",
          );
        }
        return;
      }

      const path = appPathFromAppUrl(url);
      if (path) setLocation(path);
    };

    void CapacitorApp.addListener("appUrlOpen", ({ url }) => openAppUrl(url))
      .then((handle) => {
        if (disposed) void handle.remove();
        else listener = handle;
      })
      .catch((error) => console.warn("Could not register app-link listener", error));

    void CapacitorApp.getLaunchUrl()
      .then((launch) => {
        if (!disposed && launch?.url) openAppUrl(launch.url);
      })
      .catch((error) => console.warn("Could not read app launch URL", error));

    return () => {
      disposed = true;
      if (listener) void listener.remove();
    };
  }, [setLocation]);

  const handleDismiss = React.useCallback(() => {
    dismissReward();
    if (rewardState.profileId) {
      queryClient.invalidateQueries({ queryKey: [`/api/profiles/${rewardState.profileId}`] });
    }
  }, [dismissReward, rewardState.profileId]);

  const handleDoubleLoginReward = React.useCallback(async () => {
    if (!rewardState.profileId || !rewardState.result) {
      return { status: "not-earned" as const };
    }

    const result = await showAdToDoubleLoginReward(
      rewardState.profileId,
      rewardState.result.rewardDate,
    );
    if (result.status === "confirmed") {
      await queryClient.invalidateQueries({
        queryKey: [`/api/profiles/${rewardState.profileId}`],
      });
    }
    return result;
  }, [rewardState.profileId, rewardState.result]);

  return (
    <AuthProvider onProfileSynced={claimReward}>
      <ErrorBoundary>
        <SignInPromptModal />
        {rewardState.show && rewardState.result && (
          <LoginRewardModal
            open={rewardState.show}
            onClose={handleDismiss}
            gemsAwarded={rewardState.result.gemsAwarded}
            loginStreak={rewardState.result.loginStreak}
            totalGems={rewardState.result.totalGems}
            canDoubleGems={canShowRewardedAds() && adsConfiguration.rewarded}
            onDoubleGems={handleDoubleLoginReward}
          />
        )}
        <Layout>
          <Suspense fallback={<PageLoader />}>
            <Switch>
              <Route path="/open" component={OpenAppRoute} />
              <Route path="/" component={Portal} />
              <Route path="/guides" component={Guides} />
              <Route path="/articles" component={Articles} />
              <Route path="/articles/:slug" component={ArticleRoute} />
              <Route path="/sudoku/:grid/:difficulty" component={SudokuBookmarkRoute} />
              <Route path="/sudoku">
                {() => <SudokuHome />}
              </Route>
              <Route path="/themes" component={Themes} />
              <Route path="/profile" component={Profile} />
              <Route path="/game/:id" component={SudokuGameRoute} />
              <Route path="/daily-challenge" component={DailyChallenge} />
              <Route path="/daily-challenges" component={DailyChallengesPage} />
              <Route path="/admin" component={Admin} />
              <Route path="/leaderboard/sudoku">
                {() => <Leaderboard gamePage="sudoku" />}
              </Route>
              <Route path="/leaderboard/memory">
                {() => <Leaderboard gamePage="memory" />}
              </Route>
              <Route path="/leaderboard/jigsaw">
                {() => <Leaderboard gamePage="jigsaw" />}
              </Route>
              <Route path="/leaderboard/word-search">
                {() => <Leaderboard gamePage="word-search" />}
              </Route>
              <Route path="/leaderboard/minesweeper">
                {() => <Leaderboard gamePage="minesweeper" />}
              </Route>
              <Route path="/leaderboard/slide-puzzle">
                {() => <Leaderboard gamePage="slide-puzzle" />}
              </Route>
              <Route path="/leaderboard/game-2048">
                {() => <Leaderboard gamePage="game-2048" />}
              </Route>
              <Route path="/leaderboard/rubiks">
                {() => <Leaderboard gamePage="rubiks" />}
              </Route>
              <Route path="/leaderboard/science-quiz">
                {() => <Leaderboard gamePage="science-quiz" />}
              </Route>
              <Route path="/leaderboard/maths-quiz">
                {() => <Leaderboard gamePage="maths-quiz" />}
              </Route>
              <Route path="/leaderboard/gk-quiz">
                {() => <Leaderboard gamePage="gk-quiz" />}
              </Route>
              <Route path="/leaderboard/odd-images">
                {() => <Leaderboard gamePage="odd-images" />}
              </Route>
              <Route path="/leaderboard/quiz">
                {() => <Leaderboard gamePage="science-quiz" />}
              </Route>
              <Route path="/leaderboard">
                {() => <Leaderboard />}
              </Route>
              <Route path="/stats" component={StatsRedirect} />
              <Route path="/challenges" component={Challenges} />
              <Route path="/badges/:token" component={BadgeSharePage} />
              <Route path="/memory/:difficulty" component={MemoryBookmarkRoute} />
              <Route path="/memory">
                {() => <MemoryMatch />}
              </Route>
              <Route path="/word-search" component={WordSearch} />
              <Route path="/word-search-challenge" component={WordSearchDailyChallengePage} />
              <Route path="/minesweeper" component={Minesweeper} />
              <Route path="/minesweeper-challenge" component={MinesweeperDailyChallengePage} />
              <Route path="/slide-puzzle" component={SlidePuzzle} />
              <Route path="/slide-puzzle-challenge" component={SlidePuzzleDailyChallengePage} />
              <Route path="/game-2048" component={Game2048} />
              <Route path="/game-2048-challenge" component={Game2048DailyChallengePage} />
              <Route path="/leaderboard/jumble">
                {() => <Leaderboard gamePage="jumble" />}
              </Route>
              <Route path="/jumble" component={JumbleWords} />
              <Route path="/jumble-challenge" component={JumbleDailyChallengePage} />
              <Route path="/leaderboard/snake">
                {() => <Leaderboard gamePage="snake" />}
              </Route>
              <Route path="/snake" component={SnakeGame} />
              <Route path="/snake-challenge" component={SnakeDailyChallengePage} />
              <Route path="/ball-roll" component={BallRollGame} />
              <Route path="/ball-roll-challenge" component={BallRollDailyChallengePage} />
              <Route path="/leaderboard/ball-roll">
                {() => <Leaderboard gamePage="ball-roll" />}
              </Route>
              <Route path="/maze" component={MazeGame} />
              <Route path="/maze-challenge" component={MazeDailyChallengePage} />
              <Route path="/leaderboard/maze">
                {() => <Leaderboard gamePage="maze" />}
              </Route>
              <Route path="/leaderboard/pipe-connect">
                {() => <Leaderboard gamePage="pipe-connect" />}
              </Route>
              <Route path="/pipe-connect" component={PipeConnectGame} />
              <Route path="/pipe-connect-challenge" component={PipeConnectDailyChallengePage} />
              <Route path="/leaderboard/maths-operator">
                {() => <Leaderboard gamePage="maths-operator" />}
              </Route>
              <Route path="/leaderboard/aptitude">
                {() => <Leaderboard gamePage="aptitude" />}
              </Route>
              <Route path="/maths-operator" component={MathsOperatorGame} />
              <Route path="/maths-operator-challenge" component={MathsOperatorDailyChallengePage} />
              <Route path="/aptitude" component={AptitudeGame} />
              <Route path="/aptitude-challenge" component={AptitudeDailyChallengePage} />
              <Route path="/leaderboard/box-push">
                {() => <Leaderboard gamePage="box-push" />}
              </Route>
              <Route path="/leaderboard/liquid-tube">
                {() => <Leaderboard gamePage="liquid-tube" />}
              </Route>
              <Route path="/liquid-tube" component={LiquidTubeGame} />
              <Route path="/liquid-tube-challenge" component={LiquidTubeDailyChallengePage} />
              <Route path="/leaderboard/ball-sort">
                {() => <Leaderboard gamePage="ball-sort" />}
              </Route>
              <Route path="/ball-sort" component={BallSortGame} />
              <Route path="/ball-sort-challenge" component={BallSortDailyChallengePage} />
              <Route path="/leaderboard/number-sums">
                {() => <Leaderboard gamePage="number-sums" />}
              </Route>
              <Route path="/leaderboard/nonogram">
                {() => <Leaderboard gamePage="nonogram" />}
              </Route>
              <Route path="/leaderboard/find-number">
                {() => <Leaderboard gamePage="find-number" />}
              </Route>
              <Route path="/number-sums" component={NumberSumsGame} />
              <Route path="/number-sums-challenge" component={NumberSumsDailyChallengePage} />
              <Route path="/nonogram" component={NonogramGame} />
              <Route path="/nonogram-challenge" component={NonogramDailyChallengePage} />
              <Route path="/find-number" component={FindNumberGame} />
              <Route path="/find-number-challenge" component={FindNumberDailyChallengePage} />
              <Route path="/leaderboard/solitaire">
                {() => <Leaderboard gamePage="solitaire" />}
              </Route>
              <Route path="/solitaire" component={SolitaireGame} />
              <Route path="/solitaire-challenge" component={SolitaireDailyChallengePage} />
              <Route path="/leaderboard/spider">
                {() => <Leaderboard gamePage="spider" />}
              </Route>
              <Route path="/spider" component={SpiderGame} />
              <Route path="/spider-challenge" component={SpiderDailyChallengePage} />
              <Route path="/leaderboard/freecell">
                {() => <Leaderboard gamePage="freecell" />}
              </Route>
              <Route path="/leaderboard/pyramid">
                {() => <Leaderboard gamePage="pyramid" />}
              </Route>
              <Route path="/leaderboard/tripeaks">
                {() => <Leaderboard gamePage="tripeaks" />}
              </Route>
              <Route path="/freecell" component={FreecellGame} />
              <Route path="/freecell-challenge" component={FreecellDailyChallengePage} />
              <Route path="/pyramid" component={PyramidGame} />
              <Route path="/pyramid-challenge" component={PyramidDailyChallengePage} />
              <Route path="/tripeaks" component={TripeaksGame} />
              <Route path="/tripeaks-challenge" component={TripeaksDailyChallengePage} />
              <Route path="/leaderboard/crescent">
                {() => <Leaderboard gamePage="crescent" />}
              </Route>
              <Route path="/crescent" component={CrescentGame} />
              <Route path="/crescent-challenge" component={CrescentDailyChallengePage} />
              <Route path="/leaderboard/color-loops">
                {() => <Leaderboard gamePage="color-loops" />}
              </Route>
              <Route path="/color-loops" component={ColorLoopsGame} />
              <Route path="/color-loops-challenge" component={ColorLoopsDailyChallengePage} />
              <Route path="/leaderboard/color-fill">
                {() => <Leaderboard gamePage="color-fill" />}
              </Route>
              <Route path="/color-fill" component={ColorFillGame} />
              <Route path="/color-fill-challenge" component={ColorFillDailyChallengePage} />
              <Route path="/leaderboard/color-balls">
                {() => <Leaderboard gamePage="color-balls" />}
              </Route>
              <Route path="/color-balls" component={ColorBallsGame} />
              <Route path="/color-balls-challenge" component={ColorBallsDailyChallengePage} />
              <Route path="/leaderboard/tens">
                {() => <Leaderboard gamePage="tens" />}
              </Route>
              <Route path="/tens" component={TensGame} />
              <Route path="/tens-challenge" component={TensDailyChallengePage} />
              <Route path="/leaderboard/crossword">
                {() => <Leaderboard gamePage="crossword" />}
              </Route>
              <Route path="/crossword" component={CrosswordGame} />
              <Route path="/crossword-challenge" component={CrosswordDailyChallengePage} />
              <Route path="/leaderboard/number-search">
                {() => <Leaderboard gamePage="number-search" />}
              </Route>
              <Route path="/number-search" component={NumberSearchGame} />
              <Route path="/number-search-challenge" component={NumberSearchDailyChallengePage} />
              <Route path="/leaderboard/color-connect">
                {() => <Leaderboard gamePage="color-connect" />}
              </Route>
              <Route path="/color-connect" component={ColorConnectGame} />
              <Route path="/color-connect-challenge" component={ColorConnectDailyChallengePage} />
              <Route path="/leaderboard/number-path">
                {() => <Leaderboard gamePage="number-path" />}
              </Route>
              <Route path="/number-path" component={NumberPathGame} />
              <Route path="/number-path-challenge" component={NumberPathDailyChallengePage} />
              <Route path="/leaderboard/mastermind">
                {() => <Leaderboard gamePage="mastermind" />}
              </Route>
              <Route path="/mastermind" component={MastermindGame} />
              <Route path="/mastermind-challenge" component={MastermindDailyChallengePage} />
              <Route path="/leaderboard/typing-rush">
                {() => <Leaderboard gamePage="typing-rush" />}
              </Route>
              <Route path="/typing-rush" component={TypingRushGame} />
              <Route path="/typing-rush-challenge" component={TypingRushDailyChallengePage} />
              <Route path="/leaderboard/shikaku">
                {() => <Leaderboard gamePage="shikaku" />}
              </Route>
              <Route path="/shikaku" component={ShikakuGame} />
              <Route path="/shikaku-challenge" component={ShikakuDailyChallengePage} />
              <Route path="/leaderboard/ring-sort">
                {() => <Leaderboard gamePage="ring-sort" />}
              </Route>
              <Route path="/ring-sort" component={RingSortGame} />
              <Route path="/ring-sort-challenge" component={RingSortDailyChallengePage} />
              <Route path="/leaderboard/bolt-sort">
                {() => <Leaderboard gamePage="bolt-sort" />}
              </Route>
              <Route path="/bolt-sort" component={BoltSortGame} />
              <Route path="/bolt-sort-challenge" component={BoltSortDailyChallengePage} />
              <Route path="/leaderboard/traffic-jam">
                {() => <Leaderboard gamePage="traffic-jam" />}
              </Route>
              <Route path="/traffic-jam" component={TrafficJamGame} />
              <Route path="/traffic-jam-challenge" component={TrafficJamDailyChallengePage} />
              <Route path="/leaderboard/parking-lot">
                {() => <Leaderboard gamePage="parking-lot" />}
              </Route>
              <Route path="/parking-lot" component={ParkingLotGame} />
              <Route path="/parking-lot-challenge" component={ParkingLotDailyChallengePage} />
              <Route path="/leaderboard/animal-escape">
                {() => <Leaderboard gamePage="animal-escape" />}
              </Route>
              <Route path="/animal-escape" component={AnimalEscapeGame} />
              <Route path="/animal-escape-challenge" component={AnimalEscapeDailyChallengePage} />
              <Route path="/box-push" component={BoxPushGame} />
              <Route path="/box-push-challenge" component={BoxPushDailyChallengePage} />
              <Route path="/leaderboard/light-connect">
                {() => <Leaderboard gamePage="light-connect" />}
              </Route>
              <Route path="/light-connect" component={LightConnectGame} />
              <Route path="/light-connect-challenge" component={LightConnectDailyChallengePage} />
              <Route path="/quiz/:subject" component={QuizPage} />
              <Route path="/quiz">
                {() => <QuizPage params={{}} />}
              </Route>
              <Route path="/quiz-challenge/:subject" component={QuizDailyChallengeRoute} />
              <Route path="/quiz-challenge">
                {() => <QuizDailyChallengePage />}
              </Route>
              <Route path="/memory-challenge" component={MemoryChallengePage} />
              <Route path="/rubiks" component={RubiksPage} />
              <Route path="/odd-images" component={OddImagesPage} />
              <Route path="/odd-images-challenge" component={OddImagesDailyChallengePage} />
              <Route path="/leaderboard/memory-order">
                {() => <Leaderboard gamePage="memory-order" />}
              </Route>
              <Route path="/memory-order" component={MemoryOrderPage} />
              <Route path="/memory-order-challenge" component={MemoryOrderDailyChallengePage} />
              <Route path="/leaderboard/mahjong">
                {() => <Leaderboard gamePage="mahjong" />}
              </Route>
              <Route path="/mahjong" component={MahjongPage} />
              <Route path="/mahjong-challenge" component={MahjongDailyChallengePage} />
              <Route path="/jigsaw" component={JigsawPage} />
              <Route path="/jigsaw-challenge" component={JigsawDailyChallengePage} />
              <Route path="/jigsaw-challenges" component={JigsawChallengesPage} />
              <Route path="/jigsaw-invite/:token" component={JigsawInviteRoute} />
              <Route path="/player/:profileId">
                {(params) => <PublicProfilePage profileId={params.profileId} />}
              </Route>
              <Route path="/players/:profileId">
                {(params) => <PublicProfilePage profileId={params.profileId} />}
              </Route>
              <Route path="/invite/:token">
                {(params) => <ChallengeInvitePage token={params.token} />}
              </Route>
              <Route path="/about" component={About} />
              <Route path="/contact" component={Contact} />
              <Route path="/privacy" component={PrivacyPolicy} />
              <Route path="/account-deletion" component={AccountDeletion} />
              <Route path="/terms" component={TermsOfService} />
              <Route path="/quiz/:subject/:level" component={QuizLevelBookmarkRoute} />
              {Object.keys(GAME_BOOKMARK_GAMES).map((game) => (
                <Route key={game} path={`/${game}/:level`}>
                  {(params) => <GameBookmarkRedirect game={game} level={params.level} />}
                </Route>
              ))}
              <Route component={NotFound} />
            </Switch>
            {/* Mounted inside Suspense so the guide does not flash before a lazy game page loads. */}
            <GameLandingGuide location={location} search={search} />
          </Suspense>
        </Layout>
      </ErrorBoundary>
    </AuthProvider>
  );
}

export default function App() {
  React.useLayoutEffect(() => {
    document.documentElement.classList.remove("capacitor-native-startup");
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => void maybeRequestStoreReview(), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <WouterRouter base={basePath}>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ConsentManager />
          <AndroidAppUpdatePrompt />
          <Router />
          <Toaster />
          <SonnerToaster position="top-right" richColors closeButton />
        </TooltipProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}
