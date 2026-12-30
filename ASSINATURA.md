# Assinatura

Hoje a cobrança está fechada: `src/venda.json` tem `"aberta": false` e o app inteiro é livre.

Com ela aberta, quem não assina recebe a amostra de `src/conteudo/amostra.json`. Os textos dos outros sons e casos saem do site e passam a vir do servidor, só para quem tem assinatura válida.

## Peças

- `src/venda.json`: preços por ano, servidor, e-mail de contato e dados de quem vende. O preço aqui é o que o site mostra; o que é cobrado vem do produto na AbacatePay. Mude os dois juntos.
- `venda.vite.ts`: tira os textos pagos do site e impede a publicação se faltar algo para abrir.
- `src/nucleo/acesso.ts`: diz o que está liberado. `src/servidor/`: lista de espera, login por código e progresso entre aparelhos.
- `supabase/migrations/`: tabelas e regras de acesso. `supabase/functions/assinatura/`: abre o pagamento e cancela a renovação. `supabase/functions/abacatepay/`: recebe os avisos de pagamento. O que é próprio da AbacatePay está só em `supabase/functions/_shared/abacatepay.ts`.

## Testar

    npm test
    ./scripts/testa-banco.sh    # precisa do Postgres instalado; usa um banco temporário

## Para ligar só a lista de espera

1. Aplique `supabase/migrations/` em um projeto novo do Supabase.
2. Preencha `servidor` (endereço e chave pública) e `contato` em `src/venda.json`.

## Para abrir a cobrança

1. Registre `revisadoPor` em cada achado e cada caso.
2. Passe este repositório para privado antes de acrescentar conteúdo pago. O que já foi publicado continua no histórico e em cópias feitas por outros.
3. Envie o conteúdo ao servidor: `node scripts/conteudo-sql.ts > conteudo.sql` e rode o arquivo no projeto.
4. No Supabase, configure um serviço de e-mail próprio e ponha `{{ .Token }}` no modelo do e-mail de login. O e-mail padrão só entrega para a equipe do projeto.
5. Na AbacatePay, crie dois produtos anuais, fundador e normal. Peça a liberação do Pix Automático ao suporte: sem ela, a assinatura só aceita cartão.
6. Publique as funções `assinatura` e `abacatepay` e guarde nos segredos do Supabase, nunca no repositório:
   - `ABACATEPAY_CHAVE`: chave da API. Com `abc_dev_`, só pagamentos de teste valem; com `abc_prod_`, só os reais. Permissões: `SUBSCRIPTION:CREATE` e `SUBSCRIPTION:DELETE`.
   - `ABACATEPAY_SEGREDO`: texto aleatório de 32 letras ou mais, o mesmo do webhook.
   - `ABACATEPAY_PRODUTO_FUNDADOR` e `ABACATEPAY_PRODUTO_NORMAL`: códigos `prod_...`.
   - `ABACATEPAY_METODOS`: `CARD` ou `PIX,CARD`.
   - `SITE`: endereço do app, com barra no fim.
7. Crie o webhook apontando para a função `abacatepay`, com os eventos `subscription.completed`, `subscription.renewed`, `subscription.cancelled`, `checkout.refunded`, `checkout.disputed` e `checkout.lost`.
8. Preencha `src/venda.json` e troque `aberta` para `true`. Faça uma compra e um reembolso de teste antes de divulgar.

Reembolso de assinatura se faz no painel da AbacatePay, em Vendas, Assinaturas. O acesso termina sozinho. Não mande ao cliente o link do Portal do cliente: lá ele consegue o valor cheio de volta a qualquer momento, mesmo depois dos 7 dias.

As vagas de fundador são contadas pelos pagamentos. Se várias pessoas pagarem ao mesmo tempo as últimas vagas, o total pode passar um pouco de 100.

Para dar acesso sem cobrança, rode no banco: `select public.da_cortesia('pessoa@exemplo.com', 12);`

Ainda não existem: o e-mail que avisa da renovação, o mês extra por indicação e o grupo de liga.
