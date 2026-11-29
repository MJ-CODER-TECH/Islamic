// News & updates service.
//
// Backend:
//   GET /api/v1/public/news?category=...
//   GET /api/v1/public/news/:slug

import { articles, getArticleBySlug, featuredArticle } from "../data/news.js";

import { api, API_READY, localDelay } from "./api.js";

export async function getArticles({ category = "All", search = "" } = {}) {
  if (API_READY) {
    const params = new URLSearchParams();

    if (category !== "All") {
      params.set("category", category);
    }

    if (search) {
      params.set("search", search);
    }

    const query = params.toString();

    const response = await api.get(
      query ? `/public/news?${query}` : "/public/news",
    );

    return response?.data ?? [];
  }

  await localDelay(200);

  let result = [...articles];

  if (category !== "All") {
    result = result.filter((article) => article.category === category);
  }

  if (search) {
    const q = search.trim().toLowerCase();

    result = result.filter(
      (article) =>
        article.title?.toLowerCase().includes(q) ||
        article.excerpt?.toLowerCase().includes(q),
    );
  }

  return result;
}

export async function getArticle(slug) {
  if (API_READY) {
    const response = await api.get(`/public/news/${slug}`);

    return response?.data ?? null;
  }

  await localDelay(150);

  return getArticleBySlug(slug);
}

export async function getFeaturedArticle() {
  if (API_READY) {
    // There is no /public/news/featured route
    // in the current backend public.routes.js.
    //
    // Get published news and select the featured item
    // on the frontend.
    const response = await api.get("/public/news");

    const items = response?.data ?? [];

    return (
      items.find((article) => article.featured === true) || items[0] || null
    );
  }

  await localDelay(100);

  return featuredArticle;
}
