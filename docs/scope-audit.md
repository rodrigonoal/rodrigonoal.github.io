# Auditoria de escopo

A aplicação é uma ficha individual de Vagabond com calculadora de conjuração e referência para jogadores. O *Core Rulebook v3 Alpha 4* é a fonte mecânica. A auditoria começou no commit `13d4251`.

| Classificação | Área | Decisão |
|---|---|---|
| KEEP | Criação de nível 1 | Reusar os catálogos, seletores, validação de pré-requisitos, cálculo de atributos e sinalização de pendências. |
| KEEP | Ficha e persistência | Manter os IDs mecânicos, o rascunho local, as três exportações e a troca de idioma. Preservar os recursos e o histórico já registrados. |
| KEEP | Progressão de referência | Manter as tabelas de classe e interpretar os avanços dos rascunhos existentes. Conferir as concessões e escolhas com as tabelas impressas. |
| KEEP | Guia e regras contextuais | Manter a busca, as explicações, as referências e os diagramas de entrega. |
| KEEP | Sorteios de criação | Usar as tabelas ou as opções válidas da etapa para os sorteios acionados em Criar. |
| FIX | Inventário | Reusar as escolhas de equipamento e os cálculos de carga e Armadura. Registrar alterações de quantidade, carga e anotações informadas pelo jogador. |
| FIX | Referência | Completar a consulta bilíngue. Reunir as fichas de criatura no Bestiário e preservar as regras de equipamento no inventário. |
| SIMPLIFY | Magia | Usar uma calculadora sem aplicação de efeitos. Distinguir custo proibido pela ficha de custo permitido para o qual falta Mana. |
| SIMPLIFY | Jogar | Concentrar a ficha no resumo de recursos, resistências, ataques, perícias, magia e inventário. |
| REMOVE | Painéis adicionais | Retirar de Jogar os painéis de progresso, recursos, moedas, condições, usos, trocas de escolhas e as consultas duplicadas de criaturas, ancestralidade e classe. |
| REMOVE | Motor de sessão | Retirar telas, redutores, relógios e testes que resolvem ataques, resistência, dano, cura, turnos, viagem, poções ou outros eventos de jogo. |
| REMOVE | Material de campanha | Retirar conteúdo de ambientação específico de campanha. A referência de criaturas permanece ligada às opções de personagem. |

A aceitação da consolidação depende da evidência de fonte, da matriz de ancestralidades e classes, da cobertura bilíngue e dos testes de uso. Os registros históricos em outros relatórios referem-se às funcionalidades existentes na data de cada auditoria.

## Pontos de verificação

- **Criação.** Os seletores registram decisões individuais. A validação reúne pré-requisitos e pendências e libera a entrada em Jogar quando a ficha inicial está completa. [Interface](../src/sheet/PeopleSheet.tsx) · [Testes de criação](../tests/creation-regressions.test.ts)
- **Jogar.** A ficha mostra os valores do personagem para consulta. As edições de inventário registram quantidades, carga e anotações. [Ficha no navegador](../tests/e2e/session-play.spec.ts) · [Inventário](../src/domain/sheet-inventory.ts)
- **Cálculo e histórico.** Uma estimativa de magia tem entradas e saída próprias. As tabelas de classe e os testes de domínio permitem conferir os ganhos dos avanços armazenados. [Calculadora](../src/domain/spell-calculator.ts) · [Matriz de classes](class-coverage.md) · [Testes de progressão](../tests/play-progress.test.ts)
- **Migração.** A versão 2 retém os dados de ficha dos rascunhos v1, incluindo escolhas, inventário, PV, Concentração e feitiços preparados. A sequência de eventos do motor antigo deixa de fazer parte do rascunho. [Leitura de rascunhos](../src/sheet/draft.ts) · [Testes de migração](../tests/play-draft.test.ts)
- **Distribuição.** O build gera arquivos estáticos e o navegador guarda o estado do personagem. As jornadas exercitam consulta offline, exportação e troca de idioma com o estado preservado. [Dependências e comandos](../package.json) · [Guia no navegador](../tests/e2e/player-reference.spec.ts)
