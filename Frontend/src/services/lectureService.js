// Lectures & audio service.
// Backend public endpoints:
//   GET /api/v1/public/lectures
//   GET /api/v1/public/lectures/:slug

import { lectures, getLectureBySlug } from "../data/lectures.js";

import { api, API_READY, localDelay } from "./api.js";

export async function getLectures({ category = "All", search = "" } = {}) {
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
      query ? `/public/lectures?${query}` : "/public/lectures",
    );

    // Backend response:
    // {
    //   success: true,
    //   data: [...],
    //   meta: {...}
    // }
    return response?.data ?? [];
  }

  await localDelay(200);

  let result = [...lectures];

  if (category !== "All") {
    result = result.filter((lecture) => lecture.category === category);
  }

  if (search) {
    const q = search.trim().toLowerCase();

    result = result.filter(
      (lecture) =>
        lecture.title?.toLowerCase().includes(q) ||
        lecture.speaker?.toLowerCase().includes(q) ||
        lecture.series?.toLowerCase().includes(q),
    );
  }

  return result;
}

export async function getLecture(slug) {
  if (API_READY) {
    const response = await api.get(`/public/lectures/${slug}`);

    return response?.data ?? null;
  }

  await localDelay(100);

  return getLectureBySlug(slug);
}
