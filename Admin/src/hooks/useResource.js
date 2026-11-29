import { useCallback, useEffect, useState } from "react";

/**
 * Generic list-state hook for any service created with createResourceService.
 * Handles loading / error / empty states consistently across every CMS module.
 */
export function useResource(service, { auto = true, params } = {}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(auto);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await service.list(params);

      setItems(Array.isArray(data) ? data : data?.items || data?.data || []);
    } catch (e) {
      setError(e.message || "Unable to load data.");
    } finally {
      setLoading(false);
    }
  }, [service, params]);

  useEffect(() => {
    if (auto) fetchAll();
  }, [auto, fetchAll]);

  const create = useCallback(
    async (payload) => {
      const created = await service.create(payload);
      setItems((prev) => [created, ...prev]);
      return created;
    },
    [service]
  );

  const update = useCallback(
    async (id, payload) => {
      const updated = await service.update(id, payload);
      setItems((prev) => prev.map((i) => (String(i.id) === String(id) ? { ...i, ...updated } : i)));
      return updated;
    },
    [service]
  );

  const remove = useCallback(
    async (id) => {
      await service.remove(id);
      setItems((prev) => prev.filter((i) => String(i.id) !== String(id)));
    },
    [service]
  );

  const removeMany = useCallback(
    async (ids) => {
      await service.removeMany(ids);
      setItems((prev) => prev.filter((i) => !ids.map(String).includes(String(i.id))));
    },
    [service]
  );

  return { items, setItems, loading, error, refetch: fetchAll, create, update, remove, removeMany };
}

export default useResource;
