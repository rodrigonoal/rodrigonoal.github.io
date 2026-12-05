# Conferência de ancestralidades, classes e talentos

A única fonte é Vagabond, Core Rulebook v3 Alpha 4. Para todas as páginas desta conferência a página física corresponde à impressa mais quatro.

O [inventário de referência](source-people.json) foi levantado diretamente dos títulos, treinamentos, recomendações, tabelas de conjuração e pré-requisitos individuais do PDF. Ele registra identidades canônicas, página, grupos de pré-requisitos e limites de repetição. As colunas foram conferidas em páginas renderizadas. As comparações de conjunto e os testes parametrizados usam esse inventário, sem ler dados do catálogo para criar as expectativas.

## Conferência mecânica bilíngue

O [registro de cláusulas](source-people-clauses.json) fixa trechos de verificação para os gatilhos, alvos, ações, parâmetros, efeitos e limites aplicáveis. A numeração usa página impressa e ID canônico. Darksight aparece duas vezes na p. 26, então o mesmo registro é testado para os dois traços. As expressões são verificadas em ambos os idiomas. Alguns trechos verificam condições relacionadas juntas.

| Grupo | Ocorrências confrontadas | Trechos PT-BR | Trechos EN | Fonte |
|---|---:|---:|---:|---|
| Condições | 17/17 | 38 | 35 | p. 11 |
| Traços de ancestralidade | 20/20 | 42 | 41 | pp. 23–26 |
| Habilidades individuais de nível 1 | 36/36 | 153 | 149 | pp. 29–63 ímpares |
| Talentos nas descrições individuais | 109/109 | 367 | 356 | pp. 64, 67–73 |
| Total | 182/182 | 600 | 581 | [Testes bilíngues](../tests/people.test.ts) |

As diferenças revisadas incluíram a recuperação de Mana e a resistência do Draken, que arredondam para baixo (p. 191), e referências necessárias para ler as habilidades sem consultar outra obra. Bravata explica o bônus de flanqueamento (p. 13). Cartomagia registra o perfil de Adaga (p. 77). Rato de biblioteca explica o dado de Estudo e sua janela de uso (pp. 10, 19). Mestre bêbado inclui a regra da arma improvisada (p. 76). Telepata explica o alcance da percepção por Telepatia (p. 9). As versões de Aptidão, Versado, Ocultista e Malefício trazem as mesmas restrições nos dois idiomas (pp. 10, 23, 33, 61, 190).

| Grupo | Origem | Esperado |
|---|---|---:|
| Ancestralidades | pp. 23–26 | 7 |
| Ocorrências de traços de ancestralidade | pp. 23–26 | 20 |
| Classes | p. 20 e pp. 29–63 ímpares | 18 |
| Habilidades individuais de nível 1 | pp. 29–63 ímpares | 36 |
| Talentos nas descrições individuais | pp. 64, 67–73 | 109 |
| Talentos explicitamente repetíveis | pp. 64, 67–68, 70–73 | 12 |

## Reconciliações e decisões de mesa

- **Animal Companion**. A descrição individual, p. 64, exige Liderança **e** Sobrevivência, além de Presença 4+. O resumo da p. 65 omite Liderança. O talento do Caçador dispensa Liderança e o mínimo de Presença quando concede esse talento (p. 43).
- **Selfless**. A descrição individual, p. 72, exige Bless. A descrição consta do catálogo apesar de ausente do resumo. **Fluid Motion** está na p. 69. O resumo da p. 65 aponta para a p. 71.
- **Concessões de ancestralidade**. A p. 23 menciona dispensa específica de pré-requisitos de atributo. Os textos que dizem que Anão, Hobbit, Goblin e Orc ganham talentos são diretos (pp. 24–26). A p. 64 dispensa todos os requisitos somente para concessões específicas de classe. Pela leitura literal, Infravision ainda exige Detecção, Skirmisher exige Destreza fina ou Corpo a corpo, Bully exige Briga e Tough não tem requisito restante. Se a mesa aplicar a concessão direta sem os treinamentos, isso deve constar como decisão explícita quando afeta a build.
- **Exceções de classe**. Fighter preserva o requisito de treino de combate que qualifica a opção (p. 39). Hunter preserva Sobrevivência (p. 43). Witch restringe a lista a talentos com Misticismo entre os pré-requisitos e conserva os requisitos (p. 61). A dispensa de mínimos de atributo de Bard abrange os talentos da personagem, incluindo o inicial (p. 33). O limite de atributo 7 ainda vale para Advancement (pp. 8 e 64).
- **Feitiços de talento e ancestralidade**. A p. 70 dá ao feiticeiro acesso a três perícias para o feitiço de Magical Secret. A ficha mantém o desconto de Naturally Attuned (p. 24) e aplica a regra de conjuração élfica escolhida para o aplicativo. Elfos conjuradores usam a perícia da classe. Elfos de classe sem conjuração escolhem entre as perícias usadas pelas classes conjuradoras. As concessões sobrepostas seguem a regra da p. 27.
- **Sopro e resistência Draken**. A p. 25 apresenta dois traços separados. A resistência especifica a escolha de um entre quatro tipos de dano. O sopro especifica energia, cone, dados, tempo e duas salvaguardas possíveis. Não vincula tipo de dano ou salvaguarda à resistência. A p. 8 atribui ao mestre a decisão sobre fontes de dano quando uma regra depende da categoria.
- **Tipos de Criptozoólogo**. O talento da p. 68 pede um tipo de ser. A p. 190 descreve oito tipos principais, e a p. 109 chama explicitamente as etiquetas entre parênteses de tipos adicionais. As fichas do bestiário incluem oito etiquetas adicionais distintas dos tipos principais, sem contar a indicação `All` da Quimera, p. 137. Cada um dos 16 tipos tem uma testemunha de escolha e exportação em `tests/creation-regressions.test.ts`.
- **Talentos com rito ou criatura**. Os ritos normalmente exigem uma cena de 10 minutos (p. 10). O talento é adquirido na criação. O companheiro, familiar, invocação, adaga ritual ou transformação depende do uso descrito. O ritual de vínculo à relíquia está na p. 99 e o poder Loyalty da adaga ritual está na p. 102. O perfil Boomer citado em Infesting Burst está na p. 181. A limitação de DV de Raise se refere aos cadáveres-alvo (p. 97). Infesting Burst altera o perfil reanimado.
- **Reanimator**. A p. 71 manda aplicar o efeito de Raise, estabelece um cadáver e mantém o controle até repetir o ritual. A p. 97 dá o perfil e as alterações mecânicas aplicáveis ao reanimado. O feitiço permite dar ordens durante o Foco da conjuração. A versão ritual tem duração própria e deixa a maneira de comandar em jogo para a mesa. A ficha inclui a descrição mesmo para uma personagem sem o feitiço aprendido.
- **Cryptozoologist**. A p. 68 pede que o jogador escolha um tipo de ser. A p. 190 enumera oito tipos principais. A p. 109 também reconhece tipos adicionais entre parênteses, como Wyrm na p. 134 e Djinn na p. 169. A aplicação a essas classificações secundárias depende de como a mesa lê a relação entre as duas passagens.
- **Scout**. A frase da p. 72 omite uma conjunção entre viajar por uma Jornada e não se perder durante a viagem. A redação em português preserva as duas orações mecânicas.

## Matriz essencial

| Regra e fonte | Registro ou implementação | Evidência disponível |
|---|---|---|
| 109 requisitos e limites, pp. 64, 67–73 | `Perk.requires`, `Perk.repeat`, `perkRequirements` | Comparação por entrada, testemunha de requisito atômico, falta de cada cláusula e teste de cada ramo OR em `tests/people.test.ts` |
| 7 ancestralidades e 20 traços, pp. 23–26 | `Ancestry`, `deriveAbilities` | Comparação de identidade por ancestralidade, página e traço. Exercício dos efeitos de ficha nas suites do domínio |
| 18 classes e 36 habilidades, pp. 29–63 | `HeroClass`, `deriveAbilities` | Comparação de identidade, treinamentos, recomendações e números da conjuração. Exercício das concessões e seleções nas suites do domínio |
| Exceções de seleção, pp. 33, 39, 43, 61 | `perkRequirements` e modos de seleção | Casos específicos de requisito preservado e requisito dispensado em `tests/people.test.ts` |
| Conteúdo mecânico em inglês e português | `people.ts`, `people-en.ts` | Versão em inglês contém o texto mecânico aplicável ao nível 1 e mantém nomes originais. A conferência em português usa as descrições individuais e os termos do glossário |

As 109 testemunhas de aquisição inicial e as 268 testemunhas nas concessões de escolha executam o motor e a exportação com personagens legais concretos. O conjunto independente confronta 109/109 opções de Aptidão, 30/30 de Estilo de combate, 7/7 de Sobrevivencialista, 13/13 de Ocultista e 109/109 de Versado. Há também 6/6 escolhas de Aprimoramento e 14/14 escolhas de Novo treinamento, com remoção da fonte e verificação do limite de atributo. `tests/build-matrix.test.ts` exercita as 126 combinações de ancestralidade e classe, Hazel, os 36 pacotes, 59 feitiços, 32 fórmulas elegíveis e interações específicas de treinamento, conjuração e proteção. Os resultados da auditoria geral e das jornadas de navegador são registrados no relatório de aceitação.
