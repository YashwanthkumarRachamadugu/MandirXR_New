import { useEffect, useState } from "react";

export interface Temple {
  id: string;
  name: string;
  model: string;
  description: string;
}

export const useTempleData = () => {
  const [temples, setTemples] = useState<Temple[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const fetchTemples = async () => {
      try {
        const res = await fetch("/data/temples.json", { signal: controller.signal });
        if (!res.ok) throw new Error("Unable to load temples");
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("Invalid temple data");
        if (!controller.signal.aborted) setTemples(data);
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Unable to load temples");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchTemples();
    return () => controller.abort();
  }, []);

  return { temples, loading, error };
};
