# Conteúdo e áudio

## Trocar um som sintetizado por gravação

1. Confirme que a licença permite o uso pretendido, inclusive venda, se for o caso.
2. Coloque o arquivo em `public/audio/`.
3. No arquivo do achado, em `src/conteudo/achados/`, preencha `gravacoes`:

       "gravacoes": [
         { "arquivo": "b3-01.mp3", "origem": "https://...", "licenca": "CC BY 4.0", "revisor": "Nome" }
       ]

Com uma ou mais gravações, o app sorteia entre elas e deixa de usar a síntese naquele achado.
Os testes recusam gravação sem origem, licença ou revisor.
Ao publicar a primeira gravação, atualize o aviso do rodapé em `src/App.tsx` e inclua os créditos que a licença exigir.

As gravações do protótipo (biblioteca Littmann) não estão aqui: não há registro de permissão para redistribuí-las.

## Revisão clínica

`revisadoPor` é `null` enquanto ninguém revisou o achado. Quem revisar põe o próprio nome.
Os textos da maioria dos achados vieram do protótipo. Estes trechos são novos e pedem mais atenção:

- Fisiologia: `dfis`, `eao`, `pca`, `atp`, `fa`, `mvd`, `gra`
- Última pergunta: `civ`, `pvm`, `iao`, `eao`, `pca`, `atp`, `fa`, `mvd`, `atpl`
- Pergunta de local: `dfis`, `eao`, `pca`, `atp`, `fa`, `mvd`, `gra`, `pvm`

Os 14 casos clínicos de `src/conteudo/casos.ts` são novos e fictícios, e nenhum foi revisado. Em cada um, confira:

- história, sinais vitais e exame;
- em quais pontos o som aparece e com que intensidade;
- diagnóstico, alternativas erradas e explicação.
