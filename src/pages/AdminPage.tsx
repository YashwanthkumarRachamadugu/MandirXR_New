import { apiFetch } from "@/lib/api";
import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signInWithEmailAndPassword, User } from "firebase/auth";
import { auth, firebaseSignOut } from "@/integrations/firebase/client";
import { ensureUserProfile, subscribeToUserProfile, type UserProfile } from "@/integrations/firebase/userProfile";
import { toast } from "sonner";
import {
  ShieldCheck,
  ShieldAlert,
  LayoutDashboard,
  Box,
  Layers,
  Users,
  Plus,
  Trash2,
  Edit,
  Eye,
  CheckCircle2,
  XCircle,
  Search,
  Sparkles,
  Server,
  Activity,
  ArrowRight,
  RefreshCw,
  X,
  FileText,
  Compass,
} from "lucide-react";

// --- TYPES ---
interface TempleItem {
  id: string;
  templeId: string;
  name: string;
  state: string;
  region: "North" | "South" | "East" | "West";
  location: string;
  image: string;
  model: string;
  modelUrl: string;
  category?: string;
  description?: string;
  deity?: string;
  builtYear?: string;
  architecturalStyle?: string;
  restoration: {
    before: string;
    after: string;
    beforeYear: string;
    afterYear: string;
    text: string;
    beforeLabel: string;
    afterLabel: string;
    details: string[];
  };
}

interface ModelItem {
  id: string;
  templeName: string;
  modelUrl: string;
  thumbnailUrl: string;
  createdBy: string;
  status: string;
  description: string;
  createdAt?: any;
}

interface VolunteerRequest {
  id: number;
  userId: string;
  role: string;
  message: string;
  status: "pending" | "approved" | "rejected";
  createdAt: number;
  displayName?: string;
  email?: string;
  photoURL?: string;
}

interface AdminStats {
  totalTemples: number;
  totalModels: number;
  totalUsers: number;
  totalVolunteers: number;
  pendingRequests: number;
  totalOrders: number;
  totalRevenue: number;
  totalBlogs: number;
  serverUptimeSec: number;
}

interface SystemInfo {
  nodeVersion: string;
  platform: string;
  uptimeSeconds: number;
  memoryUsageMB: number;
  database: string;
  databaseName: string;
  availableLocalModels: string[];
}

export default function AdminPage() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Login form state (if not admin)
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Active Tab
  const [activeTab, setActiveTab] = useState<"overview" | "temples" | "models" | "restoration" | "volunteers">("overview");

  // Admin Data
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [temples, setTemples] = useState<TempleItem[]>([]);
  const [models, setModels] = useState<ModelItem[]>([]);
  const [requests, setRequests] = useState<VolunteerRequest[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState<string>("All");

  // Modals state
  const [showTempleModal, setShowTempleModal] = useState(false);
  const [editingTemple, setEditingTemple] = useState<TempleItem | null>(null);

  const [showModelModal, setShowModelModal] = useState(false);
  const [editingModel, setEditingModel] = useState<ModelItem | null>(null);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskRecipient, setTaskRecipient] = useState<VolunteerRequest | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");

  // Temple Form Data
  const [templeForm, setTempleForm] = useState({
    templeId: "",
    name: "",
    state: "",
    region: "North" as "North" | "South" | "East" | "West",
    location: "",
    image: "/images/restoration/ram-after.png",
    modelUrl: "/models/RamMandir.glb",
    category: "Historical Temple",
    description: "",
    deity: "",
    builtYear: "",
    architecturalStyle: "",
    restorationBefore: "",
    restorationAfter: "",
    restorationBeforeYear: "1900",
    restorationAfterYear: "2024",
    restorationBeforeLabel: "Historical Precinct",
    restorationAfterLabel: "Restored Sanctuary",
    restorationText: "",
    restorationDetails: "Material: Stone, Style: Nagara",
  });

  // Model Form Data
  const [modelForm, setModelForm] = useState({
    modelId: "",
    templeName: "",
    modelUrl: "/models/RamMandir.glb",
    thumbnailUrl: "",
    status: "completed",
    description: "",
  });

  // Auth Listener
  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        unsubscribeProfile = subscribeToUserProfile(user.uid, (p) => {
          setProfile(p);
          setAuthLoading(false);
        });
      } else {
        setProfile(null);
        setAuthLoading(false);
      }
    });

    return () => {
      if (unsubscribeProfile) unsubscribeProfile();
      unsubscribeAuth();
    };
  }, []);

  // Fetch all Admin Data
  const fetchAllData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [statsRes, sysRes, templesRes, modelsRes, reqRes] = await Promise.all([
        apiFetch("/api/admin/stats").then((r) => r.json()).catch(() => null),
        apiFetch("/api/admin/system").then((r) => r.json()).catch(() => null),
        apiFetch("/api/temples").then((r) => r.json()).catch(() => []),
        apiFetch("/api/models").then((r) => r.json()).catch(() => []),
        apiFetch("/api/roles/requests").then((r) => r.json()).catch(() => []),
      ]);

      if (statsRes) setStats(statsRes);
      if (sysRes) setSystemInfo(sysRes);
      if (Array.isArray(templesRes)) setTemples(templesRes);
      if (Array.isArray(modelsRes)) setModels(modelsRes);
      if (Array.isArray(reqRes)) setRequests(reqRes);
    } catch (err) {
      console.error("Admin fetch error:", err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Load data ONCE when user is admin
  useEffect(() => {
    if (profile?.role === "admin") {
      fetchAllData();
    }
  }, [profile?.role, fetchAllData]);

  // Global Escape key listener to close modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowTempleModal(false);
        setShowModelModal(false);
        setShowTaskModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Handle Admin Login
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput || !passwordInput) {
      toast.error("Please fill in both administrator email and password.");
      return;
    }
    setLoginLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      const userProfile = await ensureUserProfile(cred.user);
      if (userProfile.role !== "admin") {
        await firebaseSignOut();
        toast.error("Access Denied: This account does not possess administrator privileges.");
        return;
      }
      toast.success("Welcome, Administrator!");
    } catch (err: any) {
      toast.error(err.message || "Invalid administrator credentials.");
    } finally {
      setLoginLoading(false);
    }
  };

  const fillQuickAdmin = () => {
    setEmailInput("admin@mandirxr.com");
    setPasswordInput("admin123");
  };

  // Open Temple Modal for Create or Edit
  const openTempleModal = (temple?: TempleItem) => {
    if (temple) {
      setEditingTemple(temple);
      setTempleForm({
        templeId: temple.templeId || temple.id,
        name: temple.name,
        state: temple.state,
        region: temple.region,
        location: temple.location,
        image: temple.image || "",
        modelUrl: temple.modelUrl || temple.model || "/models/RamMandir.glb",
        category: temple.category || "Historical Temple",
        description: temple.description || "",
        deity: temple.deity || "",
        builtYear: temple.builtYear || "",
        architecturalStyle: temple.architecturalStyle || "",
        restorationBefore: temple.restoration?.before || "",
        restorationAfter: temple.restoration?.after || "",
        restorationBeforeYear: temple.restoration?.beforeYear || "1900",
        restorationAfterYear: temple.restoration?.afterYear || "2024",
        restorationBeforeLabel: temple.restoration?.beforeLabel || "Historical State",
        restorationAfterLabel: temple.restoration?.afterLabel || "Restored Sanctuary",
        restorationText: temple.restoration?.text || "",
        restorationDetails: Array.isArray(temple.restoration?.details)
          ? temple.restoration.details.join(", ")
          : "Material: Stone, Style: Nagara",
      });
    } else {
      setEditingTemple(null);
      setTempleForm({
        templeId: "",
        name: "",
        state: "",
        region: "North",
        location: "",
        image: "/images/restoration/ram-after.png",
        modelUrl: "/models/RamMandir.glb",
        category: "Historical Temple",
        description: "",
        deity: "",
        builtYear: "",
        architecturalStyle: "",
        restorationBefore: "/images/restoration/ram-before.png",
        restorationAfter: "/images/restoration/ram-after.png",
        restorationBeforeYear: "1900",
        restorationAfterYear: "2024",
        restorationBeforeLabel: "Historical State",
        restorationAfterLabel: "Restored Sanctuary",
        restorationText: "",
        restorationDetails: "Material: Stone, Style: Nagara",
      });
    }
    setShowTempleModal(true);
  };

  // Save Temple (Create or Update)
  const handleSaveTemple = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templeForm.name || !templeForm.state || !templeForm.location) {
      toast.error("Please enter Name, State, and Location.");
      return;
    }

    const detailsArray = templeForm.restorationDetails
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      ...templeForm,
      restorationDetails: detailsArray,
    };

    try {
      if (editingTemple) {
        const res = await apiFetch(`/api/temples/${editingTemple.templeId || editingTemple.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Failed to update temple");
        toast.success("Temple updated successfully!");
      } else {
        const res = await apiFetch("/api/temples", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Failed to add new temple");
        toast.success("Temple registered into heritage database!");
      }

      setShowTempleModal(false);
      fetchAllData();
    } catch (err: any) {
      toast.error(err.message || "Failed to save temple data");
    }
  };

  // Delete Temple
  const handleDeleteTemple = async (templeId: string, templeName: string) => {
    if (!confirm(`Are you sure you want to delete ${templeName} from the heritage database?`)) {
      return;
    }
    try {
      const res = await apiFetch(`/api/temples/${templeId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete temple");
      toast.success(`${templeName} removed.`);
      fetchAllData();
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    }
  };

  // Open Model Modal
  const openModelModal = (model?: ModelItem) => {
    if (model) {
      setEditingModel(model);
      setModelForm({
        modelId: model.id,
        templeName: model.templeName,
        modelUrl: model.modelUrl,
        thumbnailUrl: model.thumbnailUrl || "",
        status: model.status || "completed",
        description: model.description || "",
      });
    } else {
      setEditingModel(null);
      setModelForm({
        modelId: "",
        templeName: "",
        modelUrl: "/models/RamMandir.glb",
        thumbnailUrl: "",
        status: "completed",
        description: "",
      });
    }
    setShowModelModal(true);
  };

  // Save 3D Model
  const handleSaveModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelForm.templeName || !modelForm.modelUrl) {
      toast.error("Please provide Temple Name and Model Path.");
      return;
    }

    try {
      if (editingModel) {
        const res = await apiFetch(`/api/models/${editingModel.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(modelForm),
        });
        if (!res.ok) throw new Error("Failed to update 3D model");
        toast.success("3D Model updated!");
      } else {
        const res = await apiFetch("/api/models", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...modelForm,
            createdBy: currentUser?.uid || "usr_admin_default_999",
          }),
        });
        if (!res.ok) throw new Error("Failed to register 3D model");
        toast.success("3D Model added to repository!");
      }

      setShowModelModal(false);
      fetchAllData();
    } catch (err: any) {
      toast.error(err.message || "Failed to save 3D model");
    }
  };

  // Delete Model
  const handleDeleteModel = async (modelId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete the 3D model for "${name}"?`)) return;
    try {
      const res = await apiFetch(`/api/models/${modelId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete 3D model");
      toast.success("3D Model deleted.");
      fetchAllData();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete");
    }
  };

  // Volunteer Approval / Rejection
  const handleRequestStatus = async (id: number, status: "approved" | "rejected", role?: string) => {
    try {
      const res = await apiFetch(`/api/roles/requests/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, role }),
      });
      if (!res.ok) throw new Error("Failed to update request");
      toast.success(`Application marked as ${status}!`);
      fetchAllData();
    } catch (err: any) {
      toast.error(err.message || "Action failed");
    }
  };

  // Assign Task to Volunteer
  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskRecipient || !taskTitle.trim()) {
      toast.error("Please fill in task title");
      return;
    }

    try {
      const res = await apiFetch("/api/tasks/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUid: taskRecipient.userId,
          title: taskTitle.trim(),
          description: taskDescription.trim(),
        }),
      });
      if (!res.ok) throw new Error("Failed to assign task");
      toast.success(`Task assigned to ${taskRecipient.displayName || "volunteer"}!`);
      setShowTaskModal(false);
      setTaskTitle("");
      setTaskDescription("");
    } catch (err: any) {
      toast.error(err.message || "Task assignment failed");
    }
  };

  // Filter temples safely against null/undefined fields
  const filteredTemples = temples.filter((t) => {
    const q = (searchQuery || "").toLowerCase().trim();
    const matchSearch =
      !q ||
      Boolean(
        t.name?.toLowerCase().includes(q) ||
        t.state?.toLowerCase().includes(q) ||
        t.location?.toLowerCase().includes(q) ||
        t.deity?.toLowerCase().includes(q) ||
        t.architecturalStyle?.toLowerCase().includes(q)
      );
    const matchRegion = regionFilter === "All" || t.region === regionFilter;
    return matchSearch && matchRegion;
  });

  // --- ACCESS CONTROL: STRICT ISOLATION ---
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070709] flex items-center justify-center pt-20">
        <div className="flex flex-col items-center gap-4 text-center">
          <RefreshCw className="animate-spin text-primary" size={36} />
          <p className="text-zinc-400 font-medium">Verifying administrator authorization...</p>
        </div>
      </div>
    );
  }

  // 1. If another user (non-admin) is signed in: Admin Panel is completely HIDDEN
  if (currentUser && profile?.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#070709] text-white flex items-center justify-center px-4 pt-24 pb-16">
        <div className="max-w-md w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-8 shadow-2xl text-center">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 mx-auto mb-5">
            <ShieldAlert className="text-rose-400" size={32} />
          </div>

          <h2 className="text-2xl font-display font-bold text-white mb-2">
            Access Restricted
          </h2>
          <p className="text-zinc-400 text-sm mb-6 leading-relaxed">
            The Heritage Administration Console is strictly reserved for verified system administrators. Your account (<span className="text-amber-300 font-semibold">{currentUser.email}</span>) does not have administrator privileges.
          </p>

          <div className="space-y-3">
            <button
              onClick={() => navigate("/")}
              className="w-full py-3 px-4 rounded-xl font-semibold text-sm bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-lg shadow-orange-500/25 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              ← Return to Heritage Home
            </button>

            <button
              onClick={async () => {
                await firebaseSignOut();
                navigate("/signin?redirect=/admin");
              }}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-800 transition-colors cursor-pointer"
            >
              Sign Out & Switch to Administrator
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 2. If unauthenticated (Guest): Secure Administrator Sign-in only
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#070709] text-white flex items-center justify-center px-4 pt-24 pb-16">
        <div className="max-w-md w-full bg-zinc-950 border border-zinc-800 rounded-2xl p-8 shadow-2xl shadow-orange-950/20">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 mx-auto mb-6">
            <ShieldCheck className="text-amber-400" size={32} />
          </div>

          <h2 className="text-2xl font-display font-bold text-center text-white mb-2">
            Administrator Gateway
          </h2>
          <p className="text-zinc-400 text-xs text-center mb-6">
            Sign in with verified administrator credentials to unlock the Heritage Management Console.
          </p>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="admin@mandirxr.com"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                Master Password
              </label>
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3.5 px-4 rounded-xl font-semibold text-sm bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-lg shadow-orange-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loginLoading ? <RefreshCw className="animate-spin" size={18} /> : <ShieldCheck size={18} />}
              Authenticate as Administrator
            </button>
          </form>

          <div className="mt-4 pt-4 border-t border-zinc-800/80 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={fillQuickAdmin}
              className="w-full py-2 text-[11px] text-zinc-500 hover:text-amber-400/80 transition-colors text-center cursor-pointer"
            >
              Use Default Administrator Credentials
            </button>

            <Link
              to="/"
              className="text-center text-xs text-zinc-500 hover:text-zinc-300 transition-colors mt-1"
            >
              ← Return to MandirXR Devotee Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // --- FULL ADMIN DASHBOARD ---
  return (
    <div className="min-h-screen bg-[#070709] text-white pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* HEADER BAR */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-zinc-950/90 border border-zinc-800 shadow-xl">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                <ShieldCheck size={14} /> Sacred Heritage Administrator
              </span>
              <span className="text-xs text-zinc-500">• MySQL XAMPP 3307 Active</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
              Heritage Management Console
            </h1>
            <p className="text-zinc-400 text-xs sm:text-sm">
              Logged in as <span className="text-amber-300">{profile.displayName || profile.email}</span>. Manage
              temple registries, 3D photogrammetry models, restoration archives, and volunteer applications.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchAllData}
              disabled={loadingData}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition-colors flex items-center gap-2 cursor-pointer"
              title="Refresh all metrics"
            >
              <RefreshCw className={loadingData ? "animate-spin text-primary" : ""} size={15} />
              Sync Data
            </button>

            <Link
              to="/ar"
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shadow-orange-500/20 transition-all flex items-center gap-1.5"
            >
              <Box size={15} /> Preview AR / VR
            </Link>

            <button
              onClick={async () => {
                await firebaseSignOut();
                navigate("/");
                toast.success("Administrator session closed.");
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
              title="End Administrator Session"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* TABS NAVIGATION */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-zinc-800/80 text-sm">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2.5 rounded-xl font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "overview"
                ? "bg-primary/20 text-primary border border-primary/40 shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
            }`}
          >
            <LayoutDashboard size={17} /> Overview
          </button>

          <button
            onClick={() => setActiveTab("temples")}
            className={`px-4 py-2.5 rounded-xl font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "temples"
                ? "bg-primary/20 text-primary border border-primary/40 shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
            }`}
          >
            <Compass size={17} /> Heritage Temples ({temples.length})
          </button>

          <button
            onClick={() => setActiveTab("models")}
            className={`px-4 py-2.5 rounded-xl font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "models"
                ? "bg-primary/20 text-primary border border-primary/40 shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
            }`}
          >
            <Box size={17} /> 3D GLB Models ({models.length})
          </button>

          <button
            onClick={() => setActiveTab("restoration")}
            className={`px-4 py-2.5 rounded-xl font-medium transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === "restoration"
                ? "bg-primary/20 text-primary border border-primary/40 shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
            }`}
          >
            <Layers size={17} /> Restoration Archives
          </button>

          <button
            onClick={() => setActiveTab("volunteers")}
            className={`px-4 py-2.5 rounded-xl font-medium transition-all flex items-center gap-2 cursor-pointer relative ${
              activeTab === "volunteers"
                ? "bg-primary/20 text-primary border border-primary/40 shadow-sm"
                : "text-zinc-400 hover:text-white hover:bg-zinc-900"
            }`}
          >
            <Users size={17} /> Volunteer Applications
            {stats && stats.pendingRequests > 0 && (
              <span className="w-5 h-5 rounded-full bg-amber-500 text-black text-[11px] font-bold flex items-center justify-center">
                {stats.pendingRequests}
              </span>
            )}
          </button>
        </div>

        {/* ========================================================================= */}
        {/* TAB 1: OVERVIEW DASHBOARD */}
        {/* ========================================================================= */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* KPI METRIC CARDS */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-medium uppercase tracking-wider mb-2">
                  <span>Heritage Temples</span>
                  <Compass className="text-amber-400" size={18} />
                </div>
                <div className="text-3xl font-display font-bold text-white mb-1">
                  {stats?.totalTemples ?? temples.length}
                </div>
                <div className="text-xs text-zinc-500">Documented across 4 geographical zones</div>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-medium uppercase tracking-wider mb-2">
                  <span>3D GLB Models</span>
                  <Box className="text-orange-400" size={18} />
                </div>
                <div className="text-3xl font-display font-bold text-white mb-1">
                  {stats?.totalModels ?? models.length}
                </div>
                <div className="text-xs text-zinc-500">Live in AR/VR WebXR viewer</div>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-medium uppercase tracking-wider mb-2">
                  <span>Active Volunteers</span>
                  <Users className="text-emerald-400" size={18} />
                </div>
                <div className="text-3xl font-display font-bold text-white mb-1">
                  {stats?.totalVolunteers ?? 0}
                </div>
                <div className="text-xs text-zinc-500">
                  {stats?.pendingRequests ?? 0} pending review
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-medium uppercase tracking-wider mb-2">
                  <span>Heritage Devotees</span>
                  <Activity className="text-sky-400" size={18} />
                </div>
                <div className="text-3xl font-display font-bold text-white mb-1">
                  {stats?.totalUsers ?? 0}
                </div>
                <div className="text-xs text-zinc-500">
                  {stats?.totalOrders ?? 0} artisan orders placed
                </div>
              </div>
            </div>

            {/* SYSTEM STATUS & QUICK ACTIONS */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* SYSTEM DIAGNOSTICS */}
              <div className="lg:col-span-2 p-6 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Server className="text-primary" size={20} />
                    <h3 className="font-semibold text-white">System Infrastructure & Storage</h3>
                  </div>
                  <span className="px-2 py-0.5 rounded text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Operational
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                    <div className="text-zinc-500 mb-1">Database Engine</div>
                    <div className="font-semibold text-white">MySQL (XAMPP Port 3307)</div>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                    <div className="text-zinc-500 mb-1">Node Environment</div>
                    <div className="font-semibold text-white">{systemInfo?.nodeVersion || "Node.js v24"}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                    <div className="text-zinc-500 mb-1">Heap Memory</div>
                    <div className="font-semibold text-white">{systemInfo?.memoryUsageMB || 18} MB</div>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                    <div className="text-zinc-500 mb-1">Local GLB Files</div>
                    <div className="font-semibold text-amber-400">
                      {systemInfo?.availableLocalModels?.length || 4} verified on disk
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                    <div className="text-zinc-500 mb-1">Restoration Projects</div>
                    <div className="font-semibold text-white">{temples.length} documented</div>
                  </div>
                  <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                    <div className="text-zinc-500 mb-1">Total Marketplace GMV</div>
                    <div className="font-semibold text-emerald-400">₹{stats?.totalRevenue ?? 0}</div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/60">
                  <div className="text-xs font-semibold text-zinc-300 mb-2">Verified GLB Models in Repository:</div>
                  <div className="flex flex-wrap gap-2">
                    {systemInfo?.availableLocalModels?.map((f) => (
                      <span
                        key={f}
                        className="px-2.5 py-1 rounded-md text-xs bg-zinc-800 text-amber-300 font-mono border border-zinc-700"
                      >
                        /models/{f}
                      </span>
                    )) || (
                      <span className="text-xs text-zinc-500">Scanning local public/models directory...</span>
                    )}
                  </div>
                </div>
              </div>

              {/* QUICK ACTION SHORTCUTS */}
              <div className="p-6 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col justify-between">
                <div>
                  <h3 className="font-semibold text-white mb-2 flex items-center gap-2">
                    <Sparkles className="text-amber-400" size={18} /> Quick Administrative Actions
                  </h3>
                  <p className="text-xs text-zinc-400 mb-5">
                    Streamlined shortcuts to expand digital heritage assets and review requests.
                  </p>

                  <div className="space-y-2.5">
                    <button
                      onClick={() => {
                        setActiveTab("temples");
                        openTempleModal();
                      }}
                      className="w-full py-2.5 px-3 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Plus className="text-primary" size={15} /> Add Heritage Temple
                      </span>
                      <ArrowRight size={14} className="text-zinc-500" />
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab("models");
                        openModelModal();
                      }}
                      className="w-full py-2.5 px-3 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Box className="text-amber-400" size={15} /> Register 3D Model
                      </span>
                      <ArrowRight size={14} className="text-zinc-500" />
                    </button>

                    <button
                      onClick={() => setActiveTab("volunteers")}
                      className="w-full py-2.5 px-3 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white transition-colors flex items-center justify-between cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Users className="text-emerald-400" size={15} /> Review Volunteer Applications
                      </span>
                      <span className="text-amber-400 font-bold text-xs">{stats?.pendingRequests || 0}</span>
                    </button>

                    <Link
                      to="/restoration"
                      className="w-full py-2.5 px-3 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white transition-colors flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
                        <Layers className="text-sky-400" size={15} /> View Public Restoration Page
                      </span>
                      <Eye size={14} className="text-zinc-500" />
                    </Link>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-zinc-800/80 text-[11px] text-zinc-500 flex items-center justify-between">
                  <span>MandirXR Admin v2.4</span>
                  <span>Zero Cloud Dependency Mode</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: HERITAGE TEMPLES MASTER MANAGEMENT */}
        {/* ========================================================================= */}
        {activeTab === "temples" && (
          <div className="space-y-6">
            {/* TOOLBAR */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" size={15} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search temple, state..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-primary"
                  />
                </div>

                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-primary cursor-pointer"
                >
                  <option value="All">All Regions</option>
                  <option value="North">North India</option>
                  <option value="South">South India</option>
                  <option value="East">East India</option>
                  <option value="West">West India</option>
                </select>
              </div>

              <button
                onClick={() => openTempleModal()}
                className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={16} /> Add Heritage Temple
              </button>
            </div>

            {/* TEMPLES GRID / CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTemples.map((temple) => (
                <div
                  key={temple.templeId || temple.id}
                  className="rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden flex flex-col justify-between hover:border-zinc-700 transition-all group"
                >
                  <div>
                    {/* IMAGE PREVIEW */}
                    <div className="h-44 w-full relative overflow-hidden bg-zinc-900">
                      <img
                        src={temple.image || "/images/restoration/ram-after.png"}
                        alt={temple.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        onError={(e: any) => {
                          e.target.src = "/images/restoration/ram-after.png";
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/80 text-amber-300 border border-amber-500/30">
                          {temple.region} India
                        </span>
                        {temple.architecturalStyle && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-black/80 text-zinc-300 border border-zinc-700">
                            {temple.architecturalStyle}
                          </span>
                        )}
                      </div>
                      <div className="absolute bottom-2 left-3 right-3">
                        <h4 className="text-lg font-display font-bold text-white drop-shadow">
                          {temple.name}
                        </h4>
                        <p className="text-xs text-zinc-300 drop-shadow">
                          {temple.location}, {temple.state}
                        </p>
                      </div>
                    </div>

                    {/* CONTENT DETAILS */}
                    <div className="p-4 space-y-3 text-xs">
                      {temple.description && (
                        <p className="text-zinc-400 line-clamp-2 leading-relaxed">
                          {temple.description}
                        </p>
                      )}

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800/80 text-[11px]">
                        <div>
                          <span className="text-zinc-500">Deity:</span>{" "}
                          <span className="text-zinc-300 font-medium">{temple.deity || "Sanatana Deity"}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500">Built:</span>{" "}
                          <span className="text-zinc-300 font-medium">{temple.builtYear || "Ancient"}</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-500 flex items-center gap-1">
                            <Box size={13} className="text-primary" /> 3D GLB Model:
                          </span>
                          <span className="text-amber-300 font-mono text-[10px] truncate max-w-[150px]">
                            {temple.modelUrl || temple.model || "None"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-500 flex items-center gap-1">
                            <Layers size={13} className="text-sky-400" /> Restoration Archive:
                          </span>
                          <span className="text-zinc-300">
                            {temple.restoration?.beforeYear} → {temple.restoration?.afterYear}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ACTION BUTTONS */}
                  <div className="p-4 pt-0 flex items-center gap-2">
                    <button
                      onClick={() => openTempleModal(temple)}
                      className="flex-1 py-2 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Edit size={14} /> Edit Temple
                    </button>

                    <button
                      onClick={() => handleDeleteTemple(temple.templeId || temple.id, temple.name)}
                      className="p-2 rounded-xl text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors cursor-pointer"
                      title="Delete Temple"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {filteredTemples.length === 0 && (
              <div className="p-12 text-center rounded-2xl bg-zinc-950/50 border border-zinc-800/60">
                <Compass className="mx-auto text-zinc-600 mb-3" size={32} />
                <p className="text-zinc-400 font-medium">No temples found matching your filter.</p>
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setRegionFilter("All");
                  }}
                  className="mt-3 text-xs text-primary hover:underline cursor-pointer"
                >
                  Reset search filters
                </button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: 3D GLB MODELS REPOSITORY */}
        {/* ========================================================================= */}
        {activeTab === "models" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-zinc-950 border border-zinc-800">
              <div>
                <h3 className="font-semibold text-white">3D Photogrammetry & GLB Repository</h3>
                <p className="text-xs text-zinc-400">
                  Manage WebXR 3D assets used in interactive AR placement and immersive VR temple walkthroughs.
                </p>
              </div>

              <button
                onClick={() => openModelModal()}
                className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={16} /> Register New 3D Model
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {models.map((model) => (
                <div
                  key={model.id}
                  className="rounded-2xl bg-zinc-950 border border-zinc-800 p-5 space-y-4 flex flex-col justify-between hover:border-zinc-700 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-display font-bold text-white text-base">{model.templeName}</h4>
                        <span className="text-[11px] text-zinc-400 font-mono">ID: {model.id}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 capitalize">
                        {model.status || "Completed"}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs">
                      <div>
                        <div className="text-zinc-500 text-[10px] uppercase font-semibold">GLB Asset Path</div>
                        <div className="font-mono text-amber-300 break-all">{model.modelUrl}</div>
                      </div>

                      {model.description && (
                        <div>
                          <div className="text-zinc-500 text-[10px] uppercase font-semibold">Description</div>
                          <p className="text-zinc-300 text-xs">{model.description}</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-zinc-800">
                    <div className="flex items-center gap-2">
                      <Link
                        to="/ar"
                        className="flex-1 py-1.5 rounded-lg text-xs font-medium bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 transition-colors flex items-center justify-center gap-1"
                      >
                        <Box size={13} /> View in AR
                      </Link>

                      <Link
                        to="/vr"
                        className="flex-1 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 transition-colors flex items-center justify-center gap-1"
                      >
                        <Compass size={13} /> View in VR
                      </Link>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openModelModal(model)}
                        className="flex-1 py-1.5 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-300 border border-zinc-700 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Edit size={13} /> Edit Asset
                      </button>

                      <button
                        onClick={() => handleDeleteModel(model.id, model.templeName)}
                        className="p-1.5 rounded-lg text-xs font-medium bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors cursor-pointer"
                        title="Delete Model"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: RESTORATION ARCHIVES */}
        {/* ========================================================================= */}
        {activeTab === "restoration" && (
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-white">Before & After Restoration Archives</h3>
                <p className="text-xs text-zinc-400">
                  Archival records comparing historical conditions with modern temple reconstruction and preservation.
                </p>
              </div>

              <Link
                to="/restoration"
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 transition-colors flex items-center gap-1.5"
              >
                <Eye size={14} /> Public Slider Page
              </Link>
            </div>

            <div className="space-y-4">
              {temples.map((temple) => (
                <div
                  key={temple.templeId || temple.id}
                  className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col md:flex-row gap-6 items-start justify-between"
                >
                  <div className="space-y-2 max-w-xl">
                    <div className="flex items-center gap-2">
                      <h4 className="font-display font-bold text-lg text-white">{temple.name}</h4>
                      <span className="text-xs text-zinc-500">({temple.location}, {temple.state})</span>
                    </div>

                    <p className="text-xs text-zinc-300 leading-relaxed">
                      {temple.restoration?.text || temple.description}
                    </p>

                    <div className="flex flex-wrap gap-2 pt-2">
                      {temple.restoration?.details?.map((detail, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-0.5 rounded-full text-[11px] bg-zinc-900 text-zinc-300 border border-zinc-700/80"
                        >
                          {detail}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* VISUAL BEFORE / AFTER MINI PREVIEWS */}
                  <div className="flex items-center gap-3">
                    <div className="text-center">
                      <div className="w-28 h-20 rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800">
                        <img
                          src={temple.restoration?.before || temple.image}
                          alt="Before"
                          className="w-full h-full object-cover"
                          onError={(e: any) => {
                            e.target.src = "/images/restoration/ram-after.png";
                          }}
                        />
                      </div>
                      <span className="text-[10px] text-zinc-500 mt-1 block">
                        {temple.restoration?.beforeYear} ({temple.restoration?.beforeLabel})
                      </span>
                    </div>

                    <ArrowRight size={16} className="text-primary shrink-0" />

                    <div className="text-center">
                      <div className="w-28 h-20 rounded-xl overflow-hidden bg-zinc-900 border border-amber-500/30">
                        <img
                          src={temple.restoration?.after || temple.image}
                          alt="After"
                          className="w-full h-full object-cover"
                          onError={(e: any) => {
                            e.target.src = "/images/restoration/ram-after.png";
                          }}
                        />
                      </div>
                      <span className="text-[10px] text-amber-400 mt-1 block">
                        {temple.restoration?.afterYear} ({temple.restoration?.afterLabel})
                      </span>
                    </div>

                    <button
                      onClick={() => openTempleModal(temple)}
                      className="ml-3 p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 transition-colors cursor-pointer"
                      title="Edit Restoration Specs"
                    >
                      <Edit size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: VOLUNTEER & ROLE APPLICATIONS */}
        {/* ========================================================================= */}
        {activeTab === "volunteers" && (
          <div className="space-y-6">
            <div className="p-4 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-white">Devotee Volunteer & Role Requests</h3>
                <p className="text-xs text-zinc-400">
                  Review devotee applications to become certified temple guides, photogrammetry volunteers, or researchers.
                </p>
              </div>

              <span className="text-xs text-amber-400 font-semibold px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30">
                {requests.length} Total Applications
              </span>
            </div>

            <div className="space-y-4">
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="p-5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-4 hover:border-zinc-700 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden flex items-center justify-center font-bold text-amber-400 border border-zinc-700 shrink-0">
                        {req.photoURL ? (
                          <img
                            src={req.photoURL}
                            alt={req.displayName || "Avatar"}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                              const parent = e.currentTarget.parentElement;
                              if (parent) parent.textContent = req.displayName?.charAt(0) || "V";
                            }}
                          />
                        ) : (
                          req.displayName?.charAt(0) || "V"
                        )}
                      </div>
                      <div>
                        <div className="font-semibold text-white text-sm">
                          {req.displayName || "Devotee"} ({req.email || req.userId})
                        </div>
                        <div className="text-xs text-zinc-500">
                          Requested Role:{" "}
                          <span className="text-amber-400 font-semibold uppercase">{req.role}</span> • Submitted:{" "}
                          {new Date(Number(req.createdAt)).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${
                          req.status === "approved"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                            : req.status === "rejected"
                            ? "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                            : "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                  </div>

                  {req.message && (
                    <div className="p-3.5 rounded-xl bg-zinc-900/80 border border-zinc-800 text-xs text-zinc-300 leading-relaxed italic">
                      "{req.message}"
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-800 text-xs">
                    <div className="text-zinc-500">User UID: {req.userId}</div>

                    <div className="flex items-center gap-2">
                      {req.status === "pending" && (
                        <>
                          <button
                            onClick={() => handleRequestStatus(req.id, "approved", req.role)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/40 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 size={14} /> Approve Application
                          </button>

                          <button
                            onClick={() => handleRequestStatus(req.id, "rejected")}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/40 transition-colors flex items-center gap-1 cursor-pointer"
                          >
                            <XCircle size={14} /> Reject
                          </button>
                        </>
                      )}

                      {req.status === "approved" && (
                        <button
                          onClick={() => {
                            setTaskRecipient(req);
                            setShowTaskModal(true);
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary/20 hover:bg-primary/30 text-primary border border-primary/40 transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <FileText size={14} /> Assign Heritage Task
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {requests.length === 0 && (
                <div className="p-12 text-center rounded-2xl bg-zinc-950/50 border border-zinc-800/60 text-zinc-400 text-sm">
                  No volunteer applications currently pending.
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / EDIT HERITAGE TEMPLE */}
      {/* ========================================================================= */}
      {showTempleModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowTempleModal(false);
          }}
        >
          <div className="w-full max-w-2xl bg-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <Compass className="text-primary" size={22} />
                <h3 className="text-lg font-bold text-white">
                  {editingTemple ? "Edit Heritage Temple" : "Add New Heritage Temple"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTempleModal(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTemple} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Temple Name *</label>
                  <input
                    type="text"
                    required
                    value={templeForm.name}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g. Mahakaleshwar Jyotirlinga"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Temple ID Slug</label>
                  <input
                    type="text"
                    value={templeForm.templeId}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, templeId: e.target.value }))}
                    placeholder="e.g. mahakaleshwar (leave empty for auto)"
                    disabled={!!editingTemple}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white disabled:opacity-50 focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={templeForm.state}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, state: e.target.value }))}
                    placeholder="e.g. Madhya Pradesh"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Location / City *</label>
                  <input
                    type="text"
                    required
                    value={templeForm.location}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g. Ujjain"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Geographical Region</label>
                  <select
                    value={templeForm.region}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, region: e.target.value as any }))}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="North">North India</option>
                    <option value="South">South India</option>
                    <option value="East">East India</option>
                    <option value="West">West India</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Architectural Style</label>
                  <input
                    type="text"
                    value={templeForm.architecturalStyle}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, architecturalStyle: e.target.value }))}
                    placeholder="e.g. Nagara, Dravidian, Maru-Gurjara"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Deity</label>
                  <input
                    type="text"
                    value={templeForm.deity}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, deity: e.target.value }))}
                    placeholder="e.g. Lord Shiva"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Era / Built Year</label>
                  <input
                    type="text"
                    value={templeForm.builtYear}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, builtYear: e.target.value }))}
                    placeholder="e.g. 11th Century"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* 3D MODEL SELECTION */}
              <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
                <label className="block text-amber-300 font-semibold">Associated 3D GLB Model Asset</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="text-[10px] text-zinc-400 block mb-1">Pick from verified local models:</span>
                    <select
                      onChange={(e) => setTempleForm((prev) => ({ ...prev, modelUrl: e.target.value }))}
                      value={templeForm.modelUrl}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-primary cursor-pointer font-mono"
                    >
                      <option value="/models/RamMandir.glb">/models/RamMandir.glb</option>
                      <option value="/models/BirlaMandir.glb">/models/BirlaMandir.glb</option>
                      <option value="/models/kedarnathtemple.glb">/models/kedarnathtemple.glb</option>
                      <option value="/models/meenakshi.glb">/models/meenakshi.glb</option>
                    </select>
                  </div>

                  <div>
                    <span className="text-[10px] text-zinc-400 block mb-1">Or custom file URL:</span>
                    <input
                      type="text"
                      value={templeForm.modelUrl}
                      onChange={(e) => setTempleForm((prev) => ({ ...prev, modelUrl: e.target.value }))}
                      placeholder="/models/YourTemple.glb"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-primary font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* IMAGE & DESCRIPTION */}
              <div className="space-y-3">
                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Thumbnail / Cover Image URL</label>
                  <input
                    type="text"
                    value={templeForm.image}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, image: e.target.value }))}
                    placeholder="/images/restoration/ram-after.png"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div>
                  <label className="block text-zinc-400 font-semibold mb-1">Historical Significance & Narrative</label>
                  <textarea
                    rows={3}
                    value={templeForm.description}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Detailed architectural history, sanctum sanctorum details..."
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary resize-none leading-relaxed"
                  />
                </div>
              </div>

              {/* RESTORATION ARCHIVE FIELDS */}
              <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 space-y-3">
                <h4 className="font-semibold text-sky-400 flex items-center gap-1.5">
                  <Layers size={14} /> Restoration Archive Specifications
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-zinc-400 text-[11px] mb-1">Before Restoration Year</label>
                    <input
                      type="text"
                      value={templeForm.restorationBeforeYear}
                      onChange={(e) => setTempleForm((prev) => ({ ...prev, restorationBeforeYear: e.target.value }))}
                      placeholder="1910"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-[11px] mb-1">Restored Condition Year</label>
                    <input
                      type="text"
                      value={templeForm.restorationAfterYear}
                      onChange={(e) => setTempleForm((prev) => ({ ...prev, restorationAfterYear: e.target.value }))}
                      placeholder="2024"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-[11px] mb-1">Before Image URL</label>
                    <input
                      type="text"
                      value={templeForm.restorationBefore}
                      onChange={(e) => setTempleForm((prev) => ({ ...prev, restorationBefore: e.target.value }))}
                      placeholder="/images/restoration/ram-before.png"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-400 text-[11px] mb-1">After Image URL</label>
                    <input
                      type="text"
                      value={templeForm.restorationAfter}
                      onChange={(e) => setTempleForm((prev) => ({ ...prev, restorationAfter: e.target.value }))}
                      placeholder="/images/restoration/ram-after.png"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-400 text-[11px] mb-1">Key Architectural Details (comma-separated)</label>
                  <input
                    type="text"
                    value={templeForm.restorationDetails}
                    onChange={(e) => setTempleForm((prev) => ({ ...prev, restorationDetails: e.target.value }))}
                    placeholder="Material: Pink Sandstone, Style: Nagara, Towers: 3 Shikharas"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-zinc-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowTempleModal(false)}
                  className="px-4 py-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shadow-orange-500/25 transition-all cursor-pointer"
                >
                  {editingTemple ? "Update Temple Record" : "Save Temple to Database"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD / EDIT 3D MODEL */}
      {/* ========================================================================= */}
      {showModelModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowModelModal(false);
          }}
        >
          <div className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <Box className="text-amber-400" size={22} />
                <h3 className="text-lg font-bold text-white">
                  {editingModel ? "Edit 3D Model Asset" : "Register New 3D GLB Model"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModelModal(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveModel} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Temple Name *</label>
                <input
                  type="text"
                  required
                  value={modelForm.templeName}
                  onChange={(e) => setModelForm((prev) => ({ ...prev, templeName: e.target.value }))}
                  placeholder="e.g. Kedarnath Temple"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Select Local .GLB File</label>
                <select
                  value={modelForm.modelUrl}
                  onChange={(e) => setModelForm((prev) => ({ ...prev, modelUrl: e.target.value }))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-primary cursor-pointer mb-2"
                >
                  <option value="/models/RamMandir.glb">/models/RamMandir.glb</option>
                  <option value="/models/BirlaMandir.glb">/models/BirlaMandir.glb</option>
                  <option value="/models/kedarnathtemple.glb">/models/kedarnathtemple.glb</option>
                  <option value="/models/meenakshi.glb">/models/meenakshi.glb</option>
                </select>

                <input
                  type="text"
                  required
                  value={modelForm.modelUrl}
                  onChange={(e) => setModelForm((prev) => ({ ...prev, modelUrl: e.target.value }))}
                  placeholder="Or enter custom URL (/models/...)"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Status</label>
                <select
                  value={modelForm.status}
                  onChange={(e) => setModelForm((prev) => ({ ...prev, status: e.target.value }))}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary cursor-pointer"
                >
                  <option value="completed">Completed (Ready for AR/VR)</option>
                  <option value="processing">Processing Optimization</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Model Description / Polycount</label>
                <textarea
                  rows={2}
                  value={modelForm.description}
                  onChange={(e) => setModelForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="e.g. Optimized Nagara superstructure, 48k polygons, 2k textures"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="pt-3 border-t border-zinc-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowModelModal(false)}
                  className="px-4 py-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl font-semibold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-md shadow-orange-500/25 transition-all cursor-pointer"
                >
                  {editingModel ? "Update Model" : "Save 3D Model"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: ASSIGN TASK TO VOLUNTEER */}
      {/* ========================================================================= */}
      {showTaskModal && taskRecipient && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowTaskModal(false);
          }}
        >
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <FileText className="text-primary" size={20} />
                <h3 className="font-bold text-white">Assign Task</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTaskModal(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-4 text-xs text-zinc-400">
              Assigning to:{" "}
              <span className="text-white font-semibold">{taskRecipient.displayName || taskRecipient.email}</span>
            </div>

            <form onSubmit={handleAssignTask} className="space-y-4 text-xs">
              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Audit Meenakshi South Gopuram 3D Mesh"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-zinc-400 font-semibold mb-1">Instructions / Description</label>
                <textarea
                  rows={3}
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Specific guidelines for the volunteer..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-3 py-2 rounded-xl text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl font-semibold bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
                >
                  Dispatch Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
