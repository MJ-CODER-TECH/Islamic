import {
  BookOpen,
  Clock,
  Headphones,
  CalendarDays,
  MapPin,
  Bell,
  CheckCircle2,
  QrCode,
  ArrowRight,
} from 'lucide-react';
import { useSEO } from '../hooks/useSEO.js';
import { appFeatures } from '../data/site.js';
import { PageHeader, Breadcrumb, SectionHeading, Reveal, Button, Badge } from '../components/common/ui.jsx';

const featureIcons = {
  book: BookOpen,
  clock: Clock,
  headphones: Headphones,
  calendar: CalendarDays,
  map: MapPin,
  bell: Bell,
};

function PhoneScreen({ variant = 0 }) {
  const screens = [
    {
      title: 'Quran',
      icon: BookOpen,
      rows: [
        ['Al-Fatihah', 'The Opening · 7 verses'],
        ['Al-Baqarah', 'The Cow · 286 verses'],
        ['Aal-E-Imran', 'Family of Imran · 200 verses'],
      ],
    },
    {
      title: 'Prayer Times',
      icon: Clock,
      rows: [
        ['Fajr', '5:12 AM'],
        ['Dhuhr', '12:48 PM'],
        ['Asr', '4:32 PM'],
        ['Maghrib', '7:54 PM'],
      ],
    },
    {
      title: 'Lectures',
      icon: Headphones,
      rows: [
        ['Tafsir of Al-Kahf', 'Resident Scholar'],
        ['Purification of the Heart', 'Resident Scholar'],
        ['The Rights of Parents', 'Guest Scholar'],
      ],
    },
  ];
  const screen = screens[variant % screens.length];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-[1.6rem] bg-parchment">
      <div className="flex items-center justify-between bg-brand-950 px-4 pb-2.5 pt-3">
        <span className="h-1.5 w-7 rounded-full bg-white/20" />
        <span className="h-3.5 w-14 rounded-full bg-brand-900 ring-1 ring-white/10" />
        <span className="h-1.5 w-7 rounded-full bg-white/20" />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-gold-600">
          {screen.title}
        </p>
        <div className="mt-3 space-y-2">
          {screen.rows.map(([a, b]) => (
            <div key={a} className="flex items-center gap-2.5 rounded-xl border border-line bg-white p-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <screen.icon className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-semibold text-ink">{a}</span>
                <span className="block truncate text-[9px] text-muted">{b}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-around border-t border-line bg-white px-3 py-2.5">
        {[BookOpen, CalendarDays, Bell, Headphones].map((Icon, i) => (
          <span
            key={i}
            className={`flex h-8 w-8 items-center justify-center rounded-full ${
              i === variant % 4 ? 'bg-brand-700 text-white' : 'text-muted'
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
}

function PhoneFrame({ children }) {
  return (
    <div className="relative mx-auto w-[230px] sm:w-[250px]" aria-hidden="true">
      <div className="absolute -inset-5 rounded-[2.8rem] bg-gold-400/10 blur-2xl" />
      <div className="relative rounded-[2.4rem] border-[5px] border-brand-900 bg-brand-950 p-1.5 shadow-2xl">
        <div className="h-[460px] sm:h-[500px]">{children}</div>
      </div>
    </div>
  );
}

export default function DownloadApp() {
  useSEO({
    title: 'Download the App',
    description:
      'The official Sunni Dawate Islami app — Quran offline, prayer times, lectures, events and center services on Android and iOS.',
  });

  return (
    <>
      <PageHeader
        title="The Sunni Dawate Islami App"
        description="Your everyday companion for faith — the Quran, prayer times, lectures and community, in one beautifully simple app."
      >
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Download App' }]} />
      </PageHeader>

      {/* Hero */}
      <section className="overflow-hidden py-16 sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <div>
              <Badge variant="gold">Available on Android and iOS</Badge>
              <h2 className="mt-5 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
                Faith, thoughtfully designed for your day
              </h2>
              <p className="mt-5 max-w-lg leading-relaxed text-muted">
                Read the Quran offline, track prayer times, listen to lectures, register for events
                and stay close to your community — wherever you are.
              </p>
              <ul className="mt-7 space-y-3">
                {[
                  'Quran reader and surah guide, available offline',
                  'Accurate prayer times with notifications',
                  'Lecture library with playlists and progress',
                  'Events, announcements and center finder',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-ink/85">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <a
                  href="https://play.google.com/store"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-3 rounded-2xl bg-brand-950 px-5 py-3.5 text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                >
                  <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
                    <path d="M4 2.5v19l14-9.5z" fill="currentColor" />
                  </svg>
                  <span className="text-left leading-tight">
                    <span className="block text-[10px] uppercase tracking-wider text-white/55">Get it on</span>
                    <span className="block text-base font-semibold">Google Play</span>
                  </span>
                </a>
                <a
                  href="https://www.apple.com/app-store/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-3 rounded-2xl bg-brand-950 px-5 py-3.5 text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                >
                  <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M17.05 12.54c-.03-2.89 2.36-4.27 2.47-4.34-1.35-1.97-3.44-2.24-4.18-2.27-1.78-.18-3.47 1.05-4.37 1.05-.9 0-2.29-1.02-3.77-1-1.94.03-3.72 1.13-4.72 2.86-2.01 3.49-.51 8.66 1.45 11.5.96 1.39 2.1 2.95 3.6 2.89 1.45-.06 2-.93 3.74-.93s2.24.93 3.77.9c1.56-.03 2.55-1.41 3.5-2.8 1.1-1.61 1.55-3.17 1.58-3.25-.04-.02-3.03-1.16-3.07-4.61zM14.16 4.06c.8-.97 1.34-2.31 1.19-3.65-1.15.05-2.55.77-3.38 1.74-.74.86-1.39 2.23-1.22 3.54 1.29.1 2.6-.65 3.41-1.63z"
                    />
                  </svg>
                  <span className="text-left leading-tight">
                    <span className="block text-[10px] uppercase tracking-wider text-white/55">Download on the</span>
                    <span className="block text-base font-semibold">App Store</span>
                  </span>
                </a>
              </div>
            </div>
          </Reveal>

          <Reveal delay={150}>
            <div className="flex items-center justify-center gap-6">
              <PhoneFrame>
                <PhoneScreen variant={0} />
              </PhoneFrame>
              <div className="hidden flex-col items-center gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm sm:flex">
                <QrCode className="h-24 w-24 text-brand-800" aria-hidden="true" />
                <p className="text-center text-[11px] leading-relaxed text-muted">
                  Scan to download
                  <span className="block text-muted/60">(QR placeholder)</span>
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white py-16 sm:py-20" aria-labelledby="app-features">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Features"
              title="Everything you need, one tap away"
              description="Each feature is designed to bring knowledge and worship into the rhythm of daily life."
            />
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {appFeatures.map((feature, index) => {
              const Icon = featureIcons[feature.icon];
              return (
                <Reveal key={feature.id} delay={(index % 3) * 80}>
                  <article className="group flex h-full items-start gap-4 rounded-2xl border border-line bg-parchment p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.3)]">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:bg-brand-700 group-hover:text-white">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-xl font-semibold text-ink">{feature.title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted">{feature.description}</p>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Screenshots */}
      <section className="py-16 sm:py-20" aria-labelledby="app-screens">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              align="center"
              eyebrow="Preview"
              title="A glimpse inside the app"
              description="Placeholder screens — final designs will be published with the next release."
            />
          </Reveal>
          <div className="mt-14 flex items-start justify-center gap-4 sm:gap-8">
            {[0, 1, 2].map((v, i) => (
              <Reveal key={v} delay={i * 100} className={i === 1 ? 'z-10 -translate-y-4' : 'hidden sm:block opacity-80'}>
                <PhoneFrame>
                  <PhoneScreen variant={v} />
                </PhoneFrame>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white pb-16 sm:pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <div className="rounded-3xl bg-brand-950 p-10 text-center pattern-stars-light sm:p-14">
              <h2 className="font-display text-3xl font-semibold text-white sm:text-4xl">
                Begin today — it is free
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-white/60">
                Download the app and carry the Quran, prayer times and our community in your pocket.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button href="https://play.google.com/store" variant="gold">
                  Android download
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
                <Button href="https://www.apple.com/app-store/" variant="outline-light">
                  iOS download
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
