import { createClient } from "npm:@supabase/supabase-js@2";
import { atende } from "./aviso.ts";

const banco = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve((pedido) => atende(pedido, {
  hottok: Deno.env.get("HOTMART_HOTTOK") ?? "",
  produto: Deno.env.get("HOTMART_PRODUTO") ?? "",
  aplica: async (a) => {
    const { data, error } = await banco.rpc("aplica_aviso_hotmart", { a });
    if (error) throw new Error(error.message);
    return data as string;
  },
}));
