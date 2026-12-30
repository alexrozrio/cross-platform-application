import { Link } from "wouter";
import { CalendarDays, ChevronRight, Home } from "lucide-react";

export function ChallengeBreadcrumb({ gameHref, gameName }: { gameHref: string; gameName: string }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm">
      <Link href="/" className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground">
        <Home size={14} aria-hidden="true" /> Home
      </Link>
      <ChevronRight size={14} className="text-muted-foreground/60" aria-hidden="true" />
      <Link href="/daily-challenges" className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground">
        <CalendarDays size={14} aria-hidden="true" /> Daily Challenges
      </Link>
      <ChevronRight size={14} className="text-muted-foreground/60" aria-hidden="true" />
      <Link href={gameHref} className="font-medium text-foreground transition-colors hover:text-primary">
        {gameName}
      </Link>
    </nav>
  );
}
