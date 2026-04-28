import { useCallback, useState } from "react";
import { getAudit, listAudits, startAudit } from "../services/api";

export function useAudit() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const run = useCallback(async (params) => {
    setLoading(true);
    setError(null);
    try {
      return await startAudit(params);
    } catch (e) {
      const msg = e.response?.data?.detail || e.message || "Audit failed";
      setError(msg);
      throw e;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOne = useCallback(async (id) => getAudit(id), []);
  const fetchList = useCallback(async () => listAudits(), []);

  return { run, fetchOne, fetchList, loading, error };
}
