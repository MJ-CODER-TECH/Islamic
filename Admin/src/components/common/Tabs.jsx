import { cn } from "../../utils/cn";

export function Tabs({ tabs = [], value, onChange, className }) {
  return (
    <div className={cn("scrollbar-thin -mx-1 overflow-x-auto", className)}>
      <div role="tablist" className="inline-flex min-w-full gap-1 border-b border-slate-200 px-1">
        {tabs.map((tab) => {
          const active = tab.value === value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onChange(tab.value)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition",
                active
                  ? "border-emerald-deep text-emerald-deep"
                  : "border-transparent text-slate-500 hover:text-forest-900"
              )}
            >
              {Icon && <Icon size={15} aria-hidden="true" />}
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                    active ? "bg-emerald-50 text-emerald-deep" : "bg-slate-100 text-slate-500"
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default Tabs;
