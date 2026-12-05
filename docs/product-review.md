# Revisão do Vagabond

**Pronto com limitações.** A v1.0 está publicada no GitHub Pages. A revisão local acrescenta restauração de cópias JSON, busca entre referências e ajustes imediatos de recursos. As medições abaixo simulam ações no Chromium. Uma sessão com jogadores e uma auditoria completa com leitores de tela permanecem pendentes.

## Regras e dados

- O Alpha 4 define 2 m por quadrado de 5 pés na p. 13. A ficha aplica a escala a combate, exploração, alcances, entregas e perfis. Conferimos a velocidade de todos os 266 perfis no original inglês. A viagem usa 2 km por unidade do livro e hexágonos de 12 km. Os cálculos mantêm os valores de origem. [Registro das decisões](acceptance.md)
- A referência abre em Metamorfose e respeita os níveis 1 a 10 cobertos pela ficha. Com Selvageria, o Druida chega a 13 DV. Invocador e Companheiro Animal chegam a 10 DV. Invocação custa 1 Mana por DV e o nível determina o teto. As regras e exceções editoriais estão registradas com as páginas do livro. [Aceitação](acceptance.md)
- O teste de domínio exercita 126 combinações de ancestralidade e classe, com avanços legais até o nível 10. As cópias JSON das mesmas combinações são restauradas nos níveis 1, 4, 7 e 10, alternando PT e EN. A cobertura independente inclui 109 talentos, 59 feitiços, nove entregas e 86 itens alquímicos. [Matriz](../tests/build-matrix.test.ts) · [Auditoria de magia](source-magic.md)
- O JSON versão 2 guarda o estado do personagem e conserva o relatório legível da ficha. A importação valida o arquivo, mostra uma prévia e só troca a ficha depois de gravar o novo rascunho. Testamos arquivos inválidos, cancelamento, falha de armazenamento e preservação de um rascunho de versão desconhecida até a confirmação. Uma avaliação independente restaurou 72 de 72 fichas exportadas pelo commit histórico `13d4251`, cobrindo 12 classes, três níveis e ambos os idiomas. Os casos adicionais recuperaram materiais parcialmente consumidos e a íntegra de notas longas. [Testes de backup](../tests/backup.test.ts) · [Fluxo no navegador](../tests/e2e/backup.spec.ts)

## Uso em mesa

As medições comparam a v1.0 publicada `5bdbb64` e uma compilação local da revisão `index-D0X2ZnAw.js`. São medianas de três repetições no Chromium desktop de 1.440 × 900 e no perfil com toque de 390 × 844. Cada escolha em um seletor conta como uma ação. Os tempos medem da primeira interação automatizada ao estado final confirmado. Excluem a leitura, a decisão do jogador e o tempo de usar o seletor de arquivos do sistema.

| Operação | Ações antes → depois | Desktop antes → depois | Celular antes → depois |
|---|---:|---:|---:|
| Criar uma ficha com escolhas prontas e abrir Jogar | 16 → 16 | 1.823 → 1.860 ms | 1.864 → 1.839 ms |
| Ajustar três recursos, PV, Sorte e XP | 9 → 6 | 380 → 313 ms | 598 → 384 ms |
| Estimar Congelar em Cone e debitar 2 Mana no novo atalho da calculadora | 8 → 6 | 477 → 231 ms | 612 → 304 ms |
| Consultar Congelar e sua ajuda de Concentração pelo catálogo | 4 → 4 | 199 → 267 ms | 277 → 279 ms |
| Avançar Vanguarda do nível 1 ao 2 | 3 → 3 | 127 → 149 ms | 185 → 284 ms |
| Avançar Mago do nível 2 ao 3 | 5 → 5 | 147 → 199 ms | 193 → 303 ms |
| Comprar uma adaga conhecida | 4 na revisão | 283 ms | 438 ms |
| Restaurar um download JSON em um navegador novo | 4 na revisão | — | 586 ms |

Na compilação medida, debitar 2 Mana com dois cliques em **−** exigia reabrir o editor e mediu 656 ms no desktop e 718 ms no celular. Na revisão seguinte, o editor passou a permanecer aberto entre ajustes. A entrada numérica aplica um ajuste maior em um único salvamento. A descrição do feitiço e a edição da Mana também podem ser abertas dentro da calculadora. Escolher opções e estimar custos preservam o saldo.

A busca global abre equipamento, relíquia, regra, feitiço, talento e criatura elegível pelos nomes e termos indexados em PT e EN. Encontrar Congelar e abrir a ajuda do glossário por esse caminho custou cinco ações, 644 ms no desktop e 746 ms no celular. Os catálogos continuam sendo o caminho mais curto para esse caso quando o jogador já sabe onde procurar.

## Cenários e evidências

| Cenário | Verificação |
|---|---|
| A · Primeira ficha | Descrições de classe e ancestralidade, escala de dificuldade com texto visível, próximo campo pendente e ajuda no Guia. |
| B · Ficha planejada | Criação da ficha com ações reais do navegador e abertura de Jogar. A alocação manual dos seis atributos continua sob controle do jogador. |
| C · Personagem marcial | Dano de arma visível, ajustes de PV e Sorte, empunhadura e consulta ao detalhe de habilidade. |
| D · Conjurador | Linha de 12 × 2 × 4 m, Cone de 6 m, aviso de Mana insuficiente e gasto explícito com a estimativa aberta. |
| E · Classes especializadas | Metamorfose e acesso direto ao Bestiário pela habilidade, fórmulas de Alquimista em jogo e novas fórmulas ao avançar. |
| F · Progressão | Vanguarda e Mago, variantes de escolha, cancelamento sem alterar o rascunho e preservação dos recursos ao avançar. |
| G · Celular | Ausência de rolagem horizontal ao restaurar, jogar e consultar sem rede em 320 × 800, 360 × 800, 390 × 844, 430 × 932, 768 × 1.024, 1.280 × 800, 1.920 × 1.080 e 844 × 390. Seletores e diálogos também passaram por toque. |
| H · Cópia e restauração | Download real e abertura em contexto novo. Uma seleção inválida, um cancelamento e uma falha de quota preservam a ficha anterior. |
| I · Consulta | Busca em vários catálogos, termos ingleses na interface portuguesa, plural de equipamento, relíquia, glossário e perfil elegível. |
| J · Interrupção | Recarregamento durante criação e após jogar, equipar, avançar ou importar. Reabertura preserva o último estado confirmado. |

[Criação na v1.0](ui-review/v1.0-final-desktop-light.png) · [Criar no desktop](ui-review/product-refinement/criacao-desktop.png) · [Criar no celular](ui-review/product-refinement/criacao-celular.png) · [Jogar no desktop](ui-review/product-refinement/jogar-desktop.png) · [Jogar no celular](ui-review/product-refinement/jogar-celular.png) · [Calculadora](ui-review/product-refinement/conjuracao.png) · [Avanço](ui-review/product-refinement/avanco.png) · [Catálogo](ui-review/product-refinement/catalogo.png) · [Importação](ui-review/product-refinement/importacao-320.png)

A revisão final passou em 3.245 testes do Vitest e 89 cenários do Playwright no build estático servido por Vite Preview. As capturas usam Chromium com os cenários visuais habilitados. A mesma distribuição passou pela verificação em oito resoluções.

## Acessibilidade e desempenho

Verificamos foco visível, retorno de foco após fechar diálogos, teclado, nomes de controles, retorno por toque, contraste e movimento reduzido nos cenários automatizados. Os controles principais de recursos e XP medidos pelo avaliador têm pelo menos 44 × 44 px no celular. Usamos as referências da WCAG 2.2 para as verificações de contraste e tamanho. [Contraste mínimo, W3C](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [Tamanho mínimo do alvo, W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

Na amostra local com cache frio, o primeiro controle ficou visível em 532 ms no desktop e 527 ms no celular. A compilação local final mede 356,99 kB gzip no módulo principal e 69,07 kB gzip no módulo React. O PDF é carregado sob demanda. O Vite indica arquivos minificados acima de 500 kB. A velocidade medida é de servidor local. A rede móvel e o navegador de um aparelho físico têm condições diferentes.

## Limitações e publicação

- Cópias v1 recuperam o estado que o arquivo registrou. Anotações ou escolhas temporárias que a exportação antiga omitiu não podem ser reconstruídas. A seleção de arquivos aceita até 1 MiB.
- Conferimos as decisões e os conjuntos documentados contra o Alpha 4. A resolução da mesa, os usos fora da faixa coberta e as interações de regras em aberto constam no [registro de aceitação](acceptance.md).
- O GitHub Pages foi verificado no Chromium no commit `5bdbb64`. A importação, a busca global e os ajustes rápidos estão no build estático local desta revisão. [Site publicado](https://rodrigonoal.github.io/) · [Workflow da v1.0](https://github.com/rodrigonoal/rodrigonoal.github.io/actions/runs/47529609845)
