import { ACHADOS, porId, type Achado, type Categoria } from "../conteudo";

export type Sorteio = () => number;
export type Passo = 0 | 1 | 2;
export interface Pergunta { passo: Passo; enunciado: string; opcoes: string[]; certa: string }

export function embaralha<T>(lista: readonly T[], r: Sorteio = Math.random): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Alternativas extras para completar as perguntas de causa. */
const EXTRAS: Record<Categoria, { texto: string; grupos: string[] }[]> = {
  cardiaco: [
    { texto: "Persistência do canal arterial", grupos: ["pca"] },
    { texto: "Pericardite viral, urêmica ou pós-infarto", grupos: ["atp"] },
  ],
  pulmonar: [
    { texto: "Pneumotórax", grupos: ["pneumo"] },
    { texto: "Derrame pleural volumoso", grupos: ["derrame"] },
  ],
};

const semRepetir = (l: string[]) => [...new Set(l)];

export function erradasPossiveis(a: Achado, passo: Passo): string[] {
  const colegas = ACHADOS.filter((o) => o.categoria === a.categoria && o.id !== a.id);
  if (passo === 0) return colegas.filter((o) => !a.naoOferecerCom.includes(o.id)).map((o) => o.nome);
  if (passo === 1) {
    return semRepetir(colegas
      .filter((o) => !o.perguntas.onde.grupos.some((g) => a.perguntas.onde.grupos.includes(g)))
      .map((o) => o.perguntas.onde.certa));
  }
  const f = a.perguntas.final;
  if (f.erradas) return f.erradas;
  return semRepetir([
    ...colegas.filter((o) => o.perguntas.final.grupos && !o.perguntas.final.grupos.some((g) => f.grupos!.includes(g)))
      .map((o) => o.perguntas.final.certa),
    ...EXTRAS[a.categoria].map((e) => e.texto),
  ]);
}

export function montaPergunta(id: string, passo: Passo, r: Sorteio = Math.random): Pergunta {
  const a = porId[id];
  const [enunciado, certa] = ([
    ["Qual achado você está ouvindo?", a.nome],
    ["Onde esse achado é melhor auscultado?", a.perguntas.onde.certa],
    [a.perguntas.final.enunciado, a.perguntas.final.certa],
  ] as const)[passo];
  return { passo, enunciado, certa, opcoes: embaralha([certa, ...embaralha(erradasPossiveis(a, passo), r).slice(0, 4)], r) };
}
