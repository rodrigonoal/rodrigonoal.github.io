# Mesa do Mestre

A área abre em `/#gm`. O Guia do Mestre também tem rota direta em `/#gm-guia`. Ao entrar, as abas da ficha, do guia e da referência continuam disponíveis. O link direto habilita a navegação de mestre no navegador atual. A rota não é uma proteção de acesso.

## Princípio de responsabilidade

A Mesa do Mestre é um instrumento digital de preparação, consulta, representação e registro. Ela não é uma autoridade sobre o estado do jogo.

A aplicação pode calcular valores derivados, localizar resultados em tabelas a partir de dados informados, validar entradas, representar distâncias e registrar alterações explicitamente solicitadas.

A aplicação não pode determinar quando uma regra deve ser aplicada, quando uma criatura deve agir, quando o tempo deve avançar ou quais consequências devem ocorrer.

Toda alteração significativa no estado da sessão deve ser consequência direta de uma interação explícita do mestre.

Quando uma informação estiver incompleta ou uma situação exigir interpretação, a aplicação deve disponibilizar a referência pertinente, deixando a decisão inteiramente com o mestre.

Não introduzir abstrações de um motor de RPG, sistemas de eventos narrativos ou infraestrutura destinada a uma futura automação do mestre.

## Protagonistas, sessões e encontros

- A Mesa guarda o cadastro de protagonistas, as notas gerais e os relógios persistentes. A sessão guarda suas notas, relógios e contadores de Rodadas, Cenas e Jornadas. O encontro guarda presenças, criaturas, notas, grade e posições.
- Um protagonista pode ser criado só com o nome, ou a partir da ficha local ou de um JSON da ficha. A Mesa importa uma cópia dos dados relevantes. Ajustes de PV, estados e visual na Mesa pertencem a essa cópia.
- **Salvar preparação** captura grade, marcadores, participantes e estado das criaturas. A seleção de protagonistas acompanha o encontro preparado e os PV dos protagonistas continuam no cadastro recorrente. Restaurar ou excluir um encontro pede confirmação.
- Uma criatura a zero PV continua na lista. Marcadores vinculados representam um registro por identidade e seu nome, cor e símbolo acompanham o cartão. Retirar o marcador libera o espaço. Retirar uma criatura elimina seu vínculo, e excluir o cadastro de um protagonista limpa vínculos atuais e preparados.
- **Desfazer** identifica a alteração no texto auxiliar do botão. A busca no histórico considera o encontro, a sessão ou o cadastro geral correspondente e preserva as notas. O histórico tem até 60 operações e fica em memória. Importar um backup ou confirmar a exclusão de um protagonista inicia um novo histórico.
- O backup JSON da Mesa usa o formato `vagabond-gm-table`, versão 2. A importação mostra os totais antes da substituição. Backups da versão 1 preservam seus encontros e usam os contadores do encontro então selecionado como contadores da sessão. A ficha do personagem tem seu próprio backup.
- A régua usa a escala de 2 m por quadrado e conta um quadrado por passo diagonal, uma convenção adotada para a medição simples sugerida pela fonte (pp. 9 e 13). Cone e Linha são orientáveis. A largura e o comprimento desenhados acompanham as definições da calculadora, que também fornece a altura da Linha como informação. As áreas de magia são temporárias. Barreiras e portas são marcadores persistentes com tamanho em quadrados.

## Cobertura da edição

A fonte é o *Core Rulebook v3 Alpha 4* usado pelo app. A tabela usa a numeração impressa. Para localizar uma página numerada no leitor de PDF, some quatro. A busca da mesa combina os resumos novos com o Guia do Jogador e as referências existentes.

| Faixa | Consulta disponível |
|---|---|
| 2–19 | Fundamentos, testes, estados, descanso e movimento no Guia do Jogador. Reação, distância inicial, surpresa, conduta dos inimigos, Moral, relógios, armadilhas e complicações também aparecem no Guia do Mestre. |
| 20–73 | Criação, atributos, perícias, ancestralidades, classes, progressão e talentos na Ficha e na Referência. O Guia do Jogador reúne os usos durante a sessão. |
| 74–108 | Equipamento, inventário, alquimia, conjuração e relíquias no Guia do Jogador, nas referências pesquisáveis e na calculadora da ficha. |
| 109–181 | Leitura de perfis, opções de chefes e preparação de encontros no Guia do Mestre. Os 266 perfis do catálogo podem ser consultados e adicionados à Mesa. O painel reaproveita os resumos de ações da Referência e indexa as demais ações. A página do perfil indica onde consultar detalhes e exceções. |
| 182–189 | Preparação de aventuras, ganchos, tipos de monstros, exploração, tesouros e as tabelas de elementos, encontros, eventos, armadilhas, mercadorias e recipientes do exemplo Liga Ruinosa. Cada quadro com dados recebe um resultado informado pelo mestre. |
| 190–206 | Terminologia no glossário. Arbitragem, NPCs, lacaios e compatibilidade no Guia do Mestre. Os exemplos de evolução das classes continuam nas suas referências. |
| 207–215 | Identificação de fontes e modelos físicos de registro. A ficha, os perfis e o registro de sessão são os instrumentos digitais correspondentes. |

A edição não traz uma tabela própria com o título **Problemas de assentamentos**. Para a preparação de um assentamento, o Guia aponta para os ganchos, as peculiaridades e os quadros de eventos e mercadorias da aventura de exemplo.
