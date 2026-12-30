import { createClient } from "npm:@supabase/supabase-js@2";
import { recebe } from "../_shared/abacatepay.ts";

const banco = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve((pedido) => recebe(pedido, {
  segredo: Deno.env.get("ABACATEPAY_SEGREDO") ?? "",
  teste: (Deno.env.get("ABACATEPAY_CHAVE") ?? "").startsWith("abc_dev_"),
  aplica: async (a) => {
    const { data, error } = await banco.rpc("aplica_aviso", { a });
    if (error) throw new Error(error.message);
    return data as string;
  },
}));
