import { createResourceService } from "./resourceService";
import { islamicContent } from "../data/mockData";

/**
 * One content record → published once → consumed by BOTH website and mobile app.
 * The `channels` field decides which consumers receive it.
 * Endpoints: /content
 */
export const contentService = createResourceService(
  "/admin/content",
  islamicContent,
);
export default contentService;
