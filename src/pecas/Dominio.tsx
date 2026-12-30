import { nivel } from "../nucleo/extras";
import { useProgresso } from "../nucleo/progresso";

export const NIVEIS = { novo: "Novo", aprendendo: "Aprendendo", firme: "Firme" };

/** Um segmento por som: cheio quando está firme, claro quando está aprendendo. */
export function Dominio({ sons, nome }: { sons: string[]; nome: string }) {
  const p = useProgresso(), n = sons.map((id) => nivel(p, id)), firmes = n.filter((x) => x === "firme").length;
  return (
    <div className="dominio">
      <p><span>{nome}</span><span>{firmes} de {sons.length} firmes</span></p>
      <div aria-hidden="true">{[...n].sort((a, b) => "fan".indexOf(a[0]) - "fan".indexOf(b[0])).map((x, i) => <i key={i} data-nivel={x} />)}</div>
    </div>
  );
}
export function Nivel({ id }: { id: string }) {
  const n = nivel(useProgresso(), id);
  return <span className="nivel" data-nivel={n}>{NIVEIS[n]}</span>;
}
