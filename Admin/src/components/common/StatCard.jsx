import { cn } from "../../utils/cn";
import { formatNumber } from "../../utils/format";

export function StatCard({ label, value, icon: Icon, hint, tone = "green", onClick }) {
  const tones = {
    green: "bg-emerald-50 text-emerald-deep",
    gold: "bg-gold-50 text-gold",
    slate: "bg-slate-100 text-slate-600",
  };
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-xl border border-slate-200/80 bg-white p-4 text-left shadow-sm shadow-slate-900/[0.03] transition",
        onClick && "hover:border-emerald-deep/30 hover:shadow-md"
      )}
    >
      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", tones[tone])}>
        {Icon && <Icon size={18} aria-hidden="true" />}
      </span>
      <span className="min-w-0">
        <span className="block text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
        <span className="mt-0.5 block text-xl font-semibold text-forest-900">
          {typeof value === "number" ? formatNumber(value) : value}
        </span>
        {hint && <span className="mt-0.5 block truncate text-[11px] text-slate-400">{hint}</span>}
      </span>
    </Tag>
  );
}

export default StatCard;
