import { describe, expect, it } from "vitest";
import { ACHADOS, PARES, porId } from "../conteudo";
import { SINTESE } from "../audio/sintese";
import { CASOS, PONTOS } from "../conteudo/casos";
import { TRILHAS } from "../conteudo/trilhas";
import { acertos, extrasVazios, leExtras, montaProva, nivel, sequencia, somDoDia } from "./extras";
import { erradasPossiveis, montaPergunta, type Passo } from "./perguntas";
import { agenda, confusoes, DIA, inicioDoDia, montaSessao, porDia, vazio } from "./progresso";

const passos: Passo[] = [0, 1, 2];
const agora = new Date(2026, 5, 10, 15).getTime();

describe.each(ACHADOS.map((a) => [a.id, a] as const))("achado %s", (id, a) => {
  it("tem textos completos e referências válidas", () => {
    for (const t of [a.nome, a.caracteristicas, a.onde, a.causas]) expect(t.length).toBeGreaterThan(5);
    expect(a.fisiologia.length).toBeGreaterThan(0);
    expect(a.torax.marcas.length).toBeGreaterThan(0);
    for (const o of a.naoOferecerCom) expect(porId[o].naoOferecerCom).toContain(id);
  });
  it.each(passos)("monta 5 alternativas distintas no passo %i", (passo) => {
    expect(erradasPossiveis(a, passo)).not.toContain(montaPergunta(id, passo).certa);
    for (let i = 0; i < 20; i++) {
      const q = montaPergunta(id, passo);
      expect(new Set(q.opcoes).size).toBe(5);
      expect(q.opcoes).toContain(q.certa);
    }
  });
  it("não repete palavras do nome na resposta da última pergunta", () => {
    const palavras = (t: string) => (t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z]{6,}/g) ?? [])
      .filter((p) => !["normal", "pulmonar", "diminuido"].includes(p));
    const certa = palavras(a.perguntas.final.certa);
    expect(palavras(a.nome).filter((p) => certa.includes(p))).toEqual([]);
  });
  it("tem som audível, sem estouro, ou gravação com licença", () => {
    for (const g of a.gravacoes) for (const v of [g.origem, g.licenca, g.revisor]) expect(v).toBeTruthy();
    const s = SINTESE[id]();
    let pico = 0;
    for (const v of s.dados) { if (!Number.isFinite(v)) throw new Error("amostra inválida"); pico = Math.max(pico, Math.abs(v)); }
    expect(pico).toBeGreaterThan(0.1);
    expect(pico).toBeLessThanOrEqual(1);
    expect(s.eventos.length).toBeGreaterThan(0);
  });
});

it("pares de comparação apontam para achados da mesma categoria", () => {
  for (const p of PARES) expect(porId[p.a].categoria).toBe(porId[p.b].categoria);
});

describe("revisão espaçada", () => {
  it("avança uma caixa ao acertar e volta à primeira ao errar", () => {
    const c1 = agenda(undefined, true, agora);
    expect(c1).toEqual({ caixa: 1, vence: inicioDoDia(agora) + DIA });
    const c2 = agenda(c1, true, c1.vence);
    expect(c2.caixa).toBe(2);
    expect(agenda(c2, false, agora)).toEqual({ caixa: 0, vence: agora });
  });
  it("não avança quando se acerta antes do prazo", () => {
    const c = agenda(undefined, true, agora);
    expect(agenda(c, true, agora + 1000)).toBe(c);
  });
  it("põe os vencidos na sessão antes dos novos", () => {
    const p = vazio();
    p.cartoes = { nl: { caixa: 1, vence: agora - DIA }, b3: { caixa: 3, vence: agora + DIA } };
    const s = montaSessao(p, "cardiaco", agora, 5);
    expect(s).toContain("nl");
    expect(s).not.toContain("b3");
    expect(new Set(s).size).toBe(5);
    expect(s.every((id) => porId[id].categoria === "cardiaco")).toBe(true);
  });
  it("conta confusões e respostas por dia", () => {
    const p = vazio();
    p.respostas = [
      { em: agora, achado: "b3", passo: 0, certa: false, marcou: "b4" },
      { em: agora, achado: "b3", passo: 0, certa: false, marcou: "b4" },
      { em: agora - DIA, achado: "b3", passo: 0, certa: true, marcou: "b3" },
    ];
    expect(confusoes(p)).toEqual([{ achado: "b3", marcou: "b4", vezes: 2 }]);
    expect(porDia(p, agora).slice(-2).map((d) => [d.certas, d.total])).toEqual([[1, 1], [0, 2]]);
  });
});

it("as trilhas cobrem todos os achados uma única vez", () => {
  const sons = TRILHAS.flatMap((t) => t.sons);
  expect([...sons].sort()).toEqual(ACHADOS.map((a) => a.id).sort());
  for (const t of TRILHAS) for (const id of t.sons) expect(porId[id].categoria).toBe(t.categoria);
});

it.each(CASOS.map((c) => [c.id, c] as const))("caso %s usa pontos e sons que existem", (_id, c) => {
  const pontos = Object.keys(PONTOS[c.mapa]);
  expect(porId[c.achado].categoria).toBe(c.categoria);
  for (const [p, [som, v]] of Object.entries(c.sons)) { expect(pontos).toContain(p); expect(porId[som].categoria).toBe(c.categoria); expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(1); }
  for (const d of c.decisivos) expect(pontos).toContain(d);
  // O achado precisa ser audível em pelo menos um ponto decisivo.
  if (Object.keys(c.sons).length) expect(c.decisivos.some((d) => c.sons[d]?.[0] === c.achado && c.sons[d][1] === 1)).toBe(true);
  expect(new Set([c.diagnostico.certa, ...c.diagnostico.erradas]).size).toBe(4);
});

describe("som do dia, sequência e simulado", () => {
  it("o som do dia é estável no dia e não repete durante um ciclo do acervo", () => {
    expect(somDoDia(agora).id).toBe(somDoDia(agora + 3_600_000).id);
    const n0 = Math.ceil(agora / DIA / ACHADOS.length) * ACHADOS.length;
    const ids = ACHADOS.map((_, i) => { const d = new Date((n0 + i) * DIA); return somDoDia(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12).getTime()).id; });
    expect(new Set(ids).size).toBe(ACHADOS.length);
  });
  it("a sequência só quebra depois de um dia inteiro sem treino", () => {
    const p = vazio(), r = (em: number) => ({ em, achado: "b3", passo: 0 as const, certa: true, marcou: "b3" });
    p.respostas = [r(agora - 2 * DIA), r(agora - DIA)];
    expect(sequencia(p, agora)).toBe(2);
    expect(sequencia(p, agora + DIA)).toBe(0);
  });
  it("o nível firme pede duas revisões certas", () => {
    const p = vazio();
    p.cartoes = { b3: { caixa: 1, vence: 0 }, b4: { caixa: 2, vence: 0 } };
    expect([nivel(p, "b3"), nivel(p, "b4"), nivel(p, "nl")]).toEqual(["aprendendo", "firme", "novo"]);
  });
  it("a prova não repete sons e som pulado conta como erro", () => {
    const ids = montaProva("cardiaco", 10);
    expect(new Set(ids).size).toBe(10);
    expect(ids.every((id) => porId[id].categoria === "cardiaco")).toBe(true);
    expect(acertos({ em: 0, filtro: "misto", segundos: 0, itens: [{ id: "b3", marcou: "b3" }, { id: "b4", marcou: null }] })).toBe(1);
  });
  it("ignora dados inválidos ao ler uma cópia", () => {
    expect(leExtras("lixo")).toEqual(extrasVazios());
    expect(leExtras({ meta: 999, ouvidos: ["b3", "x"], provas: [{ em: 1, itens: [{ id: "x" }] }], somDoDia: { dia: 1, marcou: "x" } })).toEqual({ ...extrasVazios(), ouvidos: ["b3"] });
  });
});
