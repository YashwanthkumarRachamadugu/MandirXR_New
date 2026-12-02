import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Smartphone, Lock, Info, Volume2, Square, QrCode, Sparkles } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "@/integrations/firebase/client";
import { QRCodeCanvas } from "qrcode.react";

import MandirViewer from "@/components/viewer/MandirViewer";

const temples = [
  {
    id: "ram-mandir",
    name: "Ram Mandir",
    model: "/models/RamMandir.glb",
    description: `The Ram Janmabhoomi Mandir in Ayodhya stands as one of the most culturally significant and architecturally grand spiritual monuments in modern India, representing a culmination of centuries of devotion, historical complexity, and a deep-seated desire for the restoration of a sacred heritage. Situated on the banks of the holy Sarayu River, the temple is dedicated to Bhagwan Shri Ram, the seventh avatar of Lord Vishnu, at the site traditionally believed to be his birthplace (Janmabhoomi). The temple’s architectural style is a magnificent rendition of the traditional Nagara school of North Indian temple architecture, characterized by its towering spires (Shikharas), intricate carvings, and the absence of iron or steel in its primary structure to ensure a lifespan exceeding a thousand years. Designed by the renowned Sompura family of architects, the temple complex spans 70 acres, with the main structure measuring 380 feet in length, 250 feet in width, and 161 feet in height. The mandir is supported by 392 pillars and features 44 doors, many of which are adorned with gold plating, symbolizing the regal and divine nature of the "Ram Rajya" or the ideal kingdom that Rama exemplified.

The construction of the Ram Mandir is a feat of both ancient wisdom and modern engineering, utilizing high-quality Bansi Paharpur pink sandstone from Rajasthan, which is renowned for its durability and aesthetic beauty. The foundation was engineered with a 14-meter thick layer of roller-compacted concrete, designed to look like artificial rock, providing a stable base capable of withstanding seismic activity. Inside the Garbhagriha (sanctum sanctorum), the idol of Ram Lalla Virajman—the infant form of Lord Rama—is carved from a 2.5-billion-year-old black granite stone known as Shaligram or Krishna Shila, chosen for its sacred properties and longevity. The idol, sculpted by Mysore-based artist Arun Yogiraj, depicts the five-year-old deity with a serene and divine expression, holding a golden bow and arrow, surrounded by carvings of the ten avatars of Vishnu and other celestial beings. A unique astronomical feature of the temple is the "Surya Tilak" mechanism, designed by scientists to use mirrors and lenses to direct a beam of sunlight onto the forehead of the Ram Lalla idol every year on the day of Ram Navami at exactly noon.`,
  },
  {
    id: "birla-mandir",
    name: "Birla Mandir",
    model: "/models/BirlaMandir.glb",
    description: `The Birla Mandir refers to a series of magnificent Hindu temples built by the industrialist Birla family across various cities in India, including Delhi, Jaipur, Hyderabad, Kolkata, and Bhopal. These temples are renowned for their stunning architectural fusion, predominantly utilizing white marble or sandstone to create structures that blend traditional Nagara and Dravidian styles with modern engineering. Each Birla Mandir is typically dedicated to Lord Vishnu and Goddess Lakshmi (Lakshmi Narayan), symbolizing prosperity and preservation. One of the most iconic is the Laxmi Narayan Temple in Delhi, inaugurated by Mahatma Gandhi in 1939 on the condition that people of all castes be allowed entry, marking a significant moment in India’s social reform. Similarly, the Birla Mandir in Hyderabad, perched atop the Naubath Pahad hill, is a breathtaking sight carved entirely from 2,000 tons of pure white Rajasthani marble, offering a panoramic view of the city and Hussain Sagar Lake.

The architecture of these temples is designed to be inclusive and meditative, often featuring beautifully landscaped gardens, intricate carvings of mythological scenes, and inscriptions of philosophical quotes from the Bhagavad Gita and the Upanishads. Unlike many ancient temples that are tucked away in narrow alleys, Birla Mandirs are usually situated in prominent, open locations with vast courtyards, making them accessible hubs for both spiritual seekers and tourists.`,
  },
  {
    id: "kedarnath-temple",
    name: "Kedarnath Temple",
    model: "/models/kedarnathtemple.glb",
    description: `Kedarnath Temple is a sacred Hindu temple dedicated to Lord Shiva, located in the Garhwal Himalayan range near the Mandakini River in Uttarakhand. It is one of the twelve Jyotirlingas and the most prominent of the Panch Kedar temples. Standing at an altitude of 3,583 meters above sea level, the temple is believed to have been originally established by the Pandavas and revived by Adi Shankaracharya in the 8th century. Constructed from massive, interlocking grey granite slabs, it is renowned for its enduring strength, having survived extreme Himalayan weather and catastrophic flash floods.`,
  },
  {
    id: "meenakshi-temple",
    name: "Meenakshi Temple",
    model: "/models/meenakshi.glb",
    description: `Meenakshi Sundareswarar Temple is a historic Hindu temple located on the southern bank of the Vaigai River in Madurai, Tamil Nadu. Dedicated to Goddess Meenakshi (a form of Parvati) and her consort Sundareswarar (Lord Shiva), this temple complex is a crowning jewel of Dravidian architecture. It features 14 majestic gateway towers (Gopurams), including the multi-storeyed southern tower soaring over 51 meters high, adorned with thousands of vibrant polychrome stucco figures depicting deities, mythical beasts, and celestial lore.`,
  },
];

const ARPage = () => {
  const { id } = useParams();
  const [user, setUser] = useState<User | null>(null);
  const [selectedTemple, setSelectedTemple] = useState<any>(temples[0]);
  const [showInfo, setShowInfo] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => setUser(u));
  }, []);

  useEffect(() => {
    if (id) {
      const match = temples.find((t) => t.id === id);
      if (match) setSelectedTemple(match);
      else setSelectedTemple(temples[0]);
    } else {
      setSelectedTemple(temples[0]);
    }
  }, [id]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleListen = () => {
    if (!selectedTemple || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(selectedTemple.description);
    utterance.lang = "en-IN";
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleStop = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const isLoggedIn = !!user;
  const isMobile = typeof navigator !== "undefined" && /iPhone|iPad|Android/i.test(navigator.userAgent);

  const openAR = (model: string) => {
    const url = `intent://arvr.google.com/scene-viewer/1.0?file=${window.location.origin}${model}&mode=ar_only#Intent;scheme=https;package=com.google.ar.core;end;`;
    window.location.href = url;
  };

  const currentOrigin = typeof window !== "undefined" ? window.location.origin : "http://localhost:8080";

  return (
    <div className="section-padding min-h-screen flex items-center justify-center bg-black selection:bg-orange-500/30">
      {/* Background Ambient Glows */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-orange-900/20 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-amber-900/20 blur-[120px] rounded-full" />
      </div>

      <div className="container mx-auto max-w-4xl py-12 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-zinc-900/50 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-4 sm:p-12 shadow-2xl"
        >
          {/* HEADER SECTION */}
          <div className="text-center mb-10">
            <motion.div 
              whileHover={{ rotate: 10, scale: 1.1 }}
              className="w-20 h-20 rounded-2xl bg-gradient-to-br from-orange-600 to-amber-500 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-orange-900/40"
            >
              <Smartphone size={40} className="text-white" />
            </motion.div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2">
              Mandir<span className="text-orange-500">XR</span>
            </h1>
            <p className="text-zinc-400 font-medium flex items-center justify-center gap-2">
              <Sparkles size={16} className="text-amber-500" />
              Sacred AR & 3D Heritage Experience
            </p>
          </div>

          {!isLoggedIn ? (
            <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-center">
              <div className="bg-zinc-800 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 border border-white/5">
                <Lock size={20} className="text-orange-500" />
              </div>
              <p className="text-zinc-300 mb-6 font-medium">Please sign in to access the AR models</p>
              <Link
                to="/signin?redirect=/ar"
                className="inline-block bg-orange-600 text-white px-10 py-3 rounded-xl font-bold shadow-lg shadow-orange-900/20 hover:bg-orange-500 transition-all active:scale-95"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <div className="space-y-10">
              {/* TEMPLE SELECTION */}
              <div className="flex gap-3 mb-8 flex-wrap justify-center">
                {temples.map((temple) => (
                  <button
                    key={temple.id}
                    onClick={() => {
                      setSelectedTemple(temple);
                      setShowInfo(false);
                      handleStop();
                    }}
                    aria-pressed={selectedTemple?.id === temple.id}
                    className={`max-w-full px-4 sm:px-6 py-2.5 rounded-full font-bold transition-all duration-300 border ${
                      selectedTemple?.id === temple.id
                        ? "bg-orange-600 text-white border-orange-500 shadow-lg shadow-orange-900/20"
                        : "bg-white/5 text-zinc-300 border-white/10 hover:bg-white/10"
                    }`}
                  >
                    {temple.name}
                  </button>
                ))}
              </div>

              {/* VIEW SECTION */}
              <AnimatePresence>
                {selectedTemple && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="space-y-8"
                  >
                    <div className="aspect-video bg-zinc-950 rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex items-center justify-center relative min-h-[280px] sm:min-h-[350px]">
                      {isMobile ? (
                        <div className="flex flex-col items-center gap-6 p-8 text-center">
                          <div className="space-y-2">
                            <h3 className="text-xl font-bold text-white">Augmented Reality</h3>
                            <p className="text-sm text-zinc-400 max-w-[260px]">
                              Place the sacred {selectedTemple.name} in your physical room or space.
                            </p>
                          </div>
                          <button
                            onClick={() => openAR(selectedTemple.model)}
                            className="bg-gradient-to-r from-orange-600 to-amber-600 text-white px-4 sm:px-10 py-4 rounded-2xl text-lg font-extrabold shadow-xl hover:brightness-110 active:scale-95 transition-all flex items-center gap-3"
                          >
                            <Smartphone size={24} />
                            View in My Room
                          </button>
                        </div>
                      ) : (
                        <MandirViewer modelPath={selectedTemple.model} templeName={selectedTemple.name} />
                      )}
                    </div>

                    {/* DESKTOP CONTROLS */}
                    <div className="flex flex-wrap justify-center items-center gap-4">
                      <button
                        onClick={() => setShowInfo(!showInfo)}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${
                          showInfo ? "bg-white text-black" : "bg-orange-600 text-white hover:bg-orange-500"
                        }`}
                      >
                        <Info size={20} />
                        {showInfo ? "Hide Details" : "Sacred History"}
                      </button>

                      {showInfo && (
                        <div className="flex gap-2">
                          <button
                            onClick={handleListen}
                            disabled={isSpeaking}
                            className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-500 disabled:opacity-50 transition-all shadow-lg shadow-emerald-900/20"
                          >
                            <Volume2 size={20} className={isSpeaking ? "animate-pulse" : ""} />
                            Listen
                          </button>
                          {isSpeaking && (
                            <button
                              onClick={handleStop}
                              className="bg-red-600 text-white p-3 rounded-xl hover:bg-red-500 transition-all"
                            >
                              <Square size={20} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* INFO PANEL */}
                    <AnimatePresence>
                      {showInfo && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="bg-white/5 rounded-[2rem] border border-white/10 overflow-hidden"
                        >
                          <div className="p-4 sm:p-10">
                            <h2 className="text-2xl font-bold mb-4 text-orange-400">
                              {selectedTemple.name}
                            </h2>
                            <div className="space-y-4 text-zinc-300 leading-relaxed max-h-[350px] overflow-y-auto pr-4 custom-scrollbar">
                              <p className="whitespace-pre-line text-sm sm:text-base opacity-90">
                                {selectedTemple.description}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* QR SCAN SECTION */}
                    <div className="flex flex-col items-center pt-8 border-t border-white/5">
                      <div className="p-4 bg-white rounded-3xl shadow-lg shadow-orange-950/20 mb-4">
                        <QRCodeCanvas
                          value={`${currentOrigin}/ar/${selectedTemple.id}`}
                          size={130}
                          level="H"
                        />
                      </div>
                      <div className="flex items-center justify-center gap-2 text-center text-zinc-400">
                        <QrCode size={14} className="text-orange-500" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300">
                          Scan with Mobile to Experience AR in Space
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.02);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 165, 0, 0.3);
        }
      `}</style>
    </div>
  );
};

export default ARPage;
