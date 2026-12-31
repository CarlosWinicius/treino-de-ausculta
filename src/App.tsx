import { useEffect, useLayoutEffect, useState, type MouseEvent } from "react";
import { useCompleto } from "./nucleo/acesso";
import { para } from "./audio/tocador";
import { limpaRota, rolaRota, trocaRota } from "./nucleo/rota";
import { Icone, type NomeIcone } from "./pecas/Icone";
import { Marca } from "./pecas/Marca";
import { Ajustes } from "./telas/Ajustes";
import { Biblioteca } from "./telas/Biblioteca";
import { Casos } from "./telas/Casos";
import { Conta } from "./telas/Conta";
import { Comparar } from "./telas/Comparar";
import { Inicio } from "./telas/Inicio";
import { Planos } from "./telas/Planos";
import { Privacidade } from "./telas/Privacidade";
import { Progresso } from "./telas/Progresso";
import { Simulado } from "./telas/Simulado";
import { Termos } from "./telas/Termos";
import { Treinar } from "./telas/Treinar";
import { NO_APP } from "./plataforma";
import { VENDA } from "./venda";
import { Trilhas } from "./telas/Trilhas";

const TELAS = {
  inicio: "Início", treinar: "Treinar", trilhas: "Trilhas", casos: "Casos", biblioteca: "Biblioteca",
  comparar: "Comparar", simulado: "Simulado", progresso: "Progresso", ajustes: "Ajustes", planos: "Assinatura",
} satisfies Partial<Record<NomeIcone, string>>;
const SEM_MENU = { conta: "Sua conta", privacidade: "Privacidade", termos: "Termos de uso" };
type NoMenu = keyof typeof TELAS;
type Tela = NoMenu | keyof typeof SEM_MENU;
const NOMES: Record<Tela, string> = { ...TELAS, ...SEM_MENU };
const PRINCIPAIS: NoMenu[] = ["inicio", "treinar", "trilhas", "casos", "biblioteca"];
const OUTRAS: NoMenu[] = NO_APP ? ["comparar", "simulado", "progresso", "ajustes"] : ["comparar", "simulado", "progresso", "planos", "ajustes"];

function daUrl(): { tela: Tela; item?: string } {
  const [t, item] = location.hash.replace(/^#\/?/, "").split("/");
  if (NO_APP && t === "planos") return { tela: "conta" };
  return { tela: t in NOMES ? (t as Tela) : "inicio", item };
}

function useRota() {
  const [rota, setRota] = useState(daUrl);
  useEffect(() => {
    const f = () => { para(); trocaRota(); setRota(daUrl()); };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  useLayoutEffect(rolaRota, [rota]);
  useEffect(() => { document.title = rota.tela === "inicio" ? "Ausculta: treino de sons cardíacos e pulmonares" : `${NOMES[rota.tela]} | Ausculta`; }, [rota]);
  return rota;
}

export function App() {
  const { tela, item } = useRota(), [vez, setVez] = useState(0);
  const denovo = (e: MouseEvent, k: NoMenu) => { if (location.hash === `#/${k}`) { e.preventDefault(); para(); limpaRota(); setVez((n) => n + 1); scrollTo(0, 0); } };
  const inteiro = useCompleto();
  const elo = (k: NoMenu) => (
    <a key={k} href={`#/${k}`} onClick={(e) => denovo(e, k)} aria-current={tela === k ? "page" : undefined}><Icone nome={k} /><span>{TELAS[k]}</span></a>
  );
  return (
    <div className="app">
      <a className="pular" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById("conteudo")?.focus(); }}>Ir para o conteúdo</a>
      <header className="lateral">
        <a className="marca" href="#/inicio"><Marca /></a>
        <nav className="nav-principal" aria-label="Principal">{PRINCIPAIS.map(elo)}</nav>
        <nav className="nav-outras" aria-label="Outras seções">{OUTRAS.map(elo)}</nav>
      </header>
      <main id="conteudo" key={`${inteiro}${vez}`} tabIndex={-1}>
        {tela === "inicio" && <Inicio />}
        {tela === "treinar" && <Treinar key={item} trilha={item} />}
        {tela === "trilhas" && <Trilhas item={item} />}
        {tela === "casos" && <Casos item={item} />}
        {tela === "biblioteca" && <Biblioteca item={item} />}
        {tela === "comparar" && <Comparar key={item} item={item} />}
        {tela === "simulado" && <Simulado />}
        {tela === "progresso" && <Progresso />}
        {tela === "ajustes" && <Ajustes />}
        {!NO_APP && tela === "planos" && <Planos />}
        {tela === "conta" && <Conta />}
        {tela === "privacidade" && <Privacidade />}
        {tela === "termos" && <Termos />}
        <footer className="rodape">
          <p>Os sons são sintetizados por computador e o conteúdo ainda não passou por revisão clínica. Material de estudo: não serve para diagnóstico. <a href="#/privacidade">Privacidade</a>{VENDA.vendedor.cnpj && <> e <a href="#/termos">termos de uso</a></>}</p>
          {VENDA.vendedor.cnpj && <p>{VENDA.vendedor.nome}, CNPJ {VENDA.vendedor.cnpj}. {VENDA.contato} e WhatsApp {VENDA.vendedor.whatsapp}</p>}
        </footer>
      </main>
    </div>
  );
}
