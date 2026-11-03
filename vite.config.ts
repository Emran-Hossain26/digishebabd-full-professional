import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Port 5199 avoids colliding with other local projects on 5173+
    port: 5199,
    strictPort: true,
    host: "127.0.0.1",
    // Local friendly domain: http://digitalshebabd.local:5199 (hosts-file entry)
    allowedHosts: ["digitalshebabd.local"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
  build: {
    chunkSizeWarningLimit: 900,
  },
});
