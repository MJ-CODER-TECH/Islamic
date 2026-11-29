import api, { upload as uploadForm } from "./api";

// api.js already adds the token (tokenStorage) and converts errors
// into ApiError with a readable .message, so nothing else is needed here.

const request = async (promise) => {
  const response = await promise;
  return response.data;
};

const toList = (body) => {
  const data = body?.data ?? body;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

const resource = (path) => ({
  list: async (params = { limit: 100 }) =>
    toList(await request(api.get(path, { params }))),

  getById: (id) => request(api.get(`${path}/${id}`)),

  create: (data) => request(api.post(path, data)),

  update: (id, data) => request(api.put(`${path}/${id}`, data)),

  remove: (id) => request(api.delete(`${path}/${id}`)),

  removeMany: (ids) =>
    Promise.all(ids.map((id) => request(api.delete(`${path}/${id}`)))),
});

// Reuse your multipart helper from api.js
const upload = (url, file) => {
  const form = new FormData();
  form.append("file", file);
  return uploadForm(url, form);
};

// ---------------------------------------------------------
// Services (use these with useResource)
// ---------------------------------------------------------

export const bookService = {
  ...resource("/admin/books"),

  uploadCover: (bookId, file) => upload(`/admin/books/${bookId}/cover`, file),

  uploadPdf: (bookId, file) => upload(`/admin/books/${bookId}/pdf`, file),

  publish: (id) => request(api.patch(`/admin/books/${id}/publish`)),
};

export const bookCategoryService = resource("/admin/book-categories");

export const bookChapterService = resource("/admin/book-chapters");

export const bookAudioService = {
  ...resource("/admin/book-audio"),

  // NOTE: your original code used /admin/books/:audioId/audio.
  // Change this path to whatever your backend route really is.
  uploadAudio: (audioId, file) => upload(`/admin/books/${audioId}/audio`, file),
};

// Backwards compatible with your dummy BooksPage
export const booksApi = {
  books: bookService,
  categories: bookCategoryService,
  chapters: bookChapterService,
  audio: bookAudioService,
  uploadCover: bookService.uploadCover,
  uploadPdf: bookService.uploadPdf,
  uploadAudio: bookAudioService.uploadAudio,
  publishBook: bookService.publish,
};

export default api;
