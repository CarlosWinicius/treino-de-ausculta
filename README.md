# Ausculta

Treino de ausculta cardíaca e pulmonar para estudantes. Funciona no navegador, no celular e sem internet.

    npm ci
    npm run dev      # abre no computador
    npm test         # confere conteúdo, perguntas, sons e revisão espaçada
    npm run build    # gera o site em dist/

Cada envio para `main` publica a nova versão no GitHub Pages.

- Textos e perguntas: `src/conteudo/achados/`, um arquivo por achado. Veja [CONTEUDO.md](CONTEUDO.md).
- Trilhas: `src/conteudo/trilhas.ts`. Casos clínicos: `src/conteudo/casos/`, um arquivo por caso
- Assinatura: veja [ASSINATURA.md](ASSINATURA.md)
- Sons sintetizados: `src/audio/sintese.ts`
- Perguntas, revisão espaçada, simulado e cópia do progresso: `src/nucleo/`
- Telas: `src/telas/`
- Logo em SVG: `marca/`
