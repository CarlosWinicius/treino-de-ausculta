import type { Som } from "../audio/sintese";
import type { Achado } from "../conteudo";
import { Fonograma } from "./Fonograma";
import { Torax } from "./Torax";

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Tudo sobre um achado: usada na biblioteca e depois de cada resposta. */
export function Ficha({ achado, som, chave }: { achado: Achado; som: Som; chave: string }) {
  return (
    <div className="ficha">
      <Fonograma som={som} chave={chave} categoria={achado.categoria} />
      <div className="ficha-corpo">
        <div className="texto">
          <h3>Como soa</h3><p>{achado.caracteristicas}</p>
          <h3>Onde auscultar</h3><p>{achado.onde}</p>
          <h3>Causas e associações</h3><p>{achado.causas}</p>
        </div>
        <Torax achado={achado} />
      </div>
      <h3>Por que soa assim</h3>
      <dl className="fisiologia">
        {achado.fisiologia.map((f) => <div key={f.titulo}><dt>{f.titulo}</dt><dd>{maiuscula(f.texto)}</dd></div>)}
      </dl>
    </div>
  );
}
