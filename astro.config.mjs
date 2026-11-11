// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  // Set to the production domain once DNS points at Vercel.
  site: "https://tko-ventures.vercel.app",
  trailingSlash: "ignore",
  build: { format: "directory" },
});
