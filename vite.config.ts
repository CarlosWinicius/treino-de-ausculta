import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { vendaVite } from "./venda.vite.ts";

const ATUALIZE = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ausculta</title>
<body style="margin:0;padding:4rem 1.5rem;background:#3d1024;color:#fbeff3;font:18px/1.5 sans-serif"><h1 style="font-size:1.5rem">Falta uma atualização do Android</h1>
<p>O Ausculta não abriu neste aparelho. Atualize o "Android System WebView" e o Chrome na Play Store e abra o app de novo.</p>`;

export default defineConfig(({ mode }) => ({
  build: { outDir: mode === "app" ? "dist-app" : "dist" },
  // Caminhos relativos: funciona em usuario.github.io/projeto/ e em domínio próprio.
  base: "./",
  plugins: [
    vendaVite(),
    react(),
    mode === "app" && {
      name: "ausculta-atualize",
      generateBundle() { this.emitFile({ type: "asset", fileName: "atualize.html", source: ATUALIZE }); },
    },
    // O app já vem inteiro no aparelho: o service worker é só do site.
    mode !== "app" && VitePWA({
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
}));
