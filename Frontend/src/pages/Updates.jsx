import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowUpRight, Newspaper } from 'lucide-react';
import { useSEO } from '../hooks/useSEO.js';
import { getArticles, getFeaturedArticle } from '../services/newsService.js';
import { newsCategories } from '../data/site.js';
import { useAsync } from '../hooks/useAsync.js';
import { formatDate } from '../utils/helpers.js';
import {
  PageHeader,
  Breadcrumb,
  Tabs,
  Pagination,
  Spinner,
  EmptyState,
  ErrorState,
  Button,
  Input,
  Badge,
  MediaPlaceholder,
  Reveal,
} from '../components/common/ui.jsx';
import NewsCard from '../components/news/NewsCard.jsx';

const PAGE_SIZE = 6;

export default function Updates() {
  useSEO({
    title: 'News & Updates',
    description:
      'Announcements, articles and reports from Sunni Dawate Islami — organization news, Islamic knowledge and community stories.',
  });

  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const { data: articles, loading, error } = useAsync(
    () => getArticles({ category, search: query }),
    [category, query]
  );
  const { data: featured } = useAsync(() => getFeaturedArticle(), []);

  const totalPages = Math.ceil((articles || []).length / PAGE_SIZE);
  const safePage = Math.min(page, totalPages || 1);
  const visible = (articles || []).slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const isFiltering = category !== 'All' || query.trim() !== '';

  return (
    <>
      <PageHeader
        title="News & Updates"
        description="Announcements, reflections and reports — stay close to everything happening across the community."
      >
        <Breadcrumb
          items={[{ label: "Home", to: "/" }, { label: "Updates" }]}
        />
      </PageHeader>

      <section className="py-12 sm:py-16" aria-label="News list">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Featured */}
          {featured && !isFiltering && (
            <Reveal>
              <Link
                to={`/updates/${featured.slug}`}
                className="group mb-12 grid overflow-hidden rounded-3xl border border-line bg-white transition-all duration-300 hover:shadow-[0_24px_60px_-28px_rgba(13,42,36,0.4)] md:grid-cols-2"
                aria-label={`Featured: ${featured.title}`}
              >
                {featured.featuredImage ? (
                  <div className="h-64 w-full overflow-hidden bg-brand-50 md:h-full">
                    <img
                      src={featured.featuredImage}
                      alt={featured.title || "Featured news"}
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                      loading="eager"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  </div>
                ) : (
                  <div className="flex h-64 w-full items-center justify-center bg-brand-50 text-sm text-muted md:h-full">
                    No image available
                  </div>
                )}
                <div className="flex flex-col justify-center p-8 sm:p-12">
                  <Badge variant="gold" className="self-start">
                    Featured story
                  </Badge>
                  <h2 className="mt-4 font-display text-3xl font-semibold leading-tight text-ink transition-colors group-hover:text-brand-800">
                    {featured.title}
                  </h2>
                  <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
                    {featured.excerpt}
                  </p>
                  <div className="mt-6 flex items-center gap-3 text-xs text-muted">
                    <span>
                      {formatDate(featured.publishedAt || featured.createdAt)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{featured.author}</span>
                  </div>
                  <span className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 transition-all duration-300 group-hover:gap-3">
                    Read the full story
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </Reveal>
          )}

          {/* Toolbar */}
          <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search articles…"
                aria-label="Search articles"
                className="pl-10"
              />
            </div>
            <Tabs
              tabs={["All", ...newsCategories]}
              active={category}
              onChange={(tab) => {
                setCategory(tab);
                setPage(1);
              }}
            />
          </div>

          {loading && (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8 text-brand-600" />
            </div>
          )}

          {error && !loading && (
            <div className="py-10">
              <ErrorState
                title="Could not load updates"
                description="Please try again shortly."
                action={
                  <Button
                    variant="outline"
                    onClick={() => window.location.reload()}
                  >
                    Reload page
                  </Button>
                }
              />
            </div>
          )}

          {!loading && !error && visible.length === 0 && (
            <div className="py-10">
              <EmptyState
                icon={Newspaper}
                title="No articles found"
                description="No articles match your search or category. Try a different term."
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setCategory("All");
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </div>
          )}

          {!loading && !error && visible.length > 0 && (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((article, index) => (
                <Reveal key={article.id} delay={(index % PAGE_SIZE) * 70}>
                  <NewsCard article={article} index={index} />
                </Reveal>
              ))}
            </div>
          )}

          <Pagination
            page={safePage}
            totalPages={totalPages}
            onChange={setPage}
            className="mt-10"
          />
        </div>
      </section>
    </>
  );
}
