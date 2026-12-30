/* Confere o aviso da Hotmart e guarda só o necessário: nome, CPF, telefone e endereço são descartados. */
export interface Ambiente { hottok: string; produto: string; aplica: (aviso: Record<string, unknown>) => Promise<string> }

const data = (x: unknown) => {
  if (x === undefined || x === null) return null;
  const d = new Date(x as number | string);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

/** Compara sem revelar, pelo tempo de resposta, quantas letras estavam certas. */
async function iguais(a: string, b: string) {
  const h = async (t: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
}

export function resume(e: any) {
  const d = e.data ?? {}, c = d.purchase ?? {}, valor = c.price?.value;
  return {
    id: e.id, evento: e.event,
    assinante: d.subscription?.subscriber?.code ?? d.subscriber?.code ?? null,
    transacao: c.transaction ?? null,
    email: d.buyer?.email ?? d.subscriber?.email ?? null,
    centavos: typeof valor === "number" ? Math.round(valor * 100) : null,
    aprovado_em: data(c.approved_date),
    proxima_cobranca: data(c.date_next_charge),
    cancelado_em: data(d.cancellation_date),
  };
}

export async function atende(pedido: Request, amb: Ambiente): Promise<Response> {
  if (pedido.method !== "POST") return new Response("método não aceito", { status: 405 });
  const recebido = pedido.headers.get("x-hotmart-hottok");
  if (!amb.hottok || !amb.produto || !recebido || !(await iguais(recebido, amb.hottok))) return new Response("não autorizado", { status: 401 });
  let e: any;
  try { e = await pedido.json(); } catch { return new Response("corpo ilegível", { status: 400 }); }
  if (typeof e?.id !== "string" || typeof e?.event !== "string") return new Response("aviso não reconhecido", { status: 400 });
  // A mesma conta da Hotmart pode vender outros produtos.
  if (String(e.data?.product?.id) !== amb.produto) return new Response("outro produto", { status: 200 });
  try { return new Response(await amb.aplica(resume(e)), { status: 200 }); }
  catch (erro) {
    // Com erro 500 a Hotmart manda o mesmo aviso de novo.
    console.error("aviso", e.id, e.event, (erro as Error).message);
    return new Response("não processado", { status: 500 });
  }
}
