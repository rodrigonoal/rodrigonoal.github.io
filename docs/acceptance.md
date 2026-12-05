# Aceitação e fidelidade ao Alpha 4

A única fonte mecânica desta ficha é o *Vagabond Core Rulebook v3 Alpha 4*. As páginas citadas são as impressas. No PDF consultado, a página física correspondente é a impressa mais quatro. A [auditoria de escopo](scope-audit.md) documenta as decisões da consolidação.

## Regras conferidas

| Área | Regra ou conjunto verificado | Fonte e evidência |
|---|---|---|
| Criação | Sete ancestralidades, 18 classes, oito conjuntos de atributos, atribuição livre, treinos de classe e vagas de Razão. Ficha incompleta indica a próxima escolha. | pp. 20–26 e 29–63 · [Matriz de fichas](../tests/build-matrix.test.ts) e [inventário de fonte](source-people.json) |
| Talentos e habilidades | 109 talentos testados na criação e no avanço ao nível 3, incluindo exportação, pré-requisitos, repetições e escolhas de feitiço, atributo, tipo e perícia. | pp. 23–27, 29–73 · [Cláusulas bilíngues](source-people-clauses.json) e [testes](../tests/people.test.ts) |
| Equipamento | 36 pacotes, 344 equipamentos, nove metais, carga, empunhadura, Armadura, penalidade de Reflexos e orçamento inicial. | pp. 20, 22, 74–82, 205 · [Auditoria](source-gear.md) e [testes](../tests/gear-source.test.ts) |
| Magia e alquimia | 59 feitiços, nove entregas, 86 itens alquímicos, 32 fórmulas elegíveis no nível 1 e limites crescentes de classe. | pp. 29, 83–98, 190–191 · [Auditoria](source-magic.md) e [testes](../tests/magic-source.test.ts) |
| Ficha em jogo | Recursos e resistências, ataques e traços, perícias e feitiços, atributos e inventário formam os pares do desktop. A lista de perícias recolhe e mantém até três fixadas visíveis. | pp. 8, 11, 19–22, 74–91 · [Testes de navegador da ficha em jogo](../tests/e2e/session-play.spec.ts) |
| Calculadora | Custos de entrega, ampliação de dano e efeito, descontos, limite por feitiço e comparação com recursos disponíveis. Glifo e Imbuir exibem a cotação de preparo e disparo. | pp. 24, 47, 53, 57, 63, 68–72, 91–98, 190 · [Auditoria da calculadora](source-magic.md#calculadora-de-magia-da-ficha) |
| Medidas | Velocidade, alcances e áreas em PT-BR usam 2 m por quadrado. Conferimos a velocidade de todos os 266 perfis do bestiário com as fichas impressas, incluindo os modos de movimento. | pp. 13, 16–17, 91 e 112–181 · [Testes de conversão](../tests/distance.test.ts) |
| Níveis | Tabelas na Referência e interpretação dos avanços já registrados. Os testes de domínio cobrem nove avanços por classe, atributos pares e treinos extras, talentos ímpares, Estilo de combate e novas fórmulas e feitiços. | pp. 20, 27, 29–63 · [Matriz detalhada](class-coverage.md) e [testes de progressão](../tests/play-progress.test.ts) |
| Consulta | Resumos e páginas do guia, categorias pesquisáveis, glossário consistente e consultas no contexto da ficha. | [Guia em PT-BR](../src/catalog/player-guide.ts), [guia em inglês](../src/catalog/player-guide-en.ts) e [jornadas de consulta](../tests/e2e/player-reference.spec.ts) |
| Estado local | Preserva escolhas válidas, recursos já registrados e histórico ao recarregar ou trocar de idioma. A leitura de rascunhos anteriores migra os campos que pertencem à ficha individual. | [Testes de persistência e migração](../tests/play-draft.test.ts) |

## Decisões com efeito na ficha

- **Afinidade mágica, p. 24.** O livro permite ao Elfo escolher uma perícia para o feitiço. Pela regra da ficha, elfos de classe conjuradora usam a perícia da classe. Elfos de outras classes escolhem uma das cinco perícias de conjuração.
- **Sopro e Resiliência dracônica, pp. 8 e 25.** O Sopro tem perfil de 2d6! e oferece Fortitude ou Vontade. A descrição deixa o elemento do Sopro em aberto. A escolha de Ácido, Frio, Fogo ou Choque pertence à Resiliência.
- **Vigor, p. 8.** PV representa também a resistência física do personagem. Fadiga é um registro distinto com cinco graus e um espaço de carga por ponto (p. 11). Fibra usa os acúmulos de Mira letal (p. 41).
- **Redundância de concessões, p. 27.** Quando duas fontes concedem a mesma opção obrigatória, a ficha pede ao jogador que registre a resolução da mesa e selecione a substituição.
- **Talentos ancestrais, pp. 23–26, 69 e 73.** Regra da mesa na ficha. Um traço que concede um talento específico dispensa os requisitos de atributo e treino. Um talento escolhido, inclusive pela Aptidão humana, exige seus pré-requisitos. Noturno concede Visão Noturna a Anões, Goblins e Orcs. Duro Como Rocha concede Robusto aos Anões.
- **Itens sem entrada inequívoca, pp. 19, 74–82.** Preço do balde, espaço do saco, munição do Nobre, certas variantes de metal e lotes sem espaço definido aparecem como decisões da mesa. A ficha valida o valor registrado e o aplica às contas.
- **Criação de objeto, pp. 69, 93, 98 e 190.** Uma decisão da mesa identifica quando um efeito de água, vegetação ou terreno satisfaz Arma instantânea. A aplicação em cena continua com a mesa.
- **Mana e descontos, pp. 47, 57, 63 e 91.** A calculadora aplica a convenção documentada para descontar antes de testar o limite da etapa. Os textos que deixam interações em aberto estão identificados na [auditoria de magia](source-magic.md#calculadora-de-magia-da-ficha).
- **Níveis acima de 10, p. 27.** O livro permite níveis superiores. As tabelas da Referência apresentam os ganhos até o nível 10. O histórico já registrado em níveis superiores permanece legível.
- **Ritmo de XP, p. 27.** O Guia apresenta as quatro cadências impressas. A mesa define qual cadência ou custo adotar.
- **Trocas de escolhas, pp. 19, 68 e 190.** Estudo e Repertório flexível têm suas regras no Guia ou na Referência. O histórico de trocas permanece nos rascunhos existentes.
- **Criaturas do personagem, pp. 37, 64, 68, 88 e 97.** A referência só oferece as criaturas acessíveis nos níveis 1 a 10. Metamorfose inclui Feras de até 13 DV com Selvageria. Invocador e Companheiro Animal chegam a 10 DV. Invocador custa 1 Mana por DV e o nível determina o teto. O recorte editorial da categoria Invocador deixa de fora as fichas de Humanoides. Familiar admite Seres Pequenos com 1 DV. A Poção de Metamorfose mantém sua tabela própria na Alquimia.
- **Unidades de distância, pp. 13 e 17.** Na grade, o Alpha 4 equipara 5 pés a 2 metros. A interface em português aplica essa proporção também às dimensões fora da grade e usa centímetros inteiros quando a medida não dá um número inteiro de metros. A viagem usa 2 km por unidade do livro nos dois idiomas, com hexágonos de 12 km. Os valores de origem usados nos cálculos e nos campos numéricos do JSON continuam na escala do livro.

## Reprodução

Execute `npm run typecheck`, `npm test`, `npm run build` e `npm run test:e2e` com Chromium instalado. Os cenários visuais em desktop e celular são ativados por `UI_REVIEW_CYCLE`. As provas incluem a validação de cada classe na matriz, navegação por teclado, seletores por toque, mudança de idioma sem alterar o personagem, exportação e reabertura do rascunho.

Na auditoria anterior à simplificação de **Jogar**, passaram 3.013 testes locais e 67 cenários de navegador no build estático. A revisão mediu a tela a 320 e 1.280 px e conferiu a exportação em PDF A4 dos registros do personagem.

[Auditoria de escopo](scope-audit.md) · [Cobertura bilíngue](bilingual-content.md) · [Matriz de ancestralidades e classes](class-coverage.md)
