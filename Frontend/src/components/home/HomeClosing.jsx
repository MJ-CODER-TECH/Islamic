import { useState } from 'react';
import {
  ArrowRight,
  Smartphone,
  BookOpen,
  Clock,
  Headphones,
  CalendarDays,
  MapPin,
  Bell,
  Send,
  Users,
  Heart,
  GraduationCap,
  CheckCircle2,
} from 'lucide-react';
import { site, appFeatures } from '../../data/site.js';
import { isValidEmail } from '../../utils/helpers.js';
import { useToast } from '../../context/ToastContext.jsx';
import { SectionHeading, Reveal, Button, Field, Input } from '../common/ui.jsx';

const featureIcons = {
  book: BookOpen,
  clock: Clock,
  headphones: Headphones,
  calendar: CalendarDays,
  map: MapPin,
  bell: Bell,
};

function PhoneMockup() {
  return (
    <div className="relative mx-auto w-[260px] sm:w-[280px]" aria-hidden="true">
      <div className="absolute -inset-6 rounded-[3rem] bg-gold-400/10 blur-2xl" />
      <div className="relative rounded-[2.6rem] border-[6px] border-brand-900 bg-brand-950 p-2 shadow-2xl">
        <div className="overflow-hidden rounded-[2rem] bg-parchment">
          <div className="flex items-center justify-between bg-brand-950 px-5 pb-2 pt-3">
            <span className="h-1.5 w-8 rounded-full bg-white/20" />
            <span className="h-4 w-16 rounded-full bg-brand-900" />
            <span className="h-1.5 w-8 rounded-full bg-white/20" />
          </div>
          <div className="px-5 py-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-600">
              Assalamu Alaikum
            </p>
            <p className="mt-1 font-display text-xl font-semibold text-ink">
              May your day be blessed
            </p>
            <div className="mt-4 rounded-2xl bg-brand-900 p-4 pattern-stars-light">
              <p className="text-[10px] uppercase tracking-widest text-white/50">Next prayer</p>
              <p className="mt-1 font-display text-2xl font-semibold text-white">Maghrib</p>
              <div className="mt-3 flex items-center justify-between text-[11px] text-white/60">
                <span>7:54 PM</span>
                <span className="rounded-full bg-gold-400/20 px-2 py-0.5 text-gold-300">In 3h 12m</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: 'Quran', icon: BookOpen },
                { label: 'Lectures', icon: Headphones },
                { label: 'Events', icon: CalendarDays },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-white p-3"
                >
                  <item.icon className="h-4 w-4 text-brand-700" />
                  <span className="text-[10px] font-medium text-muted">{item.label}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-2 w-3/4 rounded-full bg-line" />
              <div className="h-2 w-1/2 rounded-full bg-line" />
            </div>
          </div>
          <div className="flex items-center justify-around border-t border-line bg-white px-4 py-3">
            {[BookOpen, CalendarDays, Bell, Users].map((Icon, i) => (
              <span
                key={i}
                className={`flex h-9 w-9 items-center justify-center rounded-full ${
                  i === 0 ? 'bg-brand-700 text-white' : 'text-muted'
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppPromo() {
  return (
    <section className="relative overflow-hidden bg-brand-950 py-20 sm:py-24 pattern-stars-light" aria-labelledby="app-promo">
      <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-gold-400/5 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <Reveal>
          <div>
            <SectionHeading
              light
              eyebrow="Mobile App"
              title="The Sunni Dawate Islami App"
              description="Your companion for faith — the Quran, prayer times, lectures, events and center services, beautifully organized in one place."
            />
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {appFeatures.map((feature) => {
                const Icon = featureIcons[feature.icon];
                return (
                  <li key={feature.id} className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-gold-300">
                      <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                    </span>
                    <span>
                      <p className="text-sm font-semibold text-white">{feature.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-white/55">{feature.description}</p>
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a
                href="https://play.google.com/store"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 rounded-xl border border-white/25 bg-white/5 px-5 py-3 transition-all duration-300 hover:bg-white/10"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" aria-hidden="true">
                  <path d="M4 2.5v19l14-9.5z" fill="currentColor" />
                </svg>
                <span className="text-left leading-tight">
                  <span className="block text-[10px] uppercase tracking-wider text-white/55">Get it on</span>
                  <span className="block text-sm font-semibold text-white">Google Play</span>
                </span>
              </a>
              <a
                href="https://www.apple.com/app-store/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 rounded-xl border border-white/25 bg-white/5 px-5 py-3 transition-all duration-300 hover:bg-white/10"
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M17.05 12.54c-.03-2.89 2.36-4.27 2.47-4.34-1.35-1.97-3.44-2.24-4.18-2.27-1.78-.18-3.47 1.05-4.37 1.05-.9 0-2.29-1.02-3.77-1-1.94.03-3.72 1.13-4.72 2.86-2.01 3.49-.51 8.66 1.45 11.5.96 1.39 2.1 2.95 3.6 2.89 1.45-.06 2-.93 3.74-.93s2.24.93 3.77.9c1.56-.03 2.55-1.41 3.5-2.8 1.1-1.61 1.55-3.17 1.58-3.25-.04-.02-3.03-1.16-3.07-4.61zM14.16 4.06c.8-.97 1.34-2.31 1.19-3.65-1.15.05-2.55.77-3.38 1.74-.74.86-1.39 2.23-1.22 3.54 1.29.1 2.6-.65 3.41-1.63z"
                  />
                </svg>
                <span className="text-left leading-tight">
                  <span className="block text-[10px] uppercase tracking-wider text-white/55">Download on the</span>
                  <span className="block text-sm font-semibold text-white">App Store</span>
                </span>
              </a>
            </div>
            <p className="mt-5 text-xs text-white/40">Available on Android and iOS (store links — placeholder).</p>
          </div>
        </Reveal>

        <Reveal delay={150}>
          <div className="flex items-center justify-center gap-8">
            <PhoneMockup />
            <div className="hidden flex-col items-center gap-3 rounded-2xl border border-white/15 bg-white/5 p-5 sm:flex">
              <svg viewBox="0 0 100 100" className="h-28 w-28" aria-hidden="true">
                <rect width="100" height="100" rx="10" fill="#fcfaf4" />
                {[
                  [0, 0], [1, 0], [0, 1], [1, 1], [3, 0], [0, 3], [3, 1], [1, 3],
                  [2, 3], [3, 2], [3, 3], [4, 4], [5, 4], [4, 5], [5, 5], [6, 6],
                  [7, 6], [6, 7], [7, 7], [8, 8], [9, 8], [8, 9], [9, 9],
                ].map(([x, y], i) => (
                  <rect key={i} x={4 + x * 10} y={4 + y * 10} width="8" height="8" rx="1.5" fill="#0e2a24" />
                ))}
                <rect x="44" y="44" width="12" height="12" rx="2" fill="#c9a24b" />
              </svg>
              <p className="text-center text-[11px] leading-relaxed text-white/55">
                Scan to download
                <span className="block text-white/35">(QR placeholder)</span>
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const pillars = [
  {
    icon: GraduationCap,
    title: 'Knowledge',
    description: 'Authentic education — from children\'s Quran circles to advanced tafsir and seerah studies.',
  },
  {
    icon: Heart,
    title: 'Worship',
    description: 'Prayers, taraweeh, dhikr gatherings and programs that nourish the heart throughout the year.',
  },
  {
    icon: Users,
    title: 'Service',
    description: 'Food drives, welfare support and community initiatives — faith in action for those in need.',
  },
];

export function CommunityImpact() {
  return (
    <section className="py-20 sm:py-24" aria-labelledby="community-impact">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <SectionHeading
            align="center"
            eyebrow="Our Community"
            title="A community of knowledge, worship and service"
            description="Every program at Sunni Dawate Islami is built on three pillars that shape our work together."
          />
        </Reveal>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {pillars.map((pillar, index) => (
            <Reveal key={pillar.title} delay={index * 100}>
              <article className="group flex h-full flex-col items-center rounded-3xl border border-line bg-white p-8 text-center transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-[0_20px_48px_-20px_rgba(13,42,36,0.3)]">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:bg-brand-700 group-hover:text-white">
                  <pillar.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-6 font-display text-2xl font-semibold text-ink">{pillar.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{pillar.description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Newsletter() {
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    // Future: POST /api/newsletter/subscribe
    setSubscribed(true);
    toast.success('Shukran! You are subscribed to our updates.');
  };

  return (
    <section className="bg-white py-20 sm:py-24" aria-labelledby="newsletter">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-3xl bg-brand-900 px-6 py-14 pattern-stars-light sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" aria-hidden="true" />
            <div className="relative mx-auto max-w-2xl text-center">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">Newsletter</p>
              <h2 id="newsletter" className="mt-3 font-display text-3xl font-semibold text-white sm:text-4xl">
                Updates from our community
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/65">
                A monthly email with upcoming programs, new lectures and announcements. No spam —
                unsubscribe at any time.
              </p>

              {subscribed ? (
                <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-gold-400/30 bg-white/5 px-6 py-4 text-white">
                  <CheckCircle2 className="h-5 w-5 text-gold-300" aria-hidden="true" />
                  <p className="text-sm">You are subscribed. Jazakum Allahu khairan.</p>
                </div>
              ) : (
                <form onSubmit={submit} className="mx-auto mt-8 max-w-md" noValidate>
                  <Field error={error} htmlFor="newsletter-email">
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <Input
                        id="newsletter-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your@email.com"
                        error={error}
                        className="flex-1 border-white/20 bg-white/10 text-white placeholder:text-white/45 focus:ring-gold-400/60"
                        aria-label="Email address"
                      />
                      <Button type="submit" variant="gold">
                        Subscribe
                        <Send className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </Field>
                </form>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function FinalCTA() {
  return (
    <section className="relative overflow-hidden bg-brand-950 py-24 sm:py-28 pattern-stars-light" aria-labelledby="final-cta">
      <div className="pointer-events-none absolute -bottom-32 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-gold-400/5 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6">
        <Reveal>
          <h2
            id="final-cta"
            className="font-display text-4xl font-semibold leading-tight text-white sm:text-5xl"
          >
            Stay Connected With <span className="text-gold-300">Sunni Dawate Islami</span>
          </h2>
          <p className="mt-5 text-base leading-relaxed text-white/65">
            Whether you are near a center or across the world, our doors — and our digital home —
            are always open. Reach out, download the app, or simply begin with a page of the Quran.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button to="/contact" variant="gold" size="lg">
              Contact us
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Button>
            <Button to="/download-app" variant="outline-light" size="lg">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
              Download the App
            </Button>
          </div>
          <p className="mt-8 font-arabic text-lg text-white/40" dir="rtl" lang="ar">
            {site.nameArabic}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
