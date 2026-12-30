import { useSyncExternalStore } from "react";
import { ACHADOS, porId, type Categoria } from "../conteudo";
import { solto } from "./acesso";
import { embaralha, type Passo, type Sorteio } from "./perguntas";

export interface Resposta { em: number; achado: string; passo: Passo; certa: boolean; marcou: string }
export interface Cartao { caixa: number; vence: number }
export interface Progresso { versao: 1; respostas: Resposta[]; cartoes: Record<string, Cartao> }

export const DIA = 86_400_000;
/** Dias até a próxima revisão em cada caixa. Errar volta para a primeira. */
export const INTERVALOS = [0, 1, 3, 7, 14, 30];
const LIMITE = 5000;
const CHAVE = "ausculta-progresso";

export const vazio = (): Progresso => ({ versao: 1, respostas: [], cartoes: {} });

export const inicioDoDia = (t: number) => new Date(t).setHours(0, 0, 0, 0);

export function agenda(c: Cartao | undefined, acertou: boolean, agora: number): Cartao {
  if (!acertou) return { caixa: 0, vence: agora };
  // Acertar de novo antes do prazo não empurra a revisão para mais longe.
  if (c && c.vence > agora) return c;
  const caixa = Math.min((c?.caixa ?? 0) + 1, INTERVALOS.length - 1);
  const d = new Date(inicioDoDia(agora));
  d.setDate(d.getDate() + INTERVALOS[caixa]);
  return { caixa, vence: d.getTime() };
}

/** Sessão: primeiro o que venceu, depois sons novos, depois o que vence antes. */
export function montaSessao(p: Progresso, cat: Categoria | "misto", agora: number, tamanho = 10, r: Sorteio = Math.random, so?: string[]): string[] {
  const ids = embaralha((so ?? ACHADOS.filter((a) => cat === "misto" || a.categoria === cat).map((a) => a.id)).filter(solto), r);
  const grupo = (id: string) => { const c = p.cartoes[id]; return !c ? 1 : c.vence <= agora ? 0 : 2; };
  const vence = (id: string) => p.cartoes[id]?.vence ?? 0;
  const escolhidos = ids
    .sort((a, b) => grupo(a) - grupo(b) || (grupo(a) === 1 ? 0 : vence(a) - vence(b)))
    .slice(0, tamanho);
  return embaralha(escolhidos, r);
}

export const vencidos = (p: Progresso, agora: number) =>
  Object.entries(p.cartoes).filter(([id, c]) => solto(id) && c.vence <= agora).length;

export function confusoes(p: Progresso) {
  const m = new Map<string, { achado: string; marcou: string; vezes: number }>();
  for (const r of p.respostas) {
    if (r.passo !== 0 || r.certa) continue;
    const k = `${r.achado}|${r.marcou}`, x = m.get(k) ?? { achado: r.achado, marcou: r.marcou, vezes: 0 };
    x.vezes++; m.set(k, x);
  }
  return [...m.values()].sort((a, b) => b.vezes - a.vezes);
}

export function acertoPorAchado(p: Progresso, id: string) {
  const l = p.respostas.filter((r) => r.achado === id && r.passo === 0);
  return { certas: l.filter((r) => r.certa).length, total: l.length };
}

export function porDia(p: Progresso, agora: number, dias = 14) {
  const conta = new Map<number, { certas: number; total: number }>();
  for (const r of p.respostas) {
    const d = inicioDoDia(r.em), x = conta.get(d) ?? { certas: 0, total: 0 };
    x.total++; if (r.certa) x.certas++; conta.set(d, x);
  }
  return Array.from({ length: dias }, (_, i) => {
    const d = new Date(inicioDoDia(agora));
    d.setDate(d.getDate() - (dias - 1 - i));
    return { dia: d.getTime(), ...(conta.get(d.getTime()) ?? { certas: 0, total: 0 }) };
  });
}

/* ---------- armazenamento no navegador ---------- */
export function valida(p: any): Progresso | null {
  if (p?.versao !== 1 || !Array.isArray(p.respostas) || typeof p.cartoes !== "object" || !p.cartoes) return null;
  return {
    versao: 1,
    respostas: p.respostas.filter((r: Resposta) => r && r.achado in porId && Number.isFinite(r.em)),
    cartoes: Object.fromEntries(Object.entries(p.cartoes as Record<string, Cartao>).filter(([id, c]) => id in porId && Number.isFinite(c?.caixa) && Number.isFinite(c?.vence))),
  };
}
function le(): Progresso {
  try {
    return valida(JSON.parse(localStorage.getItem(CHAVE) ?? "null")) ?? vazio();
  } catch { /* dado ausente ou ilegível: começa do zero */ }
  return vazio();
}
let atual: Progresso | undefined;
const ouvintes = new Set<() => void>();
export const progresso = () => (atual ??= le());
export function grava(p: Progresso) {
  atual = p;
  try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* sem espaço ou modo privado */ }
  ouvintes.forEach((f) => f());
}
export const ouveProgresso = (f: () => void) => { ouvintes.add(f); };
export const useProgresso = () =>
  useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, progresso);

export const registra = (r: Resposta) => {
  const p = progresso();
  grava({ ...p, respostas: [...p.respostas, r].slice(-LIMITE) });
};
export const conclui = (id: string, acertou: boolean, agora: number) => {
  const p = progresso();
  grava({ ...p, cartoes: { ...p.cartoes, [id]: agenda(p.cartoes[id], acertou, agora) } });
};
export const restaura = (x: unknown) => { const p = valida(x); if (p) grava(p); return !!p; };
export const zera = () => grava(vazio());
