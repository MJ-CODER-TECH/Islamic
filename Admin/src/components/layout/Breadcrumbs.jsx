import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import { BREADCRUMB_LABELS } from "../../routes/navigation";

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const parts = pathname.split("/").filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-slate-500">
      <Link to="/dashboard" className="inline-flex items-center gap-1 transition hover:text-emerald-deep">
        <Home size={13} aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Home</span>
      </Link>
      {parts.map((part, i) => {
        const to = `/${parts.slice(0, i + 1).join("/")}`;
        const isLast = i === parts.length - 1;
        const label = BREADCRUMB_LABELS[part] || decodeURIComponent(part).replace(/-/g, " ");
        return (
          <span key={to} className="flex items-center gap-1">
            <ChevronRight size={12} className="text-slate-300" aria-hidden="true" />
            {isLast ? (
              <span className="font-medium capitalize text-forest-900" aria-current="page">
                {label}
              </span>
            ) : (
              <Link to={to} className="capitalize transition hover:text-emerald-deep">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export default Breadcrumbs;
