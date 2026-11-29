import { useSEO } from '../hooks/useSEO.js';
import { PageHeader, Breadcrumb, Reveal } from '../components/common/ui.jsx';

const sections = [
  {
    title: '1. Introduction',
    body: [
      'This Privacy Policy explains how Sunni Dawate Islami ("we", "us") collects, uses and protects information when you use our website and mobile application. We are committed to protecting your privacy and using any information you share responsibly.',
      'This is a placeholder policy and will be finalized by the organization before launch, in consultation with legal advisors.',
    ],
  },
  {
    title: '2. Information we collect',
    body: [
      'We may collect the following information: contact details you provide voluntarily (such as your name and email when subscribing to updates or contacting us); event registration details; and anonymous, aggregated usage information that helps us improve the platform.',
    ],
  },
  {
    title: '3. How we use information',
    body: [
      'Information is used solely to operate and improve our services — for example, sending you updates you have requested, processing event registrations, and understanding which content is most useful to the community. We do not sell or rent your personal information.',
    ],
  },
  {
    title: '4. Sharing & disclosure',
    body: [
      'We do not share personal information with third parties except where required to operate our services (for example, email delivery providers) or where required by law. All partners are expected to protect information to the same standard.',
    ],
  },
  {
    title: '5. Data security',
    body: [
      'We apply reasonable technical and organizational measures to protect information against unauthorized access, loss or misuse. However, no method of transmission or storage is completely secure, and we cannot guarantee absolute security.',
    ],
  },
  {
    title: '6. Your rights',
    body: [
      'You may request access to, correction of, or deletion of personal information we hold about you. You may also unsubscribe from any communications at any time using the link provided in each message.',
    ],
  },
  {
    title: '7. Changes to this policy',
    body: [
      'We may update this policy from time to time. Material changes will be announced through our website and application. The "last updated" date below reflects the most recent revision.',
    ],
  },
  {
    title: '8. Contact',
    body: [
      'For privacy questions or requests, contact us through the contact page or at the email address listed in our footer. We will respond within a reasonable time.',
    ],
  },
];

export default function PrivacyPolicy() {
  useSEO({
    title: 'Privacy Policy',
    description: 'How Sunni Dawate Islami collects, uses and protects your information.',
  });

  return (
    <>
      <PageHeader
        title="Privacy Policy"
        description="How we collect, use and protect your information."
      >
        <Breadcrumb
          items={[{ label: 'Home', to: '/' }, { label: 'Privacy Policy' }]}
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
