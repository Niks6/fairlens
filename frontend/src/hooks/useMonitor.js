import { useCallback, useState } from "react";
import axios from "axios";
import { getAuth } from "firebase/auth";

const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export function useMonitor() {
  const [loading, setLoading] = useState(false);

  const checkFairness = useCallback(async (payload) => {
    setLoading(true);
    try {
      const user = getAuth().currentUser;
      const headers = {};
      if (user) headers.Authorization = `Bearer ${await user.getIdToken()}`;
      const { data } = await axios.post(`${BASE}/monitor/check_fairness`, payload, { headers });
      return data;
    } finally {
      setLoading(false);
    }
  }, []);

  return { checkFairness, loading };
}
