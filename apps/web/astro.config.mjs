// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://formedparents.org",
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
    // Keep every stylesheet external so the Content-Security-Policy can
    // forbid inline styles and scripts.
    inlineStylesheets: "never",
  },
  devToolbar: { enabled: false },
});
