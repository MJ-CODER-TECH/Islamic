import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Mail, Clock, MessageCircle } from "lucide-react";

import { site, navLinks } from "../../data/site.js";
import { socialIconMap } from "../common/SocialIcons.jsx";
import Logo from "./Logo.jsx";
import { getContact } from "../../services/contactService.js";

const footerLinks = [
  { label: "Read the Quran", to: "/quran" },
  { label: "Browse Surahs", to: "/quran/surahs" },
  { label: "Lectures", to: "/lectures" },
  { label: "Media Library", to: "/media" },
  { label: "Find a Center", to: "/centers" },
  { label: "Download the App", to: "/download-app" },
];

const normalizePhone = (value) => {
  return String(value || "").replace(/[^+\d]/g, "");
};

const buildAddress = (contact) => {
  return [
    contact?.address,
    contact?.city,
    contact?.state,
    contact?.country,
    contact?.postalCode,
  ]
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .join(", ");
};

const getMapUrl = (contact) => {
  if (contact?.mapUrl) {
    return contact.mapUrl;
  }

  const address = buildAddress(contact);

  if (!address) {
    return "";
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    address,
  )}`;
};

export default function Footer() {
  const [contact, setContact] = useState({});

  useEffect(() => {
    let active = true;

    getContact()
      .then((data) => {
        if (active) {
          setContact(data || {});
        }
      })
      .catch(() => {
        // Keep footer usable with existing site data
        // if the public contact endpoint is temporarily unavailable.
      });

    return () => {
      active = false;
    };
  }, []);

  const address = buildAddress(contact) || site.address || "";

  const phone = contact.phone || site.phone || "";

  const email = contact.email || site.email || "";

  const officeHours = contact.officeHours || site.hours || "";

  const whatsapp = contact.whatsapp || "";

  const mapUrl = getMapUrl(contact);

  const socialLinks =
    Array.isArray(contact.socialLinks) && contact.socialLinks.length > 0
      ? contact.socialLinks
      : site.social;

  return (
    <footer className="relative overflow-hidden bg-brand-950 pattern-stars-light">
      <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* =====================================================
              BRAND
          ====================================================== */}

          <div className="lg:col-span-4">
            <Logo light />

            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
              {site.description}
            </p>

            {socialLinks.length > 0 && (
              <ul
                className="mt-6 flex items-center gap-2"
                aria-label="Social media"
              >
                {socialLinks.map((social, index) => {
                  const Icon = socialIconMap?.[social?.icon];

                  const href = social?.href || social?.url || "#";

                  const label = social?.label || social?.name || "Social media";

                  if (!Icon) {
                    return null;
                  }

                  return (
                    <li key={`${label}-${index}`}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={label}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition-all duration-300 hover:border-gold-400 hover:bg-gold-400/10 hover:text-gold-300"
                      >
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* =====================================================
              EXPLORE
          ====================================================== */}

          <nav aria-label="Explore" className="lg:col-span-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
              Explore
            </h2>

            <ul className="mt-5 space-y-3">
              {navLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* =====================================================
              RESOURCES
          ====================================================== */}

          <nav aria-label="Resources" className="lg:col-span-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
              Resources
            </h2>

            <ul className="mt-5 space-y-3">
              {footerLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-white/60 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* =====================================================
              CONTACT
          ====================================================== */}

          <address className="not-italic lg:col-span-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
              Contact
            </h2>

            <ul className="mt-5 space-y-4 text-sm text-white/60">
              {/* Address */}

              {address && (
                <li className="flex items-start gap-3">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />

                  <span>
                    {mapUrl ? (
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="transition-colors hover:text-white"
                      >
                        {address}
                      </a>
                    ) : (
                      address
                    )}
                  </span>
                </li>
              )}

              {/* Phone */}

              {phone && (
                <li className="flex items-center gap-3">
                  <Phone
                    className="h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />

                  <a
                    href={`tel:${normalizePhone(phone)}`}
                    className="transition-colors hover:text-white"
                  >
                    {phone}
                  </a>
                </li>
              )}

              {/* Email */}

              {email && (
                <li className="flex items-center gap-3">
                  <Mail
                    className="h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />

                  <a
                    href={`mailto:${email}`}
                    className="break-all transition-colors hover:text-white"
                  >
                    {email}
                  </a>
                </li>
              )}

              {/* WhatsApp */}

              {whatsapp && (
                <li className="flex items-center gap-3">
                  <MessageCircle
                    className="h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />

                  <a
                    href={`https://wa.me/${normalizePhone(whatsapp).replace(
                      "+",
                      "",
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    WhatsApp
                  </a>
                </li>
              )}

              {/* Office Hours */}

              {officeHours && (
                <li className="flex items-center gap-3">
                  <Clock
                    className="h-4 w-4 shrink-0 text-gold-400"
                    aria-hidden="true"
                  />

                  <span>{officeHours}</span>
                </li>
              )}

              {/* No contact data */}

              {!address && !phone && !email && !whatsapp && !officeHours && (
                <li className="text-sm text-white/45">
                  Contact details will be published here.
                </li>
              )}
            </ul>
          </address>
        </div>

        {/* =======================================================
            BOTTOM
        ======================================================== */}

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
          <p className="text-xs text-white/45">
            © {new Date().getFullYear()} {site.name}. All rights reserved.
          </p>

          <div className="flex items-center gap-6">
            <Link
              to="/privacy-policy"
              className="text-xs text-white/45 transition-colors hover:text-white"
            >
              Privacy Policy
            </Link>

            <Link
              to="/terms"
              className="text-xs text-white/45 transition-colors hover:text-white"
            >
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
