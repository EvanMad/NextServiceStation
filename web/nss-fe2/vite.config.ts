import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    https: true
  },
  define: {
    // Directly reference the environment variable from process.env
    "process.env.VITE_API_HOST": JSON.stringify(process.env.VITE_API_HOST),
  },
  optimizeDeps: {
    exclude: ["lucide-react"],
  },
});
