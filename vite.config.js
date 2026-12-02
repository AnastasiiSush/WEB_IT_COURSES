import { defineConfig } from "vite";
import { ViteEjsPlugin } from "vite-plugin-ejs";
import { resolve } from "path";

export default defineConfig({
  server: { 
    port: 5173, 
    open: true 
  },
  preview: { 
    port: 4173 
  },
  root: "src",
  base: "./",
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "src/index.html"),
        courses: resolve(__dirname, "src/courses.html"),
        details: resolve(__dirname, "src/details.html"),
        enrollment: resolve(__dirname, "src/enrollment.html"),
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: 'modern-compiler',
      },
    },
  },
  plugins: [
    // EJS is used only for shared partials (header/footer).
    // Course data is loaded at runtime from json-server (LR4).
    ViteEjsPlugin()
  ]
});