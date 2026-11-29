import { useState } from 'react';
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { useSEO } from '../hooks/useSEO.js';
import { site } from '../data/site.js';
import { isValidEmail } from '../utils/helpers.js';
import { useToast } from '../context/ToastContext.jsx';
import { socialIconMap } from '../components/common/SocialIcons.jsx';
import {
  PageHeader,
  Breadcrumb,
  Button,
  Field,
  Input,
  Textarea,
  Select,
  Reveal,
} from '../components/common/ui.jsx';

const subjects = [
  'General inquiry',
  'Quran & education',
  'Events & registration',
  'Centers & facilities',
  'Volunteering',
  'Media & press',
  'Other',
];

const initialForm = { name: '', email: '', phone: '', subject: 'General inquiry', message: '' };

export default function Contact() {
  useSEO({
    title: 'Contact',
    description:
      'Get in touch with Sunni Dawate Islami — questions about programs, centers, events or partnerships.',
  });

  const { toast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Please enter your name.';
    if (!isValidEmail(form.email)) next.email = 'Please enter a valid email address.';
    if (form.phone.trim() && !/^[+\d][\d\s-]{6,}$/.test(form.phone.trim()))
      next.phone = 'Please enter a valid phone number.';
    if (form.message.trim().length < 10) next.message = 'Please write at least 10 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please correct the highlighted fields.');
      return;
    }
    setSubmitting(true);
    try {
      // Future: POST /api/contact
      await new Promise((resolve) => setTimeout(resolve, 700));
      setSent(true);
      toast.success('Message sent. We will respond within two working days.');
    } catch {
      toast.error('Could not send your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const sendAnother = () => {
    setForm(initialForm);
    setErrors({});
    setSent(false);
  };

  return (
    <>
      <PageHeader
        title="Contact Us"
        description="We would love to hear from you — whether about a program, a center, or how to get involved."
      >
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Contact' }]} />
      </PageHeader>

      <section className="py-14 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-3 lg:gap-12 lg:px-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <Reveal>
              <div className="rounded-3xl border border-line bg-white p-6 sm:p-10">
                {sent ? (
                  <div className="flex flex-col items-center py-10 text-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                      <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
                    </span>
                    <h2 className="mt-6 font-display text-3xl font-semibold text-ink">
                      Shukran, {form.name.split(' ')[0]}.
                    </h2>
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
                      Your message has been received. Our team typically responds within two working
                      days. For urgent matters, please call us directly.
                    </p>
                    <Button variant="outline" className="mt-7" onClick={sendAnother}>
                      Send another message
                    </Button>
                  </div>
                ) : (
                  <>
                    <h2 className="font-display text-2xl font-semibold text-ink">Send a message</h2>
                    <p className="mt-2 text-sm text-muted">
                      Fields marked <span className="text-gold-600">*</span> are required.
                    </p>
                    <form onSubmit={submit} noValidate className="mt-8 space-y-5">
                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Full name" required error={errors.name} htmlFor="contact-name">
                          <Input
                            id="contact-name"
                            value={form.name}
                            onChange={update('name')}
                            placeholder="e.g. Ahmad Khan"
                            error={errors.name}
                          />
                        </Field>
                        <Field label="Email address" required error={errors.email} htmlFor="contact-email">
                          <Input
                            id="contact-email"
                            type="email"
                            value={form.email}
                            onChange={update('email')}
                            placeholder="your@email.com"
                            error={errors.email}
                          />
                        </Field>
                      </div>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <Field label="Phone (optional)" error={errors.phone} htmlFor="contact-phone">
                          <Input
                            id="contact-phone"
                            type="tel"
                            value={form.phone}
                            onChange={update('phone')}
                            placeholder="+1 000 000 0000"
                            error={errors.phone}
                          />
                        </Field>
                        <Field label="Subject" htmlFor="contact-subject">
                          <Select id="contact-subject" value={form.subject} onChange={update('subject')}>
                            {subjects.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </Select>
                        </Field>
                      </div>
                      <Field label="Message" required error={errors.message} htmlFor="contact-message">
                        <Textarea
                          id="contact-message"
                          value={form.message}
                          onChange={update('message')}
                          placeholder="How can we help?"
                          error={errors.message}
                        />
                      </Field>
                      <div className="flex items-center justify-between gap-4 border-t border-line pt-5">
                        <p className="hidden text-xs text-muted sm:block">
                          We reply within two working days, inshaAllah.
                        </p>
                        <Button type="submit" variant="primary" disabled={submitting}>
                          {submitting ? 'Sending…' : 'Send message'}
                          <Send className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </Reveal>
          </div>

          {/* Sidebar */}
          <aside className="space-y-5">
            <Reveal delay={80}>
              <div className="rounded-3xl bg-brand-950 p-7 pattern-stars-light">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
                  Reach us
                </h2>
                <ul className="mt-5 space-y-4 text-sm text-white/70">
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                    <span>
                      {site.address}
                      <span className="block text-white/35">Placeholder — to be confirmed</span>
                    </span>
                  </li>
                  <li className="flex items-center gap-3">
                    <Phone className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                    <a href={`tel:${site.phone.replace(/[^+\d]/g, '')}`} className="transition-colors hover:text-white">
                      {site.phone}
                    </a>
                  </li>
                  <li className="flex items-center gap-3">
                    <Mail className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                    <a href={`mailto:${site.email}`} className="transition-colors hover:text-white">
                      {site.email}
                    </a>
                  </li>
                  <li className="flex items-center gap-3">
                    <Clock className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                    {site.hours}
                  </li>
                </ul>
                <div className="mt-6 border-t border-white/10 pt-5">
                  <p className="text-xs text-white/50">Follow us</p>
                  <ul className="mt-3 flex gap-2" aria-label="Social media">
                    {site.social.map((social) => {
                      const Icon = socialIconMap[social.icon];
                      return (
                        <li key={social.label}>
                          <a
                            href={social.href}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={social.label}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 transition-all duration-300 hover:border-gold-400 hover:text-gold-300"
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </Reveal>

            <Reveal delay={140}>
              <div className="overflow-hidden rounded-3xl border border-line bg-white">
                <div className="pattern-arch flex h-40 items-center justify-center bg-brand-50">
                  <MapPin className="h-8 w-8 text-brand-400" aria-hidden="true" />
                </div>
                <div className="p-6">
                  <h3 className="font-display text-xl font-semibold text-ink">Visit the main center</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">
                    {site.address}
                  </p>
                  <Button to="/centers" variant="outline" size="sm" className="mt-4">
                    See all centers
                  </Button>
                </div>
              </div>
            </Reveal>
          </aside>
        </div>
      </section>
    </>
  );
}
