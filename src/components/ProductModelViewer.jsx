import { useEffect, useRef, useState } from "react";
import { readModelFile } from "../data/modelStore.js";

const VIEW_PRESETS = [
  ["Front", "front"],
  ["Back", "back"],
  ["Left", "left"],
  ["Right", "right"],
  ["Top", "top"],
  ["Bottom", "bottom"],
  ["Isometric", "isometric"],
];

export default function ProductModelViewer({
  file,
  modelId,
  modelName = "",
  className = "",
  editable = false,
  initialOrientation = null,
  onOrientationChange,
  onReady,
}) {
  const containerRef = useRef(null);
  const previewControllerRef = useRef(null);
  const [status, setStatus] = useState("Loading 3D model…");
  const [error, setError] = useState("");
  const [previewReady, setPreviewReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let active = true;
    let disposePreview;
    const abortController = new AbortController();
    previewControllerRef.current = null;
    setPreviewReady(false);
    setError("");
    setStatus("Loading 3D model…");

    async function loadPreview() {
      try {
        const record = file
          ? { file, name: file.name || modelName }
          : modelId
            ? await readModelFile(modelId)
            : null;
        if (!record?.file) {
          throw new Error("This model file is no longer available. Import it again to preview it.");
        }

        const { mountModelPreview } = await import("../lib/modelViewerEngine.js");
        if (!active) return;
        const dispose = await mountModelPreview(
          container,
          record,
          (message) => {
            if (!active) return;
            setStatus(message);
            setPreviewReady(true);
            onReady?.(true);
          },
          abortController.signal,
          {
            editable,
            initialOrientation,
            onOrientationChange,
          },
        );
        if (!active) {
          dispose();
          return;
        }
        disposePreview = dispose;
        previewControllerRef.current = dispose;
      } catch (loadError) {
        if (active) {
          setError(loadError.message || "Could not load this 3D model.");
          setStatus("");
        }
      }
    }

    loadPreview();
    return () => {
      active = false;
      abortController.abort();
      disposePreview?.();
      previewControllerRef.current = null;
      container.replaceChildren();
    };
  }, [
    file,
    modelId,
    modelName,
    editable,
    initialOrientation,
    onOrientationChange,
    onReady,
  ]);

  return (
    <>
      <div className={`model-preview ${className}`.trim()}>
        <div
          ref={containerRef}
          className="model-preview-canvas"
          role="img"
          aria-label={`Interactive 3D preview${modelName ? ` of ${modelName}` : ""}`}
        />
        {status && <span className="model-preview-status" role="status">{status}</span>}
        {error && <span className="model-preview-error" role="alert">{error}</span>}
      </div>
      {editable && previewReady && (
        <div className="model-orientation-presets" aria-label="Orientation presets">
          {VIEW_PRESETS.map(([label, preset]) => (
            <button
              key={preset}
              className="row-action"
              type="button"
              onClick={() => previewControllerRef.current?.setOrientationPreset?.(preset)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
