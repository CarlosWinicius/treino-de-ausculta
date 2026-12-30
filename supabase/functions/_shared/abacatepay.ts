/* Tudo o que é próprio da AbacatePay fica aqui. Para trocar de serviço, basta outro arquivo com as mesmas funções. */
const API = "https://api.abacatepay.com/v2";
/** Chave pública da documentação, igual para todas as contas. Só confere a integridade: quem prova a origem é o segredo. */
const CHAVE_PUBLICA = "t9dXRhHHo3yDEj5pVDYz0frf7q6bMKyMRmxxCPIPp3RCplBfXRxqlC6ZpiWmOqj4L63qEaeUOtrCI8P0VMUgo6iIga2ri9ogaHFs0WIIywSMg0q7RmBfybe1E5XJcfC4IW3alNqym0tXoAKkzvfEjZxV6bE0oG2zJrNNYmUCKZyV0KZ3JS8Votf9EAWWYdiDkMkpbMdPggfh1EqHlVkMiTady6jOR3hyzGEHrIz2Ret0xHKMbiqkr9HS1JhNHDX9";

export interface Aviso { id: string; tipo: string; checkout: string | null; externa: string | null; pagamento: string | null; centavos: number | null; quando: string | null }

const bytes = (t: string) => new TextEncoder().encode(t);
/** Compara sem revelar, pelo tempo de resposta, quantas letras estavam certas. */
async function iguais(a: string, b: string) {
  const h = async (t: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(t)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}
export async function assina(corpo: string) {
  const k = await crypto.subtle.importKey("raw", bytes(CHAVE_PUBLICA), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", k, bytes(corpo)))));
}

/** Traduz o aviso e descarta nome, CPF e cartão. */
export function traduz(e: any): Aviso {
  const { subscription: s, checkout: c, payment: p } = e.data ?? {};
  const base = { id: e.id, checkout: c?.id ?? null, externa: s?.id ?? null, pagamento: null, centavos: null };
  switch (e.event) {
    // checkout.completed também chega a cada cobrança, e fica de fora para não contar em dobro.
    case "subscription.completed": case "subscription.renewed":
      return { ...base, tipo: "pago", pagamento: p?.id ?? null, centavos: p?.paidAmount ?? null, quando: p?.updatedAt ?? null };
    case "subscription.cancelled": return { ...base, tipo: "cancelado", quando: s?.canceledAt ?? s?.updatedAt ?? null };
    case "checkout.refunded": case "checkout.lost": return { ...base, tipo: "devolvido", quando: c?.updatedAt ?? null };
    case "checkout.disputed":
      return { ...base, tipo: c?.status === "PAID" ? "disputa_ganha" : c?.status === "REFUNDED" ? "devolvido" : "disputa", quando: c?.updatedAt ?? null };
    default: return { ...base, tipo: e.event, quando: s?.updatedAt ?? c?.updatedAt ?? null };
  }
}

export async function recebe(pedido: Request, amb: { segredo: string; teste: boolean; aplica: (a: Aviso) => Promise<string> }): Promise<Response> {
  if (pedido.method !== "POST") return new Response("método não aceito", { status: 405 });
  const segredo = pedido.headers.get("x-webhook-secret"), assinatura = pedido.headers.get("x-webhook-signature"), corpo = await pedido.text();
  if (!amb.segredo || !segredo || !(await iguais(segredo, amb.segredo))) return new Response("não autorizado", { status: 401 });
  if (!assinatura || !(await iguais(assinatura, await assina(corpo)))) return new Response("assinatura inválida", { status: 401 });
  let e: any;
  try { e = JSON.parse(corpo); } catch { return new Response("corpo ilegível", { status: 400 }); }
  if (typeof e?.id !== "string" || typeof e?.event !== "string") return new Response("aviso não reconhecido", { status: 400 });
  // Pagamento de mentira não libera acesso de verdade.
  if (e.devMode !== amb.teste) return new Response("ambiente diferente", { status: 200 });
  try { return new Response(await amb.aplica(traduz(e)), { status: 200 }); }
  catch (erro) {
    // Com erro 500 o mesmo aviso é mandado de novo.
    console.error("aviso", e.id, e.event, (erro as Error).message);
    return new Response("não processado", { status: 500 });
  }
}

export function abacate(chave: string, busca: typeof fetch = fetch) {
  const chama = async (rota: string, corpo: object) => {
    const r = await busca(API + rota, { method: "POST", headers: { authorization: `Bearer ${chave}`, "content-type": "application/json" }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => null) as any;
    if (!r.ok || !j?.data) throw new Error(`AbacatePay ${rota}: ${r.status} ${typeof j?.error === "string" ? j.error : ""}`);
    return j.data;
  };
  return {
    abre: async (produto: string, volta: string, metodos: string[]) => {
      const d = await chama("/subscriptions/create", { items: [{ id: produto, quantity: 1 }], methods: metodos, externalId: crypto.randomUUID(), returnUrl: `${volta}#/planos`, completionUrl: `${volta}#/conta` });
      return { id: d.id as string, url: d.url as string };
    },
    cancela: async (externa: string) => {
      try { await chama("/subscriptions/cancel", { id: externa }); }
      catch (e) { if (!/not active/i.test((e as Error).message)) throw e; } // Já estava cancelada lá.
    },
  };
}
