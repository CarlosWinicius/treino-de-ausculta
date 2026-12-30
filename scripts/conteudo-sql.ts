/* Gera o SQL que põe o conteúdo pago no servidor: node scripts/conteudo-sql.ts > conteudo.sql */
import { le } from "../venda.vite.ts";

const texto = (t: string) => `'${t.replaceAll("'", "''")}'`;
const linhas = (["achados", "casos"] as const).flatMap((t) => le(t).map((x) => `(${texto(x.id)}, '${t.slice(0, -1)}', ${texto(JSON.stringify(x))}::jsonb)`));
console.log(`begin;\ndelete from public.conteudo;\ninsert into public.conteudo (id, tipo, dados) values\n${linhas.join(",\n")};\ncommit;`);
