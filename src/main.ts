import {
  Editor,
  MarkdownFileInfo,
  MarkdownView,
  Plugin,
  TFile,
  TFolder,
} from "obsidian";
import { EXCALIDIA_VIEW_TYPE, ExcalidiaView } from "./view";
import { createLivePreviewEmbedExtension, ExcalidiaEmbed } from "./embed";

const EMPTY_DRAWING = JSON.stringify(
  {
    type: "excalidraw",
    version: 2,
    source: "excalidia",
    elements: [],
    appState: {
      gridSize: 20,
      viewBackgroundColor: "#ffffff",
    },
    files: {},
  },
  null,
  2
);

export default class ExcalidiaPlugin extends Plugin {
  async onload() {
    this.registerView(
      EXCALIDIA_VIEW_TYPE,
      (leaf) => new ExcalidiaView(leaf)
    );
    this.registerExtensions(["excalidraw"], EXCALIDIA_VIEW_TYPE);

    this.addRibbonIcon("pencil", "Novo desenho Excalidia", () => {
      this.createNewDrawing();
    });

    this.addCommand({
      id: "novo-desenho-excalidia",
      name: "Criar novo desenho",
      callback: () => {
        this.createNewDrawing();
      },
    });

    // Comando exclusivo para quando você está editando uma nota Markdown
    this.addCommand({
      id: "criar-e-vincular-desenho",
      name: "Criar desenho e inserir link na nota atual",
      editorCallback: async (
        editor: Editor,
        ctx: MarkdownView | MarkdownFileInfo
      ) => {
        const currentFile = ctx.file;
        const folder = currentFile?.parent ?? undefined;
        const baseName = currentFile
          ? `${currentFile.basename} - desenho`
          : "Sem título";

        const drawingFile = await this.createNewDrawing(folder, baseName);

        const link = this.app.fileManager.generateMarkdownLink(
          drawingFile,
          currentFile?.path ?? ""
        );

        editor.replaceSelection(link);
      },
    });

    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (file instanceof TFolder) {
          menu.addItem((item) => {
            item
              .setTitle("Novo desenho Excalidia")
              .setIcon("pencil")
              .onClick(() => {
                this.createNewDrawing(file);
              });
          });
        }
      })
    );

    // Renderiza desenhos embutidos (![[arquivo.excalidraw]]) no Modo de Leitura
    this.registerMarkdownPostProcessor((el, ctx) => {
      const embeds = el.querySelectorAll<HTMLElement>(".internal-embed");

      embeds.forEach((embedEl) => {
        const src = embedEl.getAttribute("src");
        if (!src) return;

        const targetFile = this.app.metadataCache.getFirstLinkpathDest(
          src,
          ctx.sourcePath
        );

        if (targetFile instanceof TFile && targetFile.extension === "excalidraw") {
          const width =
            Number(embedEl.getAttribute("width")) ||
            Number(embedEl.getAttribute("alt")) ||
            0;
          const wrapperEl = createDiv("excalidia-embed");
          embedEl.replaceWith(wrapperEl);
          ctx.addChild(new ExcalidiaEmbed(wrapperEl, targetFile, this.app, width));
        }
      });
    }, 100);

    // Renderiza desenhos embutidos também no Live Preview (modo padrão de edição)
    this.registerEditorExtension(createLivePreviewEmbedExtension(this.app));
  }

  async createNewDrawing(
    folder?: TFolder,
    baseName = "Sem título"
  ): Promise<TFile> {
    const folderPath = folder && !folder.isRoot() ? `${folder.path}/` : "";

    let filePath = `${folderPath}${baseName}.excalidraw`;
    let counter = 1;
    while (this.app.vault.getAbstractFileByPath(filePath)) {
      filePath = `${folderPath}${baseName} ${counter}.excalidraw`;
      counter += 1;
    }

    const file = await this.app.vault.create(filePath, EMPTY_DRAWING);
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(file);

    return file;
  }
}