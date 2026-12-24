import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Cloudflare Pages sets CF_PAGES. Fail that build rather than publish a site that calls the wrong API.
if (process.env.CF_PAGES && !/^https:\/\/[^/]+\/?$/.test(process.env.VITE_API_URL || "")) {
  throw new Error("Set VITE_API_URL to the API origin, e.g. https://api.emblicplus.com (no /api suffix)");
}

// In development the API is proxied, so the browser sees ONE origin (cookies just work, no CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000",
      "/uploads": "http://localhost:5000"
    }
  }
});
