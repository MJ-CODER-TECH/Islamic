import { Download, Save, Smartphone, Apple } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import Card, {
  CardBody,
  CardFooter,
  CardHeader,
} from "../../components/common/Card";
import Button from "../../components/common/Button";
import StatCard from "../../components/common/StatCard";
import { Input } from "../../components/forms/FormControls";
import {
  LoadingState,
  PlaceholderNotice,
} from "../../components/common/States";
import useDocument from "../../hooks/useDocument";
import { appSettingsService } from "../../services/appService";
import { useToast } from "../../context/ToastContext";

const DEFAULT_SETTINGS = {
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
};

export function AppDownloads() {
  const { data, setField, loading, saving, save } = useDocument(
    appSettingsService,
    DEFAULT_SETTINGS,
  );

  const toast = useToast();

  if (loading) {
    return <LoadingState label="Loading app download information…" />;
  }

  const latestVersion = data?.latestVersion || {};
  const minimumSupportedVersion = data?.minimumSupportedVersion || {};

  const onSave = async () => {
    try {
      await save();
      toast.success("App download information saved.");
    } catch (error) {
      toast.error(error?.message || "Failed to save app download information.");
    }
  };

  return (
    <>
      <PageHeader
        title="App Downloads"
        description="Manage the official Android and iOS store links and published app version information."
        actions={
          <Button icon={Save} loading={saving} onClick={onSave}>
            Save changes
          </Button>
        }
      />

      <PlaceholderNotice className="mb-4">
        Download analytics are not currently provided by the backend. This page
        therefore shows only persisted app-store information and version
        settings from <code>/app/settings</code>.
      </PlaceholderNotice>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Android"
          value={latestVersion.android || "—"}
          icon={Smartphone}
          hint={
            latestVersion.android
              ? "Latest published version"
              : "Version not configured"
          }
        />

        <StatCard
          label="iOS"
          value={latestVersion.ios || "—"}
          icon={Apple}
          hint={
            latestVersion.ios
              ? "Latest published version"
              : "Version not configured"
          }
        />

        <StatCard
          label="Force update"
          value={data?.forceUpdate ? "ON" : "OFF"}
          icon={Download}
          tone={data?.forceUpdate ? "gold" : undefined}
          hint={
            data?.forceUpdate
              ? "Minimum version is enforced"
              : "Normal update flow"
          }
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Android app"
            description="Google Play Store information"
          />

          <CardBody className="space-y-4">
            <Input
              label="Google Play Store URL"
              placeholder="https://play.google.com/store/apps/..."
              value={data?.playStoreUrl || ""}
              onChange={(e) => setField("playStoreUrl", e.target.value)}
            />

            <Input
              label="Latest Android version"
              placeholder="1.0.0"
              value={latestVersion.android || ""}
              onChange={(e) =>
                setField("latestVersion", {
                  ...latestVersion,
                  android: e.target.value,
                })
              }
            />

            <Input
              label="Minimum supported Android version"
              placeholder="1.0.0"
              value={minimumSupportedVersion.android || ""}
              onChange={(e) =>
                setField("minimumSupportedVersion", {
                  ...minimumSupportedVersion,
                  android: e.target.value,
                })
              }
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="iOS app"
            description="Apple App Store information"
          />

          <CardBody className="space-y-4">
            <Input
              label="Apple App Store URL"
              placeholder="https://apps.apple.com/..."
              value={data?.appStoreUrl || ""}
              onChange={(e) => setField("appStoreUrl", e.target.value)}
            />

            <Input
              label="Latest iOS version"
              placeholder="1.0.0"
              value={latestVersion.ios || ""}
              onChange={(e) =>
                setField("latestVersion", {
                  ...latestVersion,
                  ios: e.target.value,
                })
              }
            />

            <Input
              label="Minimum supported iOS version"
              placeholder="1.0.0"
              value={minimumSupportedVersion.ios || ""}
              onChange={(e) =>
                setField("minimumSupportedVersion", {
                  ...minimumSupportedVersion,
                  ios: e.target.value,
                })
              }
            />
          </CardBody>

          <CardFooter>
            <Button icon={Save} loading={saving} onClick={onSave}>
              Save changes
            </Button>
          </CardFooter>
        </Card>
      </div>

      <Card className="mt-4">
        <CardHeader
          title="Download status"
          description="Current mobile application availability"
        />

        <CardBody>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-slate-100 p-2">
                  <Smartphone className="h-5 w-5" />
                </div>

                <div>
                  <p className="font-medium text-slate-900">Android</p>

                  <p className="text-sm text-slate-500">
                    {data?.playStoreUrl
                      ? "Store link configured"
                      : "Store link not configured"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-slate-100 p-2">
                  <Apple className="h-5 w-5" />
                </div>

                <div>
                  <p className="font-medium text-slate-900">iOS</p>

                  <p className="text-sm text-slate-500">
                    {data?.appStoreUrl
                      ? "Store link configured"
                      : "Store link not configured"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardBody>
      </Card>
    </>
  );
}

export default AppDownloads;
