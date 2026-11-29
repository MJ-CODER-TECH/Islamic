import { createResourceService } from "./resourceService";
import { post } from "./api";
import { news } from "../data/mockData";

/**
 * Admin News CMS
 *
 * Backend:
 * GET    /api/v1/admin/news
 * GET    /api/v1/admin/news/:id
 * POST   /api/v1/admin/news
 * PUT    /api/v1/admin/news/:id
 * PATCH  /api/v1/admin/news/:id
 * DELETE /api/v1/admin/news/:id
 *
 * Workflow:
 * POST /api/v1/admin/news/:id/publish
 * POST /api/v1/admin/news/:id/unpublish
 * POST /api/v1/admin/news/:id/archive
 *
 * Image:
 * POST /api/v1/admin/uploads/image
 */

const base = createResourceService("/admin/news", news);

export const newsService = {
  ...base,

  async publish(id) {
    return post(`/admin/news/${id}/publish`);
  },

  async unpublish(id) {
    return post(`/admin/news/${id}/unpublish`);
  },

  async archive(id) {
    return post(`/admin/news/${id}/archive`);
  },
};

export default newsService;
