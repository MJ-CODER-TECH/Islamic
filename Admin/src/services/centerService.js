import { createResourceService } from "./resourceService";
import { centers, leadership } from "../data/mockData";

export const centerService = createResourceService("/admin/centers", centers);

// Leadership is managed through Website CMS
export const leadershipService = createResourceService(
  "/admin/website/leadership",
  leadership,
);

export const organizationService = {
  async getSection(key) {
    const response = await import("./api").then(({ get }) =>
      get(`/admin/website/${key}`),
    );

    return response?.data ?? response;
  },

  async updateSection(key, payload) {
    const response = await import("./api").then(({ put }) =>
      put(`/admin/website/${key}`, payload),
    );

    return response?.data ?? response;
  },

  async saveSection(key, payload) {
    return this.updateSection(key, payload);
  },
};

export default centerService;
