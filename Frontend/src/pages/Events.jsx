import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useSEO } from '../hooks/useSEO.js';
import { getEvents } from '../services/eventService.js';
import { eventCategories } from '../data/site.js';
import { useAsync } from '../hooks/useAsync.js';
import {
  PageHeader,
  Breadcrumb,
  Tabs,
  Select,
  Spinner,
  EmptyState,
  ErrorState,
  Button,
  Reveal,
} from '../components/common/ui.jsx';
import EventCard from '../components/events/EventCard.jsx';

export default function Events() {
  useSEO({
    title: 'Events',
    description:
      'Upcoming and past events at Sunni Dawate Islami — conferences, classes, community gatherings and spiritual programs.',
  });

  const [status, setStatus] = useState('upcoming');
  const [category, setCategory] = useState('All');

  const { data: events, loading, error } = useAsync(() => getEvents({ status, category }), [
    status,
    category,
  ]);

  return (
    <>
      <PageHeader
        title="Events & Programs"
        description="Conferences, classes and community gatherings — in person at our centers and online."
      >
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Events' }]} />
      </PageHeader>

      <section className="py-12 sm:py-16" aria-label="Event list">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              tabs={[
                { id: 'upcoming', label: 'Upcoming' },
                { id: 'past', label: 'Past' },
                { id: 'all', label: 'All Events' },
              ]}
              active={status}
              onChange={setStatus}
            />
            <div className="w-full sm:w-56">
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="All">All categories</option>
                {eventCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </Select>
            </div>
            <p className="text-sm text-muted" aria-live="polite">
              {(events || []).length} {(events || []).length === 1 ? 'event' : 'events'}
            </p>
          </div>

          {loading && (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8 text-brand-600" />
            </div>
          )}

          {error && !loading && (
            <div className="py-10">
              <ErrorState
                title="Could not load events"
                description="Please try again shortly. If the problem persists, the events service may be temporarily unavailable."
                action={
                  <Button variant="outline" onClick={() => window.location.reload()}>
                    Reload page
                  </Button>
                }
              />
            </div>
          )}

          {!loading && !error && events && events.length === 0 && (
            <div className="py-10">
              <EmptyState
                icon={CalendarDays}
                title="No events found"
                description={
                  status === 'upcoming'
                    ? 'There are no upcoming events matching this filter. Check back soon or browse past events.'
                    : 'No events match this filter. Try a different category.'
                }
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setStatus('all');
                      setCategory('All');
                    }}
                  >
                    Show all events
                  </Button>
                }
              />
            </div>
          )}

          {!loading && !error && events && events.length > 0 && (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event, index) => (
                <Reveal key={event.id} delay={(index % 6) * 70}>
                  <EventCard event={event} index={index} />
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
