import { Link } from "wouter";
import { ArrowLeft, BookOpen, Clock3, Newspaper } from "lucide-react";
import { usePageMeta } from "@/components/page-meta";
import { ARTICLES } from "@/lib/articles";

export default function Articles() {
  usePageMeta({
    title: "Puzzle Strategy Articles | Play Brain Games . Online",
    description:
      "Long-form strategy guides for puzzle games — memory techniques, logic puzzle methodology, spatial reasoning, scoring strategy, and daily challenge habits.",
    path: "/articles",
  });

  return (
    <div className="mx-auto w-full max-w-3xl lg:max-w-4xl space-y-6 px-4 pt-4 pb-6 sm:px-6">
      <Link href="/" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted">
        <ArrowLeft className="h-4 w-4" /> Home
      </Link>

      <header className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <BookOpen className="h-4 w-4" /> Strategy Articles
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
          Play better, not just longer
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Long-form guides on the skills behind the games — memory, logic, spatial reasoning,
          scoring strategy, and the habits that make daily practice actually stick.
        </p>
      </header>

      <div className="space-y-4">
        {ARTICLES.map((article, index) => (
          <article key={article.slug} className="rounded-2xl border border-border bg-card px-5 py-5 sm:px-7">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              <Newspaper className="h-3.5 w-3.5" /> Article {index + 1}
              <span aria-hidden="true">·</span>
              <Clock3 className="h-3.5 w-3.5" /> {article.minutes} min read
            </p>
            <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight">
              <Link href={`/articles/${article.slug}`} className="underline-offset-4 hover:underline">
                {article.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{article.description}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-xs text-muted-foreground">By {article.author} · Updated {article.updated}</span>
              <Link href={`/articles/${article.slug}`} className="font-semibold text-primary underline-offset-2 hover:underline">
                Read article →
              </Link>
            </div>
          </article>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card px-5 py-5 text-center">
        <p className="text-sm font-semibold text-foreground">Ready to practise?</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Every technique in these articles shows up in the daily challenges — same puzzle for
          everyone, fresh every day.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
          <Link href="/daily-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Today&apos;s challenges
          </Link>
          <span className="text-border">·</span>
          <Link href="/guides" className="font-semibold text-primary underline-offset-2 hover:underline">
            Game guides
          </Link>
          <span className="text-border">·</span>
          <Link href="/leaderboard" className="font-semibold text-primary underline-offset-2 hover:underline">
            Leaderboards
          </Link>
        </div>
      </section>
    </div>
  );
}
