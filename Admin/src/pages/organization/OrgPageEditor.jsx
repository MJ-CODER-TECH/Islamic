import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { ArrowDown, ArrowUp, Plus, Save, Send, Trash2 } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, {
  CardBody,
  CardHeader,
  CardFooter,
} from "../../components/common/Card";
import Button from "../../components/common/Button";
import RichTextEditor from "../../components/forms/RichTextEditor";
import Tabs from "../../components/common/Tabs";
import {
  LoadingState,
  PlaceholderNotice,
} from "../../components/common/States";
import { StatusBadge } from "../../components/common/Badge";

import { organizationService } from "../../services/centerService";
import { useToast } from "../../context/ToastContext";
import { formatDate } from "../../utils/format";

const SECTIONS = [
  {
    key: "about",
    label: "About Us",
    route: "about",
  },
  {
    key: "mission",
    label: "Mission",
    route: "mission",
  },
  {
    key: "vision",
    label: "Vision",
    route: "vision",
  },
  {
    key: "values",
    label: "Values",
    route: "values",
  },
];

const DEFAULT_SECTION_DATA = {
  about: {
    title: "",
    subtitle: "",
    content: "",
    image: "",
    history: "",
    highlights: [],
  },

  mission: {
    title: "",
    content: "",
    points: [],
    image: "",
  },

  vision: {
    title: "",
    content: "",
    points: [],
    image: "",
  },

  values: {
    title: "",
    intro: "",
    items: [],
  },
};

function getDefaultSection(key) {
  return {
    ...(DEFAULT_SECTION_DATA[key] || {}),
  };
}

/*
 * Values item structure used by this admin UI:
 *
 * {
 *   title: "Adherence to Quran & Sunnah",
 *   description: "Quran aur Sunnat..."
 * }
 *
 * Backend accepts `items` as an array because WEBSITE_SECTIONS.values.items
 * is defined as type `array`.
 */

function createEmptyValue() {
  return {
    title: "",
    description: "",
  };
}

function normalizeValueItem(item) {
  if (!item) {
    return createEmptyValue();
  }

  /*
   * Support existing data even if the object was saved with slightly
   * different field names.
   */
  return {
    ...item,
    title: item.title || item.name || item.heading || "",

    description: item.description || item.content || item.text || "",
  };
}

function normalizeValueItems(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  return items.map(normalizeValueItem);
}

export function OrgPageEditor() {
  const { section } = useParams();

  const initial =
    SECTIONS.find((item) => item.route === section)?.key || "about";

  const [active, setActive] = useState(initial);

  const [sections, setSections] = useState({});

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const toast = useToast();

  // ---------------------------------------------------------
  // Sync URL section with active tab
  // ---------------------------------------------------------

  useEffect(() => {
    setActive(initial);
  }, [initial]);

  // ---------------------------------------------------------
  // Load currently selected section
  // ---------------------------------------------------------

  useEffect(() => {
    let alive = true;

    async function loadSection() {
      setLoading(true);

      try {
        const response = await organizationService.getSection(active);

        if (!alive) {
          return;
        }

        const backendData = response?.data || {};

        const normalizedData = {
          ...getDefaultSection(active),
          ...backendData,
        };

        if (active === "values") {
          normalizedData.items = normalizeValueItems(backendData.items);
        }

        setSections((prev) => ({
          ...prev,

          [active]: {
            ...normalizedData,

            updatedAt: response?.updatedAt || null,

            status: response?.status || "draft",
          },
        }));
      } catch (error) {
        if (!alive) {
          return;
        }

        toast.error(error?.message || `Failed to load ${active} section.`);

        setSections((prev) => ({
          ...prev,

          [active]: {
            ...getDefaultSection(active),

            updatedAt: null,

            status: "draft",
          },
        }));
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    }

    loadSection();

    return () => {
      alive = false;
    };
  }, [active, toast]);

  // ---------------------------------------------------------
  // Current page
  // ---------------------------------------------------------

  const page = useMemo(() => {
    return (
      sections[active] || {
        ...getDefaultSection(active),

        updatedAt: null,

        status: "draft",
      }
    );
  }, [sections, active]);

  // ---------------------------------------------------------
  // Generic section update
  // ---------------------------------------------------------

  const update = (patch) => {
    setSections((prev) => ({
      ...prev,

      [active]: {
        ...(prev[active] || getDefaultSection(active)),

        ...patch,

        updatedAt: new Date().toISOString(),
      },
    }));
  };

  // ---------------------------------------------------------
  // VALUES helpers
  // ---------------------------------------------------------

  const valueItems = useMemo(() => {
    return normalizeValueItems(page.items);
  }, [page.items]);

  const updateValueItem = (index, patch) => {
    const nextItems = valueItems.map((item, itemIndex) =>
      itemIndex === index
        ? {
            ...item,
            ...patch,
          }
        : item,
    );

    update({
      items: nextItems,
    });
  };

  const addValueItem = () => {
    update({
      items: [...valueItems, createEmptyValue()],
    });
  };

  const removeValueItem = (index) => {
    const nextItems = valueItems.filter((_, itemIndex) => itemIndex !== index);

    update({
      items: nextItems,
    });
  };

  const moveValueItem = (index, direction) => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= valueItems.length) {
      return;
    }

    const nextItems = [...valueItems];

    const current = nextItems[index];

    nextItems[index] = nextItems[targetIndex];

    nextItems[targetIndex] = current;

    update({
      items: nextItems,
    });
  };

  // ---------------------------------------------------------
  // Build backend payload
  // ---------------------------------------------------------

  const buildPayload = () => {
    const data = {};

    switch (active) {
      case "about":
        return {
          title: page.title || "",

          subtitle: page.subtitle || "",

          content: page.content || "",

          image: page.image || "",

          history: page.history || "",

          highlights: Array.isArray(page.highlights) ? page.highlights : [],
        };

      case "mission":
        return {
          title: page.title || "",

          content: page.content || "",

          points: Array.isArray(page.points) ? page.points : [],

          image: page.image || "",
        };

      case "vision":
        return {
          title: page.title || "",

          content: page.content || "",

          points: Array.isArray(page.points) ? page.points : [],

          image: page.image || "",
        };

      case "values":
        return {
          title: page.title || "",

          intro: page.intro || "",

          items: valueItems
            .map((item) => ({
              title: item.title || "",

              description: item.description || "",
            }))
            .filter((item) => item.title.trim() || item.description.trim()),
        };

      default:
        return data;
    }
  };

  // ---------------------------------------------------------
  // Persist
  // ---------------------------------------------------------

  const persist = async (status) => {
    setSaving(true);

    try {
      const payload = buildPayload();

      const response = await organizationService.updateSection(active, payload);

      const savedData = response?.data || payload;

      const normalizedSavedData = {
        ...savedData,
      };

      if (active === "values") {
        normalizedSavedData.items = normalizeValueItems(savedData.items);
      }

      setSections((prev) => ({
        ...prev,

        [active]: {
          ...prev[active],

          ...normalizedSavedData,

          updatedAt: response?.updatedAt || new Date().toISOString(),

          status,
        },
      }));

      toast.success(
        status === "published"
          ? `${getSectionLabel(active)} published successfully.`
          : `${getSectionLabel(active)} draft saved successfully.`,
      );
    } catch (error) {
      toast.error(
        error?.message || `Failed to save ${getSectionLabel(active)}.`,
      );
    } finally {
      setSaving(false);
    }
  };

  const getSectionLabel = (key) =>
    SECTIONS.find((item) => item.key === key)?.label || key;

  // ---------------------------------------------------------
  // Loading
  // ---------------------------------------------------------

  if (loading) {
    return <LoadingState label="Loading organization content…" />;
  }

  // ---------------------------------------------------------
  // Render
  // ---------------------------------------------------------

  return (
    <>
      <PageHeader
        title="Organization pages"
        description="Manage the approved About Us, Mission, Vision and Values content used by the website and mobile app."
        actions={
          <>
            <Button
              variant="secondary"
              icon={Save}
              loading={saving}
              onClick={() => persist("draft")}
            >
              Save draft
            </Button>

            <Button
              icon={Send}
              loading={saving}
              onClick={() => persist("published")}
            >
              Publish
            </Button>
          </>
        }
      />

      <Tabs
        className="mb-4"
        tabs={SECTIONS.map((item) => ({
          value: item.key,
          label: item.label,
        }))}
        value={active}
        onChange={setActive}
      />

      <PlaceholderNotice className="mb-4">
        All organization content should be officially approved before
        publishing. Do not publish unverified history, claims, statistics or
        organizational information.
      </PlaceholderNotice>

      <Card>
        <CardHeader
          title={getSectionLabel(active)}
          description={
            page.updatedAt
              ? `Last updated ${formatDate(page.updatedAt)}`
              : "Not updated yet"
          }
          actions={<StatusBadge status={page.status || "draft"} />}
        />

        <CardBody>
          {/* =====================================================
              ABOUT
          ====================================================== */}

          {active === "about" && (
            <div className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-medium">Title</label>

                <input
                  type="text"
                  value={page.title || ""}
                  onChange={(event) =>
                    update({
                      title: event.target.value,
                    })
                  }
                  placeholder="About Us"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Subtitle
                </label>

                <input
                  type="text"
                  value={page.subtitle || ""}
                  onChange={(event) =>
                    update({
                      subtitle: event.target.value,
                    })
                  }
                  placeholder="Short introduction"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <RichTextEditor
                label="About content"
                value={page.content || ""}
                onChange={(value) =>
                  update({
                    content: value,
                  })
                }
                placeholder="Write the approved About Us content…"
              />

              <RichTextEditor
                label="History / Journey"
                value={page.history || ""}
                onChange={(value) =>
                  update({
                    history: value,
                  })
                }
                placeholder="Write the approved history / journey…"
              />
            </div>
          )}

          {/* =====================================================
              MISSION
          ====================================================== */}

          {active === "mission" && (
            <div className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-medium">Title</label>

                <input
                  type="text"
                  value={page.title || ""}
                  onChange={(event) =>
                    update({
                      title: event.target.value,
                    })
                  }
                  placeholder="Our Mission"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <RichTextEditor
                label="Mission content"
                value={page.content || ""}
                onChange={(value) =>
                  update({
                    content: value,
                  })
                }
                placeholder="Write the approved mission statement…"
              />
            </div>
          )}

          {/* =====================================================
              VISION
          ====================================================== */}

          {active === "vision" && (
            <div className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-medium">Title</label>

                <input
                  type="text"
                  value={page.title || ""}
                  onChange={(event) =>
                    update({
                      title: event.target.value,
                    })
                  }
                  placeholder="Our Vision"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <RichTextEditor
                label="Vision content"
                value={page.content || ""}
                onChange={(value) =>
                  update({
                    content: value,
                  })
                }
                placeholder="Write the approved vision statement…"
              />
            </div>
          )}

          {/* =====================================================
              VALUES
          ====================================================== */}

          {active === "values" && (
            <div className="space-y-6">
              {/* Title */}

              <div>
                <label className="mb-2 block text-sm font-medium">Title</label>

                <input
                  type="text"
                  value={page.title || ""}
                  onChange={(event) =>
                    update({
                      title: event.target.value,
                    })
                  }
                  placeholder="Our Values"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              {/* Introduction */}

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Introduction
                </label>

                <textarea
                  value={page.intro || ""}
                  onChange={(event) =>
                    update({
                      intro: event.target.value,
                    })
                  }
                  placeholder="Short introduction to organizational values…"
                  rows={4}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              {/* Values heading */}

              <div className="flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Individual values
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Add the values that should appear on the public website.
                  </p>
                </div>

                <Button icon={Plus} onClick={addValueItem} disabled={saving}>
                  Add value
                </Button>
              </div>

              {/* Empty state */}

              {valueItems.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                  <div className="mx-auto max-w-md">
                    <h4 className="text-sm font-semibold text-slate-800">
                      No values added yet
                    </h4>

                    <p className="mt-1 text-sm text-slate-500">
                      Add your organisation's values here. They will be saved
                      inside `values.items` and can then be displayed on the
                      public website.
                    </p>

                    <div className="mt-4">
                      <Button
                        icon={Plus}
                        onClick={addValueItem}
                        disabled={saving}
                      >
                        Add first value
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Value items */}

              {valueItems.length > 0 && (
                <div className="space-y-4">
                  {valueItems.map((item, index) => (
                    <div
                      key={`value-${index}`}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      {/* Item header */}

                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-sm font-semibold text-emerald-700">
                            {index + 1}
                          </div>

                          <div>
                            <p className="text-sm font-semibold text-slate-800">
                              Value {index + 1}
                            </p>

                            <p className="text-xs text-slate-500">
                              Appears in this order on the website
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="secondary"
                            icon={ArrowUp}
                            disabled={index === 0 || saving}
                            onClick={() => moveValueItem(index, "up")}
                            aria-label="Move value up"
                          />

                          <Button
                            variant="secondary"
                            icon={ArrowDown}
                            disabled={index === valueItems.length - 1 || saving}
                            onClick={() => moveValueItem(index, "down")}
                            aria-label="Move value down"
                          />

                          <Button
                            variant="secondary"
                            icon={Trash2}
                            disabled={saving}
                            onClick={() => removeValueItem(index)}
                            aria-label="Delete value"
                          />
                        </div>
                      </div>

                      {/* Value title */}

                      <div className="mb-4">
                        <label className="mb-2 block text-sm font-medium">
                          Value title
                        </label>

                        <input
                          type="text"
                          value={item.title || ""}
                          onChange={(event) =>
                            updateValueItem(index, {
                              title: event.target.value,
                            })
                          }
                          placeholder="e.g. Adherence to Quran & Sunnah"
                          disabled={saving}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 disabled:bg-slate-50"
                        />
                      </div>

                      {/* Value description */}

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Description
                        </label>

                        <textarea
                          value={item.description || ""}
                          onChange={(event) =>
                            updateValueItem(index, {
                              description: event.target.value,
                            })
                          }
                          placeholder="Explain this value briefly…"
                          rows={4}
                          disabled={saving}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 disabled:bg-slate-50"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add another */}

              {valueItems.length > 0 && (
                <div className="flex justify-center border-t border-slate-200 pt-5">
                  <Button
                    variant="secondary"
                    icon={Plus}
                    onClick={addValueItem}
                    disabled={saving}
                  >
                    Add another value
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardBody>

        {/* =====================================================
            FOOTER ACTIONS
        ====================================================== */}

        <CardFooter>
          <Button
            variant="secondary"
            icon={Save}
            loading={saving}
            onClick={() => persist("draft")}
          >
            Save draft
          </Button>

          <Button
            icon={Send}
            loading={saving}
            onClick={() => persist("published")}
          >
            Publish
          </Button>
        </CardFooter>
      </Card>
    </>
  );
}

export default OrgPageEditor;
