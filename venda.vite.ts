import { readFileSync, readdirSync } from "node:fs";
import type { Plugin } from "vite";
import amostra from "./src/conteudo/amostra.json" with { type: "json" };
import type { Venda } from "./src/venda.ts";

const raiz = new URL("./src/conteudo/", import.meta.url);
export const le = (tipo: "achados" | "casos") =>
  readdirSync(new URL(tipo, raiz)).map((f) => JSON.parse(readFileSync(new URL(`${tipo}/${f}`, raiz), "utf8")) as Record<string, any>);

/** O que o site público mostra de um item pago: o bastante para listar e montar alternativas. */
export function resumo(tipo: "achados" | "casos", x: Record<string, any>) {
  if ((tipo === "achados" ? amostra.sons : amostra.casos).includes(x.id)) return x;
  const { id, ordem, categoria } = x, comum = { id, ordem, categoria, trancado: true, revisadoPor: x.revisadoPor };
  return tipo === "casos" ? { ...comum, queixa: x.queixa, paciente: x.paciente }
    : { ...comum, nome: x.nome, perguntas: x.perguntas, naoOferecerCom: x.naoOferecerCom, caracteristicas: "", onde: "", causas: "", fisiologia: [], torax: { vista: "anterior", marcas: [] }, gravacoes: [] };
}

/** O que falta para poder cobrar. Vazio quando está tudo pronto. */
export function pendencias(v: Venda, revisoes: (string | null)[]) {
  const f: string[] = [];
  if (!v.precos.fundador || !v.precos.normal) f.push("os dois preços");
  if (!v.checkout.fundador || !v.checkout.normal) f.push("os dois links de pagamento");
  if (!v.cancelamento) f.push("a página de cancelamento");
  if (!v.servidor.url || !v.servidor.chave) f.push("o endereço e a chave pública do servidor");
  if (!v.contato) f.push("o e-mail de contato");
  const sem = revisoes.filter((r) => !r).length;
  if (sem) f.push(`a revisão clínica de ${sem} itens`);
  return f;
}

/** Com a assinatura aberta, tira do site os textos pagos. AUSCULTA_VENDA aponta outra configuração, só para testes. */
export function vendaVite(): Plugin {
  const teste = process.env.AUSCULTA_VENDA;
  const venda: Venda = JSON.parse(readFileSync(teste ?? new URL("./src/venda.json", import.meta.url), "utf8"));
  return {
    name: "ausculta-venda",
    enforce: "pre",
    buildStart() {
      if (!venda.aberta || teste) return;
      const f = pendencias(venda, [...le("achados"), ...le("casos")].map((x) => x.revisadoPor));
      if (f.length) this.error(`A assinatura não pode abrir. Falta ${f.join(", ")}.`);
    },
    load(id) { if (teste && id.endsWith("/src/venda.json")) return readFileSync(teste, "utf8"); },
    transform(codigo, id) {
      const m = venda.aberta && /\/src\/conteudo\/(achados|casos)\/[\w-]+\.json$/.exec(id.split("?")[0]);
      if (m) return { code: JSON.stringify(resumo(m[1] as "achados" | "casos", JSON.parse(codigo))), map: null };
    },
  };
}
