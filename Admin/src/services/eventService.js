import { createResourceService } from "./resourceService";
import { events } from "../data/mockData";

/**
 * Admin Events & Programs CMS
 *
 * Backend:
 * GET    /api/v1/admin/events
 * GET    /api/v1/admin/events/:id
 * POST   /api/v1/admin/events
 * PUT    /api/v1/admin/events/:id
 * PATCH  /api/v1/admin/events/:id
 * DELETE /api/v1/admin/events/:id
 *
 * Event fields:
 * title
 * slug
 * description
 * image
 * startDate
 * endDate
 * startTime
 * endTime
 * location
 * address
 * city
 * organizer
 * category
 * registrationUrl
 * status
 * featured
 * publishedAt
 */

export const eventService = createResourceService("/admin/events", events);

export default eventService;
