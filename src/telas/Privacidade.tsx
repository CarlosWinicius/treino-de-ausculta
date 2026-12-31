import { NO_APP } from "../plataforma";
import { TEM_SERVIDOR, VENDA } from "../venda";

export function Privacidade() {
  return (
    <section className="inicio">
      <h1>Privacidade</h1>
      <p className="lide">{TEM_SERVIDOR ? "Para usar o Ausculta sem conta, você não informa nenhum dado pessoal." : "O Ausculta não pede nem recebe dados pessoais seus."}</p>
      <h2>O que fica no seu aparelho</h2>
      <p>Respostas, revisões, casos, simulados e ajustes ficam guardados {NO_APP ? "no app" : "no navegador"}. Em <a href="#/ajustes">Ajustes</a> você salva uma cópia ou apaga tudo. O app não usa anúncios nem rastreadores.</p>
      {!NO_APP && <p>O site é hospedado no GitHub Pages, que registra o endereço de internet de quem acessa, por segurança.</p>}
      {TEM_SERVIDOR && <>
        <h2>O que guardamos no servidor</h2>
        <table><thead><tr><th>Dado</th><th>Para quê</th><th>Até quando</th></tr></thead><tbody>
          <tr><td>Lista de espera: e-mail e curso</td><td>Avisar quando a assinatura abrir, com o seu consentimento</td><td>Até você sair da lista ou até 60 dias depois da abertura</td></tr>
          {VENDA.aberta && <>
            <tr><td>Conta: e-mail</td><td>Entrar no app e liberar a assinatura</td><td>Até você apagar a conta</td></tr>
            <tr><td>Progresso de estudo de quem assina</td><td>Continuar em outro aparelho</td><td>Até você apagar o progresso ou a conta</td></tr>
            <tr><td>Compra: e-mail, código, valor e datas</td><td>Conferir a assinatura e atender pedidos de reembolso</td><td>Pelo prazo que a lei exige para registros de venda</td></tr></>}
        </tbody></table>
        <p>Esses dados ficam no Supabase, que presta o serviço de banco de dados.{VENDA.aberta && " O pagamento é processado pela AbacatePay, que pede nome, CPF e endereço: o Ausculta não vê o número do seu cartão."} Não vendemos nem cedemos seus dados para publicidade.</p>
        <h2>Seus direitos</h2>
        <p>Você pode pedir para ver, corrigir ou apagar seus dados e retirar o consentimento quando quiser. Escreva para <a href={`mailto:${VENDA.contato}`}>{VENDA.contato}</a>.{VENDA.aberta && <> Para apagar a conta na hora, use <a href="#/conta">Sua conta</a>.</>}</p></>}
    </section>
  );
}
