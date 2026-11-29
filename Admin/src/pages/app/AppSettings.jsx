import React from "react";
import { Save } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, {
  CardBody,
  CardFooter,
  CardHeader,
} from "../../components/common/Card";

import Button from "../../components/common/Button";

import { Input, Toggle, FormGrid } from "../../components/forms/FormControls";

import {
  LoadingState,
  PlaceholderNotice,
} from "../../components/common/States";

import useDocument from "../../hooks/useDocument";
import { appSettingsService } from "../../services/appService";

import { useToast } from "../../context/ToastContext";

export function AppSettings() {
  const { data, setField, loading, saving, save } = useDocument(
    appSettingsService,
    {
      homeSections: [],
      featuredContent: [],
      featuredLectures: [],
      featuredEvents: [],
      banners: [],

      latestVersion: {
        android: "",
        ios: "",
      },

      minimumSupportedVersion: {
        android: "",
        ios: "",
      },

      forceUpdate: false,

      maintenanceMode: false,

      maintenanceMessage: "",

      playStoreUrl: "",

      appStoreUrl: "",
    },
  );

  const toast = useToast();

  if (loading) {
    return <LoadingState label="Loading app settings…" />;
  }

  /**
   * ------------------------------------------------------------
   * VERSION HELPERS
   * ------------------------------------------------------------
   *
   * Backend structure:
   *
   * latestVersion: {
   *   android: "1.0.0",
   *   ios: "1.0.0"
   * }
   *
   * minimumSupportedVersion: {
   *   android: "1.0.0",
   *   ios: "1.0.0"
   * }
   */

  const latestVersion = data?.latestVersion || {
    android: "",
    ios: "",
  };

  const minimumSupportedVersion = data?.minimumSupportedVersion || {
    android: "",
    ios: "",
  };

  /**
   * Update nested latestVersion field.
   */
  const setLatestVersion = (platform, value) => {
    setField("latestVersion", {
      ...latestVersion,
      [platform]: value,
    });
  };

  /**
   * Update nested minimumSupportedVersion field.
   */
  const setMinimumSupportedVersion = (platform, value) => {
    setField("minimumSupportedVersion", {
      ...minimumSupportedVersion,
      [platform]: value,
    });
  };

  /**
   * ------------------------------------------------------------
   * SAVE
   * ------------------------------------------------------------
   */

  const onSave = async () => {
    try {
      await save();

      toast.success("App settings saved successfully.");
    } catch (error) {
      console.error("Failed to save app settings:", error);

      toast.error(error?.message || "Failed to save app settings.");
    }
  };

  return (
    <>
      <PageHeader
        title="App Settings"
        description="Manage mobile app versions, maintenance mode and official store links."
        actions={
          <Button icon={Save} loading={saving} onClick={onSave}>
            Save changes
          </Button>
        }
      />

      <PlaceholderNotice className="mb-4">
        These settings are persisted through <code>GET/PUT /app/settings</code>.
        The mobile application uses them for version checks, force updates,
        maintenance mode and official store links.
      </PlaceholderNotice>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* ======================================================
            VERSION CONTROL
        ====================================================== */}

        <Card>
          <CardHeader title="Version control" />

          <CardBody className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Latest version
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Current version available for users on each platform.
              </p>
            </div>

            <FormGrid>
              <Input
                label="Android latest version"
                placeholder="1.0.0"
                value={latestVersion.android || ""}
                onChange={(e) => setLatestVersion("android", e.target.value)}
              />

              <Input
                label="iOS latest version"
                placeholder="1.0.0"
                value={latestVersion.ios || ""}
                onChange={(e) => setLatestVersion("ios", e.target.value)}
              />
            </FormGrid>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Minimum supported version
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Versions below these values can be blocked when force update is
                enabled.
              </p>
            </div>

            <FormGrid>
              <Input
                label="Android minimum version"
                placeholder="1.0.0"
                value={minimumSupportedVersion.android || ""}
                onChange={(e) =>
                  setMinimumSupportedVersion("android", e.target.value)
                }
              />

              <Input
                label="iOS minimum version"
                placeholder="1.0.0"
                value={minimumSupportedVersion.ios || ""}
                onChange={(e) =>
                  setMinimumSupportedVersion("ios", e.target.value)
                }
              />
            </FormGrid>

            <Toggle
              label="Force update"
              description="Users below the minimum supported version must update before continuing."
              checked={Boolean(data?.forceUpdate)}
              onChange={(value) => setField("forceUpdate", value)}
            />
          </CardBody>

          <CardFooter>
            <Button icon={Save} loading={saving} onClick={onSave}>
              Save changes
            </Button>
          </CardFooter>
        </Card>

        {/* ======================================================
            MAINTENANCE MODE
        ====================================================== */}

        <Card>
          <CardHeader title="Maintenance" />

          <CardBody className="space-y-5">
            <Toggle
              label="Maintenance mode"
              description="Shows a maintenance screen inside the mobile app instead of normal content."
              checked={Boolean(data?.maintenanceMode)}
              onChange={(value) => setField("maintenanceMode", value)}
            />

            <div>
              <Input
                label="Maintenance message"
                placeholder="The app is temporarily unavailable. Please try again later."
                value={data?.maintenanceMessage || ""}
                onChange={(e) => setField("maintenanceMessage", e.target.value)}
              />

              <p className="mt-1 text-xs text-slate-400">
                Maximum 500 characters.
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-900">
                Maintenance mode
              </p>

              <p className="mt-1 text-xs leading-5 text-amber-700">
                Enable this only when you want the mobile application to show
                the maintenance state instead of regular application content.
              </p>
            </div>
          </CardBody>

          <CardFooter>
            <Button icon={Save} loading={saving} onClick={onSave}>
              Save changes
            </Button>
          </CardFooter>
        </Card>

        {/* ======================================================
            STORE LINKS
        ====================================================== */}

        <Card className="lg:col-span-2">
          <CardHeader title="Official store links" />

          <CardBody className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Android</h3>

              <p className="mt-1 text-xs text-slate-500">
                Official Google Play Store listing for the Sunni Dawate Islami
                mobile application.
              </p>
            </div>

            <Input
              label="Google Play Store URL"
              placeholder="https://play.google.com/store/apps/..."
              value={data?.playStoreUrl || ""}
              onChange={(e) => setField("playStoreUrl", e.target.value)}
            />

            <div className="border-t border-slate-200 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">Apple</h3>

              <p className="mt-1 text-xs text-slate-500">
                Official Apple App Store listing for the Sunni Dawate Islami
                mobile application.
              </p>
            </div>

            <Input
              label="Apple App Store URL"
              placeholder="https://apps.apple.com/..."
              value={data?.appStoreUrl || ""}
              onChange={(e) => setField("appStoreUrl", e.target.value)}
            />

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs leading-5 text-slate-500">
                Leave these fields empty until the official Play Store and App
                Store listings are published. Do not add unverified or temporary
                URLs.
              </p>
            </div>
          </CardBody>

          <CardFooter>
            <Button icon={Save} loading={saving} onClick={onSave}>
              Save changes
            </Button>
          </CardFooter>
        </Card>

        {/* ======================================================
            UPDATE BEHAVIOUR
        ====================================================== */}

        <Card className="lg:col-span-2">
          <CardHeader title="Update behaviour" />

          <CardBody>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm font-semibold text-slate-900">
                  Latest version
                </div>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Tells the mobile app which version is currently available.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm font-semibold text-slate-900">
                  Minimum version
                </div>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Defines the oldest supported Android and iOS versions.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-sm font-semibold text-slate-900">
                  Force update
                </div>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  When enabled, unsupported app versions should be prevented
                  from continuing.
                </p>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </>
  );
}

export default AppSettings;
