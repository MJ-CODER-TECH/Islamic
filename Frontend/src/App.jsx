import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout.jsx';
import { PageLoader } from './components/common/ui.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Quran = lazy(() => import('./pages/Quran.jsx'));
const Books = lazy(() => import('./pages/Books.jsx'));
const BookDetail = lazy(() => import("./pages/BookDetail.jsx"));
const Surahs = lazy(() => import('./pages/Surahs.jsx'));
const SurahDetails = lazy(() => import('./pages/SurahDetails.jsx'));
const Events = lazy(() => import('./pages/Events.jsx'));
const EventDetails = lazy(() => import('./pages/EventDetails.jsx'));
const Updates = lazy(() => import('./pages/Updates.jsx'));
const UpdateDetails = lazy(() => import('./pages/UpdateDetails.jsx'));
const Media = lazy(() => import('./pages/Media.jsx'));
const Lectures = lazy(() => import('./pages/Lectures.jsx'));
const Centers = lazy(() => import('./pages/Centers.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const DownloadApp = lazy(() => import('./pages/DownloadApp.jsx'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy.jsx'));
const Terms = lazy(() => import('./pages/Terms.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

export default function App() {
  return (
    <Suspense fallback={<PageLoader label="Loading the page…" />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="quran" element={<Quran />} />
          <Route path="quran/surahs" element={<Surahs />} />
          <Route path="quran/:surahId" element={<SurahDetails />} />
          <Route path="/books" element={<Books />} />
          <Route path="/books/:slug" element={<BookDetail />} />
          <Route path="events" element={<Events />} />
          <Route path="events/:eventId" element={<EventDetails />} />
          <Route path="updates" element={<Updates />} />
          <Route path="updates/:slug" element={<UpdateDetails />} />
          <Route path="media" element={<Media />} />
          <Route path="media/:tab" element={<Media />} />
          <Route path="lectures" element={<Lectures />} />
          <Route path="centers" element={<Centers />} />
          <Route path="contact" element={<Contact />} />
          <Route path="download-app" element={<DownloadApp />} />
          <Route path="privacy-policy" element={<PrivacyPolicy />} />
          <Route path="terms" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
