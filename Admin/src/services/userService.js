import { createResourceService } from "./resourceService";
import { adminUsers } from "../data/mockData";
import { post, USE_MOCK, mockRequest } from "./api";

const base = createResourceService("/admin/users", adminUsers);

export const userService = {
  ...base,

  resetPassword: (id) =>
    USE_MOCK
      ? mockRequest(
          {
            message: "Password reset link sent (placeholder).",
          },
          500,
        )
      : post(`/admin/users/${id}/reset-password`),
};

export const roleService = createResourceService("/admin/roles", []);

export const activityLogService = createResourceService(
  "/admin/logs",
  [],
);

export default userService;
