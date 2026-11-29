import { useCallback, useEffect, useState } from "react";

/** State hook for singleton documents (settings, homepage, SEO, footer...). */
export function useDocument(service, initial = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    service
      .read()
      .then((res) => active && setData(res || initial))
      .catch((e) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service]);

  const setField = useCallback((field, value) => {
    setData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const save = useCallback(
    async (payload) => {
      setSaving(true);
      setError(null);
      try {
        const res = await service.save(payload ?? data);
        setData(res);
        return res;
      } catch (e) {
        setError(e.message);
        throw e;
      } finally {
        setSaving(false);
      }
    },
    [service, data]
  );

  return { data, setData, setField, loading, saving, error, save };
}

export default useDocument;
