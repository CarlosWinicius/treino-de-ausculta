import { useEffect, useState } from "react";
import { para } from "./audio/tocador";
import { Icone, type NomeIcone } from "./pecas/Icone";
import { Marca } from "./pecas/Marca";
import { Ajustes } from "./telas/Ajustes";
import { Biblioteca } from "./telas/Biblioteca";
import { Casos } from "./telas/Casos";
import { Comparar } from "./telas/Comparar";
import { Inicio } from "./telas/Inicio";
import { Progresso } from "./telas/Progresso";
import { Simulado } from "./telas/Simulado";
import { Treinar } from "./telas/Treinar";
import { Trilhas } from "./telas/Trilhas";

const TELAS = {
  inicio: "Início", treinar: "Treinar", trilhas: "Trilhas", casos: "Casos", biblioteca: "Biblioteca",
  comparar: "Comparar", simulado: "Simulado", progresso: "Progresso", ajustes: "Ajustes",
} satisfies Partial<Record<NomeIcone, string>>;
type Tela = keyof typeof TELAS;
const PRINCIPAIS: Tela[] = ["inicio", "treinar", "trilhas", "casos", "biblioteca"];
const OUTRAS: Tela[] = ["comparar", "simulado", "progresso", "ajustes"];

function daUrl(): { tela: Tela; item?: string } {
  const [t, item] = location.hash.replace(/^#\/?/, "").split("/");
  return { tela: t in TELAS ? (t as Tela) : "inicio", item };
}

function useRota() {
  const [rota, setRota] = useState(daUrl);
  useEffect(() => {
    const f = () => { para(); scrollTo(0, 0); setRota(daUrl()); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => { document.title = rota.tela === "inicio" ? "Ausculta: treino de sons cardíacos e pulmonares" : `${TELAS[rota.tela]} | Ausculta`; }, [rota]);
  return rota;
}

export function App() {
  const { tela, item } = useRota();
  const elo = (k: Tela) => (
    <a key={k} href={`#/${k}`} aria-current={tela === k ? "page" : undefined}><Icone nome={k} /><span>{TELAS[k]}</span></a>
  );
  return (
    <div className="app">
      <a className="pular" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById("conteudo")?.focus(); }}>Ir para o conteúdo</a>
      <header className="lateral">
        <a className="marca" href="#/inicio"><Marca /></a>
        <nav className="nav-principal" aria-label="Principal">{PRINCIPAIS.map(elo)}</nav>
        <nav className="nav-outras" aria-label="Outras seções">{OUTRAS.map(elo)}</nav>
      </header>
      <main id="conteudo" tabIndex={-1}>
        {tela === "inicio" && <Inicio />}
        {tela === "treinar" && <Treinar key={item} trilha={item} />}
        {tela === "trilhas" && <Trilhas item={item} />}
        {tela === "casos" && <Casos item={item} />}
        {tela === "biblioteca" && <Biblioteca item={item} />}
        {tela === "comparar" && <Comparar key={item} item={item} />}
        {tela === "simulado" && <Simulado />}
        {tela === "progresso" && <Progresso />}
        {tela === "ajustes" && <Ajustes />}
        <footer className="rodape">
          <p>Os sons são sintetizados por computador e o conteúdo ainda não passou por revisão clínica. Material de estudo: não serve para diagnóstico.</p>
        </footer>
      </main>
    </div>
  );
}
