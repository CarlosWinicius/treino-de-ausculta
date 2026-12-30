import { ajustaVolume, useTocador } from "../audio/tocador";

const Icone = ({ tocando }: { tocando: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    {tocando ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4l13 8-13 8z" />}
  </svg>
);

/** O diafragma do estetoscópio é o botão de tocar. */
export function Diafragma({ tocando, aoTocar, rotulo = "som", categoria }: { tocando: boolean; aoTocar: () => void; rotulo?: string; categoria: string }) {
  return (
    <button className="diafragma" data-tocando={tocando || undefined} data-cat={categoria} onClick={aoTocar}
      aria-label={`${tocando ? "Pausar" : "Tocar"} ${rotulo}`}>
      <span className="onda" /><span className="onda" />
      <span className="membrana"><Icone tocando={tocando} /></span>
    </button>
  );
}

export function BotaoSom({ tocando, aoTocar, children }: { tocando: boolean; aoTocar: () => void; children: string }) {
  return <button className="botao-som" data-tocando={tocando || undefined} onClick={aoTocar} aria-label={`${tocando ? "Pausar" : "Tocar"} ${children}`}><Icone tocando={tocando} /><span>{tocando ? "Pausar" : "Ouvir"}</span></button>;
}

let guardado = 1;
export function Volume() {
  return (
    <label className="volume">Volume
      <input type="range" min="0" max="1.5" step="0.05" defaultValue={guardado}
        onChange={(e) => { guardado = +e.target.value; ajustaVolume(guardado); }} />
    </label>
  );
}

export function ErroSom() {
  const { erro } = useTocador();
  return erro ? <p role="alert" className="erro">{erro}</p> : null;
}
