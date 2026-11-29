import { createResourceService } from "./resourceService";
import { media } from "../data/mockData";
import { upload, USE_MOCK, mockRequest, del } from "./api";

/**
 * Admin Media Library
 *
 * Backend:
 *
 * GET    /api/v1/admin/media
 * GET    /api/v1/admin/media/:id
 * POST   /api/v1/admin/media
 * PUT    /api/v1/admin/media/:id
 * PATCH  /api/v1/admin/media/:id
 * DELETE /api/v1/admin/media/:id
 *
 * File uploads:
 *
 * POST /api/v1/admin/uploads/image
 * POST /api/v1/admin/uploads/audio
 * POST /api/v1/admin/uploads/video
 *
 * Multipart field:
 * file
 */

const base = createResourceService("/admin/media", media);

/**
 * Upload a physical media file.
 *
 * IMPORTANT:
 * This does NOT create the MongoDB media record.
 *
 * It only uploads the physical file and returns
 * the storage information.
 */
async function uploadFile(file, type, onProgress) {
  if (!(file instanceof File)) {
    throw new Error("Please select a valid file.");
  }

  if (!USE_MOCK) {
    const form = new FormData();

    form.append("file", file);

    const response = await upload(`/admin/uploads/${type}`, form, onProgress);

    /**
     * api.upload() returns the API response.
     *
     * Backend response:
     *
     * {
     *   success: true,
     *   data: {
     *     url,
     *     key,
     *     provider,
     *     kind,
     *     mimeType,
     *     extension,
     *     size,
     *     checksum,
     *     originalName
     *   }
     * }
     */
    return response?.data ?? response;
  }

  /**
   * Development/mock fallback.
   */
  return new Promise((resolve) => {
    let pct = 0;

    const timer = setInterval(() => {
      pct += 12;

      onProgress?.(Math.min(pct, 100));

      if (pct >= 100) {
        clearInterval(timer);

        resolve({
          url: URL.createObjectURL(file),
          key: null,
          provider: "mock",
          kind: type,
          mimeType: file.type,
          extension: file.name?.split(".").pop()?.toLowerCase() || "",
          size: file.size,
          checksum: null,
          originalName: file.name,
        });
      }
    }, 120);
  });
}

/**
 * Extract the ID from either backend MongoDB
 * documents or old mock records.
 */
export const getMediaId = (item) => {
  return item?.id || item?._id;
};

/**
 * Shared media service.
 */
export const mediaService = {
  ...base,

  /**
   * Upload physical file.
   *
   * type:
   * image | audio | video
   */
  uploadFile,

  /**
   * Get media by type.
   */
  listByType: async (type) => {
    const response = await base.list();

    const all = Array.isArray(response)
      ? response
      : response?.data || response?.items || [];

    return type ? all.filter((item) => item.type === type) : all;
  },

  /**
   * Delete a media record.
   *
   * NOTE:
   * This deletes the media DB record.
   *
   * Physical object-storage deletion is a
   * separate backend concern.
   */
  removeFile: async (id) => {
    if (!id) {
      throw new Error("Media ID is required.");
    }

    if (USE_MOCK) {
      return mockRequest(
        {
          success: true,
        },
        200,
      );
    }

    return del(`/admin/media/${id}`);
  },

  /**
   * Bulk delete fallback.
   *
   * The current backend does not expose
   * POST /admin/media/bulk-delete.
   *
   * Therefore delete each record through
   * the confirmed DELETE /:id endpoint.
   */
  removeMany: async (ids = []) => {
    if (!ids.length) {
      return {
        success: true,
        deleted: 0,
      };
    }

    if (USE_MOCK) {
      return mockRequest(
        {
          success: true,
          deleted: ids.length,
        },
        200,
      );
    }

    await Promise.all(ids.map((id) => del(`/admin/media/${id}`)));

    return {
      success: true,
      deleted: ids.length,
    };
  },
};

export default mediaService;
