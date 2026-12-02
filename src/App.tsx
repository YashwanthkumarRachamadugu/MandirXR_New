import { lazy, Suspense, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import ScrollToTop from "./components/ScrollToTop";
import Layout from "./components/Layout";
import ChatWidget from "./components/ChatWidget";
import IntroAnimation from "./components/IntroAnimation";

// Pages
const FestivalDetailPage = lazy(() => import("./pages/FestivalDetailPage"));
const Index = lazy(() => import("./pages/Index"));
const MapPage = lazy(() => import("./pages/MapPage"));
const ARPage = lazy(() => import("./pages/ARPage"));
const VRPage = lazy(() => import("./pages/VRPage"));
const FestivalsPage = lazy(() => import("./pages/FestivalsPage"));
const QuizPage = lazy(() => import("./pages/QuizPage"));
const MarketplacePage = lazy(() => import("./pages/MarketplacePage"));
const BlogPage = lazy(() => import("./pages/BlogPage"));
const VolunteerPage = lazy(() => import("./pages/VolunteerPage"));
const SignInPage = lazy(() => import("./pages/SignInPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const CartPage = lazy(() => import("./pages/cartpage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const RestorationPage = lazy(() => import("./pages/RestorationPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));

const queryClient = new QueryClient();

const App = () => {
  const [showIntro, setShowIntro] = useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const seen = sessionStorage.getItem("mandir_intro_seen");
      if (seen) return false;
      return window.location.pathname === "/" || window.location.pathname === "";
    } catch {
      return false;
    }
  });

  const handleFinishIntro = () => {
    setShowIntro(false);
    try {
      sessionStorage.setItem("mandir_intro_seen", "true");
    } catch { /* Intro preference is optional. */ }
  };

  return (
    <>
      {/* 🔥 Intro Animation Overlay */}
      {showIntro && <IntroAnimation onFinish={handleFinishIntro} />}

      {/* 🌐 Main App */}
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />

          <BrowserRouter>
            <ScrollToTop />
            <Layout>
              <Suspense fallback={<div role="status" className="p-12 text-center">Loading page…</div>}>
              <Routes>
                  {/* MAIN */}
                  <Route path="/" element={<Index />} />
                  <Route path="/map" element={<MapPage />} />
                  <Route path="/profile" element={<ProfilePage />} />

                  {/* CULTURE */}
                  <Route path="/festivals" element={<FestivalsPage />} />
                  <Route path="/festival/:name" element={<FestivalDetailPage />} />

                  {/* XR */}
                  <Route path="/ar" element={<ARPage />} />
                  <Route path="/ar/:id" element={<ARPage />} />
                  <Route path="/vr" element={<VRPage />} />

                  {/* RESTORATION */}
                  <Route path="/restoration" element={<RestorationPage />} />
                  <Route path="/restoration/:id" element={<RestorationPage />} />

                  {/* COMMUNITY */}
                  <Route path="/quiz" element={<QuizPage />} />
                  <Route path="/blog" element={<BlogPage />} />
                  <Route path="/volunteer" element={<VolunteerPage />} />

                  {/* SHOP */}
                  <Route path="/marketplace" element={<MarketplacePage />} />
                  <Route path="/cart" element={<CartPage />} />

                  {/* AUTH & ADMIN */}
                  <Route path="/signin" element={<SignInPage />} />
                  <Route path="/admin" element={<AdminPage />} />

                  {/* NOT FOUND */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              </Layout>

              <ChatWidget />
            </BrowserRouter>
          </TooltipProvider>
        </QueryClientProvider>
    </>
  );
};

export default App;