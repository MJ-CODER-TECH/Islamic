import { useEffect, useMemo, useRef, useState } from "react";

import { Search, MapPin, Map, ExternalLink } from "lucide-react";

import { useSEO } from "../hooks/useSEO.js";

import { getCenters, getCities } from "../services/centerService.js";

import { useAsync } from "../hooks/useAsync.js";

import {
  PageHeader,
  Breadcrumb,
  Select,
  Spinner,
  EmptyState,
  ErrorState,
  Button,
  Input,
  Reveal,
} from "../components/common/ui.jsx";

import CenterCard from "../components/centers/CenterCard.jsx";

/*
|--------------------------------------------------------------------------
| Leaflet CDN loader
|--------------------------------------------------------------------------
|
| We load Leaflet dynamically so you do NOT need to install
| react-leaflet or configure a separate map provider.
|
*/

const LEAFLET_CSS_ID = "sdi-leaflet-css";
const LEAFLET_SCRIPT_ID = "sdi-leaflet-script";

const loadLeaflet = () =>
  new Promise((resolve, reject) => {
    if (window.L) {
      resolve(window.L);
      return;
    }

    const existingScript = document.getElementById(LEAFLET_SCRIPT_ID);

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(window.L));

      existingScript.addEventListener("error", reject);

      return;
    }

    if (!document.getElementById(LEAFLET_CSS_ID)) {
      const link = document.createElement("link");

      link.id = LEAFLET_CSS_ID;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";

      document.head.appendChild(link);
    }

    const script = document.createElement("script");

    script.id = LEAFLET_SCRIPT_ID;

    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";

    script.async = true;

    script.onload = () => {
      if (window.L) {
        resolve(window.L);
      } else {
        reject(new Error("Leaflet failed to initialize."));
      }
    };

    script.onerror = () => {
      reject(new Error("Unable to load map library."));
    };

    document.body.appendChild(script);
  });

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

const getCenterId = (center) => center?.id || center?._id || null;

const getCoordinates = (center) => {
  const latitude = Number(
    center?.latitude ?? center?.lat ?? center?.location?.latitude,
  );

  const longitude = Number(
    center?.longitude ?? center?.lng ?? center?.location?.longitude,
  );

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }

  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return null;
  }

  return {
    latitude,
    longitude,
  };
};

const getGoogleMapsUrl = (center) => {
  const coordinates = getCoordinates(center);

  if (coordinates) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${coordinates.latitude},${coordinates.longitude}`,
    )}`;
  }

  const query = [center?.name, center?.address, center?.city]
    .filter(Boolean)
    .join(", ");

  if (!query) {
    return null;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    query,
  )}`;
};

/*
|--------------------------------------------------------------------------
| Interactive Map
|--------------------------------------------------------------------------
*/

function CenterMap({ centers = [] }) {
  const mapElementRef = useRef(null);

  const mapRef = useRef(null);

  const markersRef = useRef([]);

  const [mapReady, setMapReady] = useState(false);

  const [mapError, setMapError] = useState(null);

  const mappedCenters = useMemo(
    () =>
      centers
        .map((center) => ({
          center,
          coordinates: getCoordinates(center),
        }))
        .filter((item) => item.coordinates),
    [centers],
  );

  /*
  |--------------------------------------------------------------------------
  | Create map
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    let cancelled = false;

    const initializeMap = async () => {
      try {
        const L = await loadLeaflet();

        if (cancelled || !mapElementRef.current || mapRef.current) {
          return;
        }

        const defaultCenter = [20.5937, 78.9629];

        const map = L.map(mapElementRef.current, {
          zoomControl: true,
          scrollWheelZoom: true,
          doubleClickZoom: true,
          dragging: true,
          touchZoom: true,
        });

        map.setView(defaultCenter, 5);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map);

        mapRef.current = map;

        setMapReady(true);

        window.setTimeout(() => {
          map.invalidateSize();
        }, 100);
      } catch (error) {
        if (!cancelled) {
          setMapError(error?.message || "Unable to load interactive map.");
        }
      }
    };

    initializeMap();

    return () => {
      cancelled = true;

      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Add / update markers
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.L) {
      return;
    }

    const map = mapRef.current;
    const L = window.L;

    /*
    |--------------------------------------------------------------------------
    | Remove old markers
    |--------------------------------------------------------------------------
    */

    markersRef.current.forEach((marker) => {
      marker.remove();
    });

    markersRef.current = [];

    if (mappedCenters.length === 0) {
      map.setView([20.5937, 78.9629], 5);

      window.setTimeout(() => {
        map.invalidateSize();
      }, 100);

      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Create markers
    |--------------------------------------------------------------------------
    */

    const bounds = [];

    mappedCenters.forEach(({ center, coordinates }) => {
      const position = [coordinates.latitude, coordinates.longitude];

      bounds.push(position);

      const marker = L.marker(position);

      const name = center?.name || "Learning Quran Center";

      const city = center?.city || "";

      const address = center?.address || "";

      const centerId = getCenterId(center);

      const mapsUrl = getGoogleMapsUrl(center);

      const popup = document.createElement("div");

      popup.className = "sdi-map-popup";

      const title = document.createElement("strong");

      title.textContent = name;

      title.style.display = "block";

      title.style.fontSize = "15px";

      title.style.marginBottom = "4px";

      popup.appendChild(title);

      if (city) {
        const cityText = document.createElement("div");

        cityText.textContent = city;

        cityText.style.fontSize = "12px";

        cityText.style.fontWeight = "600";

        cityText.style.color = "#047857";

        popup.appendChild(cityText);
      }

      if (address) {
        const addressText = document.createElement("div");

        addressText.textContent = address;

        addressText.style.fontSize = "12px";

        addressText.style.marginTop = "4px";

        addressText.style.color = "#64748b";

        popup.appendChild(addressText);
      }

      const actions = document.createElement("div");

      actions.style.display = "flex";

      actions.style.gap = "8px";

      actions.style.marginTop = "10px";

      if (centerId) {
        const viewButton = document.createElement("button");

        viewButton.type = "button";

        viewButton.textContent = "View center";

        viewButton.style.border = "0";

        viewButton.style.background = "#064e3b";

        viewButton.style.color = "#fff";

        viewButton.style.borderRadius = "8px";

        viewButton.style.padding = "6px 10px";

        viewButton.style.cursor = "pointer";

        viewButton.onclick = () => {
          const element = document.querySelector(
            `[data-center-id="${centerId}"]`,
          );

          if (element) {
            element.scrollIntoView({
              behavior: "smooth",
              block: "center",
            });
          }
        };

        actions.appendChild(viewButton);
      }

      if (mapsUrl) {
        const mapsButton = document.createElement("a");

        mapsButton.href = mapsUrl;

        mapsButton.target = "_blank";

        mapsButton.rel = "noopener noreferrer";

        mapsButton.textContent = "Google Maps";

        mapsButton.style.border = "1px solid #dbe5df";

        mapsButton.style.background = "#fff";

        mapsButton.style.color = "#064e3b";

        mapsButton.style.borderRadius = "8px";

        mapsButton.style.padding = "6px 10px";

        mapsButton.style.cursor = "pointer";

        mapsButton.style.textDecoration = "none";

        actions.appendChild(mapsButton);
      }

      if (actions.childNodes.length) {
        popup.appendChild(actions);
      }

      marker.bindPopup(popup).addTo(map);

      markersRef.current.push(marker);
    });

    /*
    |--------------------------------------------------------------------------
    | Fit all markers
    |--------------------------------------------------------------------------
    */

    if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else {
      map.fitBounds(bounds, {
        padding: [40, 40],
        maxZoom: 13,
      });
    }

    window.setTimeout(() => {
      map.invalidateSize();
    }, 100);
  }, [mappedCenters, mapReady]);

  return (
    <div className="relative h-full min-h-[420px]">
      <div
        ref={mapElementRef}
        className="h-full min-h-[420px] w-full"
        aria-label="Interactive map showing Learning Quran centers"
      />

      {!mapReady && !mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-brand-50">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-700 text-white">
              <Map className="h-5 w-5" aria-hidden="true" />
            </div>

            <p className="mt-3 text-sm font-semibold text-ink">
              Loading center map…
            </p>

            <p className="mt-1 text-xs text-muted">
              Preparing nearby center locations.
            </p>
          </div>
        </div>
      )}

      {mapError && (
        <div className="absolute inset-0 flex items-center justify-center bg-brand-50 px-6">
          <div className="max-w-sm text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>

            <p className="mt-3 text-sm font-semibold text-ink">
              Map could not be loaded
            </p>

            <p className="mt-1 text-xs leading-relaxed text-muted">
              You can still use the center list below and open individual
              locations in Google Maps.
            </p>
          </div>
        </div>
      )}

      {mapReady && mappedCenters.length === 0 && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line bg-white/95 px-5 py-4 text-center shadow-lg backdrop-blur">
          <MapPin
            className="mx-auto h-5 w-5 text-brand-700"
            aria-hidden="true"
          />

          <p className="mt-2 text-sm font-semibold text-ink">
            No mapped centers yet
          </p>

          <p className="mt-1 text-xs text-muted">
            Add latitude and longitude from the admin panel to show this center
            on the map.
          </p>
        </div>
      )}
    </div>
  );
}

/*
|--------------------------------------------------------------------------
| Centers page
|--------------------------------------------------------------------------
*/

export default function Centers() {
  useSEO({
    title: "Centers",
    description:
      "Find a Learning Quran community center near you — prayer halls, Quran schools, lectures and community services.",
  });

  const [city, setCity] = useState("All Cities");

  const [query, setQuery] = useState("");

  const {
    data: centers,
    loading,
    error,
  } = useAsync(
    () =>
      getCenters({
        city,
        search: query,
      }),
    [city, query],
  );

  const { data: cities } = useAsync(() => getCities(), []);

  const mapCenters = useMemo(
    () => (Array.isArray(centers) ? centers : []),
    [centers],
  );

  return (
    <>
      <PageHeader
        title="Our Centers"
        description="Community spaces for prayer, learning and service — open to everyone, in every city we serve."
      >
        <Breadcrumb
          items={[
            {
              label: "Home",
              to: "/",
            },
            {
              label: "Centers",
            },
          ]}
        />
      </PageHeader>

      <section className="py-12 sm:py-16" aria-label="Center list">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* =================================================
              INTERACTIVE MAP
          ================================================== */}

          <Reveal>
            <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
              <div className="flex flex-col border-b border-line px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <div className="flex items-center gap-2">
                    <Map
                      className="h-5 w-5 text-brand-700"
                      aria-hidden="true"
                    />

                    <h2 className="font-display text-xl font-semibold text-ink">
                      Interactive center map
                    </h2>
                  </div>

                  <p className="mt-1 text-sm text-muted">
                    Explore Learning Quran centers on the map and select a marker for more
                    details.
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs text-muted sm:mt-0">
                  <span className="h-2 w-2 rounded-full bg-brand-600" />
                  {
                    mapCenters.filter((center) => getCoordinates(center)).length
                  }{" "}
                  mapped {mapCenters.length === 1 ? "center" : "centers"}
                </div>
              </div>

              <div className="h-[420px] sm:h-[500px]">
                <CenterMap centers={mapCenters} />
              </div>
            </div>
          </Reveal>

          {/* =================================================
              FILTER TOOLBAR
          ================================================== */}

          <Reveal>
            <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-white">
              <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />

                  <Input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search by name, city or address…"
                    aria-label="Search centers"
                    className="pl-10"
                  />
                </div>

                <div className="w-full sm:w-56">
                  <Select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    aria-label="Filter by city"
                  >
                    {(cities || ["All Cities"]).map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </div>

                <p className="text-sm text-muted" aria-live="polite">
                  {(centers || []).length}{" "}
                  {(centers || []).length === 1 ? "center" : "centers"}
                </p>
              </div>
            </div>
          </Reveal>

          {/* =================================================
              LOADING
          ================================================== */}

          {loading && (
            <div className="flex justify-center py-20">
              <Spinner className="h-8 w-8 text-brand-600" />
            </div>
          )}

          {/* =================================================
              ERROR
          ================================================== */}

          {error && !loading && (
            <div className="py-10">
              <ErrorState
                title="Could not load centers"
                description="Please try again shortly."
                action={
                  <Button
                    variant="outline"
                    onClick={() => window.location.reload()}
                  >
                    Reload page
                  </Button>
                }
              />
            </div>
          )}

          {/* =================================================
              EMPTY
          ================================================== */}

          {!loading && !error && centers && centers.length === 0 && (
            <div className="py-10">
              <EmptyState
                icon={MapPin}
                title="No centers found"
                description="No center matches your search. Try a different city or term."
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setCity("All Cities");
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </div>
          )}

          {/* =================================================
              CENTER CARDS
          ================================================== */}

          {!loading && !error && centers && centers.length > 0 && (
            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {centers.map((center, index) => (
                <Reveal
                  key={getCenterId(center) || `${center?.name}-${index}`}
                  delay={(index % 4) * 70}
                >
                  <CenterCard center={center} />
                </Reveal>
              ))}
            </div>
          )}

          {/* =================================================
              FOOTER NOTE
          ================================================== */}

          <div className="mt-8 flex items-center justify-center gap-2 text-center text-xs text-muted">
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            Center locations and contact details are served from the Learning Quran centers
            database.
          </div>
        </div>
      </section>
    </>
  );
}
