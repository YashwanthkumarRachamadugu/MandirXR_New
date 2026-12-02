import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: true,
    port: 8080,
    allowedHosts: ["idealistic-commutatively-adan.ngrok-free.dev"],
    hmr: {
      overlay: false,
    },
    watch: {
      ignored: ["**/.manual-build/**", "**/Deliverables/**", "**/*.tmp", "**/*.docx", "**/*.pptx"],
    },
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
      "/generate-info": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "firebase/app": path.resolve(__dirname, "./src/lib/mockApp.ts"),
      "firebase/analytics": path.resolve(__dirname, "./src/lib/mockApp.ts"),
      "firebase/auth": path.resolve(__dirname, "./src/lib/mockAuth.ts"),
      "firebase/firestore": path.resolve(__dirname, "./src/lib/mockFirestore.ts"),
    },
  },
}));
