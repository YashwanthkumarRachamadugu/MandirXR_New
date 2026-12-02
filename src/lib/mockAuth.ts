import { apiFetch } from "@/lib/api";
// Mandir XR Local MySQL Auth Adapter
const API_BASE = "/api";
const AUTH_KEY = "mandir_auth_user";

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  providerData?: Array<{ providerId: string }>;
}

const getStoredUser = (): User | null => {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const setStoredUser = (user: User | null) => {
  if (user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(AUTH_KEY);
  }
  window.dispatchEvent(new CustomEvent("mandir_auth_changed", { detail: user }));
};

export const auth = {
  get currentUser(): User | null {
    return getStoredUser();
  },
};

export const getAuth = (_app?: unknown) => auth;

export class GoogleAuthProvider {}

export const onAuthStateChanged = (
  _authInstance: any,
  callback: (user: User | null) => void
) => {
  callback(getStoredUser());

  const handler = (e: Event) => {
    const custom = e as CustomEvent<User | null>;
    callback(custom.detail ?? getStoredUser());
  };

  window.addEventListener("mandir_auth_changed", handler);
  window.addEventListener("storage", handler);

  return () => {
    window.removeEventListener("mandir_auth_changed", handler);
    window.removeEventListener("storage", handler);
  };
};

export const createUserWithEmailAndPassword = async (
  _authInstance: any,
  email: string,
  password: string
) => {
  const res = await apiFetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to create account");
  }

  setStoredUser(data.user);
  return { user: data.user };
};

export const signInWithEmailAndPassword = async (
  _authInstance: any,
  email: string,
  password: string
) => {
  const res = await apiFetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to log in");
  }

  setStoredUser(data.user);
  return { user: data.user };
};

export const signInWithPopup = async (_authInstance: unknown, _provider: unknown): Promise<{ user: User }> => {
  throw new Error("Google sign-in is not configured. Please use email and password.");
};

export const signOut = async (_authInstance?: any) => {
  setStoredUser(null);
};

export const updateProfile = async (
  user: User,
  updates: { displayName?: string; photoURL?: string }
) => {
  const updated: User = {
    ...user,
    displayName: updates.displayName ?? user.displayName,
    photoURL: updates.photoURL ?? user.photoURL,
  };
  await apiFetch(`${API_BASE}/auth/profile/${user.uid}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  setStoredUser(updated);
};
