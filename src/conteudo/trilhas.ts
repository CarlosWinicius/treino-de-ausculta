import type { Categoria } from ".";
import amostra from "./amostra.json";

/** Sem categoria quando mistura coração e pulmão. */
export interface Trilha { id: string; categoria?: Categoria; nome: string; objetivo: string; sons: string[] }

/** Trilha de entrada, com os sons da amostra grátis. */
export const PRIMEIROS: Trilha = { id: amostra.trilha, nome: "Primeiros sons", objetivo: "Reconhecer os dez sons que mais ajudam quem está começando.", sons: amostra.sons };

/** Cada achado aparece em uma destas trilhas, uma vez só, do mais simples ao mais difícil. */
export const TRILHAS: Trilha[] = [
  { id: "bulhas", categoria: "cardiaco", nome: "Bulhas e ritmo", objetivo: "Achar B1 e B2, perceber bulhas a mais e notar quando o ritmo é irregular.", sons: ["nl", "dfis", "dfix", "b3", "b4", "fa"] },
  { id: "sistolicos", categoria: "cardiaco", nome: "Sopros sistólicos", objetivo: "Separar os sopros entre B1 e B2 pelo formato e pelo local.", sons: ["eao", "im", "civ", "pvm"] },
  { id: "diastolicos", categoria: "cardiaco", nome: "Sopros diastólicos, contínuos e atrito", objetivo: "Reconhecer o que soa depois de B2 e o que ocupa o ciclo inteiro.", sons: ["iao", "em", "pca", "atp"] },
  { id: "respiracao", categoria: "pulmonar", nome: "Sons respiratórios de base", objetivo: "Saber como soa o normal em cada região antes de procurar ruídos a mais.", sons: ["mv", "traq", "mvd", "tub"] },
  { id: "continuos", categoria: "pulmonar", nome: "Sibilos, roncos e estridor", objetivo: "Diferenciar os ruídos musicais pelo tom e pela fase da respiração.", sons: ["sib", "ron", "est", "gra"] },
  { id: "estertores", categoria: "pulmonar", nome: "Estertores e atrito pleural", objetivo: "Diferenciar os ruídos que estalam, borbulham ou rangem.", sons: ["ef", "eg", "efb", "atpl"] },
];
export const trilhaPorId: Record<string, Trilha> = Object.fromEntries([PRIMEIROS, ...TRILHAS].map((t) => [t.id, t]));
