# Assinatura

Hoje a cobrança está fechada: `src/venda.json` tem `"aberta": false` e o app inteiro é livre.

Com ela aberta, quem não assina recebe a amostra de `src/conteudo/amostra.json`. Os textos dos outros sons e casos saem do site e passam a vir do servidor, só para quem tem assinatura válida.

## Peças

- `src/venda.json`: preços por ano, links de pagamento, servidor e e-mail de contato. Preço se muda aqui e na oferta da Hotmart.
- `venda.vite.ts`: tira os textos pagos do site e impede a publicação se faltar algo para abrir.
- `src/nucleo/acesso.ts`: diz o que está liberado. `src/servidor/`: lista de espera, login por código e progresso entre aparelhos.
- `supabase/migrations/`: tabelas e regras de acesso. `supabase/functions/hotmart/`: recebe os avisos de pagamento.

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
5. Na Hotmart, crie a assinatura anual com duas ofertas, fundador e normal. O aviso (webhook 2.0) aponta para a função `hotmart`, publicada sem verificação de JWT.
6. Guarde `HOTMART_HOTTOK` e `HOTMART_PRODUTO` nos segredos da função. Nunca no repositório.
7. Preencha `src/venda.json` e troque `aberta` para `true`. Faça uma compra de teste e um reembolso antes de divulgar.

As vagas de fundador são contadas pelo servidor e o app deixa de mostrar a oferta quando acabam. O link dessa oferta continua valendo na Hotmart até ser desativado lá.

Para dar acesso sem cobrança, rode no banco: `select public.da_cortesia('pessoa@exemplo.com', 12);`

Ainda não existem: o e-mail que avisa da renovação, o mês extra por indicação e o grupo de liga.
