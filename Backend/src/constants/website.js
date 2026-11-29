"use strict";

/**
 * Website CMS sections. Each section is a singleton document whose `data`
 * payload is validated against the field definitions below (mass-assignment safe).
 *
 * Field types: string | text | html | url | boolean | number | array | object
 */
const WEBSITE_SECTIONS = Object.freeze({
  homepage: {
    heroTitle: "string",
    heroSubtitle: "text",
    heroImage: "url",
    heroCtaLabel: "string",
    heroCtaUrl: "string",

    introHeading: "string",
    introText: "text",

    highlights: "array",
    sections: "array",
    advertisements: "array",

    showLatestNews: "boolean",
    showUpcomingEvents: "boolean",
    showFeaturedLectures: "boolean",
    showFeaturedContent: "boolean",
  },

  navigation: {
    items: "array",
    ctaLabel: "string",
    ctaUrl: "string",
  },

  footer: {
    aboutText: "text",
    columns: "array",
    socialLinks: "array",
    copyrightText: "string",
    bottomLinks: "array",
  },

  seo: {
    siteName: "string",
    defaultTitle: "string",
    titleTemplate: "string",
    defaultDescription: "text",
    keywords: "array",
    ogImage: "url",
    twitterHandle: "string",
    canonicalBaseUrl: "url",
    robots: "string",
    googleSiteVerification: "string",
  },

  about: {
    title: "string",
    subtitle: "text",
    content: "html",
    image: "url",
    history: "html",
    highlights: "array",
  },

  mission: {
    title: "string",
    content: "html",
    points: "array",
    image: "url",
  },

  vision: {
    title: "string",
    content: "html",
    points: "array",
    image: "url",
  },

  values: {
    title: "string",
    intro: "text",
    items: "array",
  },

  leadership: {
    title: "string",
    intro: "text",
    members: "array",
  },

  contact: {
    email: "string",
    phone: "string",
    alternatePhone: "string",
    whatsapp: "string",
    address: "text",
    city: "string",
    state: "string",
    country: "string",
    postalCode: "string",
    mapUrl: "url",
    officeHours: "string",
    socialLinks: "array",
    contactFormEnabled: "boolean",
  },
});

const WEBSITE_SECTION_KEYS = Object.freeze(Object.keys(WEBSITE_SECTIONS));

module.exports = {
  WEBSITE_SECTIONS,
  WEBSITE_SECTION_KEYS,
};
