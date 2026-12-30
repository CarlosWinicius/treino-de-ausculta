import { useEffect, useRef, useState } from "react";
import type { Som } from "../audio/sintese";
import { para, prepara, toca, tomGrave, useTocador } from "../audio/tocador";
import { ACHADOS, porId, type Categoria } from "../conteudo";
import { montaPergunta, type Passo, type Pergunta } from "../nucleo/perguntas";
import { conclui, montaSessao, progresso, registra, useProgresso, vencidos } from "../nucleo/progresso";
import { Diafragma, ErroSom, Volume } from "../pecas/Diafragma";
import { Ficha } from "../pecas/Ficha";

type Filtro = Categoria | "misto";
const FILTROS: [Filtro, string][] = [["misto", "Todos"], ["cardiaco", "Cardíacos"], ["pulmonar", "Pulmonares"]];
const PASSOS = ["Identificar", "Onde auscultar", "Aprofundar"];
const idPorNome = new Map(ACHADOS.map((a) => [a.nome, a.id]));

export function Treinar() {
  const [sessao, setSessao] = useState<{ n: number; ids: string[]; completo: boolean } | null>(null);
  const [cat, setCat] = useState<Filtro>("misto");
  const [completo, setCompleto] = useState(true);
  const inicia = () => setSessao((s) => ({ n: (s?.n ?? 0) + 1, ids: montaSessao(progresso(), cat, Date.now()), completo }));
  if (sessao) return <Sessao key={sessao.n} {...sessao} aoSair={() => { para(); setSessao(null); }} aoRepetir={inicia} />;
  return <Inicio {...{ cat, setCat, completo, setCompleto, inicia }} />;
}

function Inicio({ cat, setCat, completo, setCompleto, inicia }: {
  cat: Filtro; setCat: (c: Filtro) => void; completo: boolean; setCompleto: (b: boolean) => void; inicia: () => void;
}) {
  const p = useProgresso(), aRever = vencidos(p, Date.now()), novos = ACHADOS.length - Object.keys(p.cartoes).length;
  const { chave } = useTocador();
  return (
    <section className="inicio">
      <h1>Ouça e diga qual é o achado</h1>
      <p className="lide">{Object.keys(p.cartoes).length
        ? `Hoje: ${aRever} ${aRever === 1 ? "som" : "sons"} para rever e ${novos} ${novos === 1 ? "novo" : "novos"}. O que você erra volta antes.`
        : "São 10 sons por sessão. O que você erra volta antes, e o que você acerta volta dias depois."}</p>
      <fieldset><legend>Sons</legend><div className="escolhas">
        {FILTROS.map(([k, n]) => <button key={k} aria-pressed={cat === k} onClick={() => setCat(k)}>{n}</button>)}
      </div></fieldset>
      <fieldset><legend>Perguntas por som</legend><div className="escolhas">
        <button aria-pressed={completo} onClick={() => setCompleto(true)}>Três: achado, local e raciocínio</button>
        <button aria-pressed={!completo} onClick={() => setCompleto(false)}>Uma: só o achado</button>
      </div></fieldset>
      <button className="principal" onClick={inicia}>Começar a sessão</button>
      <div className="fone">
        <p><strong>Use fones de ouvido.</strong> B3, B4 e o ruflar mitral são graves e quase somem no alto-falante do celular. O teste toca pulsos graves: se você não os ouvir bem, troque de fone.</p>
        <button className="secundario" onClick={() => (chave === "fone" ? para() : toca("fone", tomGrave()))}>{chave === "fone" ? "Parar teste" : "Testar o fone"}</button>
      </div>
    </section>
  );
}

interface Questao { id: string; som: Som; pergunta: Pergunta; marcou: string | null; acertos: boolean[] }

function Sessao({ ids, completo, aoSair, aoRepetir }: { ids: string[]; completo: boolean; aoSair: () => void; aoRepetir: () => void }) {
  const [fila, setFila] = useState(ids);
  const [i, setI] = useState(0);
  const [q, setQ] = useState<Questao | null>(null);
  const [falha, setFalha] = useState(false);
  const [feitos, setFeitos] = useState<{ id: string; ok: boolean }[]>([]);
  const { chave } = useTocador();
  const titulo = useRef<HTMLHeadingElement>(null), avancar = useRef<HTMLButtonElement>(null);
  const minha = `treino:${i}`, fim = i >= fila.length;

  const carrega = (n: number, tocar: boolean) => {
    setQ(null); setFalha(false);
    const id = fila[n];
    prepara(id).then((som) => {
      setQ({ id, som, pergunta: montaPergunta(id, 0), marcou: null, acertos: [] });
      if (tocar) void toca(`treino:${n}`, som);
    }, () => setFalha(true));
  };
  // A sessão começa por um toque em "Começar", então o navegador permite tocar já.
  const iniciou = useRef(false);
  useEffect(() => { if (!iniciou.current) { iniciou.current = true; carrega(0, true); } });

  const passo = q?.pergunta.passo ?? 0, ultimo = passo === (completo ? 2 : 0), respondeu = q?.marcou != null;

  const responde = (op: string) => {
    if (!q || q.marcou !== null) return;
    const certa = op === q.pergunta.certa, acertos = [...q.acertos, certa], agora = Date.now();
    registra({ em: agora, achado: q.id, passo: q.pergunta.passo, certa, marcou: passo === 0 ? idPorNome.get(op)! : op });
    setQ({ ...q, marcou: op, acertos });
    if (ultimo) {
      const ok = acertos.every(Boolean);
      // A repetição na mesma sessão é reforço: não conta como revisão nova.
      if (!feitos.some((f) => f.id === q.id)) {
        conclui(q.id, ok, agora);
        if (!ok) setFila((f) => { const n = [...f]; n.splice(Math.min(i + 4, n.length), 0, q.id); return n; });
      }
      setFeitos((f) => [...f, { id: q.id, ok }]);
    }
  };
  const segue = () => {
    if (!q || !respondeu) return;
    if (!ultimo) { setQ({ ...q, marcou: null, pergunta: montaPergunta(q.id, (passo + 1) as Passo) }); titulo.current?.focus(); return; }
    const n = i + 1;
    setI(n); scrollTo({ top: 0 });
    if (n < fila.length) carrega(n, true); else para();
  };
  const alterna = () => { if (q) { if (chave === minha) para(); else void toca(minha, q.som); } };

  useEffect(() => { if (respondeu) avancar.current?.focus({ preventScroll: true }); }, [respondeu, passo]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement || !q) return;
      const op = q.pergunta.opcoes[+e.key - 1];
      if (op) responde(op);
      else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); alterna(); }
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  });

  if (fim) return <Resumo feitos={feitos} aoSair={aoSair} aoRepetir={aoRepetir} />;
  const a = q && porId[q.id];
  return (
    <>
      <div className="barra-sessao">
        <button className="discreto" onClick={aoSair}>Encerrar</button>
        <progress max={fila.length} value={i + (respondeu && ultimo ? 1 : 0)} aria-label="Andamento da sessão" />
        <span>{i + 1} de {fila.length}</span>
      </div>
      {falha && <div className="vazio"><p>O áudio não carregou. Confira a conexão.</p><button className="secundario" onClick={() => carrega(i, true)}>Tentar de novo</button></div>}
      {q && a && (
        <div className="palco">
          <div className="lado-som">
            <Diafragma tocando={chave === minha} aoTocar={alterna} categoria={a.categoria} />
            <p className="tipo">{a.categoria === "cardiaco" ? "Som cardíaco" : "Som pulmonar"}</p>
            <Volume /><ErroSom />
          </div>
          <div className="lado-pergunta">
            {completo && <ol className="passos">{PASSOS.map((n, k) => (
              <li key={n} aria-current={k === passo ? "step" : undefined} data-ok={q.acertos[k]}>{n}
                {q.acertos[k] !== undefined && <span className="so-leitor">{q.acertos[k] ? ": certa" : ": errada"}</span>}</li>
            ))}</ol>}
            {passo > 0 && <p className="achado-atual">{a.nome}</p>}
            <h1 ref={titulo} tabIndex={-1} className="enunciado">{q.pergunta.enunciado}</h1>
            <ul className="opcoes">
              {q.pergunta.opcoes.map((op, k) => {
                const estado = !respondeu ? undefined : op === q.pergunta.certa ? "certa" : op === q.marcou ? "errada" : "outra";
                return <li key={op}><button data-estado={estado} disabled={respondeu} onClick={() => responde(op)}>
                  <kbd>{k + 1}</kbd><span>{op}</span>{estado === "certa" && <em>Certa</em>}{estado === "errada" && <em>Sua resposta</em>}
                </button></li>;
              })}
            </ul>
            <div className="acao" aria-live="polite">
              {respondeu && <>
                <p data-ok={q.acertos.at(-1)}>{q.acertos.at(-1) ? "Você acertou." : "Não foi desta vez."}</p>
                <button ref={avancar} className="principal" onClick={segue}>{ultimo ? (i + 1 < fila.length ? "Próximo som" : "Ver resultado") : "Próxima pergunta"}</button>
              </>}
            </div>
          </div>
          {respondeu && ultimo && (
            <section className="explicacao"><h2>{a.nome}</h2><Ficha achado={a} som={q.som} chave={minha} /></section>
          )}
        </div>
      )}
    </>
  );
}

function Resumo({ feitos, aoSair, aoRepetir }: { feitos: { id: string; ok: boolean }[]; aoSair: () => void; aoRepetir: () => void }) {
  const primeiros = feitos.filter((f, i) => feitos.findIndex((x) => x.id === f.id) === i);
  const erros = primeiros.filter((f) => !f.ok), certos = primeiros.length - erros.length;
  return (
    <section className="inicio">
      <h1>Você acertou {certos} de {primeiros.length} sons de primeira</h1>
      {erros.length ? <>
        <p className="lide">Estes voltam na próxima sessão. Vale ouvir de novo agora:</p>
        <ul className="lista-links">{erros.map((f) => <li key={f.id}><a href={`#/biblioteca/${f.id}`}>{porId[f.id].nome}</a></li>)}</ul>
      </> : <p className="lide">Sessão sem erros. Estes sons voltam daqui a alguns dias.</p>}
      <div className="linha-botoes"><button className="principal" onClick={aoRepetir}>Fazer outra sessão</button><button className="secundario" onClick={aoSair}>Voltar ao início</button></div>
    </section>
  );
}
