# Cobertura bilíngue da ficha e da referência

A ficha, o Guia do Jogador e a Referência oferecem português brasileiro e inglês. Os catálogos usam os mesmos IDs, pré-requisitos, valores e páginas nos dois idiomas. Nomes próprios como Dyrnwyn e Skyhowel preservam a grafia do livro. A busca também aceita nomes no outro idioma e inclui os aliases editoriais já registrados.

## Conteúdo da referência

| Conteúdo | Cobertura em PT-BR e inglês | Fonte impressa do Alpha 4 |
|---|---|---|
| Ancestralidades e classes | 7 ancestralidades com traços e 18 classes com habilidades e tabelas de progressão até o nível 10 | pp. 23–63 |
| Talentos e feitiços | 109 talentos gerais, incluindo os pré-requisitos, e 59 feitiços, incluindo duração, crítico e amplificação quando presentes | pp. 64–73, 91–98 |
| Perícias, condições e propriedades | O Guia e a ficha cobrem 14 perícias, 17 condições, 7 propriedades de armas e 9 formas de entrega | pp. 10–11, 20–22, 76, 91 |
| Equipamento | O catálogo da ficha usa 344 registros de equipamento da auditoria. Nomes, campos mecânicos e descrições disponíveis aparecem nos dois idiomas | pp. 10, 17, 74–82 |
| Alquimia | 86 itens e variantes com instruções de uso e seus textos, incluindo a tabela d66 da Poção de Metamorfose | pp. 83–89 |
| Relíquias | Dados bilíngues de 41 relíquias nomeadas, incluindo as tabelas de cartas, cores do orbe e valores de pergaminho | pp. 99–108 |
| Criaturas | 71 fichas de Fera e 195 outros perfis, com nomes, estatísticas e ações ou habilidades em ambos os idiomas. A consulta aplica os filtros das habilidades do herói | pp. 64, 68, 97, 109, 112–114, 118–181 |
| Guia do Jogador | 12 categorias com busca nos dois idiomas e páginas impressas em todos os tópicos | pp. 7–108, 190, conforme o tópico |

As fichas de criatura reproduzem os valores impressos de Dados de Vida, PV, Velocidade, Armadura, sentidos e defesas aplicáveis, incluindo variantes explícitas. Uma extração independente conferiu 1.492 campos dos 195 perfis complementares e verificou 46 campos quebrados em mais de uma linha. Oito perfis com imunidades omitidas ou truncadas foram corrigidos e receberam testes de regressão.

O **Bestiário** abre em Metamorfose e exibe os perfis elegíveis da categoria selecionada. Invocador exclui os Humanoides. Companheiro animal e Metamorfose incluem criaturas com Fera como tipo principal ou adicional, conforme a página 109. O detalhe de Metamorfose indica o nível necessário com a Selvageria do Druida da página 37. A opção Familiar reúne os 30 perfis elegíveis de 1 DV, contando a variante Pequena do cão, e dispensa filtros. A busca e o filtro de Dados de Vida estão disponíveis em Metamorfose, Invocador e Companheiro animal. As ações e habilidades podem ser lidas em ambos os idiomas.

Em **Jogar**, feitiços, fórmulas, traços e perícias podem ser consultados na ficha. As regras completas de ancestralidade, classe e criaturas ficam na **Referência**. O inventário inclui as regras dos itens vinculados ao catálogo.

## Pontos que pedem consulta à mesa ou ao livro

- A mesa determina a ficha efetiva quando há variantes ou valores que dependem de interpretação. Por exemplo, a Quimera traz a indicação de tipo adicional “All” na p. 137 e o livro não define ali quais tipos essa indicação abrange.
- A tabela de pergaminho mantém a notação de valor incremental da p. 107 a partir de 7 Mana. A referência conserva o texto da tabela, sem fixar um preço total para a linha.

## Verificação

[Os testes da referência](../tests/reference-coverage.test.ts) verificam paridade entre idiomas, IDs, 195 perfis com ações ou habilidades, elegibilidade por Dados de Vida e tamanho, exclusões de Despertar os mortos e as 41 relíquias distribuídas pelas páginas de origem. [Os testes do Guia do Jogador](../tests/player-guide-raw.test.ts) verificam os tópicos e os textos de regras. [Os testes de navegador](../tests/e2e/compendium.spec.ts) exercitam a consulta a 320 px, os filtros de criaturas e a leitura de feitiços e relíquias na ficha.
