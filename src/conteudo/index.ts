export type Categoria = "cardiaco" | "pulmonar";
export type Marca = [string, ...(number | string)[]];

export interface Gravacao {
  arquivo: string;
  origem: string;
  licenca: string;
  revisor: string;
}

export interface Achado {
  id: string;
  ordem: number;
  categoria: Categoria;
  nome: string;
  caracteristicas: string;
  onde: string;
  causas: string;
  fisiologia: { titulo: string; texto: string }[];
  torax: { vista: "anterior" | "posterior"; marcas: Marca[] };
  perguntas: {
    onde: { certa: string; grupos: string[] };
    final: { enunciado: string; certa: string; grupos?: string[]; erradas?: string[] };
  };
  /** Achados que soam iguais isoladamente e não podem aparecer juntos nas alternativas. */
  naoOferecerCom: string[];
  /** Vazio enquanto não houver gravação com licença: o som é sintetizado. */
  gravacoes: Gravacao[];
  revisadoPor: string | null;
}

const arquivos = import.meta.glob<Achado>("./achados/*.json", { eager: true, import: "default" });

export const ACHADOS: Achado[] = Object.values(arquivos).sort((a, b) => a.ordem - b.ordem);
export const porId: Record<string, Achado> = Object.fromEntries(ACHADOS.map((a) => [a.id, a]));

export const PARES: { a: string; b: string; dica: string }[] = [
  { a: "b3", b: "b4", dica: "B3 vem logo depois de B2 (“tum-tá-tu”). B4 vem logo antes de B1 (“tu-tum-tá”)." },
  { a: "eao", b: "im", dica: "Na estenose aórtica o sopro cresce, diminui e acaba antes de B2. Na insuficiência mitral ele é uniforme e vai até B2." },
  { a: "iao", b: "em", dica: "O sopro da insuficiência aórtica é agudo e começa colado em B2. O ruflar mitral é grave e vem depois do estalido." },
  { a: "dfis", b: "dfix", dica: "No fisiológico, o intervalo entre A2 e P2 abre e fecha com a respiração. No fixo, ele não muda." },
  { a: "eao", b: "pvm", dica: "O sopro do prolapso só começa no meio da sístole, depois do clique." },
  { a: "ef", b: "eg", dica: "Os finos são curtos, agudos e do fim da inspiração. Os grossos são mais longos, graves e aparecem também na expiração." },
  { a: "sib", b: "ron", dica: "Os dois são contínuos. O sibilo é agudo e musical, e o ronco é grave." },
  { a: "sib", b: "est", dica: "O sibilo predomina na expiração. O estridor é intenso e predomina na inspiração." },
  { a: "mv", b: "tub", dica: "No murmúrio, a expiração é curta e fraca. No sopro tubário, ela é longa, alta e separada por uma pausa." },
  { a: "eg", b: "atpl", dica: "O estertor grosso borbulha. O atrito range e se concentra na virada da inspiração para a expiração." },
];
