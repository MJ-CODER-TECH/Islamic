import { cn } from "../../utils/cn";

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn("rounded-xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.03]", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ title, description, actions, icon: Icon, className }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5",
        className
      )}
    >
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-deep">
            <Icon size={18} aria-hidden="true" />
          </span>
        )}
        <div>
          <h3 className="text-sm font-semibold text-forest-900">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardBody({ className, children }) {
  return <div className={cn("p-4 sm:p-5", className)}>{children}</div>;
}

export function CardFooter({ className, children }) {
  return (
    <div className={cn("flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-4 py-3 sm:px-5", className)}>
      {children}
    </div>
  );
}

export default Card;
