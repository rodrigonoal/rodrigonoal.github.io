# Aceitação · Vagabond Alpha 4

**NOT READY para certificação RAW integral.** A ficha, o build estático e as jornadas abaixo estão funcionais. Para atingir o critério de aceitação do Goal, ainda falta fechar o inventário de cláusulas atômicas e verificar todas as interações de fontes e variantes que ele exige.

## Fonte e evidência independente

Vagabond Core Rulebook v3 Alpha 4, nível 1. As páginas de referência são as impressas. A página física correspondente é a impressa mais quatro. Os catálogos usam apenas essa versão do PDF.

| Conjunto | Confrontado | Evidência |
|---|---:|---|
| Ancestralidades, classes e atributos | 7/7, 18/18 e 8/8 arrays | [Inventário de pessoas](source-people.json), [testes de criação](../tests/creation-regressions.test.ts) |
| Ocorrências de traços, habilidades e talentos | 20/20, 36/36 e 109/109 | [Auditoria de pessoas](source-people.md), [testes e testemunhas por talento](../tests/people.test.ts) |
| Pacotes, equipamentos e metais | 36/36, 344/344 e 9/9 perfis de metal | [Auditoria de equipamentos](source-gear.md), [preços e aquisição](../tests/gear-source.test.ts) |
| Feitiços, itens alquímicos e fórmulas elegíveis | 59/59, 86/86 e 32/32 | [Auditoria de magia](source-magic.md), [testes de fonte](../tests/magic-source.test.ts) |
| Combinações reais, pacotes com exportação e Hazel | 126/126, 36/36 e 1/1 | [Matriz de fichas](../tests/build-matrix.test.ts), [ficha de Hazel](example-hazel.json) |
| Combinações arma ou armadura × metal | 396/396 casos de preço, viabilidade e efeitos | [Matriz de fabricação](../tests/gear-source.test.ts) |
| Fontes de aprendizado de feitiço | 413/413 da classe e 118/118 de Elfo e Segredo mágico | [Matriz de fichas](../tests/build-matrix.test.ts) |
| Navegador | 25/25 jornadas | [Ficha](../tests/e2e/sheet.spec.ts), [estado](../tests/e2e/decision-revisions.spec.ts), [referência do jogador](../tests/e2e/player-reference.spec.ts) |

As comparações de identidade verificam os conjuntos nos dois sentidos. Os gabaritos de dados procedem das tabelas e descrições individuais. As testemunhas de aquisição exercitam cada talento, feitiço e fórmula elegível, as linhas de compra e consulta de 344 equipamentos e 86 itens alquímicos e todos os pacotes. Para itens fora do orçamento, o gabarito exige rejeição pela ficha. Os oito arrays têm 1.275 distribuições únicas verificadas por enumeração determinística.

## Aplicação de regras e decisões da mesa

| Classe | Regra e evidência | Fonte |
|---|---|---|
| A | Atributos, treinos, dificuldades, PV, Sorte, movimento e salvaguardas. Matriz de fichas, regressão Hazel e distribuições de arrays. | pp. 7–8, 13, 16–17, 20–22 |
| A | Origens, prerrequisitos, quantidades, repetições, atributos adicionais e remoção de fontes. Testes de talentos e dependências. | pp. 23–73 |
| A | Mana, limite, perícias de conjuração, feitiços obrigatórios e base de dano. Matriz, testemunhas e UI. | pp. 24, 37, 45, 47, 53, 57, 61, 63, 70, 72, 91–98 |
| A | Preços em cobre, espaço ocupado, agrupamento, saldo publicado, armaduras e slots de armas. Testes de fonte e regressões de aquisição. | pp. 20, 22, 74–82, 205 |
| A | Quatro fórmulas únicas de até 50 pratas. Preço e teste de seleção na margem. | pp. 29, 83–89 |
| B | Conjuração e entregas, rituais, treinamento de companheiros, reações e efeitos que dependem de ações em mesa. Texto contextual nos catálogos e na ficha. | pp. 7–19, 23–73, 83–98 |
| C | Treinos de talentos ancestrais concedidos e feitiço de Sintonia natural ou Segredo mágico redundante com uma concessão obrigatória. A ficha solicita a resolução quando afeta a build. | pp. 23–27, 37, 45, 64, 70 |
| C | Preço do balde, espaço do saco, quantidade de balas do Nobre, fabricação metálica de seis armas e espaços de itens ou lotes sem número inequívoco. O resultado segue a escolha explícita da mesa. | pp. 19, 74–82 |
| C | Água, Brotar e Moldar terreno só satisfazem o requisito de Arma instantânea quando a mesa resolve a classificação como criação de Objeto. A verificação separa o requisito do gatilho em jogo. | pp. 69, 93, 98, 190 |
| C | O Sopro do Draconato registra o cone, os dados, o gatilho e as resistências impressas. A pedido do usuário, as quatro variantes usam o elemento da própria resistência também no Sopro. A mesa resolve a resistência aplicável durante o uso. | pp. 8, 25 |
| D | Níveis posteriores, ações executáveis, progressão, condições aplicadas durante uma sessão e administração de campanha. A ficha registra recursos e regras iniciais. | pp. 11–19, 27–63 |

Os resultados em C valem sob a decisão mostrada e exportada na ficha. Os relatórios de fonte registram as passagens em conflito e as alternativas. A interpretação adotada para conjuradores é que a perícia concedida pela classe pode ser usada nos feitiços conhecidos. Cada fonte mantém suas permissões e descontos próprios. Roupa comum começa vestida como escolha inicial reversível. O JSON usa chaves estáveis entre idiomas e inclui o idioma do conteúdo em `idioma`.

## Execução e correções

| Verificação | Resultado |
|---|---|
| `npm ci` | Instalação limpa pelo lockfile. O Node 23 instalado emite aviso de faixa de suporte do Vitest e executou a suíte. O Node 22 também executou a suíte. |
| `npm run typecheck` e `npm run build` | Compilação TypeScript e bundle estático em `dist/` aprovados. |
| `npm test` | 2.896/2.896 testes em oito arquivos Vitest, incluindo RTL. |
| `npm run test:e2e` | 25/25 jornadas no Chromium, incluindo o guia offline e download e leitura do JSON nos dois idiomas. |
| `npm audit --audit-level=moderate` | Nenhuma vulnerabilidade reportada no lockfile instalado. |
| Build de produção no Chromium | Interface em PT-BR na abertura, mudança para EN com o navegador offline após o carregamento, escolha preservada e zero solicitações a terceiros. |
| p95 de recálculo no domínio | 0,0281 ms para selecionar ancestralidade, 0,0578 ms para vestir e tirar a armadura de Hazel, 0,0503 ms para trocar um feitiço de substituição no Druida e 0,0399 ms para a variante de ferro frio. Node 23.11 em i7-11800H, 300 chamadas de aquecimento e 2.000 chamadas por cenário. Tempo de jornada humana sem medição. |

- **Baseline.** O Vitest tentou coletar o arquivo de Playwright. No Chromium, 9/11 jornadas passaram. As outras duas falharam em um seletor ambíguo e em um ID de fórmula inexistente na fixture.
- **Ciclo 1.** Separação dos runners, correção dos seletores e inspeção visual das fichas em desktop e celular. A jornada bilíngue passou a verificar a preservação das escolhas, o download e a troca por um pacote diferente.
- **Ciclo 2.** Revisão de inventário e conjuração. A munição do Nobre passou a exigir recipiente ou quantidade da mesa. O preço efetivamente pago passou a sair no JSON. O inventário distingue compra, carga pessoal e itens deixados fora da carga. Novos testes cobrem variantes, custo exato, escudo e armadura com Força insuficiente.
- **Ciclo 3.** Mutações isoladas em preço da adaga, teto de fórmula, quantidade de fórmulas, requisito composto, Tough e penalidade de Reflexos. O primeiro passe deixou escapar um treino duplicado. Uma regressão para repetir o treino de classe em vaga de Razão passou a detectar a mutação. Os originais foram verificados após as reversões.
- **Passe RAW posterior.** Revisão bilíngue das descrições de ancestralidade, classe, talentos, condições, feitiços e alquimia. Foram corrigidos alcances, alvos, disparos, críticos, custos e referências de uso, com as testemunhas nos relatórios de fonte. A ficha passou a exibir o Favor do anão e do goblin contra o efeito correspondente, calcular o crítico social e lidar com duas fontes de um feitiço obrigatório. As mutações de espaço equipado por metal, crítico social e perda das perícias de Segredo mágico produziram respectivamente 126, uma e duas falhas. Após restaurar os originais, 1.557 testes direcionados passaram. A matriz de 126 fichas passou a conferir também movimento, carga, Sorte e os três valores de salvaguarda por fixture.

As jornadas de captura no Chromium verificaram ausência de rolagem horizontal nas larguras testadas. [Desktop inicial](desktop-initial.png) · [Desktop final](desktop-final.png) · [Celular inicial](mobile-initial.png) · [Celular final](mobile-final.png).

## Complementação editorial e Guia do Jogador

Português é o padrão. O seletor altera o idioma da ficha e de sua exportação. O Guia mantém seu conteúdo em português e destaca termos reservados em negrito. Ficha e Guia têm navegação própria no mesmo aplicativo estático, com o rascunho preservado em memória. As páginas do PDF ficam nos metadados dos catálogos e nos testes.

| Perspectiva independente | Evidência |
|---|---|
| RAW | Os tópicos de jogo referenciam as páginas 7–22, 27, 29, 74–91 e 190–191, além do contexto de classe e talentos. A conferência verificou as 17 condições e 9 formas de entrega. Corrigiu os gastos de Sorte e o gatilho da variante Proteção do Enredo, a janela da ação Preparar, as condições de Foco e o preço e a capacidade do veleiro. [Catálogo do guia](../src/catalog/player-guide.ts), [testes RAW](../tests/player-guide-raw.test.ts), [teste de transporte](../tests/gear-source.test.ts). |
| Editorial | Hobbit, Draconato, Clérigo, Cavaleiro Arcano e Paladino constam no glossário, na seleção e no JSON. A matriz confere os nomes traduzidos e originais com os mesmos IDs. Os testes cobrem também os rótulos de perícias e resistências e a distinção entre Concentração e Foco. As 7 ancestralidades e 18 classes têm uma frase de ajuda em cada idioma. Os 18 valores de complexidade foram confrontados com os painéis de classe das pp. 29–63. [Glossário](../src/catalog/glossary.ts), [gabarito de complexidade](../tests/people-help.test.ts), [matriz de exportação](../tests/build-matrix.test.ts). |
| Usabilidade | Navegação, teclado, árvore de acessibilidade e larguras de 320, 360 e 1440 px testadas no Chromium. Os seletores exibem os nomes completos e anunciam a descrição da escolha. A busca ignora acentos e aceita termos como Hinder. Limpar a busca devolve o foco ao campo. [Guia no desktop](guide-desktop.png), [Guia no celular](guide-mobile.png). |
| Regressão | O JSON de uma ficha completa foi comparado byte a byte antes e depois de visitar o Guia com o navegador offline. A revisão também verificou feitiços e talentos ao trocar de classe, links de validação, retenção de compras pendentes e as 126 combinações de criação. [Jornadas de referência](../tests/e2e/player-reference.spec.ts), [matriz](../tests/build-matrix.test.ts). |

O primeiro ciclo ajustou as regras de mesa, a terminologia e os pontos de perda de escolhas encontrados pelos revisores. O segundo corrigiu o encaixe dos seletores no celular, o foco da busca e a remoção de compras com preço pendente. As contagens de complexidade, as descrições e as referências principais passaram nas verificações da complementação. A certificação integral da criação continua sujeita aos gates abaixo.

## Gates

| Gate | Aprovação demonstrada | Pendência de aceitação |
|---|---|---|
| 1 · RAW | 8/8 conjuntos de atributos, 1.275/1.275 distribuições e testes positivos e negativos para a matriz de regras acima | Inventário atômico integral e testemunhas independentes de cada interação entre fontes |
| 2 · Catálogos e escolhas | Conjuntos da tabela de evidência, 377 testemunhas de aquisição de talento, 396 casos de metal e 531 testemunhas de feitiço por fonte | Alcance dos preços especializados da p. 82 para utensílios sem variante explícita |
| 3 · PT-BR | Auditorias bilíngues de 182 ocorrências de pessoas e condições, 59 feitiços, 9 formas de entrega e 86 itens alquímicos | Concluir as cláusulas atômicas de regras gerais e referências de equipamento e comparar seu uso no contexto da ficha |
| 4 · Estado e JSON | 126/126 fichas da matriz exportadas, 25/25 jornadas em navegador, rejeição de vagas e aquisições inválidas e resolução verificada de até três fontes do mesmo feitiço obrigatório | Prova independente das interações restantes entre mudanças de origem, requisitos e decisões da mesa |
| 5 · Engenharia | 5/5 comandos de instalação, typecheck, testes, E2E e build aprovados | Encerramento dos gates de conteúdo e de fidelidade |

A nota global ponderada depende do denominador independente de cláusulas e interações ainda pendente. Os números acima registram a cobertura demonstrada e as fontes dos gabaritos. A versão permanece **NOT READY** pelo critério de 100% do Goal.

## Meta de implementação do modo Jogar

Usar a ficha durante uma sessão e continuar com o mesmo personagem entre sessões. Todo lançamento de resultado e toda escolha de progressão devem poder ser feitos no modo **Jogar**, com leitura e edição confortáveis no celular. A mesa faz as rolagens e informa seus resultados.

1. **Sessão.** Acompanhar PV, dano, cura, Mana, Sorte, Fadiga, condições, Concentração e os usos ou recuperações que dependem de Descanso, Pausa, tempo, itens, talentos e habilidades. Aplicar consequências calculáveis e dar à mesa controles para resultados e decisões situacionais. Manter o estado ao recarregar e nos formatos de exportação que comportam esses dados.
2. **Progressão.** Registrar XP e Destino, subir de nível na mesma ficha e resolver todas as escolhas, concessões, repetições, substituições e pré-requisitos aplicáveis. Recalcular PV, atributos, treinos, recursos, feitiços, fórmulas e habilidades usando o nível e a história das escolhas. Cobrir as 18 classes e a progressão após o nível 10 conforme as regras que continuarem aplicáveis.

O gabarito é o *Core Rulebook v3 Alpha 4*. Pontos de partida no livro incluem PV e críticos (p. 8), Concentração, Pausa e Descanso (p. 10), condições (p. 11), PV por nível e Sorte (pp. 20–22), traços (pp. 23–26), níveis, Destino, XP e redundância (p. 27), classes e talentos (pp. 28–73), itens alquímicos (pp. 83–89) e Mana, efeitos e recuperações por feitiço (pp. 91–98). Cada regra deve ter evidência de fonte, dados ou implementação e um teste correspondente. Decisões dependentes da mesa devem ficar explícitas.

A aceitação exige testes de limites, sequências longas de ações, rascunhos antigos, recarregamento, dados inválidos, todas as progressões de classe e combinações pouco comuns de talentos. Os testes devem comprovar que opções válidas continuam acessíveis e escolhas inválidas não se consolidam. A revisão do modo Jogar deve conferir toque, teclado, foco, ausência de rolagem horizontal em telas estreitas, localização em PT-BR e inglês, vocabulário e formatação consistentes e visibilidade dos recursos e das opções de progressão. A conclusão depende da verificação de ambas as frentes.

| Fonte | Evidência inicial | Cobertura ainda pendente |
|---|---|---|
| pp. 8, 10–11, 20–22, 26 e 68 | [Transições de sessão](../tests/play.test.ts) cobrem dano e cura registrados pela mesa, limites de recursos, Pausa, Descanso, Proteção do Enredo, Sorte do Hobbit, Vigor sem fim, Fadiga, condições compostas e perda de Concentração. A mesma suíte percorre uma sequência determinística de 24.000 comandos. | Fontes e parâmetros de condições acumuláveis, durações, todos os gatilhos de recuperação e de uso e interações completas com equipamento, itens, talentos e habilidades de classe. O Descanso atual interpreta “instead” como substituição da recuperação de PV pela remoção de Fadiga quando os PV chegam ao Descanso cheios. Mana e Sorte mantêm a reposição descrita na p. 10. |
| p. 27 | [Testes de progresso](../tests/play-progress.test.ts) verificam as quatro cadências de XP, as seis respostas por sessão e os nove marcos de Destino. Também conferem o débito após confirmação, a preservação dos recursos atuais e a reconstrução de 59 avanços consecutivos. | Verificar as substituições e a resolução de todas as escolhas de progressão para cada classe. |
| pp. 20, 29, 37, 45, 47, 53, 55, 57, 61, 63 e 73 | [Cálculos de classe](../tests/play-progress.test.ts) reproduzem os valores numéricos de Conjuração, fórmulas e Ataque furtivo nos níveis 1–10. As confirmações verificam treino adicional de Razão, talentos repetidos e um talento cujo feitiço é aprendido no mesmo nível. | Verificar em jornadas completas as concessões e os efeitos ativos e passivos vinculados a cada classe. |
| Uso da ficha | [Jornadas no celular](../tests/e2e/session-play.spec.ts) exercitam toque, condições, Concentração, descanso, XP, dois avanços, recarregamento, idioma e exportação. A jornada de avanço confere foco por teclado e largura de 320 px. | Verificar acessibilidade e layout com estados extremos e escolhas da progressão de cada classe. |
