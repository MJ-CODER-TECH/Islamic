// ------------------------------------------------------------
// fetchAllPages
//
// Backend list endpoints are paginated (default page size is small),
// so a single call only returns the first page and the rest of the
// data looks "cut". This helper keeps requesting pages until the
// backend has nothing new to give.
//
// Usage:
//   const items = await fetchAllPages((params) => api.list(id, params));
//
// `fetchPage` receives { page, limit } and must forward them to the
// backend as query params (?page=1&limit=100).
// ------------------------------------------------------------

const DEFAULT_LIMIT = 100;
const MAX_PAGES = 100;

// Accepts: [..] | { data: [..] } | { data: { items: [..] } } | { items/ayahs/verses/surahs: [..] }
const extractList = (response) => {
  if (Array.isArray(response)) return response;

  const candidates = [
    response?.data,
    response?.data?.items,
    response?.data?.ayahs,
    response?.data?.verses,
    response?.data?.surahs,
    response?.items,
    response?.ayahs,
    response?.verses,
    response?.surahs,
    response?.results,
  ];

  return candidates.find(Array.isArray) || [];
};

const itemKey = (item, index) =>
  item?.id ??
  item?._id ??
  item?.ayahNumber ??
  item?.number ??
  item?.verseNumber ??
  `idx-${index}`;

export async function fetchAllPages(fetchPage, { limit = DEFAULT_LIMIT } = {}) {
  const all = [];
  const seen = new Set();

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const response = await fetchPage({ page, limit });
    const list = extractList(response);

    if (!list.length) break;

    let added = 0;

    list.forEach((item, index) => {
      const key = itemKey(item, all.length + index);

      if (!seen.has(key)) {
        seen.add(key);
        all.push(item);
        added += 1;
      }
    });

    // Backend ignored `page` (returned the same data) or nothing new.
    if (added === 0) break;
  }

  return all;
}

export default fetchAllPages;
