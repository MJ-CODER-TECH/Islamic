import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import { ToastProvider } from "../../context/ToastContext.jsx";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import SearchModal from "../common/SearchModal.jsx";
import HomeAdvertisement from "../home/HomeAdvertisement.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
}

export default function Layout() {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      const target = e.target;

      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };

    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <ToastProvider>
      <ScrollToTop />

      {/* =====================================================
          SKIP TO CONTENT
      ===================================================== */}

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[130] focus:rounded-full focus:bg-brand-900 focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to content
      </a>

      {/* =====================================================
          GLOBAL WEBSITE LAYOUT
      ===================================================== */}

      <div className="flex min-h-screen flex-col">
        {/* Navbar */}

        <Navbar onOpenSearch={() => setSearchOpen(true)} />

        {/* =================================================
            GLOBAL ADVERTISEMENT

            This will appear on EVERY page:
            Home
            Quran
            Lectures
            Events
            News
            Centers
            Media
            etc.

            It is placed:
            Navbar
              ↓
            Advertisement
              ↓
            Page content
        ================================================== */}

        <HomeAdvertisement />

        {/* =================================================
            PAGE CONTENT
        ================================================== */}

        <main className="flex-1" id="main-content">
          <Outlet />
        </main>

        {/* Footer */}

        <Footer />
      </div>

      {/* =====================================================
          SEARCH MODAL
      ===================================================== */}

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </ToastProvider>
  );
}
