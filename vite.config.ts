import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Local dev only: serves /api/demo from api/_demos without the sign-in check (production uses api/demo.js).
const devDemoApi = {
  name: "dev-demo-api",
  configureServer(server: { middlewares: { use: (path: string, fn: (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }) => void) => void } }) {
    server.middlewares.use("/api/demo", async (req, res) => {
      const { loadDemo } = await import("./api/_demo-html.js");
      const html = loadDemo(new URL(req.url ?? "", "http://x").searchParams.get("f") ?? "", "local-dev");
      res.statusCode = html ? 200 : 404;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(html ?? "Demo not found");
    });
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), devDemoApi],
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
