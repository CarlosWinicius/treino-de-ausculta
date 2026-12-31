import { NO_APP } from "../plataforma";
import { Icone } from "./Icone";

export const Tranca = () => <span className="tranca"><Icone nome="cadeado" />Assinantes</span>;

const VOLTA = { trilhas: "Todas as trilhas", casos: "Todos os casos", biblioteca: "Todos os sons", comparar: "Comparar outros sons" };

export function Trancado({ titulo, volta }: { titulo: string; volta: keyof typeof VOLTA }) {
  return (
    <section className="inicio">
      <a className="voltar" href={`#/${volta}`}>{VOLTA[volta]}</a>
      <h1>{titulo}</h1>
      <p className="lide">Esta parte é de quem assina o Ausculta.</p>
      <p>A amostra grátis tem 10 sons, 2 casos clínicos e uma trilha, sem precisar de conta.</p>
      <div className="linha-botoes">{NO_APP ? <a className="principal" href="#/conta">Entrar na conta</a> : <a className="principal" href="#/planos">Ver a assinatura</a>}<a className="secundario" href="#/trilhas/primeiros">Estudar a amostra</a></div>
    </section>
  );
}
