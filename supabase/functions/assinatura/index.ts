import { createClient } from "npm:@supabase/supabase-js@2";
import { abacate } from "../_shared/abacatepay.ts";
import { atende } from "../_shared/assinatura.ts";

const env = (n: string) => { const v = Deno.env.get(n); if (!v) throw new Error(`falta ${n}`); return v; };
const banco = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const certo = <T>(r: { data: T; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data; };

Deno.serve((pedido) => atende(pedido, {
  quem: async (token) => {
    if (!token) return null;
    const { data } = await banco.auth.getUser(token);
    return data.user?.email_confirmed_at ? data.user.email!.toLowerCase() : null;
  },
  valida: async (email) => certo(await banco.from("assinaturas_validas").select("id,externa,renova").eq("email", email).eq("origem", "pagamento").order("ate", { ascending: false }).limit(1).maybeSingle()),
  vagas: async () => certo(await banco.rpc("vagas_fundador")) as number,
  abre: (fundador) => abacate(env("ABACATEPAY_CHAVE")).abre(env(fundador ? "ABACATEPAY_PRODUTO_FUNDADOR" : "ABACATEPAY_PRODUTO_NORMAL"), env("SITE"), env("ABACATEPAY_METODOS").split(",")),
  guarda: async (l) => { certo(await banco.from("assinaturas").insert({ ...l, origem: "pagamento" })); },
  cancela: (externa) => abacate(env("ABACATEPAY_CHAVE")).cancela(externa),
  marcaCancelada: async (id) => { certo(await banco.from("assinaturas").update({ cancelada_em: new Date().toISOString() }).eq("id", id).is("cancelada_em", null)); },
}));
