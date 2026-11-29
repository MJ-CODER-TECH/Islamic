import { cn } from "../../utils/cn";

/** Consistent icon-button row actions used in every DataTable. */
export function RowActions({ actions = [] }) {
  return (
    <div className="flex items-center justify-end gap-1">
      {actions
        .filter(Boolean)
        .map(({ icon: Icon, label, onClick, tone = "default", disabled }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            disabled={disabled}
            title={label}
            aria-label={label}
            className={cn(
              "rounded-md p-1.5 transition disabled:opacity-40",
              tone === "danger"
                ? "text-slate-400 hover:bg-red-50 hover:text-red-600"
                : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-deep"
            )}
          >
            <Icon size={15} />
          </button>
        ))}
    </div>
  );
}

export default RowActions;
