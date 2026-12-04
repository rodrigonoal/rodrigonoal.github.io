# Auditoria da fonte de equipamentos

Vagabond Core Rulebook v3 Alpha 4. As referências abaixo usam a paginação impressa. Nas páginas verificadas, a página física corresponde à página impressa mais quatro.

## Conjuntos comparados

O inventário independente em [tests/gear-source.test.ts](../tests/gear-source.test.ts) registra as entradas por identidade, preço em cobre e espaços. As armas registram também tipo, propriedades, alcance, empunhadura e dano. Os pacotes registram o código da tabela, o saldo, os itens, suas quantidades e lotes de materiais. O conjunto esperado foi transcrito das tabelas e é comparado nos dois sentidos com [src/catalog/gear.ts](../src/catalog/gear.ts).

| Grupo | Registros reconciliados | Fonte |
|---|---:|---|
| Estadia e embarcações | 6 + 8 | pp. 10, 17 |
| Pacotes iniciais | 36 | pp. 74–75 |
| Armas compráveis e perfil desarmado | 41 + 1 | pp. 76–77 |
| Armaduras vestidas | 3 | p. 76 |
| Munição avulsa e recipientes | 5 + 5, derivados das duas linhas de preço | pp. 75–77 |
| Suprimentos deduplicados | 59 + 51 + 68 + 68 + 27 | pp. 78–82 |
| Referências de pacote sem perfil de venda independente | 3 | p. 75 |
| Metais | 9 | p. 82 |

O catálogo geral tem 344 registros, excluídos o perfil desarmado e os metais aplicados como modificadores. Ficam no catálogo alquímico as linhas sobrepostas de antitoxina, água benta, perfume, sabão, bastão solar e tocha. As categorias aproximadas de itens alquímicos da p. 78 apontam para a tabela com valores específicos da p. 84. A linha genérica de lingotes da p. 80 tem três variantes explícitas na p. 82. Elas são os registros adquiríveis. A tabela de montarias da p. 13 fornece capacidade e velocidade de viagem para os animais correspondentes.

## Regras e evidência

| Regra | Implementação ou dado | Teste ou situação | Fonte |
|---|---|---|---|
| Valor inteiro, conversão e orçamento | coinValues, startingWealth | Conversão e orçamento confrontados com os valores impressos | pp. 20, 205 |
| Gratuidade e conjuntos comuns | freeStartingItems, commonPackItems | Quantidades e identidades confrontadas campo a campo | p. 74 |
| Pacotes, saldo e escolhas abertas | startingPacks | 36 composições e saldos confrontados campo a campo | pp. 74–75 |
| Capacidade, agrupamento e armas equipadas | inventoryRules, equipmentRules | Constantes conferidas. Empunhadura e ocupação são avaliadas pelo domínio | pp. 11, 20, 74, 76 |
| Item real fora do catálogo | equipmentRules | Referência à conversão de 1 dólar americano em 1 prata, mediante aprovação do mestre | p. 74 |
| Armadura, Força e Reflexos | Linhas de armadura e equipmentRules | 3 perfis conferidos, aplicação no domínio | pp. 11, 22, 76 |
| Ataques, propriedades e armamento | weaponProperties, unarmed, perfis de arma | 42 perfis conferidos. Propriedades de uso descritas na ficha | pp. 7–9, 14, 76–77 |
| Moedas, roupas vestidas e Fadiga | equipmentRules | Texto e constantes confrontados, aplicação no domínio | pp. 11, 74 |
| Munição | ammunition, equipmentRules | Recipientes e unidades mantidos como registros distintos com preço e espaços | pp. 75–77 |
| Capacidade, selas, veículos e serviços | transport, travelSpeed, service | Preços, espaços pessoais, capacidades e deslocamentos confrontados. O veleiro custa 1.000 ouros, transporta 1.000 espaços e percorre 30 milhas por período de viagem | pp. 10, 13, 17, 78 |
| Metais | 9 perfis em `metals` | 396 cruzamentos com as 41 armas e 3 armaduras. O teste separa 324 combinações diretas, 54 condicionais à construção e 18 incompatíveis com o material indicado no nome | pp. 8, 76–77, 82 |
| Conflitos materiais | gearRulings | Ver as decisões descritas abaixo e as validações do domínio | pp. 19, 75, 77–81, 84–85, 107, 114, 188 |

As regras de fabricação e de uso posterior são texto de consulta. O preço de revenda, ofertas do mercado e improvisação com itens sem entrada na tabela dependem da situação em jogo. Serviços não ocupam espaços pessoais. Capacidade de sela, veículo ou montaria é separada da capacidade de inventário pessoal.

## Reconciliações e decisões

- **Mochila.** A p. 79 traz «1 (held); +3 (worn)» na coluna de espaços e «+2 Slots*» na de capacidade. A p. 82 repete a primeira coluna. Nesta ficha, uma mochila vestida concede 2 espaços de capacidade e ocupa 0. Cada mochila carregada sem vestir ocupa 1 espaço. A capacidade de recipiente em galões ou pintas não equivale a espaços de inventário.
- **Balde, saco e abridor.** A mesma linha de balde registra 5 pratas nas pp. 78 e 81 e 5 cobres na p. 79. O saco de 1 cobre registra 0 espaços na p. 80 e 1 na p. 81. A linha do abridor marca um traço em vez de um número de espaços. Os números das linhas em conflito aparecem nas decisões do catálogo.
- **Vela e óleo.** A vela comum custa 50 cobres e ocupa 0 espaços na p. 79. O item alquímico denominado vela básica vale 1 cobre e segue a regra geral alquímica da p. 83. O frasco de óleo de 1 prata da p. 78 e o óleo básico alquímico de 10 pratas das pp. 84–85 têm registros separados. A utilidade de combustível está expressa no segundo e fundamenta a referência no pacote de Vigia. Trate o tipo do primeiro como decisão de mesa se o efeito for necessário.
- **Referências dos pacotes.** Standard shield, greatshield, sawed off shotgun, scroll case, blank book, scribe tools, loaded dice set e marked deck correspondem a perfis identificáveis. Basic poison, anointing oil e antitoxin apontam para os itens alquímicos específicos. Quill and ink corresponde a uma pena e tinta comum de escrita, já que os dois itens constam da lista de livros e magia. A tocha de todos os pacotes corresponde à tocha básica.
- **Garrote, ingredientes e balas do Nobre.** O garrote do pacote Espião tem nome e quantidade. O perfil do inimigo da p. 114 não fornece um perfil de arma de herói. Os ingredientes são um lote de valor de 1 ouro, sem espaços definidos. O pacote de Nobre menciona balas sem quantidade ou recipiente. Essas lacunas foram mantidas explicitamente.
- **Materiais.** A p. 78 dá 1 ouro e 1 espaço para o lote de compra. A p. 75 lista também lotes de 50 pratas. A p. 188 dá uma unidade de 1 prata para provisões de um local. A p. 19 permite encontrar materiais por valor variável. Essas passagens não estabelecem espaços por valor para qualquer lote fracionário.
- **Saldos.** O valor em dinheiro publicado na p. 75 é preservado em todos os pacotes. Por exemplo, no pacote Cavaleiro só espada longa, escudo e armadura pesada somam 315 pratas aos preços avulsos. O saldo impresso ainda é 20 pratas. O pacote Caçador de Recompensas soma 365 pratas em itens próprios a preços avulsos, com 15 pratas de saldo impresso. Ambos têm suprimentos comuns adicionais.
- **Variantes.** A arma Caestus/Gauntlet ocupa uma linha e tem um perfil compartilhado. As variantes de munição usam o preço da unidade ou recipiente de munição genéricos, a categoria de arma e as referências nominais de recipientes nos pacotes. A descrição de metal afeta arma ou armadura quando feita daquele metal, com custo sobre o valor-base. Bronzes, ferros e aços mundanos têm traços nas colunas de multiplicador e propriedade.
- **Fabricação em metal.** A p. 76 remete armas e armaduras à tabela da p. 82, que multiplica o preço de equipamento feito em metal especializado. As linhas de garrafa de vidro e chicote de couro da p. 77 especificam seu material. Para clava, clava grande, bordão, arco longo, arco curto e funda, o livro dá um perfil sem informar se existe fabricação metálica. A ficha aceita a variante desses seis perfis após confirmação por arma e metal. A matriz distingue espaços de arma equipada, espaço de carga, dano e, para armadura vestida, Armadura e Reflexos. As pp. 78–82 dão preços próprios a utensílios e joias com material nominal. Por exemplo, a ampola com incrustações de ouro custa 1 ouro, enquanto a ampola de metal custa 10 pratas. A p. 82 permite calcular o preço de uma encomenda confirmada pela mesa, mas a tabela deixa a disponibilidade e a construção de utensílios em metal especializado em aberto.
- **Fragilidade feérica.** Os elfos são Fae pela p. 24. A p. 82 especifica Fraqueza a dano de ferro frio para Fae. A regra da mesa isenta elfos jogadores dessa fraqueza na ficha e no JSON.

## Execução

- `npm.cmd test -- tests/gear-source.test.ts` executou 835 testes com sucesso, incluindo a paridade entre as chaves dos textos de equipamento em português e inglês e os perfis de transporte.
- Uma cópia temporária do catálogo alterou a adaga de 10 para 11 pratas. O teste independente da p. 77 falhou com diferença de 100 cobres. O catálogo do repositório permaneceu no preço correto.
- No passe de variantes, uma cópia temporária ignorou a diferença de espaços equipados por metal. A matriz detectou 126 casos alterados. O arquivo original foi mantido.
- A auditoria acima comprova dados e preços catalogados. Testemunhas de aquisição, recálculo, resolução das decisões de mestre e exportação final são verificações do domínio e da interface.
