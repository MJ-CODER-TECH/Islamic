import { NavLink } from "react-router-dom";
import { X, Globe, Smartphone } from "lucide-react";
import { navSections } from "../../routes/navigation";
import { cn } from "../../utils/cn";

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 ring-1 ring-gold/40">
        {/* subtle Islamic star motif */}
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-gold-soft" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 2l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 7.3l5-.7L12 2z"
          />
        </svg>
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold leading-tight text-white">Sunni Dawate Islami</p>
        <p className="truncate text-[11px] text-emerald-100/70">Central Admin Panel</p>
      </div>
    </div>
  );
}

function NavItem({ item, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
          isActive
            ? "bg-white/12 font-semibold text-white shadow-inner ring-1 ring-white/10"
            : "text-emerald-50/75 hover:bg-white/8 hover:text-white"
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={17} className={cn("shrink-0", isActive ? "text-gold-soft" : "text-emerald-100/60")} aria-hidden="true" />
          <span className="truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  );
}

export function AdminSidebar({ open, onClose }) {
  const content = (
    <div className="flex h-full flex-col bg-forest">
      <div className="pattern-islamic border-b border-white/10">
        <div className="flex items-center justify-between">
          <Brand />
          <button
            type="button"
            onClick={onClose}
            className="mr-3 rounded-md p-2 text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <nav className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {navSections.map((section) => (
          <div key={section.title}>
            <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-100/40">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavItem key={item.to} item={item} onNavigate={onClose} />
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-4 py-3">
        <p className="text-[10px] uppercase tracking-wider text-emerald-100/40">Publishing targets</p>
        <div className="mt-2 flex gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] text-emerald-50">
            <Globe size={12} /> Website
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] text-emerald-50">
            <Smartphone size={12} /> Mobile App
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-64 shrink-0 lg:block" aria-label="Sidebar">
        {content}
      </aside>

      {/* Mobile slide-out */}
      <div
        className={cn(
          "fixed inset-0 z-50 lg:hidden",
          open ? "pointer-events-auto" : "pointer-events-none"
        )}
        aria-hidden={!open}
      >
        <div
          className={cn("absolute inset-0 bg-forest-900/50 transition-opacity", open ? "opacity-100" : "opacity-0")}
          onClick={onClose}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[17rem] max-w-[85vw] shadow-2xl transition-transform duration-200",
            open ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {content}
        </div>
      </div>
    </>
  );
}

export default AdminSidebar;
