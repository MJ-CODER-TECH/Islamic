import { Globe, Smartphone } from "lucide-react";
import Card, { CardBody, CardHeader } from "../common/Card";
import { Checkbox, Select, Toggle, DateInput } from "../forms/FormControls";

/**
 * Shared publishing sidebar used by every content module.
 *
 * This is the heart of the "create once, publish everywhere" architecture:
 * a single record carries its status, publish date and the list of consumers
 * (website / mobile app). There are NO duplicate platform-specific forms.
 */
export function PublishingPanel({
  status,
  onStatusChange,
  publishDate,
  onPublishDateChange,
  featured,
  onFeaturedChange,
  channels = [],
  onChannelsChange,
  statusOptions = ["draft", "published", "scheduled", "archived"],
  extra,
}) {
  const toggleChannel = (value, checked) =>
    onChannelsChange(checked ? [...new Set([...channels, value])] : channels.filter((c) => c !== value));

  return (
    <Card>
      <CardHeader title="Publishing" description="One record — distributed to every connected platform." />
      <CardBody className="space-y-4">
        <Select label="Status" value={status} onChange={(e) => onStatusChange(e.target.value)} options={statusOptions} />
        {onPublishDateChange && (
          <DateInput
            label="Publish date"
            name="publishDate"
            value={publishDate ? String(publishDate).slice(0, 10) : ""}
            onChange={(e) => onPublishDateChange(e.target.value)}
            hint="Set a future date to schedule publication."
          />
        )}

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Distribution channels</p>
          <div className="space-y-2 rounded-lg border border-slate-200 p-3">
            <Checkbox
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Globe size={13} className="text-emerald-deep" /> Website
                </span>
              }
              checked={channels.includes("website")}
              onChange={(c) => toggleChannel("website", c)}
            />
            <Checkbox
              label={
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone size={13} className="text-gold" /> Mobile application
                </span>
              }
              checked={channels.includes("app")}
              onChange={(c) => toggleChannel("app", c)}
            />
            <p className="pt-1 text-[11px] leading-relaxed text-slate-400">
              The backend serves this same record to each selected consumer — no duplicate entry required.
            </p>
          </div>
        </div>

        {onFeaturedChange && (
          <Toggle
            label="Featured"
            description="Highlight this item on the website homepage and app home screen."
            checked={Boolean(featured)}
            onChange={onFeaturedChange}
          />
        )}
        {extra}
      </CardBody>
    </Card>
  );
}

export default PublishingPanel;
