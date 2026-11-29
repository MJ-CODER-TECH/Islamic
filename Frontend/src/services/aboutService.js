import { api, API_READY, localDelay } from "./api.js";

const unwrapData = (response) => {
  return response?.data ?? response;
};

const normalizeSection = (response) => {
  const data = unwrapData(response);

  if (!data) {
    return {
      key: null,
      data: {},
      updatedAt: null,
    };
  }

  // Backend response:
  // {
  //   key: "about",
  //   data: { ... },
  //   updatedAt: "..."
  // }

  if (data.data && typeof data.data === "object" && !Array.isArray(data.data)) {
    return {
      key: data.key || null,
      data: data.data,
      updatedAt: data.updatedAt || null,
    };
  }

  // Fallback if API directly returns section data
  return {
    key: data.key || null,
    data,
    updatedAt: data.updatedAt || null,
  };
};

export async function getAboutSection(key) {
  if (!key) {
    return {
      key: null,
      data: {},
      updatedAt: null,
    };
  }

  if (API_READY) {
    const response = await api.get(
      `/public/website/${encodeURIComponent(key)}`,
    );

    return normalizeSection(response);
  }

  await localDelay(100);

  return {
    key,
    data: {},
    updatedAt: null,
  };
}

export async function getAboutSections() {
  // IMPORTANT:
  // `about` must be included here because About.jsx
  // reads data.about for About Us + History/Journey.
  const keys = ["about", "mission", "vision", "values", "leadership"];

  const sections = await Promise.all(keys.map((key) => getAboutSection(key)));

  return Object.fromEntries(
    sections.map((section) => [section.key, section.data]),
  );
}

export async function getMission() {
  return getAboutSection("mission");
}

export async function getVision() {
  return getAboutSection("vision");
}

export async function getValues() {
  return getAboutSection("values");
}

export async function getLeadership() {
  return getAboutSection("leadership");
}

export default {
  getAboutSection,
  getAboutSections,
  getMission,
  getVision,
  getValues,
  getLeadership,
};
