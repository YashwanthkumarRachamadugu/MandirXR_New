import { useState, useEffect } from "react";

interface Temple {
  id: string;
  name: string;
  model: string;
  description: string;
}

const temples: Temple[] = [
  {
    id: "ram-mandir",
    name: "Ram Mandir",
    model: "/models/RamMandir.glb",
    description: "The Ram Mandir is an iconic sacred monument located in Ayodhya, Uttar Pradesh, India. It is designed in the majestic Nagara style of Hindu temple architecture with sandstone spires and sacred sanctums.",
  },
  {
    id: "birla-mandir",
    name: "Birla Mandir",
    model: "/models/BirlaMandir.glb",
    description: "Built by the Birla family, this magnificent temple is constructed entirely of pure Rajasthani white marble on Naubath Pahad. It is dedicated to Lord Venkateswara and Goddess Lakshmi.",
  },
  {
    id: "kedarnath-temple",
    name: "Kedarnath Temple",
    model: "/models/kedarnathtemple.glb",
    description: "Kedarnath Temple is a sacred Jyotirlinga dedicated to Lord Shiva, located in the Garhwal Himalayas of Uttarakhand at an altitude of 3,583 meters.",
  },
  {
    id: "meenakshi-temple",
    name: "Meenakshi Temple",
    model: "/models/meenakshi.glb",
    description: "Meenakshi Sundareswarar Temple in Madurai, Tamil Nadu, is a historic Dravidian masterpiece featuring 14 monumental multi-colored Gopurams adorned with intricate mythological sculptures.",
  },
];

const VRPage = () => {
  const [selectedTemple, setSelectedTemple] = useState<Temple>(temples[0]);
  const [isVRActive, setIsVRActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsVRActive(false);
    };
  }, [selectedTemple]);

  const handleListen = () => {
    if (!selectedTemple || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(selectedTemple.description);
    utterance.lang = "en-IN";
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const handleStopNarration = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  return (
    <div className={`relative w-full h-screen bg-[#050505] text-white flex overflow-hidden font-sans ${isVRActive ? "" : "pt-16"}`}>
      
      {/* SIDEBAR */}
      <aside className={`z-20 w-full sm:w-1/3 p-5 sm:p-7 flex flex-col gap-4 overflow-y-auto transition-all duration-700 bg-black/50 backdrop-blur-xl border-r border-white/10 ${isVRActive ? '-translate-x-full opacity-0 pointer-events-none' : 'translate-x-0'}`}>
        <div>
          <h1 className="text-3xl sm:text-4xl font-black text-orange-500 tracking-tighter uppercase">Mandir<span className="text-white">VR</span></h1>
          <p className="text-xs text-zinc-400 mt-1 uppercase tracking-widest font-semibold">Virtual Reality Immersion</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {temples.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setSelectedTemple(t);
                handleStopNarration();
              }}
              className={`px-4 sm:px-6 py-2.5 rounded-2xl font-bold text-sm border transition-all ${selectedTemple.id === t.id ? "bg-orange-600 border-orange-500 text-white shadow-lg shadow-orange-900/30" : "bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10"}`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="flex-grow flex flex-col justify-between">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-orange-100 mb-3">{selectedTemple.name}</h2>
            <p className="text-zinc-400 text-sm italic mb-6 border-l-2 border-orange-500 pl-4 leading-relaxed">{selectedTemple.description}</p>
          </div>
          
          <div className="flex flex-col gap-3">
            {!isSpeaking ? (
              <button 
                onClick={handleListen}
                className="w-full py-3.5 rounded-2xl font-bold bg-orange-600 text-white hover:bg-orange-500 transition-all shadow-lg shadow-orange-900/20 active:scale-95"
              >
                🔊 Start Audio Guide
              </button>
            ) : (
              <button 
                onClick={handleStopNarration}
                className="w-full py-3.5 rounded-2xl font-bold bg-red-600 text-white hover:bg-red-500 transition-all animate-pulse"
              >
                ⏹ Stop Narration
              </button>
            )}

            <button
              onClick={() => setIsVRActive(true)}
              className="w-full py-4 rounded-2xl font-black bg-gradient-to-r from-orange-500 to-amber-500 text-black hover:brightness-110 transition-all shadow-xl shadow-orange-950/40 text-base"
            >
              🥽 ENTER 360° VR WORLD
            </button>
          </div>
        </div>
      </aside>

      {/* VIEWPORT */}
      <main className={`relative transition-all duration-700 ${isVRActive ? 'w-full h-full' : 'w-full sm:w-2/3 m-3 sm:m-6 rounded-[2.5rem] overflow-hidden border border-white/10 shadow-2xl'}`}>
        <div className="w-full h-full relative">
          <a-scene embedded={!isVRActive} vr-mode-ui="enabled: true">
            <a-assets>
              <img id="floor" src="https://cdn.aframe.io/a-painter/images/floor.jpg" crossOrigin="anonymous" />
            </a-assets>

            <a-entity id="rig" movement-controls="fly: false; speed: 0.2" position="0 0 5">
              <a-entity camera position="0 1.6 0" look-controls="pointerLockEnabled: true" wasd-controls={`enabled: ${isVRActive}`}>
                {isVRActive && <a-cursor color="#FFA500"></a-cursor>}
              </a-entity>
              <a-entity oculus-touch-controls="hand: left" laser-controls="hand: left"></a-entity>
              <a-entity oculus-touch-controls="hand: right" laser-controls="hand: right"></a-entity>
            </a-entity>

            <a-entity
              gltf-model={`url(${selectedTemple.model})`}
              position="0 0 -6"
              scale="1.2 1.2 1.2"
              animation={!isVRActive ? "property: rotation; to: 0 360 0; loop: true; dur: 45000; easing: linear" : ""}
            ></a-entity>

            <a-sky color="#030303"></a-sky>
            <a-plane src="#floor" rotation="-90 0 0" width="100" height="100" opacity="0.3"></a-plane>
            <a-light type="ambient" intensity="0.8"></a-light>
            <a-light type="directional" position="2 5 3" intensity="1.2"></a-light>
          </a-scene>

          {!isVRActive && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 cursor-pointer backdrop-blur-[2px] transition-all hover:bg-black/30"
              onClick={() => setIsVRActive(true)}
            >
              <button className="bg-orange-600 hover:bg-orange-500 text-white font-black px-10 py-4 rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all text-lg flex items-center gap-3">
                🥽 CLICK TO IMMERSE IN VR
              </button>
              <p className="text-zinc-300 text-xs mt-3 font-semibold uppercase tracking-wider bg-black/60 px-4 py-1.5 rounded-full">
                Use WASD to move • Mouse to look around • WebXR Supported
              </p>
            </div>
          )}
          
          {isVRActive && (
            <button
              onClick={() => setIsVRActive(false)}
              className="absolute top-6 right-6 z-30 bg-black/70 hover:bg-red-600 text-white px-6 py-2.5 rounded-full font-bold transition-all border border-white/20 backdrop-blur-md shadow-2xl"
            >
              ✕ EXIT VR VIEW
            </button>
          )}
        </div>
      </main>
    </div>
  );
};

export default VRPage;
