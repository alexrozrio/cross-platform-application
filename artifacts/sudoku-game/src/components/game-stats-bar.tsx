import type { LucideIcon } from "lucide-react";
import { createPortal } from "react-dom";
import { Children, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface GameStatItem {
  key?: string;
  icon?: LucideIcon;
  value: ReactNode;
  /** Small suffix text rendered after the value, e.g. "flips" or "/ 8". */
  suffix?: ReactNode;
  title?: string;
}

const ACCENTS = {
  violet: {
    bar: "border-violet-200/80 bg-gradient-to-br from-violet-50 via-white to-fuchsia-100 dark:border-violet-800/60 dark:from-violet-950/60 dark:via-card dark:to-fuchsia-950/60",
    icon: "text-violet-600",
  },
  purple: {
    bar: "border-purple-200/80 bg-gradient-to-br from-purple-50 via-white to-violet-100 dark:border-purple-800/60 dark:from-purple-950/60 dark:via-card dark:to-violet-950/60",
    icon: "text-purple-600",
  },
  cyan: {
    bar: "border-cyan-200/80 bg-gradient-to-br from-cyan-50 via-white to-sky-100 dark:border-cyan-800/60 dark:from-cyan-950/60 dark:via-card dark:to-sky-950/60",
    icon: "text-cyan-600",
  },
  sky: {
    bar: "border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-cyan-100 dark:border-sky-800/60 dark:from-sky-950/60 dark:via-card dark:to-cyan-950/60",
    icon: "text-sky-600",
  },
  emerald: {
    bar: "border-emerald-200/80 bg-gradient-to-br from-emerald-50 via-white to-teal-100 dark:border-emerald-800/60 dark:from-emerald-950/60 dark:via-card dark:to-teal-950/60",
    icon: "text-emerald-600",
  },
  teal: {
    bar: "border-teal-200/80 bg-gradient-to-br from-teal-50 via-white to-emerald-100 dark:border-teal-800/60 dark:from-teal-950/60 dark:via-card dark:to-emerald-950/60",
    icon: "text-teal-600",
  },
  amber: {
    bar: "border-amber-200/80 bg-gradient-to-br from-amber-50 via-white to-orange-100 dark:border-amber-800/60 dark:from-amber-950/60 dark:via-card dark:to-orange-950/60",
    icon: "text-amber-600",
  },
  orange: {
    bar: "border-orange-200/80 bg-gradient-to-br from-orange-50 via-white to-amber-100 dark:border-orange-800/60 dark:from-orange-950/60 dark:via-card dark:to-amber-950/60",
    icon: "text-orange-600",
  },
  rose: {
    bar: "border-rose-200/80 bg-gradient-to-br from-rose-50 via-white to-pink-100 dark:border-rose-800/60 dark:from-rose-950/60 dark:via-card dark:to-pink-950/60",
    icon: "text-rose-600",
  },
  pink: {
    bar: "border-pink-200/80 bg-gradient-to-br from-pink-50 via-white to-rose-100 dark:border-pink-800/60 dark:from-pink-950/60 dark:via-card dark:to-rose-950/60",
    icon: "text-pink-600",
  },
  indigo: {
    bar: "border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-blue-100 dark:border-indigo-800/60 dark:from-indigo-950/60 dark:via-card dark:to-blue-950/60",
    icon: "text-indigo-600",
  },
  blue: {
    bar: "border-blue-200/80 bg-gradient-to-br from-blue-50 via-white to-indigo-100 dark:border-blue-800/60 dark:from-blue-950/60 dark:via-card dark:to-indigo-950/60",
    icon: "text-blue-600",
  },
  slate: {
    bar: "border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-gray-100 dark:border-slate-700/60 dark:from-slate-900/60 dark:via-card dark:to-gray-900/60",
    icon: "text-slate-600",
  },
  lime: {
    bar: "border-lime-200/80 bg-gradient-to-br from-lime-50 via-white to-green-100 dark:border-lime-800/60 dark:from-lime-950/60 dark:via-card dark:to-green-950/60",
    icon: "text-lime-600",
  },
} as const;

export type GameStatsAccent = keyof typeof ACCENTS;

const ACTION_ITEMS_ATTRIBUTE = "data-game-action-items";

function getActionItems(bar: HTMLElement): HTMLElement[] {
  return Array.from(bar.children).flatMap((child) => {
    if (!(child instanceof HTMLElement)) return [];
    if (child.hasAttribute(ACTION_ITEMS_ATTRIBUTE)) {
      return Array.from(child.children).filter((item): item is HTMLElement => item instanceof HTMLElement);
    }
    return [child];
  }).filter((item) => item.getClientRects().length > 0);
}

function getActionItemWidth(item: HTMLElement): number {
  const style = window.getComputedStyle(item);
  return item.getBoundingClientRect().width + (Number.parseFloat(style.marginLeft) || 0) + (Number.parseFloat(style.marginRight) || 0);
}

interface ActionPromotion {
  target: HTMLElement | null;
  count: number;
}

function findActionPromotion(source: HTMLElement, markerId: string, groupCount: number): ActionPromotion {
  const noPromotion = { target: null, count: 0 };
  if (!groupCount) return noPromotion;
  const wideScreen = window.matchMedia("(min-width: 1024px)").matches;
  const scope = source.closest("main") ?? document;
  const markers = Array.from(scope.querySelectorAll<HTMLElement>(`[${ACTION_ITEMS_ATTRIBUTE}]`));
  const groups = Array.from({ length: groupCount }, (_, index) => {
    const marker = markers.find((element) => element.getAttribute(ACTION_ITEMS_ATTRIBUTE) === `${markerId}-${index}`);
    return marker
      ? {
          marker,
          items: Array.from(marker.children).filter((item): item is HTMLElement => item instanceof HTMLElement && item.getClientRects().length > 0),
        }
      : null;
  });
  if (groups.some((group) => group === null)) return noPromotion;

  const primaryBars = Array.from(scope.querySelectorAll<HTMLElement>('[data-game-action-bar="primary"]'))
    .filter((bar) => bar.getClientRects().length > 0);

  for (const bar of primaryBars) {
    const existingItems = getActionItems(bar).filter((item) => !groups.some((group) => group?.marker.contains(item)));
    const style = window.getComputedStyle(bar);
    const gap = Number.parseFloat(style.columnGap) || 0;
    const padding = (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0);
    const availableWidth = bar.clientWidth - padding + 1;
    let occupiedWidth = existingItems.reduce((width, item) => width + getActionItemWidth(item), 0) + Math.max(0, existingItems.length - 1) * gap;
    let itemCount = existingItems.length;
    let promotedCount = 0;

    for (const group of groups) {
      if (!group || group.items.length === 0) break;
      const gapCount = itemCount ? group.items.length : Math.max(0, group.items.length - 1);
      const addedWidth = group.items.reduce((width, item) => width + getActionItemWidth(item), 0) + gapCount * gap;
      if (occupiedWidth + addedWidth > availableWidth) break;
      occupiedWidth += addedWidth;
      itemCount += group.items.length;
      promotedCount += 1;
    }

    if (wideScreen && promotedCount < groupCount) promotedCount = 0;
    if (promotedCount > 0) return { target: bar, count: promotedCount };
  }

  return noPromotion;
}

interface SecondaryGameActionBarProps {
  accent?: GameStatsAccent;
  className?: string;
  children: ReactNode;
}

function SecondaryGameActionBar({ accent, className, children }: SecondaryGameActionBarProps) {
  const markerId = useId();
  const sourceRef = useRef<HTMLDivElement>(null);
  const actionGroups = Children.toArray(children);
  const [promotion, setPromotion] = useState<ActionPromotion>({ target: null, count: 0 });
  const { target } = promotion;

  useEffect(() => {
    const source = sourceRef.current;
    if (!source) return;

    const scope = source.closest("main") ?? document;
    let frame = 0;
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(scheduleUpdate);
    const mutationObserver = new MutationObserver(() => {
      observeSizes();
      observeMutations();
      scheduleUpdate();
    });

    function scheduleUpdate() {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const currentSource = sourceRef.current;
        if (!currentSource) return;
        const nextPromotion = findActionPromotion(currentSource, markerId, actionGroups.length);
        setPromotion((current) => current.target === nextPromotion.target && current.count === nextPromotion.count ? current : nextPromotion);
      });
    }

    function observeSizes() {
      if (!resizeObserver) return;
      resizeObserver.disconnect();
      const currentSource = sourceRef.current;
      if (!currentSource) return;
      resizeObserver.observe(currentSource);
      const primaryBars = scope.querySelectorAll<HTMLElement>('[data-game-action-bar="primary"]');
      primaryBars.forEach((bar) => {
        resizeObserver.observe(bar);
        getActionItems(bar).forEach((item) => resizeObserver.observe(item));
      });
      const markers = scope.querySelectorAll<HTMLElement>(`[${ACTION_ITEMS_ATTRIBUTE}]`);
      markers.forEach((marker) => {
        resizeObserver.observe(marker);
        Array.from(marker.children).forEach((item) => {
          if (item instanceof HTMLElement) resizeObserver.observe(item);
        });
      });
    }

    function observeMutations() {
      mutationObserver.disconnect();
      const currentSource = sourceRef.current;
      if (!currentSource) return;
      mutationObserver.observe(currentSource, { childList: true });
      Array.from(currentSource.children).forEach((child) => {
        if (child instanceof HTMLElement && child.hasAttribute(ACTION_ITEMS_ATTRIBUTE)) {
          mutationObserver.observe(child, { childList: true });
        }
      });
      scope.querySelectorAll<HTMLElement>('[data-game-action-bar="primary"]').forEach((bar) => {
        mutationObserver.observe(bar, { childList: true });
        Array.from(bar.children).forEach((child) => {
          if (child instanceof HTMLElement && child.hasAttribute(ACTION_ITEMS_ATTRIBUTE)) {
            mutationObserver.observe(child, { childList: true });
          }
        });
      });
    }

    const fontSizeObserver = new MutationObserver(scheduleUpdate);
    fontSizeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-font-size"] });

    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    if (mediaQuery.addEventListener) mediaQuery.addEventListener("change", scheduleUpdate);
    else mediaQuery.addListener(scheduleUpdate);
    window.addEventListener("resize", scheduleUpdate);
    observeMutations();
    observeSizes();
    scheduleUpdate();

    return () => {
      window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      mutationObserver.disconnect();
      fontSizeObserver.disconnect();
      if (mediaQuery.removeEventListener) mediaQuery.removeEventListener("change", scheduleUpdate);
      else mediaQuery.removeListener(scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [actionGroups.length, markerId]);

  const theme = accent ? ACCENTS[accent].bar : "";
  const promotedCount = target ? promotion.count : 0;
  const fullyPromoted = actionGroups.length > 0 && promotedCount === actionGroups.length;

  return (
    <>
      <div
        ref={sourceRef}
        data-game-action-bar="secondary"
        data-game-action-promoted={promotedCount > 0 ? "true" : undefined}
        aria-hidden={fullyPromoted ? true : undefined}
        className={cn(
          "flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs sm:gap-2 sm:px-3 flex-wrap",
          "[&_button]:min-h-11 [&_button]:min-w-11 [&_button_span]:text-sm [&_select]:min-h-11 [&_select]:text-sm [&_[role=combobox]]:min-h-11 [&_[role=combobox]]:text-sm",
          theme,
          className,
          fullyPromoted && "hidden",
        )}
      >
        {actionGroups.map((group, index) => {
          const itemId = `${markerId}-${index}`;
          const item = (
            <div key={itemId} className="contents [&>*]:shrink-0" {...{ [ACTION_ITEMS_ATTRIBUTE]: itemId }}>
              {group}
            </div>
          );
          return target && index < promotedCount ? createPortal(item, target, itemId) : item;
        })}
      </div>
    </>
  );
}

interface GameActionBarProps {
  accent?: GameStatsAccent;
  placement: "primary" | "secondary";
  className?: string;
  children: ReactNode;
}

export function GameActionBar({ accent, placement, className, children }: GameActionBarProps) {
  if (placement === "secondary") {
    return <SecondaryGameActionBar accent={accent} className={className}>{children}</SecondaryGameActionBar>;
  }

  return (
    <div
      data-game-action-bar="primary"
      className={cn(
        "flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs sm:gap-2 sm:px-3",
        "flex-nowrap",
        "[&_button]:min-h-11 [&_button]:min-w-11 [&_button_span]:text-sm [&_select]:min-h-11 [&_select]:text-sm [&_[role=combobox]]:min-h-11 [&_[role=combobox]]:text-sm",
        accent ? ACCENTS[accent].bar : "",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface GameStatsBarProps {
  accent: GameStatsAccent;
  stats: GameStatItem[];
  className?: string;
  /** Actions promoted into the primary bar as space allows; remaining actions stay below the stats. */
  children?: ReactNode;
  /** Optional 0–100 progress shown as a thin bar at the end of the bar. */
  progress?: number;
  progressLabel?: string;
  /** Extra content rendered before the stat chips (e.g. a level selector). */
  leading?: ReactNode;
}

/**
 * Shared in-game stats display. Actions remain separate from stat chips and
 * promote into the primary bar as space allows, with overflow kept below.
 */
export function GameStatsBar({ accent, stats, className, children, progress, progressLabel, leading }: GameStatsBarProps) {
  const theme = ACCENTS[accent];
  return (
    <>
      <div
        className={cn(
          "flex flex-nowrap items-center justify-center gap-1 overflow-x-auto rounded-xl border px-2 py-1.5 text-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2 sm:px-3",
          theme.bar,
          className,
        )}
      >
        {leading}
        {stats.map((stat, i) => (
          <span
            key={stat.key ?? i}
            title={stat.title}
            className="flex shrink-0 items-center gap-1 rounded-full bg-background px-2 py-1 font-bold tabular-nums sm:px-2.5"
          >
            {stat.icon && <stat.icon className={cn("h-3.5 w-3.5", theme.icon)} />}
            {stat.value}
            {stat.suffix && <span className="font-semibold text-muted-foreground">{stat.suffix}</span>}
          </span>
        ))}
        {progress !== undefined && (
          <div
            className="h-1.5 min-w-10 flex-1 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={progressLabel ?? "Progress"}
          >
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        )}
      </div>
      {children ? (
        <GameActionBar
          placement="secondary"
          accent={accent}
          className={cn(className, "mt-2 gap-2 px-2 py-2 text-sm sm:px-3 [&_button]:min-h-11 [&_button]:min-w-11 [&_select]:min-h-11 [&_[role=combobox]]:min-h-11")}
        >
          {children}
        </GameActionBar>
      ) : null}
    </>
  );
}
