import { useEffect, useState } from "react";

interface Props {
  modelPath: string;
  templeName: string;
  description: string;
}

const MandirAR = ({ modelPath, templeName, description }: Props) => {
  const [showInfo, setShowInfo] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedLang, setSelectedLang] = useState("en-IN");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Load available voices
  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = speechSynthesis.getVoices();
      setVoices(availableVoices);
    };

    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      speechSynthesis.cancel();
    };
  }, []);

  const handleListen = () => {
    speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(description);
    utterance.lang = selectedLang;

    // Match correct voice
    const matchedVoice = voices.find((v) => v.lang === selectedLang);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }

    utterance.onend = () => setIsSpeaking(false);
    setIsSpeaking(true);
    speechSynthesis.speak(utterance);
  };

  const handleStop = () => {
    speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  return (
    <div className="relative w-full h-full min-h-[400px]">
      {/* AR Scene with single Hiro marker tracking */}
      <a-scene embedded arjs="sourceType: webcam; debugUIEnabled: false;">
        <a-marker preset="hiro">
          <a-entity
            gltf-model={`url(${modelPath})`}
            scale="0.5 0.5 0.5"
            position="0 0 0"
          ></a-entity>
        </a-marker>
        <a-entity camera></a-entity>
      </a-scene>

      {/* Controls */}
      <div className="absolute bottom-4 left-0 right-0 flex flex-wrap justify-center gap-3 z-30">
        <button
          onClick={() => setShowInfo(!showInfo)}
          className="bg-orange-600 hover:bg-orange-500 text-white px-4 py-2 rounded-xl font-bold shadow-lg transition"
        >
          ℹ Info
        </button>

        {showInfo && (
          <>
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="px-3 py-2 rounded-xl bg-zinc-900 text-white border border-white/20 font-medium"
            >
              <option value="en-IN">English</option>
              <option value="hi-IN">Hindi</option>
              <option value="te-IN">Telugu</option>
              <option value="ta-IN">Tamil</option>
            </select>

            {!isSpeaking ? (
              <button
                onClick={handleListen}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl font-bold shadow-lg transition"
              >
                🎙️ Listen
              </button>
            ) : (
              <button
                onClick={handleStop}
                className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-xl font-bold shadow-lg transition"
              >
                ⏹ Stop
              </button>
            )}
          </>
        )}
      </div>

      {/* Info Panel */}
      {showInfo && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-11/12 max-w-md bg-black/80 backdrop-blur-md text-white p-5 rounded-2xl border border-white/10 z-30 shadow-2xl">
          <h2 className="text-lg font-bold text-orange-400 mb-2">{templeName}</h2>
          <p className="text-xs text-zinc-300 leading-relaxed max-h-40 overflow-y-auto">{description}</p>
        </div>
      )}
    </div>
  );
};

export default MandirAR;
