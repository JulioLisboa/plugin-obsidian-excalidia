import { Notice, TextFileView, WorkspaceLeaf } from "obsidian";
import { createElement } from "react";
import { createRoot, Root } from "react-dom/client";
import type { ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";
import { ExcalidrawEditor } from "./components/ExcalidrawEditor";
import { RenameModal } from "./renameModal";

export const EXCALIDIA_VIEW_TYPE = "excalidia-view";

export class ExcalidiaView extends TextFileView {
  private root: Root | null = null;
  private initialData: ExcalidrawInitialDataState | null = null;
  private editorKey = 0;
  private saveButtonEl: HTMLElement | null = null;

  constructor(leaf: WorkspaceLeaf) {
    super(leaf);
  }

  getViewType(): string {
    return EXCALIDIA_VIEW_TYPE;
  }

  getDisplayText(): string {
    return this.file?.basename ?? "Excalidia";
  }

  getIcon(): string {
    return "pencil";
  }

  getViewData(): string {
    return this.data;
  }

  setViewData(data: string, clear: boolean): void {
    if (!clear && data === this.data) {
      return;
    }

    this.data = data;
    this.initialData = this.parseData(data);
    this.editorKey += 1;
    this.setUnsaved(false);
    this.renderEditor();
  }

  clear(): void {
    this.data = "";
    this.initialData = null;
    this.setUnsaved(false);
  }

  // Roda tanto no salvamento automático quanto no salvamento manual
  async save(clear?: boolean): Promise<void> {
    await super.save(clear);
    this.setUnsaved(false);
  }

  private async saveNow(): Promise<void> {
    await this.save();
    new Notice("Desenho salvo!");
  }

  private openRenameModal(): void {
    if (!this.file) return;

    new RenameModal(this.app, this.file.basename, async (rawName) => {
      if (!this.file) return;

      // Remove .excalidraw caso a pessoa digite a extensão junto
      const cleanName = rawName.replace(/\.excalidraw$/i, "").trim();

      if (!cleanName || /[\\/:*?"<>|]/.test(cleanName)) {
        new Notice("Nome de arquivo inválido.");
        return;
      }

      if (cleanName === this.file.basename) {
        return;
      }

      const folder = this.file.parent;
      const folderPath = folder && !folder.isRoot() ? `${folder.path}/` : "";
      const newPath = `${folderPath}${cleanName}.excalidraw`;

      if (this.app.vault.getAbstractFileByPath(newPath)) {
        new Notice("Já existe um arquivo com esse nome.");
        return;
      }

      await this.save();
      await this.app.fileManager.renameFile(this.file, newPath);
      new Notice(`Renomeado para "${cleanName}"!`);
    }).open();
  }

  private setUnsaved(unsaved: boolean): void {
    if (!this.saveButtonEl) return;

    this.saveButtonEl.toggleClass("excalidia-unsaved", unsaved);
    this.saveButtonEl.setAttribute(
      "aria-label",
      unsaved ? "Salvar desenho (alterações pendentes)" : "Desenho salvo"
    );
  }

  private parseData(raw: string): ExcalidrawInitialDataState | null {
    if (!raw.trim()) {
      return null;
    }

    try {
      const parsed = JSON.parse(raw);
      return {
        elements: parsed.elements ?? [],
        appState: parsed.appState
          ? { ...parsed.appState, collaborators: undefined }
          : undefined,
        files: parsed.files ?? {},
      };
    } catch (error) {
      console.error("Excalidia: erro ao ler arquivo JSON", error);
      return null;
    }
  }

  private getTheme(): "light" | "dark" {
    return document.body.classList.contains("theme-dark") ? "dark" : "light";
  }

  private handleChange = (json: string): void => {
    if (json === this.data) {
      return;
    }

    this.data = json;
    this.setUnsaved(true);
    this.requestSave();
  };

  private renderEditor(): void {
    if (!this.root) return;

    this.root.render(
      createElement(ExcalidrawEditor, {
        key: this.editorKey,
        theme: this.getTheme(),
        initialData: this.initialData,
        onChangeData: this.handleChange,
      })
    );
  }

  async onOpen(): Promise<void> {
    const container = this.contentEl;
    container.empty();
    container.addClass("excalidia-container");

    // Botão de renomear no cabeçalho da aba
    this.addAction("pencil", "Renomear desenho", () => {
      this.openRenameModal();
    });

    // Botão de salvar no cabeçalho da aba
    this.saveButtonEl = this.addAction("save", "Desenho salvo", () => {
      this.saveNow();
    });

    // Atalho Ctrl/Cmd + S dentro da aba
    this.registerDomEvent(
      container,
      "keydown",
      (evt: KeyboardEvent) => {
        if ((evt.ctrlKey || evt.metaKey) && evt.key.toLowerCase() === "s") {
          evt.preventDefault();
          evt.stopPropagation();
          this.saveNow();
        }
      },
      true
    );

    this.root = createRoot(container);

    if (this.editorKey > 0) {
      this.renderEditor();
    }

    this.registerEvent(
      this.app.workspace.on("css-change", () => {
        this.renderEditor();
      })
    );
  }

  async onClose(): Promise<void> {
    this.root?.unmount();
    this.root = null;
    this.saveButtonEl = null;
    this.contentEl.empty();
  }
}