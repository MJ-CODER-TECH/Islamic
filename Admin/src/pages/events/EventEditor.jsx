import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, Send } from "lucide-react";

import PageHeader from "../../components/layout/PageHeader";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";
import FileUpload from "../../components/upload/FileUpload";
import PublishingPanel from "../../components/content/PublishingPanel";

import {
  Input,
  Textarea,
  Select,
  DateInput,
  TimeInput,
  FormGrid,
} from "../../components/forms/FormControls";

import { LoadingState } from "../../components/common/States";

import eventService from "../../services/eventService";
import { upload } from "../../services/api";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { isUrl, required } from "../../utils/validators";

/* =========================================================
   EVENT CATEGORIES
========================================================= */

const CATEGORIES = [
  "Programme",
  "Seminar",
  "Youth",
  "Community",
  "Education",
];

/* =========================================================
   EMPTY FORM
========================================================= */

const empty = {
  title: "",
  slug: "",
  description: "",

  image: null,
  imageFile: null,

  startDate: "",
  endDate: "",

  startTime: "",
  endTime: "",

  location: "",
  address: "",
  city: "",

  organizer: "",
  category: "Programme",

  registrationUrl: "",

  status: "draft",
  featured: false,
  publishedAt: "",
};

/* =========================================================
   HELPERS
========================================================= */

const getId = (item) => {
  return item?.id || item?._id || null;
};

const normalizeDate = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 10);
};

const normalizeEvent = (data) => {
  if (!data) {
    return { ...empty };
  }

  return {
    ...empty,

    ...data,

    id: getId(data),

    title: data?.title || "",
    slug: data?.slug || "",
    description: data?.description || "",

    image: data?.image || null,
    imageFile: null,

    startDate: normalizeDate(data?.startDate),
    endDate: normalizeDate(data?.endDate),

    startTime: data?.startTime || "",
    endTime: data?.endTime || "",

    location: data?.location || "",
    address: data?.address || "",
    city: data?.city || "",

    organizer: data?.organizer || "",

    category: data?.category || "Programme",

    registrationUrl: data?.registrationUrl || "",

    status: data?.status || "draft",

    featured: Boolean(data?.featured),

    publishedAt: data?.publishedAt
      ? new Date(data.publishedAt).toISOString()
      : "",
  };
};

/* =========================================================
   COMPONENT
========================================================= */

export function EventEditor() {
  const { id } = useParams();

  const isNew = !id || id === "new";

  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  /* =======================================================
     FORM
  ======================================================= */

  const form = useForm(empty, {
    title: [required],

    startDate: [required],

    registrationUrl: [
      (value) =>
        !value || isUrl(value)
          ? ""
          : "Enter a valid URL.",
    ],
  });

  /* =======================================================
     LOAD EXISTING EVENT
  ======================================================= */

  useEffect(() => {
    if (isNew) {
      return;
    }

    let active = true;

    const loadEvent = async () => {
      try {
        setLoading(true);

        const response = await eventService.getById(id);

        if (!active) {
          return;
        }

        const data = response?.data ?? response;

        if (!data) {
          throw new Error("Event data was not returned.");
        }

        form.setValues(normalizeEvent(data));
      } catch (error) {
        if (active) {
          toast.error(
            error?.message || "Unable to load event.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadEvent();

    return () => {
      active = false;
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  /* =======================================================
     UPLOAD EVENT IMAGE
     
     Backend:
     POST /api/v1/admin/uploads/image
  ======================================================= */

  const uploadEventImage = async (file) => {
    if (!(file instanceof File)) {
      return null;
    }

    const formData = new FormData();

    formData.append("file", file);

    const response = await upload(
      "/admin/uploads/image",
      formData,
    );

    const data = response?.data ?? response;

    const imageUrl =
      data?.url ||
      data?.secure_url ||
      data?.path ||
      data?.file?.url ||
      data?.file?.secure_url ||
      null;

    if (!imageUrl) {
      throw new Error(
        "Image uploaded but no image URL was returned.",
      );
    }

    return imageUrl;
  };

  /* =======================================================
     PREPARE BACKEND PAYLOAD
     
     Exact backend fields:
     
     title
     slug
     description
     image
     startDate
     endDate
     startTime
     endTime
     location
     address
     city
     organizer
     category
     registrationUrl
     status
     featured
     publishedAt
  ======================================================= */

  const preparePayload = async (values, status) => {
    let imageUrl =
      typeof values.image === "string"
        ? values.image
        : null;

    /* Upload new image only when user selected one */

    if (values.imageFile instanceof File) {
      imageUrl = await uploadEventImage(
        values.imageFile,
      );
    }

    const payload = {
      title: values.title?.trim() || "",

      slug: values.slug?.trim() || "",

      description: values.description || "",

      image: imageUrl,

      startDate: values.startDate || null,

      endDate: values.endDate || null,

      startTime: values.startTime || "",

      endTime: values.endTime || "",

      location: values.location?.trim() || "",

      address: values.address?.trim() || "",

      city: values.city?.trim() || "",

      organizer: values.organizer?.trim() || "",

      category: values.category || "Programme",

      registrationUrl:
        values.registrationUrl?.trim() || "",

      status,

      featured: Boolean(values.featured),

      publishedAt:
        status === "published"
          ? values.publishedAt ||
            new Date().toISOString()
          : values.publishedAt || null,
    };

    return payload;
  };

  /* =======================================================
     CREATE / UPDATE
  ======================================================= */

  const persist = async (payload) => {
    if (isNew) {
      const response =
        await eventService.create(payload);

      const created =
        response?.data ?? response;

      const createdId = getId(created);

      if (!createdId) {
        throw new Error(
          "Event created, but event ID was not returned.",
        );
      }

      navigate(`/events/${createdId}`, {
        replace: true,
      });

      return created;
    }

    return eventService.update(id, payload);
  };

  /* =======================================================
     SAVE
     
     IMPORTANT:
     saveWith itself is NOT passed directly to onClick.
     It is called through:
     
     onClick={() => saveWith(...)}
     
     This avoids the render-time execution bug.
  ======================================================= */

  const saveWith = (status, message) => {
    const submitHandler = form.handleSubmit(
      async (values) => {
        try {
          setSaving(true);

          /* ---------------------------------------------
             Prepare payload + upload image
          --------------------------------------------- */

          const payload = await preparePayload(
            values,
            status,
          );

          /* ---------------------------------------------
             Update local form state
          --------------------------------------------- */

          form.setValues({
            ...values,
            ...payload,
            imageFile: null,
          });

          /* ---------------------------------------------
             Save to backend
          --------------------------------------------- */

          await persist(payload);

          toast.success(message);
        } catch (error) {
          toast.error(
            error?.message ||
              "Unable to save event.",
          );
        } finally {
          setSaving(false);
        }
      },
    );

    submitHandler();
  };

  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {
    return (
      <LoadingState label="Loading event…" />
    );
  }

  /* =======================================================
     UI
  ======================================================= */

  return (
    <>
      <PageHeader
        title={isNew ? "Add Event" : "Edit Event"}
        description="A single event record powers the website events page and the mobile app."
        actions={
          <>
            {/* BACK */}

            <Button
              variant="secondary"
              icon={ArrowLeft}
              onClick={() => navigate("/events")}
              disabled={saving}
            >
              Back
            </Button>

            {/* SAVE DRAFT */}

            <Button
              variant="secondary"
              icon={Save}
              loading={
                saving || form.submitting
              }
              disabled={saving}
              onClick={() =>
                saveWith(
                  "draft",
                  "Event saved as draft.",
                )
              }
            >
              Save draft
            </Button>

            {/* PUBLISH */}

            <Button
              icon={Send}
              loading={saving}
              disabled={saving}
              onClick={() =>
                saveWith(
                  "published",
                  "Event published successfully.",
                )
              }
            >
              Publish
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {/* =================================================
            LEFT COLUMN
        ================================================= */}

        <div className="space-y-4 lg:col-span-2">
          {/* EVENT DETAILS */}

          <Card>
            <CardHeader title="Event details" />

            <CardBody className="space-y-4">
              {/* TITLE */}

              <Input
                label="Event title"
                name="title"
                required
                value={form.values.title}
                onChange={form.handleChange}
                error={form.errors.title}
                placeholder="Enter event title"
              />

              {/* SLUG */}

              <Input
                label="Slug"
                name="slug"
                placeholder="event-slug"
                value={form.values.slug}
                onChange={form.handleChange}
              />

              {/* DESCRIPTION */}

              <Textarea
                label="Description"
                name="description"
                rows={6}
                value={form.values.description}
                onChange={form.handleChange}
                placeholder="Write event description..."
              />

              {/* DATES */}

              <FormGrid cols={2}>
                <DateInput
                  label="Start date"
                  name="startDate"
                  required
                  value={form.values.startDate}
                  onChange={form.handleChange}
                  error={form.errors.startDate}
                />

                <DateInput
                  label="End date"
                  name="endDate"
                  value={form.values.endDate}
                  onChange={form.handleChange}
                />
              </FormGrid>

              {/* TIMES */}

              <FormGrid cols={2}>
                <TimeInput
                  label="Start time"
                  name="startTime"
                  value={form.values.startTime}
                  onChange={form.handleChange}
                />

                <TimeInput
                  label="End time"
                  name="endTime"
                  value={form.values.endTime}
                  onChange={form.handleChange}
                />
              </FormGrid>
            </CardBody>
          </Card>

          {/* =================================================
              LOCATION & ORGANIZER
          ================================================= */}

          <Card>
            <CardHeader title="Location & organizer" />

            <CardBody className="space-y-4">
              {/* VENUE + CITY */}

              <FormGrid cols={2}>
                <Input
                  label="Location / venue"
                  name="location"
                  value={form.values.location}
                  onChange={form.handleChange}
                  placeholder="Venue name"
                />

                <Input
                  label="City"
                  name="city"
                  value={form.values.city}
                  onChange={form.handleChange}
                  placeholder="City"
                />
              </FormGrid>

              {/* ADDRESS */}

              <Textarea
                label="Address"
                name="address"
                rows={3}
                value={form.values.address}
                onChange={form.handleChange}
                placeholder="Full venue address"
              />

              {/* ORGANIZER + CATEGORY */}

              <FormGrid cols={2}>
                <Input
                  label="Organizer"
                  name="organizer"
                  value={form.values.organizer}
                  onChange={form.handleChange}
                  placeholder="Organizer name"
                />

                <Select
                  label="Category"
                  name="category"
                  value={form.values.category}
                  onChange={form.handleChange}
                  options={CATEGORIES}
                />
              </FormGrid>

              {/* REGISTRATION URL */}

              <Input
                label="Registration URL"
                name="registrationUrl"
                placeholder="https://example.com/register"
                value={form.values.registrationUrl}
                onChange={form.handleChange}
                error={form.errors.registrationUrl}
              />
            </CardBody>
          </Card>
        </div>

        {/* =================================================
            RIGHT COLUMN
        ================================================= */}

        <div className="space-y-4">
          {/* PUBLISHING */}

          <PublishingPanel
            status={form.values.status}
            onStatusChange={(value) =>
              form.setValue("status", value)
            }
            featured={form.values.featured}
            onFeaturedChange={(value) =>
              form.setValue(
                "featured",
                value,
              )
            }
            statusOptions={[
              "draft",
              "published",
              "archived",
              "cancelled",
            ]}
          />

          {/* EVENT IMAGE */}

          <Card>
            <CardHeader title="Event image" />

            <CardBody>
              <FileUpload
                type="image"
                maxSizeMb={8}
                onChange={(file) => {
                  form.setValue(
                    "imageFile",
                    file,
                  );
                }}
              />

              {/* EXISTING IMAGE */}

              {form.values.image &&
                typeof form.values.image ===
                  "string" && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-medium text-slate-500">
                      Current image
                    </p>

                    <img
                      src={form.values.image}
                      alt={
                        form.values.title ||
                        "Event"
                      }
                      className="h-40 w-full rounded-xl border border-slate-200 object-cover"
                    />
                  </div>
                )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

export default EventEditor;