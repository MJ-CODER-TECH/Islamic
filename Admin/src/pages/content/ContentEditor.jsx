import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Eye, Save, Send } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import Card, { CardBody, CardHeader } from "../../components/common/Card";
import Button from "../../components/common/Button";
import Modal from "../../components/modals/Modal";
import FileUpload from "../../components/upload/FileUpload";
import PublishingPanel from "../../components/content/PublishingPanel";
import RichTextEditor from "../../components/forms/RichTextEditor";
import { Input, Textarea, Select, TagInput, FormGrid } from "../../components/forms/FormControls";
import { LoadingState } from "../../components/common/States";
import contentService from "../../services/contentService";
import { useForm } from "../../hooks/useForm";
import { useToast } from "../../context/ToastContext";
import { required } from "../../utils/validators";
import { CONTENT_CATEGORIES } from "../../utils/constants";

const empty = {
  title: "",
  arabicTitle: "",
  description: "",
  arabicContent: "",
  englishContent: "",
  category: "General",
  author: "",
  tags: [],
  status: "draft",
  featured: false,
  publishDate: "",
  channels: ["website", "app"],
  cover: null,
};

export function ContentEditor() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(!isNew);
  const [preview, setPreview] = useState(false);

  const form = useForm(empty, { title: [required], category: [required] });

  useEffect(() => {
    if (isNew) return;
    let active = true;
    contentService
      .getById(id)
      .then((data) => active && data && form.setValues({ ...empty, ...data }))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isNew]);

  const persist = async (values) => {
    if (isNew) {
      const created = await contentService.create(values);
      navigate(`/content/${created.id}`, { replace: true });
      return created;
    }
    return contentService.update(id, values);
  };

  const save = form.handleSubmit(async (values) => {
    await persist(values);
    toast.success("Content saved as " + values.status + ".");
  });

  const publish = form.handleSubmit(async (values) => {
    const payload = { ...values, status: "published", publishDate: values.publishDate || new Date().toISOString() };
    form.setValues(payload);
    await persist(payload);
    toast.success("Published. The website and app will receive it through the API.");
  });

  if (loading) return <LoadingState label="Loading content…" />;

  return (
    <>
      <PageHeader
        title={isNew ? "Add Islamic Content" : "Edit Islamic Content"}
        description="Create the record once — the backend distributes it to every selected platform."
        actions={
          <>
            <Button variant="secondary" icon={ArrowLeft} onClick={() => navigate("/content")}>
              Back
            </Button>
            <Button variant="secondary" icon={Eye} onClick={() => setPreview(true)}>
              Preview
            </Button>
            <Button variant="secondary" icon={Save} loading={form.submitting} onClick={save}>
              Save draft
            </Button>
            <Button icon={Send} onClick={publish}>
              Publish
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader title="Content details" />
            <CardBody className="space-y-4">
              <Input
                label="Title"
                name="title"
                required
                value={form.values.title}
                onChange={form.handleChange}
                error={form.errors.title}
              />
              <Input
                label="Arabic title"
                name="arabicTitle"
                dir="rtl"
                value={form.values.arabicTitle}
                onChange={form.handleChange}
              />
              <Textarea
                label="Short description"
                name="description"
                value={form.values.description}
                onChange={form.handleChange}
                hint="Used in listings on the website and app."
              />
              <FormGrid>
                <Select
                  label="Category"
                  name="category"
                  required
                  value={form.values.category}
                  onChange={form.handleChange}
                  options={CONTENT_CATEGORIES}
                  error={form.errors.category}
                />
                <Input label="Author" name="author" value={form.values.author} onChange={form.handleChange} />
              </FormGrid>
              <TagInput label="Tags" value={form.values.tags || []} onChange={(v) => form.setValue("tags", v)} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="English content" />
            <CardBody>
              <RichTextEditor
                value={form.values.englishContent}
                onChange={(v) => form.setValue("englishContent", v)}
                placeholder="Write the English content…"
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Arabic content" />
            <CardBody>
              <Textarea
                name="arabicContent"
                dir="rtl"
                rows={8}
                value={form.values.arabicContent}
                onChange={form.handleChange}
                placeholder="اكتب المحتوى العربي هنا…"
              />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <PublishingPanel
            status={form.values.status}
            onStatusChange={(v) => form.setValue("status", v)}
            publishDate={form.values.publishDate}
            onPublishDateChange={(v) => form.setValue("publishDate", v)}
            featured={form.values.featured}
            onFeaturedChange={(v) => form.setValue("featured", v)}
            channels={form.values.channels || []}
            onChannelsChange={(v) => form.setValue("channels", v)}
          />

          <Card>
            <CardHeader title="Cover image" description="Shown in website and app listings" />
            <CardBody>
              <FileUpload type="image" maxSizeMb={5} onChange={(f) => form.setValue("cover", f)} />
            </CardBody>
          </Card>
        </div>
      </div>

      <Modal open={preview} onClose={() => setPreview(false)} title="Preview" size="lg">
        <article className="space-y-3">
          <h2 className="text-xl font-semibold text-forest-900">{form.values.title || "Untitled"}</h2>
          {form.values.arabicTitle && <p dir="rtl" className="text-lg">{form.values.arabicTitle}</p>}
          <p className="text-sm text-slate-600">{form.values.description}</p>
          <div
            className="rte-content text-sm text-slate-700"
            dangerouslySetInnerHTML={{ __html: form.values.englishContent || "<p>No content yet.</p>" }}
          />
          {form.values.arabicContent && (
            <p dir="rtl" className="whitespace-pre-wrap text-base leading-loose text-forest-900">
              {form.values.arabicContent}
            </p>
          )}
        </article>
      </Modal>
    </>
  );
}

export default ContentEditor;
