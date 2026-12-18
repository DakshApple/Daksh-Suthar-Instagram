import Parser from "rss-parser";

export type NewsItem = { title: string; link: string; summary: string; published: string; source: string };

export const DEFAULT_FEEDS = [
  "https://openai.com/news/rss.xml",
  "https://blog.google/technology/ai/rss/",
  "https://techcrunch.com/category/artificial-intelligence/feed/",
  "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
  "https://arstechnica.com/ai/feed/",
  "https://venturebeat.com/category/ai/feed/",
];

export async function fetchNews(hours = 36, feeds = (process.env.NEWS_FEEDS?.split(",").map((s) => s.trim()).filter(Boolean) ?? DEFAULT_FEEDS)): Promise<NewsItem[]> {
  const parser = new Parser({ timeout: 8000 });
  const cutoff = Date.now() - hours * 3600_000;
  const results = await Promise.allSettled(feeds.map((f) => parser.parseURL(f)));
  const items: NewsItem[] = [];
  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const it of r.value.items) {
      const t = it.isoDate ? Date.parse(it.isoDate) : NaN;
      if (!it.title || !it.link || Number.isNaN(t) || t < cutoff) continue;
      items.push({ title: it.title, link: it.link, summary: (it.contentSnippet ?? "").slice(0, 400), published: it.isoDate!, source: r.value.title ?? new URL(it.link).hostname });
    }
  }
  return items.sort((a, b) => b.published.localeCompare(a.published)).slice(0, 40);
}
