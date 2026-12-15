import { Link } from "wouter";
import { ArrowLeft, BookOpen, Clock3, UserRound } from "lucide-react";
import { usePageMeta } from "@/components/page-meta";
import { getArticle, type Article } from "@/lib/articles";

function ArticleContent({ article }: { article: Article }) {
  usePageMeta({
    title: `${article.title} | Play Brain Games . Online`,
    description: article.description,
    path: `/articles/${article.slug}`,
    type: "article",
  });

  return (
    <article className="mx-auto w-full max-w-3xl space-y-6 px-4 pt-4 pb-8 sm:px-6">
      <Link href="/articles" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted">
        <ArrowLeft className="h-4 w-4" /> All articles
      </Link>

      <header className="rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        <p className="flex items-center gap-2 text-sm font-semibold text-primary">
          <BookOpen className="h-4 w-4" /> Strategy Article
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">{article.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">{article.description}</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          <span className="inline-flex items-center gap-1"><UserRound className="h-3.5 w-3.5" /> {article.author}</span>
          <span aria-hidden="true">·</span>
          <span>Updated {article.updated}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" /> {article.minutes} min read</span>
        </p>
      </header>

      <div className="space-y-5 rounded-2xl border border-border bg-card px-5 py-6 sm:px-7">
        {article.body.map((section, index) => (
          <section key={index} className="space-y-3">
            {section.heading && (
              <h2 className="font-serif text-xl font-bold tracking-tight text-foreground">{section.heading}</h2>
            )}
            {section.paragraphs.map((paragraph, paragraphIndex) => (
              <p key={paragraphIndex} className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card px-5 py-5 sm:px-7">
        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Put it into practice</h2>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          {article.related.map((link) => (
            <Link key={link.href} href={link.href} className="font-semibold text-primary underline-offset-2 hover:underline">
              {link.label}
            </Link>
          ))}
          <Link href="/guides" className="font-semibold text-primary underline-offset-2 hover:underline">
            Game guides
          </Link>
          <Link href="/daily-challenge" className="font-semibold text-primary underline-offset-2 hover:underline">
            Daily challenges
          </Link>
        </div>
      </section>

      <Link href="/articles" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted">
        <ArrowLeft className="h-4 w-4" /> Back to all articles
      </Link>
    </article>
  );
}

export default function ArticlePage({ slug }: { slug: string }) {
  const article = getArticle(slug);
  if (!article) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-10 text-center sm:px-6">
        <h1 className="font-serif text-3xl font-bold tracking-tight">Article not found</h1>
        <p className="text-sm text-muted-foreground">That strategy article is not available.</p>
        <Link href="/articles" className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-semibold text-primary hover:bg-muted">
          Browse all articles
        </Link>
      </div>
    );
  }
  return <ArticleContent article={article} />;
}
