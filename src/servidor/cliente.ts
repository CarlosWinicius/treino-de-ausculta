import { createClient } from "@supabase/supabase-js";
import { VENDA } from "../venda";

/* Arquivo carregado só quando alguém usa a conta ou a lista de espera. */
export const cliente = createClient(VENDA.servidor.url!, VENDA.servidor.chave!, {
  auth: { storageKey: "ausculta-conta", detectSessionInUrl: false },
});
