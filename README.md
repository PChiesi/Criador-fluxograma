# Criador de Fluxogramas

Monte fluxogramas direto no navegador, sem instalar nada e sem login. Cada forma já traz o botão **+** que inclui a próxima, ligada e alinhada.

**Usar agora:** https://pchiesi.github.io/Criador-de-Fluxogramas/

## Como usar

- **+ azul:** inclui a próxima forma. Passe o mouse para escolher outra forma; arraste para ligar a uma que já existe.
- **Tab:** escreva, Tab, escreva, Tab. O fluxo cresce sozinho.
- **Menu lateral:** formas de fluxograma, setas em todas as direções, notas e raias. Clique para ligar à forma selecionada ou arraste para onde quiser. Soltar em cima de uma seta inclui a forma no meio.
- **Organizar:** alinha e espaça tudo, de cima para baixo ou da esquerda para a direita.
- **Baixar:** PNG, JPG, SVG, PDF (vetorial) ou HTML. O HTML abre em qualquer navegador e pode ser reaberto aqui para editar.

Os fluxos ficam salvos no próprio navegador. Nada vai para a internet.

## Código

`index.html` é gerado: edite os arquivos em `src/` e rode `node build.mjs`.

| Arquivo | O que tem |
|---|---|
| `src/formas.js` | Desenho das formas, setas do menu e cores |
| `src/nucleo.js` | Texto, caminho das setas, organizar, leitura de arquivos |
| `src/exportar.js` | SVG, imagem, PDF e HTML |
| `src/app.js` | Tela, mouse, teclado, menus |

Testes (precisam do Playwright): `node tests/montar.js`, `node tests/exportar.js`, `node tests/casos.js`, `node tests/celular.js`.

Fonte da interface: [Barlow](https://github.com/jpt/barlow), licença OFL (`src/Barlow-LICENSE.txt`).
