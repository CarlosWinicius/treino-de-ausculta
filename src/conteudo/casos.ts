import type { Categoria } from ".";

export type Vista = "anterior" | "posterior";
export interface Ponto { nome: string; x: number; y: number }

/* Coordenadas no desenho do tórax (300 x 345). */
export const PONTOS: Record<string, Record<string, Ponto>> = {
  coracao: {
    A: { nome: "Foco aórtico", x: 132, y: 130 },
    P: { nome: "Foco pulmonar", x: 168, y: 130 },
    AA: { nome: "Foco aórtico acessório", x: 168, y: 157 },
    T: { nome: "Foco tricúspide", x: 163, y: 195 },
    M: { nome: "Foco mitral", x: 206, y: 197 },
    axila: { nome: "Axila esquerda", x: 252, y: 180 },
    carotida: { nome: "Carótida direita", x: 137, y: 34 },
  },
  dorso: {
    apiceE: { nome: "Ápice esquerdo", x: 112, y: 72 },
    apiceD: { nome: "Ápice direito", x: 188, y: 72 },
    meioE: { nome: "Terço médio esquerdo", x: 128, y: 165 },
    meioD: { nome: "Terço médio direito", x: 172, y: 165 },
    baseE: { nome: "Base esquerda", x: 100, y: 258 },
    baseD: { nome: "Base direita", x: 200, y: 258 },
  },
  frente: {
    traqueia: { nome: "Traqueia", x: 150, y: 36 },
    apiceD: { nome: "Ápice direito", x: 104, y: 98 },
    apiceE: { nome: "Ápice esquerdo", x: 196, y: 98 },
    baseD: { nome: "Base direita", x: 94, y: 200 },
    baseE: { nome: "Base esquerda", x: 216, y: 200 },
  },
};

export interface Caso {
  id: string;
  ordem: number;
  categoria: Categoria;
  vista: Vista;
  mapa: keyof typeof PONTOS;
  queixa: string;
  paciente: string;
  historia: string;
  sinais: { pa?: string; fc: number; fr: number; temp: string; spo2: string };
  exame?: string;
  /** Achado que o caso ensina. */
  achado: string;
  /** Som e intensidade (0 a 1) em cada ponto. Fora da lista, a ausculta é normal. */
  sons: Record<string, [som: string, intensidade: number]>;
  /** Pontos que decidem o caso. */
  decisivos: string[];
  diagnostico: { certa: string; erradas: string[] };
  porque: string;
  /** null enquanto nenhum profissional revisou o caso. */
  revisadoPor: string | null;
}

const arquivos = import.meta.glob<Caso>("./casos/*.json", { eager: true, import: "default" });
export const CASOS: Caso[] = Object.values(arquivos).sort((a, b) => a.ordem - b.ordem);
export const casoPorId: Record<string, Caso> = Object.fromEntries(CASOS.map((c) => [c.id, c]));
