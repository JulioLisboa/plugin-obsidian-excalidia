import { App, editorInfoField, MarkdownRenderChild, TFile } from "obsidian";
import { EditorView, ViewPlugin, ViewUpdate } from "@codemirror/view";
import { exportToSvg, getNonDeletedElements } from "@excalidraw/excalidraw";

export class ExcalidiaEmbed extends MarkdownRenderChild {
  private app: App;
  private file: TFile;
  private customWidth: number;
  private contentEl: HTMLDivElement | null = null;
  private renderCounter = 0;

  constructor(
    containerEl: HTMLElement,
    file: TFile,
    app: App,
    customWidth = 0
  ) {
    super(containerEl);
    this.file = file;
    this.app = app;
    this.customWidth = customWidth;
  }

  hasContent(): boolean {
    return Boolean(this.contentEl && this.contentEl.isConnected);
  }

  reattach(): void {
    if (!this.contentEl) return;
    this.containerEl.addClass("excalidia-embed");
    this.containerEl.empty();
    this.containerEl.appendChild(this.contentEl);
  }

  onload(): void {
    this.containerEl.addClass("excalidia-embed");
    this.containerEl.setAttribute(
      "title",
      `Clique para abrir "${this.file.basename}"`
    );

    this.containerEl.empty();
    this.contentEl = this.containerEl.createDiv("excalidia-embed-content");

    // Clicar no desenho embutido abre o arquivo no Excalidia em uma nova aba
    this.registerDomEvent(this.containerEl, "click", (evt: MouseEvent) => {
      evt.preventDefault();
      evt.stopPropagation();
      this.app.workspace.getLeaf("tab").openFile(this.file);
    });

    // Atualiza o preview automaticamente quando o desenho é salvo
    this.registerEvent(
      this.app.vault.on("modify", (modifiedFile) => {
        if (modifiedFile === this.file) {
          this.render();
        }
      })
    );

    // Atualiza o preview automaticamente se você trocar o tema claro/escuro
    this.registerEvent(
      this.app.workspace.on("css-change", () => {
        this.render();
      })
    );

    this.render();
  }

  onunload(): void {
    this.renderCounter += 1;
    this.contentEl = null;
  }

  private async render(): Promise<void> {
    if (!this.contentEl) return;
    const renderId = ++this.renderCounter;

    try {
      const raw = await this.app.vault.cachedRead(this.file);
      if (renderId !== this.renderCounter || !this.contentEl) return;

      const parsed = raw.trim() ? JSON.parse(raw) : {};
      const elements = getNonDeletedElements(parsed.elements ?? []);

      if (elements.length === 0) {
        this.contentEl.empty();
        this.contentEl.createDiv({
          cls: "excalidia-embed-empty",
          text: `${this.file.basename} (desenho vazio — clique para editar)`,
        });
        return;
      }

      const isDark = document.body.classList.contains("theme-dark");
      const svg = await exportToSvg({
        elements,
        appState: {
          ...(parsed.appState ?? {}),
          collaborators: undefined,
          exportWithDarkMode: isDark,
          exportBackground: false,
        },
        files: parsed.files ?? {},
        exportPadding: 16,
        skipInliningFonts: true,
      });

      if (renderId !== this.renderCounter || !this.contentEl) return;

      if (this.customWidth > 0) {
        svg.style.width = `${this.customWidth}px`;
      }

      this.contentEl.empty();
      this.contentEl.appendChild(svg);
    } catch (error) {
      console.error("Excalidia: erro ao renderizar desenho embutido", error);
      if (renderId !== this.renderCounter || !this.contentEl) return;

      this.contentEl.empty();
      this.contentEl.createDiv({
        cls: "excalidia-embed-empty",
        text: `Não foi possível pré-visualizar "${this.file.basename}"`,
      });
    }
  }
}

export function createLivePreviewEmbedExtension(app: App) {
  return ViewPlugin.fromClass(
    class {
      private view: EditorView;
      private embeds = new Map<HTMLElement, ExcalidiaEmbed>();
      private observer: MutationObserver;

      constructor(view: EditorView) {
        this.view = view;
        this.observer = new MutationObserver(() => {
          this.scanEmbeds();
        });
        this.observer.observe(view.contentDOM, {
          childList: true,
          subtree: true,
        });
        this.scanEmbeds();
      }

      update(_update: ViewUpdate): void {
        this.scanEmbeds();
      }

      private scanEmbeds(): void {
        // Limpa embeds que saíram da tela
        for (const [el, embed] of this.embeds.entries()) {
          if (!el.isConnected) {
            embed.unload();
            this.embeds.delete(el);
          }
        }

        const sourcePath =
          this.view.state.field(editorInfoField, false)?.file?.path ?? "";

        const embedEls =
          this.view.contentDOM.querySelectorAll<HTMLElement>(
            ".internal-embed[src]"
          );

        embedEls.forEach((embedEl) => {
          const existing = this.embeds.get(embedEl);
          if (existing) {
            if (!existing.hasContent()) {
              existing.reattach();
            }
            return;
          }

          const src = embedEl.getAttribute("src");
          if (!src) return;

          const targetFile = app.metadataCache.getFirstLinkpathDest(
            src,
            sourcePath
          );

          if (
            targetFile instanceof TFile &&
            targetFile.extension === "excalidraw"
          ) {
            const width =
              Number(embedEl.getAttribute("width")) ||
              Number(embedEl.getAttribute("alt")) ||
              0;
            const embed = new ExcalidiaEmbed(embedEl, targetFile, app, width);
            this.embeds.set(embedEl, embed);
            embed.load();
          }
        });
      }

      destroy(): void {
        this.observer.disconnect();
        for (const embed of this.embeds.values()) {
          embed.unload();
        }
        this.embeds.clear();
      }
    }
  );
}
