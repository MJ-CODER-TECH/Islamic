import { createResourceService } from "./resourceService";
import { lectures } from "../data/mockData";

/**
 * Admin Lecture CMS
 *
 * Backend:
 * GET    /api/v1/admin/lectures
 * GET    /api/v1/admin/lectures/:id
 * POST   /api/v1/admin/lectures
 * PUT    /api/v1/admin/lectures/:id
 * PATCH  /api/v1/admin/lectures/:id
 * DELETE /api/v1/admin/lectures/:id
 *
 * Uploads:
 * POST /api/v1/admin/uploads/audio
 * POST /api/v1/admin/uploads/image
 */

export const lectureService = createResourceService(
  "/admin/lectures",
  lectures
);

export default lectureService;
