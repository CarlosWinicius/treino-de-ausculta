import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // Depois da primeira publicação numa loja, este código não pode mais mudar.
  appId: "br.com.wita.ausculta",
  appName: "Ausculta",
  webDir: "dist-app",
  backgroundColor: "#3d1024",
  // WebView antigo demais não desenha o app: em vez de tela vazia, mostra como atualizar.
  server: { errorPath: "atualize.html" },
  android: { minWebViewVersion: 111 },
  plugins: { SystemBars: { insetsHandling: "css", initialViewportFitValueHint: "cover", style: "DARK" } },
};
export default config;
