import { useEffect, useState } from "react";
import {
  Bell,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  Plus,
  Save,
  Smartphone,
  Trash2,
  UploadCloud,
  User,
  ShieldCheck,
  Mail,
  CalendarDays,
  CircleCheck,
  Wrench,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, {
  CardBody,
  CardFooter,
  CardHeader,
} from "../../components/common/Card";
import Button from "../../components/common/Button";
import Tabs from "../../components/common/Tabs";
import FileUpload from "../../components/upload/FileUpload";

import {
  Input,
  Textarea,
  Select,
  Toggle,
  FormGrid,
} from "../../components/forms/FormControls";

import { LoadingState } from "../../components/common/States";
import useDocument from "../../hooks/useDocument";
import settingsService from "../../services/settingsService";
import authService from "../../services/authService";
import { upload } from "../../services/api";
import { useToast } from "../../context/ToastContext";

const TABS = [
  {
    value: "home",
    label: "Home",
    icon: Layers,
  },
  {
    value: "banners",
    label: "Banners",
    icon: ImageIcon,
  },
  {
    value: "updates",
    label: "App Update",
    icon: Smartphone,
  },
  {
    value: "maintenance",
    label: "Maintenance",
    icon: Wrench,
  },
  {
    value: "stores",
    label: "Store Links",
    icon: ExternalLink,
  },
  {
    value: "profile",
    label: "Profile",
    icon: User,
  },
];

const HOME_SECTION_TYPES = [
  "featured_content",
  "featured_lectures",
  "featured_events",
  "latest_news",
  "announcements",
  "banners",
  "quran",
  "centers",
  "custom",
];

const emptySettings = {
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
};

const createSection = (order = 0) => ({
  key: `section_${Date.now()}`,
  title: "",
  type: "latest_news",
  enabled: true,
  order,
  itemLimit: 5,
});

const createBanner = (order = 0) => ({
  title: "",
  imageUrl: "",
  linkUrl: "",
  order,
  isActive: true,
  startAt: "",
  endAt: "",
});

const unwrapData = (response) => {
  return response?.data ?? response;
};

const normalizeDateForInput = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const pad = (number) => String(number).padStart(2, "0");

  return `${date.getFullYear()}-${pad(
    date.getMonth() + 1,
  )}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const toISOStringOrUndefined = (value) => {
  if (!value) return undefined;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return undefined;

  return date.toISOString();
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

const getProfileName = (profile) => {
  return (
    profile?.name ||
    profile?.fullName ||
    profile?.displayName ||
    profile?.username ||
    profile?.email ||
    "Admin User"
  );
};

const getProfileEmail = (profile) => {
  return profile?.email || profile?.emailAddress || "—";
};

const getProfileRole = (profile) => {
  return profile?.role || profile?.adminRole || profile?.userRole || "Admin";
};

const getProfileStatus = (profile) => {
  if (profile?.status !== undefined && profile?.status !== null) {
    return profile.status;
  }

  if (profile?.isActive !== undefined) {
    return profile.isActive ? "active" : "inactive";
  }

  return "active";
};

const getProfileId = (profile) => {
  return profile?._id || profile?.id || profile?.userId || "—";
};

const getProfileCreatedAt = (profile) => {
  return profile?.createdAt || profile?.created_at || null;
};

const getProfileUpdatedAt = (profile) => {
  return profile?.updatedAt || profile?.updated_at || null;
};

export function Settings() {
  const { data, setData, loading, saving, save } = useDocument(
    settingsService,
    emptySettings,
  );

  const [tab, setTab] = useState("home");
  const [uploadingBanner, setUploadingBanner] = useState(null);

  // =========================================================
  // CURRENT LOGGED-IN ADMIN PROFILE
  // =========================================================

  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");

  const toast = useToast();

  useEffect(() => {
    if (!data) return;

    setData((current) => ({
      ...emptySettings,
      ...current,

      homeSections: Array.isArray(current.homeSections)
        ? current.homeSections
        : [],

      featuredContent: Array.isArray(current.featuredContent)
        ? current.featuredContent
        : [],

      featuredLectures: Array.isArray(current.featuredLectures)
        ? current.featuredLectures
        : [],

      featuredEvents: Array.isArray(current.featuredEvents)
        ? current.featuredEvents
        : [],

      banners: Array.isArray(current.banners)
        ? current.banners.map((banner) => ({
            ...createBanner(),
            ...banner,
            startAt: normalizeDateForInput(banner.startAt),
            endAt: normalizeDateForInput(banner.endAt),
          }))
        : [],

      latestVersion: {
        ...emptySettings.latestVersion,
        ...(current.latestVersion || {}),
      },

      minimumSupportedVersion: {
        ...emptySettings.minimumSupportedVersion,
        ...(current.minimumSupportedVersion || {}),
      },
    }));

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  // =========================================================
  // LOAD LOGGED-IN PROFILE
  // =========================================================

  useEffect(() => {
    if (tab !== "profile") return;

    let active = true;

    const loadProfile = async () => {
      setProfileLoading(true);
      setProfileError("");

      try {
        const response = await authService.me();

        if (!active) return;

        const result = unwrapData(response);

        /*
         * Supports both:
         *
         * { data: { ...user } }
         *
         * and
         *
         * { data: { user: { ...user } } }
         *
         * and direct user object.
         */
        const currentUser =
          result?.user || result?.admin || result?.adminUser || result;

        setProfile(currentUser || null);
      } catch (error) {
        if (!active) return;

        setProfileError(error?.message || "Unable to load your profile.");
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [tab]);

  if (loading) {
    return <LoadingState label="Loading settings…" />;
  }

  const homeSections = Array.isArray(data?.homeSections)
    ? data.homeSections
    : [];

  const banners = Array.isArray(data?.banners) ? data.banners : [];

  const setField = (field, value) => {
    setData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const setNested = (group, field, value) => {
    setData((current) => ({
      ...current,
      [group]: {
        ...(current[group] || {}),
        [field]: value,
      },
    }));
  };

  // =========================================================
  // HOME SECTIONS
  // =========================================================

  const updateSection = (index, field, value) => {
    setData((current) => {
      const sections = [...(current.homeSections || [])];

      sections[index] = {
        ...sections[index],
        [field]: value,
      };

      return {
        ...current,
        homeSections: sections,
      };
    });
  };

  const addSection = () => {
    setData((current) => ({
      ...current,
      homeSections: [
        ...(current.homeSections || []),
        createSection((current.homeSections || []).length),
      ],
    }));
  };

  const removeSection = (index) => {
    setData((current) => ({
      ...current,
      homeSections: (current.homeSections || [])
        .filter((_, itemIndex) => itemIndex !== index)
        .map((section, itemIndex) => ({
          ...section,
          order: itemIndex,
        })),
    }));
  };

  const moveSection = (index, direction) => {
    setData((current) => {
      const sections = [...(current.homeSections || [])];

      const targetIndex = direction === "up" ? index - 1 : index + 1;

      if (targetIndex < 0 || targetIndex >= sections.length) {
        return current;
      }

      [sections[index], sections[targetIndex]] = [
        sections[targetIndex],
        sections[index],
      ];

      return {
        ...current,
        homeSections: sections.map((section, itemIndex) => ({
          ...section,
          order: itemIndex,
        })),
      };
    });
  };

  // =========================================================
  // FEATURED IDS
  // =========================================================

  const updateIdList = (field, value) => {
    const ids = value
      .split(/[\n,\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);

    setField(field, ids);
  };

  // =========================================================
  // BANNERS
  // =========================================================

  const updateBanner = (index, field, value) => {
    setData((current) => {
      const next = [...(current.banners || [])];

      next[index] = {
        ...next[index],
        [field]: value,
      };

      return {
        ...current,
        banners: next,
      };
    });
  };

  const addBanner = () => {
    setData((current) => ({
      ...current,
      banners: [
        ...(current.banners || []),
        createBanner((current.banners || []).length),
      ],
    }));
  };

  const removeBanner = (index) => {
    setData((current) => ({
      ...current,
      banners: (current.banners || [])
        .filter((_, itemIndex) => itemIndex !== index)
        .map((banner, itemIndex) => ({
          ...banner,
          order: itemIndex,
        })),
    }));
  };

  const moveBanner = (index, direction) => {
    setData((current) => {
      const next = [...(current.banners || [])];

      const targetIndex = direction === "up" ? index - 1 : index + 1;

      if (targetIndex < 0 || targetIndex >= next.length) {
        return current;
      }

      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];

      return {
        ...current,
        banners: next.map((banner, itemIndex) => ({
          ...banner,
          order: itemIndex,
        })),
      };
    });
  };

  const handleBannerImage = async (index, file) => {
    if (!file) return;

    setUploadingBanner(index);

    try {
      const formData = new FormData();

      formData.append("file", file);

      const response = await upload("/admin/uploads/image", formData);

      const result = unwrapData(response);

      if (!result?.url) {
        throw new Error("Image upload succeeded but no URL was returned.");
      }

      updateBanner(index, "imageUrl", result.url);

      toast.success("Banner image uploaded.");
    } catch (error) {
      toast.error(error?.message || "Unable to upload banner image.");
    } finally {
      setUploadingBanner(null);
    }
  };

  // =========================================================
  // SAVE SETTINGS
  // =========================================================

  const onSave = async () => {
    try {
      const payload = {
        ...data,

        homeSections: (data.homeSections || []).map((section, index) => ({
          key: section.key?.trim(),
          title: section.title?.trim() || "",
          type: section.type,
          enabled: Boolean(section.enabled),
          order: Number(section.order ?? index),
          itemLimit: Math.min(20, Math.max(1, Number(section.itemLimit || 5))),
        })),

        banners: (data.banners || []).map((banner, index) => ({
          title: banner.title?.trim() || "",
          imageUrl: banner.imageUrl?.trim() || "",
          linkUrl: banner.linkUrl?.trim() || "",
          order: Number(banner.order ?? index),
          isActive: Boolean(banner.isActive),
          startAt: toISOStringOrUndefined(banner.startAt),
          endAt: toISOStringOrUndefined(banner.endAt),
        })),

        latestVersion: {
          android: data.latestVersion?.android?.trim() || "",
          ios: data.latestVersion?.ios?.trim() || "",
        },

        minimumSupportedVersion: {
          android: data.minimumSupportedVersion?.android?.trim() || "",
          ios: data.minimumSupportedVersion?.ios?.trim() || "",
        },

        forceUpdate: Boolean(data.forceUpdate),

        maintenanceMode: Boolean(data.maintenanceMode),

        maintenanceMessage: data.maintenanceMessage?.trim() || "",

        playStoreUrl: data.playStoreUrl?.trim() || "",

        appStoreUrl: data.appStoreUrl?.trim() || "",
      };

      // Required banner validation
      const invalidBanner = payload.banners.find((banner) => !banner.imageUrl);

      if (invalidBanner) {
        setTab("banners");

        toast.error("Every banner must have an image.");

        return;
      }

      // Date validation
      const invalidDateRange = payload.banners.find(
        (banner) =>
          banner.startAt &&
          banner.endAt &&
          new Date(banner.startAt) > new Date(banner.endAt),
      );

      if (invalidDateRange) {
        setTab("banners");

        toast.error("Banner start date cannot be after the end date.");

        return;
      }

      setData(payload);

      await save();

      toast.success("Settings saved successfully.");
    } catch (error) {
      toast.error(error?.message || "Unable to save settings.");
    }
  };

  const SaveFooter = (
    <CardFooter>
      <Button icon={Save} loading={saving} onClick={onSave}>
        Save changes
      </Button>
    </CardFooter>
  );

  const idsToText = (value) => (Array.isArray(value) ? value.join("\n") : "");

  // =========================================================
  // PROFILE DATA
  // =========================================================

  const profileName = getProfileName(profile);

  const profileEmail = getProfileEmail(profile);

  const profileRole = getProfileRole(profile);

  const profileStatus = getProfileStatus(profile);

  const profileId = getProfileId(profile);

  const profileCreatedAt = getProfileCreatedAt(profile);

  const profileUpdatedAt = getProfileUpdatedAt(profile);

  const profileIsActive =
    profileStatus === true ||
    profileStatus === "active" ||
    profileStatus === "Active" ||
    profileStatus === "enabled";

  return (
    <>
      <PageHeader
        title="Settings"
        description="Configure the mobile application home screen, banners, updates, maintenance mode, store links and your admin profile."
        actions={
          tab !== "profile" ? (
            <Button icon={Save} loading={saving} onClick={onSave}>
              Save changes
            </Button>
          ) : null
        }
      />

      <Tabs className="mb-4" tabs={TABS} value={tab} onChange={setTab} />

      {/* =====================================================
          HOME
      ====================================================== */}

      {tab === "home" && (
        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Home Sections"
              description="These sections control the order and visibility of content on the mobile app home screen."
              action={
                <Button icon={Plus} onClick={addSection}>
                  Add section
                </Button>
              }
            />

            <CardBody className="space-y-3">
              {homeSections.length === 0 && (
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                  <Layers className="mx-auto mb-2 text-slate-400" size={28} />

                  <p className="text-sm font-medium text-slate-700">
                    No home sections configured
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Add a section to configure the mobile app home screen.
                  </p>

                  <Button
                    className="mt-4"
                    icon={Plus}
                    variant="secondary"
                    onClick={addSection}
                  >
                    Add first section
                  </Button>
                </div>
              )}

              {homeSections.map((section, index) => (
                <div
                  key={`${section.key}-${index}`}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Section {index + 1}
                      </p>

                      <p className="text-xs text-slate-500">Order {index}</p>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        title="Move up"
                        disabled={index === 0}
                        onClick={() => moveSection(index, "up")}
                      >
                        <ChevronUp size={18} />
                      </Button>

                      <Button
                        variant="ghost"
                        title="Move down"
                        disabled={index === homeSections.length - 1}
                        onClick={() => moveSection(index, "down")}
                      >
                        <ChevronDown size={18} />
                      </Button>

                      <Button
                        variant="ghost"
                        title="Delete"
                        onClick={() => removeSection(index)}
                      >
                        <Trash2 size={18} />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-4">
                    <FormGrid>
                      <Input
                        label="Key"
                        value={section.key || ""}
                        onChange={(e) =>
                          updateSection(index, "key", e.target.value)
                        }
                      />

                      <Input
                        label="Title"
                        value={section.title || ""}
                        onChange={(e) =>
                          updateSection(index, "title", e.target.value)
                        }
                      />
                    </FormGrid>

                    <FormGrid>
                      <Select
                        label="Section type"
                        value={section.type || "latest_news"}
                        onChange={(e) =>
                          updateSection(index, "type", e.target.value)
                        }
                        options={HOME_SECTION_TYPES}
                      />

                      <Input
                        label="Item limit"
                        type="number"
                        min={1}
                        max={20}
                        value={section.itemLimit ?? 5}
                        onChange={(e) =>
                          updateSection(
                            index,
                            "itemLimit",
                            Number(e.target.value),
                          )
                        }
                      />
                    </FormGrid>

                    <Toggle
                      label="Enabled"
                      checked={Boolean(section.enabled)}
                      onChange={(value) =>
                        updateSection(index, "enabled", value)
                      }
                    />
                  </div>
                </div>
              ))}
            </CardBody>

            {SaveFooter}
          </Card>

          {/* Featured Content */}

          <Card>
            <CardHeader
              title="Featured Content"
              description="MongoDB ObjectIds of Islamic content to show as featured content."
            />

            <CardBody>
              <Textarea
                label="Content IDs"
                rows={5}
                placeholder="One ObjectId per line"
                value={idsToText(data.featuredContent)}
                onChange={(e) =>
                  updateIdList("featuredContent", e.target.value)
                }
              />
            </CardBody>

            {SaveFooter}
          </Card>

          {/* Featured Lectures */}

          <Card>
            <CardHeader
              title="Featured Lectures"
              description="MongoDB ObjectIds of lectures to feature in the mobile app."
            />

            <CardBody>
              <Textarea
                label="Lecture IDs"
                rows={5}
                placeholder="One ObjectId per line"
                value={idsToText(data.featuredLectures)}
                onChange={(e) =>
                  updateIdList("featuredLectures", e.target.value)
                }
              />
            </CardBody>

            {SaveFooter}
          </Card>

          {/* Featured Events */}

          <Card>
            <CardHeader
              title="Featured Events"
              description="MongoDB ObjectIds of events to feature in the mobile app."
            />

            <CardBody>
              <Textarea
                label="Event IDs"
                rows={5}
                placeholder="One ObjectId per line"
                value={idsToText(data.featuredEvents)}
                onChange={(e) => updateIdList("featuredEvents", e.target.value)}
              />
            </CardBody>

            {SaveFooter}
          </Card>
        </div>
      )}

      {/* =====================================================
          BANNERS
      ====================================================== */}

      {tab === "banners" && (
        <Card>
          <CardHeader
            title="Banners"
            description="Configure promotional banners displayed by the mobile application."
            action={
              <Button icon={Plus} onClick={addBanner}>
                Add banner
              </Button>
            }
          />

          <CardBody className="space-y-4">
            {banners.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                <ImageIcon className="mx-auto mb-2 text-slate-400" size={28} />

                <p className="text-sm font-medium text-slate-700">
                  No banners configured
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Add a banner to display promotional content in the app.
                </p>

                <Button
                  className="mt-4"
                  variant="secondary"
                  icon={Plus}
                  onClick={addBanner}
                >
                  Add banner
                </Button>
              </div>
            )}

            {banners.map((banner, index) => (
              <div
                key={index}
                className="rounded-xl border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Banner {index + 1}
                    </p>

                    <p className="text-xs text-slate-500">
                      Order {banner.order ?? index}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      disabled={index === 0}
                      onClick={() => moveBanner(index, "up")}
                    >
                      <ChevronUp size={18} />
                    </Button>

                    <Button
                      variant="ghost"
                      disabled={index === banners.length - 1}
                      onClick={() => moveBanner(index, "down")}
                    >
                      <ChevronDown size={18} />
                    </Button>

                    <Button variant="ghost" onClick={() => removeBanner(index)}>
                      <Trash2 size={18} />
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <div className="space-y-3">
                    <Input
                      label="Title"
                      value={banner.title || ""}
                      onChange={(e) =>
                        updateBanner(index, "title", e.target.value)
                      }
                    />

                    <Input
                      label="Link URL"
                      placeholder="https://…"
                      value={banner.linkUrl || ""}
                      onChange={(e) =>
                        updateBanner(index, "linkUrl", e.target.value)
                      }
                    />

                    <FormGrid>
                      <Input
                        label="Start date"
                        type="datetime-local"
                        value={banner.startAt || ""}
                        onChange={(e) =>
                          updateBanner(index, "startAt", e.target.value)
                        }
                      />

                      <Input
                        label="End date"
                        type="datetime-local"
                        value={banner.endAt || ""}
                        onChange={(e) =>
                          updateBanner(index, "endAt", e.target.value)
                        }
                      />
                    </FormGrid>

                    <Toggle
                      label="Active"
                      checked={Boolean(banner.isActive)}
                      onChange={(value) =>
                        updateBanner(index, "isActive", value)
                      }
                    />
                  </div>

                  <div className="space-y-3">
                    <FileUpload
                      label="Banner image"
                      type="image"
                      maxSizeMb={5}
                      onChange={(file) => handleBannerImage(index, file)}
                    />

                    {uploadingBanner === index && (
                      <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                        <UploadCloud size={18} />
                        Uploading image…
                      </div>
                    )}

                    {banner.imageUrl && (
                      <div className="overflow-hidden rounded-lg border border-slate-200">
                        <img
                          src={banner.imageUrl}
                          alt={banner.title || "Banner"}
                          className="aspect-video w-full object-cover"
                        />
                      </div>
                    )}

                    <Input
                      label="Image URL"
                      value={banner.imageUrl || ""}
                      onChange={(e) =>
                        updateBanner(index, "imageUrl", e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </CardBody>

          {SaveFooter}
        </Card>
      )}

      {/* =====================================================
          APP UPDATE
      ====================================================== */}

      {tab === "updates" && (
        <Card>
          <CardHeader
            title="Application updates"
            description="Configure the latest and minimum supported mobile application versions."
          />

          <CardBody className="space-y-6">
            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-800">
                Latest version
              </h3>

              <FormGrid>
                <Input
                  label="Android"
                  placeholder="1.0.0"
                  value={data.latestVersion?.android || ""}
                  onChange={(e) =>
                    setNested("latestVersion", "android", e.target.value)
                  }
                />

                <Input
                  label="iOS"
                  placeholder="1.0.0"
                  value={data.latestVersion?.ios || ""}
                  onChange={(e) =>
                    setNested("latestVersion", "ios", e.target.value)
                  }
                />
              </FormGrid>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold text-slate-800">
                Minimum supported version
              </h3>

              <FormGrid>
                <Input
                  label="Android"
                  placeholder="1.0.0"
                  value={data.minimumSupportedVersion?.android || ""}
                  onChange={(e) =>
                    setNested(
                      "minimumSupportedVersion",
                      "android",
                      e.target.value,
                    )
                  }
                />

                <Input
                  label="iOS"
                  placeholder="1.0.0"
                  value={data.minimumSupportedVersion?.ios || ""}
                  onChange={(e) =>
                    setNested("minimumSupportedVersion", "ios", e.target.value)
                  }
                />
              </FormGrid>
            </div>

            <Toggle
              label="Force update"
              description="Tell the mobile app that users must update when their installed version is below the minimum supported version."
              checked={Boolean(data.forceUpdate)}
              onChange={(value) => setField("forceUpdate", value)}
            />
          </CardBody>

          {SaveFooter}
        </Card>
      )}

      {/* =====================================================
          MAINTENANCE
      ====================================================== */}

      {tab === "maintenance" && (
        <Card>
          <CardHeader
            title="Maintenance mode"
            description="Control whether the mobile application should show maintenance mode."
          />

          <CardBody className="space-y-4">
            <Toggle
              label="Enable maintenance mode"
              description="The public mobile settings endpoint exposes this flag to the mobile application."
              checked={Boolean(data.maintenanceMode)}
              onChange={(value) => setField("maintenanceMode", value)}
            />

            <Textarea
              label="Maintenance message"
              rows={5}
              maxLength={500}
              placeholder="The app is temporarily unavailable. Please try again later."
              value={data.maintenanceMessage || ""}
              onChange={(e) => setField("maintenanceMessage", e.target.value)}
              hint="Maximum 500 characters."
            />
          </CardBody>

          {SaveFooter}
        </Card>
      )}

      {/* =====================================================
          STORE LINKS
      ====================================================== */}

      {tab === "stores" && (
        <Card>
          <CardHeader
            title="Store links"
            description="Links used by the mobile application when directing users to the app stores."
          />

          <CardBody className="space-y-4">
            <Input
              label="Google Play Store URL"
              placeholder="https://play.google.com/store/apps/…"
              value={data.playStoreUrl || ""}
              onChange={(e) => setField("playStoreUrl", e.target.value)}
            />

            <Input
              label="Apple App Store URL"
              placeholder="https://apps.apple.com/…"
              value={data.appStoreUrl || ""}
              onChange={(e) => setField("appStoreUrl", e.target.value)}
            />

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-start gap-3">
                <Globe size={20} className="mt-0.5 text-slate-500" />

                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Shared app configuration
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    These values are stored in AppSettings and are available
                    through the public mobile settings endpoint.
                  </p>
                </div>
              </div>
            </div>
          </CardBody>

          {SaveFooter}
        </Card>
      )}

      {/* =====================================================
          PROFILE
      ====================================================== */}

      {tab === "profile" && (
        <div className="space-y-4">
          {profileLoading && (
            <Card>
              <CardBody>
                <LoadingState label="Loading profile…" />
              </CardBody>
            </Card>
          )}

          {!profileLoading && profileError && (
            <Card>
              <CardBody>
                <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                  <div className="flex items-start gap-3">
                    <ShieldCheck size={20} className="mt-0.5 text-red-600" />

                    <div>
                      <p className="text-sm font-semibold text-red-800">
                        Unable to load profile
                      </p>

                      <p className="mt-1 text-sm text-red-700">
                        {profileError}
                      </p>

                      <Button
                        className="mt-3"
                        variant="secondary"
                        onClick={() => setTab("home") || setTab("profile")}
                      >
                        Try again
                      </Button>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          )}

          {!profileLoading && !profileError && profile && (
            <>
              {/* Profile header */}

              <Card>
                <CardBody>
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                      <User size={36} className="text-emerald-700" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-semibold text-slate-900">
                          {profileName}
                        </h2>

                        {profileIsActive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
                            <CircleCheck size={13} />
                            Active
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-slate-500">
                        {profileEmail}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
                          <ShieldCheck size={14} />
                          {String(profileRole).replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Account information */}

              <Card>
                <CardHeader
                  title="Account information"
                  description="Information for the currently logged-in admin account."
                />

                <CardBody>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-white p-4">
                      <div className="flex items-center gap-3">
                        <User size={18} className="text-slate-500" />

                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500">
                            Name
                          </p>

                          <p className="mt-1 break-words text-sm font-medium text-slate-800">
                            {profileName}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4">
                      <div className="flex items-center gap-3">
                        <Mail size={18} className="text-slate-500" />

                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500">
                            Email
                          </p>

                          <p className="mt-1 break-words text-sm font-medium text-slate-800">
                            {profileEmail}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4">
                      <div className="flex items-center gap-3">
                        <ShieldCheck size={18} className="text-slate-500" />

                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500">
                            Role
                          </p>

                          <p className="mt-1 text-sm font-medium capitalize text-slate-800">
                            {String(profileRole).replace(/_/g, " ")}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4">
                      <div className="flex items-center gap-3">
                        <CircleCheck
                          size={18}
                          className={
                            profileIsActive
                              ? "text-emerald-600"
                              : "text-slate-400"
                          }
                        />

                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500">
                            Status
                          </p>

                          <p className="mt-1 text-sm font-medium capitalize text-slate-800">
                            {String(profileStatus).replace(/_/g, " ")}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4 md:col-span-2">
                      <div className="flex items-center gap-3">
                        <ShieldCheck size={18} className="text-slate-500" />

                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-500">
                            Account ID
                          </p>

                          <p className="mt-1 break-all font-mono text-xs text-slate-700">
                            {profileId}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Account dates */}

              <Card>
                <CardHeader
                  title="Account activity"
                  description="Account creation and last update information returned by the authentication API."
                />

                <CardBody>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-3">
                        <CalendarDays size={18} className="text-slate-500" />

                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            Account created
                          </p>

                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {formatDate(profileCreatedAt)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-3">
                        <CalendarDays size={18} className="text-slate-500" />

                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            Last updated
                          </p>

                          <p className="mt-1 text-sm font-medium text-slate-800">
                            {formatDate(profileUpdatedAt)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>

              {/* Read-only note */}

              <Card>
                <CardBody>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start gap-3">
                      <ShieldCheck
                        size={20}
                        className="mt-0.5 text-slate-500"
                      />

                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          Profile information
                        </p>

                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          This information is loaded directly from your
                          logged-in admin account using the authentication API.
                          Profile credentials are not displayed here.
                        </p>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </>
          )}

          {!profileLoading && !profileError && !profile && (
            <Card>
              <CardBody>
                <div className="rounded-lg border border-dashed border-slate-300 p-8 text-center">
                  <User className="mx-auto mb-2 text-slate-400" size={32} />

                  <p className="text-sm font-medium text-slate-700">
                    Profile not available
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    The authentication server did not return the current admin
                    profile.
                  </p>
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      )}
    </>
  );
}

export default Settings;
