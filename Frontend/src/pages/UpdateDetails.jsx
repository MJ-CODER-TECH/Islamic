
import { useMemo } from "react";
import { useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  User,
  Clock,
  Share2,
  Newspaper,
  ArrowRight,
  Image as ImageIcon,
} from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";
import {
  getArticle,
  getArticles,
} from "../services/newsService.js";
import { useAsync } from "../hooks/useAsync.js";
import { formatDate } from "../utils/helpers.js";
import { useToast } from "../context/ToastContext.jsx";

import {
  Breadcrumb,
  Button,
  Badge,
  Spinner,
  EmptyState,
  Reveal,
} from "../components/common/ui.jsx";

import NewsCard from "../components/news/NewsCard.jsx";

/* ============================================================
   Helpers
============================================================ */

const getArticleId = (article) => {
  return article?._id || article?.id || null;
};

const getArticleDate = (article) => {
  return (
    article?.publishedAt ||
    article?.date ||
    article?.createdAt ||
    null
  );
};

const getArticleReadTime = (article) => {
  if (article?.readTime) {
    return article.readTime;
  }

  /*
   * Backend does not currently return readTime.
   * Calculate a simple estimate from the text content.
   */
  const source = String(article?.content || "").replace(
    /<[^>]*>/g,
    " ",
  );

  const words = source
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  if (!words) {
    return "2 min read";
  }

  return `${Math.max(1, Math.ceil(words / 200))} min read`;
};

const getCategory = (article) => {
  return (
    article?.category ||
    article?.type ||
    "general"
  );
};

const getAuthor = (article) => {
  return (
    article?.author ||
    article?.createdBy?.name ||
    "Sunni Dawate Islami"
  );
};

const getImageUrl = (article) => {
  return (
    article?.featuredImage ||
    article?.image ||
    article?.thumbnail ||
    article?.imageUrl ||
    null
  );
};

/*
 * Backend can return localhost URLs during development.
 * This keeps the URL working when the public website is opened
 * through another device on the same network.
 */
const normalizeLocalhostUrl = (value) => {
  if (!value || typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  if (
    !/^https?:\/\/localhost(?::\d+)?/i.test(
      trimmed,
    )
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);

    return `${window.location.protocol}//${window.location.hostname}:${parsed.port}${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return trimmed;
  }
};

/*
 * The admin stores article content as HTML.
 *
 * We intentionally allow only presentation-oriented tags and
 * attributes that are useful for article content.
 *
 * This prevents arbitrary scripts/events from being injected
 * while still allowing:
 * div, p, headings, lists, bold, italic, links, etc.
 */
const sanitizeArticleHtml = (html) => {
  if (!html) {
    return "";
  }

  const parser = new DOMParser();
  const document = parser.parseFromString(
    String(html),
    "text/html",
  );

  const allowedTags = new Set([
    "P",
    "BR",
    "DIV",
    "SPAN",
    "STRONG",
    "B",
    "EM",
    "I",
    "U",
    "UL",
    "OL",
    "LI",
    "H1",
    "H2",
    "H3",
    "H4",
    "BLOCKQUOTE",
    "A",
  ]);

  const allowedAttributes = new Set([
    "href",
    "target",
    "rel",
    "dir",
    "lang",
  ]);

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_ELEMENT,
  );

  const elements = [];

  let current = walker.nextNode();

  while (current) {
    elements.push(current);
    current = walker.nextNode();
  }

  elements.forEach((element) => {
    if (!allowedTags.has(element.tagName)) {
      /*
       * Keep the text/content but remove the unsafe element.
       */
      element.replaceWith(
        ...Array.from(element.childNodes),
      );

      return;
    }

    Array.from(element.attributes).forEach(
      (attribute) => {
        const name = attribute.name.toLowerCase();

        if (!allowedAttributes.has(name)) {
          element.removeAttribute(
            attribute.name,
          );
        }
      },
    );

    if (element.tagName === "A") {
      const href =
        element.getAttribute("href") || "";

      /*
       * Only allow http/https/mailto links.
       */
      if (
        !/^https?:\/\//i.test(href) &&
        !/^mailto:/i.test(href)
      ) {
        element.removeAttribute("href");
      } else {
        element.setAttribute(
          "target",
          "_blank",
        );

        element.setAttribute(
          "rel",
          "noopener noreferrer",
        );
      }
    }
  });

  return document.body.innerHTML;
};

/* ============================================================
   Article body
============================================================ */

function ArticleBody({ article }) {
  const html = useMemo(() => {
    /*
     * Backend content is already HTML.
     */
    if (typeof article?.content === "string") {
      return sanitizeArticleHtml(
        article.content,
      );
    }

    /*
     * Compatibility with older/local mock data
     * where content may still be an array.
     */
    if (Array.isArray(article?.content)) {
      return article.content
        .map(
          (paragraph) =>
            `<p>${String(paragraph)}</p>`,
        )
        .join("");
    }

    return "";
  }, [article]);

  if (!html) {
    return (
      <p className="text-sm text-muted">
        No article content is available.
      </p>
    );
  }

  return (
    <div
      className="prose-article"
      dangerouslySetInnerHTML={{
        __html: html,
      }}
    />
  );
}

/* ============================================================
   Main Page
============================================================ */

export default function UpdateDetails() {
  const { slug } = useParams();

  const {
    data: article,
    loading,
    error,
  } = useAsync(
    () => getArticle(slug),
    [slug],
  );

  const {
    data: allArticles,
  } = useAsync(
    () => getArticles(),
    [],
  );

  const { toast } = useToast();

  /* ----------------------------------------------------------
     SEO
  ---------------------------------------------------------- */

  useSEO({
    title:
      article?.title || "Article",

    description:
      article?.excerpt ||
      "Article from Sunni Dawate Islami.",
  });

  /* ----------------------------------------------------------
     Loading
  ---------------------------------------------------------- */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  /* ----------------------------------------------------------
     Error / Not Found
  ---------------------------------------------------------- */

  if (error || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20">
        <EmptyState
          icon={Newspaper}
          title="Article not found"
          description={
            error?.message ||
            "This article may have been removed or the link is incorrect."
          }
          action={
            <Button
              to="/updates"
              variant="outline"
            >
              <ArrowLeft
                className="h-4 w-4"
                aria-hidden="true"
              />
              Back to updates
            </Button>
          }
        />
      </div>
    );
  }

  /* ----------------------------------------------------------
     Normalized article values
  ---------------------------------------------------------- */

  const articleId =
    getArticleId(article);

  const articleDate =
    getArticleDate(article);

  const category =
    getCategory(article);

  const author =
    getAuthor(article);

  const readTime =
    getArticleReadTime(article);

  const imageUrl =
    normalizeLocalhostUrl(
      getImageUrl(article),
    );

  /* ----------------------------------------------------------
     Related articles
  ---------------------------------------------------------- */

  const related = (
    Array.isArray(allArticles)
      ? allArticles
      : []
  )
    .filter((item) => {
      const itemId =
        getArticleId(item);

      const sameArticle =
        articleId &&
        itemId &&
        String(itemId) ===
          String(articleId);

      const sameCategory =
        String(
          getCategory(item),
        ).toLowerCase() ===
        String(category).toLowerCase();

      return (
        !sameArticle &&
        sameCategory
      );
    })
    .slice(0, 3);

  /* ----------------------------------------------------------
     Share
  ---------------------------------------------------------- */

  const share = async () => {
    const url =
      window.location.href;

    if (
      typeof navigator.share ===
      "function"
    ) {
      try {
        await navigator.share({
          title: article.title,
          url,
        });
      } catch {
        /*
         * User cancelled native share.
         */
      }

      return;
    }

    if (
      navigator.clipboard &&
      typeof navigator.clipboard
        .writeText === "function"
    ) {
      try {
        await navigator.clipboard.writeText(
          url,
        );

        toast.info(
          "Link copied to clipboard.",
        );

        return;
      } catch {
        /*
         * Fall through to URL toast.
         */
      }
    }

    toast.info(url);
  };

  return (
    <>
      {/* ======================================================
          ARTICLE HEADER
      ======================================================= */}

      <header className="relative overflow-hidden bg-brand-950 pattern-stars-light">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <Breadcrumb
            items={[
              {
                label: "Home",
                to: "/",
              },
              {
                label: "Updates",
                to: "/updates",
              },
              {
                label: article.title,
              },
            ]}
          />

          <Reveal>
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="gold">
                {category}
              </Badge>

              <Badge variant="light">
                {readTime}
              </Badge>
            </div>

            <h1 className="mt-5 max-w-4xl font-display text-4xl font-semibold leading-tight text-white sm:text-5xl">
              {article.title}
            </h1>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/65">
              <span className="flex items-center gap-2">
                <User
                  className="h-4 w-4 text-gold-300"
                  aria-hidden="true"
                />

                {author}
              </span>

              {articleDate && (
                <span className="flex items-center gap-2">
                  <CalendarDays
                    className="h-4 w-4 text-gold-300"
                    aria-hidden="true"
                  />

                  {formatDate(
                    articleDate,
                  )}
                </span>
              )}

              <span className="flex items-center gap-2">
                <Clock
                  className="h-4 w-4 text-gold-300"
                  aria-hidden="true"
                />

                {readTime}
              </span>
            </div>
          </Reveal>
        </div>
      </header>

      {/* ======================================================
          FEATURED IMAGE
      ======================================================= */}

      {imageUrl && (
        <section className="bg-parchment">
          <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
            <Reveal>
              <figure className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_20px_60px_-30px_rgba(13,42,36,0.35)]">
                <img
                  src={imageUrl}
                  alt={
                    article.title ||
                    "Article featured image"
                  }
                  className="block max-h-[620px] w-full object-cover"
                  loading="eager"
                  decoding="async"
                />

                <figcaption className="flex items-center gap-2 border-t border-line px-4 py-3 text-xs text-muted">
                  <ImageIcon
                    className="h-4 w-4 text-gold-600"
                    aria-hidden="true"
                  />

                  {article.title}
                </figcaption>
              </figure>
            </Reveal>
          </div>
        </section>
      )}

      {/* ======================================================
          ARTICLE BODY
      ======================================================= */}

      <article className="py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            {/* Excerpt */}

            {article.excerpt && (
              <p className="font-display text-2xl italic leading-relaxed text-brand-900">
                {article.excerpt}
              </p>
            )}

            {/* Actual backend HTML */}

            <div className="mt-8">
              <ArticleBody article={article} />
            </div>

            {/* Footer actions */}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
              <Button
                to="/updates"
                variant="outline"
              >
                <ArrowLeft
                  className="h-4 w-4"
                  aria-hidden="true"
                />

                All updates
              </Button>

              <Button
                variant="ghost"
                onClick={share}
              >
                <Share2
                  className="h-4 w-4"
                  aria-hidden="true"
                />

                Share this article
              </Button>
            </div>
          </Reveal>
        </div>
      </article>

      {/* ======================================================
          RELATED ARTICLES
      ======================================================= */}

      {related.length > 0 && (
        <section
          className="bg-white py-14 sm:py-16"
          aria-labelledby="related-articles"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2
              id="related-articles"
              className="font-display text-2xl font-semibold text-ink"
            >
              More in {category}
            </h2>

            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {related.map(
                (item, index) => (
                  <Reveal
                    key={
                      getArticleId(item) ||
                      item.slug ||
                      index
                    }
                    delay={
                      index * 80
                    }
                  >
                    <NewsCard
                      article={item}
                      index={index}
                    />
                  </Reveal>
                ),
              )}
            </div>

            <div className="mt-8">
              <Button
                to="/updates"
                variant="ghost"
              >
                View all updates

                <ArrowRight
                  className="h-4 w-4"
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
