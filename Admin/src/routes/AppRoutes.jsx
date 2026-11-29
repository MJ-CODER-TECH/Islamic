import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute, { PublicOnlyRoute } from "./ProtectedRoute";
import AdminLayout from "../components/layout/AdminLayout";

import Login from "../pages/auth/Login";
import ForgotPassword from "../pages/auth/ForgotPassword";
import Dashboard from "../pages/dashboard/Dashboard";

import QuranOverview from "../pages/quran/QuranOverview";
import SurahList from "../pages/quran/SurahList";
import SurahEditor from "../pages/quran/SurahEditor";
import QuranPdf from "../pages/quran/QuranPdf";

// import BooksPage from "../pages/books/BooksPage";
import BookList from "../pages/books/BookList";
import BookCategories from "../pages/books/BookCategories";
import BookChapters from "../pages/books/BookChapters";
import BookAudio from "../pages/books/BookAudio";
import BookEditor from "../pages/books/BookEditor";


import ContentList from "../pages/content/ContentList";
import ContentEditor from "../pages/content/ContentEditor";
import LectureList from "../pages/lectures/LectureList";
import LectureEditor from "../pages/lectures/LectureEditor";
import NewsList from "../pages/news/NewsList";
import NewsEditor from "../pages/news/NewsEditor";
import EventList from "../pages/events/EventList";
import EventEditor from "../pages/events/EventEditor";
import MediaLibrary from "../pages/media/MediaLibrary";
import Announcements from "../pages/announcements/Announcements";

import OrgPageEditor from "../pages/organization/OrgPageEditor";
import ContactInfo from "../pages/organization/ContactInfo";
import Leadership from "../pages/organization/Leadership";
import Centers from "../pages/organization/Centers";

import HomepageSettings from "../pages/website/HomepageSettings";
import WebsiteSections from "../pages/website/WebsiteSections";
import NavigationSettings from "../pages/website/NavigationSettings";
import FooterSettings from "../pages/website/FooterSettings";
import SeoSettings from "../pages/website/SeoSettings";

import AppContent from "../pages/app/AppContent";
import AppSettings from "../pages/app/AppSettings";
import AppDownloads from "../pages/app/AppDownloads";
import AppNotifications from "../pages/app/AppNotifications";

import Users from "../pages/users/Users";
import Roles from "../pages/roles/Roles";
import ActivityLogs from "../pages/logs/ActivityLogs";
import Settings from "../pages/settings/Settings";
import NotFound from "../pages/NotFound";

export function AppRoutes() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* Protected admin routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          {/* Quran — structured listing and PDF are separate systems */}
          <Route path="/quran" element={<QuranOverview />} />
          <Route path="/quran/surahs" element={<SurahList />} />
          <Route path="/quran/surahs/:id" element={<SurahEditor />} />
          <Route path="/quran/pdf" element={<QuranPdf />} />

          <Route path="/books" element={<BookList />} />
          <Route path="/books/categories" element={<BookCategories />} />
          <Route path="/books/chapters" element={<BookChapters />} />
          <Route path="/books/audio" element={<BookAudio />} />
          <Route path="/books/new" element={<BookEditor />} />
          <Route path="/books/:id" element={<BookEditor />} />

          {/* Shared content modules (website + app) */}
          <Route path="/content" element={<ContentList />} />
          <Route path="/content/new" element={<ContentEditor />} />
          <Route path="/content/:id" element={<ContentEditor />} />
          <Route path="/lectures" element={<LectureList />} />
          <Route path="/lectures/new" element={<LectureEditor />} />
          <Route path="/lectures/:id" element={<LectureEditor />} />
          <Route path="/news" element={<NewsList />} />
          <Route path="/news/new" element={<NewsEditor />} />
          <Route path="/news/:id" element={<NewsEditor />} />
          <Route path="/events" element={<EventList />} />
          <Route path="/events/new" element={<EventEditor />} />
          <Route path="/events/:id" element={<EventEditor />} />
          <Route path="/media" element={<MediaLibrary />} />
          <Route path="/media/:type" element={<MediaLibrary />} />
          <Route path="/announcements" element={<Announcements />} />
          {/* Organization */}
          <Route
            path="/organization"
            element={<Navigate to="/organization/about" replace />}
          />
          <Route path="/organization/leadership" element={<Leadership />} />
          <Route path="/organization/centers" element={<Centers />} />
          <Route path="/organization/contact" element={<ContactInfo />} />
          <Route path="/organization/:section" element={<OrgPageEditor />} />
          {/* Website management */}
          <Route
            path="/website"
            element={<Navigate to="/website/homepage" replace />}
          />
          <Route path="/website/homepage" element={<HomepageSettings />} />
          <Route path="/website/sections" element={<WebsiteSections />} />
          <Route path="/website/navigation" element={<NavigationSettings />} />
          <Route path="/website/footer" element={<FooterSettings />} />
          <Route path="/website/seo" element={<SeoSettings />} />
          {/* Mobile app management */}
          <Route path="/app" element={<Navigate to="/app/content" replace />} />
          <Route path="/app/content" element={<AppContent />} />
          <Route path="/app/settings" element={<AppSettings />} />
          <Route path="/app/downloads" element={<AppDownloads />} />
          <Route path="/app/notifications" element={<AppNotifications />} />
          {/* System */}
          <Route path="/users" element={<Users />} />
          <Route path="/roles" element={<Roles />} />
          <Route path="/activity-logs" element={<ActivityLogs />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default AppRoutes;
