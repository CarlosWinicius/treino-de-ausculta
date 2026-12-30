import json from "./venda.json";

/** Tudo o que muda para abrir a assinatura fica em venda.json. Preços em reais por ano. */
export interface Venda {
  aberta: boolean;
  precos: { fundador: number | null; normal: number | null };
  vagasFundador: number;
  checkout: { fundador: string | null; normal: string | null };
  /** Página da Hotmart em que o assinante cancela a renovação. */
  cancelamento: string | null;
  /** Endereço e chave pública do projeto no Supabase. Nunca pôr aqui a chave secreta. */
  servidor: { url: string | null; chave: string | null };
  /** E-mail que responde pelos dados pessoais. Sem ele o site não coleta nenhum. */
  contato: string | null;
}
export const VENDA = json as Venda;
export const TEM_SERVIDOR = !!(VENDA.servidor.url && VENDA.servidor.chave && VENDA.contato);
