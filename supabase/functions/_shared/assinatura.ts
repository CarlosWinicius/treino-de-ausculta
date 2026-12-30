/* Abre a página de pagamento e cancela a renovação, sempre para quem está logado. */
export interface Servicos {
  quem: (token: string) => Promise<string | null>;
  valida: (email: string) => Promise<{ id: string; externa: string | null; renova: boolean } | null>;
  vagas: () => Promise<number>;
  abre: (fundador: boolean) => Promise<{ id: string; url: string }>;
  guarda: (l: { checkout: string; email: string; fundador: boolean }) => Promise<void>;
  cancela: (externa: string) => Promise<void>;
  marcaCancelada: (id: string) => Promise<void>;
}
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type, x-client-info" };
const responde = (status: number, corpo: object) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "content-type": "application/json" } });

export async function atende(pedido: Request, s: Servicos): Promise<Response> {
  if (pedido.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (pedido.method !== "POST") return responde(405, { erro: "metodo" });
  try {
    const email = await s.quem((pedido.headers.get("authorization") ?? "").replace(/^Bearer /i, ""));
    if (!email) return responde(401, { erro: "login" });
    const { acao, plano } = await pedido.json().catch(() => ({})) as { acao?: string; plano?: string };
    const atual = await s.valida(email);
    if (acao === "assinar") {
      if (atual?.renova) return responde(409, { erro: "ja-assina" });
      const fundador = (await s.vagas()) > 0;
      // A pessoa paga o preço que viu. Se as vagas acabaram nesse meio-tempo, ela vê o novo antes.
      if (plano !== (fundador ? "fundador" : "normal")) return responde(409, { erro: "preco-mudou" });
      const c = await s.abre(fundador);
      await s.guarda({ checkout: c.id, email, fundador });
      return responde(200, { url: c.url });
    }
    if (acao === "cancelar") {
      if (!atual?.renova || !atual.externa) return responde(409, { erro: "nada-a-cancelar" });
      await s.cancela(atual.externa);
      await s.marcaCancelada(atual.id);
      return responde(200, { ok: true });
    }
    return responde(400, { erro: "acao" });
  } catch (e) {
    console.error("assinatura", (e as Error).message);
    return responde(502, { erro: "servico" });
  }
}
