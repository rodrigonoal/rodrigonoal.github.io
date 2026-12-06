# Refinamento da Mesa do Mestre

## Auditoria inicial

Os três cenários da versão anterior passaram no Chromium. No uso manual, selecionar um Goblin na lista deixava outro Goblin destacado no mapa. A grade de 12 colunas usava 499 de 651 pixels disponíveis a 1.440 px. Os detalhes do inimigo apareciam no cartão, mas Armadura e Moral ficavam ocultas até expandi-lo. A comparação visual confirmou que os seletores, os atalhos e o campo de notas disputavam altura com o mapa. A auditoria do código também encontrou um histórico que restaurava a Mesa inteira a partir de uma operação de um único encontro.

## Correções e decisões

- A seleção da lista e a da grade apontam para o mesmo participante. Protagonistas com o mesmo nome recebem um identificador visível. O registro vinculado fornece nome, cor e símbolo ao marcador.
- Protagonistas, inimigos, NPCs e objetos têm controles condizentes com seus papéis. A importação da ficha cria um cadastro independente. Arquivar preserva o cadastro. Excluir limpa os vínculos atuais e preparados.
- A interface em três colunas concentra participantes à esquerda, mapa ao centro e acompanhamento à direita. Os cartões mostram PV, estados, presença, Armadura e Moral. Há rolagem própria em listas de participantes extensas. A consulta de Moral abre diretamente a regra e as outras consultas ficam na lateral. A grade de 12 colunas passou a ocupar os 711 pixels disponíveis no desktop de 1.440 px.
- A grade usa quadrados de 2 m. Zoom e deslocamento só alteram a vista. Cone e Linha usam origem e direção. A régua conta um quadrado por passo diagonal. Paredes e portas usam marcadores retangulares simples, com dimensões em quadrados.
- Os contadores de Rodada, Cena e Jornada pertencem à sessão. O mestre pode criar relógios da sessão e persistentes, assim como notas gerais, por sessão, por encontro e por participante.
- O backup passou para a versão 2, com migração da versão 1. A importação valida vínculos e mostra uma prévia. Desfazer considera o escopo da alteração, preserva notas digitadas e apresenta a operação no texto auxiliar do botão.

## Verificação no navegador

| Simulação | Resultado observado |
| --- | --- |
| A · Preparação | Quatro protagonistas, três encontros nomeados e seleção de presença por encontro. Os PV do protagonista atravessam a troca. |
| B · Combate | Quatro Goblins, um Troll e uma Sentinela adicionados. Seleção de fichas a partir de marcadores sobrepostos. Dano, cura e estados independentes. Duplicação tanto do perfil original quanto do estado atual. |
| C · Mapa e magia | Arraste, teclado, toque, régua, zoom, redimensionamento, pan e áreas verificadas no navegador. Uma grade pequena demais é recusada. O desenho das áreas preserva PV e estados. |
| D · Exploração | Cinco salas percorridas com notas independentes, Cenas, relógio e reação consultada pelo resultado físico informado. O relógio cheio apenas apresenta a consequência. |
| E · Sessão extensa | Quatro protagonistas, 12 criaturas, dois relógios, estados e uma nota longa em uma Mesa de 1.440 px. A lista retém os cartões e a grade mantém suas dimensões. |
| F · Recuperação | Recarga, reabertura do perfil Chromium e importação em contexto limpo. Um cadastro excluído não reaparece ao restaurar a preparação. Com falha simulada de quota, o backup ainda exporta a Mesa em memória. |
| G · Controle manual | Incrementos de tempo, relógios e marcadores sem mudanças mecânicas adicionais. A ficha original permanece independente dos ajustes da Mesa. |

## Interações e tempos

Medições automatizadas no Chromium local incluem a confirmação visual do resultado. A digitação humana, a leitura e a latência de um computador diferente não estão representadas.

| Ação | Interações | Tempo medido |
| --- | --- | --- |
| Ajustar 1 PV | Um clique no cartão | — |
| Dano específico | Selecionar a criatura, informar a quantidade e aplicar | — |
| Consultar Armadura ou Moral | Valor à vista | — |
| Abrir ações | Selecionar e expandir Ações e Habilidades | — |
| Selecionar ou mover no mapa | Um clique para selecionar. Um arraste para mover. | — |
| Avançar Rodada ou relógio | Um clique no controle correspondente | — |
| Adicionar criatura conhecida | Abrir, pesquisar, escolher e adicionar | 0,44 s |
| Adicionar 12 cópias | Mesmo fluxo, com quantidade informada | 0,48 s |
| Criar protagonista simples | Abrir, preencher o nome e salvar | 0,51 s |
| Restaurar backup válido | Abrir, escolher o arquivo e confirmar | 0,59 s |

## Capturas e limites da verificação

- [Antes, desktop de 1.440 px](../test-results-gm/antes-refinamento-desktop.png)
- [Depois, desktop de 1.440 px](../test-results-gm/depois-refinamento-1440.png)
- [Depois, notebook de 1.280 px](../test-results-gm/depois-refinamento-1280.png)
- [Depois, celular de 390 px](../test-results-gm/depois-refinamento-390.png)

O Vitest aprovou 3.248 testes. A suíte ampla do Playwright teve 99 aprovados e dois casos visuais opcionais. A rodada dedicada de 17 casos aprovou os casos opcionais, o backup do jogador e as operações da Mesa. A verificação final do build aprovou os nove testes da Mesa, incluindo a troca de encontro com os três contadores preservados. O build estático abriu por link direto sob `/vagabond/#gm`, com navegação entre a Mesa e a ficha.

**READY WITH LIMITATIONS** para teste de mesa. O build estático e as operações principais foram verificados com Chromium desktop e toque emulado. Equipamentos móveis físicos, outros motores de navegador e o deploy no GitHub Pages ficam fora da verificação local. Os perfis usam os resumos e índices existentes, com a página do livro indicada para detalhes editoriais e exceções. Os participantes usam marcadores de um quadrado e os objetos têm dimensões ajustáveis. O escopo de cada relógio é escolhido na criação. As áreas de magia são visualizações temporárias. A altura da Linha aparece como medida ao lado do mapa em planta.
