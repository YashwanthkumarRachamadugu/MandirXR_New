import React, { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls, useGLTF, Center, Html, useProgress } from "@react-three/drei";

interface Hotspot {
  position: string;
  label: string;
  info: string;
}

interface Props {
  modelPath: string;
  templeName?: string;
  description?: string;
  hotspots?: Hotspot[];
}

function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="flex flex-col items-center justify-center p-4 bg-black/80 text-white rounded-2xl backdrop-blur-md border border-white/10 shadow-2xl min-w-[180px]">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs font-bold tracking-wider text-orange-400 uppercase">Loading 3D Model</span>
        <span className="text-sm font-extrabold text-white mt-1">{Math.round(progress)}%</span>
      </div>
    </Html>
  );
}

function ModelViewer({ modelPath }: { modelPath: string }) {
  const { scene } = useGLTF(modelPath);
  return (
    <Center top>
      <primitive object={scene} scale={1} />
    </Center>
  );
}

// Fallback Geometry in case model file has issues
function FallbackTemple() {
  return (
    <Center top>
      <group>
        {/* Base Platform */}
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[4, 0.5, 4]} />
          <meshStandardMaterial color="#d4a373" roughness={0.7} />
        </mesh>
        {/* Sanctum */}
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[2.5, 2, 2.5]} />
          <meshStandardMaterial color="#c58940" roughness={0.6} />
        </mesh>
        {/* Shikhara (Spire) */}
        <mesh position={[0, 3.5, 0]}>
          <coneGeometry args={[1.5, 2.5, 8]} />
          <meshStandardMaterial color="#e59866" metalness={0.2} roughness={0.5} />
        </mesh>
        {/* Kalasha (Crown) */}
        <mesh position={[0, 4.9, 0]}>
          <sphereGeometry args={[0.3, 16, 16]} />
          <meshStandardMaterial color="#f4d03f" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    </Center>
  );
}

class ModelErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: any) {
    console.warn("3D Model failed to load, displaying architectural placeholder:", error);
  }
  render() {
    if (this.state.hasError) {
      return <FallbackTemple />;
    }
    return this.props.children;
  }
}

export default function MandirViewer({ modelPath, templeName, description }: Props) {
  return (
    <div className="h-full w-full flex flex-col relative select-none">
      {templeName || description ? (
        <div className="absolute top-4 left-4 right-4 z-10 w-fit p-3 bg-black/60 backdrop-blur-md rounded-2xl border border-white/10 text-white max-w-sm">
          {templeName && <div className="font-bold text-base text-orange-400">{templeName}</div>}
          {description && <div className="text-xs mt-1 text-zinc-300 line-clamp-2 leading-relaxed">{description}</div>}
        </div>
      ) : null}

      <div className="flex-1 w-full h-full min-h-0">
        <Canvas fallback={<p role="status" className="p-4">3D preview requires WebGL.</p>} frameloop="demand" dpr={[1, 1.5]} camera={{ position: [6, 6, 6], fov: 45 }}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[10, 20, 10]} intensity={1.5} />
          <directionalLight position={[-10, 10, -10]} intensity={0.5} />

          <ModelErrorBoundary key={modelPath}>
            <Suspense fallback={<Loader />}>
              <ModelViewer modelPath={modelPath} />
            </Suspense>
          </ModelErrorBoundary>

          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.05}
            minDistance={2}
            maxDistance={25}
            maxPolarAngle={Math.PI / 2 + 0.05}
          />
        </Canvas>
      </div>

      <div className="absolute bottom-3 right-4 max-w-[calc(100%-2rem)] z-10 text-[10px] uppercase font-bold text-zinc-400 tracking-widest bg-black/40 px-3 py-1.5 rounded-full backdrop-blur-sm pointer-events-none">
        🖱️ Rotate: Drag • Zoom: Scroll • Pan: Right Click
      </div>
    </div>
  );
}
