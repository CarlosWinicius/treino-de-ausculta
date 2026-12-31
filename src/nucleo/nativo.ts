import { App } from "@capacitor/app";
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { para } from "../audio/tocador";

/* Só entra nos apps de Android e iPhone. O site nunca carrega este arquivo. */

export function iniciaNativo() {
  // A barra do app é sempre escura, então relógio e bateria ficam sempre claros.
  void SystemBars.setStyle({ style: SystemBarsStyle.Dark });
  // Reforço do visibilitychange: sair do app para o som.
  void App.addListener("pause", para);
  if (Capacitor.getPlatform() === "android")
    void App.addListener("backButton", ({ canGoBack }) => { if (canGoBack) history.back(); else void App.minimizeApp(); });
}

/** Dentro do app não existe "baixar": grava um temporário e abre a tela de compartilhar. */
export async function compartilhaCopia(nome: string, texto: string) {
  const { uri } = await Filesystem.writeFile({ path: nome, data: texto, directory: Directory.Cache, encoding: Encoding.UTF8 });
  try { await Share.share({ title: nome, files: [uri] }); } catch { /* a pessoa fechou a tela de compartilhar */ }
}
