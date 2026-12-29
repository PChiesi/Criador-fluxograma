# Criador de Fluxogramas

Monte fluxogramas direto no navegador, sem instalar nada e sem login. Cada forma já traz o botão **+** que inclui a próxima, ligada e alinhada.

**Usar agora:** https://pchiesi.github.io/Criador-fluxograma/

## Como usar

- **+ azul:** inclui a próxima forma. Passe o mouse para escolher outra forma; arraste para ligar a uma que já existe.
- **Tab:** escreva, Tab, escreva, Tab. O fluxo cresce sozinho.
- **Menu lateral:** formas de fluxograma, setas em todas as direções, notas e raias. Clique para ligar à forma selecionada ou arraste para onde quiser. Soltar em cima de uma seta inclui a forma no meio.
- **Imagens:** copie de qualquer lugar e cole com Ctrl+V, arraste o arquivo para a tela ou use o botão Imagem do menu.
- **Várias formas:** selecione e puxe um canto para mudar o tamanho de todas na mesma proporção.
- **Organograma:** em Novo, comece pelo modelo ou cole uma lista do Excel (nome, cargo e superior). O alinhamento é automático; solte um cartão sobre outro para trocar o superior.
- **Organizar:** alinha e espaça tudo, de cima para baixo ou da esquerda para a direita.
- **Baixar:** PNG, JPG, SVG, PDF (vetorial) ou HTML. O HTML abre em qualquer navegador e pode ser reaberto aqui para editar.

Os fluxos ficam salvos no próprio navegador. Nada vai para a internet.

## Código

`index.html` é gerado: edite os arquivos em `src/` e rode `node build.mjs`.

| Arquivo | O que tem |
|---|---|
| `src/formas.js` | Desenho das formas, setas do menu e cores |
| `src/nucleo.js` | Texto, caminho das setas, organizar, leitura de arquivos |
| `src/imagens.js` | Imagens: reduzir, guardar no navegador |
| `src/organograma.js` | Organograma: alinhamento e lista do Excel |
| `src/exportar.js` | SVG, imagem, PDF e HTML |
| `src/app.js` | Tela, mouse, teclado, menus |

Testes (precisam do Playwright): `node tests/<nome>.js`, um arquivo por assunto.

Fonte da interface: [Barlow](https://github.com/jpt/barlow), licença OFL (`src/Barlow-LICENSE.txt`).
