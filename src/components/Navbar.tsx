import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, ShieldCheck } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/integrations/firebase/client";
import { subscribeToUserProfile } from "@/integrations/firebase/userProfile";
import { FirebaseAuthExample } from "./FirebaseAuthExample";

const navItems = [
  { label: "Home", path: "/" },
  { label: "Map", path: "/map" },
  { label: "AR Experience", path: "/ar" },
  { label: "VR Experience", path: "/vr" },
  { label: "Restoration", path: "/restoration" }, // Main Restoration Gallery
  { label: "Festivals", path: "/festivals" },
  { label: "Quiz", path: "/quiz" },
  { label: "Marketplace", path: "/marketplace" },
  { label: "Blog", path: "/blog" },
  { label: "Volunteer", path: "/volunteer" },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const location = useLocation();

  // ✅ Detect scroll
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // ✅ Check admin status
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (user) {
        unsubProfile = subscribeToUserProfile(user.uid, (p) => {
          setIsAdmin(p?.role === "admin");
        });
      } else {
        setIsAdmin(false);
      }
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubAuth();
    };
  }, []);

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-background/80 backdrop-blur-md shadow-md border-b border-border/50"
          : "bg-transparent"
      }`}
    >
      <div className="w-full max-w-[1440px] mx-auto flex items-center justify-between h-16 px-3 xl:px-5 gap-2">
        <Link to="/" className="flex items-center gap-2 shrink-0 whitespace-nowrap">
          <span className="text-xl xl:text-2xl font-display font-bold text-gradient-saffron">
            MandirXR
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden lg:flex items-center gap-0.5 whitespace-nowrap">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-2 xl:px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
                location.pathname === item.path
                  ? "text-primary bg-primary/10"
                  : scrolled 
                    ? "text-foreground hover:bg-muted/50" 
                    : "text-white hover:text-foreground hover:bg-muted/50"
              }`}
            >
              {item.label}
            </Link>
          ))}

          {isAdmin && (
            <Link
              to="/admin"
              className={`ml-1 px-2 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 border whitespace-nowrap shrink-0 transition-all ${
                location.pathname === "/admin"
                  ? "bg-amber-500/20 text-amber-400 border-amber-500/50 shadow-sm shadow-amber-500/20"
                  : "text-amber-400/90 border-amber-500/30 hover:bg-amber-500/10 hover:text-amber-300"
              }`}
              title="Sacred Heritage Administrator Console"
            >
              <ShieldCheck size={14} className="text-amber-400" />
              <span>Admin Panel</span>
            </Link>
          )}

          <div className="ml-2 shrink-0">
            <FirebaseAuthExample />
          </div>
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`lg:hidden p-2 transition-colors ${
            scrolled ? "text-foreground" : "text-white"
          }`}
          aria-label="Toggle menu"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-background/90 backdrop-blur-md border-t border-border/50 overflow-hidden"
          >
            <div className="px-4 py-3 space-y-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`block px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    location.pathname === item.path
                      ? "text-primary bg-primary/10"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  }`}
                >
                  {item.label}
                </Link>
              ))}

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-semibold transition-colors mt-2 ${
                    location.pathname === "/admin"
                      ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                      : "text-amber-400 border border-amber-500/20 hover:bg-amber-500/10"
                  }`}
                >
                  <ShieldCheck size={16} /> Admin Panel
                </Link>
              )}

              <div className="pt-3">
                <FirebaseAuthExample />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;