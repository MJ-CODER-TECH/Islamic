import { NavLink } from "react-router-dom";

const TABS = [
  { to: "/books", label: "Books", end: true },
  { to: "/books/categories", label: "Categories" },
  { to: "/books/chapters", label: "Chapters" },
  { to: "/books/audio", label: "Audio" },
];

export default function BookNav() {
  return (
    <nav className="mb-4 flex flex-wrap gap-1 border-b border-slate-200">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) =>
            `-mb-px border-b-2 px-4 py-2 text-sm font-medium transition ${
              isActive
                ? "border-emerald-600 text-emerald-700"
                : "border-transparent text-slate-500 hover:text-forest-900"
            }`
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
