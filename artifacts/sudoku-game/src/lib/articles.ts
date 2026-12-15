import rawArticles from "./articles-data.json";

export interface ArticleSection {
  heading?: string;
  paragraphs: string[];
}

export interface ArticleLink {
  href: string;
  label: string;
}

export interface Article {
  slug: string;
  title: string;
  description: string;
  minutes: number;
  author: string;
  updated: string;
  body: ArticleSection[];
  related: ArticleLink[];
}

export const ARTICLES = rawArticles as Article[];

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((article) => article.slug === slug);
}
