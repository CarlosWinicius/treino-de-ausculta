import { useEffect, useMemo, useRef } from "react";
import type { Som } from "../audio/sintese";
import { tempo, useTocador } from "../audio/tocador";

const L = 720, A = 210, TOPO = 40, BASE = 158;

/** Forma de onda com as marcações do som e um cursor que acompanha o áudio. */
export function Fonograma({ som, chave, categoria, cego }: { som: Som; chave: string; categoria: string; cego?: boolean }) {
  const { chave: tocando, inicio } = useTocador();
  const cursor = useRef<SVGLineElement>(null);
  const rola = useRef<HTMLDivElement>(null), mexeu = useRef(false);
  const x = (t: number) => (t / som.janela) * L;

  const onda = useMemo(() => {
    const n = Math.round(som.janela * som.sr), meio = (TOPO + BASE) / 2, alt = (BASE - TOPO) / 2 - 2;
    const picos = Array.from({ length: L / 2 }, (_, i) => {
      let m = 0;
      for (let k = Math.floor((i * n * 2) / L); k < Math.floor(((i + 1) * n * 2) / L); k++) m = Math.max(m, Math.abs(som.dados[k] ?? 0));
      return m;
    });
    const max = Math.max(...picos, 0.15);
    return picos.map((p, i) => { const h = Math.max(0.6, (p / max) * alt); return `M${i * 2 + 1} ${meio - h}V${meio + h}`; }).join("");
  }, [som]);

  useEffect(() => {
    if (tocando !== chave) { cursor.current?.setAttribute("visibility", "hidden"); return; }
    let q = 0;
    mexeu.current = false;
    const passo = () => {
      const t = (tempo() - inicio) % (som.dados.length / som.sr), px = (t % som.janela) / som.janela * L;
      const c = cursor.current;
      if (c) { c.setAttribute("visibility", "visible"); c.setAttribute("x1", `${px}`); c.setAttribute("x2", `${px}`); }
      // No celular a onda não cabe na tela: ela acompanha o cursor, a menos que a pessoa role.
      const r = rola.current;
      if (r && !mexeu.current && r.scrollWidth > r.clientWidth + 4) {
        const p = px / L * r.scrollWidth;
        if (p > r.scrollLeft + r.clientWidth * 0.85 || p < r.scrollLeft) r.scrollLeft = p - r.clientWidth * 0.15;
      }
      q = requestAnimationFrame(passo);
    };
    passo();
    return () => cancelAnimationFrame(q);
  }, [tocando, chave, inicio, som]);

  // Rótulos em até duas linhas, para não se sobreporem.
  const linhas = (eventos: { px: number; larg: number }[]) => {
    const fim = [-99, -99];
    return eventos.map(({ px, larg }) => { let l = fim.findIndex((f) => px > f + 4); if (l < 0) l = 1; fim[l] = px + larg; return l; });
  };
  const largura = (t: string) => t.length * 7.4;
  const pontos = cego ? [] : som.eventos.filter((e) => e.ate === undefined && e.t >= 0 && e.t < som.janela).sort((a, b) => a.t - b.t);
  const trechos = cego ? [] : som.eventos.filter((e) => e.ate !== undefined).sort((a, b) => a.t - b.t);
  const px = pontos.map((e) => Math.min(Math.max(x(e.t) - largura(e.rotulo) / 2, 0), L - largura(e.rotulo)));
  const lp = linhas(pontos.map((e, i) => ({ px: px[i], larg: largura(e.rotulo) })));
  const tx = trechos.map((e) => Math.min(x(e.t) + 6, L - largura(e.rotulo)));
  const lt = linhas(trechos.map((e, i) => ({ px: tx[i], larg: Math.max(largura(e.rotulo), x(e.ate!) - x(e.t) - 8) })));

  return (
    <figure className="fonograma" data-cat={categoria} data-cego={cego || undefined}>
      <div className="rola" ref={rola} onPointerDown={() => { mexeu.current = true; }} tabIndex={cego ? undefined : 0} role="group" aria-label="Forma de onda do som">
        <svg viewBox={cego ? `0 ${TOPO - 10} ${L} ${BASE - TOPO + 20}` : `0 0 ${L} ${A}`} preserveAspectRatio={cego ? "none" : undefined} role="img" aria-label={cego ? "Forma de onda do som" : `Forma de onda com: ${som.eventos.map((e) => e.rotulo).filter((r, i, l) => l.indexOf(r) === i).join(", ")}`}>
          {pontos.map((e, i) => <line key={i} className="guia" x1={x(e.t)} x2={x(e.t)} y1={lp[i] * 15 + 16} y2={BASE} />)}
          <path className="onda-traco" d={onda} />
          {pontos.map((e, i) => <text key={i} x={px[i]} y={lp[i] * 15 + 12}>{e.rotulo}</text>)}
          {trechos.map((e, i) => (
            <g key={i}>
              <rect className="faixa" x={x(e.t)} width={Math.max(3, x(Math.min(e.ate!, som.janela)) - x(e.t))} y={BASE + 8 + lt[i] * 21} height="18" rx="3" />
              <text x={tx[i]} y={BASE + 21 + lt[i] * 21}>{e.rotulo}</text>
            </g>
          ))}
          <line ref={cursor} className="cursor" y1={TOPO - 6} y2={BASE + 4} visibility="hidden" />
        </svg>
      </div>
      {!cego && <figcaption>Primeiros {som.janela.toFixed(1).replace(".", ",")} segundos.</figcaption>}
    </figure>
  );
}
