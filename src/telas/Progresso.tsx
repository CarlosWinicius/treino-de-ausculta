import { useState } from "react";
import { ACHADOS, porId } from "../conteudo";
import { acertoPorAchado, confusoes, porDia, useProgresso, zera } from "../nucleo/progresso";

const data = (t: number) => new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export function Progresso() {
  const p = useProgresso(), agora = Date.now();
  const [confirma, setConfirma] = useState(false);
  if (!p.respostas.length) return (
    <section className="inicio"><h1>Seu progresso aparece aqui</h1>
      <p className="lide">Depois da primeira sessão, você vê os sons que domina e os que costuma trocar.</p>
      <a className="principal" href="#/treinar">Começar a treinar</a></section>
  );
  const dias = porDia(p, agora), max = Math.max(...dias.map((d) => d.total), 1), trocas = confusoes(p).slice(0, 6);
  const certas = p.respostas.filter((r) => r.certa).length;
  return (
    <section>
      <h1>Seu progresso</h1>
      <p className="lide">{certas} respostas certas em {p.respostas.length}, ou {Math.round((100 * certas) / p.respostas.length)}%.</p>
      <h2>Respostas nos últimos 14 dias</h2>
      <ul className="dias">
        {dias.map((d) => {
          const txt = `${data(d.dia)}: ${d.certas} certas de ${d.total}`;
          return <li key={d.dia} title={txt}><span className="so-leitor">{txt}</span>
            <span className="n" aria-hidden="true">{d.total || ""}</span>
            <span className="coluna" aria-hidden="true" style={{ height: `${(100 * d.total) / max}%` }}><i style={{ height: d.total ? `${(100 * d.certas) / d.total}%` : 0 }} /></span>
            <span className="d" aria-hidden="true">{data(d.dia)}</span></li>;
        })}
      </ul>
      <p className="legenda"><i className="cheia" />Certas <i />Erradas</p>
      {trocas.length > 0 && <>
        <h2>O que você mais troca</h2>
        <table><thead><tr><th>Era</th><th>Você marcou</th><th className="num">Vezes</th></tr></thead><tbody>
          {trocas.map((t) => <tr key={t.achado + t.marcou}><td><a href={`#/biblioteca/${t.achado}`}>{porId[t.achado]?.nome}</a></td><td><a href={`#/biblioteca/${t.marcou}`}>{porId[t.marcou]?.nome}</a></td><td className="num">{t.vezes}</td></tr>)}
        </tbody></table></>}
      <h2>Por achado</h2>
      <table><thead><tr><th>Achado</th><th className="num">Identificou</th><th className="num">Próxima revisão</th></tr></thead><tbody>
        {ACHADOS.map((a) => {
          const x = acertoPorAchado(p, a.id), c = p.cartoes[a.id];
          return <tr key={a.id}><td><a href={`#/biblioteca/${a.id}`}>{a.nome}</a></td><td className="num">{x.total ? `${x.certas} de ${x.total}` : "Ainda não"}</td><td className="num">{!c ? "" : c.vence <= agora ? "Hoje" : data(c.vence)}</td></tr>;
        })}
      </tbody></table>
      <div className="zerar">
        {!confirma ? <button className="secundario" onClick={() => setConfirma(true)}>Apagar meu progresso</button> : <>
          <p>Isto apaga todas as respostas e revisões deste aparelho. Não dá para desfazer.</p>
          <div className="linha-botoes"><button className="perigo" onClick={() => { zera(); setConfirma(false); }}>Apagar tudo</button><button className="secundario" onClick={() => setConfirma(false)}>Manter</button></div></>}
      </div>
      <p className="nota">Seu progresso fica só neste aparelho.</p>
    </section>
  );
}
