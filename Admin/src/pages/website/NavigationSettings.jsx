import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Save,
  GripVertical,
  ExternalLink,
  Loader2,
} from "lucide-react";

import Card from "../../components/common/Card";
import Button from "../../components/common/Button";

import { navigationService } from "../../services/websiteService";
import { useToast } from "../../context/ToastContext";

const DEFAULT_NAVIGATION = {
  items: [],
  ctaLabel: "",
  ctaUrl: "",
};

const createEmptyItem = (order = 1) => ({
  label: "",
  url: "",
  order,
  visible: true,
});

const getItemId = (item, index) =>
  item?.id || item?._id || item?.$oid || `navigation-item-${index}`;

export default function NavigationSettings() {
  const { toast } = useToast();

  const [navigation, setNavigation] = useState(DEFAULT_NAVIGATION);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadNavigation();
  }, []);

  async function loadNavigation() {
    try {
      setLoading(true);
      setError("");

      const response = await navigationService.read();

      const data = response?.data ?? response ?? {};

      setNavigation({
        ...DEFAULT_NAVIGATION,
        ...data,
        items: Array.isArray(data?.items)
          ? data.items.map((item, index) => ({
              ...item,
              label: item?.label || "",
              url: item?.url || "",
              order: Number(item?.order) || index + 1,
              visible: item?.visible !== false,
            }))
          : [],
      });
    } catch (err) {
      console.error("Failed to load navigation:", err);

      setError(err?.message || "Failed to load navigation settings.");
    } finally {
      setLoading(false);
    }
  }

  function updateField(field, value) {
    setNavigation((prev) => ({
      ...prev,
      [field]: value,
    }));
  }

  function updateItem(index, field, value) {
    setNavigation((prev) => ({
      ...prev,
      items: prev.items.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]: value,
            }
          : item,
      ),
    }));
  }

  function addItem() {
    setNavigation((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyItem(prev.items.length + 1)],
    }));
  }

  function removeItem(index) {
    setNavigation((prev) => ({
      ...prev,
      items: prev.items
        .filter((_, itemIndex) => itemIndex !== index)
        .map((item, itemIndex) => ({
          ...item,
          order: itemIndex + 1,
        })),
    }));
  }

  function moveItem(index, direction) {
    setNavigation((prev) => {
      const items = [...prev.items];

      const targetIndex = direction === "up" ? index - 1 : index + 1;

      if (targetIndex < 0 || targetIndex >= items.length) {
        return prev;
      }

      [items[index], items[targetIndex]] = [items[targetIndex], items[index]];

      return {
        ...prev,
        items: items.map((item, itemIndex) => ({
          ...item,
          order: itemIndex + 1,
        })),
      };
    });
  }

  function toggleVisibility(index) {
    setNavigation((prev) => ({
      ...prev,
      items: prev.items.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              visible: item.visible === false,
            }
          : item,
      ),
    }));
  }

  async function saveNavigation() {
    try {
      setSaving(true);

      /*
       * Backend navigation schema:
       *
       * {
       *   items: [],
       *   ctaLabel: "",
       *   ctaUrl: ""
       * }
       *
       * IDs are frontend/database metadata and are not
       * required in the update payload.
       */

      const payload = {
        items: navigation.items.map((item, index) => ({
          label: String(item?.label || "").trim(),
          url: String(item?.url || "").trim(),
          order: index + 1,
          visible: item?.visible !== false,
        })),

        ctaLabel: String(navigation.ctaLabel || "").trim(),

        ctaUrl: String(navigation.ctaUrl || "").trim(),
      };

      const response = await navigationService.save(payload);

      const saved = response?.data ?? response ?? payload;

      setNavigation({
        ...DEFAULT_NAVIGATION,
        ...saved,
        items: Array.isArray(saved?.items)
          ? saved.items.map((item, index) => ({
              ...item,
              order: Number(item?.order) || index + 1,
              visible: item?.visible !== false,
            }))
          : payload.items,
      });

      if (toast?.success) {
        toast.success("Navigation settings saved successfully.");
      }
    } catch (err) {
      console.error("Failed to save navigation:", err);

      const message = err?.message || "Failed to save navigation settings.";

      if (toast?.error) {
        toast.error(message);
      } else {
        console.error(message);
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />

          <span>Loading navigation settings...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-5">
        <h2 className="text-base font-semibold text-red-800">
          Unable to load navigation
        </h2>

        <p className="mt-1 text-sm text-red-700">{error}</p>

        <Button type="button" onClick={loadNavigation} className="mt-4">
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Navigation</h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage the public website navigation menu and CTA.
          </p>
        </div>

        <Button
          type="button"
          onClick={saveNavigation}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}

          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {/* =====================================================
          NAVIGATION ITEMS
      ====================================================== */}

      <Card>
        <div className="border-b border-slate-200 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Menu Items
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Add, edit, reorder, or hide navigation links.
              </p>
            </div>

            <Button
              type="button"
              onClick={addItem}
              className="inline-flex items-center justify-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Add Item
            </Button>
          </div>
        </div>

        <div className="p-5">
          {navigation.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
                <GripVertical className="h-5 w-5" />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-slate-800">
                No navigation items
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Add your first navigation menu item.
              </p>

              <Button
                type="button"
                onClick={addItem}
                className="mt-4 inline-flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Item
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {navigation.items.map((item, index) => {
                const itemId = getItemId(item, index);

                return (
                  <div
                    key={itemId}
                    className={`rounded-xl border p-4 transition ${
                      item.visible === false
                        ? "border-slate-200 bg-slate-50 opacity-70"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                      {/* ==========================
                            ORDER
                        =========================== */}

                      <div className="flex items-center gap-2 pt-2">
                        <GripVertical className="h-5 w-5 text-slate-400" />

                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-sm font-medium text-slate-600">
                          {index + 1}
                        </span>
                      </div>

                      {/* ==========================
                            FIELDS
                        =========================== */}

                      <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2">
                        {/* LABEL */}

                        <div>
                          <label
                            htmlFor={`navigation-label-${itemId}`}
                            className="mb-1.5 block text-sm font-medium text-slate-700"
                          >
                            Label
                          </label>

                          <input
                            id={`navigation-label-${itemId}`}
                            type="text"
                            value={item.label || ""}
                            onChange={(e) =>
                              updateItem(index, "label", e.target.value)
                            }
                            placeholder="About Us"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                          />
                        </div>

                        {/* URL */}

                        <div>
                          <label
                            htmlFor={`navigation-url-${itemId}`}
                            className="mb-1.5 block text-sm font-medium text-slate-700"
                          >
                            URL
                          </label>

                          <input
                            id={`navigation-url-${itemId}`}
                            type="text"
                            value={item.url || ""}
                            onChange={(e) =>
                              updateItem(index, "url", e.target.value)
                            }
                            placeholder="/about"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                          />
                        </div>

                        {/* ==========================
                              ACTIONS
                          =========================== */}

                        <div className="flex flex-wrap items-center gap-2 md:col-span-2">
                          {/* VISIBILITY */}

                          <button
                            type="button"
                            onClick={() => toggleVisibility(index)}
                            className={`inline-flex items-center rounded-full px-3 py-1.5 text-sm font-medium transition ${
                              item.visible !== false
                                ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                                : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                            }`}
                          >
                            {item.visible !== false ? "Visible" : "Hidden"}
                          </button>

                          {/* MOVE UP */}

                          <button
                            type="button"
                            onClick={() => moveItem(index, "up")}
                            disabled={index === 0}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Move Up
                          </button>

                          {/* MOVE DOWN */}

                          <button
                            type="button"
                            onClick={() => moveItem(index, "down")}
                            disabled={index === navigation.items.length - 1}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Move Down
                          </button>

                          {/* PREVIEW */}

                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50"
                            >
                              Preview
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}

                          {/* REMOVE */}

                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* =====================================================
          NAVIGATION CTA
      ====================================================== */}

      <Card>
        <div className="border-b border-slate-200 p-5">
          <h2 className="text-lg font-semibold text-slate-900">
            Navigation CTA
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Configure the optional call-to-action button shown in the website
            navigation.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
          {/* CTA LABEL */}

          <div>
            <label
              htmlFor="navigation-cta-label"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              CTA Label
            </label>

            <input
              id="navigation-cta-label"
              type="text"
              value={navigation.ctaLabel || ""}
              onChange={(e) => updateField("ctaLabel", e.target.value)}
              placeholder="Contact Us"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {/* CTA URL */}

          <div>
            <label
              htmlFor="navigation-cta-url"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              CTA URL
            </label>

            <input
              id="navigation-cta-url"
              type="text"
              value={navigation.ctaUrl || ""}
              onChange={(e) => updateField("ctaUrl", e.target.value)}
              placeholder="/contact"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>
        </div>
      </Card>

      {/* =====================================================
          BOTTOM SAVE
      ====================================================== */}

      <div className="flex justify-end">
        <Button
          type="button"
          onClick={saveNavigation}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}

          {saving ? "Saving..." : "Save Navigation"}
        </Button>
      </div>
    </div>
  );
}
