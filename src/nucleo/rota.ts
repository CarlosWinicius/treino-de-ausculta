import { useCallback, useEffect, useRef, useState } from "react";

/* Cada passo do histórico tem um número. Assim o botão voltar do celular devolve a tela
   como estava: rolagem, busca, resultado da sessão. Um toque em link abre a tela nova. */
interface Passo { id: number; de: string | null }
const rolagens = new Map<number, number>(), guardados = new Map<string, unknown>();
const novoId = () => Date.now() * 100 + Math.floor(Math.random() * 100);
const lido = () => (history.state as { ausculta?: Passo } | null)?.ausculta;
function grava(p: Passo) { history.replaceState({ ...history.state, ausculta: p }, ""); return p; }

let atual: Passo = { id: 0, de: null }, hash = "";
export function iniciaRota() {
  history.scrollRestoration = "manual";
  atual = lido() ?? grava({ id: novoId(), de: null });
  hash = location.hash;
}
/** Chamar a cada mudança de endereço, antes de desenhar a tela nova. */
export function trocaRota() {
  rolagens.set(atual.id, scrollY);
  atual = lido() ?? grava({ id: novoId(), de: hash });
  hash = location.hash;
}
export function rolaRota() { scrollTo(0, rolagens.get(atual.id) ?? 0); }

/** Link "Todos os sons": se a pessoa veio da lista, volta para o ponto em que estava nela. */
export function voltaPara(e: { preventDefault: () => void; currentTarget: HTMLAnchorElement }) {
  if (atual.de !== null && e.currentTarget.getAttribute("href") === atual.de) { e.preventDefault(); history.back(); }
}
/** Tocar de novo na seção aberta recomeça a tela. */
export function limpaRota() { for (const k of guardados.keys()) if (k.startsWith(`${atual.id}:`)) guardados.delete(k); }

/** Estado que sobrevive a sair da tela e voltar com o botão voltar. */
export function useGuardado<T>(nome: string, inicial: T) {
  const [k] = useState(() => `${atual.id}:${nome}`);
  const [v, muda] = useState<T>(() => (guardados.has(k) ? (guardados.get(k) as T) : inicial));
  useEffect(() => { guardados.set(k, v); }, [k, v]);
  return [v, muda] as const;
}

/** Evita que um toque duplo responda duas perguntas: diz se a tela já está parada há um instante. */
export function useCalma(mudou: unknown) {
  const desde = useRef(0);
  useEffect(() => { desde.current = performance.now(); }, [mudou]);
  return useCallback(() => performance.now() - desde.current > 300, []);
}

/** Leva o foco ao título e só rola se ele estiver fora da vista ou lá embaixo. */
export function mostraTitulo(h: HTMLElement | null) {
  if (!h) return;
  h.focus({ preventScroll: true });
  const y = h.getBoundingClientRect().top;
  if (y < 60 || y > innerHeight * 0.55) h.scrollIntoView({ block: "start" });
}
