import { api, API_READY, localDelay } from "./api.js";

const unwrapData = (response) => {
  return response?.data ?? response;
};

const normalizeContact = (response) => {
  const data = unwrapData(response);

  if (!data) {
    return {};
  }

  // Backend public website response:
  // {
  //   key: "contact",
  //   data: { ... }
  // }
  if (
    data.data &&
    typeof data.data === "object" &&
    !Array.isArray(data.data)
  ) {
    return data.data;
  }

  return data;
};

export async function getContact() {
  if (API_READY) {
    const response = await api.get(
      "/public/website/contact",
    );

    return normalizeContact(response);
  }

  await localDelay(100);

  return {};
}

export default {
  getContact,
};