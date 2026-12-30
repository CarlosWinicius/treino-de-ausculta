import "@fontsource-variable/mona-sans/wdth.css";
import "./estilo.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { abreGuardado } from "./nucleo/acesso";
import { iniciaConta } from "./servidor/conta";

abreGuardado();
iniciaConta();

createRoot(document.getElementById("app")!).render(<StrictMode><App /></StrictMode>);

/* Quem já visitou abre a versão guardada. Se uma nova chega logo na abertura, troca na hora;
   depois disso espera a próxima visita, para não interromper um treino. */
if (navigator.serviceWorker?.controller) {
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (performance.now() < 8000) location.reload(); }, { once: true });
}
