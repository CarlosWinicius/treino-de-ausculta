import { VENDA } from "../venda";

export function Termos() {
  const { vendedor: v, contato } = VENDA;
  return (
    <section className="inicio">
      <h1>Termos de uso</h1>
      <p className="lide">O Ausculta é um material de estudo de ausculta. Não faz diagnóstico, não substitui aula, livro ou avaliação médica e não garante nota em prova.</p>
      <h2>Amostra grátis e assinatura</h2>
      <p>A amostra é livre e não pede conta. A assinatura é anual, individual e libera o acervo inteiro para um e-mail, em quantos aparelhos a pessoa usar.</p>
      <h2>Renovação e cancelamento</h2>
      <p>A assinatura renova todo ano pelo preço contratado. Você cancela quando quiser em <a href="#/conta">Sua conta</a> e continua com acesso até o fim do período pago.</p>
      <h2>Arrependimento e reembolso</h2>
      <p>Você pode desistir em até 7 dias da compra e receber todo o valor de volta. Com o reembolso, o acesso termina.{contato && <> Escreva para <a href={`mailto:${contato}`}>{contato}</a>.</>}</p>
      <h2>Uso do conteúdo</h2>
      <p>Os textos e casos são para o seu estudo. Não é permitido revender, republicar ou dividir o login.</p>
      {v.cnpj && <><h2>Quem vende</h2><p>{v.nome}, CNPJ {v.cnpj}. WhatsApp {v.whatsapp}.</p></>}
    </section>
  );
}
