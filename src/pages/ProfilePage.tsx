import { apiFetch } from "@/lib/api";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { User, Trophy, MapPin, Award, CheckCircle, Clock, ShieldCheck, LogOut, Check, X, ShieldAlert } from "lucide-react";
import { onAuthStateChanged, type User as AuthUser } from "firebase/auth";
import { auth, firebaseSignOut } from "@/integrations/firebase/client";
import { subscribeToUserProfile, type UserProfile, updateApprovalStatus, assignTaskToUser } from "@/integrations/firebase/userProfile";
import { toast } from "sonner";

interface VolunteerReq {
  id: number;
  userId: string;
  role: string;
  message: string;
  status: string;
  displayName?: string;
  email?: string;
  createdAt: number;
}

const ProfilePage = () => {
  const [user, setUser] = useState<AuthUser | null>(auth.currentUser);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [adminRequests, setAdminRequests] = useState<VolunteerReq[]>([]);
  const [taskInput, setTaskInput] = useState({ targetUid: "", title: "", description: "" });
  const navigate = useNavigate();

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (u) {
        unsubProfile = subscribeToUserProfile(u.uid, (data) => {
          setProfile(data);
        });
      } else {
        setProfile(null);
      }
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubAuth();
    };
  }, []);

  // Fetch admin requests if user is admin
  useEffect(() => {
    if (profile?.role === "admin") {
      apiFetch("/api/roles/requests")
        .then((res) => res.json())
        .then((data) => setAdminRequests(data))
        .catch(() => {});
    }
  }, [profile?.role]);

  const handleSignOut = async () => {
    await firebaseSignOut();
    toast.success("Signed out successfully");
    navigate("/");
  };

  const handleApprove = async (targetUid: string, status: "approved" | "rejected") => {
    try {
      await updateApprovalStatus(targetUid, status);
      toast.success(`Request ${status}!`);
      // Refresh
      const res = await apiFetch("/api/roles/requests");
      const data = await res.json();
      setAdminRequests(data);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskInput.targetUid || !taskInput.title) {
      toast.error("Enter user ID and task title");
      return;
    }
    try {
      await assignTaskToUser(taskInput.targetUid, taskInput.title, taskInput.description);
      toast.success("Task assigned successfully!");
      setTaskInput({ targetUid: "", title: "", description: "" });
    } catch {
      toast.error("Failed to assign task");
    }
  };

  if (!user) {
    return (
      <div className="section-padding min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="glass rounded-3xl p-10 text-center max-w-md w-full border border-white/10 shadow-2xl">
          <div className="w-20 h-20 bg-orange-600/20 text-orange-500 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-orange-500/30">
            <User size={36} />
          </div>
          <h2 className="text-3xl font-display font-bold text-white mb-3">Devotee Profile</h2>
          <p className="text-zinc-400 mb-8 text-sm leading-relaxed">
            Sign in to track your exploration points, volunteer tasks, and digital heritage achievements.
          </p>
          <Link
            to="/signin?redirect=/profile"
            className="w-full inline-block py-3.5 rounded-2xl font-bold gradient-saffron text-white shadow-xl hover:brightness-110 active:scale-95 transition"
          >
            Sign In / Sign Up
          </Link>
        </motion.div>
      </div>
    );
  }

  const points = profile?.points ?? 100;
  const rank = points > 500 ? "Grand Heritage Guardian" : points > 250 ? "Senior Devotee" : "Pilgrim";

  return (
    <div className="section-padding min-h-screen bg-[#0a0a0a] text-slate-100 selection:bg-orange-500/30">
      <div className="container mx-auto max-w-4xl py-12">
        {/* HEADER / IDENTITY CARD */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-zinc-900/60 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-8 sm:p-12 mb-10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-orange-500 via-amber-400 to-emerald-500" />
          
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-orange-600 to-amber-500 p-1 shadow-xl shadow-orange-950/40">
                <img
                  src={profile?.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`}
                  alt="Avatar"
                  className="w-full h-full rounded-[1.35rem] object-cover bg-zinc-950"
                />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl font-black text-white">{profile?.displayName || user.displayName || "Devotee"}</h1>
                  <span className={`text-[10px] uppercase font-black px-3 py-1 rounded-full tracking-wider ${
                    profile?.role === "admin" ? "bg-red-500/20 text-red-400 border border-red-500/30" :
                    profile?.role === "volunteer" ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" :
                    "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                  }`}>
                    {profile?.role || "user"}
                  </span>
                </div>
                <p className="text-zinc-400 text-sm mt-1">{profile?.email || user.email}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-3 py-0.5 rounded-md border border-amber-500/20">
                    🎖️ {rank}
                  </span>
                  {profile?.approvalStatus === "pending" && (
                    <span className="text-xs font-bold text-yellow-400 bg-yellow-500/10 px-2.5 py-0.5 rounded-md border border-yellow-500/20 flex items-center gap-1">
                      <Clock size={12} /> Role Request Pending
                    </span>
                  )}
                  {profile?.approvalStatus === "approved" && (
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-md border border-emerald-500/20 flex items-center gap-1">
                      <CheckCircle size={12} /> Verified
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 hover:bg-red-500/20 hover:text-red-400 border border-white/10 text-zinc-300 font-bold text-sm transition-all"
            >
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        </motion.div>

        {/* METRICS GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-6 flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Trophy size={28} />
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Heritage Points</p>
              <p className="text-3xl font-black text-white">{points}</p>
            </div>
          </div>

          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-6 flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-orange-500/10 text-orange-500 border border-orange-500/20">
              <MapPin size={28} />
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">States Explored</p>
              <p className="text-3xl font-black text-white">{profile?.exploredStates?.length || 2}</p>
            </div>
          </div>

          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-6 flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <Award size={28} />
            </div>
            <div>
              <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Achievements</p>
              <p className="text-3xl font-black text-white">{profile?.achievements?.length || 1}</p>
            </div>
          </div>
        </div>

        {/* ASSIGNED TASKS */}
        <div className="bg-zinc-900/40 border border-white/10 rounded-[2.5rem] p-8 mb-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white flex items-center gap-3">
              <ShieldCheck className="text-orange-500" /> My Heritage Missions
            </h2>
            <Link to="/volunteer" className="text-xs font-bold text-orange-400 hover:underline">
              Apply for More Roles →
            </Link>
          </div>

          {(!profile?.tasks || profile.tasks.length === 0) ? (
            <div className="p-8 text-center bg-white/[0.02] rounded-2xl border border-white/5">
              <p className="text-zinc-400 text-sm">No tasks currently assigned.</p>
              <p className="text-xs text-zinc-500 mt-1">Volunteer or Tourist missions will appear here once approved by Admin.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {profile.tasks.map((task) => (
                <div key={task.id} className="p-5 rounded-2xl bg-white/5 border border-white/10 flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-bold text-white text-base">{task.title}</h3>
                    <p className="text-zinc-400 text-xs mt-1 leading-relaxed">{task.description}</p>
                  </div>
                  <span className="text-[10px] font-bold text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20 shrink-0">
                    In Progress
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ADMIN PANEL IF ADMIN */}
        {profile?.role === "admin" && (
          <div className="bg-zinc-900/40 border border-red-500/20 rounded-[2.5rem] p-8">
            <div className="flex items-center gap-3 mb-6">
              <ShieldAlert className="text-red-500" />
              <h2 className="text-2xl font-bold text-white">Admin Management Portal</h2>
            </div>

            {/* Pending Requests */}
            <div className="mb-8">
              <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4">Pending Volunteer & Tourist Applications</h3>
              {adminRequests.length === 0 ? (
                <p className="text-xs text-zinc-500">No applications pending.</p>
              ) : (
                <div className="space-y-3">
                  {adminRequests.map((req) => (
                    <div key={req.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-white text-sm">{req.displayName || req.userId} ({req.email || "No email"})</p>
                        <p className="text-xs text-orange-400">Requested: <span className="uppercase font-bold">{req.role}</span></p>
                        {req.message && <p className="text-xs text-zinc-400 mt-1 italic">"{req.message}"</p>}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApprove(req.userId, "approved")}
                          className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white"
                          title="Approve"
                        >
                          <Check size={16} />
                        </button>
                        <button
                          onClick={() => handleApprove(req.userId, "rejected")}
                          className="p-2 rounded-xl bg-red-600 hover:bg-red-500 text-white"
                          title="Reject"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assign Task */}
            <form onSubmit={handleAssignTask} className="p-6 bg-black/40 rounded-2xl border border-white/5 space-y-4">
              <h3 className="text-sm font-bold text-zinc-300">Assign New Mission to User</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Target User UID (e.g. usr_...)"
                  value={taskInput.targetUid}
                  onChange={(e) => setTaskInput({ ...taskInput, targetUid: e.target.value })}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-white outline-none focus:border-orange-500"
                />
                <input
                  type="text"
                  placeholder="Mission Title"
                  value={taskInput.title}
                  onChange={(e) => setTaskInput({ ...taskInput, title: e.target.value })}
                  className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-white outline-none focus:border-orange-500"
                />
              </div>
              <textarea
                placeholder="Mission Description"
                rows={2}
                value={taskInput.description}
                onChange={(e) => setTaskInput({ ...taskInput, description: e.target.value })}
                className="w-full px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-white outline-none focus:border-orange-500 resize-none"
              />
              <button
                type="submit"
                className="gradient-saffron text-white px-6 py-2 rounded-xl font-bold text-sm shadow-lg hover:brightness-110"
              >
                Assign Mission
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
