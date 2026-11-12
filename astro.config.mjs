// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  // Production domain; tko.ventures redirects here. Canonical and Open Graph URLs use it.
  site: "https://www.tko.ventures",
  trailingSlash: "ignore",
  build: { format: "directory" },
});
