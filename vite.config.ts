import { copyFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  // Relative URLs work both at the domain root and under /PriyanshuDandapath/ on GitHub Pages.
  base: "./",
  build: { chunkSizeWarningLimit: 800 },
  plugins: [
    {
      // GitHub Pages serves 404.html for unknown paths, so old /myworks links still open the site.
      name: "github-pages-404",
      apply: "build",
      closeBundle: () => copyFileSync("dist/index.html", "dist/404.html"),
    },
  ],
});
