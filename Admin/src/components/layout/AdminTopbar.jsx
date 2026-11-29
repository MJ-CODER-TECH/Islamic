import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, LogOut, Menu, Search, Settings, ShieldCheck, UserCircle2, X } from "lucide-react";
import { flatNav } from "../../routes/navigation";
import { useAuth } from "../../context/AuthContext";
import { cn } from "../../utils/cn";

const NOTIFICATIONS = [
  { id: 1, title: "Placeholder: lecture published", time: "2 hours ago" },
  { id: 2, title: "Placeholder: event updated", time: "Yesterday" },
  { id: 3, title: "Placeholder: media uploaded", time: "2 days ago" },
];

export function AdminTopbar({ onOpenSidebar }) {
  const [query, setQuery] = useState("");
  const [openMenu, setOpenMenu] = useState(null); // 'profile' | 'bell' | null
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const wrapRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpenMenu(null);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const results = query.trim()
    ? flatNav.filter((i) => i.label.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6)
    : [];

  const go = (to) => {
    setQuery("");
    navigate(to);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div ref={wrapRef} className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>

        {/* Global search */}
        <div className="relative flex-1 sm:max-w-md">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search modules…"
            aria-label="Search admin modules"
            className="w-full rounded-lg border border-slate-200 bg-ivory/60 py-2 pl-9 pr-8 text-sm outline-none transition focus:border-emerald-deep focus:bg-white focus:ring-2 focus:ring-emerald-deep/15"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
          {results.length > 0 && (
            <ul className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
              {results.map((r) => (
                <li key={r.to}>
                  <button
                    type="button"
                    onClick={() => go(r.to)}
                    className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-emerald-50"
                  >
                    <r.icon size={15} className="text-emerald-deep" aria-hidden="true" />
                    <span className="flex-1">{r.label}</span>
                    <span className="text-[10px] uppercase tracking-wide text-slate-400">{r.section}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-deep xl:inline-flex">
            <ShieldCheck size={13} /> Publishes to Website + App
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "bell" ? null : "bell")}
              className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100"
              aria-label="Notifications"
              aria-expanded={openMenu === "bell"}
            >
              <Bell size={19} />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold ring-2 ring-white" />
            </button>
            {openMenu === "bell" && (
              <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                <p className="border-b border-slate-100 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Notifications
                </p>
                <ul className="max-h-72 overflow-y-auto">
                  {NOTIFICATIONS.map((n) => (
                    <li key={n.id} className="border-b border-slate-50 px-4 py-3 last:border-0 hover:bg-emerald-50/50">
                      <p className="text-sm text-forest-900">{n.title}</p>
                      <p className="text-[11px] text-slate-400">{n.time}</p>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/activity-logs"
                  onClick={() => setOpenMenu(null)}
                  className="block bg-ivory/70 px-4 py-2.5 text-center text-xs font-medium text-emerald-deep hover:underline"
                >
                  View activity logs
                </Link>
              </div>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "profile" ? null : "profile")}
              className={cn(
                "flex items-center gap-2 rounded-lg px-1.5 py-1.5 transition hover:bg-slate-100",
                openMenu === "profile" && "bg-slate-100"
              )}
              aria-label="Profile menu"
              aria-expanded={openMenu === "profile"}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-deep text-xs font-semibold text-white">
                {(user?.name || "A")
                  .split(" ")
                  .map((w) => w[0])
                  .slice(0, 2)
                  .join("")}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block max-w-[9rem] truncate text-xs font-semibold text-forest-900">{user?.name}</span>
                <span className="block text-[10px] text-slate-500">{user?.role}</span>
              </span>
            </button>
            {openMenu === "profile" && (
              <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="truncate text-sm font-semibold text-forest-900">{user?.name}</p>
                  <p className="truncate text-xs text-slate-500">{user?.email}</p>
                </div>
                <Link
                  to="/settings"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-emerald-50"
                >
                  <UserCircle2 size={15} /> Profile & account
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setOpenMenu(null)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-emerald-50"
                >
                  <Settings size={15} /> Settings
                </Link>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="flex w-full items-center gap-2 border-t border-slate-100 px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut size={15} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default AdminTopbar;
