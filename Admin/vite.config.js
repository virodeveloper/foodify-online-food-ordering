import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // The admin panel is served from /admin/ next to the customer site.
  base: "/admin/",
  server: {
    port: 5174,
    proxy: {
      "/api": process.env.VITE_DEV_API || "http://localhost:4000",
    },
  },
});
