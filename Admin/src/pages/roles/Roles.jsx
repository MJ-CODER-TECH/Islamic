import { useMemo, useState } from "react";
import { ShieldCheck, LockKeyhole } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Badge from "../../components/common/Badge";
import { LoadingState } from "../../components/common/States";

import { PERMISSION_ACTIONS, PERMISSION_MODULES } from "../../utils/constants";
import { cn } from "../../utils/cn";

/**
 * Backend roles from:
 * constants/roles.js
 *
 * super_admin
 * content_manager
 * editor
 * media_manager
 * event_manager
 */

const ROLES = [
  "super_admin",
  "content_manager",
  "editor",
  "media_manager",
  "event_manager",
];

/**
 * Exact backend permission values from:
 * constants/permissions.js
 */
const ROLE_PERMISSIONS = {
  super_admin: [
    "quran.read",
    "quran.create",
    "quran.update",
    "quran.delete",

    "content.read",
    "content.create",
    "content.update",
    "content.delete",
    "content.publish",

    "lectures.read",
    "lectures.create",
    "lectures.update",
    "lectures.delete",

    "news.read",
    "news.create",
    "news.update",
    "news.delete",
    "news.publish",

    "events.read",
    "events.create",
    "events.update",
    "events.delete",
    "events.publish",

    "media.read",
    "media.create",
    "media.update",
    "media.delete",

    "website.read",
    "website.update",

    "app.read",
    "app.update",
    "app.notify",

    "users.read",
    "users.create",
    "users.update",
    "users.delete",

    "settings.read",
    "settings.update",

    "logs.read",
  ],

  content_manager: [
    "quran.read",
    "quran.create",
    "quran.update",
    "quran.delete",

    "content.read",
    "content.create",
    "content.update",
    "content.delete",
    "content.publish",

    "lectures.read",
    "lectures.create",
    "lectures.update",
    "lectures.delete",

    "news.read",
    "news.create",
    "news.update",
    "news.delete",
    "news.publish",

    "events.read",
    "events.create",
    "events.update",
    "events.delete",
    "events.publish",

    "media.read",
    "media.create",
    "media.update",

    "website.read",
    "website.update",

    "app.read",
    "app.update",
    "app.notify",

    "settings.read",
  ],

  editor: [
    "quran.read",

    "content.read",
    "content.create",
    "content.update",

    "lectures.read",
    "lectures.create",
    "lectures.update",

    "news.read",
    "news.create",
    "news.update",

    "events.read",
    "events.create",
    "events.update",

    "media.read",
    "media.create",

    "website.read",
    "app.read",
  ],

  media_manager: [
    "quran.read",

    "content.read",

    "lectures.read",
    "lectures.create",
    "lectures.update",

    "news.read",

    "events.read",

    "media.read",
    "media.create",
    "media.update",
    "media.delete",

    "website.read",
    "app.read",
  ],

  event_manager: [
    "quran.read",

    "content.read",

    "lectures.read",

    "news.read",

    "events.read",
    "events.create",
    "events.update",
    "events.delete",
    "events.publish",

    "media.read",
    "media.create",

    "website.read",
    "app.read",
    "app.notify",
  ],
};

const ROLE_DESCRIPTIONS = {
  super_admin: "Full system access across all administrative modules.",

  content_manager:
    "Manages Quran, content, lectures, news, events and selected platform settings.",

  editor:
    "Creates and updates editorial content without delete or publish privileges.",

  media_manager: "Manages media assets and creates or updates lecture content.",

  event_manager: "Manages events, related media and application notifications.",
};

const ROLE_LABELS = {
  super_admin: "Super Admin",
  content_manager: "Content Manager",
  editor: "Editor",
  media_manager: "Media Manager",
  event_manager: "Event Manager",
};

/**
 * Convert backend permission/module names into readable UI labels.
 *
 * Example:
 * quran -> Quran
 * content_manager -> Content Manager
 */
const formatLabel = (value) => {
  if (!value) return "";

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

/**
 * Backend permission constants are authoritative.
 *
 * These fallback arrays are only used if the frontend constants
 * are not perfectly aligned.
 */
const ACTIONS = Array.isArray(PERMISSION_ACTIONS)
  ? PERMISSION_ACTIONS
  : ["read", "create", "update", "delete", "publish", "notify"];

const MODULES = Array.isArray(PERMISSION_MODULES)
  ? PERMISSION_MODULES
  : [
      "quran",
      "content",
      "lectures",
      "news",
      "events",
      "media",
      "website",
      "app",
      "users",
      "settings",
      "logs",
    ];

const getPermissionKey = (module, action) => {
  return `${String(module).toLowerCase()}.${String(action).toLowerCase()}`;
};

const getRolePermissions = (role) => {
  return ROLE_PERMISSIONS[role] || [];
};

export function Roles() {
  const [activeRole, setActiveRole] = useState("super_admin");

  /**
   * No backend request here.
   *
   * Roles are currently defined statically in:
   * constants/roles.js
   *
   * There is no Role MongoDB model / Role CRUD API in the backend
   * code provided so far.
   */
  const loading = false;

  const permissions = useMemo(
    () => getRolePermissions(activeRole),
    [activeRole],
  );

  const permissionSet = useMemo(() => new Set(permissions), [permissions]);

  const permissionCount = permissions.length;

  const totalPermissionSlots = MODULES.reduce((total, module) => {
    const moduleActions = ACTIONS.filter((action) => {
      return permissionSet.has(getPermissionKey(module, action));
    });

    return total + moduleActions.length;
  }, 0);

  if (loading) {
    return <LoadingState label="Loading roles…" />;
  }

  return (
    <>
      <PageHeader
        title="Roles & Permissions"
        description="View the backend-defined RBAC roles and the permissions granted to each role."
      />

      <div className="grid gap-4 lg:grid-cols-4">
        {/* =====================================================
            ROLE LIST
        ====================================================== */}

        <Card className="lg:col-span-1">
          <CardHeader
            icon={ShieldCheck}
            title="Roles"
            description={`${ROLES.length} system roles`}
          />

          <div className="divide-y divide-slate-100">
            {ROLES.map((role) => {
              const rolePermissions = getRolePermissions(role);

              const isActive = activeRole === role;

              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setActiveRole(role)}
                  className={cn(
                    "w-full px-4 py-3 text-left transition",
                    isActive ? "bg-emerald-50" : "hover:bg-slate-50",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p
                        className={cn(
                          "text-sm font-semibold",
                          isActive ? "text-emerald-900" : "text-forest-900",
                        )}
                      >
                        {ROLE_LABELS[role] || formatLabel(role)}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {ROLE_DESCRIPTIONS[role]}
                      </p>
                    </div>

                    {role === "super_admin" && (
                      <Badge tone="gold">system</Badge>
                    )}
                  </div>

                  <div className="mt-2 text-[11px] text-slate-400">
                    {rolePermissions.length} permission
                    {rolePermissions.length === 1 ? "" : "s"}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* =====================================================
            PERMISSION MATRIX
        ====================================================== */}

        <Card className="lg:col-span-3">
          <CardHeader
            icon={ShieldCheck}
            title={`${ROLE_LABELS[activeRole]} permissions`}
            description={ROLE_DESCRIPTIONS[activeRole]}
            actions={
              <Badge tone={activeRole === "super_admin" ? "gold" : "green"}>
                {permissionCount} granted
              </Badge>
            }
          />

          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-ivory/60">
                    <th
                      scope="col"
                      className="sticky left-0 z-10 bg-ivory/60 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Module
                    </th>

                    {ACTIONS.map((action) => (
                      <th
                        key={action}
                        scope="col"
                        className="px-3 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        {formatLabel(action)}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {MODULES.map((module) => {
                    const normalizedModule = String(module).toLowerCase();

                    return (
                      <tr
                        key={module}
                        className="border-b border-slate-50 last:border-0"
                      >
                        <th
                          scope="row"
                          className="sticky left-0 bg-white px-4 py-3 text-sm font-medium text-forest-900"
                        >
                          {formatLabel(module)}
                        </th>

                        {ACTIONS.map((action) => {
                          const permission = getPermissionKey(
                            normalizedModule,
                            action,
                          );

                          const allowed = permissionSet.has(permission);

                          return (
                            <td
                              key={`${module}-${action}`}
                              className="px-3 py-3 text-center"
                            >
                              <span
                                className={cn(
                                  "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                                  allowed
                                    ? "bg-emerald-100 text-emerald-700"
                                    : "bg-slate-100 text-slate-300",
                                )}
                                title={permission}
                              >
                                {allowed ? "✓" : "—"}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardBody>

          <div className="border-t border-slate-100 px-4 py-3">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-700">
                  ✓
                </span>
                Permission granted
              </span>

              <span className="inline-flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-300">
                  —
                </span>
                Permission not granted
              </span>

              <span className="inline-flex items-center gap-2">
                <LockKeyhole size={14} />
                Backend enforced
              </span>
            </div>
          </div>
        </Card>

        {/* =====================================================
            INFORMATION
        ====================================================== */}

        <Card className="lg:col-span-4">
          <CardBody>
            <div className="flex gap-3">
              <ShieldCheck
                size={20}
                className="mt-0.5 shrink-0 text-emerald-600"
              />

              <div>
                <p className="text-sm font-semibold text-forest-900">
                  RBAC is enforced by the backend
                </p>

                <p className="mt-1 text-sm leading-6 text-slate-500">
                  These permissions come from the backend role definitions. The
                  admin panel only displays the effective role permissions;
                  changing a checkbox here does not bypass backend
                  authorization.
                </p>

                {activeRole === "super_admin" && (
                  <p className="mt-2 text-xs font-medium text-amber-700">
                    Super Admin receives all permissions defined in the backend.
                  </p>
                )}
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </>
  );
}

export default Roles;
