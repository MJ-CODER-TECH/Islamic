import { Home, ArrowLeft } from 'lucide-react';
import { useSEO } from '../hooks/useSEO.js';
import { Button } from '../components/common/ui.jsx';

export default function NotFound() {
  useSEO({
    title: 'Page Not Found',
    description: 'The page you are looking for could not be found.',
  });

  return (
    <section className="relative flex min-h-[70vh] items-center overflow-hidden bg-brand-950 pattern-stars-light">
      <div className="pointer-events-none absolute -left-24 top-1/4 h-72 w-72 rounded-full border border-white/5" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-16 bottom-1/4 h-56 w-56 rounded-full border border-white/10" aria-hidden="true" />
      <div className="relative mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <p className="font-arabic text-2xl text-gold-300/80" dir="rtl" lang="ar">
          وَأَنْ لَيْسَ لِلْإِنْسَانِ إِلَّا مَا سَعَىٰ
        </p>
        <p className="mt-3 text-xs text-white/45">
          “And that man will have nothing except what he strives for.” — Surah An-Najm, 53:39
        </p>
        <h1 className="mt-10 font-display text-8xl font-semibold leading-none text-gold-300 sm:text-9xl">
          404
        </h1>
        <h2 className="mt-4 font-display text-3xl font-semibold text-white sm:text-4xl">
          Page Not Found
        </h2>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/60">
          The page you are looking for may have been moved, renamed, or never existed. Let us guide
          you back to the path.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button to="/" variant="gold">
            <Home className="h-4 w-4" aria-hidden="true" />
            Return Home
          </Button>
          <Button to="/quran" variant="outline-light">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Read the Quran
          </Button>
        </div>
        <p className="mt-10 text-xs text-white/35">
          Error 404 — if you believe this is a mistake, please contact us.
        </p>
      </div>
    </section>
  );
}
