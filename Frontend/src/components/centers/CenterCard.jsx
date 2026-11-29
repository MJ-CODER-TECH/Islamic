import { useState } from "react";
import {
  MapPin,
  Phone,
  ChevronDown,
  Clock,
  Mail,
  CheckCircle2,
  Map,
  ExternalLink,
} from "lucide-react";

import { cn } from "../../utils/cn.js";
import { Badge, Button } from "../common/ui.jsx";

const getCenterId = (center) => center?.id || center?._id || null;

const getServices = (center) =>
  Array.isArray(center?.services) ? center.services.filter(Boolean) : [];

const getMapUrl = (center) => {
  const latitude =
    center?.latitude ?? center?.lat ?? center?.location?.latitude ?? null;

  const longitude =
    center?.longitude ?? center?.lng ?? center?.location?.longitude ?? null;

  if (
    latitude !== null &&
    longitude !== null &&
    latitude !== "" &&
    longitude !== ""
  ) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${latitude},${longitude}`,
    )}`;
  }

  const searchText = [center?.name, center?.address, center?.city]
    .filter(Boolean)
    .join(", ");

  if (!searchText) {
    return null;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    searchText,
  )}`;
};

const normalizePhone = (phone) => String(phone || "").replace(/[^+\d]/g, "");

export default function CenterCard({ center }) {
  const [expanded, setExpanded] = useState(false);

  const services = getServices(center);

  const mapUrl = getMapUrl(center);

  const centerId = getCenterId(center);

  const phone = String(center?.phone || "").trim();

  const email = String(center?.email || "").trim();

  const hours = String(
    center?.hours || center?.openingHours || center?.operatingHours || "",
  ).trim();

  const description = String(center?.description || "").trim();

  const city = String(center?.city || "").trim();

  const address = String(center?.address || "").trim();

  return (
    <article
      data-center-id={centerId || undefined}
      className="flex h-full flex-col rounded-2xl border border-line bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-[0_16px_40px_-18px_rgba(13,42,36,0.25)]"
    >
      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-2xl font-semibold leading-tight text-ink">
            {center?.name || "Center"}
          </h3>

          {city && (
            <p className="mt-1 text-sm font-medium text-brand-700">{city}</p>
          )}
        </div>

        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <MapPin className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      {/* =====================================================
          ADDRESS
      ====================================================== */}

      {(address || city) && (
        <div className="mt-4 flex items-start gap-2.5 text-sm leading-relaxed text-muted">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
            aria-hidden="true"
          />

          <p>
            {address && <span>{address}</span>}

            {address && city && <span>, </span>}

            {city && <span>{city}</span>}
          </p>
        </div>
      )}

      {/* =====================================================
          DESCRIPTION
      ====================================================== */}

      {description && (
        <p className="mt-4 text-sm leading-relaxed text-muted">{description}</p>
      )}

      {/* =====================================================
          CONTACT / HOURS
      ====================================================== */}

      {(phone || email || hours) && (
        <ul className="mt-5 space-y-3 text-sm text-muted">
          {phone && (
            <li className="flex items-center gap-2.5">
              <Phone
                className="h-4 w-4 shrink-0 text-brand-600"
                aria-hidden="true"
              />

              <a
                href={`tel:${normalizePhone(phone)}`}
                className="transition-colors hover:text-brand-800"
              >
                {phone}
              </a>
            </li>
          )}

          {email && (
            <li className="flex min-w-0 items-center gap-2.5">
              <Mail
                className="h-4 w-4 shrink-0 text-brand-600"
                aria-hidden="true"
              />

              <a
                href={`mailto:${email}`}
                className="min-w-0 truncate transition-colors hover:text-brand-800"
              >
                {email}
              </a>
            </li>
          )}

          {hours && (
            <li className="flex items-start gap-2.5">
              <Clock
                className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                aria-hidden="true"
              />

              <span>{hours}</span>
            </li>
          )}
        </ul>
      )}

      {/* =====================================================
          SERVICES
      ====================================================== */}

      {services.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {services
            .slice(0, expanded ? services.length : 3)
            .map((service, index) => (
              <Badge key={`${service}-${index}`} variant="default">
                {service}
              </Badge>
            ))}

          {services.length > 3 && !expanded && (
            <Badge variant="outline">+{services.length - 3} more</Badge>
          )}
        </div>
      )}

      {/* =====================================================
          ACTIONS
      ====================================================== */}

      <div className="mt-auto pt-6">
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
          {mapUrl && (
            <Button
              variant="outline"
              size="sm"
              as="a"
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Map className="h-4 w-4" aria-hidden="true" />
              Map
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}

          {services.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
            >
              {expanded ? "Hide details" : "View details"}

              <ChevronDown
                className={cn(
                  "h-4 w-4 transition-transform duration-300",
                  expanded && "rotate-180",
                )}
                aria-hidden="true"
              />
            </Button>
          )}
        </div>
      </div>

      {/* =====================================================
          EXPANDED DETAILS
      ====================================================== */}

      {expanded && services.length > 0 && (
        <div className="mt-5 animate-fade-in rounded-xl bg-parchment p-4">
          <h4 className="text-sm font-semibold text-ink">
            Services at this center
          </h4>

          <ul className="mt-3 space-y-2.5">
            {services.map((service, index) => (
              <li
                key={`${service}-${index}`}
                className="flex items-center gap-2 text-sm text-muted"
              >
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-brand-600"
                  aria-hidden="true"
                />

                {service}
              </li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}
