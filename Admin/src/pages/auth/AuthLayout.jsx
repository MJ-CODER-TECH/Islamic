import { Globe, ShieldCheck, Smartphone } from "lucide-react";

/** Shared split-screen shell for /login and /forgot-password. */
export function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Brand panel */}
      <aside className="pattern-islamic relative hidden bg-forest px-10 py-12 lg:flex lg:w-[45%] lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 ring-1 ring-gold/40">
            <svg viewBox="0 0 24 24" className="h-6 w-6 text-gold-soft" aria-hidden="true">
              <path fill="currentColor" d="M12 2l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 7.3l5-.7L12 2z" />
            </svg>
          </span>
          <div>
            <p className="text-base font-semibold text-white">Sunni Dawate Islami</p>
            <p className="text-xs text-emerald-100/70">Central Admin Panel</p>
          </div>
        </div>

        <div className="max-w-md">
          <h2 className="text-2xl font-semibold leading-snug text-white">
            One content management system for the website and the mobile application.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-emerald-50/70">
            Create content once. Publish it through the backend REST API and it becomes available to every
            connected platform — no duplicate data entry.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-emerald-50">
              <Globe size={13} /> Website
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-emerald-50">
              <Smartphone size={13} /> Mobile App
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs text-emerald-50">
              <ShieldCheck size={13} /> Role-based access
            </span>
          </div>
        </div>

        <p className="text-[11px] text-emerald-100/40">
          Placeholder interface — no real organizational data is shown until the backend is connected.
        </p>
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center bg-ivory px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-deep">
              <svg viewBox="0 0 24 24" className="h-5 w-5 text-gold-soft" aria-hidden="true">
                <path fill="currentColor" d="M12 2l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 7.3l5-.7L12 2z" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-semibold text-forest-900">Sunni Dawate Islami</p>
              <p className="text-[11px] text-slate-500">Central Admin Panel</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
            <h1 className="text-xl font-semibold tracking-tight text-forest-900">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">{description}</p>
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-5 text-center text-xs text-slate-500">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

export default AuthLayout;
