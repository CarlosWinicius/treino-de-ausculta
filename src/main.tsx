import "@fontsource-variable/mona-sans/wdth.css";
import "./estilo.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("app")!).render(<StrictMode><App /></StrictMode>);
