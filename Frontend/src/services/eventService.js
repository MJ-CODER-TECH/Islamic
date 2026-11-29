import {
  events,
  getEventBySlug,
  getUpcomingEvents,
  getPastEvents,
} from "../data/events.js";

import { api, API_READY, localDelay } from "./api.js";

export async function getEvents({ status = "all", category = "All" } = {}) {
 if (API_READY) {
   const params = new URLSearchParams();

   if (category !== "All") {
     params.set("category", category);
   }

   let endpoint = "/public/events";

   if (status === "upcoming") {
     endpoint = "/public/events/upcoming";
   }

   if (status === "past") {
     endpoint = "/public/events/past";
   }

   const query = params.toString();

  const response = await api.get(query ? `${endpoint}?${query}` : endpoint);

  return response?.data ?? [];
 }

  await localDelay(200);

  let result = [...events];

  if (status === "upcoming") {
    result = getUpcomingEvents();
  }

  if (status === "past") {
    result = getPastEvents();
  }

  if (category !== "All") {
    result = result.filter((event) => event.category === category);
  }

  return result;
}

export async function getEvent(slug) {
  if (API_READY) {
    const response = await api.get(`/public/events/${slug}`);

    return response?.data ?? null;
  }

  await localDelay(150);

  return getEventBySlug(slug);
}

export async function registerForEvent(eventId, details) {
  if (API_READY) {
    return api.post(`/public/events/${eventId}/registrations`, details);
  }

  await localDelay(400);

  return {
    ok: true,
    reference: `REG-${String(Date.now()).slice(-6).toUpperCase()}`,
  };
}
