import { App, Modal, Setting } from "obsidian";

export class RenameModal extends Modal {
  private newName: string;
  private onSubmit: (newName: string) => void;

  constructor(
    app: App,
    currentName: string,
    onSubmit: (newName: string) => void
  ) {
    super(app);
    this.newName = currentName;
    this.onSubmit = onSubmit;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();

    contentEl.createEl("h3", { text: "Renomear desenho" });

    const submit = () => {
      const trimmed = this.newName.trim();
      if (!trimmed) return;
      this.close();
      this.onSubmit(trimmed);
    };

    new Setting(contentEl).setName("Novo nome").addText((text) => {
      text.setValue(this.newName).onChange((value) => {
        this.newName = value;
      });

      window.setTimeout(() => {
        text.inputEl.focus();
        text.inputEl.select();
      }, 0);

      text.inputEl.addEventListener("keydown", (evt) => {
        if (evt.key === "Enter") {
          evt.preventDefault();
          submit();
        }
      });
    });

    new Setting(contentEl).addButton((btn) =>
      btn
        .setButtonText("Renomear")
        .setCta()
        .onClick(() => submit())
    );
  }

  onClose(): void {
    this.contentEl.empty();
  }
}
