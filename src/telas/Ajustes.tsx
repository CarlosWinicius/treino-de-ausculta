import { useState } from "react";
import { para, toca, tomGrave, useTocador } from "../audio/tocador";
import { extrasVazios, geraCopia, METAS, mudaExtras, restauraCopia, useExtras } from "../nucleo/extras";
import { useConta } from "../servidor/conta";
import { zera } from "../nucleo/progresso";
import { NO_APP } from "../plataforma";
import { VENDA } from "../venda";

const TEMAS = [["", "Igual ao aparelho"], ["claro", "Claro"], ["escuro", "Escuro"]] as const;

export function Ajustes() {
  const { assinatura } = useConta(), { meta } = useExtras(), { chave } = useTocador();
  const [tema, setTema] = useState(document.documentElement.dataset.tema ?? "");
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [confirma, setConfirma] = useState(false);
  const mudaTema = (t: string) => {
    if (t) document.documentElement.dataset.tema = t; else delete document.documentElement.dataset.tema;
    try { if (t) localStorage.setItem("ausculta-tema", t); else localStorage.removeItem("ausculta-tema"); } catch { /* modo privado */ }
    setTema(t);
  };
  const baixa = async () => {
    const nome = `ausculta-${new Date().toLocaleDateString("sv")}.json`;
    if (NO_APP) {
      try { await (await import("../nucleo/nativo")).compartilhaCopia(nome, geraCopia()); }
      catch { setAviso({ ok: false, texto: "A cópia não foi gerada. Tente de novo." }); }
      return;
    }
    const a = document.createElement("a"), u = URL.createObjectURL(new Blob([geraCopia()], { type: "application/json" }));
    a.href = u; a.download = nome; a.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  };
  const abre = async (f?: File) => {
    if (!f) return;
    try { restauraCopia(await f.text()); setAviso({ ok: true, texto: "Progresso restaurado." }); }
    catch { setAviso({ ok: false, texto: "Este arquivo não é uma cópia do Ausculta. Escolha o arquivo .json que você salvou aqui." }); }
  };
  return (
    <section className="inicio">
      <h1>Ajustes</h1>
      <fieldset><legend>Meta por dia</legend><div className="escolhas">{METAS.map((m) => <button key={m} aria-pressed={meta === m} onClick={() => mudaExtras({ meta: m })}>{m} sons</button>)}</div></fieldset>
      <fieldset><legend>Aparência</legend><div className="escolhas">{TEMAS.map(([k, n]) => <button key={k} aria-pressed={tema === k} onClick={() => mudaTema(k)}>{n}</button>)}</div></fieldset>
      {NO_APP && VENDA.aberta && <><h2>Sua conta</h2><p>Quem já assina entra com o mesmo e-mail e libera o acervo inteiro.</p><a className="secundario" href="#/conta">{assinatura ? "Ver sua conta" : "Entrar"}</a></>}
      <h2>Fones</h2>
      <p>B3, B4 e o ruflar mitral são graves e quase somem no alto-falante do celular. O teste toca pulsos graves: se você não os ouvir bem, troque de fone.</p>
      <button className="secundario" onClick={() => (chave === "fone" ? para() : void toca("fone", tomGrave()))}>{chave === "fone" ? "Parar teste" : "Testar o fone"}</button>
      <h2>Seu progresso</h2>
      <p>{assinatura ? "Ele acompanha a sua conta: entre com o mesmo e-mail em outro aparelho para continuar de onde parou." : "Ele fica só neste aparelho. Para levar a outro, salve uma cópia e restaure lá."}</p>
      <div className="linha-botoes">
        <button className="secundario" onClick={() => void baixa()}>{NO_APP ? "Salvar cópia" : "Baixar cópia"}</button>
        <label className="secundario arquivo">Restaurar cópia<input type="file" accept=".json,application/json" onChange={(e) => { void abre(e.target.files?.[0]); e.target.value = ""; }} /></label>
        {!confirma && <button className="secundario" onClick={() => setConfirma(true)}>Apagar progresso</button>}
      </div>
      <p role="status" className={aviso && !aviso.ok ? "erro" : undefined}>{aviso?.texto}</p>
      {confirma && <><p>Isto apaga respostas, revisões, casos e simulados {assinatura ? "de todos os seus aparelhos" : "deste aparelho"}. Não dá para desfazer.</p>
        <div className="linha-botoes"><button className="perigo" onClick={() => { mudaExtras({ ...extrasVazios(), meta, zeradoEm: Date.now() }); zera(); setConfirma(false); setAviso({ ok: true, texto: "Progresso apagado." }); }}>Apagar tudo</button>
          <button className="secundario" onClick={() => setConfirma(false)}>Manter</button></div></>}
    </section>
  );
}
