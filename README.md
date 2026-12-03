# Excalidia

Plugin independente para o **Obsidian** que incorpora o editor oficial do **Excalidraw** (`@excalidraw/excalidraw`), desenvolvido do zero em TypeScript e React para criar, editar, salvar e vincular diagramas diretamente no seu Vault.

---

## Funcionalidades

- **Editor oficial do Excalidraw em aba própria**: abre e edita desenhos diretamente dentro do Obsidian com sincronização automática com o tema claro/escuro.
- **Arquivos `.excalidraw` nativos no Vault**: utiliza o formato JSON padrão do Excalidraw e integra os desenhos ao Explorador de Arquivos, Backlinks e Visualização em Gráfico do Obsidian.
- **Salvamento automático + controle manual**:
  - Salvamento automático integrado via `TextFileView`.
  - Botão de salvar no cabeçalho da aba com indicador visual quando há alterações pendentes.
  - Atalho `Ctrl/Cmd + S` para salvar imediatamente.
- **Renomeação segura pela aba**: modal nativo para renomear o arquivo `.excalidraw`, atualizando automaticamente todos os links `[[...]]` nas notas Markdown do Vault.
- **Criação rápida de desenhos**:
  - Pelo ícone de lápis na barra lateral esquerda (Ribbon).
  - Pela Paleta de Comandos (`Ctrl/Cmd + P`).
  - Pelo clique direito em qualquer pasta no Explorador de Arquivos (*Novo desenho Excalidia*).
- **Integração com notas Markdown**:
  - Comando **Criar desenho e inserir link na nota atual** (`editorCallback`) que cria o arquivo na mesma pasta da nota e insere o link na posição do cursor.
  - **Pré-visualização em SVG de desenhos embutidos** (`![[meu-desenho.excalidraw]]` ou com largura personalizada `![[meu-desenho.excalidraw|400]]`) funcionando tanto no **Modo de Leitura** quanto no **Live Preview**, com atualização ao vivo ao salvar e abertura direta no editor ao clicar.

---

## Tecnologias utilizadas

- **TypeScript**
- **React 18** + **React DOM**
- **@excalidraw/excalidraw**
- **Obsidian Plugin API** (`Plugin`, `TextFileView`, `Modal`, `MarkdownRenderChild`)
- **CodeMirror 6** (`@codemirror/view` para embeds no Live Preview)
- **esbuild** (bundle de `main.js`, `styles.css` com fontes `.woff2` embutidas e cópia do `manifest.json` para `dist/`)

---

## Como compilar e instalar no Obsidian

### Pré-requisitos
- Node.js 18+ e npm

### 1. Instalar dependências e gerar o build

```bash
npm install
npm run build
```

Os arquivos prontos para o Obsidian serão gerados na pasta `dist/`:
- `dist/manifest.json`
- `dist/main.js`
- `dist/styles.css`

Para recompilar automaticamente ao editar o código durante o desenvolvimento:

```bash
npm run dev
```

### 2. Instalar no seu Vault do Obsidian

1. Crie a pasta do plugin no seu Vault:
   ```text
   <SeuVault>/.obsidian/plugins/excalidia/
   ```
2. Copie os 3 arquivos gerados dentro de `dist/` (`manifest.json`, `main.js` e `styles.css`) para essa pasta.
3. No Obsidian, abra **Configurações → Plugins da comunidade**, recarregue a lista de plugins e ative **Excalidia**.

---

## Como usar

| Ação | Como fazer |
| :--- | :--- |
| Criar um novo desenho | Clique no ícone de lápis na barra lateral, use `Ctrl/Cmd + P` → **Excalidia: Criar novo desenho**, ou clique com o botão direito em uma pasta |
| Criar e vincular em uma nota | Dentro de uma nota Markdown, use `Ctrl/Cmd + P` → **Excalidia: Criar desenho e inserir link na nota atual** |
| Salvar imediatamente | Clique no ícone de disquete no topo da aba ou pressione `Ctrl/Cmd + S` |
| Renomear o desenho aberto | Clique no ícone de lápis no topo da aba (ao lado do disquete) |
| Linkar desenho em uma nota | `[[meu-desenho.excalidraw]]` |
| Embutir desenho visualmente na nota | `![[meu-desenho.excalidraw]]` ou `![[meu-desenho.excalidraw\|400]]` |
