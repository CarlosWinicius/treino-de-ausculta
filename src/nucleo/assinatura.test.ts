import { expect, it, vi } from "vitest";
import { atende } from "../../supabase/functions/hotmart/aviso";
import { le, pendencias, resumo } from "../../venda.vite";
import amostra from "../conteudo/amostra.json";
import { porId } from "../conteudo";
import { casoPorId } from "../conteudo/casos";
import { PRIMEIROS } from "../conteudo/trilhas";
import { VENDA } from "../venda";
import { extrasVazios } from "./extras";
import { mescla, type Tudo } from "./mescla";
import { vazio } from "./progresso";

it("a amostra se sustenta sozinha", () => {
  expect(PRIMEIROS.sons).toHaveLength(10);
  expect(amostra.sons.every((id) => id in porId)).toBe(true);
  for (const id of amostra.casos) for (const s of [casoPorId[id].achado, casoPorId[id].categoria === "cardiaco" ? "nl" : "mv", ...Object.values(casoPorId[id].sons).map((x) => x[0])]) expect(amostra.sons).toContain(s);
});
it("o resumo público não leva os textos pagos", () => {
  for (const t of ["achados", "casos"] as const) for (const x of le(t)) {
    const r = JSON.stringify(resumo(t, x)), pago = !(t === "achados" ? amostra.sons : amostra.casos).includes(x.id);
    for (const campo of t === "achados" ? ["caracteristicas", "causas"] : ["historia", "porque"]) expect(r.includes(JSON.stringify(x[campo]))).toBe(!pago);
  }
});
it("a assinatura não abre com pendência", () => {
  expect(pendencias(VENDA, [null, "Dra. X"]).join()).toContain("a revisão clínica de 1 itens");
  if (VENDA.aberta) expect(pendencias(VENDA, ["Dra. X"])).toEqual([]);
});

const lado = (respostas: [number, string][], cartoes: Tudo["progresso"]["cartoes"], extras = {}): Tudo => ({
  progresso: { ...vazio(), respostas: respostas.map(([em, achado]) => ({ em, achado, passo: 0, certa: true, marcou: achado })), cartoes },
  extras: { ...extrasVazios(), ...extras },
});
it("junta o estudo de dois aparelhos sem repetir, e a revisão segue o treino mais recente", () => {
  const a = lado([[1, "nl"], [5, "b3"]], { nl: { caixa: 1, vence: 9 }, b3: { caixa: 0, vence: 5 } }, { ouvidos: ["nl"] });
  const b = lado([[1, "nl"], [3, "b3"], [7, "nl"]], { nl: { caixa: 2, vence: 20 }, b3: { caixa: 3, vence: 90 } }, { ouvidos: ["b3"] });
  for (const m of [mescla(a, b), mescla(b, a)]) {
    expect(m.progresso.respostas.map((r) => r.em)).toEqual([1, 3, 5, 7]);
    expect(m.progresso.cartoes).toEqual({ nl: { caixa: 2, vence: 20 }, b3: { caixa: 0, vence: 5 } });
    expect([...m.extras.ouvidos].sort()).toEqual(["b3", "nl"]);
  }
});
it("o progresso apagado não volta de outro aparelho", () => {
  const velho = lado([[1, "nl"]], { nl: { caixa: 1, vence: 9 } }, { ouvidos: ["nl"], casos: { "desmaio-ladeira": { em: 1, achado: true, diagnostico: true } } });
  const m = mescla(lado([], {}, { zeradoEm: 4 }), velho);
  expect([m.progresso.respostas, m.progresso.cartoes, m.extras.casos, m.extras.ouvidos]).toEqual([[], {}, {}, []]);
});

const aviso = { id: "e1", event: "PURCHASE_APPROVED", data: { product: { id: 77 }, buyer: { email: "ana@exemplo.com", name: "Ana", document: "000" }, purchase: { transaction: "HP1", approved_date: 1798000000000, date_next_charge: 1829536000000, price: { value: 49 } }, subscription: { subscriber: { code: "S1" } } } };
const manda = (corpo: unknown, token = "segredo") => {
  const aplica = vi.fn(async () => "pago");
  const pedido = new Request("https://x.test", { method: "POST", headers: { "x-hotmart-hottok": token }, body: typeof corpo === "string" ? corpo : JSON.stringify(corpo) });
  return atende(pedido, { hottok: "segredo", produto: "77", aplica }).then((r) => ({ status: r.status, aplica }));
};
it("o aviso da Hotmart só passa com o token certo, do produto certo, e sem dados a mais", async () => {
  const ok = await manda(aviso);
  expect(ok.status).toBe(200);
  expect(ok.aplica).toHaveBeenCalledWith({ id: "e1", evento: "PURCHASE_APPROVED", assinante: "S1", transacao: "HP1", email: "ana@exemplo.com", centavos: 4900, aprovado_em: new Date(1798000000000).toISOString(), proxima_cobranca: new Date(1829536000000).toISOString(), cancelado_em: null });
  for (const [r, s] of [[await manda(aviso, "outro"), 401], [await manda("{"), 400], [await manda({ ...aviso, data: { product: { id: 1 } } }), 200]] as const) { expect(r.status).toBe(s); expect(r.aplica).not.toHaveBeenCalled(); }
  const vazio = await atende(new Request("https://x.test", { method: "POST", headers: { "x-hotmart-hottok": "" } }), { hottok: "", produto: "77", aplica: async () => "" });
  expect(vazio.status).toBe(401);
});
