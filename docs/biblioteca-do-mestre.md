# Guia e Referência do Mestre

## Escopo e navegação

O Guia abre em `/#gm-guia`. Os catálogos abrem em `/#gm-referencia-bestiario` e `/#gm-referencia-tabelas`. Um tópico, perfil ou tabela pode ser vinculado pelo identificador depois de `/`. Por exemplo, `/#gm-guia/conduzir-inimigos` leva à regra de Moral e `/#gm-referencia-tabelas/reacao` abre a tabela de Reação de NPC.

A navegação aparece no modo mestre. As abas do jogador continuam disponíveis. O motivo de a biblioteca abrir separadamente da Mesa é manter consultas, filtros e sorteios fora dos dados de sessão. Os resultados de tabelas são temporários e continuam disponíveis ao consultar uma tabela relacionada e voltar.

## Auditoria da edição

Fonte examinada, *Vagabond Core Rulebook v3 Alpha 4*. A numeração abaixo é a impressa no livro. Para localizar uma página impressa no leitor usado na auditoria, some quatro.

### Guia

Cinco categorias e 20 tópicos. A consulta reutiliza os resumos já presentes e acrescenta procedimentos, exemplos de aplicação, exceções e caminhos para as tabelas.

| Categoria | Tópicos | Fontes principais |
| --- | ---: | --- |
| Arbitragem e Modos de Jogo | 4 | 5, 7–8, 20, 75, 112, 191–193 |
| Encontros e Combate | 6 | 9, 12–15, 109–111, 204–206 |
| Exploração e Viagem | 4 | 9–10, 16–19, 183 |
| Preparação de Aventuras | 3 | 78, 91–94, 182–186 |
| Liga Ruinosa | 3 | 187–189 |

O Guia mantém os quadros estáticos de zonas e armadilhas. O procedimento explica o contexto e indica o tipo de dado. A rolagem e a consulta integral da tabela ficam na Referência. A biblioteca deixou de exibir os avisos operacionais da Mesa.

### Bestiário

A auditoria comparou cada nome e página dos perfis impressos com os arquivos de criaturas do app. O capítulo tem 305 perfis com Nível de Ameaça. Há também o Ceifador, na p. 105, com PV definidos como metade dos PV de quem o invocou. São **306 perfis identificados e 306 consultáveis** no modo mestre, 266 registros reaproveitados e 40 complementos. As variantes de um mesmo perfil, como tamanhos de Cão e cores de Dragão, permanecem dentro desse perfil.

Buscas consultam nomes, tipos, dados impressos e ações em português e inglês. Filtros de dano examinam o tipo explicitamente indicado no texto de uma ação. Os valores variáveis são tratados conforme as opções impressas, usando o primeiro valor para ordenar e qualquer valor da faixa para filtrar. O marcador de chefe identifica o Coração da Masmorra, apresentado como confronto final na p. 189.

Todos os perfis incluem conteúdo mecânico em português e o texto original das ações em inglês. Nas fichas reutilizadas, o conteúdo localizado aproveita os resumos já revisados do app. As descrições e exceções impressas podem ser conferidas no painel original e na página indicada. O catálogo do jogador mantém sua contagem e suas regras de elegibilidade.

### Tabelas

**51 instrumentos identificados e disponibilizados**, incluindo quadros próprios de criaturas, 18 subtabelas de tesouro e o baralho de 22 cartas. As quatro colunas de Focos da p. 92 estão em cartões separados para que a tradição seja escolhida antes da rolagem.

| Páginas | Quantidade | Conteúdo |
| --- | ---: | --- |
| 12 e 18 | 3 | Distância de NPC, Reação e Complicações |
| 20 e 75 | 4 | Ancestralidade, Classe, Atributos e Pacotes Iniciais |
| 88, 92, 104–106 | 7 | Poção de Metamorfose, quatro tradições de Focos, Baralho e Orbe |
| 118, 141, 151, 158, 162, 164 e 178 | 7 | Prole do Coração, dois efeitos refletores, Dominador do Anjo, raios do Ogler, Esfinge Arconte e Dominador do Lich |
| 182 e 184 | 4 | Ganchos, tipos de monstro, locais e peculiaridades |
| 186 | 19 | Tesouro principal e 18 escolhas particulares de item |
| 188 | 7 | Formas, portas, encontros, eventos, armadilhas, mercadorias e recipientes |

Expressões destes quadros incluem `d4`, `d6`, `d8`, `d10`, `d20`, `d66`, `2d6` e `xd6`. A Reação permite somar Carisma após Influência. A Prole do Coração usa o maior de dois d6 quando essa condição é selecionada. O Baralho usa as cartas disponíveis que o mestre indicou. Quantias aleatórias nas entradas, como `5d10` ouros, continuam como instruções para a próxima rolagem.

O texto da edição apresenta dois pontos explícitos de dúvida na p. 186. A tabela de Espadas omite 9–10 do d10. Diademas indica d4, mas imprime linhas que chegam a 6. A biblioteca mostra as linhas impressas e respeita os dados do cabeçalho. As duas divergências foram verificadas na entrada manual pelo navegador. A Reação adota o quadro da p. 12, que diverge do resumo da guarda. Para caça, rumores, problemas de assentamentos e encontros de viagem genéricos, a edição fornece orientação de preparação e consulta ao contexto, sem quadros gerais de resultados correspondentes. Testes binários, probabilidades em prosa e rolagens de dano de um perfil seguem documentados no procedimento ou na ficha aplicável.

## Design e verificação

Foram reaproveitados o cabeçalho da biblioteca, o índice e navegação de leitura do Guia do Jogador, os cartões e marcadores da Referência, o padrão de descrição lateral, a busca sem acentos, as páginas de fonte e os destaques dos termos mecânicos. O mecanismo de dados é compartilhado com os sorteios da criação de personagens.

Os testes verificam todos os resultados válidos de cada tabela, exemplos inválidos, as 36 combinações equiprováveis de `d66`, a distribuição de `2d6`, o maior de dois d6 e sorteios encadeados. A verificação de navegador cobre acesso direto por hash, recarga, histórico, teclado, toque emulado, idioma, filtros, ordenação e retorno à Mesa com seu armazenamento idêntico. O roteiro local de busca encontrou exemplos de regra, criatura e tabela em 45 ms, 72 ms e 33 ms, respectivamente. Isso mede a busca automatizada depois de a página estar aberta.

No navegador, abrir um perfil, seguir um link do Guia, rolar ou rolar de novo usa uma ação. A entrada manual atualiza o resultado conforme a digitação. Cada catálogo oferece um botão para limpar seus filtros. O resultado de uma tabela continua visível ao retornar de outra tabela ou de um perfil relacionado.

O build de produção foi servido sob `/vagabond/`, o formato de subpasta do GitHub Pages para projetos. A verificação abriu links diretos para Guia e Tabelas, carregou um perfil e navegou de volta à Mesa e à ficha. A captura móvel foi verificada a 390 px, inclusive a largura do diálogo e a ausência de rolagem horizontal.

O build de produção e a suíte final passaram. O Vitest executou **3.254 testes em 22 arquivos**. O Playwright executou **107 testes em Chromium**, incluindo a regressão da Mesa, da criação e ficha do personagem, do Guia e Referência do jogador, da elegibilidade do Bestiário do jogador e da persistência. Os testes novos conferem que uma consulta direta à biblioteca não cria armazenamento da Mesa e que a consulta após abrir a Mesa deixa seu armazenamento idêntico.

- [Guia no desktop](biblioteca-do-mestre-capturas/biblioteca-guia-desktop.png)
- [Bestiário e perfil no desktop](biblioteca-do-mestre-capturas/biblioteca-bestiario-desktop.png)
- [Tabela e resultado no celular](biblioteca-do-mestre-capturas/biblioteca-tabelas-mobile.png)
