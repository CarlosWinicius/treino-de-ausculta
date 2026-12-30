import { useEffect, useState, type FormEvent } from "react";
import { ACHADOS } from "../conteudo";
import { CASOS } from "../conteudo/casos";
import { TRILHAS } from "../conteudo/trilhas";
import { entraNaLista, naLista, saiDaLista, useConta, vagasFundador } from "../servidor/conta";
import { TEM_SERVIDOR, VENDA } from "../venda";

const LINHAS = [
  ["Sons, com explicação de cada um", "10", `Todos os ${ACHADOS.length}`],
  ["Casos clínicos", "2", `Todos os ${CASOS.length}`],
  ["Trilhas", "1", `Todas as ${TRILHAS.length + 1}`],
  ["Simulado", "5 sons", "10 ou 20 sons"],
  ["Progresso em vários aparelhos", "Não", "Sim"],
];

export function Planos() {
  const { assinatura } = useConta();
  return (
    <section className="inicio">
      <h1>{assinatura ? "Você assina o Ausculta" : "O que a assinatura libera"}</h1>
      <p className="lide">{assinatura ? <>Validade, renovação e cancelamento ficam em <a href="#/conta">Sua conta</a>.</>
        : VENDA.aberta ? "A amostra é grátis e não pede conta. Quem assina estuda com o acervo inteiro."
        : "A assinatura ainda não abriu e o app está todo liberado. Quando ela abrir, a amostra continua grátis e sem conta."}</p>
      <table className="planos"><thead><tr><th>Recurso</th><th>Grátis</th><th>Assinante</th></tr></thead>
        <tbody>{LINHAS.map(([r, g, a]) => <tr key={r}><td>{r}</td><td>{g}</td><td>{a}</td></tr>)}</tbody></table>
      {!assinatura && VENDA.aberta && <Compra />}
      {!VENDA.aberta && TEM_SERVIDOR && <Lista />}
      {TEM_SERVIDOR && VENDA.aberta && !assinatura && <p>Já assinou? <a href="#/conta">Entre com o e-mail da compra</a>.</p>}
    </section>
  );
}

function Compra() {
  const [vagas, setVagas] = useState<number | null | undefined>(undefined);
  useEffect(() => { let vale = true; vagasFundador().then((n) => vale && setVagas(n), () => vale && setVagas(null)); return () => { vale = false; }; }, []);
  const fundador = !!vagas, plano = fundador ? "fundador" : "normal";
  return (
    <div className="compra" aria-busy={vagas === undefined}>
      <h2>{fundador ? "Preço de fundador" : "Assinatura anual"}</h2>
      <p className="preco">{vagas === undefined ? "…" : `R$ ${VENDA.precos[plano]}`} <small>por ano</small></p>
      {fundador && <p>Para os {VENDA.vagasFundador} primeiros assinantes. {vagas === 1 ? "Resta 1 vaga" : `Restam ${vagas} vagas`}. O preço se mantém enquanto você renovar; depois delas, a assinatura custa R$ {VENDA.precos.normal}.</p>}
      <a className="principal" href={vagas === undefined ? undefined : VENDA.checkout[plano]!} rel="noreferrer">Assinar por um ano</a>
      <p className="nota">O pagamento é feito na Hotmart. A assinatura renova todo ano até você cancelar, e você pode pedir o dinheiro de volta em até 7 dias. Use um e-mail que você acessa: é com ele que você entra no app.</p>
    </div>
  );
}

const PERFIS = ["Medicina", "Enfermagem", "Fisioterapia", "Outro"];

function Lista() {
  const [dentro, setDentro] = useState(!!naLista()), [perfil, setPerfil] = useState(PERFIS[0]), [email, setEmail] = useState("");
  const [indo, setIndo] = useState(false), [erro, setErro] = useState("");
  const faz = async (f: () => Promise<void>, depois: boolean) => {
    setIndo(true); setErro("");
    try { await f(); setDentro(depois); } catch { setErro("Não deu para falar com o servidor. Confira a conexão e tente de novo."); }
    setIndo(false);
  };
  const envia = (e: FormEvent) => { e.preventDefault(); void faz(() => entraNaLista(email.trim(), perfil), true); };
  return (
    <div className="compra">
      <div aria-live="polite">{dentro ? <>
        <h2>Você está na lista de espera</h2>
        <p>Você recebe um e-mail quando a assinatura abrir.</p>
        <button className="discreto" disabled={indo} onClick={() => void faz(saiDaLista, false)}>Sair da lista e apagar meu e-mail</button>
      </> : <h2>Quer saber quando abrir?</h2>}</div>
      {!dentro && <form className="formulario" onSubmit={envia}>
        <label>E-mail<input type="email" required autoComplete="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>O que você estuda<select value={perfil} onChange={(e) => setPerfil(e.target.value)}>{PERFIS.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="aceite"><input type="checkbox" required /><span>Aceito receber e-mails sobre a abertura da assinatura. Veja a <a href="#/privacidade">política de privacidade</a>.</span></label>
        <button className="principal" disabled={indo}>{indo ? "Enviando" : "Entrar na lista"}</button>
      </form>}
      {erro && <p role="alert" className="erro">{erro}</p>}
    </div>
  );
}
