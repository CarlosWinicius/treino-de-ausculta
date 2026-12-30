import { expect, it, vi } from "vitest";
import { abacate, assina, recebe, traduz, type Aviso } from "../../supabase/functions/_shared/abacatepay";
import { atende, type Servicos } from "../../supabase/functions/_shared/assinatura";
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

const evento = (event: string, data: object, resto = {}) => ({ id: "log_1", event, apiVersion: 2, devMode: true, data, ...resto });
const paga = evento("subscription.completed", {
  subscription: { id: "subs_1", status: "ACTIVE" }, customer: { name: "Ana", email: "ana@exemplo.com", taxId: "529.***" },
  checkout: { id: "bill_1", status: "PAID", updatedAt: "2027-01-02T10:00:00.000Z" }, payment: { id: "card_1", paidAmount: 4900, updatedAt: "2027-01-02T10:00:01.000Z" },
});
async function manda(corpo: unknown, { segredo = "s3gredo", assinatura = "", teste = true } = {}) {
  const aplica = vi.fn(async (_: Aviso) => "pago"), t = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  const pedido = new Request("https://x.test", { method: "POST", headers: { "x-webhook-secret": segredo, "x-webhook-signature": assinatura || await assina(t) }, body: t });
  return { status: (await recebe(pedido, { segredo: "s3gredo", teste, aplica })).status, aplica };
}
it("o aviso de pagamento só passa com segredo, assinatura e ambiente certos, e sem dados pessoais", async () => {
  const ok = await manda(paga);
  expect(ok.status).toBe(200);
  expect(ok.aplica).toHaveBeenCalledWith({ id: "log_1", tipo: "pago", checkout: "bill_1", externa: "subs_1", pagamento: "card_1", centavos: 4900, quando: "2027-01-02T10:00:01.000Z" });
  for (const [r, s] of [[await manda(paga, { segredo: "outro" }), 401], [await manda(paga, { assinatura: "AAAA" }), 401], [await manda("{"), 400], [await manda(paga, { teste: false }), 200]] as const) { expect(r.status).toBe(s); expect(r.aplica).not.toHaveBeenCalled(); }
});
it("traduz cancelamento, reembolso e as fases da disputa", () => {
  const c = (status: string) => ({ checkout: { id: "bill_1", status, updatedAt: "2027-02-01T00:00:00.000Z" } });
  expect(traduz(evento("subscription.cancelled", { subscription: { id: "subs_1", canceledAt: "2027-02-01T00:00:00.000Z" } }))).toMatchObject({ tipo: "cancelado", checkout: null, externa: "subs_1" });
  expect(["UNDER_DISPUTE", "PAID", "REFUNDED"].map((s) => traduz(evento("checkout.disputed", c(s))).tipo)).toEqual(["disputa", "disputa_ganha", "devolvido"]);
  expect(traduz(evento("checkout.refunded", c("REFUNDED"))).tipo).toBe("devolvido");
  expect(traduz(evento("checkout.completed", c("PAID"))).tipo).toBe("checkout.completed");
});

function servicos(m: Partial<Servicos> = {}) {
  return { quem: vi.fn(async (t: string) => (t === "bom" ? "ana@exemplo.com" : null)), valida: vi.fn(async () => null), vagas: vi.fn(async () => 3), abre: vi.fn(async () => ({ id: "bill_9", url: "https://pagar.test" })), guarda: vi.fn(async () => {}), cancela: vi.fn(async () => {}), marcaCancelada: vi.fn(async () => {}), ...m };
}
const pede = async (s: Servicos, corpo: object, token = "bom") => { const r = await atende(new Request("https://x.test", { method: "POST", headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(corpo) }), s); return [r.status, await r.json()]; };
it("abre o pagamento só com login, no preço mostrado, e sem assinatura em dobro", async () => {
  const s = servicos();
  expect(await pede(s, { acao: "assinar", plano: "fundador" })).toEqual([200, { url: "https://pagar.test" }]);
  expect(s.guarda).toHaveBeenCalledWith({ checkout: "bill_9", email: "ana@exemplo.com", fundador: true });
  const ativa = { id: "a1", externa: "subs_1", renova: true };
  for (const [x, corpo, token, status] of [[servicos(), { acao: "assinar", plano: "fundador" }, "ruim", 401], [servicos({ vagas: async () => 0 }), { acao: "assinar", plano: "fundador" }, "bom", 409], [servicos({ valida: async () => ativa }), { acao: "assinar", plano: "fundador" }, "bom", 409]] as const) {
    expect((await pede(x, corpo, token))[0]).toBe(status); expect(x.abre).not.toHaveBeenCalled();
  }
  const c = servicos({ valida: async () => ativa });
  expect((await pede(c, { acao: "cancelar" }))[0]).toBe(200); expect(c.cancela).toHaveBeenCalledWith("subs_1"); expect(c.marcaCancelada).toHaveBeenCalledWith("a1");
  const f = servicos({ valida: async () => ativa, cancela: async () => { throw new Error("fora do ar"); } });
  expect((await pede(f, { acao: "cancelar" }))[0]).toBe(502); expect(f.marcaCancelada).not.toHaveBeenCalled();
});
it("chama a AbacatePay no formato da documentação", async () => {
  const busca = vi.fn(async (_u: any, _o: any) => new Response(JSON.stringify({ data: { id: "bill_1", url: "https://app.abacatepay.com/pay/bill_1" }, success: true, error: null })));
  await abacate("abc_dev_x", busca as unknown as typeof fetch).abre("prod_1", "https://site.test/", ["CARD"]);
  const [u, o] = busca.mock.calls[0];
  expect(u).toBe("https://api.abacatepay.com/v2/subscriptions/create");
  expect(o.headers.authorization).toBe("Bearer abc_dev_x");
  expect(JSON.parse(o.body)).toMatchObject({ items: [{ id: "prod_1", quantity: 1 }], methods: ["CARD"], completionUrl: "https://site.test/#/conta" });
});
