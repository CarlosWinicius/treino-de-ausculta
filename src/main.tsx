import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./estilo.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("app")!).render(<StrictMode><App /></StrictMode>);
