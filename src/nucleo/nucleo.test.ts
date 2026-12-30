import { describe, expect, it } from "vitest";
import { ACHADOS, PARES, porId } from "../conteudo";
import { SINTESE } from "../audio/sintese";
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
