import { useEffect } from 'react';
import { site } from '../data/site.js';

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Sets document title + meta description / OG tags per page.
 * Usage: useSEO({ title: 'About', description: '...' })
 */
export function useSEO({ title, description }) {
  useEffect(() => {
    const fullTitle = title ? `${title} · ${site.name}` : `${site.name} — ${site.tagline}`;
    const pageDescription = description || site.description;

    document.title = fullTitle;
    upsertMeta('name', 'description', pageDescription);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', pageDescription);
  }, [title, description]);
}
