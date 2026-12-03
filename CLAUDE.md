# Pixel & PIB
Jogo 8-bit sobre a vida de um economista, para o dono descobrir, se divertindo, se quer essa carreira. É um app à parte, fora do ATLAS (no máximo um link lá). O dono joga quase só no navegador do celular.

## Prioridade nº 1: nenhum progresso do jogador pode se perder
- Nunca mude a chave do localStorage (`pixel-e-pib:jogo`) sem migrar os dados antigos no próprio jogo e testar a migração.
- `Logica.limpar` precisa aceitar todo formato que já existiu (estado puro ou arquivo exportado) e nunca descartar campo válido; campos desconhecidos ficam. Campo novo entra em `novoJogo`, em `limpar` e nos testes.
- Ações que substituem tudo (importar, restaurar, jogo novo) guardam antes uma cópia (`PixelSeguranca.copiaAntes`). O jogo guarda uma cópia por dia ao abrir (`copiaDoDia`) e mostra as cópias em Dados e cópias.
- Cenas são atômicas: durante uma cena o disco guarda o estado de antes dela (`base`); `confirmar()` grava pontos seguros. Se o app fechar no meio, a cena recomeça do zero, sem duplicar nada. Eventos marcam `flags["ev:<id>"]` ao começar; etapas (`pendente`) ficam no estado até serem resolvidas.
- O jogo nunca recarrega sozinho com versão nova: mostra "Versão nova pronta" e só recarrega quando o dono tocar, depois de salvar.
- O service worker só mexe nos caches com prefixo `pixel-e-pib-`. Suba o número em `sw.js` quando mudar os arquivos.
- Antes de concluir mudança que toca dados ou jogo: `node --test` e `node testes/navegador.js`.

## Regras
- HTML, CSS e JavaScript puros, sem build e sem framework. Funciona aberto direto no navegador e no GitHub Pages.
- Mobile first: tela de videogame portátil com direcional, A, B e MENU por toque (teclado também funciona: setas, Z, X, M).
- Lógica (tempo, dinheiro, pontuação, conceitos, relatório) fica em `logica.js`, separada da interface, com testes em `testes/logica.test.js`. Todo bug corrigido ganha um teste.
- Interface, comentários, textos do jogo e commits em português. Commits pequenos.
- Tom: base real, apresentação divertida. Conceitos de economia aparecem por cima, guiados pelo Prof. Moeda, sem virar aula. Nada de números ou nomes que imitem instituições reais como se fossem elas (os nomes de empresas e personagens são inventados).
- Texto com gênero do jogador: `pront[o|a|e]` e `{nome}` (ver `Logica.texto`).

## Arquivos
- `index.html`: página, CSS e ordem dos scripts.
- `logica.js`: regras do jogo (sem DOM). `seguranca.js`: cópias automáticas (adaptado do ATLAS).
- `arte.js`: pixel art em código (personagens em grades 16×16, móveis e prédios com retângulos, ícones da interface).
- `mundo.js`: salas 10×9, legenda dos mapas, personagens e onde cada um aparece.
- `roteiro.js`: falas, eventos (`EVENTOS`), aulas especiais, interações e etapas (intro, vestibular, prova, feira, avaliação).
- `micro.js`: microjogos (curva de oferta e demanda, caça-dados, planilha relâmpago, apresentação).
- `jogo.js`: motor (laço, movimento, diálogos, painéis, celular, salvar, sons). Expõe `window.PixelJogo` para os testes.
- `fontes/pixelify.woff2`: fonte Pixelify Sans (licença OFL em `fontes/OFL.txt`).

## Capítulo 1 (pronto)
Prólogo (2 meses até o vestibular) → faculdade (4 semestres de 3 meses, prova no fim de cada um) → feira de estágios → estágio (3 meses) → relatório "Isso é pra mim?".
13 conceitos no Caderno. Próximo capítulo planejado: formatura, encruzilhada de carreiras (mercado, concurso, consultoria, academia) e a fase do Copom.
