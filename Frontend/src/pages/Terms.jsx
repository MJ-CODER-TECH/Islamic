import { useSEO } from '../hooks/useSEO.js';
import { PageHeader, Breadcrumb, Reveal } from '../components/common/ui.jsx';

const sections = [
  {
    title: '1. Acceptance of terms',
    body: [
      'By accessing the Sunni Dawate Islami website or mobile application, you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, please do not use the platform.',
      'These terms are a placeholder and will be finalized by the organization before launch.',
    ],
  },
  {
    title: '2. Use of the platform',
    body: [
      'The platform is provided for educational, spiritual and community purposes. You agree to use it respectfully and lawfully, and not to misuse, disrupt or attempt to gain unauthorized access to any part of the service.',
    ],
  },
  {
    title: '3. Content & copyright',
    body: [
      'Quranic text, lectures, articles, images and other materials published on this platform are provided for personal, non-commercial use. Republishing or redistribution requires permission, except where content is explicitly marked otherwise.',
      'The Quran text itself is in the public domain; translations and recordings may carry their own licenses which will be indicated in future releases.',
    ],
  },
  {
    title: '4. Events & registration',
    body: [
      'Event registrations are subject to capacity. We may update, postpone or cancel programs when necessary; registered attendees will be notified through the contact details provided. Please treat event venues and fellow attendees with respect and care.',
    ],
  },
  {
    title: '5. External links',
    body: [
      'Our platform may link to external websites and services. We are not responsible for the content, accuracy or practices of third-party sites, and linking does not imply endorsement.',
    ],
  },
  {
    title: '6. Disclaimers',
    body: [
      'The platform is provided "as is" without warranties of any kind. While we strive for accuracy in prayer times, Quranic content and event information, users should verify critical information with their local center or qualified scholars.',
    ],
  },
  {
    title: '7. Limitation of liability',
    body: [
      'To the extent permitted by law, Sunni Dawate Islami shall not be liable for any indirect or consequential loss arising from the use of, or inability to use, the platform.',
    ],
  },
  {
    title: '8. Changes & contact',
    body: [
      'We may revise these terms periodically. Questions about these terms can be sent through the contact page. The "last updated" date below reflects the most recent revision.',
    ],
  },
];

export default function Terms() {
  useSEO({
    title: 'Terms & Conditions',
    description: 'The terms governing the use of the Sunni Dawate Islami website and application.',
  });

  return (
    <>
      <PageHeader
        title="Terms & Conditions"
        description="The terms that govern your use of our platform."
      >
        <Breadcrumb
          items={[{ label: 'Home', to: '/' }, { label: 'Terms & Conditions' }]}
        />
      </PageHeader>

      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-muted">Last updated: January 2026</p>
          <Reveal>
            <div className="prose-article mt-8">
              {sections.map((section) => (
                <section key={section.title} className="mb-8">
                  <h2>{section.title}</h2>
                  {section.body.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </section>
              ))}
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
