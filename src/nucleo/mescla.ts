import { DIA, inicioDoDia, type Progresso, type Resposta } from "./progresso";
import type { Extras } from "./extras";

export interface Tudo { progresso: Progresso; extras: Extras }

const semRepetir = <T,>(l: T[], chave: (x: T) => string) => [...new Map(l.map((x) => [chave(x), x])).values()];
const ultima = (rs: Resposta[]) => { const m: Record<string, number> = {}; for (const r of rs) m[r.achado] = Math.max(m[r.achado] ?? 0, r.em); return m; };

/** Junta o estudo de dois aparelhos. Nada se perde, salvo o que foi apagado de propósito. */
export function mescla(aqui: Tudo, la: Tudo): Tudo {
  const zeradoEm = Math.max(aqui.extras.zeradoEm, la.extras.zeradoEm);
  const vale = (x: { em: number }) => x.em > zeradoEm;
  const respostas = semRepetir([...la.progresso.respostas, ...aqui.progresso.respostas].filter(vale), (r) => `${r.em}|${r.achado}|${r.passo}`)
    .sort((a, b) => a.em - b.em).slice(-5000);
  // A revisão de cada som segue o aparelho em que ele foi treinado por último.
  const ua = ultima(aqui.progresso.respostas), ul = ultima(la.progresso.respostas), cartoes: Progresso["cartoes"] = {};
  for (const id of new Set([...Object.keys(la.progresso.cartoes), ...Object.keys(aqui.progresso.cartoes)])) {
    const a = aqui.progresso.cartoes[id], b = la.progresso.cartoes[id];
    const daqui = a && (!b || (ua[id] ?? 0) >= (ul[id] ?? 0));
    if (!zeradoEm || ((daqui ? ua : ul)[id] ?? 0) > zeradoEm) cartoes[id] = daqui ? a : b;
  }
  const casos: Extras["casos"] = {};
  for (const x of [la.extras.casos, aqui.extras.casos]) for (const [id, c] of Object.entries(x)) if (vale(c) && c.em >= (casos[id]?.em ?? 0)) casos[id] = c;
  const recentes = [aqui.extras, la.extras].filter((e) => e.zeradoEm === zeradoEm);
  const dias = [aqui.extras.somDoDia, la.extras.somDoDia].filter((d) => d && d.dia >= inicioDoDia(zeradoEm) + (zeradoEm ? DIA : 0));
  return {
    progresso: { versao: 1, respostas, cartoes },
    extras: {
      versao: 1, meta: aqui.extras.meta, zeradoEm, casos,
      ouvidos: [...new Set(recentes.flatMap((e) => e.ouvidos))],
      provas: semRepetir([...la.extras.provas, ...aqui.extras.provas].filter(vale), (p) => String(p.em)).sort((a, b) => a.em - b.em).slice(-50),
      somDoDia: dias.sort((a, b) => b!.dia - a!.dia)[0] ?? null,
    },
  };
}
