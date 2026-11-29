import { get, post, put, patch, del, USE_MOCK, mockRequest } from "./api";

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
*/

const getId = (item) => item?.id || item?._id || item?.$oid || "";

/*
|--------------------------------------------------------------------------
| Generic REST Resource Service
|--------------------------------------------------------------------------
|
| Backend response:
|
| {
|   success: true,
|   message: "Operation successful",
|   data: ...,
|   meta: ...
| }
|
| IMPORTANT:
|
| Real API errors are NOT converted into mock responses.
|
| This is important for production because:
|
| 401 -> authentication problem
| 403 -> permission problem
| 404 -> endpoint/resource problem
| 422 -> validation problem
| 500 -> backend problem
|
| The UI must know the real error.
|--------------------------------------------------------------------------
*/

export function createResourceService(resource, seed = []) {
  let store = structuredClone(Array.isArray(seed) ? seed : []);

  const nextId = () =>
    `${resource.replace(/\W/g, "")}_${Date.now().toString(36)}`;

  /*
   * ---------------------------------------------------------------
   * LIST
   * ---------------------------------------------------------------
   *
   * GET /resource
   *
   * IMPORTANT:
   * Real API response is returned completely.
   *
   * Example:
   *
   * {
   *   success: true,
   *   data: [...],
   *   meta: {
   *     page: 1,
   *     limit: 20,
   *     total: 150,
   *     totalPages: 8
   *   }
   * }
   *
   */

  const list = async (params = {}) => {
    if (USE_MOCK) {
      const page = Math.max(1, Number(params?.page) || 1);

      const limit = Math.max(1, Number(params?.limit) || store.length || 1);

      const start = (page - 1) * limit;

      const items = store.slice(start, start + limit);

      return mockRequest(
        {
          success: true,
          message: "Operation successful",
          data: items,
          meta: {
            page,
            limit,
            total: store.length,
            totalPages: Math.max(1, Math.ceil(store.length / limit)),
          },
        },
        400,
      );
    }

    /*
     * DO NOT catch the real API error here.
     *
     * api.js already converts Axios errors into ApiError.
     *
     * Returning the rejection allows ActivityLogs.jsx
     * and other screens to display the real error.
     */

    return get(resource, {
      params,
    });
  };

  /*
   * ---------------------------------------------------------------
   * GET BY ID
   * ---------------------------------------------------------------
   *
   * GET /resource/:id
   */

  const getById = async (id) => {
    if (!id) {
      throw new Error("Resource ID is required.");
    }

    if (USE_MOCK) {
      const found = store.find((item) => String(getId(item)) === String(id));

      return mockRequest(found || null, 300);
    }

    const response = await get(`${resource}/${id}`);

    /*
     * Standard backend response:
     *
     * {
     *   success: true,
     *   data: record
     * }
     */

    return response?.data ?? response;
  };

  /*
   * ---------------------------------------------------------------
   * CREATE
   * ---------------------------------------------------------------
   *
   * POST /resource
   */

  const create = async (payload) => {
    if (USE_MOCK) {
      const record = {
        id: nextId(),
        createdAt: new Date().toISOString(),
        ...structuredClone(payload),
      };

      store = [record, ...store];

      return mockRequest(record, 500);
    }

    const response = await post(resource, payload);

    return response?.data ?? response;
  };

  /*
   * ---------------------------------------------------------------
   * UPDATE
   * ---------------------------------------------------------------
   *
   * PUT /resource/:id
   */

  const update = async (id, payload) => {
    if (!id) {
      throw new Error("Resource ID is required.");
    }

    if (USE_MOCK) {
      const index = store.findIndex(
        (item) => String(getId(item)) === String(id),
      );

      if (index === -1) {
        return mockRequest(null, 300);
      }

      const existing = store[index];

      const updated = {
        ...existing,
        ...structuredClone(payload),
        id: existing.id || existing._id || id,
        updatedAt: new Date().toISOString(),
      };

      store[index] = updated;

      return mockRequest(updated, 500);
    }

    const response = await put(`${resource}/${id}`, payload);

    return response?.data ?? response;
  };

  /*
   * ---------------------------------------------------------------
   * PATCH
   * ---------------------------------------------------------------
   *
   * PATCH /resource/:id
   *
   * Some backend modules expose both PUT and PATCH.
   */

  const patchResource = async (id, payload) => {
    if (!id) {
      throw new Error("Resource ID is required.");
    }

    if (USE_MOCK) {
      return update(id, payload);
    }

    const response = await patch(`${resource}/${id}`, payload);

    return response?.data ?? response;
  };

  /*
   * ---------------------------------------------------------------
   * DELETE
   * ---------------------------------------------------------------
   *
   * DELETE /resource/:id
   */

  const remove = async (id) => {
    if (!id) {
      throw new Error("Resource ID is required.");
    }

    if (USE_MOCK) {
      store = store.filter((item) => String(getId(item)) !== String(id));

      return mockRequest(
        {
          success: true,
          message: "Resource deleted successfully.",
        },
        350,
      );
    }

    const response = await del(`${resource}/${id}`);

    return response?.data ?? response;
  };

  /*
   * ---------------------------------------------------------------
   * BULK DELETE
   * ---------------------------------------------------------------
   *
   * POST /resource/bulk-delete
   *
   * NOTE:
   * Only use this method where the backend actually provides
   * the endpoint.
   */

  const removeMany = async (ids = []) => {
    const normalizedIds = Array.isArray(ids) ? ids.filter(Boolean) : [];

    if (normalizedIds.length === 0) {
      return {
        success: true,
        message: "No resources selected.",
      };
    }

    if (USE_MOCK) {
      const idSet = new Set(normalizedIds.map((id) => String(id)));

      store = store.filter((item) => !idSet.has(String(getId(item))));

      return mockRequest(
        {
          success: true,
          message: "Resources deleted successfully.",
          deleted: normalizedIds.length,
        },
        400,
      );
    }

    const response = await post(`${resource}/bulk-delete`, {
      ids: normalizedIds,
    });

    return response?.data ?? response;
  };

  /*
   * ---------------------------------------------------------------
   * RESET MOCK
   * ---------------------------------------------------------------
   */

  const resetMock = () => {
    store = structuredClone(Array.isArray(seed) ? seed : []);
  };

  return {
    resource,
    list,
    getById,
    create,
    update,
    patch: patchResource,
    remove,
    removeMany,
    resetMock,
  };
}

/*
|--------------------------------------------------------------------------
| Singleton Document Service
|--------------------------------------------------------------------------
|
| Used for:
|
| /admin/website/homepage
| /admin/website/navigation
| /admin/website/footer
| /admin/website/seo
| /admin/app/settings
|
|--------------------------------------------------------------------------
*/
export function createDocumentService(resource, seed = {}) {
  let doc = structuredClone(seed || {});

  /*
   * ---------------------------------------------------------------
   * UNWRAP DOCUMENT
   * ---------------------------------------------------------------
   *
   * Backend response:
   *
   * {
   *   success: true,
   *   data: {
   *     _id: "...",
   *     key: "homepage",
   *     data: {
   *       heroTitle: "...",
   *       advertisements: [...]
   *     }
   *   }
   * }
   *
   * The actual CMS document fields are inside:
   *
   * response.data.data
   *
   * We return only the inner `data` object so the frontend
   * can directly use:
   *
   * data.heroTitle
   * data.advertisements
   * data.sections
   * etc.
   * ---------------------------------------------------------------
   */

  const unwrapDocument = (response) => {
    // API envelope
    const envelope = response;

    // CMS document
    const document = envelope?.data;

    // Actual homepage payload
    const payload = document?.data;

    if (payload && typeof payload === "object" && !Array.isArray(payload)) {
      return payload;
    }

    // Fallback for APIs that already return the payload directly
    if (document && typeof document === "object" && !Array.isArray(document)) {
      return document;
    }

    return envelope ?? {};
  };

  /*
   * ---------------------------------------------------------------
   * READ
   * ---------------------------------------------------------------
   */

  const read = async () => {
    if (USE_MOCK) {
      return mockRequest(structuredClone(doc), 350);
    }

    const response = await get(resource);

    return unwrapDocument(response);
  };

  /*
   * ---------------------------------------------------------------
   * SAVE
   * ---------------------------------------------------------------
   */

  const save = async (payload) => {
    if (USE_MOCK) {
      doc = {
        ...doc,
        ...structuredClone(payload || {}),
      };

      return mockRequest(structuredClone(doc), 600);
    }

    const response = await put(resource, payload);

    return unwrapDocument(response);
  };

  return {
    resource,
    read,
    save,
  };
}