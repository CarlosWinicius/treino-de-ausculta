import { useEffect, useRef, useState } from "react";
import { useGuardado, voltaPara } from "../nucleo/rota";
import type { Som } from "../audio/sintese";
import { para, prepara, toca, useTocador } from "../audio/tocador";
import { ACHADOS, porId, type Achado } from "../conteudo";
import { solto } from "../nucleo/acesso";
import { marcaOuvido } from "../nucleo/extras";
import { BotaoSom, Diafragma, ErroSom, Volume } from "../pecas/Diafragma";
import { Nivel } from "../pecas/Dominio";
import { Ficha } from "../pecas/Ficha";
import { Tranca, Trancado } from "../pecas/Trancado";

export function Biblioteca({ item }: { item?: string }) {
  const a = item ? porId[item] : undefined;
  return a ? (solto(a.id) ? <Detalhe key={a.id} achado={a} /> : <Trancado titulo={a.nome} volta="biblioteca" />) : <Lista />;
}

const simples = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

function Lista() {
  const { chave } = useTocador();
  const [busca, setBusca] = useGuardado("busca", "");
  const alvo = simples(busca.trim()), achados = ACHADOS.filter((a) => simples(`${a.nome} ${a.causas} ${a.onde}`).includes(alvo));
  return (
    <section>
      <h1>Biblioteca de sons</h1>
      <p className="lide">{ACHADOS.length} achados com nome, local, causas e a explicação de cada som.</p>
      <label className="busca">Buscar por achado, causa ou local<input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: febre reumática" /></label>
      <ErroSom />
      {!achados.length && <p>Nenhum achado com “{busca}”. Tente uma palavra só, como “ápice” ou “asma”.</p>}
      <div className="colunas">
        {(["cardiaco", "pulmonar"] as const).filter((c) => achados.some((a) => a.categoria === c)).map((c) => (
          <div key={c} data-cat={c}>
            <h2>{c === "cardiaco" ? "Coração" : "Pulmão"}</h2>
            <ul className="acervo">
              {achados.filter((a) => a.categoria === c).map((a) => {
                const k = `lista:${a.id}`;
                if (!solto(a.id)) return <li key={a.id}><a href={`#/biblioteca/${a.id}`}>{a.nome}</a><Tranca /></li>;
                return <li key={a.id}><a href={`#/biblioteca/${a.id}`}>{a.nome}</a><Nivel id={a.id} />
                  <BotaoSom tocando={chave === k} aoTocar={() => { if (chave === k) para(); else { marcaOuvido(a.id); void toca(k, prepara(a.id)); } }}>{a.nome}</BotaoSom></li>;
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
    titulo.current?.focus({ preventScroll: true });
    return () => { vale = false; para(); };
  }, [achado.id]);
  return (
    <article>
      <a className="voltar" href="#/biblioteca" onClick={voltaPara}>Todos os sons</a>
      <div className="cabeca-ficha">
        <Diafragma tocando={chave === minha} aoTocar={() => { if (chave === minha) para(); else if (som) { marcaOuvido(achado.id); void toca(minha, som); } }} rotulo={achado.nome} categoria={achado.categoria} />
        <div><h1 ref={titulo} tabIndex={-1}>{achado.nome}</h1><Volume /><ErroSom /></div>
      </div>
      {som && <Ficha achado={achado} som={som} chave={minha} />}
    </article>
  );
}
