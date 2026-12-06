# Auditoria da Mesa do Mestre

## Baseline local

Avaliação anterior às mudanças no commit `bc824eb`, com a árvore limpa. A compilação local foi servida na porta 4192. O Chromium usou perfis isolados. Os registros da primeira avaliação ficaram em `test-results-product-config/overhaul-baseline/`.

A preparação no navegador reuniu quatro protagonistas, 12 Goblins, um NPC, três encontros, duas imagens de fundo, estados, PV, relógio, notas e uma aura. A consulta de Reações abriu na Mesa. O backup de 33.277 bytes restaurou o elenco, as criaturas, os três encontros e as duas imagens em outro contexto do Chromium. A simulação teve zero erros de página. O mapa usou 735 dos 1.408 px da área de trabalho a 1.440 px de largura.

Passaram 3.262 testes unitários e 21 testes de navegador da Mesa, Biblioteca, rolador e tema. Dois testes de captura da ficha estavam desabilitados pela configuração padrão. Esses resultados confirmam o comportamento coberto pela suíte anterior.

Com 12 criaturas e cinco mapas de 30 × 30, cada tecla de uma nota serializou e gravou aproximadamente 2,6 milhões de caracteres. A gravação síncrona medida custou de 7,9 a 11,3 ms por tecla. Em Chromium, uma falha de quota ao importar manteve a mesa anterior no armazenamento, enquanto a nova Mesa em memória exibiu aviso de importação concluída. Ao arrastar de dentro de um objeto de três células, um deslocamento de 8 px mudou a âncora em dois quadrados. No modo Pan, setas moveram o cursor e a rolagem da vista ficou parada. Clicar duas vezes na origem desenhou um cone voltado para leste.

## Matriz anterior à implementação

| Requisito | Estado | Evidência inicial |
| --- | --- | --- |
| §§1–3 Objetivo, auditoria e escopo | DONE | App React/Vite, trabalho local e manual. A suíte da Mesa verifica que relógios, estados e referências preservam PV e posições até a próxima ação explícita. |
| §4 Design, temas e densidade | REFINE | `gm.css` usa tokens compartilhados, títulos serifados e uma hierarquia em três colunas. O foco em diálogos passou. A paleta escura existe em `theme-colors.ts`, mas `SheetTheme` fixa a clara, conforme o teste de regressão da ficha. |
| §5 Colunas e modos da Mesa | PARTIAL | Colunas independentes, mapa estável e ação Ampliar mapa já existem. Abaixo de 1.040 px, as ferramentas da direita descem na página. Faltam dimensões ajustáveis, recolhimento, preferências e distinção entre destaque e tela cheia. |
| §6 Cabeçalho | REFINE | Sessão, encontro, menus, tempos, busca, desfazer e backup acessíveis em `GmWorkspace.tsx`. Cabeçalho e barra ocupam duas faixas de controles. Apresentação e configurações ainda sem entrada. |
| §7 Cartões | REFINE | PV e Mana rápidos, ARM e Moral de criaturas, estados, presença e destaque existem. Selecionar abre detalhes dentro do cartão e reduz espaço da lista. Zero PV muda o estilo do título e preserva o marcador. Faltam ação realizada e acesso equivalente a ajustes específicos para protagonistas. |
| §8 Inspetor | MISSING | `GmEncounterPanels` conecta seleção do mapa à expansão de cartões, com rolagem para o cartão. A coluna direita tem relógios, notas e consulta, sem inspetor. |
| §9 Grupos, reservas e ação realizada | PARTIAL | Bestiário adicionou 12 criaturas; nomes numerados, duplicação de perfil ou estado, aliados e colocação manual existem. Faltam organizar por grupo, reservas explícitas, ordenação e marcar ou limpar ações. |
| §10 Estados e recursos por participante | PARTIAL | Catálogo de estados, ajuda, múltiplos estados, PV e Mana já funcionam. O modelo não tem contadores nomeados por participante. |
| §11 Precisão e estabilidade do mapa | BUG | A régua confirmou 4 m para dois quadrados diagonais. Grade hexagonal, toque, teclado e teste de estabilidade existem. Arrastar um objeto pela sua terceira célula muda a âncora sem ter arrastado uma célula inteira. |
| §12 Zoom e navegação | PARTIAL | Botões, Pan, ajuste à janela e encaixe existem. Pan usa setas para mudar o cursor em vez de rolar o mapa. Faltam âncora no cursor, roda e restauração de zoom; pinça precisa de verificação em gesto real. |
| §13 Ferramentas e atalhos do mapa | REFINE | Nove ferramentas com ícones, helper text e `aria-pressed`. Escape e setas locais existem. Faltam atalhos de ferramentas e hierarquia explícita para zoom e seleção. |
| §14 Calibração | PARTIAL | O diálogo aceita PNG, JPG e WebP, mantém proporção e aplica escala, offsets e reenquadramento. Medidas em células sobreviveram a zoom e recarga. Faltam cor, opacidade, ocultação e trava da camada. Cada preparação pode repetir os dados da imagem. |
| §15 Biblioteca de mapas | MISSING | `GmUnderlay` armazena a data URL no encontro. Sem catálogo, referências reutilizáveis, miniaturas, busca ou controle de exclusão por vínculo. |
| §16 Marcadores | REFINE | Formatos por categoria, cores, símbolos, iniciais, tamanhos e seletor de ocupantes na mesma âncora. Nomes de 10 px truncam e desaparecem no zoom denso. Faltam controles de informação e menu contextual acessível. |
| §17 Seleção múltipla | MISSING | `selected` é um identificador por vez. Shift + clique troca a seleção e o drag move somente um marcador. |
| §18 Áreas persistentes | BUG | As áreas temporárias usam os incrementos da calculadora; aura cobre quatro células de diâmetro no tamanho inicial. Cone sem direção distinta ainda é desenhado. Faltam persistência, edição e visibilidade das sobreposições. |
| §19 Pontos de interesse | PARTIAL | Objetos, portas e paredes já são marcadores. Falta nota própria consultável e opção de apresentação. |
| §20 Janela dos jogadores | MISSING | O roteamento só expõe Mesa, Guia e Referência. Não há canal local nem janela dedicada. |
| §21 Projeção pública | MISSING | Os modelos atuais incluem diretamente PV, notas e perfil de criaturas. Não existe projeção de campos públicos. |
| §22 Visibilidade | MISSING | Marcadores, relógios e registros não têm autorização pública, nome alternativo ou indicação de ocultação. |
| §23 Configurações públicas | MISSING | Sem preferências de apresentação, enquadramento independente ou controles de tela cheia da janela pública. |
| §24 Relógios | PARTIAL | Segmentos, edição, reinício, duplicação, arquivamento e exclusão existem. Conclusão mostra consequência e o teste confirma controle manual. Faltam escopo de encontro, ordenação, passos diretos e visibilidade autorizada. |
| §25 Notas | REFINE | Gerais, de sessão, encontro e participante, com recolhimento e texto redimensionável. Notas permaneceram isoladas após troca de encontro. Falta ponto de interesse e a gravação síncrona integral produz custo observável. |
| §26 Contadores manuais | PARTIAL | Rodada, Cena e Jornada já são independentes, sem automação. Faltam contadores nomeados de sessão ou encontro. |
| §27 Consulta integrada | REFINE | A consulta rápida e a regra de Moral abrem em diálogo sem sair da Mesa. Guia, Biblioteca e ações usam os catálogos existentes. Ao sair para outra rota, a seleção e a câmera locais se perdem. |
| §28 Favoritos | MISSING | `GmWorkspace.tsx` oferece atalhos fixos, sem favoritos de catálogo ou personalização. |
| §29 Rolador manual | PARTIAL | `QuickDiceRoller` já funciona na Mesa, reutiliza o mecanismo comum e mantém o último resultado. O teste verifica que rolar preserva a sessão. Total agregado e histórico de várias rolagens estavam ausentes. |
| §30 Encontros reutilizáveis | DONE | Salvar preparação, duplicar preparação ou estado e restaurar com confirmação. PV do cadastro global não são restaurados por encontro. |
| §31 Preparação | REFINE | Preparação com três encontros, elenco e imagens funcionou localmente. Reusar imagem, organizar reforços e preparar visibilidade ainda depende dos itens acima. |
| §§32–33 Atalhos e acessibilidade | PARTIAL | Focus visível, labels, helper text, diálogos, toque e setas presentes. Faltam atalhos documentados da Mesa, menos deslocamento ao selecionar e controles contextuais equivalentes. |
| §34 Integridade | BUG | IDs e vínculos são validados, nomes iguais continuam independentes e exclusões limpam vínculos. Importar `nextEncounterId` igual a `MAX_SAFE_INTEGER` permite uma criação que produz próximo ID inseguro. Assinatura da imagem e coerência de papel do marcador ainda precisam de verificação. |
| §§35–36 Persistência e backup | BUG | Backup v1/v2, prévia, dados/imagem incorporados e restauração limpa comprovados. A importação muda a memória antes da gravação, que pode falhar. Faltam os novos campos e armazenamento adequado para acervo volumoso. |
| §37 Histórico | PARTIAL | Até 60 ações em memória, desfazer por escopo e um registro por drag. Falta refazer e há alterações que não entram no histórico, como inclusão inicial de protagonistas. |
| §38 Desempenho | REFINE | Arrasto grava no fim; a gravação duplicada de imagem ao editar notas foi medida. Uma grande sessão mantém lista independente e rolagem de mapa estável. |
| §39 Testes | PARTIAL | Suites da Mesa cobrem identidade, mapa, toque, escala, backups e controle manual. Faltam calibração avançada, apresentação e privacidade, histórico bidirecional e carga extensa após as mudanças. |
| §40 Simulações A–H | PARTIAL | Baseline cobre preparação, combate, calibração básica, exploração, recuperação e regressões selecionadas. Cenários completos ficam para a execução final, incluindo janela pública e uso prolongado. |
| §41 Avaliação independente | PARTIAL | Revisões iniciais de usabilidade, mapa, arquitetura e escopo feitas por agentes distintos. Avaliação posterior pendente. |
| §§42–43 Pontuação e metas | PARTIAL | Medições iniciais no navegador registradas abaixo. Faltam comparativos equivalentes e pontuação final. |
| §§44–46 Execução, critérios e relatório | PARTIAL | Auditoria local e classificação feitas antes do produto. Implementação, reavaliação e relatório final são etapas seguintes. |

## Medições iniciais

| Operação | Interações no fluxo observado | Tempo da automação |
| --- | --- | ---: |
| Reduzir 1 PV | Um clique | 48 ms |
| Adicionar 12 criaturas conhecidas | Abrir, pesquisar, escolher, preencher quantidade e confirmar | 154 ms na simulação integrada, 352 ms na suíte Playwright |
| Avançar relógio | Um clique em um segmento | 43 ms |
| Abrir a regra de Reações | Um clique | 87 ms |
| Trocar de encontro | Uma escolha no seletor | 16 ms |
| Restaurar um backup com protagonistas | Abrir, escolher arquivo e confirmar | 470 ms na suíte Playwright |

Os tempos são medições de automação no mesmo computador. A comparação posterior repetirá tarefas e dimensões antes de interpretar diferenças.

## Alterações e decisões

- **Mesa e participantes.** Painéis laterais redimensionáveis e recolhíveis com restauração local. O destaque do mapa e o mapa ampliado preservam o encontro. O inspetor mostra o mesmo participante selecionado pela lista ou pelo mapa e devolve o foco ao fechar. Os cartões mantêm os atalhos de PV, Mana, estados e ação realizada. Grupos, ordenação e filtro de presença organizam participantes e reforços. No celular, o inspetor abre junto à borda inferior e preserva o acesso ao mapa.
- **Mapa.** A posição segurada durante o arrasto continua presa ao ponteiro. A prévia valida o tamanho completo da peça. A seleção em grupo funciona por acrescimento, região e teclado. O deslocamento em grade hexagonal conserva posições relativas. A roda usa o cursor como âncora e Pan aceita setas e pinça. Sobreposições persistentes usam a geometria da calculadora, com edição, duplicação, deslocamento e visibilidade. Marcadores têm etiquetas externas, representação a zero PV, menu contextual e notas privadas em pontos de interesse.
- **Acervo e calibração.** Escala proporcional, posicionamento, reenquadramento e trava da imagem. Cor, opacidade e exibição da grade são independentes da escala mecânica. O acervo pesquisa, renomeia e reutiliza imagens. Uma imagem vinculada a um encontro ou preparação fica protegida contra exclusão. O IndexedDB armazena as imagens pelo conteúdo e o registro local retém as referências e calibrações. O backup v3 incorpora cada imagem uma vez. Backups v1 e v2 continuam importáveis.
- **Apresentação local.** Uma segunda janela recebe somente a projeção pública pelo `BroadcastChannel`. A imagem de fundo requer autorização. NPCs, criaturas e objetos permanecem ocultos até serem revelados. Nomes públicos podem ser independentes dos nomes de cadastro. A janela tem câmera própria ou espelhada, recebe atualizações incrementais e recupera o mapa após recarga. As preferências ficam no navegador do mestre.
- **Acompanhamento e consulta.** Relógios de encontro, sessão e gerais, com progresso direto, ordenação e opção de publicação. Estados, relógios e contadores continuam manuais. Notas têm busca e expansão. Favoritos da consulta guardam identificadores dos catálogos. O rolador compartilhado apresenta os resultados individuais e o histórico das últimas rolagens na Mesa. O tema da Mesa é independente da ficha.
- **Integridade.** Validação de referências de mapa, identidade e compatibilidade de marcadores. A substituição da Mesa só é confirmada após gravar os dados. Desfazer e refazer preservam escopo e notas. Editar o visual e a nota de um marcador vinculado gera uma operação de histórico.

O trabalho reutilizou a arquitetura React/Vite, os componentes de regras e estados, o Bestiário, o motor manual de dados, a calculadora, os diálogos e as paletas existentes.

## Evidências visuais

| Vista | Captura |
| --- | --- |
| Combate antes da reorganização | [Mesa anterior](mesa-do-mestre-capturas/antes-desktop-combate.png) |
| Mesa desktop com 18 marcadores | [Mesa completa](mesa-do-mestre-capturas/depois-desktop-mesa-cheia.png) |
| Seleção de um inimigo | [Inspetor em desktop](mesa-do-mestre-capturas/depois-desktop-inspetor.png) |
| Superfície do mapa em destaque | [Mapa em destaque](mesa-do-mestre-capturas/depois-desktop-mapa-destaque.png) |
| Aparência escura | [Mesa em tema escuro](mesa-do-mestre-capturas/depois-desktop-tema-escuro.png) |
| Inspeção por toque | [Inspetor em 390 px](mesa-do-mestre-capturas/depois-mobile-inspetor.png) |
| Fundo, escala e visual da grade | [Calibração](mesa-do-mestre-capturas/depois-calibracao.png) |
| Segunda janela com alias e área revelada | [Apresentação pública](mesa-do-mestre-capturas/apresentacao-jogadores.png) |

Na avaliação independente, o cartão do Goblin selecionado caiu de 474 para 85 px. Em 1.024 × 768 o primeiro relógio passou de y=1.214 para y=420. Em 1.440 × 940 a área visível do mapa passou de 713 para 814 px no cenário comparável dos juízes. Os controles móveis de PV no inspetor mediram 44 × 44 px. No tema escuro, o texto de Mana atingiu contraste de 8,44:1 e o chip Amedrontado, incluindo a ação de remoção, 5,92:1.

## Simulações de aceite

| Cenário | Evidência na interface |
| --- | --- |
| A · Preparação | Sessão de auditoria com elenco de quatro, criaturas duplicadas, NPC, relógios e notas. O roteiro de acervo preparou cinco salas com imagens distintas e reutilizou uma imagem na sexta. |
| B · Combate | Cena capturada com quatro protagonistas, 13 inimigos e um NPC, 18 marcadores. No roteiro integrado de carga, quatro protagonistas, 12 inimigos e um NPC compartilharam um mapa de 30 × 30. Foram exercitados dois estados no mesmo inimigo, um cone persistente, um relógio completo, consulta de Moral, mudanças de PV e seleção. A conclusão do relógio preservou o elenco. |
| C · Calibração | Imagens de proporções variadas, escala 137%, trava, ajuste visual da grade, zoom, redimensionamento, recarga e backup. A prévia e o mapa conservaram a calibração em unidades da grade. |
| D · Apresentação | Duas janelas no Chromium. Verificação do conteúdo do canal e do DOM, opt-in do fundo, aliases, ocultação, áreas, relógio, troca de encontro, revisão antiga, abertura tardia, recarga e câmera independente/espelhada. |
| E · Exploração | Notas separadas, ponto de interesse com nota privada, relógios, consulta de Moral, reações e tabelas. A conclusão de relógio exibiu a consequência cadastrada para decisão do mestre. |
| F · Recuperação | Backup portátil em outro contexto de navegador, com referências deduplicadas, imagens correspondentes, posição e trava. Falha de quota simulada manteve os dados da sessão anterior acessíveis e exibiu erro antes de confirmar a importação. |
| G · Uso prolongado simulado | Cinco mapas 30 × 30, 17 participantes, 140 gravações, alternância de salas, alterações manuais de PV, tempo, inspeção e histórico. A amostra automatizada registrou uma tarefa longa de 75 ms e zero erros de página. |
| H · Regressão | Suítes unitárias e de navegador cobrem também criação, jogo, progressão, importação, exportação, temas, catálogos e calculadoras. A execução final e eventuais casos pulados estão registrados abaixo. |

## Métricas após as alterações

| Operação | Auditoria anterior | Candidato final |
| --- | ---: | ---: |
| Selecionar pelo mapa | Um clique, 46 ms | Um clique, 73 ms |
| Reduzir 1 PV | Um clique, 58 ms | Um clique, 85 ms |
| Consultar um ataque após selecionar | Um clique, 39 ms | Um clique, 70 ms |
| Consultar Moral já visível | Um clique, 95 ms | Um clique, 119 ms |
| Cadastrar Troll conhecido | Quatro ações, 151–170 ms | Quatro ações, 205 ms |
| Cadastrar 12 Goblins | Cinco ações, 179–189 ms | Cinco ações, 224 ms |
| Avançar relógio | Um clique, 29 ms | Um clique, 69 ms |
| Trocar de encontro | Uma escolha, 25 ms | Uma escolha, 38 ms |
| Abrir apresentação | Recurso ausente | Um clique, 1.652 ms até o mapa na segunda janela |
| Revelar um inimigo | Recurso ausente | Menu contextual e confirmação, 439 ms até o nome público aparecer |
| Digitar uma tecla nas notas com cinco mapas grandes | 2,61 MB por gravação, 7,9–11,3 ms de serialização e escrita | Cerca de 18,7 KB por gravação, até 0,2 ms de serialização e escrita na amostra de oito teclas |

Os fluxos breves usam medições de automação dos juízes. A comparação de escrita usa cenários comparáveis, com 2,61 MB de imagens na versão anterior e 2,93 MB na posterior. O ensaio acelerado de 140 gravações levou 8,5 s. A coleta de lixo explícita antes e depois mediu aproximadamente 13,7 e 13,0 MB de heap, respectivamente. Isso caracteriza a amostra, incluindo o custo isolado de escrita, sem inferir a latência de uma sessão de horas.

A repetição com o combate complexo registrou 143 gravações, cerca de 18,9 KB de metadados, cinco trocas de encontro entre 22 e 63 ms e zero erros de página ou tarefas superiores a 50 ms na amostra instrumentada. O JavaScript inicial comprimido passou de cerca de 410 para 416 KB. A Mesa e a apresentação continuam em módulos carregados sob demanda.

## Pontuação

| Critério | Peso | Antes | Depois | Evidência |
| --- | ---: | ---: | ---: | --- |
| Eficiência durante sessões | 25% | 6,0 | 8,0 | Julgamento independente. Ações frequentes mantêm acessos diretos; o inspetor libera a lista e mantém relógios à vista no notebook. |
| Confiabilidade e integridade | 20% | 6,0 | 8,4 | Quota simulada, backup em perfil limpo, validação de vínculos e refazer por escopo. |
| Design e organização visual | 20% | 6,0 | 8,3 | Julgamento independente, capturas comparáveis, área útil e contraste medido nos dois temas. |
| Qualidade do mapa | 15% | 6,0 | 8,5 | Correções reproduzidas, deslocamento em grupo, pinça, âncora da roda, preparação e calibração. |
| Apresentação aos jogadores | 10% | 0,0 | 8,5 | Projeção inspecionada em duas janelas com troca, recarga, visibilidade e recuperação. |
| Desempenho | 5% | 6,0 | 8,0 | Medição do volume e do tempo de persistência, ensaio de gravações e uma tarefa longa observada. |
| Simplicidade arquitetural | 5% | 8,0 | 7,0 | A arquitetura segue frontend e manual. Acervo, revisão pública e histórico aumentaram o número de módulos. |
| Total ponderado | 100% | 5,5 | 8,2 | Notas arredondadas a uma casa. |

Os ciclos mudaram a interface com base em medidas do baseline. A primeira versão do inspetor descia os relógios, então a altura interna foi limitada. A abertura por toque restaurava a rolagem da inspeção anterior, então passou a partir do topo. A grade no celular recuou com a adição de controles, então os seletores de sessão e encontro foram compactados. A leitura de estados no tema escuro recebeu contraste próprio. O canal público passou a reaproveitar a imagem quando o quadro muda apenas câmera ou marcadores.

## Atalhos

| Onde está o foco | Tecla | Ação |
| --- | --- | --- |
| Mesa | `/` | Abrir busca. |
| Mesa | `Ctrl+Z` ou `⌘+Z` | Desfazer. Acrescente `Shift` para refazer. |
| Mapa | `M`, `P`, `R` | Mover, deslocar a vista ou medir. |
| Mapa | `F`, `0`, `+`, `−` | Ajustar à janela, restaurar zoom ou ajustar a aproximação. |
| Mapa | Setas, `Enter` ou `Espaço` | Mover pela grade e marcar uma célula. No modo Deslocar, setas rolam a vista. |
| Marcador | `Shift+F10` ou tecla de menu | Abrir ações contextuais. |
| Mapa com ponteiro | `Shift` + clique ou arraste | Acrescentar um marcador ou selecionar por região. |
| Mapa e inspetor | `Esc` | Cancelar a ação mais interna ou fechar o painel. |
| Separador das colunas | Setas, `Home` ou `End` | Ajustar largura ou ir ao limite. |

## Limites observados

- A grade inteira ainda pede rolagem em telas baixas. Focar ou ampliar o mapa oferece um enquadramento maior. Em escalas densas a legenda do selecionado tem prioridade visual.
- A janela pública deve ser compartilhada pelo mestre na mesma origem e no mesmo navegador. Ao recarregar a janela do mestre, abrir novamente a apresentação reconecta o novo canal. Permissões de popup e tela cheia dependem do navegador.
- O Chromium foi usado para desktop, notebook e toque emulado. A amostra de estresse é acelerada. Dispositivos físicos e uma sessão presencial de várias horas ficam sem verificação nesta rodada.
- A calibração usa escala, arraste, setas e grade ajustável. Encaixe por dois pontos, edição rica de notas e automação de exploração ficaram fora desta rodada.
- Excluir uma imagem livre limpa o histórico em memória para que uma ação desfeita não recrie referência à imagem removida. As preferências de layout, tema e apresentação são locais ao navegador.

## Verificação do candidato

- `npm test` executou 3.272 testes unitários em 25 arquivos, todos aprovados.
- `npm run build` aprovou TypeScript e compilação de produção. Os caminhos relativos do build e as rotas por hash preservam a hospedagem estática.
- A regressão Chromium listou 130 cenários. 127 passaram na execução completa, dois de captura eram opt-in, e a consulta ao Guia encontrou um status que agora permanece no DOM oculto para preservar a câmera e a seleção. A asserção passou a verificar a invisibilidade. A reexecução da Biblioteca aprovou os quatro cenários, totalizando 128 cenários distintos aprovados. A suíte de acervo também foi reexecutada após acrescentar exclusão de imagem livre e recarga.
- O repositório permaneceu no mesmo `HEAD` da auditoria. As alterações da implementação e as evidências ficaram no workspace local.

**Resultado da avaliação: READY WITH LIMITATIONS.** Pronto para uso local e para as sessões representadas pelos roteiros. Validação adicional em navegadores diferentes, em dispositivos físicos e em sessões de várias horas continua pertinente.
