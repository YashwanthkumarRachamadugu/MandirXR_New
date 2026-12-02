// Bounded, process-local cache with concurrent request coalescing.
export function createReadCache(ttl = 30000) {
  const entries = new Map();
  return {
    clear() { entries.clear(); },
    async get(key, loader) {
      const existing = entries.get(key);
      if (existing && existing.expires > Date.now()) return existing.promise;
      if (entries.size >= 100) entries.delete(entries.keys().next().value);
      const entry = { expires: Date.now() + ttl, promise: null };
      entry.promise = Promise.resolve().then(loader).catch((error) => {
        if (entries.get(key) === entry) entries.delete(key);
        throw error;
      });
      entries.set(key, entry);
      return entry.promise;
    },
  };
}

export function concurrencyLimit(maximum) {
  let active = 0;
  return (req, res, next) => {
    if (active >= maximum) {
      res.set("Retry-After", "5");
      return res.status(503).json({ error: "Server is busy. Please try again shortly." });
    }
    active++;
    let released = false;
    const release = () => {
      if (!released) { active--; released = true; }
    };
    res.once("finish", release);
    res.once("close", release);
    next();
  };
}
