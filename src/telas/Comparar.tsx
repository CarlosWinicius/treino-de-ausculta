import { useState } from "react";
import { para, prepara, toca, useTocador } from "../audio/tocador";
import { PARES, porId } from "../conteudo";
import { solto } from "../nucleo/acesso";
import { Diafragma, ErroSom, Volume } from "../pecas/Diafragma";
import { Trancado } from "../pecas/Trancado";

export const curto = (id: string) => porId[id].nome.replace(/^Sopro d[ao] /, "").replace(/ \(.*\)/, "").replace(/: galope.*/, "").replace(/^./, (c) => c.toUpperCase());

export const noMeio = (id: string) => curto(id).replace(/^[A-Z](?!\d)/, (c) => c.toLowerCase());

const parSolto = (p: { a: string; b: string }) => solto(p.a) && solto(p.b);

export function Comparar({ item }: { item?: string }) {
  const n = item && PARES[+item] ? +item : PARES.findIndex(parSolto);
  if (!parSolto(PARES[n])) return <Trancado titulo={`${curto(PARES[n].a)} e ${noMeio(PARES[n].b)}`} volta="comparar" />;
  return (
    <section>
      <h1>Compare sons parecidos</h1>
      <p className="lide">Alterne entre os dois até ouvir a diferença. Depois faça o teste às cegas.</p>
      <label className="par">Par de sons
        <select value={n} onChange={(e) => { location.hash = `#/comparar/${e.target.value}`; }}>
          {(["cardiaco", "pulmonar"] as const).map((c) => (
            <optgroup key={c} label={c === "cardiaco" ? "Cardíacos" : "Pulmonares"}>
              {PARES.map((p, i) => porId[p.a].categoria === c && parSolto(p) && <option key={i} value={i}>{curto(p.a)} e {noMeio(p.b)}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <Par key={n} {...PARES[n]} />
    </section>
  );
}

function Par({ a, b, dica }: { a: string; b: string; dica: string }) {
  const { chave } = useTocador();
  const [cego, setCego] = useState<{ n: number; id: string; marcou: string | null } | null>(null);
  const [placar, setPlacar] = useState({ certas: 0, total: 0 });
  const alterna = (k: string, id: string) => (chave === k ? para() : void toca(k, prepara(id)));
  const sorteia = () => {
    const id = Math.random() < 0.5 ? a : b, n = (cego?.n ?? 0) + 1;
    setCego({ n, id, marcou: null }); void toca(`cego:${n}`, prepara(id));
  };
  const responde = (id: string) => {
    if (!cego || cego.marcou) return;
    setCego({ ...cego, marcou: id });
    setPlacar((p) => ({ certas: p.certas + +(id === cego.id), total: p.total + 1 }));
  };
  return (
    <>
      <div className="dupla">
        {[a, b].map((id) => (
          <div key={id}>
            <Diafragma tocando={chave === `par:${id}`} aoTocar={() => alterna(`par:${id}`, id)} rotulo={curto(id)} categoria={porId[id].categoria} />
            <h2>{curto(id)}</h2>
            <a href={`#/biblioteca/${id}`}>Ver detalhes</a>
          </div>
        ))}
      </div>
      <p className="dica">{dica}</p>
      <Volume /><ErroSom />
      <div className="cego">
        <h2>Teste às cegas</h2>
        {!cego ? <button className="principal" onClick={sorteia}>Tocar um dos dois</button> : <>
          <p>Qual dos dois está tocando?</p>
          <div className="linha-botoes">
            {[a, b].map((id) => (
              <button key={id} className="secundario" disabled={!!cego.marcou} onClick={() => responde(id)}
                data-estado={!cego.marcou ? undefined : id === cego.id ? "certa" : id === cego.marcou ? "errada" : undefined}>{curto(id)}</button>
            ))}
          </div>
          <div aria-live="polite">{cego.marcou && <p><strong>{cego.marcou === cego.id ? "Você acertou." : `Era ${curto(cego.id)}.`}</strong> {placar.certas} de {placar.total} até agora.</p>}</div>
          {cego.marcou ? <button className="principal" onClick={sorteia}>Tocar outro</button>
            : <button className="discreto" onClick={() => alterna(`cego:${cego.n}`, cego.id)}>{chave === `cego:${cego.n}` ? "Pausar" : "Ouvir de novo"}</button>}
        </>}
      </div>
    </>
  );
}
