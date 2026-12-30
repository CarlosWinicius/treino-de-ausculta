# Treino de ausculta

Treino de ausculta cardíaca e pulmonar para estudantes. Funciona no navegador, no celular e sem internet.

    npm ci
    npm run dev      # abre no computador
    npm test         # confere conteúdo, perguntas, sons e revisão espaçada
    npm run build    # gera o site em dist/

Cada envio para `main` publica a nova versão no GitHub Pages.

- Textos e perguntas: `src/conteudo/achados/`, um arquivo por achado. Veja [CONTEUDO.md](CONTEUDO.md).
- Sons sintetizados: `src/audio/sintese.ts`
- Sorteio das perguntas e revisão espaçada: `src/nucleo/`
- Telas: `src/telas/`
