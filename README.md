# Vagabond · Ficha de personagem

Ficha digital e referência independente para o **Vagabond Core Rulebook v3 Alpha 4**. A aplicação roda no navegador e guarda os dados do personagem localmente. **PT / EN** troca o idioma da interface, do Guia, das referências e da exportação.

Use **Criar** para escolher ancestralidade, classe, atributos, treinos, talentos, magia e equipamento. Abra **Jogar** para consultar recursos, resistências, ataques, feitiços e perícias. Nos ajustes de recursos e XP, **−** e **+** salvam o novo valor na hora e mantêm o editor aberto para outros ajustes. Você também pode digitar o valor e selecionar **Salvar**. Ao lado do inventário, a **Loja** permite buscar itens, comprar com o saldo atual e consultar animais e transporte.

Abra **Referência** para consultar ancestralidades, classes, talentos, alquimia, feitiços e o Bestiário. **Buscar em todas as referências** pesquisa também equipamentos, relíquias e regras do Guia por termos em português ou inglês. No Bestiário, escolha um uso ou filtre as criaturas por Dados de Vida. O **Guia do Jogador** resume as regras de mesa com exemplos e páginas da fonte.

Em **Feitiços**, abra a **Calculadora** para estimar custos com base no feitiço, na entrega, nas ampliações e nos recursos atuais. Consulte a descrição do feitiço e registre manualmente o gasto em **Ajustar Mana** após a resolução na mesa.

## Executar localmente

Use Node.js 22 ou 24 e npm. Abra o endereço exibido por Vite após iniciar.

```sh
npm ci
npm start
```

Selecione uma ancestralidade e uma classe para ver suas descrições e a complexidade da classe. Distribua os seis atributos e resolva as pendências indicadas na ficha. Quando as escolhas passam pela validação, **Exportar** oferece PDF em formato A4, Markdown e JSON. O JSON guarda as escolhas, os recursos, o inventário e a progressão pelos mesmos IDs em ambos os idiomas. Para restaurá-lo, use **Importar**, selecione o arquivo, confira o personagem e confirme. O navegador salva o rascunho automaticamente e o recupera ao recarregar a página.

A ficha mostra opções e pré-requisitos para cada escolha. Em **Criar**, os botões de sorteio usam as tabelas ou as opções válidas da etapa. Após comprar itens ou escolher um pacote inicial, use **Equipar** para decidir o que vestir ou empunhar.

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

Consulte [a auditoria de escopo](docs/scope-audit.md), [a aceitação e as fontes](docs/acceptance.md), [a matriz de ancestralidades e classes](docs/class-coverage.md), [a cobertura bilíngue](docs/bilingual-content.md) e [o JSON de Hazel](docs/example-hazel.json). As licenças de Grenze, Source Sans 3, Lucide, pdfmake e Roboto acompanham o projeto em `public/licenses/`.
