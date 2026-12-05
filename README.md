# Vagabond · Ficha de personagem

Ficha interativa para o **Vagabond Core Rulebook v3 Alpha 4**. O idioma padrão é português brasileiro. O seletor **PT / EN** muda o idioma da ficha, do **Guia do Jogador**, das referências e dos arquivos exportados. O Guia reúne as regras de mesa com busca e tópicos expansíveis.

Use **Criar** para montar seu personagem de nível 1. Em **Jogar**, consulte a ficha e abra **Progresso** para registrar XP ou marcos de Destino e confirmar novos níveis. A ficha recalcula os valores e mantém o histórico das escolhas. O navegador guarda até três perícias fixadas como preferências locais.

Abra **Referência** no menu para consultar os 59 feitiços e os 109 talentos gerais. A busca aceita nomes e termos das regras, incluindo pré-requisitos dos talentos. A descrição abre em um painel e a lista mantém a busca e a posição de leitura.

## Executar localmente

Use Node.js 22 ou 24 e npm. Abra o endereço exibido por Vite após iniciar.

```sh
npm ci
npm start
```

Selecione uma ancestralidade e uma classe para ver suas descrições e a complexidade da classe. Distribua os seis atributos e resolva as pendências indicadas na ficha. Quando as escolhas passam pela validação, **Exportar** oferece PDF em formato A4, Markdown e JSON. O JSON mantém o mesmo esquema e os mesmos IDs em ambos os idiomas. O navegador salva o rascunho automaticamente e o recupera ao recarregar a página.

Os botões de dado seguem as tabelas do Alpha 4. Use d66 para ancestralidade, classe ou pacote inicial, d8 para o conjunto de atributos e d20 para sortear a aparência de um Foco. Com classe selecionada, o botão d8 também distribui os valores. **Distribuir atributos** reaproveita o conjunto atual, prioriza os atributos-chave da classe e reserva o menor valor para um atributo secundário sugerido pelo aplicativo. **Preencher treinos livres** prioriza os requisitos ancestrais e depois as perícias disponíveis ligadas aos maiores atributos, com rolagens nos empates. O pacote sorteado é aplicado ao inventário.

Em cada escolha de talento, **Sortear talento** aplica uma opção elegível. As variantes de Draconato são escolhidas diretamente na ancestralidade. Ácido, Frio, Fogo e Choque definem juntos a resistência e o dano do Sopro. Se o d66 indicar Draconato, a variante é sorteada com d4.

## Verificar e gerar o site estático

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

Sirva `dist/` em uma hospedagem estática. O jogador usa apenas o navegador. Os catálogos, as regras e a exportação rodam no aplicativo. A cópia do livro fica como referência privada fora do bundle.

## Publicar no GitHub Pages

O workflow `.github/workflows/deploy.yml` roda os testes, gera `dist/` e publica no GitHub Pages a cada push na `master`. Também pode ser disparado manualmente na aba **Actions**. No repositório, abra **Settings › Pages** e selecione **GitHub Actions** em **Source**.

Consulte [as capturas do redesign](docs/redesign/README.md), [a auditoria de aceitação](docs/acceptance.md) e [o JSON de Hazel](docs/example-hazel.json). As licenças de Grenze, Source Sans 3, Lucide, pdfmake e Roboto acompanham o projeto em `public/licenses/`.
