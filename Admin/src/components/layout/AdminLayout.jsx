import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="min-h-screen bg-ivory">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:pl-64">
        <AdminTopbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main id="main-content" className="px-3 py-5 sm:px-5 lg:px-7 lg:py-7">
          <Outlet />
        </main>
        <footer className="border-t border-slate-200/70 px-5 py-4 text-center text-[11px] text-slate-400">
          Sunni Dawate Islami Admin Panel · Content published here is distributed to the website and mobile app
          through the backend REST API.
        </footer>
      </div>
    </div>
  );
}

export default AdminLayout;
