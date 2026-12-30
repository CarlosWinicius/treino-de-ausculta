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

const todos = (mapa: string, som: string) => Object.fromEntries(Object.keys(PONTOS[mapa]).map((p) => [p, [som, 1] as [string, number]]));

export const CASOS: Caso[] = [
  {
    id: "desmaio-ladeira", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Desmaio ao subir uma ladeira", paciente: "Homem, 74 anos",
    historia: "Desmaiou enquanto subia uma ladeira. Há seis meses sente aperto no peito aos esforços, que melhora com repouso.",
    sinais: { pa: "108 x 84", fc: 74, fr: 16, temp: "36,4", spo2: "96" }, exame: "Pulso carotídeo fraco e de subida lenta.",
    achado: "eao", sons: { A: ["eao", 1], carotida: ["eao", 0.7], P: ["eao", 0.55], AA: ["eao", 0.65], T: ["eao", 0.4], M: ["eao", 0.35] },
    decisivos: ["A", "carotida"],
    diagnostico: { certa: "Estenose aórtica", erradas: ["Insuficiência mitral", "Insuficiência aórtica", "Comunicação interatrial"] },
    porque: "O sopro cresce e diminui, é mais forte no foco aórtico e irradia para as carótidas. Síncope e angina aos esforços, com pulso fraco e tardio, sugerem estenose importante.", revisadoPor: null,
  },
  {
    id: "cansaco-progressivo", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Cansaço que piora há quatro meses", paciente: "Mulher, 58 anos",
    historia: "Cansa para arrumar a casa, o que antes não acontecia. Notou palpitações nas últimas semanas. Nunca teve febre reumática.",
    sinais: { pa: "122 x 76", fc: 82, fr: 18, temp: "36,6", spo2: "96" }, exame: "Ictus desviado para a esquerda.",
    achado: "im", sons: { M: ["im", 1], axila: ["im", 0.75], T: ["im", 0.45] }, decisivos: ["M", "axila"],
    diagnostico: { certa: "Insuficiência mitral", erradas: ["Estenose aórtica", "Estenose mitral", "Pericardite aguda"] },
    porque: "O sopro ocupa a sístole inteira com a mesma intensidade, é mais forte no ápice e segue para a axila. O ictus desviado indica ventrículo esquerdo dilatado pelo volume que volta.", revisadoPor: null,
  },
  {
    id: "coracao-no-pescoco", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Sente o coração bater no pescoço", paciente: "Homem, 47 anos",
    historia: "Percebe os batimentos no pescoço ao deitar. Há dois meses tem falta de ar aos esforços maiores.",
    sinais: { pa: "162 x 52", fc: 86, fr: 17, temp: "36,5", spo2: "97" }, exame: "Pulso amplo, que sobe e desce depressa.",
    achado: "iao", sons: { AA: ["iao", 1], A: ["iao", 0.7], P: ["iao", 0.5], T: ["iao", 0.5], M: ["iao", 0.3] }, decisivos: ["AA"],
    diagnostico: { certa: "Insuficiência aórtica", erradas: ["Estenose mitral", "Estenose aórtica", "Comunicação interventricular"] },
    porque: "O sopro é agudo, começa junto com B2 e vai sumindo, melhor no foco aórtico acessório. A diferença grande entre as pressões sistólica e diastólica completa o quadro.", revisadoPor: null,
  },
  {
    id: "falta-de-ar-gestacao", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Falta de ar na gestação", paciente: "Mulher, 32 anos, 24 semanas",
    historia: "Passou a acordar à noite com falta de ar. Quando criança, tomou penicilina por anos depois de uma doença com dor nas juntas.",
    sinais: { pa: "106 x 68", fc: 92, fr: 22, temp: "36,6", spo2: "94" }, exame: "Ausculta do ápice feita com a campânula, em decúbito lateral esquerdo.",
    achado: "em", sons: { M: ["em", 1], T: ["em", 0.25] }, decisivos: ["M"],
    diagnostico: { certa: "Estenose mitral reumática", erradas: ["Insuficiência mitral", "Comunicação interatrial", "Insuficiência aórtica"] },
    porque: "No ápice há B1 forte, estalido e ruflar grave depois de B2. A história sugere febre reumática, e o aumento de volume e frequência da gestação costuma revelar a estenose.", revisadoPor: null,
  },
  {
    id: "dorme-sentado", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Só consegue dormir sentado", paciente: "Homem, 62 anos",
    historia: "Teve infarto há dois anos. Há três semanas as pernas incham e ele dorme com quatro travesseiros.",
    sinais: { pa: "102 x 70", fc: 98, fr: 24, temp: "36,3", spo2: "92" }, exame: "Turgência jugular e edema nas pernas.",
    achado: "b3", sons: { M: ["b3", 1], T: ["b3", 0.55] }, decisivos: ["M"],
    diagnostico: { certa: "Insuficiência cardíaca com disfunção sistólica", erradas: ["Pericardite aguda", "Estenose aórtica", "Comunicação interatrial"] },
    porque: "Logo depois de B2 há uma terceira bulha, grave, no ápice. Depois de um infarto, com ortopneia, jugular túrgida e edema, ela indica ventrículo dilatado e sobrecarregado.", revisadoPor: null,
  },
  {
    id: "coracao-disparado", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Coração disparado desde ontem", paciente: "Mulher, 71 anos",
    historia: "O coração bate “fora de compasso” desde ontem à noite. Tem pressão alta há vinte anos.",
    sinais: { pa: "138 x 86", fc: 88, fr: 18, temp: "36,5", spo2: "96" }, exame: "Pulso radial irregular, com menos batimentos do que na ausculta.",
    achado: "fa", sons: todos("coracao", "fa"), decisivos: ["M"],
    diagnostico: { certa: "Fibrilação atrial", erradas: ["Arritmia sinusal respiratória", "Pericardite aguda", "Estenose aórtica"] },
    porque: "O ritmo não segue nenhum padrão e a força de B1 muda a cada batimento. Batimentos ouvidos que não chegam ao pulso reforçam a hipótese. O eletrocardiograma confirma.", revisadoPor: null,
  },
  {
    id: "dor-ao-deitar", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Dor no peito que piora ao deitar", paciente: "Homem, 27 anos",
    historia: "Teve um resfriado há dez dias. A dor começou ontem, piora ao deitar e ao respirar fundo e melhora quando se inclina para a frente.",
    sinais: { pa: "118 x 74", fc: 90, fr: 18, temp: "37,8", spo2: "98" }, exame: "Ausculta feita com o paciente sentado e inclinado para a frente.",
    achado: "atp", sons: { T: ["atp", 1], AA: ["atp", 0.75], M: ["atp", 0.55], P: ["atp", 0.35], A: ["atp", 0.3] }, decisivos: ["T"],
    diagnostico: { certa: "Pericardite aguda", erradas: ["Insuficiência aórtica", "Persistência do canal arterial", "Estenose mitral"] },
    porque: "O som é áspero, próximo do ouvido, e tem três componentes por batimento na borda esternal esquerda baixa. A dor que muda com a posição, depois de uma virose, completa o quadro.", revisadoPor: null,
  },
  {
    id: "exame-admissional", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Sopro percebido em exame admissional", paciente: "Mulher, 29 anos",
    historia: "Não tem queixas, só cansa um pouco mais que as amigas na corrida. Nunca fez avaliação do coração.",
    sinais: { pa: "112 x 70", fc: 72, fr: 14, temp: "36,5", spo2: "98" }, exame: "O intervalo em B2 não muda entre a inspiração e a expiração.",
    achado: "dfix", sons: { P: ["dfix", 1], AA: ["dfix", 0.6], A: ["dfix", 0.35] }, decisivos: ["P"],
    diagnostico: { certa: "Comunicação interatrial", erradas: ["Exame normal para a idade", "Estenose aórtica", "Prolapso da valva mitral"] },
    porque: "No foco pulmonar, B2 é desdobrada e o intervalo não varia com a respiração. O sopro leve vem do fluxo aumentado pela valva pulmonar, e não da própria comunicação.", revisadoPor: null,
  },
  {
    id: "atestado-esporte", categoria: "cardiaco", vista: "anterior", mapa: "coracao",
    queixa: "Avaliação para jogar no time da faculdade", paciente: "Homem, 19 anos",
    historia: "Não tem queixas, não usa remédios e não há morte súbita na família.",
    sinais: { pa: "116 x 72", fc: 64, fr: 13, temp: "36,4", spo2: "99" },
    achado: "nl", sons: {}, decisivos: ["A", "M"],
    diagnostico: { certa: "Ausculta normal", erradas: ["Prolapso da valva mitral", "Comunicação interatrial", "Insuficiência aórtica"] },
    porque: "Há só B1 e B2, regulares, com silêncio na sístole e na diástole em todos os focos. Reconhecer o normal evita exames desnecessários.", revisadoPor: null,
  },
  {
    id: "chiado-noite", categoria: "pulmonar", vista: "posterior", mapa: "dorso",
    queixa: "Chiado no peito durante a noite", paciente: "Mulher, 22 anos",
    historia: "Tosse seca e chiado desde a madrugada, depois de limpar um armário com mofo. Já teve episódios parecidos na infância.",
    sinais: { pa: "120 x 76", fc: 104, fr: 26, temp: "36,6", spo2: "94" },
    achado: "sib", sons: todos("dorso", "sib"), decisivos: ["baseE", "baseD"],
    diagnostico: { certa: "Crise de asma", erradas: ["Pneumonia lobar", "Pneumotórax", "Derrame pleural"] },
    porque: "Há sibilos dos dois lados, em todas as regiões, principalmente na expiração. O gatilho e os episódios anteriores apontam para obstrução reversível das vias aéreas.", revisadoPor: null,
  },
  {
    id: "febre-tosse", categoria: "pulmonar", vista: "posterior", mapa: "dorso",
    queixa: "Febre e tosse com catarro há três dias", paciente: "Homem, 41 anos",
    historia: "Começou com calafrio. Tem dor do lado direito ao respirar fundo e catarro amarelado.",
    sinais: { pa: "124 x 78", fc: 102, fr: 26, temp: "39,1", spo2: "92" }, exame: "Base direita maciça à percussão, com frêmito aumentado.",
    achado: "tub", sons: { baseD: ["tub", 1], meioD: ["tub", 0.35] }, decisivos: ["baseD", "baseE"],
    diagnostico: { certa: "Pneumonia com consolidação", erradas: ["Derrame pleural", "Pneumotórax", "Crise de asma"] },
    porque: "Na base direita, a expiração é longa e alta, como na traqueia: o pulmão consolidado conduz bem o som. O frêmito aumentado afasta derrame, que o reduziria.", revisadoPor: null,
  },
  {
    id: "dor-subita", categoria: "pulmonar", vista: "posterior", mapa: "dorso",
    queixa: "Dor súbita no peito durante o jogo", paciente: "Homem, 21 anos, alto e magro",
    historia: "Sentiu uma pontada do lado direito no meio de uma partida de basquete e ficou com falta de ar. Fuma.",
    sinais: { pa: "126 x 80", fc: 108, fr: 28, temp: "36,5", spo2: "93" }, exame: "Hemitórax direito muito ressonante à percussão.",
    achado: "mvd", sons: { apiceD: ["mvd", 1], meioD: ["mvd", 1], baseD: ["mvd", 1] }, decisivos: ["apiceD", "apiceE"],
    diagnostico: { certa: "Pneumotórax", erradas: ["Derrame pleural", "Pneumonia com consolidação", "Crise de asma"] },
    porque: "O murmúrio está reduzido em todo o lado direito e normal no esquerdo. O som sozinho não separa ar de líquido: quem decide é a percussão, ressonante no pneumotórax e maciça no derrame.", revisadoPor: null,
  },
  {
    id: "acorda-sem-ar", categoria: "pulmonar", vista: "posterior", mapa: "dorso",
    queixa: "Acorda de madrugada sem ar", paciente: "Mulher, 78 anos",
    historia: "Tem pressão alta e parou os remédios há um mês. Há quatro noites acorda sem ar e precisa sentar na cama.",
    sinais: { pa: "178 x 98", fc: 96, fr: 26, temp: "36,4", spo2: "91" }, exame: "Edema discreto nos tornozelos.",
    achado: "ef", sons: { baseE: ["ef", 1], baseD: ["ef", 1], meioE: ["ef", 0.5], meioD: ["ef", 0.5] }, decisivos: ["baseE", "baseD"],
    diagnostico: { certa: "Congestão pulmonar por insuficiência cardíaca", erradas: ["Crise de asma", "Pneumotórax", "Pneumonia lobar"] },
    porque: "Os estertores são curtos, agudos, do fim da inspiração, e aparecem nas duas bases. Com pressão muito alta e falta de ar ao deitar, a causa mais provável é o líquido da congestão.", revisadoPor: null,
  },
  {
    id: "tosse-latido", categoria: "pulmonar", vista: "anterior", mapa: "frente",
    queixa: "Tosse que parece um latido", paciente: "Menino, 2 anos",
    historia: "Resfriado há dois dias. Nesta noite começou com tosse rouca, voz abafada e um ruído alto ao puxar o ar.",
    sinais: { fc: 136, fr: 38, temp: "38,0", spo2: "95" }, exame: "Agitado, com tiragem leve. A avaliação foi feita no colo da mãe.",
    achado: "est", sons: { traqueia: ["est", 1], apiceD: ["est", 0.4], apiceE: ["est", 0.4], baseD: ["est", 0.18], baseE: ["est", 0.18] }, decisivos: ["traqueia"],
    diagnostico: { certa: "Laringotraqueobronquite (crupe)", erradas: ["Bronquiolite", "Crise de asma", "Pneumonia com consolidação"] },
    porque: "O ruído é intenso, na inspiração, e mais forte no pescoço que no tórax: a obstrução está na via aérea alta. A idade, o resfriado e a tosse de latido são típicos de crupe.", revisadoPor: null,
  },
];
export const casoPorId: Record<string, Caso> = Object.fromEntries(CASOS.map((c) => [c.id, c]));
