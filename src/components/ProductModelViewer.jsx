import { useEffect, useRef, useState } from "react";
import { readModelFile } from "../data/modelStore.js";

export default function ProductModelViewer({
  file,
  modelId,
  modelName = "",
  className = "",
  interactionMode = "hover",
  enableZoom = true,
  initialViewPosition,
  initialModelRotation,
  rotationDirection = "right",
  onViewPositionChange,
  onModelRotationChange,
  onReady,
}) {
  const containerRef = useRef(null);
  const [status, setStatus] = useState("Loading 3D model…");
  const [error, setError] = useState("");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    let active = true;
    let disposePreview;
    const abortController = new AbortController();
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
            onReady?.(true);
          },
          abortController.signal,
          {
            interactionMode,
            enableZoom,
            initialViewPosition,
            initialModelRotation,
            rotationDirection,
            onViewPositionChange,
            onModelRotationChange,
          },
        );
        if (!active) {
          dispose();
          return;
        }
        disposePreview = dispose;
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
      container.replaceChildren();
    };
  }, [
    file,
    modelId,
    modelName,
    interactionMode,
    enableZoom,
    rotationDirection,
    onViewPositionChange,
    onModelRotationChange,
    onReady,
  ]);

  return (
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
  );
}
