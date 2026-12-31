import { NO_APP } from "../plataforma";
import { useEffect, useMemo, useState } from "react";
import type { Som } from "../audio/sintese";
import { para, prepara, toca, useTocador } from "../audio/tocador";
import { ACHADOS, porId } from "../conteudo";
import { CASOS } from "../conteudo/casos";
import { PRIMEIROS, TRILHAS } from "../conteudo/trilhas";
import { casoSolto, completo, solto, trilhaSolta } from "../nucleo/acesso";
import { mudaExtras, nivel, sequencia, somDoDia, sonsHoje, useExtras } from "../nucleo/extras";
import { montaPergunta } from "../nucleo/perguntas";
import { inicioDoDia, registra, useProgresso, vencidos } from "../nucleo/progresso";
import { Diafragma, ErroSom } from "../pecas/Diafragma";
import { Dominio } from "../pecas/Dominio";
import { Fonograma } from "../pecas/Fonograma";
import { VENDA } from "../venda";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function Inicio() {
  const p = useProgresso(), e = useExtras(), agora = Date.now();
  const comecou = p.respostas.length > 0, rever = vencidos(p, agora), sons = ACHADOS.filter((a) => solto(a.id)), novos = sons.filter((a) => !p.cartoes[a.id]).length;
  const hoje = sonsHoje(p, agora), seguidos = sequencia(p, agora);
  const trilhas = [PRIMEIROS, ...TRILHAS].filter((t) => trilhaSolta(t.id));
  const trilha = trilhas.find((t) => t.sons.some((id) => nivel(p, id) !== "firme")) ?? trilhas[0];
  const caso = CASOS.find((c) => casoSolto(c.id) && !e.casos[c.id]) ?? CASOS.find((c) => casoSolto(c.id))!;
  return (
    <>
      <SomDoDia />
      <div className="painel">
        <section className="hoje">
          <h2>{comecou ? "Seu treino de hoje" : "Comece por aqui"}</h2>
          <p>{comecou ? `${rever ? plural(rever, "som para rever", "sons para rever") : "Nenhum som para rever"} e ${novos ? plural(novos, "novo", "novos") : "nenhum novo"}. O que você erra volta antes.`
            : "Cada sessão tem 10 sons. O que você erra volta antes, e o que você acerta volta dias depois."}</p>
          <a className="principal" href="#/treinar">{comecou ? "Treinar agora" : "Fazer a primeira sessão"}</a>
          <div className="meta">
            <p><span>Meta do dia</span><span>{hoje} de {e.meta} sons</span></p>
            <progress max={e.meta} value={Math.min(hoje, e.meta)} aria-label="Meta do dia" />
            {seguidos > 1 && <p className="nota">{seguidos} dias seguidos de treino.</p>}
          </div>
        </section>
        <section>
          <h2>Seu domínio</h2>
          <div data-cat="cardiaco"><Dominio nome="Sons cardíacos" sons={sons.filter((a) => a.categoria === "cardiaco").map((a) => a.id)} /></div>
          <div data-cat="pulmonar"><Dominio nome="Sons pulmonares" sons={sons.filter((a) => a.categoria === "pulmonar").map((a) => a.id)} /></div>
          <p className="nota">Um som fica firme depois de duas revisões certas em dias diferentes. <a href="#/progresso">Ver progresso</a></p>
        </section>
      </div>
      <Aviso />
      <h2>Continue estudando</h2>
      <ul className="linhas">
        <li data-cat={trilha.categoria}><a href={`#/trilhas/${trilha.id}`}><strong>{trilha.nome}</strong><span>{trilha.objetivo}</span></a><em>Trilha</em></li>
        <li data-cat={caso.categoria}><a href={`#/casos/${caso.id}`}><strong>{caso.queixa}</strong><span>{caso.paciente}. Examine e chegue ao diagnóstico.</span></a><em>Caso clínico</em></li>
        <li><a href="#/simulado"><strong>Simulado com tempo</strong><span>Sem correção durante a prova e com relatório no fim.</span></a><em>Prova</em></li>
      </ul>
    </>
  );
}

function Aviso() {
  if (NO_APP) return completo() ? null : <p className="aviso">Você está na amostra grátis, com 10 sons e 2 casos. Já assina? <a href="#/conta">Entre na sua conta</a></p>;
  if (!VENDA.aberta) return <p className="aviso">Por enquanto o Ausculta está todo aberto. Quando a assinatura abrir, 10 sons e 2 casos continuam grátis. <a href="#/planos">Ver o que muda</a></p>;
  return completo() ? null : <p className="aviso">Você está na amostra grátis, com 10 sons e 2 casos. <a href="#/planos">Ver a assinatura</a></p>;
}

function SomDoDia() {
  const e = useExtras(), { chave } = useTocador(), dia = inicioDoDia(Date.now());
  const { id, pergunta } = useMemo(() => { const s = somDoDia(dia); return { id: s.id, pergunta: montaPergunta(s.id, 0, s.sorteio) }; }, [dia]);
  const [som, setSom] = useState<Som | null>(null);
  useEffect(() => { let vale = true; prepara(id).then((s) => { if (vale) setSom(s); }, () => {}); return () => { vale = false; }; }, [id]);
  const a = porId[id], marcou = e.somDoDia?.dia === dia ? e.somDoDia.marcou : null;
  const responde = (op: string) => {
    const m = ACHADOS.find((x) => x.nome === op)!.id;
    mudaExtras({ somDoDia: { dia, marcou: m } });
    registra({ em: Date.now(), achado: id, passo: 0, certa: m === id, marcou: m });
  };
  return (
    <section className="som-do-dia" data-cat={a.categoria}>
      <h1>{marcou === null ? "Que som é este?" : marcou === id ? "Você acertou o som do dia" : "O som do dia era outro"}</h1>
      <div className="tira">
        <Diafragma tocando={chave === "dia"} categoria={a.categoria} rotulo="o som do dia" aoTocar={() => { if (chave === "dia") para(); else if (som) void toca("dia", som); }} />
        {som ? <Fonograma som={som} chave="dia" categoria={a.categoria} cego={marcou === null} /> : <div className="espera" />}
      </div>
      <ErroSom />
      {marcou === null ? (
        <ul className="opcoes em-linha">{pergunta.opcoes.map((op) => <li key={op}><button onClick={() => responde(op)}><span>{op}</span></button></li>)}</ul>
      ) : (
        <p className="resposta-dia"><strong>{a.nome}.</strong> {marcou !== id && `Você marcou ${porId[marcou].nome}. `}{a.caracteristicas} <a href={`#/biblioteca/${id}`}>Entender este som</a></p>
      )}
    </section>
  );
}
