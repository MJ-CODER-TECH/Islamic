import { Plus, Save, Trash2 } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import Card, {
  CardBody,
  CardFooter,
  CardHeader,
} from "../../components/common/Card";
import Button from "../../components/common/Button";
import { LoadingState } from "../../components/common/States";
import useDocument from "../../hooks/useDocument";
import { footerService } from "../../services/websiteService";
import { useToast } from "../../context/ToastContext";

const DEFAULT_FOOTER = {
  aboutText: "",
  columns: [],
  socialLinks: [],
  copyrightText: "",
  bottomLinks: [],
};

const SOCIAL_TYPES = [
  "facebook",
  "instagram",
  "youtube",
  "x",
  "whatsapp",
  "telegram",
];

const getId = (item, index) =>
  item?.id || item?._id || item?.$oid || `item-${index}`;

function normalizeFooter(data) {
  return {
    ...DEFAULT_FOOTER,
    ...(data || {}),
    aboutText: data?.aboutText || "",
    columns: Array.isArray(data?.columns) ? data.columns : [],
    socialLinks: Array.isArray(data?.socialLinks) ? data.socialLinks : [],
    copyrightText: data?.copyrightText || "",
    bottomLinks: Array.isArray(data?.bottomLinks) ? data.bottomLinks : [],
  };
}

export function FooterSettings() {
  const { data, setData, setField, loading, saving, save } = useDocument(
    footerService,
    DEFAULT_FOOTER,
  );

  const toast = useToast();

  const footer = normalizeFooter(data);

  const onSave = async () => {
    try {
      await save();
      toast?.success?.("Footer settings saved.");
    } catch (error) {
      toast?.error?.(error?.message || "Failed to save footer settings.");
    }
  };

  /* -----------------------------
     COLUMNS
  ----------------------------- */

  const addColumn = () => {
    setData((prev) => ({
      ...normalizeFooter(prev),
      columns: [
        ...normalizeFooter(prev).columns,
        {
          id: `column-${Date.now()}`,
          title: "",
          links: [],
        },
      ],
    }));
  };

  const updateColumn = (columnId, patch) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        columns: current.columns.map((column, index) =>
          getId(column, index) === columnId
            ? {
                ...column,
                ...patch,
              }
            : column,
        ),
      };
    });
  };

  const removeColumn = (columnId) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        columns: current.columns.filter(
          (column, index) => getId(column, index) !== columnId,
        ),
      };
    });
  };

  const addColumnLink = (columnId) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        columns: current.columns.map((column, index) => {
          if (getId(column, index) !== columnId) {
            return column;
          }

          return {
            ...column,
            links: [
              ...(Array.isArray(column.links) ? column.links : []),
              {
                id: `column-link-${Date.now()}`,
                label: "",
                url: "",
              },
            ],
          };
        }),
      };
    });
  };

  const updateColumnLink = (columnId, linkId, patch) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        columns: current.columns.map((column, columnIndex) => {
          if (getId(column, columnIndex) !== columnId) {
            return column;
          }

          const links = Array.isArray(column.links) ? column.links : [];

          return {
            ...column,
            links: links.map((link, linkIndex) =>
              getId(link, linkIndex) === linkId
                ? {
                    ...link,
                    ...patch,
                  }
                : link,
            ),
          };
        }),
      };
    });
  };

  const removeColumnLink = (columnId, linkId) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        columns: current.columns.map((column, columnIndex) => {
          if (getId(column, columnIndex) !== columnId) {
            return column;
          }

          const links = Array.isArray(column.links) ? column.links : [];

          return {
            ...column,
            links: links.filter(
              (link, linkIndex) => getId(link, linkIndex) !== linkId,
            ),
          };
        }),
      };
    });
  };

  /* -----------------------------
     SOCIAL LINKS
  ----------------------------- */

  const addSocialLink = () => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        socialLinks: [
          ...current.socialLinks,
          {
            id: `social-${Date.now()}`,
            platform: "facebook",
            url: "",
          },
        ],
      };
    });
  };

  const updateSocialLink = (id, patch) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        socialLinks: current.socialLinks.map((social, index) =>
          getId(social, index) === id
            ? {
                ...social,
                ...patch,
              }
            : social,
        ),
      };
    });
  };

  const removeSocialLink = (id) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        socialLinks: current.socialLinks.filter(
          (social, index) => getId(social, index) !== id,
        ),
      };
    });
  };

  /* -----------------------------
     BOTTOM LINKS
  ----------------------------- */

  const addBottomLink = () => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        bottomLinks: [
          ...current.bottomLinks,
          {
            id: `bottom-${Date.now()}`,
            label: "",
            url: "",
          },
        ],
      };
    });
  };

  const updateBottomLink = (id, patch) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        bottomLinks: current.bottomLinks.map((link, index) =>
          getId(link, index) === id
            ? {
                ...link,
                ...patch,
              }
            : link,
        ),
      };
    });
  };

  const removeBottomLink = (id) => {
    setData((prev) => {
      const current = normalizeFooter(prev);

      return {
        ...current,
        bottomLinks: current.bottomLinks.filter(
          (link, index) => getId(link, index) !== id,
        ),
      };
    });
  };

  if (loading) {
    return <LoadingState label="Loading footer settings…" />;
  }

  return (
    <>
      <PageHeader
        title="Footer"
        description="Manage the public website footer, navigation columns, social links and legal links."
        actions={
          <Button icon={Save} loading={saving} onClick={onSave}>
            Save changes
          </Button>
        }
      />

      <div className="space-y-4">
        {/* ABOUT + COPYRIGHT */}

        <Card>
          <CardHeader
            title="Footer content"
            description="Main footer description and copyright text."
          />

          <CardBody className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                About text
              </label>

              <textarea
                rows={5}
                value={footer.aboutText}
                onChange={(e) => setField("aboutText", e.target.value)}
                placeholder="Short description displayed in the website footer."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Copyright text
              </label>

              <input
                type="text"
                value={footer.copyrightText}
                onChange={(e) => setField("copyrightText", e.target.value)}
                placeholder="© 2026 Sunni Dawate Islami. All rights reserved."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </CardBody>
        </Card>

        {/* FOOTER COLUMNS */}

        <Card>
          <CardHeader
            title="Footer columns"
            description="Create groups of navigation links displayed in the footer."
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={Plus}
                onClick={addColumn}
              >
                Add column
              </Button>
            }
          />

          <CardBody className="space-y-4">
            {footer.columns.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No footer columns added yet.
              </div>
            )}

            {footer.columns.map((column, columnIndex) => {
              const columnId = getId(column, columnIndex);

              const columnLinks = Array.isArray(column.links)
                ? column.links
                : [];

              return (
                <div
                  key={columnId}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        Column {columnIndex + 1}
                      </h3>
                    </div>

                    <Button
                      size="sm"
                      variant="outlineDanger"
                      icon={Trash2}
                      onClick={() => removeColumn(columnId)}
                    >
                      Remove
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Column title
                      </label>

                      <input
                        type="text"
                        value={column.title || ""}
                        onChange={(e) =>
                          updateColumn(columnId, {
                            title: e.target.value,
                          })
                        }
                        placeholder="Quick Links"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                      />
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <h4 className="text-sm font-semibold text-slate-800">
                          Links
                        </h4>

                        <Button
                          size="sm"
                          variant="secondary"
                          icon={Plus}
                          onClick={() => addColumnLink(columnId)}
                        >
                          Add link
                        </Button>
                      </div>

                      {columnLinks.length === 0 && (
                        <p className="text-sm text-slate-500">
                          No links in this column.
                        </p>
                      )}

                      {columnLinks.map((link, linkIndex) => {
                        const linkId = getId(link, linkIndex);

                        return (
                          <div
                            key={linkId}
                            className="grid gap-3 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-[1fr_1fr_auto]"
                          >
                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-600">
                                Label
                              </label>

                              <input
                                type="text"
                                value={link.label || ""}
                                onChange={(e) =>
                                  updateColumnLink(columnId, linkId, {
                                    label: e.target.value,
                                  })
                                }
                                placeholder="About Us"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                              />
                            </div>

                            <div>
                              <label className="mb-1 block text-xs font-medium text-slate-600">
                                URL
                              </label>

                              <input
                                type="text"
                                value={link.url || ""}
                                onChange={(e) =>
                                  updateColumnLink(columnId, linkId, {
                                    url: e.target.value,
                                  })
                                }
                                placeholder="/about"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                              />
                            </div>

                            <Button
                              variant="outlineDanger"
                              icon={Trash2}
                              onClick={() => removeColumnLink(columnId, linkId)}
                            >
                              Remove
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </CardBody>

          <CardFooter>
            <Button icon={Save} loading={saving} onClick={onSave}>
              Save changes
            </Button>
          </CardFooter>
        </Card>

        {/* SOCIAL LINKS */}

        <Card>
          <CardHeader
            title="Social links"
            description="Only add verified social media URLs."
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={Plus}
                onClick={addSocialLink}
              >
                Add social link
              </Button>
            }
          />

          <CardBody className="space-y-3">
            {footer.socialLinks.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No social links added yet.
              </div>
            )}

            {footer.socialLinks.map((social, index) => {
              const id = getId(social, index);

              return (
                <div
                  key={id}
                  className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-[220px_1fr_auto]"
                >
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Platform
                    </label>

                    <select
                      value={social.platform || "facebook"}
                      onChange={(e) =>
                        updateSocialLink(id, {
                          platform: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    >
                      {SOCIAL_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {type === "x"
                            ? "X (Twitter)"
                            : type.charAt(0).toUpperCase() + type.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      URL
                    </label>

                    <input
                      type="url"
                      value={social.url || ""}
                      onChange={(e) =>
                        updateSocialLink(id, {
                          url: e.target.value,
                        })
                      }
                      placeholder="https://…"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  <Button
                    variant="outlineDanger"
                    icon={Trash2}
                    onClick={() => removeSocialLink(id)}
                  >
                    Remove
                  </Button>
                </div>
              );
            })}
          </CardBody>
        </Card>

        {/* BOTTOM LINKS */}

        <Card>
          <CardHeader
            title="Bottom links"
            description="Legal and utility links shown near the copyright area."
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={Plus}
                onClick={addBottomLink}
              >
                Add bottom link
              </Button>
            }
          />

          <CardBody className="space-y-3">
            {footer.bottomLinks.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No bottom links added yet.
              </div>
            )}

            {footer.bottomLinks.map((link, index) => {
              const id = getId(link, index);

              return (
                <div
                  key={id}
                  className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-[1fr_1fr_auto]"
                >
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Label
                    </label>

                    <input
                      type="text"
                      value={link.label || ""}
                      onChange={(e) =>
                        updateBottomLink(id, {
                          label: e.target.value,
                        })
                      }
                      placeholder="Privacy Policy"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      URL
                    </label>

                    <input
                      type="text"
                      value={link.url || ""}
                      onChange={(e) =>
                        updateBottomLink(id, {
                          url: e.target.value,
                        })
                      }
                      placeholder="/privacy-policy"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  <Button
                    variant="outlineDanger"
                    icon={Trash2}
                    onClick={() => removeBottomLink(id)}
                  >
                    Remove
                  </Button>
                </div>
              );
            })}
          </CardBody>

          <CardFooter>
            <Button icon={Save} loading={saving} onClick={onSave}>
              Save changes
            </Button>
          </CardFooter>
        </Card>
      </div>
    </>
  );
}

export default FooterSettings;
