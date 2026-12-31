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

## Apps de Android e iPhone

Os apps usam este mesmo código, empacotado com o Capacitor. Precisa de Node 24.

    npm run app      # gera dist-app/ e copia para android/ e ios/

- O que só existe no app fica atrás de `NO_APP`, em `src/plataforma.ts`. Dentro do app não há preço nem link de compra, por regra das lojas.
- `.github/workflows/apps.yml` monta e testa os dois apps e guarda o resultado num rascunho em Releases.
- Antes de cada envio às lojas, aumente `versionCode` em `android/app/build.gradle` e `CURRENT_PROJECT_VERSION` no projeto do Xcode.
- A chave que assina o app de Android não fica no repositório.
