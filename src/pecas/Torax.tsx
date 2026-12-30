import type { Achado } from "../conteudo";

const FOCOS: Record<string, [number, number]> = { A: [132, 130], P: [168, 130], AA: [168, 152], T: [163, 195], M: [206, 197] };
const faixa = (n: number, f: (k: number) => string) => Array.from({ length: n }, (_, k) => f(k + 1)).join("");

const Anterior = () => (
  <g className="corpo">
    <path d="M140 72Q112 50 96 72Q60 140 62 258Q100 248 142 240Z M160 72Q188 50 204 72Q240 140 238 258Q200 248 172 242Q186 200 162 160Z" />
    <path d={faixa(7, (k) => { const y = 75 + 22 * k; return `M143 ${y}Q105 ${y - 4} 58 ${y + 20}M157 ${y}Q195 ${y - 4} 242 ${y + 20}`; })} opacity=".6" />
    <rect x="143" y="0" width="14" height="70" rx="5" /><rect className="osso" x="143" y="72" width="14" height="158" rx="5" />
    <path d="M146 73Q110 63 62 71M154 73Q190 63 238 71" strokeWidth="2.5" />
  </g>
);
const Posterior = () => (
  <g className="corpo">
    <path d="M142 62Q115 42 96 64Q55 160 58 302Q100 288 142 292Z M158 62Q185 42 204 64Q245 160 242 302Q200 288 158 292Z" />
    <path d={faixa(10, (k) => { const y = 62 + 24 * k; return `M145 ${y}Q105 ${y + 2} 60 ${y + 18}M155 ${y}Q195 ${y + 2} 240 ${y + 18}`; })} opacity=".5" />
    <path d={faixa(19, (k) => `M145 ${44 + 14 * k}h10v10h-10z`)} />
    <path d="M90 86L128 92L112 176ZM210 86L172 92L188 176Z" />
  </g>
);

/** Silhueta do tórax, sem marcações. */
export const Corpo = ({ vista }: { vista: "anterior" | "posterior" }) => (
  <>
    <path className="pele" d="M128 0L128 48Q90 58 45 72Q28 80 30 112L44 345L256 345L270 112Q272 80 255 72Q210 58 172 48L172 0" />
    {vista === "anterior" ? <Anterior /> : <Posterior />}
    <text className="lado" x="8" y="104">{vista === "anterior" ? "D" : "E"}</text>
    <text className="lado" x="280" y="104">{vista === "anterior" ? "E" : "D"}</text>
  </>
);

export function Torax({ achado }: { achado: Achado }) {
  const { vista, marcas } = achado.torax;
  const texto = (x: number, y: number, t: string, ancora: "start" | "middle" = "middle") =>
    t && <text className="marca-texto" x={x} y={y} textAnchor={ancora}>{t}</text>;
  return (
    <figure className="torax" data-cat={achado.categoria}>
      <svg viewBox="0 0 300 345" role="img" aria-label={`Tórax, vista ${vista}, com o local de ausculta marcado`}>
        <Corpo vista={vista} />
        {achado.categoria === "cardiaco" && Object.values(FOCOS).map(([x, y]) => <circle key={`${x}${y}`} className="foco" cx={x} cy={y} r="3" />)}
        {marcas.map((m, i) => {
          const n = m as unknown as [string, number, number, number, number, string];
          if (m[0] === "x") return <g key={i}><path className="marca-x" d={`M${n[1] - 8} ${n[2] - 8}l16 16m0-16l-16 16`} />{texto(n[1] + 11, n[2] - 8, String(m[3] ?? ""), "start")}</g>;
          if (m[0] === "c") return <g key={i}><ellipse className="marca-area" cx={n[1]} cy={n[2]} rx={n[3]} ry={n[4]} strokeDasharray={n[5] === "d" ? "7 5" : undefined} />{n[5] !== "d" && texto(n[1], n[2] + n[4] + 16, n[5])}</g>;
          if (m[0] === "a") {
            const an = Math.atan2(n[4] - n[2], n[3] - n[1]), p = (a: number) => `${n[3] - 10 * Math.cos(an + a)} ${n[4] - 10 * Math.sin(an + a)}`;
            return <g key={i}><path className="marca-seta" d={`M${n[1]} ${n[2]}L${n[3]} ${n[4]}M${p(0.5)}L${n[3]} ${n[4]}L${p(-0.5)}`} />{texto(n[3], n[4] - 9, n[5])}</g>;
          }
          return <g key={i}>{texto(n[1], n[2], String(m[3]))}</g>;
        })}
      </svg>
      <figcaption>Vista {vista}. D é a direita do paciente.</figcaption>
    </figure>
  );
}
