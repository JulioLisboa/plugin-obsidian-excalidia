import { Excalidraw, serializeAsJSON } from "@excalidraw/excalidraw";
import type { ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types";

interface ExcalidrawEditorProps {
  theme: "light" | "dark";
  initialData: ExcalidrawInitialDataState | null;
  onChangeData: (json: string) => void;
}

export function ExcalidrawEditor({
  theme,
  initialData,
  onChangeData,
}: ExcalidrawEditorProps) {
  return (
    <div className="excalidia-editor">
      <Excalidraw
        theme={theme}
        initialData={initialData}
        onChange={(elements, appState, files) => {
          const json = serializeAsJSON(elements, appState, files, "local");
          onChangeData(json);
        }}
      />
    </div>
  );
}