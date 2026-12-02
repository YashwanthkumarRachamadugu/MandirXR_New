// Keep authentication and HTTP errors consistent across the local API adapters.
const pending = new Map<string, Promise<Response>>();

export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  let token = "";
  try {
    token = JSON.parse(localStorage.getItem("mandir_auth_user") || "null")?.token || "";
  } catch { /* Storage may be unavailable. */ }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const method = (options.method || "GET").toUpperCase();
  const key = `${token}:${url}`;
  const send = async () => {
    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.error || `Request failed (${response.status})`);
    }
    return response;
  };
  // Share concurrent reads, never mutations or independently abortable requests.
  if (method !== "GET" || options.signal) return send();
  let request = pending.get(key);
  if (!request) {
    request = send().finally(() => pending.delete(key));
    pending.set(key, request);
  }
  return (await request).clone();
}
