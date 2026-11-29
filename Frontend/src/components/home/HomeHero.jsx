import { Link } from 'react-router-dom';
import { BookOpen, Headphones, CalendarDays, ScrollText, ArrowRight, Download, Star } from 'lucide-react';
import { site, quickAccess, impactStats } from '../../data/site.js';
import { Button, Reveal } from '../common/ui.jsx';

const quickIcons = {
  book: BookOpen,
  headphones: Headphones,
  calendar: CalendarDays,
  scroll: ScrollText,
};

export function HomeHero() {
  return (
    <section className="relative overflow-hidden bg-brand-950 pattern-stars-light">
      {/* decorative rings */}
      <div className="pointer-events-none absolute -right-40 top-1/2 hidden h-[560px] w-[560px] -translate-y-1/2 rounded-full border border-white/5 lg:block" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-24 top-1/2 hidden h-[380px] w-[380px] -translate-y-1/2 rounded-full border border-white/10 lg:block" aria-hidden="true" />
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-gold-400/5 blur-3xl" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-4 pb-28 pt-16 sm:px-6 sm:pb-32 sm:pt-20 lg:px-8">
        <div className="max-w-3xl">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
              <Star className="h-3.5 w-3.5" aria-hidden="true" />
              {site.name}
            </p>
          </Reveal>

          <Reveal delay={100}>
            <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
              Connecting Hearts Through{' '}
              <span className="text-gold-300">Faith</span> and{' '}
              <span className="text-gold-300">Knowledge</span>
            </h1>
          </Reveal>

          <Reveal delay={200}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">
              Discover the Quran, authentic Islamic knowledge, lectures, events and community
              resources through Sunni Dawate Islami — a trusted path to learning, worship and
              service.
            </p>
          </Reveal>

          <Reveal delay={300}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button to="/quran" variant="gold" size="lg">
                Explore Islamic Content
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Button>
              <Button to="/download-app" variant="outline-light" size="lg">
                <Download className="h-5 w-5" aria-hidden="true" />
                Download App
              </Button>
            </div>
          </Reveal>

          <Reveal delay={400}>
            <figure className="mt-14 max-w-lg border-l-2 border-gold-400/60 pl-6">
              <blockquote
                className="font-arabic text-2xl leading-loose text-white/90 sm:text-3xl"
                dir="rtl"
                lang="ar"
              >
                أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
              </blockquote>
              <figcaption className="mt-3 text-sm leading-relaxed text-white/55">
                “Verily, in the remembrance of Allah do hearts find rest.” — Surah Ar-Raʻd, 13:28
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </div>

      {/* stats strip */}
      <div className="relative border-t border-white/10 bg-brand-900/60">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
          {impactStats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center text-center">
              <dt className="order-2 mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/50">
                {stat.label}
              </dt>
              <dd className="order-1 font-display text-4xl font-semibold text-gold-300">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="pb-4 text-center text-[11px] text-white/30">
          Illustrative figures — to be updated with verified organizational data.
        </p>
      </div>
    </section>
  );
}

export function QuickAccess() {
  return (
    <section className="relative z-10 -mt-16" aria-label="Quick access">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickAccess.map((item, index) => {
            const Icon = quickIcons[item.icon];
            return (
              <Reveal key={item.id} delay={index * 80}>
                <Link
                  to={item.to}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-[0_12px_40px_-18px_rgba(13,42,36,0.25)] transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-[0_20px_48px_-18px_rgba(13,42,36,0.35)]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition-colors duration-300 group-hover:bg-brand-700 group-hover:text-white">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-5 font-display text-2xl font-semibold text-ink">{item.title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{item.description}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-all duration-300 group-hover:gap-2.5">
                    {item.cta}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
