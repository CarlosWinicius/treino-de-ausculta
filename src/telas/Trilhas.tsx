import { ACHADOS, PARES, porId } from "../conteudo";
import { para, prepara, toca, useTocador } from "../audio/tocador";
import { TRILHAS, trilhaPorId, type Trilha } from "../conteudo/trilhas";
import { marcaOuvido, useExtras } from "../nucleo/extras";
import { BotaoSom, ErroSom } from "../pecas/Diafragma";
import { Dominio, Nivel } from "../pecas/Dominio";
import { curto, noMeio } from "./Comparar";

export function Trilhas({ item }: { item?: string }) {
  const t = item ? trilhaPorId[item] : undefined;
  return t ? <Uma t={t} /> : (
    <section>
      <h1>Trilhas de estudo</h1>
      <p className="lide">Seis percursos curtos que, juntos, passam pelos {ACHADOS.length} sons.</p>
      <div className="colunas">
        {(["cardiaco", "pulmonar"] as const).map((c) => (
          <div key={c} data-cat={c}>
            <h2>{c === "cardiaco" ? "Coração" : "Pulmão"}</h2>
            <ul className="lista-trilhas">{TRILHAS.filter((x) => x.categoria === c).map((x) => (
              <li key={x.id}><a href={`#/trilhas/${x.id}`}><h3>{x.nome}</h3><p>{x.objetivo}</p><Dominio nome={`${x.sons.length} sons`} sons={x.sons} /></a></li>
            ))}</ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function Uma({ t }: { t: Trilha }) {
  const e = useExtras(), { chave } = useTocador(), pares = PARES.map((p, i) => ({ ...p, i })).filter((p) => t.sons.includes(p.a) || t.sons.includes(p.b));
  const ouvidos = t.sons.filter((id) => e.ouvidos.includes(id)).length;
  return (
    <article data-cat={t.categoria}>
      <a className="voltar" href="#/trilhas">Todas as trilhas</a>
      <h1>{t.nome}</h1>
      <p className="lide">{t.objetivo}</p>
      <ol className="etapas">
        <li>
          <h2>Ouça cada som sabendo o nome</h2>
          <p>Você ouviu {ouvidos} de {t.sons.length}. Abra um som para ver onde auscultar e por que ele soa assim.</p>
          <ErroSom />
          <ul className="acervo">{t.sons.map((id) => {
            const k = `trilha:${id}`;
            return <li key={id}><a href={`#/biblioteca/${id}`}>{porId[id].nome}</a><Nivel id={id} />
              <BotaoSom tocando={chave === k} aoTocar={() => { if (chave === k) para(); else { marcaOuvido(id); void toca(k, prepara(id)); } }}>{porId[id].nome}</BotaoSom></li>;
          })}</ul>
        </li>
        {pares.length > 0 && <li>
          <h2>Compare os que confundem</h2>
          <ul className="links">{pares.map((p) => <li key={p.i}><a href={`#/comparar/${p.i}`}>{curto(p.a)} e {noMeio(p.b)}</a></li>)}</ul>
        </li>}
        <li>
          <h2>Treine só esta trilha</h2>
          <p>Os {t.sons.length} sons em ordem sorteada, com três perguntas cada.</p>
          <a className="principal" href={`#/treinar/${t.id}`}>Treinar a trilha</a>
        </li>
      </ol>
    </article>
  );
}
