import { useEffect, useRef, useState } from "react";
import type { Som } from "../audio/sintese";
import { para, prepara, toca, useTocador } from "../audio/tocador";
import { ACHADOS, porId, type Achado } from "../conteudo";
import { BotaoSom, Diafragma, ErroSom, Volume } from "../pecas/Diafragma";
import { Ficha } from "../pecas/Ficha";

export function Biblioteca({ item }: { item?: string }) {
  const a = item ? porId[item] : undefined;
  return a ? <Detalhe key={a.id} achado={a} /> : <Lista />;
}

function Lista() {
  const { chave } = useTocador();
  return (
    <section>
      <h1>Biblioteca de sons</h1>
      <p className="lide">{ACHADOS.length} achados, já com o nome. Abra um deles para ver onde auscultar e por que soa assim.</p>
      <ErroSom />
      <div className="colunas">
        {(["cardiaco", "pulmonar"] as const).map((c) => (
          <div key={c} data-cat={c}>
            <h2>{c === "cardiaco" ? "Cardíacos" : "Pulmonares"}</h2>
            <ul className="acervo">
              {ACHADOS.filter((a) => a.categoria === c).map((a) => {
                const k = `lista:${a.id}`;
                return <li key={a.id}><a href={`#/biblioteca/${a.id}`}>{a.nome}</a>
                  <BotaoSom tocando={chave === k} aoTocar={() => (chave === k ? para() : void toca(k, prepara(a.id)))}>{a.nome}</BotaoSom></li>;
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function Detalhe({ achado }: { achado: Achado }) {
  const [som, setSom] = useState<Som | null>(null);
  const { chave } = useTocador();
  const titulo = useRef<HTMLHeadingElement>(null);
  const minha = `ficha:${achado.id}`;
  useEffect(() => {
    let vale = true;
    prepara(achado.id).then((s) => { if (vale) setSom(s); }, () => {});
    scrollTo(0, 0); titulo.current?.focus();
    return () => { vale = false; para(); };
  }, [achado.id]);
  return (
    <article>
      <a className="voltar" href="#/biblioteca">Todos os sons</a>
      <div className="cabeca-ficha">
        <Diafragma tocando={chave === minha} aoTocar={() => { if (chave === minha) para(); else if (som) void toca(minha, som); }} rotulo={achado.nome} categoria={achado.categoria} />
        <div><h1 ref={titulo} tabIndex={-1}>{achado.nome}</h1><Volume /><ErroSom /></div>
      </div>
      {som && <Ficha achado={achado} som={som} chave={minha} />}
    </article>
  );
}
