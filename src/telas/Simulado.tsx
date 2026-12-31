import { NO_APP } from "../plataforma";
import { useEffect, useRef, useState } from "react";
import { para, prepara, toca, useTocador } from "../audio/tocador";
import { ACHADOS, porId, type Categoria } from "../conteudo";
import { completo, solto } from "../nucleo/acesso";
import { acertos, extras, montaProva, mudaExtras, useExtras, type ItemProva, type Prova } from "../nucleo/extras";
import { montaPergunta } from "../nucleo/perguntas";
import { registra } from "../nucleo/progresso";
import { useCalma, useGuardado } from "../nucleo/rota";
import { BotaoSom, Diafragma, ErroSom, Volume } from "../pecas/Diafragma";

type Filtro = Categoria | "misto";
const POR_SOM = 40;
const NOMES: Record<Filtro, string> = { misto: "Coração e pulmão", cardiaco: "Só coração", pulmonar: "Só pulmão" };
const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function Simulado() {
  const [filtro, setFiltro] = useState<Filtro>("misto");
  const tamanhos = completo() ? [10, 20] : [5];
  const [tam, setTam] = useState(tamanhos[0]);
  const [ids, setIds] = useState<string[] | null>(null);
  const [prova, setProva] = useGuardado<Prova | null>("prova", null);
  const { provas } = useExtras();
  if (prova) return <Relatorio prova={prova} aoSair={() => { para(); setProva(null); }} />;
  if (ids) return <EmProva ids={ids} aoSair={() => { para(); setIds(null); }} aoFim={(itens, segundos) => {
    para();
    const p: Prova = { em: Date.now(), filtro, segundos, itens };
    mudaExtras({ provas: [...extras().provas, p].slice(-50) });
    setIds(null); setProva(p); scrollTo(0, 0);
  }} />;
  const max = ACHADOS.filter((a) => solto(a.id) && (filtro === "misto" || a.categoria === filtro)).length;
  return (
    <section className="inicio">
      <h1>Simulado</h1>
      <p className="lide">Cada som toca por até {POR_SOM} segundos. A correção só aparece no fim, com tudo o que você errou.</p>
      <fieldset><legend>Sons</legend><div className="escolhas">
        {(Object.keys(NOMES) as Filtro[]).map((k) => <button key={k} aria-pressed={filtro === k} onClick={() => { setFiltro(k); if (k !== "misto") setTam(tamanhos[0]); }}>{NOMES[k]}</button>)}
      </div></fieldset>
      <fieldset><legend>Tamanho</legend><div className="escolhas">
        {tamanhos.filter((n) => n <= max).map((n) => <button key={n} aria-pressed={tam === n} onClick={() => setTam(n)}>{n} sons, até {Math.ceil((n * POR_SOM) / 60)} minutos</button>)}
      </div></fieldset>
      <button className="principal" onClick={() => setIds(montaProva(filtro, tam))}>Começar o simulado</button>
      {!completo() && <p className="nota">Este é o simulado curto, com os sons grátis. {NO_APP ? <>Já assina? <a href="#/conta">Entre na sua conta</a>.</> : <><a href="#/planos">Quem assina</a> faz provas de 10 e 20 sons com o acervo inteiro.</>}</p>}
      {provas.length > 0 && <>
        <h2>Simulados anteriores</h2>
        <ul className="linhas">{[...provas].reverse().slice(0, 10).map((p) => (
          <li key={p.em}><button onClick={() => { setProva(p); scrollTo(0, 0); }}><strong>{acertos(p)} de {p.itens.length} certos</strong><span>{new Date(p.em).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}, {NOMES[p.filtro].toLowerCase()}, {relogio(p.segundos)}</span></button><em>Ver relatório</em></li>
        ))}</ul></>}
    </section>
  );
}

function EmProva({ ids, aoFim, aoSair }: { ids: string[]; aoFim: (i: ItemProva[], s: number) => void; aoSair: () => void }) {
  const [i, setI] = useState(0);
  const [opcoes] = useState(() => ids.map((id) => montaPergunta(id, 0).opcoes));
  const [resta, setResta] = useState(POR_SOM);
  const itens = useRef<ItemProva[]>([]), comeco = useRef(Date.now()), prazo = useRef(0), titulo = useRef<HTMLHeadingElement>(null);
  const { chave } = useTocador(), minha = `prova:${i}`, a = porId[ids[i]], calma = useCalma(i);

  const responde = (marcou: string | null) => {
    if (itens.current.length !== i || (marcou && !calma())) return;
    const id = ids[i];
    itens.current.push({ id, marcou });
    if (marcou) registra({ em: Date.now(), achado: id, passo: 0, certa: marcou === id, marcou });
    if (i + 1 < ids.length) setI(i + 1); else aoFim(itens.current, Math.round((Date.now() - comeco.current) / 1000));
  };
  const porTempo = useRef(responde);
  porTempo.current = responde;
  useEffect(() => {
    prazo.current = Date.now() + POR_SOM * 1000; setResta(POR_SOM);
    void toca(`prova:${i}`, prepara(ids[i]));
    titulo.current?.focus({ preventScroll: true }); scrollTo(0, 0);
    const t = setInterval(() => { if (document.hidden) return; const s = Math.ceil((prazo.current - Date.now()) / 1000); if (s <= 0) { clearInterval(t); porTempo.current(null); } else setResta(s); }, 250);
    // Uma ligação ou a tela apagada não gastam o tempo da prova.
    let saiu = document.hidden ? Date.now() : 0;
    const f = () => {
      if (document.hidden) saiu = Date.now();
      else if (saiu) { prazo.current += Date.now() - saiu; comeco.current += Date.now() - saiu; saiu = 0; void toca(`prova:${i}`, prepara(ids[i])); }
    };
    document.addEventListener("visibilitychange", f);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); };
  }, [i, ids]);
  const porNome = (n: string) => ACHADOS.find((x) => x.nome === n)!.id;
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target instanceof HTMLInputElement) return; const op = opcoes[i][+e.key - 1]; if (op) porTempo.current(porNome(op)); };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [i, opcoes]);
  return (
    <>
      <div className="barra-sessao">
        <button className="discreto" onClick={aoSair}>Sair sem salvar</button>
        <progress max={ids.length} value={i} aria-label="Andamento do simulado" />
        <span>{i + 1} de {ids.length}</span>
      </div>
      <div className="palco">
        <div className="lado-som">
          <Diafragma tocando={chave === minha} categoria={a.categoria} aoTocar={() => (chave === minha ? para() : void toca(minha, prepara(ids[i])))} />
          <p className="tempo" data-fim={resta <= 10 || undefined}>{relogio(resta)}</p>
          <Volume /><ErroSom />
        </div>
        <div className="lado-pergunta">
          <h1 ref={titulo} tabIndex={-1} className="enunciado">Qual achado você está ouvindo?</h1>
          <ul className="opcoes">{opcoes[i].map((op, k) => <li key={`${i}${op}`}><button onClick={() => responde(porNome(op))}><kbd>{k + 1}</kbd><span>{op}</span></button></li>)}</ul>
          <button className="discreto" onClick={() => { if (calma()) responde(null); }}>Pular este som</button>
        </div>
      </div>
    </>
  );
}

function Relatorio({ prova, aoSair }: { prova: Prova; aoSair: () => void }) {
  const { chave } = useTocador(), certos = acertos(prova), n = prova.itens.length, erros = prova.itens.filter((i) => i.id !== i.marcou);
  const area = (c: Categoria) => { const l = prova.itens.filter((i) => porId[i.id].categoria === c); return { c, total: l.length, certos: l.filter((i) => i.id === i.marcou).length }; };
  const som = (id: string) => { const k = `relatorio:${id}`; return solto(id) && <BotaoSom tocando={chave === k} aoTocar={() => (chave === k ? para() : void toca(k, prepara(id)))}>{porId[id].nome}</BotaoSom>; };
  return (
    <section>
      <h1>Você acertou {certos} de {n}, ou {Math.round((100 * certos) / n)}%</h1>
      <p className="lide">Levou {relogio(prova.segundos)}, em média {Math.round(prova.segundos / n)} segundos por som.</p>
      <div className="areas">{[area("cardiaco"), area("pulmonar")].filter((x) => x.total).map((x) => (
        <div key={x.c} data-cat={x.c}><p><span>{x.c === "cardiaco" ? "Coração" : "Pulmão"}</span><span>{x.certos} de {x.total}</span></p><progress max={x.total} value={x.certos} aria-label={x.c === "cardiaco" ? "Coração" : "Pulmão"} /></div>
      ))}</div>
      {erros.length > 0 ? <>
        <h2>O que rever</h2><ErroSom />
        <ul className="erros">{erros.map((i) => (
          <li key={i.id} data-cat={porId[i.id].categoria}>
            <div><strong>Era</strong><a href={`#/biblioteca/${i.id}`}>{porId[i.id].nome}</a>{som(i.id)}</div>
            <div><strong>{i.marcou ? "Você marcou" : "Você"}</strong>{i.marcou ? <><a href={`#/biblioteca/${i.marcou}`}>{porId[i.marcou].nome}</a>{som(i.marcou)}</> : <span>não respondeu</span>}</div>
          </li>
        ))}</ul></> : <p>Nenhum erro nesta prova.</p>}
      <button className="principal" onClick={aoSair}>Voltar aos simulados</button>
    </section>
  );
}
