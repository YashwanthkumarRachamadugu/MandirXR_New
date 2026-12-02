import { apiFetch } from "@/lib/api";
// Mandir XR Local MySQL Firestore Adapter
const API_BASE = "/api";

export class Timestamp {
  seconds: number;
  nanoseconds: number;

  constructor(seconds: number, nanoseconds = 0) {
    this.seconds = seconds;
    this.nanoseconds = nanoseconds;
  }

  static now() {
    return new Timestamp(Math.floor(Date.now() / 1000));
  }

  static fromDate(date: Date) {
    return new Timestamp(Math.floor(date.getTime() / 1000));
  }

  static fromMillis(millis: number) {
    return new Timestamp(Math.floor(millis / 1000));
  }

  toDate() {
    return new Date(this.seconds * 1000);
  }
}

export const serverTimestamp = () => Timestamp.now();

export const increment = (delta: number) => ({ __op: "increment", delta });
export const arrayUnion = (...items: any[]) => ({ __op: "union", items });
export const arrayRemove = (...items: any[]) => ({ __op: "remove", items });

export interface DocRef {
  type: "doc";
  path: string;
  segments: string[];
  id: string;
}

export interface CollectionRef {
  type: "collection";
  path: string;
  segments: string[];
  constraints?: any[];
}

export const getFirestore = (_app?: unknown) => ({ type: "firestore" });
export const db = getFirestore();

export const collection = (_firestore: any, ...segments: string[]): CollectionRef => {
  const path = segments.join("/");
  return { type: "collection", path, segments };
};

export const doc = (_firestore: any, ...segments: string[]): DocRef => {
  const path = segments.join("/");
  const id = segments[segments.length - 1];
  return { type: "doc", path, segments, id };
};

export const query = (colRef: CollectionRef, ...constraints: any[]): CollectionRef => {
  return {
    ...colRef,
    constraints: [...(colRef.constraints || []), ...constraints],
  };
};

export const where = (field: string, op: string, value: any) => ({
  type: "where",
  field,
  op,
  value,
});

export const orderBy = (field: string, direction: "asc" | "desc" = "asc") => ({
  type: "orderBy",
  field,
  direction,
});

// Real-time Event Dispatchers for Instant Local Updates
const dispatchUpdate = (name: string) => {
  window.dispatchEvent(new CustomEvent(name));
};

// CRUD Operations Against Local MySQL API
export const addDoc = async (colRef: CollectionRef, data: any) => {
  const segments = colRef.segments;

  if (segments[0] === "cart") {
    const res = await apiFetch(`${API_BASE}/cart`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const resData = await res.json();
    dispatchUpdate("mandir_cart_changed");
    return { id: resData.cartItemId };
  }

  if (segments[0] === "orders") {
    const res = await apiFetch(`${API_BASE}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const resData = await res.json();
    dispatchUpdate("mandir_cart_changed");
    return { id: resData.orderId };
  }

  if (segments[0] === "blogs" && segments.length === 1) {
    const res = await apiFetch(`${API_BASE}/blogs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const resData = await res.json();
    dispatchUpdate("mandir_blogs_changed");
    return { id: resData.id };
  }

  if (segments[0] === "blogs" && segments[2] === "comments") {
    const blogId = segments[1];
    const res = await apiFetch(`${API_BASE}/blogs/${blogId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const resData = await res.json();
    dispatchUpdate(`mandir_comments_${blogId}`);
    dispatchUpdate("mandir_blogs_changed");
    return { id: resData.id };
  }

  if (segments[0] === "templeModels") {
    const res = await apiFetch(`${API_BASE}/models`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const resData = await res.json();
    dispatchUpdate("mandir_models_changed");
    return { id: resData.modelId };
  }

  return { id: `id_${Date.now()}` };
};

export const deleteDoc = async (docRef: DocRef) => {
  const segments = docRef.segments;
  if (segments[0] === "cart") {
    const cartItemId = segments[1];
    await apiFetch(`${API_BASE}/cart/${cartItemId}`, { method: "DELETE" });
    dispatchUpdate("mandir_cart_changed");
  }
};

export const getDoc = async (docRef: DocRef) => {
  const segments = docRef.segments;
  if (segments[0] === "users") {
    const uid = segments[1];
    const res = await apiFetch(`${API_BASE}/auth/profile/${uid}`);
    const data = await res.json();
    return { exists: () => true, data: () => data };
  }

  return { exists: () => false, data: () => null };
};

export const getDocs = async (queryRef: CollectionRef) => {
  const segments = queryRef.segments;
  if (segments[0] === "blogs") {
    const res = await apiFetch(`${API_BASE}/blogs`);
    const data = await res.json();
    return {
      docs: data.map((item: any) => ({
        id: item.id,
        data: () => item,
      })),
      size: data.length,
      empty: data.length === 0,
    };
  }
  return { docs: [], size: 0, empty: true };
};

export const setDoc = async (docRef: DocRef, data: any, _options?: any) => {
  const segments = docRef.segments;
  if (segments[0] === "users") {
    const uid = segments[1];
    await apiFetch(`${API_BASE}/auth/profile/${uid}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    dispatchUpdate("mandir_user_changed");
  }
};

export const updateDoc = async (docRef: DocRef, updates: any) => {
  const segments = docRef.segments;

  if (segments[0] === "users") {
    const uid = segments[1];
    if (updates.points !== undefined && typeof updates.points === "object" && updates.points.__op === "increment") {
      await apiFetch(`${API_BASE}/auth/points`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, delta: updates.points.delta }),
      });
    } else if (updates.role && updates.approvalStatus === "pending") {
      await apiFetch(`${API_BASE}/roles/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid, role: updates.role }),
      });
    } else if (updates.approvalStatus) {
      await apiFetch(`${API_BASE}/roles/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUid: uid, status: updates.approvalStatus }),
      });
    } else if (updates.tasks && updates.tasks.__op === "union") {
      const task = updates.tasks.items[0];
      await apiFetch(`${API_BASE}/tasks/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUid: uid, title: task.title, description: task.description }),
      });
    } else {
      await setDoc(docRef, updates);
      return;
    }
    dispatchUpdate("mandir_user_changed");
    return;
  }

  if (segments[0] === "blogs") {
    const blogId = segments[1];
    if (updates.isPublic !== undefined && Object.keys(updates).length === 1) {
      await apiFetch(`${API_BASE}/blogs/${blogId}/visibility`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newState: updates.isPublic }),
      });
    } else if (updates.likes !== undefined) {
      const authUser = JSON.parse(localStorage.getItem("mandir_auth_user") || "{}");
      await apiFetch(`${API_BASE}/blogs/${blogId}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid: authUser.uid || "guest" }),
      });
    } else {
      await apiFetch(`${API_BASE}/blogs/${blogId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
    }
    dispatchUpdate("mandir_blogs_changed");
  }
};

export const onSnapshot = (
  target: CollectionRef | DocRef,
  callback: (snapshot: any) => void
) => {
  const segments = target.segments;

  let active = true;
  let running = false;
  let refreshAgain = false;
  const deliver = callback;
  callback = (snapshot) => { if (active) deliver(snapshot); };
  const fetchAndTrigger = async () => {
    if (!active) return;
    if (running) { refreshAgain = true; return; }
    running = true;
    try {
      if (segments[0] === "cart") {
        let userId = "guest";
        if ("constraints" in target && target.constraints) {
          const whereUser = target.constraints.find(
            (c: any) => c.type === "where" && c.field === "userId"
          );
          if (whereUser) userId = whereUser.value;
        }

        const res = await apiFetch(`${API_BASE}/cart/${userId}`);
        const items = await res.json();
        callback({
          docs: items.map((item: any) => ({
            id: item.cartItemId,
            data: () => item,
          })),
          size: items.length,
          empty: items.length === 0,
        });
        return;
      }

      if (segments[0] === "blogs" && segments.length === 1) {
        const authUser = JSON.parse(localStorage.getItem("mandir_auth_user") || "{}");
        const res = await apiFetch(`${API_BASE}/blogs?uid=${authUser.uid || ""}`);
        const blogs = await res.json();
        callback({
          docs: blogs.map((b: any) => ({
            id: b.id,
            data: () => b,
          })),
          size: blogs.length,
        });
        return;
      }

      if (segments[0] === "blogs" && segments[2] === "comments") {
        const blogId = segments[1];
        const res = await apiFetch(`${API_BASE}/blogs/${blogId}/comments`);
        const comments = await res.json();
        callback({
          docs: comments.map((c: any) => ({
            id: c.id,
            data: () => c,
          })),
          size: comments.length,
        });
        return;
      }

      if (segments[0] === "templeModels") {
        const res = await apiFetch(`${API_BASE}/models`);
        const models = await res.json();
        callback({
          docs: models.map((m: any) => ({
            id: m.id,
            data: () => m,
          })),
          size: models.length,
        });
        return;
      }

      if (segments[0] === "users") {
        const uid = segments[1];
        const res = await apiFetch(`${API_BASE}/auth/profile/${uid}`);
        if (res.ok) {
          const profile = await res.json();
          callback({
            exists: () => true,
            data: () => profile,
          });
        }
        return;
      }
    } catch (err) {
      console.warn("Snapshot fetch error:", err);
    } finally {
      running = false;
      if (refreshAgain && active) { refreshAgain = false; void fetchAndTrigger(); }
    }
  };

  // Initial fetch
  fetchAndTrigger();

  // Listen to local reactive events
  let eventName = "mandir_data_changed";
  if (segments[0] === "cart") eventName = "mandir_cart_changed";
  if (segments[0] === "blogs" && segments.length === 1) eventName = "mandir_blogs_changed";
  if (segments[0] === "blogs" && segments[2] === "comments") eventName = `mandir_comments_${segments[1]}`;
  if (segments[0] === "users") eventName = "mandir_user_changed";

  if (segments[0] === "templeModels") eventName = "mandir_models_changed";
  const handler = () => fetchAndTrigger();
  window.addEventListener(eventName, handler);

  // Fallback polling for changes from other users/tabs. Local changes already
  // refresh via the event listener above, so poll infrequently and only while visible.
  const timer = setInterval(() => {
    if (typeof document === "undefined" || document.visibilityState === "visible") {
      fetchAndTrigger();
    }
  }, 5 * 60 * 1000);

  return () => {
    active = false;
    window.removeEventListener(eventName, handler);
    clearInterval(timer);
  };
};

export const writeBatch = (_db?: unknown) => {
  const deletions: DocRef[] = [];
  return {
    delete: (ref: DocRef) => { deletions.push(ref); },
    commit: async () => { await Promise.all(deletions.map(deleteDoc)); },
  };
};

export default {
  db,
  getFirestore,
  doc,
  collection,
  query,
  where,
  orderBy,
  addDoc,
  deleteDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  writeBatch,
  increment,
  arrayUnion,
  arrayRemove,
  Timestamp,
  serverTimestamp,
};
