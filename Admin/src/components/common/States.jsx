import { AlertCircle, Inbox, Loader2, Info } from "lucide-react";
import Button from "./Button";
import { cn } from "../../utils/cn";

export function LoadingState({ label = "Loading…", className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-14 text-slate-500", className)} role="status">
      <Loader2 size={26} className="animate-spin text-emerald-deep" aria-hidden="true" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cn("animate-pulse rounded-md bg-slate-100", className)} />;
}

export function EmptyState({ title = "No records found.", description, actionLabel, onAction, icon: Icon = Inbox }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-deep">
        <Icon size={22} aria-hidden="true" />
      </span>
      <div>
        <p className="text-sm font-semibold text-forest-900">{title}</p>
        {description && <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>}
      </div>
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

export function ErrorState({ message = "Something went wrong.", onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center" role="alert">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
        <AlertCircle size={22} aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-red-700">{message}</p>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Used to clearly flag analytics/data that need a backend integration. */
export function PlaceholderNotice({ children, className }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border border-dashed border-gold/40 bg-gold-50/60 px-3 py-2 text-xs text-[#7a5a1f]",
        className
      )}
    >
      <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
