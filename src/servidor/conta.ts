import { useSyncExternalStore } from "react";
import { completo, libera, tranca, type Item } from "../nucleo/acesso";
import { extras, leExtras, mudaExtras } from "../nucleo/extras";
import { mescla } from "../nucleo/mescla";
import { grava, ouveProgresso, progresso, valida } from "../nucleo/progresso";
import { TEM_SERVIDOR, VENDA } from "../venda";

export interface Assinatura { ate: number; renova: boolean; fundador: boolean; origem: "pagamento" | "cortesia" }
export interface Conta { email: string | null; assinatura: Assinatura | null; situacao: "parada" | "carregando" | "pronta" | "sem-conexao" }

let conta: Conta = { email: null, assinatura: null, situacao: "parada" };
const ouvintes = new Set<() => void>();
const muda = (m: Partial<Conta>) => { conta = { ...conta, ...m }; ouvintes.forEach((f) => f()); };
export const useConta = () => useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f); }, () => conta);

const abre = async () => (await import("./cliente")).cliente;

/* ---------- lista de espera ---------- */
const LISTA = "ausculta-lista";
export const naLista = () => { try { return localStorage.getItem(LISTA); } catch { return null; } };
export async function entraNaLista(email: string, perfil: string) {
  // A chave fica só neste aparelho e permite sair da lista sem criar conta.
  const chave = naLista() ?? crypto.randomUUID();
  const { error } = await (await abre()).rpc("entrar_na_lista", { p_email: email, p_perfil: perfil, p_chave: chave });
  if (error) throw error;
  try { localStorage.setItem(LISTA, chave); } catch { /* modo privado */ }
}
export async function saiDaLista() {
  const { error } = await (await abre()).rpc("sair_da_lista", { p_chave: naLista() });
  if (error) throw error;
  localStorage.removeItem(LISTA);
}

/* ---------- entrar e sair ---------- */
export async function mandaCodigo(email: string) {
  const { error } = await (await abre()).auth.signInWithOtp({ email });
  if (error) throw error;
}
export async function entra(email: string, token: string) {
  const { error } = await (await abre()).auth.verifyOtp({ email, token, type: "email" });
  if (error) throw error;
  await atualiza();
}
export async function sai() {
  await enviaAgora();
  await (await abre()).auth.signOut({ scope: "local" });
  esquece();
}
export async function apagaConta() {
  const c = await abre(), { error } = await c.rpc("apagar_minha_conta");
  if (error) throw error;
  await c.auth.signOut({ scope: "local" });
  esquece();
}
function esquece() { clearTimeout(espera); tranca(); muda({ email: null, assinatura: null, situacao: "pronta" }); }

/* ---------- assinatura e conteúdo ---------- */
export async function atualiza() {
  muda({ situacao: "carregando" });
  try {
    const c = await abre(), { data: { session }, error: e0 } = await c.auth.getSession();
    if (e0) throw e0;
    if (!session) { esquece(); return; }
    muda({ email: session.user.email ?? null });
    const { data, error } = await c.rpc("minha_assinatura").maybeSingle<{ ate: string; renova: boolean; fundador: boolean; origem: Assinatura["origem"] }>();
    if (error) throw error;
    if (!data) { tranca(); muda({ assinatura: null, situacao: "pronta" }); return; }
    const ate = Date.parse(data.ate);
    if (VENDA.aberta) {
      const r = await c.from("conteudo").select("id,tipo,dados").returns<Item[]>();
      if (r.error) throw r.error;
      if (!libera(r.data, ate) && !completo()) throw new Error("conteúdo incompleto no servidor");
    }
    muda({ assinatura: { ...data, ate } });
    await sincroniza();
    muda({ situacao: "pronta" });
  } catch (e) {
    console.warn("Conta:", e);
    muda({ situacao: "sem-conexao" });
  }
}

/* ---------- progresso em vários aparelhos ---------- */
let espera: ReturnType<typeof setTimeout> | undefined, recebendo = false, pendente = false;
async function sincroniza() {
  const c = await abre(), { data, error } = await c.from("progresso").select("dados").maybeSingle<{ dados: { progresso: unknown; extras: unknown } }>();
  if (error) throw error;
  const la = data && valida(data.dados.progresso);
  if (la) {
    const m = mescla({ progresso: progresso(), extras: extras() }, { progresso: la, extras: leExtras(data.dados.extras) });
    recebendo = true;
    try { grava(m.progresso); mudaExtras(m.extras); } finally { recebendo = false; }
  }
  const { data: { user } } = await c.auth.getUser();
  if (!user) return;
  const r = await c.from("progresso").upsert({ usuario: user.id, dados: { progresso: progresso(), extras: extras() } });
  if (r.error) throw r.error;
  pendente = false;
}
async function enviaAgora() {
  clearTimeout(espera);
  if (!pendente || !conta.assinatura) return;
  try { await sincroniza(); } catch { /* sem internet: vai na próxima abertura */ }
}

/** Só carrega o servidor para quem já entrou neste aparelho. */
export function iniciaConta() {
  if (!TEM_SERVIDOR) return;
  ouveProgresso(() => {
    if (recebendo || !conta.assinatura) return;
    pendente = true; clearTimeout(espera); espera = setTimeout(() => void enviaAgora(), 5000);
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") void enviaAgora(); });
  addEventListener("online", () => { if (conta.situacao === "sem-conexao") void atualiza(); });
  let entrou = false;
  try { entrou = !!localStorage.getItem("ausculta-conta"); } catch { /* modo privado */ }
  if (entrou) void atualiza(); else tranca();
}

/** Vagas com preço de fundador. O servidor conta; o site só mostra. */
export async function vagasFundador() {
  const { data, error } = await (await abre()).rpc("vagas_fundador");
  if (error) throw error;
  return data as number;
}

/* ---------- pagamento ---------- */
async function pedeAssinatura(corpo: { acao: "assinar"; plano: "fundador" | "normal" } | { acao: "cancelar" }) {
  const { data, error } = await (await abre()).functions.invoke("assinatura", { body: corpo });
  if (error) {
    const motivo = await (error.context as Response | undefined)?.json?.().catch(() => null) as { erro?: string } | null;
    throw new Error(motivo?.erro ?? "rede");
  }
  return data as { url?: string };
}
export async function vaiPagar(plano: "fundador" | "normal") {
  const { url } = await pedeAssinatura({ acao: "assinar", plano });
  if (!url?.startsWith("https://")) throw new Error("servico");
  location.assign(url);
}
export async function cancelaRenovacao() { await pedeAssinatura({ acao: "cancelar" }); await atualiza(); }
