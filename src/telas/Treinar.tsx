import { useEffect, useRef, useState } from "react";
import type { Som } from "../audio/sintese";
import { para, prepara, toca, useTocador } from "../audio/tocador";
import { ACHADOS, porId, type Categoria } from "../conteudo";
import { trilhaPorId, type Trilha } from "../conteudo/trilhas";
import { solto, trilhaSolta } from "../nucleo/acesso";
import { montaPergunta, type Passo, type Pergunta } from "../nucleo/perguntas";
import { conclui, montaSessao, progresso, registra, useProgresso, vencidos } from "../nucleo/progresso";
import { mostraTitulo, useCalma, useGuardado } from "../nucleo/rota";
import { BotaoSom, Diafragma, ErroSom, Volume } from "../pecas/Diafragma";
import { Ficha } from "../pecas/Ficha";
import { Trancado } from "../pecas/Trancado";

type Filtro = Categoria | "misto";
const FILTROS: [Filtro, string][] = [["misto", "Todos"], ["cardiaco", "Cardíacos"], ["pulmonar", "Pulmonares"]];
const PASSOS = ["Identificar", "Onde auscultar", "Aprofundar"];
const idPorNome = new Map(ACHADOS.map((a) => [a.nome, a.id]));

export function Treinar({ trilha: item }: { trilha?: string }) {
  const trilha = item ? trilhaPorId[item] : undefined;
  const [sessao, setSessao] = useGuardado<{ n: number; ids: string[]; completo: boolean } | null>("sessao", null);
  const [cat, setCat] = useState<Filtro>("misto");
  const [completo, setCompleto] = useState(true);
  const inicia = () => { scrollTo(0, 0); setSessao((s) => ({ n: (s?.n ?? 0) + 1, ids: montaSessao(progresso(), cat, Date.now(), 10, Math.random, trilha?.sons), completo })); };
  if (trilha && !trilhaSolta(trilha.id)) return <Trancado titulo={trilha.nome} volta="trilhas" />;
  if (sessao) return <Sessao key={sessao.n} nome={`s${sessao.n}`} {...sessao} aoSair={() => { para(); setSessao(null); scrollTo(0, 0); }} aoRepetir={inicia} />;
  return <Inicio {...{ cat, setCat, completo, setCompleto, inicia, trilha }} />;
}

function Inicio({ cat, setCat, completo, setCompleto, inicia, trilha }: {
  cat: Filtro; setCat: (c: Filtro) => void; completo: boolean; setCompleto: (b: boolean) => void; inicia: () => void; trilha?: Trilha;
}) {
  const p = useProgresso(), aRever = vencidos(p, Date.now()), novos = ACHADOS.filter((a) => solto(a.id) && !p.cartoes[a.id]).length;
  return (
    <section className="inicio">
      <h1>{trilha ? `Treinar: ${trilha.nome}` : "Ouça e diga qual é o achado"}</h1>
      <p className="lide">{trilha ? `Só os ${trilha.sons.length} sons desta trilha, em ordem sorteada.` : Object.keys(p.cartoes).length
        ? `Hoje: ${aRever} ${aRever === 1 ? "som" : "sons"} para rever e ${novos} ${novos === 1 ? "novo" : "novos"}. O que você erra volta antes.`
        : "São 10 sons por sessão. O que você erra volta antes, e o que você acerta volta dias depois."}</p>
      {!trilha && <fieldset><legend>Sons</legend><div className="escolhas">
        {FILTROS.map(([k, n]) => <button key={k} aria-pressed={cat === k} onClick={() => setCat(k)}>{n}</button>)}
      </div></fieldset>}
      <fieldset><legend>Perguntas por som</legend><div className="escolhas">
        <button aria-pressed={completo} onClick={() => setCompleto(true)}>Três: achado, local e raciocínio</button>
        <button aria-pressed={!completo} onClick={() => setCompleto(false)}>Uma: só o achado</button>
      </div></fieldset>
      <button className="principal" onClick={inicia}>Começar a sessão</button>
      <p className="nota">Use fones de ouvido: os sons graves quase somem no alto-falante. <a href="#/ajustes">Testar o fone</a></p>
      {!trilha && <>
        <h2>Outros jeitos de treinar</h2>
        <ul className="linhas">
          <li><a href="#/comparar"><strong>Comparar sons parecidos</strong><span>Dois sons lado a lado e um teste às cegas.</span></a></li>
          <li><a href="#/simulado"><strong>Simulado com tempo</strong><span>Prova de 10 ou 20 sons, com relatório no fim.</span></a></li>
        </ul></>}
    </section>
  );
}

interface Questao { id: string; som: Som; pergunta: Pergunta; marcou: string | null; acertos: boolean[] }

function Sessao({ nome, ids, completo, aoSair, aoRepetir }: { nome: string; ids: string[]; completo: boolean; aoSair: () => void; aoRepetir: () => void }) {
  const [fila, setFila] = useGuardado(`${nome}fila`, ids);
  const [i, setI] = useGuardado(`${nome}i`, 0);
  const [q, setQ] = useGuardado<Questao | null>(`${nome}q`, null);
  const [falha, setFalha] = useState(false);
  const [feitos, setFeitos] = useGuardado<{ id: string; ok: boolean }[]>(`${nome}feitos`, []);
  const { chave } = useTocador();
  const titulo = useRef<HTMLHeadingElement>(null), avancar = useRef<HTMLButtonElement>(null), lista = useRef<HTMLUListElement>(null);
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
  useEffect(() => { if (!iniciou.current) { iniciou.current = true; if (!q && !fim) carrega(i, true); } });

  const passo = q?.pergunta.passo ?? 0, ultimo = passo === (completo ? 2 : 0), respondeu = q?.marcou != null, calma = useCalma(`${i}.${passo}.${respondeu}.${!q}`);

  const responde = (op: string) => {
    if (!q || q.marcou !== null || !calma()) return;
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
    if (!q || !respondeu || !calma()) return;
    if (!ultimo) { setQ({ ...q, marcou: null, pergunta: montaPergunta(q.id, (passo + 1) as Passo) }); return; }
    const n = i + 1;
    setI(n); scrollTo({ top: 0 });
    if (n < fila.length) carrega(n, true); else para();
  };
  const alterna = () => { if (q) { if (chave === minha) para(); else void toca(minha, q.som); } };

  const passoVisto = useRef(passo);
  useEffect(() => { if (passo && passo !== passoVisto.current) mostraTitulo(titulo.current); passoVisto.current = passo; }, [passo]);
  useEffect(() => { if (respondeu) lista.current?.querySelector('[data-estado="certa"]')?.scrollIntoView({ block: "nearest" }); }, [respondeu]);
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
            <ul className="opcoes" ref={lista}>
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
  const { chave } = useTocador();
  const primeiros = feitos.filter((f, i) => feitos.findIndex((x) => x.id === f.id) === i);
  const erros = primeiros.filter((f) => !f.ok), certos = primeiros.length - erros.length;
  return (
    <section className="inicio">
      <h1>Você acertou {certos} de {primeiros.length} sons de primeira</h1>
      {erros.length ? <>
        <p className="lide">Estes voltam na próxima sessão. Vale ouvir de novo agora:</p>
        <ErroSom />
        <ul className="acervo rever">{erros.map((f) => {
          const k = `resumo:${f.id}`;
          return <li key={f.id} data-cat={porId[f.id].categoria}><a href={`#/biblioteca/${f.id}`}>{porId[f.id].nome}</a>
            <BotaoSom tocando={chave === k} aoTocar={() => (chave === k ? para() : void toca(k, prepara(f.id)))}>{porId[f.id].nome}</BotaoSom></li>;
        })}</ul>
      </> : <p className="lide">Sessão sem erros. Estes sons voltam daqui a alguns dias.</p>}
      <div className="linha-botoes"><button className="principal" onClick={aoRepetir}>Fazer outra sessão</button><button className="secundario" onClick={aoSair}>Voltar ao início</button></div>
    </section>
  );
}
