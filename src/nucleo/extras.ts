import { useSyncExternalStore } from "react";
import { ACHADOS, porId, type Categoria } from "../conteudo";
import { CASOS } from "../conteudo/casos";
import { solto, sonsDoDia } from "./acesso";
import { inicioDoDia, progresso, restaura, type Progresso } from "./progresso";
import { embaralha, type Sorteio } from "./perguntas";

export interface ItemProva { id: string; marcou: string | null }
export interface Prova { em: number; filtro: Categoria | "misto"; segundos: number; itens: ItemProva[] }
export interface Extras {
  versao: 1;
  meta: number;
  ouvidos: string[];
  casos: Record<string, { em: number; achado: boolean; diagnostico: boolean }>;
  provas: Prova[];
  somDoDia: { dia: number; marcou: string } | null;
  /** Quando a pessoa apagou o progresso, para outro aparelho não trazê-lo de volta. */
  zeradoEm: number;
}

const CHAVE = "ausculta-extras";
export const METAS = [5, 10, 20, 30];
export const extrasVazios = (): Extras => ({ versao: 1, meta: 10, ouvidos: [], casos: {}, provas: [], somDoDia: null, zeradoEm: 0 });

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

/** Aceita dado incompleto ou de versão antiga e descarta o que não reconhece. */
export function leExtras(x: unknown): Extras {
  const v = extrasVazios();
  if (!objeto(x)) return v;
  const casos = objeto(x.casos) ? (x.casos as Extras["casos"]) : {};
  const dia = x.somDoDia as Extras["somDoDia"];
  return {
    versao: 1,
    meta: METAS.includes(x.meta as number) ? (x.meta as number) : v.meta,
    ouvidos: Array.isArray(x.ouvidos) ? x.ouvidos.filter((i) => i in porId) : [],
    casos: Object.fromEntries(CASOS.filter((c) => objeto(casos[c.id])).map((c) => [c.id, casos[c.id]])),
    provas: Array.isArray(x.provas) ? (x.provas as Prova[]).filter((p) => objeto(p) && Number.isFinite(p.em) && Array.isArray(p.itens) && p.itens.length > 0 && p.itens.every((i) => objeto(i) && (i.id as string) in porId)) : [],
    somDoDia: objeto(dia) && Number.isFinite(dia.dia) && (dia.marcou as string) in porId ? dia : null,
    zeradoEm: Number.isFinite(x.zeradoEm) ? (x.zeradoEm as number) : 0,
  };
}

let atual: Extras | undefined;
const ouvintes = new Set<() => void>();
export const extras = () => (atual ??= (() => { try { return leExtras(JSON.parse(localStorage.getItem(CHAVE) ?? "null")); } catch { return extrasVazios(); } })());
export function mudaExtras(m: Partial<Extras>) {
  atual = { ...extras(), ...m };
  try { localStorage.setItem(CHAVE, JSON.stringify(atual)); } catch { /* sem espaço ou modo privado */ }
  ouvintes.forEach((f) => f());
}
export const useExtras = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, extras);
export const marcaOuvido = (id: string) => { if (!extras().ouvidos.includes(id)) mudaExtras({ ouvidos: [...extras().ouvidos, id] }); };

/* ---------- cálculos ---------- */
export type Nivel = "novo" | "aprendendo" | "firme";
/** Firme: acertou em pelo menos duas revisões, em dias diferentes. */
export const nivel = (p: Progresso, id: string): Nivel => { const c = p.cartoes[id]; return !c ? "novo" : c.caixa >= 2 ? "firme" : "aprendendo"; };

export const sonsHoje = (p: Progresso, agora: number) => p.respostas.filter((r) => r.passo === 0 && r.em >= inicioDoDia(agora)).length;

/** Dias seguidos com treino. Hoje sem treino ainda não quebra a sequência. */
export function sequencia(p: Progresso, agora: number) {
  const dias = new Set(p.respostas.map((r) => inicioDoDia(r.em))), d = new Date(inicioDoDia(agora));
  if (!dias.has(d.getTime())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (dias.has(d.getTime())) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function sorteioFixo(semente: number): Sorteio {
  let s = semente >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** O mesmo som para todos no mesmo dia, sem repetir até acabar o acervo. */
export function somDoDia(agora: number) {
  const d = new Date(agora), n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000), ids = sonsDoDia(), t = ids.length;
  return { id: embaralha(ids, sorteioFixo(Math.floor(n / t) + 7))[n % t], sorteio: sorteioFixo(n) };
}

export function montaProva(filtro: Categoria | "misto", tamanho: number, r: Sorteio = Math.random) {
  const ids = ACHADOS.filter((a) => solto(a.id) && (filtro === "misto" || a.categoria === filtro)).map((a) => a.id);
  return embaralha(ids, r).slice(0, tamanho);
}
export const acertos = (p: Prova) => p.itens.filter((i) => i.id === i.marcou).length;

/* ---------- cópia de segurança ---------- */
export const geraCopia = () => JSON.stringify({ app: "ausculta", versao: 1, progresso: progresso(), extras: extras() });
export function restauraCopia(texto: string) {
  const c = JSON.parse(texto);
  if (c?.app !== "ausculta" || !restaura(c.progresso)) throw new Error("arquivo não reconhecido");
  mudaExtras(leExtras(c.extras));
}
