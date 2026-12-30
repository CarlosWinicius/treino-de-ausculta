import { useSyncExternalStore } from "react";
import { ACHADOS, porId } from "../conteudo";
import amostra from "../conteudo/amostra.json";
import { casoPorId } from "../conteudo/casos";
import { VENDA } from "../venda";

/* Com a assinatura fechada, tudo fica aberto. Com ela aberta, quem não assina recebe a amostra,
   e os textos pagos nem vêm no site: chegam do servidor depois do login. */
export interface Item { id: string; tipo: "achado" | "caso"; dados: object }
interface Guardado { ate: number; itens: Item[] }

const CHAVE = "ausculta-assinante";
let tudo = !VENDA.aberta;
const ouvintes = new Set<() => void>();
const avisa = () => ouvintes.forEach((f) => f());

export const completo = () => tudo;
export const useCompleto = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, completo);
export const solto = (id: string) => tudo || amostra.sons.includes(id);
export const casoSolto = (id: string) => tudo || amostra.casos.includes(id);
export const trilhaSolta = (id: string) => tudo || id === amostra.trilha;
/** Com a assinatura aberta, o som do dia sai da amostra: é o mesmo para todos. */
export const sonsDoDia = () => (VENDA.aberta ? amostra.sons : ACHADOS.map((a) => a.id));

/** Encaixa os textos pagos no lugar dos resumos. Sem o conteúdo inteiro, nada é liberado. */
export function libera(itens: Item[], ate: number, guarda = true) {
  for (const { id, tipo, dados } of itens) {
    const alvo = (tipo === "achado" ? porId : casoPorId)[id];
    if (alvo) { Object.assign(alvo, dados); delete (alvo as { trancado?: boolean }).trancado; }
  }
  if ([...Object.values(porId), ...Object.values(casoPorId)].some((x) => (x as { trancado?: boolean }).trancado)) return false;
  if (guarda) try { localStorage.setItem(CHAVE, JSON.stringify({ ate, itens } satisfies Guardado)); } catch { /* sem espaço: baixa de novo na próxima visita */ }
  tudo = true; avisa();
  return true;
}
export function tranca() {
  try { localStorage.removeItem(CHAVE); } catch { /* modo privado */ }
  if (VENDA.aberta && tudo) { tudo = false; avisa(); }
}
/** Quem assina continua estudando sem internet até o fim do período pago. */
export function abreGuardado(agora = Date.now()) {
  if (!VENDA.aberta) return;
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as Guardado | null;
    if (g && g.ate > agora) libera(g.itens, g.ate, false); else tranca();
  } catch { /* cópia ilegível: baixa de novo depois do login */ }
}
