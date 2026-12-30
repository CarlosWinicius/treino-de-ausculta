import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { vendaVite } from "./venda.vite.ts";

export default defineConfig({
  // Caminhos relativos: funciona em usuario.github.io/projeto/ e em domínio próprio.
  base: "./",
  plugins: [
    vendaVite(),
    react(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: { globPatterns: ["**/*.{js,css,html,svg,png,woff2,mp3}"], globIgnores: ["og.png", "assets/cliente-*.js"] },
      manifest: {
        name: "Ausculta",
        short_name: "Ausculta",
        description: "Treino de ausculta cardíaca e pulmonar",
        lang: "pt-BR",
        display: "standalone",
        start_url: "./",
        scope: "./",
        background_color: "#3d1024",
        theme_color: "#3d1024",
        icons: [
          { src: "icone-192.png", sizes: "192x192", type: "image/png" },
          { src: "icone-512.png", sizes: "512x512", type: "image/png" },
          { src: "icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
});
