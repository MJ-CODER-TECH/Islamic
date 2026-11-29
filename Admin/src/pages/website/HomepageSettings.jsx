
import {
  Save,
  Plus,
  Trash2,
  GripVertical,
  Megaphone,
  Image as ImageIcon,
  ExternalLink,
  Eye,
  EyeOff,
} from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, {
  CardBody,
  CardFooter,
  CardHeader,
} from "../../components/common/Card";
import Button from "../../components/common/Button";
import FileUpload from "../../components/upload/FileUpload";
import {
  Input,
  Textarea,
  FormGrid,
} from "../../components/forms/FormControls";

import {
  LoadingState,
  PlaceholderNotice,
} from "../../components/common/States";

import useDocument from "../../hooks/useDocument";
import { homepageService } from "../../services/websiteService";
import { upload } from "../../services/api";
import { useToast } from "../../context/ToastContext";

const DEFAULT_HOME = {
  heroTitle: "",
  heroSubtitle: "",
  heroImage: "",
  heroCtaLabel: "",
  heroCtaUrl: "",

  introHeading: "",
  introText: "",

  highlights: [],
  sections: [],
  advertisements: [],

  showLatestNews: true,
  showUpcomingEvents: true,
  showFeaturedLectures: true,
  showFeaturedContent: true,
};

function getUploadUrl(response) {
  return (
    response?.data?.url ||
    response?.data?.fileUrl ||
    response?.data?.secureUrl ||
    response?.url ||
    ""
  );
}

async function uploadImage(file) {
  if (!file) return "";

  if (typeof file === "string") {
    return file;
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await upload(
    "/admin/uploads/image",
    formData,
  );

  return getUploadUrl(response);
}

export function HomepageSettings() {
  const {
    data,
    setData,
    setField,
    loading,
    saving,
    save,
  } = useDocument(
    homepageService,
    DEFAULT_HOME,
  );

  const toast = useToast();

  if (loading) {
    return (
      <LoadingState label="Loading homepage settings…" />
    );
  }

  // =========================================================
  // SAVE
  // =========================================================

  const onSave = async () => {
    try {
      await save();

      toast.success(
        "Homepage content saved successfully.",
      );
    } catch (error) {
      toast.error(
        error?.message ||
          "Failed to save homepage content.",
      );
    }
  };

  // =========================================================
  // HERO IMAGE
  // =========================================================

  const handleHeroImage = async (file) => {
    if (!file) {
      setField("heroImage", "");
      return;
    }

    if (typeof file === "string") {
      setField("heroImage", file);
      return;
    }

    try {
      const url = await uploadImage(file);

      if (!url) {
        throw new Error(
          "Image upload did not return a URL.",
        );
      }

      setField("heroImage", url);

      toast.success("Hero image uploaded.");
    } catch (error) {
      toast.error(
        error?.message ||
          "Failed to upload hero image.",
      );
    }
  };

  // =========================================================
  // HIGHLIGHTS
  // =========================================================

  const highlights = Array.isArray(
    data?.highlights,
  )
    ? data.highlights
    : [];

  const addHighlight = () => {
    setData((previous) => ({
      ...previous,

      highlights: [
        ...(previous.highlights || []),
        {
          title: "",
          text: "",
          icon: "",
        },
      ],
    }));
  };

  const updateHighlight = (index, patch) => {
    setData((previous) => {
      const next = [
        ...(previous.highlights || []),
      ];

      next[index] = {
        ...next[index],
        ...patch,
      };

      return {
        ...previous,
        highlights: next,
      };
    });
  };

  const removeHighlight = (index) => {
    setData((previous) => ({
      ...previous,

      highlights: (
        previous.highlights || []
      ).filter(
        (_, itemIndex) =>
          itemIndex !== index,
      ),
    }));
  };

  // =========================================================
  // CUSTOM SECTIONS
  // =========================================================

  const sections = Array.isArray(
    data?.sections,
  )
    ? data.sections
    : [];

  const addSection = () => {
    setData((previous) => ({
      ...previous,

      sections: [
        ...(previous.sections || []),
        {
          key: "",
          title: "",
          type: "",
          enabled: true,
        },
      ],
    }));
  };

  const updateSection = (index, patch) => {
    setData((previous) => {
      const next = [
        ...(previous.sections || []),
      ];

      next[index] = {
        ...next[index],
        ...patch,
      };

      return {
        ...previous,
        sections: next,
      };
    });
  };

  const removeSection = (index) => {
    setData((previous) => ({
      ...previous,

      sections: (
        previous.sections || []
      ).filter(
        (_, itemIndex) =>
          itemIndex !== index,
      ),
    }));
  };

  // =========================================================
  // ADVERTISEMENTS
  // =========================================================

  const advertisements = Array.isArray(
    data?.advertisements,
  )
    ? data.advertisements
    : [];

  const createAdvertisement = (
    order = advertisements.length + 1,
  ) => ({
    title: "",
    subtitle: "",
    details: "",
    image: "",
    buttonLabel: "",
    buttonUrl: "",
    enabled: true,
    order,
  });

  const addAdvertisement = () => {
    setData((previous) => {
      const current = Array.isArray(
        previous.advertisements,
      )
        ? previous.advertisements
        : [];

      return {
        ...previous,

        advertisements: [
          ...current,
          createAdvertisement(
            current.length + 1,
          ),
        ],
      };
    });
  };

  const updateAdvertisement = (
    index,
    patch,
  ) => {
    setData((previous) => {
      const next = Array.isArray(
        previous.advertisements,
      )
        ? [...previous.advertisements]
        : [];

      next[index] = {
        ...next[index],
        ...patch,
      };

      return {
        ...previous,
        advertisements: next,
      };
    });
  };

  const removeAdvertisement = (index) => {
    setData((previous) => {
      const current = Array.isArray(
        previous.advertisements,
      )
        ? previous.advertisements
        : [];

      const next = current
        .filter(
          (_, itemIndex) =>
            itemIndex !== index,
        )
        .map(
          (
            advertisement,
            itemIndex,
          ) => ({
            ...advertisement,
            order: itemIndex + 1,
          }),
        );

      return {
        ...previous,
        advertisements: next,
      };
    });
  };

  const handleAdvertisementImage = async (
    index,
    file,
  ) => {
    if (!file) {
      updateAdvertisement(index, {
        image: "",
      });

      return;
    }

    if (typeof file === "string") {
      updateAdvertisement(index, {
        image: file,
      });

      return;
    }

    try {
      const url = await uploadImage(file);

      if (!url) {
        throw new Error(
          "Advertisement image upload did not return a URL.",
        );
      }

      updateAdvertisement(index, {
        image: url,
      });

      toast.success(
        "Advertisement image uploaded.",
      );
    } catch (error) {
      toast.error(
        error?.message ||
          "Failed to upload advertisement image.",
      );
    }
  };

  // =========================================================
  // ADVERTISEMENT COUNTS
  // =========================================================

  const enabledAdvertisements =
    advertisements.filter(
      (advertisement) =>
        advertisement?.enabled !== false,
    ).length;

  const disabledAdvertisements =
    advertisements.filter(
      (advertisement) =>
        advertisement?.enabled === false,
    ).length;

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <>
      <PageHeader
        title="Homepage"
        description="Manage your public homepage content, promotional advertisements, hero section and display settings."
        actions={
          <Button
            icon={Save}
            loading={saving}
            onClick={onSave}
          >
            Save changes
          </Button>
        }
      />

      <PlaceholderNotice className="mb-5">
        Homepage settings are managed through the Website
        CMS. Advertisement banners configured here are
        displayed globally across the public website.
      </PlaceholderNotice>

      <div className="space-y-5">

        {/* =====================================================
            HERO
        ====================================================== */}

        <Card>
          <CardHeader
            title="Hero section"
            description="Main banner displayed on the homepage."
          />

          <CardBody className="space-y-5">

            <FormGrid>
              <Input
                label="Hero title"
                value={
                  data?.heroTitle || ""
                }
                onChange={(event) =>
                  setField(
                    "heroTitle",
                    event.target.value,
                  )
                }
              />

              <Input
                label="CTA label"
                placeholder="Explore Now"
                value={
                  data?.heroCtaLabel || ""
                }
                onChange={(event) =>
                  setField(
                    "heroCtaLabel",
                    event.target.value,
                  )
                }
              />
            </FormGrid>

            <Textarea
              label="Hero subtitle"
              rows={3}
              value={
                data?.heroSubtitle || ""
              }
              onChange={(event) =>
                setField(
                  "heroSubtitle",
                  event.target.value,
                )
              }
            />

            <Input
              label="CTA URL"
              placeholder="/quran"
              value={
                data?.heroCtaUrl || ""
              }
              onChange={(event) =>
                setField(
                  "heroCtaUrl",
                  event.target.value,
                )
              }
            />

            <div>
              <p className="mb-2 text-sm font-medium text-slate-800">
                Hero image
              </p>

              <FileUpload
                type="image"
                maxSizeMb={8}
                onChange={handleHeroImage}
              />
            </div>

            {data?.heroImage && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <img
                  src={data.heroImage}
                  alt="Homepage hero"
                  className="h-56 w-full object-cover"
                />
              </div>
            )}
          </CardBody>
        </Card>

        {/* =====================================================
            INTRODUCTION
        ====================================================== */}

        <Card>
          <CardHeader
            title="Introduction"
            description="Introductory content displayed below the homepage hero."
          />

          <CardBody className="space-y-4">
            <Input
              label="Introduction heading"
              value={
                data?.introHeading || ""
              }
              onChange={(event) =>
                setField(
                  "introHeading",
                  event.target.value,
                )
              }
            />

            <Textarea
              label="Introduction text"
              rows={5}
              value={
                data?.introText || ""
              }
              onChange={(event) =>
                setField(
                  "introText",
                  event.target.value,
                )
              }
            />
          </CardBody>
        </Card>

        {/* =====================================================
            DISPLAY SETTINGS
        ====================================================== */}

        <Card>
          <CardHeader
            title="Homepage display"
            description="Control which shared content modules are visible."
          />

          <CardBody className="grid gap-3 md:grid-cols-2">
            {[
              {
                field: "showLatestNews",
                title: "Latest news",
                description:
                  "Show the latest published news.",
              },
              {
                field: "showUpcomingEvents",
                title: "Upcoming events",
                description:
                  "Show upcoming published events.",
              },
              {
                field: "showFeaturedLectures",
                title: "Featured lectures",
                description:
                  "Show featured published lectures.",
              },
              {
                field: "showFeaturedContent",
                title: "Featured Islamic content",
                description:
                  "Show featured Islamic content.",
              },
            ].map(
              ({
                field,
                title,
                description,
              }) => (
                <label
                  key={field}
                  className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {title}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {description}
                    </p>
                  </div>

                  <input
                    type="checkbox"
                    checked={Boolean(
                      data?.[field],
                    )}
                    onChange={(event) =>
                      setField(
                        field,
                        event.target.checked,
                      )
                    }
                    className="h-4 w-4 accent-emerald-700"
                  />
                </label>
              ),
            )}
          </CardBody>
        </Card>

        {/* =====================================================
            ADVERTISEMENTS
        ====================================================== */}

        <Card>
          <CardHeader
            title="Advertisements"
            description="Promotional banners displayed globally across the public website."
            icon={Megaphone}
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={Plus}
                onClick={addAdvertisement}
              >
                Add advertisement
              </Button>
            }
          />

          <CardBody className="space-y-4">

            {/* Advertisement summary */}

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Total
                </p>

                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {advertisements.length}
                </p>
              </div>

              <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-xs font-medium text-emerald-700">
                  Enabled
                </p>

                <p className="mt-1 text-2xl font-bold text-emerald-800">
                  {enabledAdvertisements}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Disabled
                </p>

                <p className="mt-1 text-2xl font-bold text-slate-700">
                  {disabledAdvertisements}
                </p>
              </div>
            </div>

            {/* Empty state */}

            {advertisements.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm">
                  <Megaphone
                    size={22}
                    className="text-slate-400"
                  />
                </div>

                <p className="mt-4 text-sm font-semibold text-slate-800">
                  No advertisements yet
                </p>

                <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
                  Add a promotional banner. Enabled
                  advertisements will automatically appear
                  across the public website.
                </p>

                <Button
                  className="mt-4"
                  size="sm"
                  variant="secondary"
                  icon={Plus}
                  onClick={addAdvertisement}
                >
                  Add first advertisement
                </Button>
              </div>
            )}

            {/* Advertisement cards */}

            {advertisements.map(
              (advertisement, index) => {
                const enabled =
                  advertisement?.enabled !==
                  false;

                return (
                  <div
                    key={`advertisement-${index}`}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    {/* Card top */}

                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm">
                          <GripVertical
                            size={17}
                            className="text-slate-400"
                          />
                        </div>

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900">
                            Advertisement{" "}
                            {index + 1}
                          </p>

                          <p className="text-[11px] text-slate-500">
                            Display order:{" "}
                            {advertisement?.order ??
                              index + 1}
                          </p>
                        </div>
                      </div>

                      <label
                        className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                          enabled
                            ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-100 text-slate-500"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={enabled}
                          onChange={(event) =>
                            updateAdvertisement(
                              index,
                              {
                                enabled:
                                  event.target
                                    .checked,
                              },
                            )
                          }
                          className="sr-only"
                        />

                        {enabled ? (
                          <Eye size={13} />
                        ) : (
                          <EyeOff size={13} />
                        )}

                        {enabled
                          ? "Enabled"
                          : "Disabled"}
                      </label>
                    </div>

                    {/* Card body */}

                    <div className="p-4">

                      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">

                        {/* Image column */}

                        <div>
                          <div className="mb-2 flex items-center gap-2">
                            <ImageIcon
                              size={14}
                              className="text-slate-400"
                            />

                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Banner image
                            </p>
                          </div>

                          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                            {advertisement?.image ? (
                              <img
                                src={
                                  advertisement.image
                                }
                                alt={
                                  advertisement?.title ||
                                  `Advertisement ${index + 1}`
                                }
                                className="aspect-[4/3] w-full object-cover"
                              />
                            ) : (
                              <div className="flex aspect-[4/3] items-center justify-center">
                                <div className="text-center">
                                  <ImageIcon
                                    size={26}
                                    className="mx-auto text-slate-300"
                                  />

                                  <p className="mt-2 text-xs text-slate-400">
                                    No image
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="mt-3">
                            <FileUpload
                              label="Replace image"
                              type="image"
                              maxSizeMb={8}
                              onChange={(file) =>
                                handleAdvertisementImage(
                                  index,
                                  file,
                                )
                              }
                            />
                          </div>
                        </div>

                        {/* Content column */}

                        <div className="space-y-4">

                          <Input
                            label="Title"
                            placeholder="Premium Islamic Ittar Collection"
                            value={
                              advertisement?.title ||
                              ""
                            }
                            onChange={(event) =>
                              updateAdvertisement(
                                index,
                                {
                                  title:
                                    event.target
                                      .value,
                                },
                              )
                            }
                          />

                          <Textarea
                            label="Short description"
                            placeholder="Short description shown with the advertisement."
                            rows={2}
                            value={
                              advertisement?.subtitle ||
                              ""
                            }
                            onChange={(event) =>
                              updateAdvertisement(
                                index,
                                {
                                  subtitle:
                                    event.target
                                      .value,
                                },
                              )
                            }
                          />

                          <Textarea
                            label="Advertisement details"
                            placeholder="Complete information about this advertisement..."
                            rows={4}
                            value={
                              advertisement?.details ||
                              ""
                            }
                            onChange={(event) =>
                              updateAdvertisement(
                                index,
                                {
                                  details:
                                    event.target
                                      .value,
                                },
                              )
                            }
                          />

                          <FormGrid>
                            <Input
                              label="Button label"
                              placeholder="Whatsapp"
                              value={
                                advertisement?.buttonLabel ||
                                ""
                              }
                              onChange={(event) =>
                                updateAdvertisement(
                                  index,
                                  {
                                    buttonLabel:
                                      event.target
                                        .value,
                                  },
                                )
                              }
                            />

                            <Input
                              label="Button URL"
                              placeholder="https://example.com"
                              value={
                                advertisement?.buttonUrl ||
                                ""
                              }
                              onChange={(event) =>
                                updateAdvertisement(
                                  index,
                                  {
                                    buttonUrl:
                                      event.target
                                        .value,
                                  },
                                )
                              }
                            />
                          </FormGrid>

                          <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
                            <Input
                              label="Display order"
                              type="number"
                              min="1"
                              value={
                                advertisement?.order ??
                                index + 1
                              }
                              onChange={(event) =>
                                updateAdvertisement(
                                  index,
                                  {
                                    order:
                                      Math.max(
                                        1,
                                        Number(
                                          event
                                            .target
                                            .value,
                                        ) || 1,
                                      ),
                                  },
                                )
                              }
                            />

                            <div className="flex items-end">
                              <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                                <p className="text-[11px] font-medium text-slate-500">
                                  Visibility
                                </p>

                                <p className="mt-0.5 text-xs text-slate-700">
                                  {enabled
                                    ? "This advertisement is visible on the public website."
                                    : "This advertisement is hidden from the public website."}
                                </p>
                              </div>
                            </div>
                          </div>

                        </div>
                      </div>

                      {/* Footer actions */}

                      <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">

                        {advertisement?.buttonUrl ? (
                          <a
                            href={
                              advertisement.buttonUrl
                            }
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-emerald-700 hover:text-emerald-800"
                          >
                            Preview button URL
                            <ExternalLink
                              size={12}
                            />
                          </a>
                        ) : (
                          <span className="text-xs text-slate-400">
                            No button URL configured.
                          </span>
                        )}

                        <Button
                          variant="outlineDanger"
                          icon={Trash2}
                          onClick={() =>
                            removeAdvertisement(
                              index,
                            )
                          }
                        >
                          Remove advertisement
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              },
            )}
          </CardBody>
        </Card>

        {/* =====================================================
            HIGHLIGHTS
        ====================================================== */}

        <Card>
          <CardHeader
            title="Homepage highlights"
            description="Small reusable highlight blocks displayed on the homepage."
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={Plus}
                onClick={addHighlight}
              >
                Add highlight
              </Button>
            }
          />

          <CardBody className="space-y-4">
            {highlights.length === 0 && (
              <p className="text-sm text-slate-500">
                No homepage highlights configured.
              </p>
            )}

            {highlights.map(
              (highlight, index) => (
                <div
                  key={`highlight-${index}`}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <FormGrid>
                    <Input
                      label="Title"
                      value={
                        highlight?.title ||
                        ""
                      }
                      onChange={(event) =>
                        updateHighlight(
                          index,
                          {
                            title:
                              event.target
                                .value,
                          },
                        )
                      }
                    />

                    <Input
                      label="Icon"
                      value={
                        highlight?.icon ||
                        ""
                      }
                      onChange={(event) =>
                        updateHighlight(
                          index,
                          {
                            icon:
                              event.target
                                .value,
                          },
                        )
                      }
                    />
                  </FormGrid>

                  <Textarea
                    className="mt-4"
                    label="Text"
                    rows={3}
                    value={
                      highlight?.text ||
                      ""
                    }
                    onChange={(event) =>
                      updateHighlight(
                        index,
                        {
                          text:
                            event.target
                              .value,
                        },
                      )
                    }
                  />

                  <div className="mt-3 flex justify-end">
                    <Button
                      variant="outlineDanger"
                      icon={Trash2}
                      onClick={() =>
                        removeHighlight(
                          index,
                        )
                      }
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ),
            )}
          </CardBody>
        </Card>

        {/* =====================================================
            CUSTOM SECTIONS
        ====================================================== */}

        <Card>
          <CardHeader
            title="Homepage sections"
            description="Additional homepage section configuration stored in the CMS."
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={Plus}
                onClick={addSection}
              >
                Add section
              </Button>
            }
          />

          <CardBody className="space-y-4">
            {sections.length === 0 && (
              <p className="text-sm text-slate-500">
                No additional homepage sections configured.
              </p>
            )}

            {sections.map(
              (section, index) => (
                <div
                  key={`section-${index}`}
                  className="rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="grid gap-4 md:grid-cols-3">
                    <Input
                      label="Section key"
                      value={
                        section?.key ||
                        ""
                      }
                      onChange={(event) =>
                        updateSection(
                          index,
                          {
                            key:
                              event.target
                                .value,
                          },
                        )
                      }
                    />

                    <Input
                      label="Title"
                      value={
                        section?.title ||
                        ""
                      }
                      onChange={(event) =>
                        updateSection(
                          index,
                          {
                            title:
                              event.target
                                .value,
                          },
                        )
                      }
                    />

                    <Input
                      label="Type"
                      value={
                        section?.type ||
                        ""
                      }
                      onChange={(event) =>
                        updateSection(
                          index,
                          {
                            type:
                              event.target
                                .value,
                          },
                        )
                      }
                    />
                  </div>

                  <label className="mt-4 inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={
                        section?.enabled !==
                        false
                      }
                      onChange={(event) =>
                        updateSection(
                          index,
                          {
                            enabled:
                              event.target
                                .checked,
                          },
                        )
                      }
                      className="h-4 w-4 accent-emerald-700"
                    />

                    Enabled
                  </label>

                  <div className="mt-3 flex justify-end">
                    <Button
                      variant="outlineDanger"
                      icon={Trash2}
                      onClick={() =>
                        removeSection(
                          index,
                        )
                      }
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ),
            )}
          </CardBody>

          <CardFooter>
            <Button
              icon={Save}
              loading={saving}
              onClick={onSave}
            >
              Save changes
            </Button>
          </CardFooter>
        </Card>
      </div>
    </>
  );
}

export default HomepageSettings;
