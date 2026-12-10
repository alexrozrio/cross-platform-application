import React from "react";
import { Link, useLocation } from "wouter";
import { LayoutGrid } from "lucide-react";
import { GameCover } from "@/components/game-cover";
import { gameNavGroups, isGameNavActive } from "@/lib/game-nav";

export function GameNavRail() {
  const [location] = useLocation();
  const groups = React.useMemo(() => gameNavGroups(), []);

  return (
    <aside className="hidden w-48 shrink-0 lg:block xl:w-52">
      <nav
        aria-label="All games"
        className="scrollbar-thin sticky top-20 flex max-h-[calc(100dvh-6rem)] flex-col gap-3 overflow-y-auto rounded-2xl border border-border/70 bg-card/95 p-2.5 pb-3 shadow-md shadow-black/5 backdrop-blur-sm"
      >
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-bold uppercase tracking-wider text-foreground transition-colors hover:bg-muted/70"
        >
          <LayoutGrid className="h-3.5 w-3.5 text-primary" />
          All Games
        </Link>
        <div className="h-px bg-border/60" />
        {groups.map((group) => (
          <div key={group.category} className="space-y-0.5">
            <p className="px-2 pb-0.5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.games.map((game) => {
                const active = isGameNavActive(game.href, location);
                return (
                  <li key={game.id}>
                    <Link
                      href={game.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-[13px] transition-colors ${
                        active
                          ? "bg-primary/10 font-semibold text-foreground ring-1 ring-inset ring-primary/20"
                          : "font-medium text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      }`}
                    >
                      <GameCover
                        game={game.id}
                        iconClassName="h-4 w-4"
                        className={`h-7 w-7 rounded-md ${
                          active ? "ring-1 ring-primary/40" : "bg-muted/60"
                        }`}
                      />
                      <span className="truncate">{game.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
