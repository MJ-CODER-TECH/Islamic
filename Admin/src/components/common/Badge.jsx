import { Globe, Smartphone } from "lucide-react";
import { cn } from "../../utils/cn";

const TONES = {
  green: "bg-emerald-50 text-emerald-deep border-emerald-100",
  gold: "bg-gold-50 text-gold border-[#efe1c4]",
  slate: "bg-slate-50 text-slate-600 border-slate-200",
  red: "bg-red-50 text-red-700 border-red-100",
  blue: "bg-sky-50 text-sky-700 border-sky-100",
  amber: "bg-amber-50 text-amber-700 border-amber-100",
};

export function Badge({ tone = "slate", className, children, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize leading-5",
        TONES[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

const STATUS_TONES = {
  published: "green",
  active: "green",
  sent: "green",
  enabled: "green",
  draft: "slate",
  inactive: "slate",
  archived: "amber",
  scheduled: "blue",
  disabled: "red",
  failed: "red",
  cancelled: "red",
  success: "green",
};

export function StatusBadge({ status }) {
  const value = String(status || "unknown").toLowerCase();
  return (
    <Badge tone={STATUS_TONES[value] || "slate"}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {value}
    </Badge>
  );
}

/** Shows which consumers receive this single content record. */
export function ChannelBadges({ channels = [] }) {
  if (!channels.length) return <span className="text-xs text-slate-400">Not distributed</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {channels.includes("website") && (
        <Badge tone="green">
          <Globe size={11} aria-hidden="true" /> Website
        </Badge>
      )}
      {channels.includes("app") && (
        <Badge tone="gold">
          <Smartphone size={11} aria-hidden="true" /> App
        </Badge>
      )}
    </div>
  );
}

export default Badge;
