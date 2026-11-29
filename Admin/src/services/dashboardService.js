import { get } from "./api";

export const dashboardService = {
  getStats: () => get("/admin/dashboard/stats"),
  getRecentLogs: (params = {}) => get("/admin/logs", params),
  getContentOverTime: (range = "30d") =>
    get("/admin/dashboard/content-over-time", { range }),
};


export default dashboardService;
