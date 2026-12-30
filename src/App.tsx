import { useEffect, useState } from "react";
import { para } from "./audio/tocador";
import { Biblioteca } from "./telas/Biblioteca";
import { Comparar } from "./telas/Comparar";
import { Progresso } from "./telas/Progresso";
import { Treinar } from "./telas/Treinar";

const TELAS = { treinar: "Treinar", comparar: "Comparar", biblioteca: "Biblioteca", progresso: "Progresso" };
type Tela = keyof typeof TELAS;

function daUrl(): { tela: Tela; item?: string } {
  const [t, item] = location.hash.replace(/^#\/?/, "").split("/");
  return { tela: t in TELAS ? (t as Tela) : "treinar", item };
}

function useRota() {
  const [rota, setRota] = useState(daUrl);
  useEffect(() => {
    const f = () => {
      const nova = daUrl();
      setRota((r) => { if (r.tela !== nova.tela) { para(); scrollTo(0, 0); } return nova; });
    };
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return rota;
}

function BotaoTema() {
  const escuro = () => (document.documentElement.dataset.tema ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro")) === "escuro";
  const [e, setE] = useState(escuro);
  return (
    <button className="tema" aria-label={e ? "Usar tema claro" : "Usar tema escuro"} onClick={() => {
      const t = e ? "claro" : "escuro";
      document.documentElement.dataset.tema = t;
      try { localStorage.setItem("ausculta-tema", t); } catch { /* modo privado */ }
      setE(!e);
    }}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {e ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
          : <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
      </svg>
    </button>
  );
}

export function App() {
  const { tela, item } = useRota();
  return (
    <>
      <header className="topo">
        <div className="largura">
          <p className="marca">Treino de ausculta</p>
          <nav aria-label="Seções">
            {Object.entries(TELAS).map(([k, nome]) => (
              <a key={k} href={`#/${k}`} aria-current={tela === k ? "page" : undefined}>{nome}</a>
            ))}
          </nav>
          <BotaoTema />
        </div>
      </header>
      <main className="largura">
        {tela === "treinar" && <Treinar />}
        {tela === "comparar" && <Comparar />}
        {tela === "biblioteca" && <Biblioteca item={item} />}
        {tela === "progresso" && <Progresso />}
      </main>
      <footer className="largura rodape">
        <p>Os sons são sintetizados por computador e o conteúdo ainda não passou por revisão clínica. Material de estudo: não serve para diagnóstico.</p>
      </footer>
    </>
  );
}
