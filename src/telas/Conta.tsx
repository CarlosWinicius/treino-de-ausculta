import { useState, type FormEvent } from "react";
import { apagaConta, atualiza, cancelaRenovacao, entra, mandaCodigo, sai, useConta } from "../servidor/conta";
import { NO_APP } from "../plataforma";
import { TEM_SERVIDOR, VENDA } from "../venda";

const dia = (t: number) => new Date(t).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

export function Conta() {
  const c = useConta();
  return (
    <section className="inicio">
      {!TEM_SERVIDOR ? <><h1>A conta ainda não existe</h1><p className="lide">{NO_APP ? "O app inteiro funciona sem login." : "Ela chega junto com a assinatura. Até lá, o app inteiro funciona sem login."}</p><a className="principal" href="#/treinar">Treinar agora</a></>
        : c.email ? <Dentro /> : c.situacao === "carregando" ? <h1>Abrindo sua conta</h1> : <Entrar />}
    </section>
  );
}

function Entrar() {
  const [email, setEmail] = useState(""), [codigo, setCodigo] = useState(""), [mandou, setMandou] = useState(false);
  const [indo, setIndo] = useState(false), [erro, setErro] = useState("");
  const tenta = async (f: () => Promise<void>, falha: (status?: number) => string) => {
    setIndo(true); setErro("");
    try { await f(); } catch (e) { setErro(falha((e as { status?: number }).status)); }
    setIndo(false);
  };
  const rede = "Não deu para falar com o servidor. Confira a conexão e tente de novo.";
  const pede = () => tenta(async () => { await mandaCodigo(email.trim()); setMandou(true); }, (s) => (s === 429 ? "Muitos pedidos seguidos. Espere um minuto e tente de novo." : rede));
  const envia = (e: FormEvent) => {
    e.preventDefault();
    if (!mandou) void pede();
    else void tenta(() => entra(email.trim(), codigo.replace(/\D/g, "")), (s) => (s && s < 500 ? "Código errado ou vencido. Confira o último e-mail que chegou ou peça outro código." : rede));
  };
  return (
    <>
      <h1>{mandou ? "Digite o código" : "Entrar"}</h1>
      <p className="lide">{mandou ? <>Mandamos um código para {email.trim()}. Se não chegar em alguns minutos, olhe o spam.</> : `Você recebe um código por e-mail e não precisa de senha.${NO_APP ? "" : " Para assinar, entre primeiro."}`}</p>
      <form className="formulario" onSubmit={envia}>
        {!mandou ? <label key="e">E-mail<input type="email" required autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          : <label key="c">Código<input inputMode="numeric" autoComplete="one-time-code" required autoFocus pattern="[0-9 ]{6,12}" value={codigo} onChange={(e) => setCodigo(e.target.value)} /></label>}
        <button className="principal" disabled={indo}>{indo ? "Aguarde" : mandou ? "Entrar" : "Receber código"}</button>
      </form>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {mandou && <div className="linha-botoes"><button className="discreto" disabled={indo} onClick={() => void pede()}>Mandar outro código</button><button className="discreto" onClick={() => { setMandou(false); setCodigo(""); setErro(""); }}>Trocar o e-mail</button></div>}
      {!mandou && <p className="nota">{!NO_APP && <>Ainda não assina? <a href="#/planos">Veja a assinatura</a>. </>}A amostra grátis não pede conta.</p>}
    </>
  );
}

function Dentro() {
  const { email, assinatura: a, situacao } = useConta();
  const [cancela, setCancela] = useState(false), [confirma, setConfirma] = useState(false), [indo, setIndo] = useState(false), [erro, setErro] = useState("");
  const apaga = async () => {
    setIndo(true); setErro("");
    try { await apagaConta(); } catch { setErro("A conta não foi apagada. Confira a conexão e tente de novo."); setIndo(false); }
  };
  const interrompe = async () => {
    setIndo(true); setErro("");
    try { await cancelaRenovacao(); setCancela(false); } catch { setErro("A renovação não foi cancelada. Confira a conexão e tente de novo."); }
    setIndo(false);
  };
  return (
    <>
      <h1>Sua conta</h1>
      <p className="lide">{email}</p>
      {situacao === "sem-conexao" && <p role="alert" className="erro">Não deu para conferir a assinatura agora. O que já estava neste aparelho continua funcionando. <button className="discreto" onClick={() => void atualiza()}>Tentar de novo</button></p>}
      {situacao === "carregando" && !a && <p role="status">Conferindo a assinatura.</p>}
      {a && <>
        <h2>Assinatura ativa</h2>
        <p>{a.origem === "cortesia" ? `Acesso de cortesia até ${dia(a.ate)}.` : a.renova ? `Renova todo ano. O acesso atual vai até ${dia(a.ate)}.` : `A renovação está cancelada. Você usa tudo até ${dia(a.ate)}.`}</p>
        {a.renova && !cancela && <button className="secundario" onClick={() => setCancela(true)}>Cancelar a renovação</button>}
        {a.renova && cancela && <><p>Você continua usando tudo até {dia(a.ate)} e não será cobrado de novo.</p>
          <div className="linha-botoes"><button className="perigo" disabled={indo} onClick={() => void interrompe()}>Cancelar a renovação</button><button className="secundario" onClick={() => setCancela(false)}>Manter</button></div></>}
        {a.origem === "pagamento" && <p className="nota">Para pedir o dinheiro de volta, em até 7 dias da compra, escreva para <a href={`mailto:${VENDA.contato}`}>{VENDA.contato}</a>.</p>}
      </>}
      {!a && situacao === "pronta" && <>
        <h2>Nenhuma assinatura neste e-mail</h2>
        <p>Se você acabou de pagar, a liberação leva alguns minutos. Se você assinou com outro e-mail, saia e entre com ele.</p>
        <div className="linha-botoes"><button className="principal" onClick={() => void atualiza()}>Conferir de novo</button>{VENDA.aberta && !NO_APP && <a className="secundario" href="#/planos">Ver a assinatura</a>}</div>
      </>}
      <h2>Sair ou apagar</h2>
      <div className="linha-botoes"><button className="secundario" onClick={() => void sai()}>Sair deste aparelho</button>{!confirma && <button className="secundario" onClick={() => setConfirma(true)}>Apagar a conta</button>}</div>
      {confirma && <>
        <p>Isto apaga seu login e o progresso guardado no servidor. O progresso deste aparelho continua aqui. Não dá para desfazer.</p>
        {a?.renova && <p><strong>Cancele a renovação antes.</strong> Apagar a conta não interrompe a cobrança anual.</p>}
        <div className="linha-botoes"><button className="perigo" disabled={indo} onClick={() => void apaga()}>Apagar a conta</button><button className="secundario" onClick={() => setConfirma(false)}>Manter</button></div></>}
      {erro && <p role="alert" className="erro">{erro}</p>}
    </>
  );
}
