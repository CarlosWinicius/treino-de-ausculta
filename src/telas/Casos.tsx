import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import type { Som } from "../audio/sintese";
import { ajustaContato, para, prepara, toca, useTocador } from "../audio/tocador";
import { ACHADOS, porId } from "../conteudo";
import { CASOS, casoPorId, PONTOS, type Caso } from "../conteudo/casos";
import { casoSolto } from "../nucleo/acesso";
import { mudaExtras, extras, useExtras } from "../nucleo/extras";
import { embaralha, montaPergunta } from "../nucleo/perguntas";
import { registra } from "../nucleo/progresso";
import { mostraTitulo, useCalma, useGuardado, voltaPara } from "../nucleo/rota";
import { ErroSom, Volume } from "../pecas/Diafragma";
import { Icone } from "../pecas/Icone";
import { Tranca, Trancado } from "../pecas/Trancado";
import { Corpo } from "../pecas/Torax";

export function Casos({ item }: { item?: string }) {
  const c = item ? casoPorId[item] : undefined;
  return c ? (casoSolto(c.id) ? <Atendimento key={c.id} caso={c} /> : <Trancado titulo={c.queixa} volta="casos" />) : <Lista />;
}

function Lista() {
  const { casos } = useExtras(), feitos = CASOS.filter((c) => casos[c.id]);
  const certos = feitos.filter((c) => casos[c.id].achado && casos[c.id].diagnostico).length;
  return (
    <section>
      <h1>Casos clínicos</h1>
      <p className="lide">Leia a história, passe o estetoscópio pelo tórax e diga o que o paciente tem.</p>
      {feitos.length > 0 && <p>Você atendeu {feitos.length} de {CASOS.length} e acertou {certos} por completo.</p>}
      <div className="colunas">
        {(["cardiaco", "pulmonar"] as const).map((k) => (
          <div key={k} data-cat={k}>
            <h2>{k === "cardiaco" ? "Coração" : "Pulmão"}</h2>
            <ul className="linhas">{CASOS.filter((c) => c.categoria === k).map((c) => {
              const r = casos[c.id];
              return <li key={c.id}><a href={`#/casos/${c.id}`}><strong>{c.queixa}</strong><span>{c.paciente}</span></a>
                {!casoSolto(c.id) ? <Tranca /> : <em data-ok={r ? r.achado && r.diagnostico : undefined}>{!r ? "Atender" : r.achado && r.diagnostico ? "Resolvido" : "Rever"}</em>}</li>;
            })}</ul>
          </div>
        ))}
      </div>
    </section>
  );
}

const SINAIS = [["pa", "Pressão", "mmHg"], ["fc", "Frequência cardíaca", "bpm"], ["fr", "Frequência respiratória", "irpm"], ["temp", "Temperatura", "°C"], ["spo2", "Saturação", "%"]] as const;

function Atendimento({ caso }: { caso: Caso }) {
  const pontos = PONTOS[caso.mapa], n = Object.keys(pontos).length;
  const [ouvidos, setOuvidos] = useGuardado<string[]>("ouvidos", []);
  const [etapa, setEtapa] = useGuardado<0 | 1 | 2 | 3>("etapa", 0);
  const [marcou, setMarcou] = useGuardado<{ achado: string; diagnostico: string }>("marcou", { achado: "", diagnostico: "" });
  const q = useMemo(() => montaPergunta(caso.achado, 0), [caso]);
  const diag = useMemo(() => embaralha([caso.diagnostico.certa, ...caso.diagnostico.erradas]), [caso]);
  const titulo = useRef<HTMLHeadingElement>(null);
  const calma = useCalma(etapa), anterior = useRef(etapa);
  useEffect(() => { if (anterior.current !== etapa) mostraTitulo(titulo.current); anterior.current = etapa; }, [etapa]);

  const okAchado = marcou.achado === q.certa, okDiag = marcou.diagnostico === caso.diagnostico.certa;
  const escolheAchado = (op: string) => { if (!calma()) return; setMarcou({ achado: op, diagnostico: "" }); setEtapa(2); };
  const escolheDiag = (op: string) => {
    if (!calma()) return;
    setMarcou((m) => ({ ...m, diagnostico: op })); setEtapa(3);
    const em = Date.now();
    mudaExtras({ casos: { ...extras().casos, [caso.id]: { em, achado: okAchado, diagnostico: op === caso.diagnostico.certa } } });
    registra({ em, achado: caso.achado, passo: 0, certa: okAchado, marcou: ACHADOS.find((a) => a.nome === marcou.achado)!.id });
  };
  const faltou = caso.decisivos.filter((d) => !ouvidos.includes(d)), proximo = CASOS.find((c) => c.id !== caso.id && casoSolto(c.id) && !extras().casos[c.id]);

  return (
    <article className="caso" data-cat={caso.categoria}>
      <a className="voltar" href="#/casos" onClick={voltaPara}>Todos os casos</a>
      <h1>{caso.queixa}</h1>
      <div className="caso-corpo">
        <div className="prontuario">
          <p className="paciente">{caso.paciente}</p>
          <p>{caso.historia}</p>
          {caso.exame && <p>{caso.exame}</p>}
          <dl className="sinais">{SINAIS.map(([k, nome, un]) => caso.sinais[k] && <div key={k}><dt>{nome}</dt><dd>{caso.sinais[k]} <span>{un}</span></dd></div>)}</dl>
        </div>
        <Exame caso={caso} ouvidos={ouvidos} aoOuvir={(p) => setOuvidos((o) => (o.includes(p) ? o : [...o, p]))} />
        <section className="conduta">
          {etapa === 0 && <>
            <h2>{ouvidos.length ? `Você ouviu ${ouvidos.length} de ${n} pontos` : "Comece a ausculta"}</h2>
            <p>{ouvidos.length ? "Compare os pontos: o lugar em que o som é mais forte faz parte da resposta." : "Arraste o estetoscópio, toque em um ponto do tórax ou escolha na lista."}</p>
            <button className="principal" disabled={!ouvidos.length} onClick={() => setEtapa(1)}>Já sei o que é</button>
          </>}
          {etapa === 1 && <Escolha titulo={titulo} enunciado="Qual é o achado da ausculta?" opcoes={q.opcoes} aoEscolher={escolheAchado} />}
          {etapa === 2 && <Escolha titulo={titulo} enunciado="Qual é o diagnóstico mais provável?" opcoes={diag} aoEscolher={escolheDiag} />}
          {etapa === 3 && <>
            <h2 ref={titulo} tabIndex={-1}>{okAchado && okDiag ? "Caso resolvido" : okDiag ? "Diagnóstico certo, achado trocado" : okAchado ? "Achado certo, diagnóstico trocado" : "Este caso merece outra ausculta"}</h2>
            <dl className="gabarito">
              <div><dt>Achado</dt><dd data-ok={okAchado}>{q.certa}{!okAchado && <span>Você marcou {marcou.achado}</span>}</dd></div>
              <div><dt>Diagnóstico</dt><dd data-ok={okDiag}>{caso.diagnostico.certa}{!okDiag && <span>Você marcou {marcou.diagnostico}</span>}</dd></div>
            </dl>
            <p>{caso.porque}</p>
            {faltou.length > 0 && <p><strong>Faltou ouvir:</strong> {faltou.map((f) => pontos[f].nome.toLowerCase()).join(" e ")}. O estetoscópio continua ligado: vá até lá.</p>}
            <p><a href={`#/biblioteca/${caso.achado}`}>Entender {porId[caso.achado].categoria === "cardiaco" ? "este som cardíaco" : "este som pulmonar"}</a></p>
            <a className="principal" href={proximo ? `#/casos/${proximo.id}` : "#/casos"}>{proximo ? "Próximo caso" : "Ver todos os casos"}</a>
          </>}
        </section>
      </div>
    </article>
  );
}

function Escolha({ titulo, enunciado, opcoes, aoEscolher }: { titulo: React.Ref<HTMLHeadingElement>; enunciado: string; opcoes: string[]; aoEscolher: (o: string) => void }) {
  return <><h2 ref={titulo} tabIndex={-1}>{enunciado}</h2>
    <ul className="opcoes">{opcoes.map((o) => <li key={o}><button onClick={() => aoEscolher(o)}><span>{o}</span></button></li>)}</ul></>;
}

/** O som muda com o ponto mais próximo e enfraquece quando o estetoscópio se afasta dele. */
function Exame({ caso, ouvidos, aoOuvir }: { caso: Caso; ouvidos: string[]; aoOuvir: (p: string) => void }) {
  const pontos = PONTOS[caso.mapa], { chave } = useTocador();
  const svg = useRef<SVGSVGElement>(null), sons = useRef(new Map<string, Promise<Som>>()), arrasta = useRef(false), arrastou = useRef(false), pedido = useRef<string | null>(null);
  const [pos, setPos] = useState({ x: 262, y: 300 });
  const [ponto, setPonto] = useState<string | null>(null);
  const tocando = !!chave?.startsWith("caso:");
  const normal = caso.categoria === "cardiaco" ? "nl" : "mv";
  useEffect(() => { if (!chave) pedido.current = null; }, [chave]);

  const encosta = (x: number, y: number) => {
    const [id, d] = Object.entries(pontos).map(([k, p]) => [k, Math.hypot(p.x - x, p.y - y)] as const).sort((a, b) => a[1] - b[1])[0];
    setPos({ x, y });
    if (d > 60) { setPonto(null); ajustaContato(0); return; }
    const [som, forca] = caso.sons[id] ?? [normal, 1], v = forca * Math.max(0, Math.min(1, (60 - d) / 42)), k = `caso:${som}`;
    setPonto(id);
    if (d < 20) aoOuvir(id);
    if (pedido.current === k) { ajustaContato(v); return; }
    pedido.current = k;
    if (!sons.current.has(som)) sons.current.set(som, prepara(som, caso.sinais.fc));
    void toca(k, sons.current.get(som)!, v);
  };
  const move = (e: { clientX: number; clientY: number }) => {
    const m = svg.current!.getScreenCTM()!.inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    encosta(Math.max(8, Math.min(292, p.x)), Math.max(12, Math.min(333, p.y)));
  };
  /* No celular só o estetoscópio arrasta. O resto do tórax aceita toque e deixa a página rolar. */
  useEffect(() => {
    const s = svg.current!, f = (e: TouchEvent) => { if ((e.target as Element).closest(".campanula")) e.preventDefault(); };
    s.addEventListener("touchstart", f, { passive: false });
    return () => s.removeEventListener("touchstart", f);
  }, []);
  const pega = (e: PointerEvent<SVGSVGElement>) => {
    arrastou.current = false;
    if (e.pointerType === "touch" && !(e.target as Element).closest(".campanula")) return;
    arrasta.current = true; e.currentTarget.setPointerCapture(e.pointerId);
    if (e.pointerType !== "touch") move(e);
  };
  return (
    <div className="exame">
      <svg ref={svg} viewBox="0 0 300 345" aria-hidden="true" data-tocando={tocando || undefined}
        onPointerDown={pega} onClick={(e) => { if (!arrastou.current) move(e); }}
        onPointerMove={(e) => { if (arrasta.current) { arrastou.current = true; move(e); } }}
        onPointerUp={() => { arrasta.current = false; }} onPointerCancel={() => { arrasta.current = false; }}>
        <Corpo vista={caso.vista} />
        {Object.entries(pontos).map(([k, p]) => <circle key={k} className="ponto" data-ouvido={ouvidos.includes(k) || undefined} cx={p.x} cy={p.y} r="6" />)}
        <path className="mangueira" d={`M${pos.x} ${pos.y}C${pos.x + 20} ${pos.y + 70} ${pos.x > 150 ? 330 : -30} ${pos.y + 10} ${pos.x > 150 ? 285 : 15} 352`} />
        <g className="campanula" transform={`translate(${pos.x} ${pos.y})`}><circle className="pega" r="36" /><circle className="pulso" r="17" /><circle r="17" /><circle className="face" r="12.500" /></g>
      </svg>
      <p className="onde" aria-live="polite">{ponto && tocando ? pontos[ponto].nome : tocando ? "Longe dos pontos de ausculta" : "Estetoscópio fora do tórax"}</p>
      <ul className="pontos">{Object.entries(pontos).map(([k, p]) => (
        <li key={k}><button aria-pressed={ponto === k && tocando} onClick={() => (ponto === k && tocando ? para() : encosta(p.x, p.y))}>{p.nome}{ouvidos.includes(k) && <><Icone nome="certo" /><span className="so-leitor">, já ouvido</span></>}</button></li>
      ))}</ul>
      <div className="linha-botoes"><Volume />{tocando && <button className="discreto" onClick={para}>Parar o som</button>}</div>
      <ErroSom />
      {caso.categoria === "pulmonar" && <p className="nota">O som é o de uma respiração funda e lenta, como se pede no exame.</p>}
    </div>
  );
}
