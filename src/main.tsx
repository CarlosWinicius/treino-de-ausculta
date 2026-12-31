import "@fontsource-variable/mona-sans/wdth.css";
import "./estilo.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { abreGuardado } from "./nucleo/acesso";
import { iniciaRota } from "./nucleo/rota";
import { iniciaConta } from "./servidor/conta";
import { NO_APP } from "./plataforma";

iniciaRota();
abreGuardado();
iniciaConta();
if (NO_APP) void import("./nucleo/nativo").then((n) => n.iniciaNativo());

createRoot(document.getElementById("app")!).render(<StrictMode><App /></StrictMode>);

/* Quem já visitou abre a versão guardada. Se uma nova chega logo na abertura, antes de qualquer toque,
   troca na hora; senão espera a próxima visita, para não interromper um treino. */
if (navigator.serviceWorker?.controller) {
  let mexeu = false;
  for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => { mexeu = true; }, { once: true, capture: true });
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (performance.now() < 8000 && !mexeu) location.reload(); }, { once: true });
}
