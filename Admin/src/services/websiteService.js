import { createDocumentService } from "./resourceService";

import { homepage, navigation, footer, seo } from "../data/mockData";

/*
 * Website CMS endpoints
 *
 * Backend:
 * GET/PUT/PATCH /admin/website/:key
 *
 * Supported keys:
 * homepage
 * navigation
 * footer
 * seo
 * about
 * mission
 * vision
 * values
 * leadership
 * contact
 */

export const homepageService = createDocumentService(
  "/admin/website/homepage",
  homepage,
);

export const navigationService = createDocumentService(
  "/admin/website/navigation",
  navigation,
);

export const footerService = createDocumentService(
  "/admin/website/footer",
  footer,
);

export const seoService = createDocumentService("/admin/website/seo", seo);

export const websiteService = {
  homepageService,
  navigationService,
  footerService,
  seoService,
};

export default websiteService;
